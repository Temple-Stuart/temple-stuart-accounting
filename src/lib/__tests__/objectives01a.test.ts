/**
 * OBJECTIVES-01a (Alex, 2026-12-24): TASKS IS KICKED OFF BY AN OBJECTIVE — project › objective › description, typed by hand.
 * Three tables (one migration), four routes behind the cookie, two tables over the work log, and the two-lists law amended
 * in place on three lines.
 *   N1 A NAME · D1 THE DESCRIPTIONS · S1 THE STATUS, THE ID, THE FINGERPRINT · A1 THE ANSWER · M1 THE MIGRATION, BY NAME
 *   R1 THE ROUTES · W1 THE WORDS · T1 THE TABLES, RENDERED · P1 THE PAGE AND THE LAW
 * The four routes RUN on a stand-in prisma written here (worklog01b.test.ts's way: each route's code transpiled, every
 * import handed in) that honours the where and the select it is asked — the nested ones too — refuses as the migration's
 * unique indexes, CHECKs and foreign keys do, and rolls a transaction back. The view is RENDERED (renderToStaticMarkup).
 * Every file is read through the one reader (src/lib/sourceText.ts). It pins this step's own files and lines alone (PINS-01).
 * No database, no browser, no network, no clock. Every name, line, account, id and day here is made up.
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
import * as worklogRules from '../worklog/worklog';
import * as worklogWords from '../worklog/worklogWords';
import { CANCEL_WORDS, WORKLOG_COLUMNS, WRITE_FAILED_WORDS, columnWords, dayWords, unknownFieldWords } from '../worklog/worklogWords';
import * as rules from '../worklog/objectives';
import {
  DESCRIPTIONS_AT_ONCE_MAX, DESCRIPTION_MAX, ID_SHAPE, OBJECTIVE_NAME_MAX, PROJECT_NAME_MAX, charactersOf, compareNames, descriptionsOf, fingerprintOf, isId, nameOf,
  objectiveStatusOf, objectivesAnswerOf, projectPickOf, storedObjectiveStatusOf, type ObjectivesAnswer, type ProjectRead,
} from '../worklog/objectives';
import * as lineTaskRules from '../worklog/lineTasks'; // OBJECTIVES-01b (2026-12-24): the objectives route reads the tasks on the lines, and answers through these rules
import { tasksOnLinesOf, type LinesAnswer } from '../worklog/lineTasks';
import * as words from '../worklog/objectivesWords';
import { BODY_NOT_JSON_WORDS } from '../operations/stopRecord';
import { BLANK } from '../table/words';
import ObjectivesTable, {
  DESCRIPTIONS_TABLE_CLASS, DESCRIPTIONS_TABLE_COLUMNS, EMPTY_DESCRIPTION_BLANK, EMPTY_OBJECTIVE_BLANK, EMPTY_PROJECT_BLANK, LINES_ROWS_MAX, LINES_ROWS_MIN, NO_DESCRIPTIONS_FILTERS,
  NO_OBJECTIVES_FILTERS, OBJECTIVES_ROW_TINT, OBJECTIVES_TABLE_CLASS, OBJECTIVES_TABLE_COLUMNS, ObjectivesView, answerOf, linesRowsOf, type ObjectivesViewProps,
} from '@/components/worklog/ObjectivesTable';
import { NOTHING_HELD } from '@/components/worklog/NamesPanel'; // OBJECTIVES-01c (2026-12-25): the view draws the names' panel, and it is closed here
import { WORKLOG_TABLE_CLASS } from '@/components/worklog/WorkLogTable';

Object.assign(globalThis, { React });

const RULES = 'src/lib/worklog/objectives.ts';
const WORDS = 'src/lib/worklog/objectivesWords.ts';
const TABLE = 'src/components/worklog/ObjectivesTable.tsx';
const PROJECTS_ROUTE = 'src/app/api/worklog/projects/route.ts';
const OBJECTIVES_ROUTE = 'src/app/api/worklog/objectives/route.ts';
const OBJECTIVE_ROUTE = 'src/app/api/worklog/objectives/[id]/route.ts';
const LINES_ROUTE = 'src/app/api/worklog/objectives/[id]/descriptions/route.ts';
const ROUTES = [PROJECTS_ROUTE, OBJECTIVES_ROUTE, OBJECTIVE_ROUTE, LINES_ROUTE];
const PAGE = 'src/app/tasks/page.tsx';
const MIGRATION_NAME = '20261224150000_objectives_01a_three_levels';
const MIGRATION_DIR = `prisma/migrations/${MIGRATION_NAME}`;
const MIGRATION = `${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const LAW = 'scripts/assert-tool-registry.ts';

const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (text: string, part: string): number => text.split(part).length - 1;
const lineAt = (text: string, at: number): number => text.slice(0, at).split('\n').length;
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

// Made-up names and lines.
const LANTERN = 'Madeup Lantern';
const KILN = 'Madeup Kiln';
const CARILLON = 'Tune the made-up carillon';
const LINES = ['Sketch the made-up flow', 'Wire the made-up valve', 'Prove the made-up gauge'];

// ─── N1 A NAME ──────────────────────────────────────────────────────────────

test('N1 A NAME: a project\'s or an objective\'s name is trimmed, never blank, one line, at most 80 (a project) or 200 (an objective) characters — a character counted once however many bytes it takes; every refusal names its field in its words', () => {
  assert.deepEqual([PROJECT_NAME_MAX, OBJECTIVE_NAME_MAX], [80, 200]);
  for (const [level, field, blank, tooLong, max] of [
    ['project', 'name', 'Name the project', 'A project name is at most 80 characters', 80],
    ['objective', 'objective', 'Name the objective', 'An objective name is at most 200 characters', 200],
  ] as const) {
    const kept = (value: unknown, name: string): void => assert.deepEqual(nameOf(level, value), { ok: true, name }, `${level} ${JSON.stringify(value)}`);
    const refused = (value: unknown, said: string): void => assert.deepEqual(nameOf(level, value), { ok: false, field, words: said }, `${level} ${JSON.stringify(value)}`);
    kept(LANTERN, LANTERN);
    kept(`  ${LANTERN} \t\n`, LANTERN);
    kept('x', 'x');
    kept('Made  up', 'Made  up');
    // Missing and blank: its own words.
    refused(undefined, blank);
    for (const value of ['', '   ', '\n', ' \t\r\n ']) refused(value, blank);
    // Not text: must be words.
    for (const value of [null, 42, true, [LANTERN], { name: LANTERN }]) refused(value, `${field} must be words`);
    // A line break inside — never at an end, where it is trimmed.
    for (const value of ['Madeup\nLantern', 'Madeup\rLantern', 'Madeup\r\nLantern']) refused(value, 'A name is one line');
    // Its length, in characters: an emoji is two UTF-16 units and four bytes, and one character.
    const most = '😀'.repeat(max);
    assert.equal(charactersOf(most), max);
    assert.ok(most.length > max && Buffer.byteLength(most, 'utf8') > max, 'more units and bytes than characters');
    kept(most, most);
    kept(`  ${most}  `, most);
    kept('a'.repeat(max), 'a'.repeat(max));
    refused(`${most}x`, tooLong);
    refused('a'.repeat(max + 1), tooLong);
    // A line break is read before the length.
    refused(`${'a'.repeat(max)}\n${'a'.repeat(max)}`, 'A name is one line');
  }
});

// ─── D1 THE DESCRIPTIONS ────────────────────────────────────────────────────

test('D1 THE DESCRIPTIONS: typed one per line — split on \\r\\n, \\n or \\r, each line trimmed, a blank line skipped; at least one, at most 100 at once, each at most 500 characters, the first long line named among the lines kept, from 1; not text refused', () => {
  assert.deepEqual([DESCRIPTION_MAX, DESCRIPTIONS_AT_ONCE_MAX], [500, 100]);
  const kept = (value: unknown, lines: string[]): void => assert.deepEqual(descriptionsOf(value), { ok: true, lines }, JSON.stringify(value).slice(0, 80));
  const refused = (value: unknown, said: string): void => assert.deepEqual(descriptionsOf(value), { ok: false, field: 'descriptions', words: said }, JSON.stringify(value)?.slice(0, 80));
  kept(LINES.join('\n'), LINES);
  kept(LINES.join('\r\n'), LINES);
  kept(LINES.join('\r'), LINES);
  kept(`${LINES[0]}\r\n${LINES[1]}\r${LINES[2]}\n`, LINES);
  kept(`  ${LINES[0]}\t\n\n   \n\t${LINES[1]}  `, [LINES[0], LINES[1]]);
  kept(LINES[0], [LINES[0]]);
  // The order typed is kept, and a line typed twice is two lines.
  kept([LINES[2], LINES[0], LINES[2]].join('\n'), [LINES[2], LINES[0], LINES[2]]);
  const blank = 'Type at least one description, one per line';
  refused(undefined, blank);
  for (const value of ['', '   ', '\n\r\n\r', ' \n\t\n ']) refused(value, blank);
  for (const value of [null, 42, true, LINES, { descriptions: LINES[0] }]) refused(value, 'descriptions must be words');
  // 100 kept, 101 refused — blank lines are not counted.
  const hundred = Array.from({ length: 100 }, (_, i) => `made-up line ${i + 1}`);
  kept(hundred.join('\n'), hundred);
  kept(hundred.join('\n\n'), hundred);
  refused([...hundred, 'made-up line 101'].join('\n'), 'At most 100 descriptions at once');
  // 500 characters kept, 501 refused — naming the line among those kept, the first such line.
  const most = '😀'.repeat(500);
  assert.equal(charactersOf(most), 500);
  kept(`${LINES[0]}\n${most}`, [LINES[0], most]);
  kept(`  ${most}  `, [most]);
  refused(`${most}x`, 'Description 1 is over 500 characters');
  refused(`${LINES[0]}\n\n\n${LINES[1]}\n${'a'.repeat(501)}\n${'b'.repeat(900)}`, 'Description 3 is over 500 characters');
  // Too many is read before too long.
  refused([...hundred, 'a'.repeat(501)].join('\n'), 'At most 100 descriptions at once');
});

// ─── S1 THE STATUS, THE ID, THE FINGERPRINT ─────────────────────────────────

test('S1 THE STATUS, THE ID, THE FINGERPRINT: the two statuses, a third refused, a stored third thrown by name; an id is a lower-case uuid; a project is picked by its id; a fingerprint is a text\'s length in characters and node\'s own sha256 of it — never its words', () => {
  assert.deepEqual(objectiveStatusOf('open'), { ok: true, status: 'open' });
  assert.deepEqual(objectiveStatusOf('parked'), { ok: true, status: 'parked' });
  for (const value of ['done', 'Open', 'OPEN', ' open', '', null, undefined, 1, ['open']]) assert.deepEqual(objectiveStatusOf(value), { ok: false, field: 'status', words: 'Pick Open or Parked' }, JSON.stringify(value));
  assert.deepEqual([storedObjectiveStatusOf('open'), storedObjectiveStatusOf('parked')], ['open', 'parked']);
  assert.throws(() => storedObjectiveStatusOf('done'), /^Error: objectives: no status "done"$/);
  // An id's shape, and its near misses.
  const id = '0f3a9c1e-7b2d-4e6f-8a1b-2c3d4e5f6a7b';
  assert.equal(ID_SHAPE.source, '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$');
  assert.ok(isId(id));
  for (const miss of [id.toUpperCase(), id.replace('-', ''), id.slice(0, 35), `${id}0`, ` ${id}`, `${id}\n`, id.replace('0', 'g'), '', 42, null, undefined, [id]]) assert.ok(!isId(miss), JSON.stringify(miss));
  assert.deepEqual(projectPickOf(id), { ok: true, id });
  for (const miss of [id.toUpperCase(), id.slice(0, 35), '', LANTERN, null, undefined, 7]) assert.deepEqual(projectPickOf(miss), { ok: false, field: 'project', words: 'Pick a project' }, JSON.stringify(miss));
  // The fingerprint.
  const text = 'a made-up line, with a 😀 in it';
  assert.deepEqual(fingerprintOf(text), { length: Array.from(text).length, sha256: sha256(text) });
  assert.ok(fingerprintOf(text).length < text.length, 'characters, not UTF-16 units');
  assert.match(fingerprintOf(text).sha256, /^[0-9a-f]{64}$/);
  assert.deepEqual(Object.keys(fingerprintOf(text)), ['length', 'sha256']);
  assert.notEqual(fingerprintOf(LANTERN).sha256, fingerprintOf(LANTERN.toLowerCase()).sha256);
});

// ─── A1 THE ANSWER ──────────────────────────────────────────────────────────

test('A1 THE ANSWER: from one read of the tree, handed in out of order — the projects by name; the objectives newest change first, a tie by project then by name; the descriptions in their objectives\' order, each by its number; the counts; a project with no objective is in the projects and in no row; a stored third status is thrown', () => {
  const at = (minute: number): Date => new Date(Date.UTC(2026, 10, 3, 9, minute));
  const tree: ProjectRead[] = [
    { id: 'p-madeup-2', name: 'madeup zinc 10', objectives: [
      { id: 'o-4', name: 'Tie b', status: 'open', created_at: at(1), updated_at: at(30), descriptions: [{ id: 'd-6', no: 1, text: 'six' }] },
      { id: 'o-1', name: 'Old one', status: 'parked', created_at: at(0), updated_at: at(5), descriptions: [{ id: 'd-2', no: 2, text: 'two' }, { id: 'd-3', no: 3, text: 'three' }, { id: 'd-1', no: 1, text: 'one' }] },
    ] },
    { id: 'p-madeup-3', name: 'Madeup Empty', objectives: [] },
    { id: 'p-madeup-1', name: 'Madeup Zinc 9', objectives: [
      { id: 'o-3', name: 'tie c', status: 'open', created_at: at(2), updated_at: at(30), descriptions: [{ id: 'd-5', no: 1, text: 'five' }] },
      { id: 'o-2', name: 'Tie a', status: 'open', created_at: at(3), updated_at: at(30), descriptions: [{ id: 'd-4', no: 1, text: 'four' }] },
      { id: 'o-5', name: 'Newest', status: 'open', created_at: at(4), updated_at: at(45), descriptions: [{ id: 'd-8', no: 2, text: 'eight' }, { id: 'd-7', no: 1, text: 'seven' }] },
    ] },
  ];
  const answer = objectivesAnswerOf(tree);
  // By name: case aside, digits as numbers — 9 before 10.
  assert.deepEqual(answer.projects, [{ id: 'p-madeup-3', name: 'Madeup Empty' }, { id: 'p-madeup-1', name: 'Madeup Zinc 9' }, { id: 'p-madeup-2', name: 'madeup zinc 10' }]);
  assert.deepEqual(answer.objectives.map((o) => o.id), ['o-5', 'o-2', 'o-3', 'o-4', 'o-1']);
  assert.deepEqual(answer.objectives[0], { id: 'o-5', projectId: 'p-madeup-1', project: 'Madeup Zinc 9', name: 'Newest', status: 'open', firstAt: '2026-11-03T09:04:00.000Z', lastAt: '2026-11-03T09:45:00.000Z', descriptions: 2 });
  assert.deepEqual(answer.objectives.map((o) => o.descriptions), [2, 1, 1, 1, 3]);
  assert.deepEqual(answer.objectives[4].status, 'parked');
  assert.deepEqual(answer.descriptions.map((d) => d.id), ['d-7', 'd-8', 'd-4', 'd-5', 'd-6', 'd-1', 'd-2', 'd-3']);
  assert.deepEqual(answer.descriptions[5], { id: 'd-1', objectiveId: 'o-1', project: 'madeup zinc 10', objective: 'Old one', no: 1, text: 'one' });
  assert.ok(!answer.objectives.some((o) => o.projectId === 'p-madeup-3') && !answer.descriptions.some((d) => d.project === 'Madeup Empty'), 'a project with no objective is in no row');
  assert.deepEqual(Object.keys(answer), ['projects', 'objectives', 'descriptions']);
  assert.deepEqual(objectivesAnswerOf([]), { projects: [], objectives: [], descriptions: [] });
  // The tree handed in is not reordered.
  assert.deepEqual(tree.map((p) => p.id), ['p-madeup-2', 'p-madeup-3', 'p-madeup-1']);
  assert.deepEqual(tree[0].objectives[1].descriptions.map((d) => d.no), [2, 3, 1]);
  // Names: a tie under the reader's compare is broken by the plain string compare.
  assert.ok(compareNames('madeup', 'Madeup') > 0 && compareNames('Madeup', 'madeup') < 0 && compareNames('Madeup', 'Madeup') === 0);
  assert.ok(compareNames('Line 9', 'line 10') < 0);
  assert.throws(() => objectivesAnswerOf([{ id: 'p', name: 'P', objectives: [{ id: 'o', name: 'O', status: 'done', created_at: at(0), updated_at: at(0), descriptions: [] }] }]), /^Error: objectives: no status "done"$/);
});

// ─── M1 THE MIGRATION, BY NAME ──────────────────────────────────────────────

const SHAPE = String.raw`'^\S(.*\S)?$'`;
const ONE_LINE = String.raw`'[\n\r]'`;
const MODELS: readonly { readonly name: string; readonly first: number; readonly last: number; readonly note: readonly [number, number]; readonly says: readonly string[]; readonly text: string }[] = [
  {
    name: 'work_log_projects', first: 5140, last: 5147, note: [5133, 5139],
    says: ['OBJECTIVES-01a (Alex, 2026-12-24): A PROJECT', 'work_log_projects_name_shape', 'work_log_projects_name_one_line', 'work_log_projects_user_id_fkey', 'work_log_projects_one_per_name', 'NO relation to users is declared'],
    text: `model work_log_projects {
  id         String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  user_id    String
  name       String   @db.VarChar(80)
  created_at DateTime @default(now()) @db.Timestamptz(6)

  objectives work_log_objectives[]
}`,
  },
  {
    name: 'work_log_objectives', first: 5157, last: 5171, note: [5149, 5156],
    says: ['OBJECTIVES-01a (Alex, 2026-12-24): AN OBJECTIVE, UNDER ITS PROJECT', 'work_log_objectives_name_shape', 'work_log_objectives_name_one_line', 'work_log_objectives_status_known', 'work_log_objectives_user_id_fkey', 'work_log_objectives_one_per_name', 'NO relation to users is declared'],
    text: `model work_log_objectives {
  id         String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  user_id    String
  project_id String   @db.Uuid
  name       String   @db.VarChar(200)
  status     String   @db.VarChar(8)
  created_at DateTime @default(now()) @db.Timestamptz(6)
  /// Written by @updatedAt (no DB default).
  updated_at DateTime @updatedAt @db.Timestamptz(6)

  project      work_log_projects       @relation(fields: [project_id], references: [id], onDelete: Cascade)
  descriptions work_log_descriptions[]

  @@index([user_id])
}`,
  },
  {
    name: 'work_log_descriptions', first: 5181, last: 5193, note: [5173, 5180],
    says: ['OBJECTIVES-01a (Alex, 2026-12-24): A DESCRIPTION', 'work_log_descriptions_no_from_one', 'work_log_descriptions_text_shape', 'work_log_descriptions_text_one_line', 'work_log_descriptions_user_id_fkey', 'NO relation to users is declared'],
    text: `model work_log_descriptions {
  id           String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid
  user_id      String
  objective_id String   @db.Uuid
  no           Int
  text         String   @db.VarChar(500)
  created_at   DateTime @default(now()) @db.Timestamptz(6)

  objective work_log_objectives @relation(fields: [objective_id], references: [id], onDelete: Cascade)

  @@unique([objective_id, no])
  @@index([user_id])
}`,
  },
];

test('M1 THE MIGRATION, BY NAME: the one file of its own folder — three CREATE TABLE; each CHECK by its name with its pattern as written; five foreign keys, each ON DELETE CASCADE ON UPDATE CASCADE; the two unique indexes over lower("name") and the unique (objective_id, no); the two plain indexes; nothing existing altered; the header\'s sentences; the shape patterns keep made-up names and refuse a space at either end and a blank. The schema: the three models field for field, at their own lines, each under its note naming the migration; no relation to another block', () => {
  assert.deepEqual(readdirSync(resolve(process.cwd(), MIGRATION_DIR)), ['migration.sql']);
  const sql = code(MIGRATION);
  const statements = sql.split(';').map((s) => s.replace(/\s+/g, ' ').trim()).filter((s) => s !== '');
  const table = (name: string, columns: string[], constraints: string[]): string => `CREATE TABLE "${name}" ( ${[...columns, ...constraints.map((c) => `CONSTRAINT ${c}`)].join(', ')} )`;
  const stamp = '"created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP';
  const id = '"id" UUID NOT NULL DEFAULT gen_random_uuid()';
  const foreign = (tableName: string, column: string, to: string): string => `ALTER TABLE "${tableName}" ADD CONSTRAINT "${tableName}_${column}_fkey" FOREIGN KEY ("${column}") REFERENCES "${to}"("id") ON DELETE CASCADE ON UPDATE CASCADE`;
  assert.deepEqual(statements, [
    table('work_log_projects', [id, '"user_id" TEXT NOT NULL', '"name" VARCHAR(80) NOT NULL', stamp], [
      '"work_log_projects_pkey" PRIMARY KEY ("id")',
      `"work_log_projects_name_shape" CHECK ("name" ~ ${SHAPE})`,
      `"work_log_projects_name_one_line" CHECK ("name" !~ ${ONE_LINE})`,
    ]),
    foreign('work_log_projects', 'user_id', 'users'),
    'CREATE UNIQUE INDEX "work_log_projects_one_per_name" ON "work_log_projects"("user_id", lower("name"))',
    table('work_log_objectives', [id, '"user_id" TEXT NOT NULL', '"project_id" UUID NOT NULL', '"name" VARCHAR(200) NOT NULL', '"status" VARCHAR(8) NOT NULL', stamp, '"updated_at" TIMESTAMPTZ(6) NOT NULL'], [
      '"work_log_objectives_pkey" PRIMARY KEY ("id")',
      `"work_log_objectives_name_shape" CHECK ("name" ~ ${SHAPE})`,
      `"work_log_objectives_name_one_line" CHECK ("name" !~ ${ONE_LINE})`,
      `"work_log_objectives_status_known" CHECK ("status" IN ('open', 'parked'))`,
    ]),
    foreign('work_log_objectives', 'user_id', 'users'),
    foreign('work_log_objectives', 'project_id', 'work_log_projects'),
    'CREATE UNIQUE INDEX "work_log_objectives_one_per_name" ON "work_log_objectives"("project_id", lower("name"))',
    'CREATE INDEX "work_log_objectives_user_id_idx" ON "work_log_objectives"("user_id")',
    table('work_log_descriptions', [id, '"user_id" TEXT NOT NULL', '"objective_id" UUID NOT NULL', '"no" INTEGER NOT NULL', '"text" VARCHAR(500) NOT NULL', stamp], [
      '"work_log_descriptions_pkey" PRIMARY KEY ("id")',
      '"work_log_descriptions_no_from_one" CHECK ("no" >= 1)',
      `"work_log_descriptions_text_shape" CHECK ("text" ~ ${SHAPE})`,
      `"work_log_descriptions_text_one_line" CHECK ("text" !~ ${ONE_LINE})`,
    ]),
    foreign('work_log_descriptions', 'user_id', 'users'),
    foreign('work_log_descriptions', 'objective_id', 'work_log_objectives'),
    'CREATE UNIQUE INDEX "work_log_descriptions_objective_id_no_key" ON "work_log_descriptions"("objective_id", "no")',
    'CREATE INDEX "work_log_descriptions_user_id_idx" ON "work_log_descriptions"("user_id")',
  ]);
  // Counted, so the list above cannot hide one: three tables, eight CHECKs, five foreign keys, three unique indexes, two plain.
  assert.deepEqual([count(sql, 'CREATE TABLE '), count(sql, ' CHECK ('), count(sql, 'FOREIGN KEY'), count(sql, 'ON DELETE CASCADE ON UPDATE CASCADE'), count(sql, 'CREATE UNIQUE INDEX '), count(sql, 'CREATE INDEX ')], [3, 8, 5, 5, 3, 2]);
  assert.equal(count(sql, 'REFERENCES "users"("id")'), 3);
  // Nothing existing is altered: every ALTER adds a constraint to one of the three; no other kind of statement.
  for (const s of statements.filter((x) => x.startsWith('ALTER'))) assert.match(s, /^ALTER TABLE "work_log_(projects|objectives|descriptions)" ADD CONSTRAINT /);
  assert.doesNotMatch(sql.replaceAll('ON DELETE CASCADE ON UPDATE CASCADE', ''), /\b(UPDATE|DELETE|DROP|INSERT|TRUNCATE)\b|ALTER\s+TYPE|ALTER\s+COLUMN|SET NULL/i);
  for (const s of statements) assert.match(s, /^(CREATE TABLE|ALTER TABLE|CREATE UNIQUE INDEX|CREATE INDEX) /, s.slice(0, 60));
  // The header's sentences.
  const header = comments(MIGRATION).replace(/\n-- ?/g, ' ').replace(/\s+/g, ' ');
  for (const sentence of [
    'OBJECTIVES-01a (Alex, 2026-12-24) — TASKS IS KICKED OFF BY AN OBJECTIVE',
    'The three levels, coarse to fine',
    'Written by src/app/api/worklog/projects/route.ts',
    'src/app/api/worklog/objectives/route.ts',
    'src/app/api/worklog/objectives/[id]/route.ts',
    'src/app/api/worklog/objectives/[id]/descriptions/route.ts',
    'HELD HERE, NOT BY CONVENTION — the CHECKs, by name:',
    'THE TWO UNIQUE INDEXES PRISMA CANNOT WRITE, by name',
    '"Garden" and "garden" are one name, and two accounts are free to hold the same names',
    'The unique index is the one judge of a taken name.',
    'THE FOREIGN KEYS TO users are held here, all three',
    'NO relation to users — it would add a line to that model\'s block',
    'ON DELETE CASCADE on all five',
    'No route deletes a project, an objective or a description.',
    'NO BACKFILL: no row existed',
    'Nothing existing is read or changed: no table, column, row, type, index or constraint.',
    'AUTHORED, NOT APPLIED: the production build applies it after the merge',
    'Once applied it is never edited or renamed.',
  ]) assert.ok(header.includes(sentence), `the header says: ${sentence}`);
  for (const name of [...sql.matchAll(/CONSTRAINT "(\w+)" CHECK/g)].map((m) => m[1])) assert.ok(header.includes(`${name} `), `the header names ${name}`);
  // The two shape patterns, read out of the file and run.
  const shapes = [...sql.matchAll(/CHECK \("(?:name|text)" ~ '([^']+)'\)/g)].map((m) => m[1]);
  const breaks = [...sql.matchAll(/CHECK \("(?:name|text)" !~ '([^']+)'\)/g)].map((m) => m[1]);
  assert.deepEqual([shapes, breaks], [[String.raw`^\S(.*\S)?$`, String.raw`^\S(.*\S)?$`, String.raw`^\S(.*\S)?$`], [String.raw`[\n\r]`, String.raw`[\n\r]`, String.raw`[\n\r]`]]);
  const shape = new RegExp(shapes[0]);
  const lineBreak = new RegExp(breaks[0]);
  for (const kept of [LANTERN, KILN, CARILLON, ...LINES, 'x', 'ab', 'a  b', '😀']) assert.ok(shape.test(kept) && !lineBreak.test(kept), `kept: ${kept}`);
  for (const refused of ['', ' ', '   ', ` ${LANTERN}`, `${LANTERN} `, '\tx', 'x\t']) assert.ok(!shape.test(refused), `refused: ${JSON.stringify(refused)}`);
  for (const refused of ['a\nb', 'a\rb']) assert.ok(lineBreak.test(refused), `one line: ${JSON.stringify(refused)}`);
  // What the rules keep, the CHECKs keep.
  for (const value of [`  ${LANTERN}  `, 'x', '😀'.repeat(80)]) {
    const read = nameOf('project', value);
    assert.ok(read.ok && shape.test(read.name) && !lineBreak.test(read.name));
  }
  const read = descriptionsOf(` ${LINES.join(' \r\n\t')} `);
  assert.ok(read.ok && read.lines.every((l) => shape.test(l) && !lineBreak.test(l)));

  // THE SCHEMA: the three models, field for field, on their own lines, each under its note — and no relation to another block.
  const schema = whole(SCHEMA);
  const schemaLines = schema.split('\n');
  assert.equal(schemaLines[5192], '}', 'the last of the three models\' braces stands on :5193'); // OBJECTIVES-01b (2026-12-24): re-pointed — the schema gained a model after the three (until then: the schema's END, no line of this step's)
  for (const model of MODELS) {
    assert.equal(count(schema, `model ${model.name} {`), 1, model.name);
    const at = schema.indexOf(`model ${model.name} {`);
    assert.equal(schema.slice(at, at + model.text.length), model.text, `${model.name}, field for field`);
    assert.deepEqual([lineAt(schema, at), lineAt(schema, at + model.text.length - 1)], [model.first, model.last], `${model.name} on its own lines`);
    const note = schemaLines.slice(model.note[0] - 1, model.note[1]);
    assert.ok(note.every((l) => l.startsWith('/// ')), `${model.name}: its note on :${model.note[0]}–:${model.note[1]}`);
    assert.equal(schemaLines[model.note[0] - 2], '', `${model.name}: a blank line above its note`);
    const said = note.map((l) => l.slice(4)).join(' ');
    for (const part of [...model.says, MIGRATION_NAME, 'user_id is a scalar here']) assert.ok(said.includes(part), `${model.name}'s note says: ${part}`);
    assert.doesNotMatch(model.text, /\busers\b/, `${model.name} declares no relation to users`);
  }
  assert.equal(schemaLines[5130], '}', ':5131 is the brace that closed the schema before this step');
  assert.equal(schemaLines[5120], 'model trip_stop_reels {', ':5121 stands where it stood');
  // The three name each other and nothing else.
  const relations = MODELS.flatMap((m) => [...m.text.matchAll(/^\s+\w+\s+(work_log_\w+|[a-z_]+)(\[\])?\s+@relation|^\s+\w+\s+(\w+)\[\]$/gm)].map((r) => `${m.name} → ${r[1] ?? r[3]}`));
  assert.deepEqual(relations, ['work_log_projects → work_log_objectives', 'work_log_objectives → work_log_projects', 'work_log_objectives → work_log_descriptions', 'work_log_descriptions → work_log_objectives']);
  // No other block names them.
  assert.deepEqual([count(schema, 'work_log_projects '), count(schema, 'work_log_objectives[]'), count(schema, 'work_log_descriptions[]')].map((n) => n > 0), [true, true, true]);
  const outside = schemaLines.slice(0, 5131).join('\n');
  assert.doesNotMatch(outside, /work_log_projects|work_log_objectives|work_log_descriptions|OBJECTIVES-01a/, 'nothing above :5132 names this step');
});

// ─── R1 THE ROUTES, ON A STAND-IN PRISMA ────────────────────────────────────

type Row = Record<string, unknown>;
interface Answer { readonly status: number; readonly body: Row; readonly thrown?: unknown }
interface StandInProject { id: string; user_id: string; name: string; created_at: Date }
interface StandInObjective { id: string; user_id: string; project_id: string; name: string; status: string; created_at: Date; updated_at: Date }
interface StandInLine { id: string; user_id: string; objective_id: string; no: number; text: string; created_at: Date }
/** OBJECTIVES-01b (2026-12-24): a row of tasks on lines, and a task of the log, as the objectives route's two reads before the tree select them. */
interface StandInLink { user_id: string; description_id: string; task_key: string }
interface StandInTask { user_id: string; key: string; title: string; status: string; last_at: Date }
interface World {
  email: string | null;
  users: { id: string; email: string }[];
  projects: StandInProject[];
  objectives: StandInObjective[];
  lines: StandInLine[];
  links: StandInLink[];
  tasks: StandInTask[];
  /** Every call, in order — the transaction's own as 'tx.'. */
  calls: string[];
  /** Every where a call was asked — a nested level asked without one is kept as {}. */
  wheres: { call: string; where: Row }[];
  audits: Row[];
  /** A fault the named call throws, on its nth time. */
  fault: { call: string; nth: number; error: unknown } | null;
  ids: number;
  clock: number;
}
const CALLER = { id: 'user-made-up-caller', email: 'caller@made-up.example' };
const OTHER = { id: 'user-made-up-other', email: 'other@made-up.example' };
const worldOf = (): World => ({ email: CALLER.email, users: [CALLER, OTHER], projects: [], objectives: [], lines: [], links: [], tasks: [], calls: [], wheres: [], audits: [], fault: null, ids: 0, clock: 0 });
const idOf = (world: World): string => `abcdef00-0000-4000-8000-${String((world.ids += 1)).padStart(12, '0')}`;
const tick = (world: World): Date => new Date(Date.UTC(2026, 10, 3, 9, 0, 0) + (world.clock += 1) * 1000);
const NO_SUCH_ID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';

const clientVersion = Prisma.prismaVersion.client;
const uniqueViolation = (index: string): Error => new Prisma.PrismaClientKnownRequestError('made-up: Unique constraint failed', { code: 'P2002', clientVersion, meta: { target: index } });
const foreignViolation = (): Error => new Prisma.PrismaClientKnownRequestError('made-up: Foreign key constraint failed', { code: 'P2003', clientVersion });
/** A CHECK the stand-in's database refuses — its message carries the row, as Postgres's does. */
const checkViolation = (constraint: string, row: unknown): Error =>
  new Prisma.PrismaClientUnknownRequestError(`made-up: new row violates check constraint "${constraint}" — failing row ${JSON.stringify(row)}`, { clientVersion });
const NAME_SHAPE = /^\S(.*\S)?$/;

function matches(row: Row, where: Row): boolean {
  return Object.entries(where).every(([field, want]) => {
    const have = row[field];
    if (typeof want === 'object' && want !== null && !(want instanceof Date)) {
      // LOOKUP-EXACT-01 (2026-12-24): the email branch went — the lookup hands the address itself, compared by equality on the function's last line
      // (until then: an { equals, mode } on that field was read here and matched in any case).
      throw new Error(`objectives01a: the stand-in reads no where of the shape ${field}: ${JSON.stringify(want)}`);
    }
    return have === want;
  });
}
const picked = (row: Row, select: Row): Row => Object.fromEntries(Object.entries(select).filter(([, how]) => how === true).map(([field]) => [field, row[field]]));

/** A stand-in prisma: honours the where and the select (the nested levels too) it is asked; refuses as the migration's unique indexes, CHECKs and foreign keys do; a transaction rolls back. */
function prismaOf(world: World) {
  const counts = new Map<string, number>();
  const step = (call: string): void => {
    world.calls.push(call);
    const nth = (counts.get(call) ?? 0) + 1;
    counts.set(call, nth);
    if (world.fault !== null && world.fault.call === call && world.fault.nth === nth) {
      const { error } = world.fault;
      world.fault = null;
      throw error;
    }
  };
  const checkName = (tableName: string, name: unknown, max: number, row: unknown): void => {
    if (typeof name !== 'string' || !NAME_SHAPE.test(name)) throw checkViolation(`${tableName}_name_shape`, row);
    if (/[\n\r]/.test(name)) throw checkViolation(`${tableName}_name_one_line`, row);
    if (Array.from(name).length > max) throw new Prisma.PrismaClientKnownRequestError(`made-up: value too long for the column — ${JSON.stringify(row)}`, { code: 'P2000', clientVersion });
  };
  const models = (prefix: string) => ({
    users: {
      findFirst: async ({ where }: { where: Row }) => {
        step(`${prefix}users.findFirst`);
        return world.users.find((u) => matches(u as unknown as Row, where)) ?? null;
      },
    },
    // OBJECTIVES-01b (2026-12-24): the two reads before the tree.
    work_log_line_tasks: {
      findMany: async ({ where, select }: { where: Row; select: Row }) => {
        const call = `${prefix}work_log_line_tasks.findMany`;
        step(call);
        world.wheres.push({ call, where });
        return world.links.filter((l) => matches(l as unknown as Row, where)).map((l) => picked(l as unknown as Row, select));
      },
    },
    work_log_tasks: {
      findMany: async ({ where, select }: { where: Row; select: Row }) => {
        const call = `${prefix}work_log_tasks.findMany`;
        step(call);
        world.wheres.push({ call, where });
        return world.tasks.filter((task) => matches(task as unknown as Row, where)).map((task) => picked(task as unknown as Row, select));
      },
    },
    work_log_projects: {
      findMany: async ({ where, select }: { where: Row; select: Row }) => {
        const call = `${prefix}work_log_projects.findMany`;
        step(call);
        world.wheres.push({ call, where });
        return world.projects.filter((p) => matches(p as unknown as Row, where)).reverse().map((p) => {
          const out = picked(p as unknown as Row, select);
          const nested = select.objectives as { where?: Row; select: Row } | undefined;
          if (nested !== undefined) {
            world.wheres.push({ call: `${call} → objectives`, where: nested.where ?? {} });
            out.objectives = world.objectives.filter((o) => o.project_id === p.id && matches(o as unknown as Row, nested.where ?? {})).reverse().map((o) => {
              const inner = picked(o as unknown as Row, nested.select);
              const deepest = nested.select.descriptions as { where?: Row; select: Row } | undefined;
              if (deepest !== undefined) {
                world.wheres.push({ call: `${call} → objectives → descriptions`, where: deepest.where ?? {} });
                inner.descriptions = world.lines.filter((l) => l.objective_id === o.id && matches(l as unknown as Row, deepest.where ?? {})).reverse().map((l) => picked(l as unknown as Row, deepest.select));
              }
              return inner;
            });
          }
          return out;
        });
      },
      findFirst: async ({ where, select }: { where: Row; select: Row }) => {
        const call = `${prefix}work_log_projects.findFirst`;
        step(call);
        world.wheres.push({ call, where });
        const found = world.projects.find((p) => matches(p as unknown as Row, where));
        return found === undefined ? null : picked(found as unknown as Row, select);
      },
      create: async ({ data, select }: { data: { user_id: string; name: string }; select: Row }) => {
        step(`${prefix}work_log_projects.create`);
        const row: StandInProject = { id: idOf(world), created_at: tick(world), ...data };
        checkName('work_log_projects', row.name, 80, row);
        if (!world.users.some((u) => u.id === row.user_id)) throw foreignViolation();
        if (world.projects.some((p) => p.user_id === row.user_id && p.name.toLowerCase() === row.name.toLowerCase())) throw uniqueViolation('work_log_projects_one_per_name');
        world.projects.push(row);
        return picked(row as unknown as Row, select);
      },
    },
    work_log_objectives: {
      findFirst: async ({ where, select }: { where: Row; select: Row }) => {
        const call = `${prefix}work_log_objectives.findFirst`;
        step(call);
        world.wheres.push({ call, where });
        const found = world.objectives.find((o) => matches(o as unknown as Row, where));
        return found === undefined ? null : picked(found as unknown as Row, select);
      },
      create: async ({ data, select }: { data: { user_id: string; project_id: string; name: string; status: string }; select: Row }) => {
        step(`${prefix}work_log_objectives.create`);
        const now = tick(world);
        const row: StandInObjective = { id: idOf(world), created_at: now, updated_at: now, ...data };
        checkName('work_log_objectives', row.name, 200, row);
        if (row.status !== 'open' && row.status !== 'parked') throw checkViolation('work_log_objectives_status_known', row);
        if (!world.users.some((u) => u.id === row.user_id) || !world.projects.some((p) => p.id === row.project_id)) throw foreignViolation();
        if (world.objectives.some((o) => o.project_id === row.project_id && o.name.toLowerCase() === row.name.toLowerCase())) throw uniqueViolation('work_log_objectives_one_per_name');
        world.objectives.push(row);
        return picked(row as unknown as Row, select);
      },
      update: async ({ where, data, select }: { where: Row; data: { status: string }; select: Row }) => {
        const call = `${prefix}work_log_objectives.update`;
        step(call);
        world.wheres.push({ call, where });
        const found = world.objectives.find((o) => matches(o as unknown as Row, where));
        if (found === undefined) throw new Prisma.PrismaClientKnownRequestError('made-up: Record to update not found', { code: 'P2025', clientVersion });
        if (data.status !== 'open' && data.status !== 'parked') throw checkViolation('work_log_objectives_status_known', { ...found, ...data });
        Object.assign(found, data, { updated_at: tick(world) });
        return picked(found as unknown as Row, select);
      },
      updateMany: async ({ where, data }: { where: Row; data: { updated_at: Date } }) => {
        const call = `${prefix}work_log_objectives.updateMany`;
        step(call);
        world.wheres.push({ call, where });
        const found = world.objectives.filter((o) => matches(o as unknown as Row, where));
        for (const o of found) Object.assign(o, data);
        return { count: found.length };
      },
    },
    work_log_descriptions: {
      aggregate: async ({ where }: { where: Row; _max: { no: true } }) => {
        const call = `${prefix}work_log_descriptions.aggregate`;
        step(call);
        world.wheres.push({ call, where });
        const numbers = world.lines.filter((l) => matches(l as unknown as Row, where)).map((l) => l.no);
        return { _max: { no: numbers.length === 0 ? null : Math.max(...numbers) } };
      },
      createMany: async ({ data }: { data: { user_id: string; objective_id: string; no: number; text: string }[] }) => {
        step(`${prefix}work_log_descriptions.createMany`);
        const rows: StandInLine[] = [];
        for (const d of data) {
          const row: StandInLine = { id: idOf(world), created_at: tick(world), ...d };
          if (!Number.isInteger(row.no) || row.no < 1) throw checkViolation('work_log_descriptions_no_from_one', row);
          if (typeof row.text !== 'string' || !NAME_SHAPE.test(row.text)) throw checkViolation('work_log_descriptions_text_shape', row);
          if (/[\n\r]/.test(row.text)) throw checkViolation('work_log_descriptions_text_one_line', row);
          if (!world.users.some((u) => u.id === row.user_id) || !world.objectives.some((o) => o.id === row.objective_id)) throw foreignViolation();
          if ([...world.lines, ...rows].some((l) => l.objective_id === row.objective_id && l.no === row.no)) throw uniqueViolation('work_log_descriptions_objective_id_no_key');
          rows.push(row);
        }
        world.lines.push(...rows);
        return { count: rows.length };
      },
    },
  });
  return {
    ...models(''),
    // OBJECTIVES-01c (2026-12-25): a list too — the tables' read hands its three reads so. They run here as they are asked, so '$transaction' is noted after them.
    $transaction: async (run: ((tx: unknown) => Promise<unknown>) | readonly Promise<unknown>[]): Promise<unknown> => {
      step('$transaction');
      const saved = { projects: world.projects.map((p) => ({ ...p })), objectives: world.objectives.map((o) => ({ ...o })), lines: world.lines.map((l) => ({ ...l })) };
      try {
        return await (typeof run === 'function' ? run(models('tx.')) : Promise.all(run));
      } catch (error) {
        Object.assign(world, saved);
        throw error;
      }
    },
  };
}

type Handler = (request: Request, context?: { params: Promise<{ id: string }> }) => Promise<Answer>;
/** A route, its code transpiled and run with every import handed in: the stand-in prisma, the cookie, the audit, the fixed fault line; the rules and the words themselves. */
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
      case '@/lib/worklog/worklog': return worklogRules;
      case '@/lib/worklog/worklogWords': return worklogWords;
      case '@/lib/worklog/objectives': return rules;
      case '@/lib/worklog/objectivesWords': return words;
      case '@/lib/worklog/lineTasks': return lineTaskRules; // OBJECTIVES-01b (2026-12-24)
      default: throw new Error(`objectives01a: ${file} imports ${name} — not one of the eleven it is handed`);
    }
  };
  const js = ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  return exported as Record<string, Handler>;
}

const send = (method: string, body: unknown, headers: Record<string, string> = {}): Request =>
  new Request('http://made-up.example/api/worklog/objectives', { method, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } });
const idd = (id: string) => ({ params: Promise.resolve({ id }) });
const GATE = ['getVerifiedEmail', 'users.findFirst'];
/** Every where a call was asked names the caller. */
function scoped(world: World): void {
  assert.ok(world.wheres.length > 0, 'the stand-in saw the wheres');
  for (const { call, where } of world.wheres) assert.equal(where.user_id, CALLER.id, `${call}: its where names the caller — ${JSON.stringify(where)}`);
}
/** Run with the console caught: nothing a route does may be logged. */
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
  for (const t of texts) assert.ok(!said.includes(t), `it holds no name and no line: "${t}" in ${said.slice(0, 300)}`);
};
const ACTOR = { user_id: CALLER.id, email: CALLER.email, type: 'human_user' };
/** A world already holding a project and an objective with its three lines, each account's own. */
function seeded(): { world: World; project: string; objective: string; theirProject: string; theirObjective: string } {
  const world = worldOf();
  const p = (user: string, name: string): string => { const row = { id: idOf(world), user_id: user, name, created_at: tick(world) }; world.projects.push(row); return row.id; };
  const o = (user: string, project: string, name: string): string => { const now = tick(world); const row = { id: idOf(world), user_id: user, project_id: project, name, status: 'open', created_at: now, updated_at: now }; world.objectives.push(row); return row.id; };
  const l = (user: string, objective: string, texts: string[]): void => texts.forEach((text, i) => world.lines.push({ id: idOf(world), user_id: user, objective_id: objective, no: i + 1, text, created_at: tick(world) }));
  const project = p(CALLER.id, LANTERN);
  const objective = o(CALLER.id, project, CARILLON);
  l(CALLER.id, objective, LINES);
  const theirProject = p(OTHER.id, 'Their made-up vault');
  const theirObjective = o(OTHER.id, theirProject, 'Their made-up objective');
  l(OTHER.id, theirObjective, ['Their made-up line one', 'Their made-up line two']);
  return { world, project, objective, theirProject, theirObjective };
}
const snapshot = (world: World): string => JSON.stringify([world.projects, world.objectives, world.lines]);

/** The five handlers, each with a body it would take. */
const HANDLERS: [string, string, string[], (r: Record<string, Handler>, req: Request, id: string) => Promise<Answer>, Row][] = [
  [PROJECTS_ROUTE, 'POST', ['name'], (r, req) => r.POST(req), { name: KILN }],
  [OBJECTIVES_ROUTE, 'GET', [], (r, req) => r.GET(req), {}],
  [OBJECTIVES_ROUTE, 'POST', ['project', 'objective', 'descriptions'], (r, req) => r.POST(req), { project: NO_SUCH_ID, objective: 'A made-up objective', descriptions: LINES.join('\n') }],
  [OBJECTIVE_ROUTE, 'PATCH', ['status'], (r, req, id) => r.PATCH(req, idd(id)), { status: 'parked' }],
  [LINES_ROUTE, 'POST', ['descriptions'], (r, req, id) => r.POST(req, idd(id)), { descriptions: 'One more made-up line' }],
];

test('R1a THE GATE: each of the five handlers refuses a missing cookie 401 before any query, and an email of no user 404 with the one user lookup alone — and (LOOKUP-EXACT-01 (2026-12-24)) an address in another case is the address of no user: the same 404, the user found by equality (until then: the email read case-insensitively, the house\'s way); the four files export exactly the five', async () => {
  for (const [file, method, , run, body] of HANDLERS) {
    const request = (): Request => send(method, method === 'GET' ? undefined : body);
    const closed = seeded();
    closed.world.email = null;
    const shut = await quiet(() => run(routeOf(closed.world, file), request(), closed.objective));
    assert.deepEqual([shut.status, shut.body, closed.world.calls], [401, { error: 'Unauthorized' }, ['getVerifiedEmail']], `${file} ${method}: 401 before any query`);
    const stranger = seeded();
    stranger.world.email = 'nobody@made-up.example';
    const before = snapshot(stranger.world);
    const unknown = await quiet(() => run(routeOf(stranger.world, file), request(), stranger.objective));
    assert.deepEqual([unknown.status, unknown.body, stranger.world.calls], [404, { error: 'User not found' }, GATE], `${file} ${method}: 404 with the lookup alone`);
    assert.equal(snapshot(stranger.world), before);
    const shouting = seeded();
    shouting.world.email = CALLER.email.toUpperCase();
    const answer = await quiet(() => run(routeOf(shouting.world, file), request(), shouting.objective));
    assert.deepEqual([answer.status, answer.body], [404, { error: 'User not found' }], `${file} ${method}: the user is found by equality on its address`); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — until then: not 'User not found', "the email is read case-insensitively"
    assert.deepEqual(shouting.world.calls, GATE, `${file} ${method}: the gate's two calls alone`); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — until then: more than two calls, "past the gate"
  }
  const exported = (file: string): string[] => Object.keys(routeOf(worldOf(), file)).filter((k) => k !== '__esModule').sort();
  assert.deepEqual(ROUTES.map(exported), [['POST'], ['GET', 'POST'], ['PATCH'], ['POST']]);
});

test('R1b THE BODY AND THE FIELDS: over 1 MiB 413 before it is parsed; not JSON 400; a stray field 400 naming it; each field\'s refusal by name, in the rules\' own order — each before any query but the user\'s, nothing written', async () => {
  const writes = HANDLERS.filter(([, method]) => method !== 'GET');
  assert.equal(writes.length, 4);
  for (const [file, method, fields, run, body] of writes) {
    const tryIt = async (request: Request): Promise<Answer> => {
      const { world, objective } = seeded();
      const before = snapshot(world);
      const answer = await quiet(() => run(routeOf(world, file), request, objective));
      assert.deepEqual(world.calls, GATE, `${file} ${method}: refused before any query but the user's`);
      assert.deepEqual([snapshot(world), world.audits], [before, []], `${file} ${method}: nothing written`);
      return answer;
    };
    const large = await tryIt(send(method, JSON.stringify({ ...body, [fields[0]]: 'x'.repeat(1024 * 1024) })));
    assert.deepEqual([large.status, large.body], [413, { error: 'The request is over 1 MiB' }], `${file} ${method}`);
    const declared = await tryIt(send(method, body, { 'content-length': String(1024 * 1024 + 1) }));
    assert.equal(declared.status, 413, `${file} ${method}: by its declared length`);
    for (const notJson of ['{', 'made-up words', '']) {
      const answer = await tryIt(send(method, notJson === '' ? undefined : notJson));
      assert.deepEqual([answer.status, answer.body], [400, { error: BODY_NOT_JSON_WORDS }], `${file} ${method}: ${JSON.stringify(notJson)}`);
    }
    const stray = await tryIt(send(method, { ...body, colour: 'made-up' }));
    assert.deepEqual([stray.status, stray.body], [400, { error: unknownFieldWords('colour'), field: 'colour' }], `${file} ${method}`);
    assert.equal(unknownFieldWords('colour'), 'colour is not a field here');
    // No field at all: the first field's own refusal.
    const none = await tryIt(send(method, {}));
    assert.deepEqual([none.status, none.body.field], [400, fields[0]], `${file} ${method}: ${JSON.stringify(none.body)}`);
    const list = await tryIt(send(method, [body]));
    assert.deepEqual([list.status, list.body.field], [400, fields[0]], `${file} ${method}: a list is no fields`);
  }
  const refusedBy = async (file: string, body: Row, field: string, said: string): Promise<void> => {
    const [, method, , run] = HANDLERS.find(([f, m]) => f === file && m !== 'GET')!;
    const { world, objective } = seeded();
    const before = snapshot(world);
    const answer = await quiet(() => run(routeOf(world, file), send(method, body), objective));
    assert.deepEqual([answer.status, answer.body, world.calls, snapshot(world), world.audits], [400, { error: said, field }, GATE, before, []], `${file}: ${JSON.stringify(body).slice(0, 90)}`);
  };
  // The project.
  await refusedBy(PROJECTS_ROUTE, {}, 'name', 'Name the project');
  await refusedBy(PROJECTS_ROUTE, { name: '  ' }, 'name', 'Name the project');
  await refusedBy(PROJECTS_ROUTE, { name: 7 }, 'name', 'name must be words');
  await refusedBy(PROJECTS_ROUTE, { name: 'Made\nup' }, 'name', 'A name is one line');
  await refusedBy(PROJECTS_ROUTE, { name: 'a'.repeat(81) }, 'name', 'A project name is at most 80 characters');
  // The kick-off: the project, then the objective, then the descriptions.
  const kick = { project: NO_SUCH_ID, objective: 'A made-up objective', descriptions: LINES.join('\n') };
  await refusedBy(OBJECTIVES_ROUTE, { objective: 7, descriptions: 7 }, 'project', 'Pick a project');
  await refusedBy(OBJECTIVES_ROUTE, { ...kick, project: '' }, 'project', 'Pick a project');
  await refusedBy(OBJECTIVES_ROUTE, { ...kick, project: LANTERN }, 'project', 'Pick a project');
  await refusedBy(OBJECTIVES_ROUTE, { project: NO_SUCH_ID, descriptions: 7 }, 'objective', 'Name the objective');
  await refusedBy(OBJECTIVES_ROUTE, { ...kick, objective: null }, 'objective', 'objective must be words');
  await refusedBy(OBJECTIVES_ROUTE, { ...kick, objective: 'Made\rup' }, 'objective', 'A name is one line');
  await refusedBy(OBJECTIVES_ROUTE, { ...kick, objective: 'a'.repeat(201) }, 'objective', 'An objective name is at most 200 characters');
  await refusedBy(OBJECTIVES_ROUTE, { project: NO_SUCH_ID, objective: 'A made-up objective' }, 'descriptions', 'Type at least one description, one per line');
  await refusedBy(OBJECTIVES_ROUTE, { ...kick, descriptions: ' \n ' }, 'descriptions', 'Type at least one description, one per line');
  await refusedBy(OBJECTIVES_ROUTE, { ...kick, descriptions: LINES }, 'descriptions', 'descriptions must be words');
  await refusedBy(OBJECTIVES_ROUTE, { ...kick, descriptions: Array.from({ length: 101 }, (_, i) => `l${i}`).join('\n') }, 'descriptions', 'At most 100 descriptions at once');
  await refusedBy(OBJECTIVES_ROUTE, { ...kick, descriptions: `ok\n${'a'.repeat(501)}` }, 'descriptions', 'Description 2 is over 500 characters');
  // The status.
  await refusedBy(OBJECTIVE_ROUTE, { status: 'done' }, 'status', 'Pick Open or Parked');
  await refusedBy(OBJECTIVE_ROUTE, { status: 'Open' }, 'status', 'Pick Open or Parked');
  // More descriptions.
  await refusedBy(LINES_ROUTE, { descriptions: '' }, 'descriptions', 'Type at least one description, one per line');
  await refusedBy(LINES_ROUTE, { descriptions: 7 }, 'descriptions', 'descriptions must be words');
  await refusedBy(LINES_ROUTE, { descriptions: 'a'.repeat(501) }, 'descriptions', 'Description 1 is over 500 characters');
});

test('R1c THE PROJECT: the row written with the caller\'s id by ONE insert — no lookup asked before it; ONE audit row after the write holding the name\'s fingerprint and never the name; the same name in another case 409 in words, caught from the insert; another account\'s same name is no bar; any other fault is the house\'s fault line', async () => {
  const world = worldOf();
  const made = await quiet(() => routeOf(world, PROJECTS_ROUTE).POST(send('POST', { name: `  ${LANTERN}  ` })));
  assert.deepEqual(world.calls, [...GATE, 'work_log_projects.create', 'audit'], 'one insert, then the audit — no lookup asked of the stand-in');
  assert.equal(world.projects.length, 1);
  const row = world.projects[0];
  assert.deepEqual([made.status, made.body], [201, { id: row.id, name: LANTERN }]);
  assert.deepEqual([row.user_id, row.name], [CALLER.id, LANTERN]);
  assert.ok(isId(row.id));
  assert.deepEqual(world.audits, [{
    actor: ACTOR,
    action: { type: 'system_other', description: 'Added a project to the work log' },
    target: { table: 'work_log_projects', id: row.id },
    payload: { after: { name: fingerprintOf(LANTERN) } },
  }]);
  holdsNoText(world.audits, [LANTERN, 'Madeup', 'Lantern']);
  // The same name in another case: 409, from the insert — still no lookup.
  world.calls = [];
  const taken = await quiet(() => routeOf(world, PROJECTS_ROUTE).POST(send('POST', { name: LANTERN.toUpperCase() })));
  assert.deepEqual([taken.status, taken.body], [409, { error: `${LANTERN.toUpperCase()} is already one of your projects`, field: 'name' }]);
  assert.deepEqual(world.calls, [...GATE, 'work_log_projects.create'], 'caught from the insert: no lookup, no audit');
  assert.deepEqual([world.projects.length, world.audits.length], [1, 1]);
  // Another account's same name is no bar.
  world.email = OTHER.email;
  const theirs = await quiet(() => routeOf(world, PROJECTS_ROUTE).POST(send('POST', { name: LANTERN })));
  assert.equal(theirs.status, 201);
  assert.deepEqual(world.projects.map((p) => [p.user_id, p.name]), [[CALLER.id, LANTERN], [OTHER.id, LANTERN]]);
  // Any other fault: the house's fault line, nothing of the name in it.
  const broken = worldOf();
  broken.fault = { call: 'work_log_projects.create', nth: 1, error: new Error(`made-up fault carrying ${KILN}`) };
  const fault = await quiet(() => routeOf(broken, PROJECTS_ROUTE).POST(send('POST', { name: KILN })));
  assert.deepEqual([fault.status, fault.body, broken.audits, broken.projects], [500, { error: 'Failed to add the project', label: 'Work log projects POST' }, [], []]);
  assert.equal((fault.thrown as Error).name, 'WorkLogFault');
  holdsNoText(fault, [KILN]);
  // The route asks no name of the database but through its insert.
  const route = code(PROJECTS_ROUTE);
  assert.equal(count(route, 'prisma.work_log_projects.'), 1);
  assert.doesNotMatch(route, /findFirst\(\{ where: \{[^}]*name|findUnique|findMany|\$transaction|\$queryRaw|\$executeRaw/);
});

test('R1d THE KICK-OFF: the caller\'s own project, then ONE transaction — the objective, open, and its lines numbered 1..n in the order typed; ONE audit row with no name and no line; another account\'s project and one that never was answer the same 404, nothing written; a taken name (another case) 409 and the transaction rolled back; a fault on the lines rolls the objective back with no audit; a unique violation anywhere else is a fault', async () => {
  const { world, project, theirProject } = seeded();
  world.objectives = world.objectives.filter((o) => o.user_id !== CALLER.id);
  world.lines = world.lines.filter((l) => l.user_id !== CALLER.id);
  const typed = [LINES[2], LINES[0], LINES[1]];
  const made = await quiet(() => routeOf(world, OBJECTIVES_ROUTE).POST(send('POST', { project, objective: ` ${CARILLON} `, descriptions: `${typed[0]}\r\n\n  ${typed[1]}\n${typed[2]}\n` })));
  assert.deepEqual(world.calls, [...GATE, 'work_log_projects.findFirst', '$transaction', 'tx.work_log_objectives.create', 'tx.work_log_descriptions.createMany', 'audit']);
  const mine = world.objectives.filter((o) => o.user_id === CALLER.id);
  assert.equal(mine.length, 1);
  assert.deepEqual([made.status, made.body], [201, { id: mine[0].id }]);
  assert.deepEqual([mine[0].project_id, mine[0].name, mine[0].status], [project, CARILLON, 'open']);
  assert.deepEqual(world.lines.filter((l) => l.objective_id === mine[0].id).map((l) => [l.user_id, l.no, l.text]), typed.map((t, i) => [CALLER.id, i + 1, t]));
  scoped(world);
  assert.deepEqual(world.audits, [{
    actor: ACTOR,
    action: { type: 'system_other', description: 'Kicked off an objective with 3 descriptions' },
    target: { table: 'work_log_objectives', id: mine[0].id },
    payload: { after: { project, status: 'open', name: fingerprintOf(CARILLON), descriptions: typed.map((t, i) => ({ no: i + 1, ...fingerprintOf(t) })) } },
  }]);
  holdsNoText(world.audits, [CARILLON, LANTERN, ...LINES, 'carillon', 'valve']);
  // One line: the audit's words say one description.
  const one = await quiet(() => routeOf(world, OBJECTIVES_ROUTE).POST(send('POST', { project, objective: 'A second made-up objective', descriptions: LINES[0] })));
  assert.equal(one.status, 201);
  assert.equal((world.audits[1].action as Row).description, 'Kicked off an objective with 1 description');

  // Another account's project, and one that never was: the same 404, nothing written.
  for (const picked404 of [theirProject, NO_SUCH_ID]) {
    const before = snapshot(world);
    world.calls = [];
    const audits: number = world.audits.length;
    const answer = await quiet(() => routeOf(world, OBJECTIVES_ROUTE).POST(send('POST', { project: picked404, objective: 'A third made-up objective', descriptions: LINES.join('\n') })));
    assert.deepEqual([answer.status, answer.body], [404, { error: 'No such project in your list', field: 'project' }], picked404);
    assert.deepEqual(world.calls, [...GATE, 'work_log_projects.findFirst']);
    assert.deepEqual([snapshot(world), world.audits.length], [before, audits]);
  }
  // A taken name, in another case: 409 from the objective's own insert, the transaction rolled back.
  {
    const before = snapshot(world);
    world.calls = [];
    const audits: number = world.audits.length;
    const answer = await quiet(() => routeOf(world, OBJECTIVES_ROUTE).POST(send('POST', { project, objective: CARILLON.toUpperCase(), descriptions: LINES.join('\n') })));
    assert.deepEqual([answer.status, answer.body], [409, { error: `${LANTERN} already holds an objective named ${CARILLON.toUpperCase()}`, field: 'objective' }]);
    assert.deepEqual(world.calls, [...GATE, 'work_log_projects.findFirst', '$transaction', 'tx.work_log_objectives.create'], 'no lookup before the insert; no line, no audit after it');
    assert.deepEqual([snapshot(world), world.audits.length], [before, audits]);
  }
  // The same name under another project of the caller's is no bar.
  {
    world.projects.push({ id: idOf(world), user_id: CALLER.id, name: KILN, created_at: tick(world) });
    const kiln = world.projects[world.projects.length - 1].id;
    const answer = await quiet(() => routeOf(world, OBJECTIVES_ROUTE).POST(send('POST', { project: kiln, objective: CARILLON, descriptions: LINES[0] })));
    assert.equal(answer.status, 201);
  }
  // A fault on the lines rolls the objective back: no objective, no line, no audit; the house's fault line, nothing of the text.
  for (const error of [new Error(`made-up fault carrying ${LINES[1]}`), uniqueViolation('work_log_descriptions_objective_id_no_key')]) {
    const before = snapshot(world);
    world.calls = [];
    const audits: number = world.audits.length;
    world.fault = { call: 'tx.work_log_descriptions.createMany', nth: 1, error };
    const answer = await quiet(() => routeOf(world, OBJECTIVES_ROUTE).POST(send('POST', { project, objective: 'A made-up objective that is rolled back', descriptions: LINES.join('\n') })));
    assert.deepEqual([answer.status, answer.body], [500, { error: 'Failed to kick off the objective', label: 'Work log objectives POST' }], 'a fault — a unique violation off the objective\'s own insert too');
    assert.deepEqual(world.calls, [...GATE, 'work_log_projects.findFirst', '$transaction', 'tx.work_log_objectives.create', 'tx.work_log_descriptions.createMany']);
    assert.deepEqual([snapshot(world), world.audits.length], [before, audits], 'rolled back: no objective kept, no audit');
    assert.equal((answer.thrown as Error).name, 'WorkLogFault');
    holdsNoText(answer, [...LINES, 'rolled back']);
  }
  // The lines are written inside the transaction, in one statement.
  const route = code(OBJECTIVES_ROUTE);
  assert.deepEqual([count(route, 'tx.work_log_descriptions.createMany('), count(route, 'prisma.work_log_descriptions'), count(route, 'tx.work_log_objectives.create(')], [1, 0, 1]);
  assert.match(route, /if \(error instanceof Prisma\.PrismaClientKnownRequestError && error\.code === 'P2002'\) throw new ObjectiveNameTaken\(\);/);
  assert.match(route, /if \(!\(error instanceof ObjectiveNameTaken\)\) throw error;/);
  assert.doesNotMatch(route, /mode: 'insensitive' \} \}, select|name: \{ equals/);
});

// OBJECTIVES-01b (2026-12-24): re-pointed — two reads stand before the tree, which is still ONE query; the answer is tasksOnLinesOf's, with no task on a line here.
// OBJECTIVES-01c (2026-12-25): re-pointed — the three reads are one transaction (its snapshot is objectives01c.test.ts's).
test('R1e THE READ: the tree is still ONE query, two reads before it, every level naming the caller — the caller\'s projects, objectives and lines alone, in the answer\'s orders; another account\'s in no part of it', async () => {
  const { world, project, objective } = seeded();
  world.projects.push({ id: idOf(world), user_id: CALLER.id, name: KILN, created_at: tick(world) });
  // Rows that could only be read by a level that does not name the caller: another account's objective under the caller's project, and its line under the caller's objective.
  const strayObjective = { id: idOf(world), user_id: OTHER.id, project_id: project, name: 'Their stray made-up objective', status: 'open', created_at: tick(world), updated_at: tick(world) };
  world.objectives.push(strayObjective);
  world.lines.push({ id: idOf(world), user_id: OTHER.id, objective_id: objective, no: 9, text: 'Their stray made-up line', created_at: tick(world) });
  const answer = await quiet(() => routeOf(world, OBJECTIVES_ROUTE).GET(send('GET', undefined)));
  assert.equal(answer.status, 200);
  assert.deepEqual(world.calls, [...GATE, 'work_log_line_tasks.findMany', 'work_log_tasks.findMany', 'work_log_projects.findMany', '$transaction'], 'the tree is one query; the three, one transaction');
  assert.deepEqual([...new Set(world.wheres.map((w) => w.call))].sort(), ['work_log_line_tasks.findMany', 'work_log_projects.findMany', 'work_log_projects.findMany → objectives', 'work_log_projects.findMany → objectives → descriptions', 'work_log_tasks.findMany'], 'the two reads and all three levels were asked a where');
  scoped(world);
  const body = answer.body as unknown as LinesAnswer;
  assert.deepEqual(body.projects.map((p) => p.name), [KILN, LANTERN]);
  assert.deepEqual(body.objectives.map((o) => [o.project, o.name, o.status, o.descriptions]), [[LANTERN, CARILLON, 'open', 3]]);
  assert.deepEqual(body.descriptions.map((d) => [d.project, d.objective, d.no, d.text]), LINES.map((t, i) => [LANTERN, CARILLON, i + 1, t]));
  assert.ok(!JSON.stringify(body).includes('Their'), 'another account\'s project, objective and line are in no part of the answer');
  assert.deepEqual(body, JSON.parse(JSON.stringify(tasksOnLinesOf(objectivesAnswerOf([
    { id: world.projects[2].id, name: KILN, objectives: [] },
    { id: project, name: LANTERN, objectives: [{ ...world.objectives[0], descriptions: world.lines.filter((l) => l.user_id === CALLER.id) }] },
  ]), [], []))));
  assert.deepEqual(world.audits, [], 'a read writes no audit row');
  // An account with nothing.
  const empty = worldOf();
  const none = await quiet(() => routeOf(empty, OBJECTIVES_ROUTE).GET(send('GET', undefined)));
  assert.deepEqual([none.status, none.body], [200, { projects: [], objectives: [], descriptions: [], tasks: [] }]);
  // A fault: the house's line.
  const broken = seeded().world;
  broken.fault = { call: 'work_log_projects.findMany', nth: 1, error: new Error(`made-up fault carrying ${LINES[0]}`) };
  const fault = await quiet(() => routeOf(broken, OBJECTIVES_ROUTE).GET(send('GET', undefined)));
  assert.deepEqual([fault.status, fault.body], [500, { error: 'Failed to read the objectives', label: 'Work log objectives GET' }]);
  holdsNoText(fault, LINES);
});

test('R1f THE STATUS: set, with ONE audit row holding before and after; the same status writes nothing; an id of no shape, of no objective, or of another account\'s answers the same 404, nothing written', async () => {
  const { world, objective, theirObjective } = seeded();
  const changedAt = world.objectives[0].updated_at.getTime();
  const set = await quiet(() => routeOf(world, OBJECTIVE_ROUTE).PATCH(send('PATCH', { status: 'parked' }), idd(objective)));
  assert.deepEqual([set.status, set.body], [200, { status: 'parked', changed: true }]);
  assert.deepEqual(world.calls, [...GATE, 'work_log_objectives.findFirst', 'work_log_objectives.update', 'audit']);
  scoped(world);
  assert.deepEqual(world.wheres.map((w) => w.where), [{ id: objective, user_id: CALLER.id }, { id: objective, user_id: CALLER.id }]);
  assert.equal(world.objectives[0].status, 'parked');
  assert.ok(world.objectives[0].updated_at.getTime() > changedAt, 'its last change moved');
  assert.deepEqual(world.audits, [{
    actor: ACTOR,
    action: { type: 'system_other', description: 'Set an objective from Open to Parked' },
    target: { table: 'work_log_objectives', id: objective },
    payload: { before: { status: 'open' }, after: { status: 'parked' } },
  }]);
  // The same status again: nothing written, no audit.
  world.calls = [];
  const before = snapshot(world);
  const same = await quiet(() => routeOf(world, OBJECTIVE_ROUTE).PATCH(send('PATCH', { status: 'parked' }), idd(objective)));
  assert.deepEqual([same.status, same.body, world.calls, snapshot(world), world.audits.length], [200, { status: 'parked', changed: false }, [...GATE, 'work_log_objectives.findFirst'], before, 1]);
  // And back.
  const back = await quiet(() => routeOf(world, OBJECTIVE_ROUTE).PATCH(send('PATCH', { status: 'open' }), idd(objective)));
  assert.deepEqual(back.body, { status: 'open', changed: true });
  assert.equal((world.audits[1].action as Row).description, 'Set an objective from Parked to Open');
  // No shape (before any objective is read), no objective, another account's: the same 404.
  for (const [id, calls] of [['not-an-id', GATE], [objective.toUpperCase(), GATE], [NO_SUCH_ID, [...GATE, 'work_log_objectives.findFirst']], [theirObjective, [...GATE, 'work_log_objectives.findFirst']]] as const) {
    world.calls = [];
    const was = snapshot(world);
    const answer = await quiet(() => routeOf(world, OBJECTIVE_ROUTE).PATCH(send('PATCH', { status: 'parked' }), idd(id)));
    assert.deepEqual([answer.status, answer.body], [404, { error: 'No such objective in your list' }], id);
    assert.deepEqual([world.calls, snapshot(world), world.audits.length], [[...calls], was, 2], id);
  }
  assert.equal(world.objectives.find((o) => o.id === theirObjective)?.status, 'open');
  // A stored status that is neither is thrown by name — the house's fault line, never drawn.
  world.objectives[0].status = 'done';
  const fault = await quiet(() => routeOf(world, OBJECTIVE_ROUTE).PATCH(send('PATCH', { status: 'parked' }), idd(objective)));
  assert.deepEqual([fault.status, fault.body], [500, { error: "Failed to set the objective's status", label: 'Work log objective PATCH' }]);
});

test('R1g MORE DESCRIPTIONS: numbered after the objective\'s last, in the order typed; the objective\'s own row written FIRST in the ONE transaction; another account\'s objective, one that never was and an id of no shape answer the same 404, nothing written; ONE audit row with the numbers and no line', async () => {
  const { world, objective, theirObjective } = seeded();
  const more = ['A fourth made-up line', 'A fifth made-up line'];
  const changedAt = world.objectives[0].updated_at.getTime();
  const added = await quiet(() => routeOf(world, LINES_ROUTE).POST(send('POST', { descriptions: `\n${more[0]}  \r\n${more[1]}` }), idd(objective)));
  assert.deepEqual([added.status, added.body], [201, { added: 2, from: 4 }]);
  assert.deepEqual(world.calls, [...GATE, '$transaction', 'tx.work_log_objectives.updateMany', 'tx.work_log_descriptions.aggregate', 'tx.work_log_descriptions.createMany', 'audit'], 'the objective\'s row is written first');
  scoped(world);
  assert.deepEqual(world.wheres.map((w) => w.where), [{ id: objective, user_id: CALLER.id }, { objective_id: objective, user_id: CALLER.id }]);
  assert.deepEqual(world.lines.filter((l) => l.objective_id === objective).map((l) => [l.user_id, l.no, l.text]), [...LINES, ...more].map((t, i) => [CALLER.id, i + 1, t]));
  assert.ok(world.objectives[0].updated_at.getTime() !== changedAt, 'the objective\'s last change is now');
  assert.deepEqual(world.audits, [{
    actor: ACTOR,
    action: { type: 'system_other', description: 'Added 2 descriptions to an objective' },
    target: { table: 'work_log_objectives', id: objective },
    payload: { after: { descriptions: more.map((t, i) => ({ no: 4 + i, ...fingerprintOf(t) })) } },
  }]);
  holdsNoText(world.audits, [...more, ...LINES, 'fourth', 'fifth']);
  // Once more: after the last, and one line says one description.
  const again = await quiet(() => routeOf(world, LINES_ROUTE).POST(send('POST', { descriptions: 'A sixth made-up line' }), idd(objective)));
  assert.deepEqual(again.body, { added: 1, from: 6 });
  assert.equal((world.audits[1].action as Row).description, 'Added 1 description to an objective');
  // An objective with no line yet starts at 1.
  const bare = { id: idOf(world), user_id: CALLER.id, project_id: world.projects[0].id, name: 'A made-up bare objective', status: 'open', created_at: tick(world), updated_at: tick(world) };
  world.objectives.push(bare);
  const first = await quiet(() => routeOf(world, LINES_ROUTE).POST(send('POST', { descriptions: more.join('\n') }), idd(bare.id)));
  assert.deepEqual(first.body, { added: 2, from: 1 });
  // The same 404, nothing written.
  for (const [id, calls] of [['not-an-id', GATE], [NO_SUCH_ID, [...GATE, '$transaction', 'tx.work_log_objectives.updateMany']], [theirObjective, [...GATE, '$transaction', 'tx.work_log_objectives.updateMany']]] as const) {
    world.calls = [];
    const was = snapshot(world);
    const audits: number = world.audits.length;
    const answer = await quiet(() => routeOf(world, LINES_ROUTE).POST(send('POST', { descriptions: more.join('\n') }), idd(id)));
    assert.deepEqual([answer.status, answer.body], [404, { error: 'No such objective in your list' }], id);
    assert.deepEqual([world.calls, snapshot(world), world.audits.length], [[...calls], was, audits], id);
  }
  // A fault on the lines rolls the objective's row back: no audit, the house's fault line.
  {
    const was = snapshot(world);
    const audits: number = world.audits.length;
    world.fault = { call: 'tx.work_log_descriptions.createMany', nth: 1, error: new Error(`made-up fault carrying ${more[0]}`) };
    const answer = await quiet(() => routeOf(world, LINES_ROUTE).POST(send('POST', { descriptions: more.join('\n') }), idd(objective)));
    assert.deepEqual([answer.status, answer.body, snapshot(world), world.audits.length], [500, { error: 'Failed to add the descriptions', label: 'Work log descriptions POST' }, was, audits]);
    holdsNoText(answer, more);
  }
});

test('R1h THE FOUR FILES: each opens with the cookie and the user lookup, the house\'s way, before anything is read; every prisma call names the caller; no paid call, no fetch, nothing logged; each fault goes through faultOf; each audit row is written after its write', () => {
  for (const file of ROUTES) {
    const route = code(file);
    const handlers = route.split(/export async function /).slice(1);
    for (const handler of handlers) {
      const opens = handler.slice(handler.indexOf('try {') + 5).trim();
      assert.ok(opens.startsWith([
        'const userEmail = await getVerifiedEmail();',
        "    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
        "    const user = await prisma.users.findFirst({ where: { email: userEmail } });", // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
        "    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });",
      ].join('\n')), `${file}: ${handler.slice(0, 20)} opens with the gate`);
      assert.match(handler, /\} catch \(error\) \{\s*return failClosedResponse\('Work log [a-z]+ (GET|POST|PATCH)', (?:'[^']+'|"[^"]+"), faultOf\(error\)\);\s*\}\s*\}\s*$/, `${file}: its fault is faultOf's`);
      const audit = handler.indexOf('await writeAuditLog(');
      if (audit >= 0) assert.ok(audit > handler.lastIndexOf('prisma.'), `${file}: the audit row is written after its write`);
    }
    for (const call of route.match(/(?:prisma|tx)\.work_log_\w+\.\w+\((?:.|\n)*?\);/g) ?? []) assert.match(call, /user_id: user\.id/, `${file}: ${call.slice(0, 60)} names the caller`);
    assert.equal(count(route, "mode: 'insensitive'"), 0, `${file}: no lookup of the route reads case-insensitively`); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — until then: one per handler, "only the user lookup reads case-insensitively"
    assert.doesNotMatch(route, /console\.|fetch\(|process\.env|rateLimit|\.delete\(|\.deleteMany\(|\.upsert\(|\$queryRaw|\$executeRaw/, file);
    assert.deepEqual([...route.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]).filter((from) => !['next/server', '@prisma/client', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/audit/writeAuditLog', '@/lib/http/failClosedResponse', '@/lib/worklog/worklog', '@/lib/worklog/worklogWords', '@/lib/worklog/objectives', '@/lib/worklog/objectivesWords', '@/lib/worklog/lineTasks'].includes(from)), [], file); // OBJECTIVES-01b (2026-12-24): lineTasks, the objectives read's
  }
  // The rules are pure: crypto and types alone.
  assert.deepEqual([...code(RULES).matchAll(/^import (type )?.* from '([^']+)';$/gm)].map((m) => [m[1] ?? '', m[2]]), [['', 'crypto'], ['type ', './worklog']]);
  assert.match(code(RULES), /\} from '\.\/objectivesWords';/);
  assert.doesNotMatch(code(RULES), /console\.|Date\.now|new Date\(|prisma|fetch\(/);
});

// ─── W1 THE WORDS ───────────────────────────────────────────────────────────

/** Every sentence of this step, typed once here to be compared with the words file. */
const SENTENCES = [
  'Objectives', 'Descriptions', 'Project', 'Objective', 'No.', 'Description', 'Open', 'Parked',
  '+ project', '+ objective', '+ description', 'save the project', 'save the objective', 'save the descriptions',
  'choose a project', 'choose an objective',
  'Reading your objectives…', 'Your objectives could not be read — nothing is shown in their place. Reload the page to try again.', 'No project yet.', 'No objective yet.',
  'Name the project', 'A project name is at most 80 characters', 'Name the objective', 'An objective name is at most 200 characters', 'A name is one line', 'Pick a project',
  'No such project in your list', 'No such objective in your list', 'Type at least one description, one per line', 'At most 100 descriptions at once', 'Pick Open or Parked',
  'Added a project to the work log',
];
/** The pieces of the sentences that are built: none may be typed outside the words file either. */
const PIECES = [' must be words', ' is already one of your projects', ' already holds an objective named ', ' is over 500 characters', 'Kicked off an objective with ', ' to an objective', 'Set an objective from ', ' › '];

test('W1 THE WORDS: every word the two tables and the four routes say, exactly; the three shared heads, cancel and the unanswered write are the work log\'s own, read and never retyped; the words file imports the work log\'s words alone; no other file of this step types one of its sentences', () => {
  assert.deepEqual([words.OBJECTIVES_TITLE, words.DESCRIPTIONS_TITLE], ['Objectives', 'Descriptions']);
  assert.deepEqual(words.OBJECTIVES_COLUMNS.map((c) => [c.key, c.label]), [['start', 'Start Date'], ['end', 'End Date'], ['project', 'Project'], ['objective', 'Objective'], ['descriptions', 'Descriptions'], ['leftOff', 'Where I Left Off'], ['status', 'Status']]); // OBJECTIVES-01b (2026-12-24): re-pointed — seven heads (six until then)
  assert.deepEqual(words.DESCRIPTIONS_COLUMNS.map((c) => [c.key, c.label]), [['project', 'Project'], ['objective', 'Objective'], ['no', 'No.'], ['description', 'Description'], ['task', 'Task'], ['status', 'Status']]); // OBJECTIVES-01b (2026-12-24): re-pointed — six heads (four until then)
  // The three shared heads are the work log's own.
  for (const key of ['start', 'end', 'status'] as const) {
    assert.equal(words.objectivesColumnWords(key), columnWords(key));
    assert.equal(words.objectivesColumnWords(key), WORKLOG_COLUMNS.find((c) => c.key === key)?.label);
  }
  assert.deepEqual(words.OBJECTIVES_COLUMNS.map((c) => words.objectivesColumnWords(c.key)), words.OBJECTIVES_COLUMNS.map((c) => c.label));
  assert.deepEqual(words.DESCRIPTIONS_COLUMNS.map((c) => words.descriptionsColumnWords(c.key)), words.DESCRIPTIONS_COLUMNS.map((c) => c.label));
  assert.throws(() => words.objectivesColumnWords('no'), /^Error: objectivesWords: no objectives column "no"$/);
  assert.throws(() => words.descriptionsColumnWords('start'), /^Error: objectivesWords: no descriptions column "start"$/); // OBJECTIVES-01b (2026-12-24): re-pointed — 'status' until then, now one of its columns
  // The statuses, in order; a new objective is open.
  assert.deepEqual(Object.entries(words.OBJECTIVE_STATUS_WORDS), [['open', 'Open'], ['parked', 'Parked']]);
  assert.deepEqual([words.OBJECTIVE_STATUSES, words.FIRST_OBJECTIVE_STATUS], [['open', 'parked'], 'open']);
  assert.deepEqual([words.objectiveStatusWords('open'), words.objectiveStatusWords('parked')], ['Open', 'Parked']);
  assert.throws(() => words.objectiveStatusWords('done'), /^Error: objectivesWords: no status "done"$/);
  assert.ok(words.isObjectiveStatus('parked') && !words.isObjectiveStatus('toString') && !words.isObjectiveStatus(1));
  // The chips, the picks, the states.
  assert.deepEqual([words.ADD_PROJECT_WORDS, words.ADD_OBJECTIVE_WORDS, words.ADD_DESCRIPTION_WORDS], ['+ project', '+ objective', '+ description']);
  assert.deepEqual([words.SAVE_PROJECT_WORDS, words.SAVE_OBJECTIVE_WORDS, words.SAVE_DESCRIPTIONS_WORDS], ['save the project', 'save the objective', 'save the descriptions']);
  assert.deepEqual([words.OBJECTIVES_CANCEL_WORDS, words.OBJECTIVES_WRITE_FAILED_WORDS], [CANCEL_WORDS, WRITE_FAILED_WORDS]);
  assert.deepEqual([words.CHOOSE_PROJECT_WORDS, words.CHOOSE_OBJECTIVE_WORDS, words.objectivePickWords(LANTERN, CARILLON)], ['choose a project', 'choose an objective', `${LANTERN} › ${CARILLON}`]);
  assert.deepEqual([words.OBJECTIVES_READING_WORDS, words.OBJECTIVES_UNREADABLE_WORDS, words.NO_PROJECT_WORDS, words.NO_OBJECTIVE_WORDS], [
    'Reading your objectives…', 'Your objectives could not be read — nothing is shown in their place. Reload the page to try again.', 'No project yet.', 'No objective yet.',
  ]);
  // The refusals.
  assert.deepEqual([
    words.PROJECT_NAME_BLANK_WORDS, words.PROJECT_NAME_TOO_LONG_WORDS, words.OBJECTIVE_NAME_BLANK_WORDS, words.OBJECTIVE_NAME_TOO_LONG_WORDS, words.NAME_ONE_LINE_WORDS, words.notWordsWords('objective'),
    words.projectTakenWords(LANTERN), words.objectiveTakenWords(LANTERN, CARILLON), words.PICK_PROJECT_WORDS, words.PROJECT_NOT_FOUND_WORDS, words.OBJECTIVE_NOT_FOUND_WORDS,
    words.DESCRIPTIONS_BLANK_WORDS, words.DESCRIPTIONS_TOO_MANY_WORDS, words.descriptionTooLongWords(7), words.OBJECTIVE_STATUS_UNKNOWN_WORDS,
  ], [
    'Name the project', 'A project name is at most 80 characters', 'Name the objective', 'An objective name is at most 200 characters', 'A name is one line', 'objective must be words',
    `${LANTERN} is already one of your projects`, `${LANTERN} already holds an objective named ${CARILLON}`, 'Pick a project', 'No such project in your list', 'No such objective in your list',
    'Type at least one description, one per line', 'At most 100 descriptions at once', 'Description 7 is over 500 characters', 'Pick Open or Parked',
  ]);
  // The audit rows' words.
  assert.deepEqual([
    words.PROJECT_ADDED_WORDS, words.kickedOffWords(1), words.kickedOffWords(2), words.kickedOffWords(100), words.descriptionsAddedWords(1), words.descriptionsAddedWords(3),
    words.objectiveStatusSetWords('open', 'parked'), words.objectiveStatusSetWords('parked', 'open'),
  ], [
    'Added a project to the work log', 'Kicked off an objective with 1 description', 'Kicked off an objective with 2 descriptions', 'Kicked off an objective with 100 descriptions',
    'Added 1 description to an objective', 'Added 3 descriptions to an objective', 'Set an objective from Open to Parked', 'Set an objective from Parked to Open',
  ]);
  // The words file: the work log's words alone, and each shared word read from them.
  const file = code(WORDS);
  assert.deepEqual([...file.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]), ['./worklogWords']);
  assert.match(file, /^import \{ CANCEL_WORDS, WRITE_FAILED_WORDS, columnWords \} from '\.\/worklogWords';$/m);
  assert.deepEqual([count(file, "columnWords('start')"), count(file, "columnWords('end')"), count(file, "columnWords('status')")], [1, 1, 2]); // OBJECTIVES-01b (2026-12-24): re-pointed — Status heads both tables (one until then)
  for (const shared of ['Start Date', 'End Date', "'Status'", `'${CANCEL_WORDS}'`, WRITE_FAILED_WORDS]) assert.ok(!file.includes(shared), `the words file does not retype ${shared}`);
  assert.doesNotMatch(file, /createHash|prisma|console\.|Date\.now|new Date\(/);
  // Each sentence is typed in the words file, and in no other file of this step.
  for (const sentence of [...SENTENCES, ...PIECES]) assert.ok(file.includes(sentence), `the words file types: ${sentence}`);
  const typedIn = (text: string, sentence: string): boolean => /^[A-Z][a-z]+\.?$/.test(sentence)
    ? [`'${sentence}'`, `"${sentence}"`, `\`${sentence}\``, `>${sentence}<`].some((form) => text.includes(form))
    : text.includes(sentence);
  for (const other of [RULES, TABLE, ...ROUTES, PAGE]) {
    const text = code(other);
    for (const sentence of [...SENTENCES, ...PIECES, CANCEL_WORDS === 'cancel' ? "'cancel'" : CANCEL_WORDS, WRITE_FAILED_WORDS, 'Start Date', 'End Date', "'Status'"]) assert.ok(!typedIn(text, sentence), `${other} does not type: ${sentence}`);
  }
});

// ─── T1 THE TABLES, RENDERED ────────────────────────────────────────────────

const ZONE = 'UTC';
const P1_ID = '00000000-0000-4000-8000-0000000000a1';
const P2_ID = '00000000-0000-4000-8000-0000000000a2';
const O1_ID = '00000000-0000-4000-8000-0000000000b1';
const O2_ID = '00000000-0000-4000-8000-0000000000b2';
const LEVELS: ObjectivesAnswer = {
  projects: [{ id: P2_ID, name: KILN }, { id: P1_ID, name: LANTERN }],
  objectives: [
    { id: O1_ID, projectId: P1_ID, project: LANTERN, name: CARILLON, status: 'open', firstAt: '2026-11-03T09:00:00.000Z', lastAt: '2026-11-05T17:30:00.000Z', descriptions: 3 },
    { id: O2_ID, projectId: P2_ID, project: KILN, name: 'Fire the made-up glaze', status: 'parked', firstAt: '2026-11-01T08:00:00.000Z', lastAt: '2026-11-02T08:00:00.000Z', descriptions: 1 },
  ],
  descriptions: [
    ...LINES.map((text, i) => ({ id: `00000000-0000-4000-8000-0000000000c${i + 1}`, objectiveId: O1_ID, project: LANTERN, objective: CARILLON, no: i + 1, text })),
    { id: '00000000-0000-4000-8000-0000000000c9', objectiveId: O2_ID, project: KILN, objective: 'Fire the made-up glaze', no: 1, text: 'Mix the made-up slip' },
  ],
};
/** OBJECTIVES-01b (2026-12-24): what the tables read — the levels above (ANSWER until then), with no task on a line and none in the log. */
const ANSWER: LinesAnswer = tasksOnLinesOf(LEVELS, [], []);
const never = (): void => { throw new Error('objectives01a: a rendered view calls nothing'); };
const viewProps = (over: Partial<ObjectivesViewProps> = {}): ObjectivesViewProps => ({
  read: { kind: 'read', answer: ANSWER }, zone: ZONE,
  filters: NO_OBJECTIVES_FILTERS, onFilters: never, sort: null, onSort: never, openFilter: null, onOpenFilter: never,
  adding: null, onToggleProject: never, onToggleObjective: never, projectBlank: EMPTY_PROJECT_BLANK, onProjectBlank: never, objectiveBlank: EMPTY_OBJECTIVE_BLANK, onObjectiveBlank: never,
  onToggleNames: never, names: { held: NOTHING_HELD, onPick: never, onType: never, onSave: never, onAsk: never, onKeep: never, onYes: never, onClose: never }, // OBJECTIVES-01c (2026-12-25): the view gained two props — the names' chip and its panel, closed
  blankRefused: null, blankSaving: false, onSaveProject: never, onSaveObjective: never, onCancelBlank: never,
  picks: new Map(), rowRefused: new Map(), onPickStatus: never,
  lineFilters: NO_DESCRIPTIONS_FILTERS, onLineFilters: never, lineSort: null, onLineSort: never, lineOpenFilter: null, onLineOpenFilter: never,
  addingLines: false, onToggleLines: never, lineBlank: EMPTY_DESCRIPTION_BLANK, onLineBlank: never, lineRefused: null, lineSaving: false, onSaveLines: never, onCancelLines: never,
  openLine: null, onOpenLine: never, onCloseLine: never, taskPicked: '', onTaskPicked: never, taskSaving: false, taskRefused: null, onPutTask: never, onTakeOffTask: never, // OBJECTIVES-01b (2026-12-24): the line opened under its row
  ...over,
});
const draw = (over: Partial<ObjectivesViewProps> = {}): string => renderToStaticMarkup(React.createElement(ObjectivesView, viewProps(over)));
/** The opening tag that carries an attribute — thrown when there is not exactly one. */
function tagOf(html: string, attribute: string): string {
  const found = html.match(new RegExp(`<[a-z0-9]+(?: [^<>]*)? ${attribute}(?:="[^"]*")?(?: [^<>]*)?/?>`, 'g')) ?? [];
  assert.equal(found.length, 1, `exactly one element carries ${attribute} — ${found.length}`);
  return found[0];
}
/** An element's inner markup, by its attribute. */
function innerOf(html: string, attribute: string): string {
  const tag = tagOf(html, attribute);
  const name = /^<([a-z0-9]+)/.exec(tag)![1];
  const from = html.indexOf(tag) + tag.length;
  return html.slice(from, html.indexOf(`</${name}>`, from));
}
const has = (html: string, attribute: string): boolean => new RegExp(` ${attribute}(?:="[^"]*")?[ />]`).test(html);
const shut = (tag: string): boolean => / disabled=""/.test(tag);
const text = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
const optionsOf = (html: string): string[] => [...html.matchAll(/<option([^>]*)>([^<]*)<\/option>/g)].map((m) => `${/ disabled=""/.test(m[1]) ? '(shut) ' : ''}${text(m[2])}`);

test('T1a THE TABLES, RENDERED — the titles, the heads, the states: reading; unreadable, with and without the route\'s words; no project, and "+ objective" shut; no objective; both chips shut until the read is in; the Descriptions table absent with no objective and present with one; never an empty table', () => {
  assert.equal(typeof ObjectivesTable, 'function');
  const full = draw();
  assert.equal(text(tagOf(full, 'data-objectives-title') + innerOf(full, 'data-objectives-title')), 'Objectives');
  assert.equal(innerOf(full, 'data-descriptions-title'), 'Descriptions');
  assert.deepEqual([...full.matchAll(/ data-objectives-sort="(\w+)"[^>]*>([^<]*)</g)].map((m) => [m[1], m[2]]), [['start', 'Start Date'], ['end', 'End Date'], ['project', 'Project'], ['objective', 'Objective'], ['descriptions', 'Descriptions'], ['leftOff', 'Where I Left Off'], ['status', 'Status']]); // OBJECTIVES-01b (2026-12-24): re-pointed, this line and the four after it — the seven heads and the six
  assert.deepEqual([...full.matchAll(/ data-descriptions-sort="(\w+)"[^>]*>([^<]*)</g)].map((m) => [m[1], m[2]]), [['project', 'Project'], ['objective', 'Objective'], ['no', 'No.'], ['description', 'Description'], ['task', 'Task'], ['status', 'Status']]);
  assert.deepEqual([...full.matchAll(/ data-objectives-filter="(\w+)"/g)].map((m) => m[1]), ['start', 'end', 'project', 'objective', 'descriptions', 'leftOff', 'status'], 'every column filters');
  assert.deepEqual(OBJECTIVES_TABLE_COLUMNS.map((c) => [c.key, c.label, c.kind]), [['start', 'Start Date', 'value'], ['end', 'End Date', 'value'], ['project', 'Project', 'value'], ['objective', 'Objective', 'text'], ['descriptions', 'Descriptions', 'value'], ['leftOff', 'Where I Left Off', 'text'], ['status', 'Status', 'value']]);
  assert.deepEqual(DESCRIPTIONS_TABLE_COLUMNS.map((c) => [c.key, c.label, c.kind]), [['project', 'Project', 'value'], ['objective', 'Objective', 'value'], ['no', 'No.', 'value'], ['description', 'Description', 'text'], ['task', 'Task', 'value'], ['status', 'Status', 'value']]);
  // The chips in the controls row, in order, open once the read is in.
  assert.deepEqual([innerOf(full, 'data-objectives-add-project'), innerOf(full, 'data-objectives-add-objective'), innerOf(full, 'data-descriptions-add')], ['+ project', '+ objective', '+ description']);
  assert.ok(full.indexOf('data-objectives-title') < full.indexOf('data-objectives-add-project') && full.indexOf('data-objectives-add-project') < full.indexOf('data-objectives-add-objective') && full.indexOf('data-objectives-add-objective') < full.indexOf('data-objectives-csv'));
  assert.deepEqual([shut(tagOf(full, 'data-objectives-add-project')), shut(tagOf(full, 'data-objectives-add-objective')), shut(tagOf(full, 'data-descriptions-add'))], [false, false, false]);
  for (const state of ['data-objectives-reading', 'data-objectives-unreadable', 'data-objectives-no-project', 'data-objectives-no-objective', 'data-objectives-blank-row', 'data-descriptions-blank-row']) assert.ok(!has(full, state), `${state} is not drawn`);
  assert.ok(full.indexOf('data-objectives-table') < full.indexOf('data-descriptions-table'), 'Objectives, then Descriptions');

  // Reading — the read not in, or the zone not in: both chips shut, no table.
  for (const over of [{ read: { kind: 'reading' } }, { zone: null }] as Partial<ObjectivesViewProps>[]) {
    const reading = draw(over);
    assert.equal(innerOf(reading, 'data-objectives-reading'), 'Reading your objectives…');
    assert.deepEqual([shut(tagOf(reading, 'data-objectives-add-project')), shut(tagOf(reading, 'data-objectives-add-objective'))], [true, true], 'both chips shut until the read is in');
    assert.ok(!has(reading, 'data-objectives-table') && !has(reading, 'data-descriptions') && !has(reading, 'data-objectives-no-project'));
  }
  // Unreadable — with and without the route's words; nothing shown in their place.
  const failed = draw({ read: { kind: 'failed', words: null } });
  assert.equal(innerOf(failed, 'data-objectives-unreadable'), 'Your objectives could not be read — nothing is shown in their place. Reload the page to try again.');
  const failedSaid = draw({ read: { kind: 'failed', words: 'Failed to read the objectives' } });
  assert.equal(innerOf(failedSaid, 'data-objectives-unreadable'), 'Your objectives could not be read — nothing is shown in their place. Reload the page to try again. Failed to read the objectives');
  for (const html of [failed, failedSaid]) {
    assert.ok(/text-brand-red/.test(tagOf(html, 'data-objectives-unreadable')));
    assert.ok(!has(html, 'data-objectives-table') && !has(html, 'data-descriptions') && !has(html, 'data-objectives-no-project') && !has(html, 'data-objectives-reading'));
    assert.deepEqual([shut(tagOf(html, 'data-objectives-add-project')), shut(tagOf(html, 'data-objectives-add-objective'))], [true, true]);
  }
  // Read, no project: "+ project" open, "+ objective" shut.
  const none = draw({ read: { kind: 'read', answer: { projects: [], objectives: [], descriptions: [], tasks: [] } } }); // OBJECTIVES-01b (2026-12-24): the answer holds the log's tasks too, here and below
  assert.equal(innerOf(none, 'data-objectives-no-project'), 'No project yet.');
  assert.deepEqual([shut(tagOf(none, 'data-objectives-add-project')), shut(tagOf(none, 'data-objectives-add-objective'))], [false, true], '"+ objective" is shut while the account holds no project');
  assert.ok(!has(none, 'data-objectives-table') && !has(none, 'data-descriptions') && !has(none, 'data-objectives-no-objective'));
  // Read, a project and no objective: both open; no Descriptions table.
  const noObjective = draw({ read: { kind: 'read', answer: { projects: ANSWER.projects, objectives: [], descriptions: [], tasks: [] } } });
  assert.equal(innerOf(noObjective, 'data-objectives-no-objective'), 'No objective yet.');
  assert.deepEqual([shut(tagOf(noObjective, 'data-objectives-add-project')), shut(tagOf(noObjective, 'data-objectives-add-objective'))], [false, false]);
  assert.ok(!has(noObjective, 'data-objectives-table') && !has(noObjective, 'data-descriptions') && !has(noObjective, 'data-descriptions-title') && !has(noObjective, 'data-objectives-no-project'));
  // An answer not of the three levels' shape is unreadable, never guessed at.
  assert.deepEqual([answerOf(ANSWER), answerOf({ projects: [], objectives: [] }), answerOf(null), answerOf([])], [ANSWER, null, null, null]);
});

test('T1b THE TABLES, RENDERED — the rows and the blank rows: a row\'s cells and its status select; a pick shown at once with the select shut; a refusal under it with its field; each blank row with its boxes, its picks\' first options and its two chips; saving shuts both chips; the two classes typed whole', () => {
  const full = draw();
  // One row an objective, in the answer's order.
  assert.deepEqual([...full.matchAll(/ data-objectives-row="([^"]+)"/g)].map((m) => m[1]), [O1_ID, O2_ID]);
  const row = full.slice(full.indexOf(`data-objectives-row="${O1_ID}"`), full.indexOf(`data-objectives-row="${O2_ID}"`));
  const cells = [...row.matchAll(/<td[^>]* data-objectives-cell="(\w+)"[^>]*>((?:.|\n)*?)<\/td>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(cells.slice(0, 6).map(([k, v]) => [k, text(v)]), [['start', '2026-11-03'], ['end', '2026-11-05'], ['project', LANTERN], ['objective', CARILLON], ['descriptions', '0 of 3 done'], ['leftOff', 'Lines with no task: 1–3.']]); // OBJECTIVES-01b (2026-12-24): re-pointed — how many lines are done (their count until then), and where it was left off
  assert.deepEqual([dayWords(ANSWER.objectives[0].firstAt, ZONE), dayWords(ANSWER.objectives[0].lastAt, ZONE)], ['2026-11-03', '2026-11-05']);
  assert.ok(row.includes(`data-objectives-cell="objective" title="${CARILLON}"`), 'the objective\'s whole name is in its title');
  assert.equal(cells[6][0], 'status'); // OBJECTIVES-01b (2026-12-24): re-pointed — the seventh cell, on this line and the four after it (the sixth until then)
  assert.deepEqual(optionsOf(cells[6][1]), ['Open', 'Parked']);
  assert.match(cells[6][1], /<select [^>]*data-objectives-status-pick="true"[^>]*>/);
  assert.match(cells[6][1], /<option value="open" selected="">Open<\/option>/);
  assert.ok(!/<select[^>]* disabled=""/.test(cells[6][1]) && !has(row, 'data-objectives-row-refused'));
  // The days are the viewer's own.
  assert.match(draw({ zone: 'Pacific/Kiritimati' }), /data-objectives-cell="end">2026-11-06</);
  // A pick shows at once, the select shut until the route answers.
  const picking = draw({ picks: new Map([[O1_ID, 'parked']]) });
  const pickRow = picking.slice(picking.indexOf(`data-objectives-row="${O1_ID}"`), picking.indexOf(`data-objectives-row="${O2_ID}"`));
  assert.match(pickRow, /<select [^>]*disabled=""[^>]*data-objectives-status-pick="true"[^>]*>/);
  assert.match(pickRow, /<option value="parked" selected="">Parked<\/option>/);
  // A refusal under it, in the route's words, with its field — and the pick put back.
  const refusedRow = draw({ rowRefused: new Map([[O1_ID, { field: 'status', words: 'Pick Open or Parked' }]]) });
  assert.equal(innerOf(refusedRow, 'data-objectives-row-refused'), 'Pick Open or Parked');
  assert.match(tagOf(refusedRow, 'data-objectives-row-refused'), /text-brand-red.* data-objectives-refused-field="status"/);
  assert.match(refusedRow, /<option value="open" selected="">Open<\/option>/);

  // "+ project": a blank row FIRST, in the tint — a box under Project, every other cell the blank dash.
  const project = draw({ adding: 'project', projectBlank: { name: 'Typed made-up' } });
  assert.ok(project.indexOf('data-objectives-blank-row="project"') < project.indexOf('data-objectives-row='), 'the blank row is first');
  assert.ok(tagOf(project, 'data-objectives-blank-row').includes(OBJECTIVES_ROW_TINT) && tagOf(project, 'data-objectives-blank-said').includes(OBJECTIVES_ROW_TINT));
  assert.equal(OBJECTIVES_ROW_TINT, 'bg-amber-50');
  const blankCells = (html: string, name: string): [string, string][] => [...html.matchAll(new RegExp(`<td[^>]* data-${name}-blank-cell="(\\w+)"[^>]*>((?:.|\\n)*?)</td>`, 'g'))].map((m) => [m[1], m[2]]);
  assert.deepEqual(blankCells(project, 'objectives').map(([k, v]) => [k, /<input|<select|<textarea/.test(v) ? 'box' : text(v)]), [['start', BLANK], ['end', BLANK], ['project', 'box'], ['objective', BLANK], ['descriptions', BLANK], ['leftOff', BLANK], ['status', BLANK]]); // OBJECTIVES-01b (2026-12-24): re-pointed — the blank dash under Where I Left Off
  assert.match(tagOf(project, 'data-objectives-box="project-name"'), /^<input type="text" class="w-full min-w-\[7rem\] px-1 py-0\.5 border border-border rounded text-xs bg-white" aria-label="Project" data-objectives-box="project-name" value="Typed made-up"\/>$/);
  assert.deepEqual([innerOf(project, 'data-objectives-blank-save'), innerOf(project, 'data-objectives-blank-cancel')], ['save the project', 'cancel']);
  assert.deepEqual([shut(tagOf(project, 'data-objectives-blank-save')), shut(tagOf(project, 'data-objectives-blank-cancel')), has(project, 'data-objectives-blank-refused')], [false, false, false]);
  assert.match(tagOf(project, 'data-objectives-add-project'), /border-brand-purple.* aria-pressed="true"/);
  assert.match(tagOf(project, 'data-objectives-add-objective'), /aria-pressed="false"/);
  // The blank row stands with no objective yet — the table is drawn for it.
  const firstProject = draw({ read: { kind: 'read', answer: { projects: [], objectives: [], descriptions: [], tasks: [] } }, adding: 'project' });
  assert.ok(has(firstProject, 'data-objectives-table') && has(firstProject, 'data-objectives-blank-row') && !has(firstProject, 'data-objectives-row'));
  // Saving shuts both chips of the row; a refusal shows beside them with its field.
  const saving = draw({ adding: 'project', blankSaving: true });
  assert.deepEqual([shut(tagOf(saving, 'data-objectives-blank-save')), shut(tagOf(saving, 'data-objectives-blank-cancel'))], [true, true]);
  assert.match(tagOf(saving, 'data-objectives-blank-save'), / aria-busy="true"/);
  const refused = draw({ adding: 'project', blankRefused: { field: 'name', words: `${LANTERN} is already one of your projects` } });
  assert.equal(innerOf(refused, 'data-objectives-blank-refused'), `${LANTERN} is already one of your projects`);
  assert.match(tagOf(refused, 'data-objectives-blank-refused'), /text-brand-red.* data-objectives-refused-field="name"/);
  const unanswered = draw({ adding: 'objective', blankRefused: { field: undefined, words: WRITE_FAILED_WORDS } });
  assert.equal(innerOf(unanswered, 'data-objectives-blank-refused'), WRITE_FAILED_WORDS);
  assert.ok(!/data-objectives-refused-field/.test(tagOf(unanswered, 'data-objectives-blank-refused')));

  // "+ objective": a pick of the account's projects, a box under Objective, a textarea under Descriptions.
  const objective = draw({ adding: 'objective', objectiveBlank: { project: P1_ID, objective: 'Typed made-up', descriptions: 'one\ntwo' } });
  assert.deepEqual(blankCells(objective, 'objectives').map(([k, v]) => [k, /<input|<select|<textarea/.test(v) ? 'box' : text(v)]), [['start', BLANK], ['end', BLANK], ['project', 'box'], ['objective', 'box'], ['descriptions', 'box'], ['leftOff', BLANK], ['status', BLANK]]); // OBJECTIVES-01b (2026-12-24): re-pointed — the same
  const pick = blankCells(objective, 'objectives')[2][1];
  assert.match(pick, /^<select class="w-full min-w-\[9\.5rem\] px-1 py-0\.5 border border-border rounded text-xs bg-white" aria-label="Project" data-objectives-box="project">/);
  assert.deepEqual(optionsOf(pick), ['(shut) choose a project', KILN, LANTERN]);
  assert.match(pick, new RegExp(`<option value="${P1_ID}" selected="">${LANTERN}</option>`));
  assert.match(draw({ adding: 'objective' }), /<option value="" disabled="" selected="">choose a project<\/option>/);
  assert.match(tagOf(objective, 'data-objectives-box="objective"'), /^<input type="text" class="w-full min-w-\[7rem\] [^"]*" aria-label="Objective" data-objectives-box="objective" value="Typed made-up"\/>$/);
  assert.match(tagOf(objective, 'data-objectives-box="descriptions"'), /^<textarea rows="3" class="w-full min-w-\[22rem\] px-1 py-0\.5 border border-border rounded text-xs bg-white" aria-label="Descriptions" data-objectives-box="descriptions">$/);
  assert.deepEqual([innerOf(objective, 'data-objectives-blank-save'), innerOf(objective, 'data-objectives-blank-cancel')], ['save the objective', 'cancel']);
  assert.match(tagOf(objective, 'data-objectives-add-objective'), /border-brand-purple.* aria-pressed="true"/);
  // A row for each line typed — three at least, twelve at most.
  assert.deepEqual([LINES_ROWS_MIN, LINES_ROWS_MAX], [3, 12]);
  assert.deepEqual(['', 'a', 'a\nb\nc', 'a\nb\nc\nd', Array(12).fill('x').join('\n'), Array(40).fill('x').join('\n')].map(linesRowsOf), [3, 3, 3, 4, 12, 12]);

  // DESCRIPTIONS: one row a line, in the answer's order; a description reads whole.
  const lineRows = [...full.matchAll(/<tr[^>]* data-descriptions-row="[^"]+"[^>]*>((?:.|\n)*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<td[^>]* data-descriptions-cell="(\w+)"[^>]*>((?:.|\n)*?)<\/td>/g)].map((c) => text(c[2])));
  // A description reads whole: its words stand in a box of their own that wraps.
  assert.equal(count(full, '<span class="block whitespace-normal break-words" data-descriptions-line="true">'), 4);
  assert.deepEqual(lineRows, [...LINES.map((t, i) => [LANTERN, CARILLON, String(i + 1), t, BLANK, BLANK]), [KILN, 'Fire the made-up glaze', '1', 'Mix the made-up slip', BLANK, BLANK]]); // OBJECTIVES-01b (2026-12-24): re-pointed — Task and Status, blank while no task is on the line
  assert.ok(!has(full, 'data-descriptions-blank-row'));
  // "+ description": a blank row FIRST — a pick of the account's objectives, the same textarea.
  const lines = draw({ addingLines: true, lineBlank: { objective: O2_ID, descriptions: 'a\nb\nc\nd\ne' } });
  assert.ok(lines.indexOf('data-descriptions-blank-row') < lines.indexOf('data-descriptions-row='), 'the blank row is first');
  assert.ok(tagOf(lines, 'data-descriptions-blank-row').includes(OBJECTIVES_ROW_TINT) && tagOf(lines, 'data-descriptions-blank-said').includes(OBJECTIVES_ROW_TINT));
  assert.deepEqual(blankCells(lines, 'descriptions').map(([k, v]) => [k, /<input|<select|<textarea/.test(v) ? 'box' : text(v)]), [['project', BLANK], ['objective', 'box'], ['no', BLANK], ['description', 'box'], ['task', BLANK], ['status', BLANK]]); // OBJECTIVES-01b (2026-12-24): re-pointed — the blank dash under Task and Status
  const objectivePick = blankCells(lines, 'descriptions')[1][1];
  assert.match(objectivePick, /^<select class="w-full min-w-\[12rem\] px-1 py-0\.5 border border-border rounded text-xs bg-white" aria-label="Objective" data-descriptions-box="objective">/);
  assert.deepEqual(optionsOf(objectivePick), ['(shut) choose an objective', `${LANTERN} › ${CARILLON}`, `${KILN} › Fire the made-up glaze`]);
  assert.match(tagOf(lines, 'data-descriptions-box="descriptions"'), /^<textarea rows="5" class="w-full min-w-\[22rem\] [^"]*" aria-label="Description" data-descriptions-box="descriptions">$/);
  assert.deepEqual([innerOf(lines, 'data-descriptions-blank-save'), innerOf(lines, 'data-descriptions-blank-cancel')], ['save the descriptions', 'cancel']);
  assert.deepEqual([shut(tagOf(lines, 'data-descriptions-blank-save')), shut(tagOf(lines, 'data-descriptions-blank-cancel'))], [false, false]);
  assert.match(tagOf(lines, 'data-descriptions-add'), /border-brand-purple.* aria-pressed="true"/);
  // Its save is shut until an objective is picked, and while it is written.
  assert.ok(shut(tagOf(draw({ addingLines: true }), 'data-descriptions-blank-save')), 'no objective picked: the address is the objective\'s own');
  const savingLines = draw({ addingLines: true, lineBlank: { objective: O2_ID, descriptions: 'a' }, lineSaving: true });
  assert.deepEqual([shut(tagOf(savingLines, 'data-descriptions-blank-save')), shut(tagOf(savingLines, 'data-descriptions-blank-cancel'))], [true, true]);
  const refusedLines = draw({ addingLines: true, lineRefused: { field: 'descriptions', words: 'At most 100 descriptions at once' } });
  assert.equal(innerOf(refusedLines, 'data-descriptions-blank-refused'), 'At most 100 descriptions at once');
  assert.match(tagOf(refusedLines, 'data-descriptions-blank-refused'), /text-brand-red.* data-descriptions-refused-field="descriptions"/);

  // The two classes, typed whole: the work log's, re-pointed, without the eight cuts, with the objective's — and a description reads whole.
  const worklog = WORKLOG_TABLE_CLASS.split(' ');
  const cuts = worklog.filter((c) => /cell=(name|input|prompt|output)\]\]/.test(c));
  assert.deepEqual([worklog.length, cuts.length], [46, 8]);
  const classOf = (name: string, more: string[]): string => worklog.flatMap((c) => (c === cuts[0] ? [`[&_td[data-${name}-cell=objective]]:max-w-[24rem]`, `[&_td[data-${name}-cell=objective]]:truncate`, ...more] : cuts.includes(c) ? [] : [c.replaceAll('data-worklog-', `data-${name}-`)])).join(' ');
  assert.equal(OBJECTIVES_TABLE_CLASS, classOf('objectives', []));
  assert.equal(DESCRIPTIONS_TABLE_CLASS, classOf('descriptions', ['[&_td[data-descriptions-cell=description]]:whitespace-normal']));
  assert.deepEqual([OBJECTIVES_TABLE_CLASS.split(' ').length, DESCRIPTIONS_TABLE_CLASS.split(' ').length], [40, 41]);
  const table = code(TABLE);
  assert.ok(table.includes(`export const OBJECTIVES_TABLE_CLASS = '${OBJECTIVES_TABLE_CLASS}';`) && table.includes(`export const DESCRIPTIONS_TABLE_CLASS = '${DESCRIPTIONS_TABLE_CLASS}';`), 'each typed whole, so the styles are built');
  assert.ok(tagOf(full, 'data-objectives-table').includes(OBJECTIVES_TABLE_CLASS.replaceAll('&', '&amp;')) && tagOf(full, 'data-descriptions-table').includes(DESCRIPTIONS_TABLE_CLASS.replaceAll('&', '&amp;')));
  for (const typed of [
    "const chipOn = 'px-2 py-0.5 border border-brand-purple text-brand-purple font-semibold rounded text-xs';",
    "const box = 'w-full min-w-[7rem] px-1 py-0.5 border border-border rounded text-xs bg-white';",
    "const projectPick = 'w-full min-w-[9.5rem] px-1 py-0.5 border border-border rounded text-xs bg-white';",
    "const objectivePick = 'w-full min-w-[12rem] px-1 py-0.5 border border-border rounded text-xs bg-white';",
    "const linesBox = 'w-full min-w-[22rem] px-1 py-0.5 border border-border rounded text-xs bg-white';",
  ]) assert.ok(table.includes(typed), typed);
  // The table file: 'use client'; the rules' TYPES alone; the words from the words file; the shared table.
  assert.equal(whole(TABLE).split('\n').find((l) => l.startsWith("'use")), "'use client';");
  assert.match(table, /^import type \{ LineRow, LinesAnswer, LogTask, ObjectiveLinesRow \} from '@\/lib\/worklog\/lineTasks';$/m); // OBJECTIVES-01b (2026-12-24): re-pointed — the answer's types are the new rules' (src/lib/worklog/objectives.ts's until then)
  assert.deepEqual([count(table, "'@/lib/worklog/lineTasks'"), count(table, "'@/lib/worklog/objectives'")], [1, 0]);
  assert.match(table, /^import DataTable, \{ cellClass as cell, chipClass as chip \} from '@\/components\/table\/DataTable';$/m);
  assert.match(table, /^import \{ dayWords \} from '@\/lib\/worklog\/worklogWords';$/m);
  assert.deepEqual([count(table, 'name="objectives"'), count(table, 'name="descriptions"'), count(table, "{ name: 'objectives.csv' }"), count(table, "{ name: 'descriptions.csv' }")], [1, 1, 1, 1]);
  assert.match(table, /useEffect\(\(\) => setZone\(Intl\.DateTimeFormat\(\)\.resolvedOptions\(\)\.timeZone\), \[\]\);/);
  assert.match(table, /\}, \[writes\]\);/);
  assert.doesNotMatch(table, /localStorage|sessionStorage|document\.cookie|createHash/);
});

// ─── P1 THE PAGE AND THE LAW ────────────────────────────────────────────────

test('P1 THE PAGE AND THE LAW: /tasks imports the three levels before the work log and mounts the two, in that order, nothing else, in the Tasks container; the two-lists law says so on its three lines — :3927, :3934 and :4127', () => {
  const page = code(PAGE);
  assert.equal(page.split('\n')[0], "'use client';");
  assert.deepEqual([...page.matchAll(/^import (\w+|\{[^}]*\}) from '([^']+)';$/gm)].map((m) => [m[1], m[2]]), [
    ['AppLayout', '@/components/ui/AppLayout'], ['ToolOpener', '@/components/shell/ToolOpener'], ['{ navToolByName }', '@/lib/nav'], ['{ TOOL_GATE }', '@/lib/offer'],
    ['ObjectivesTable', '@/components/worklog/ObjectivesTable'], ['WorkLogTable', '@/components/worklog/WorkLogTable'],
  ]);
  assert.match(page, /<div className="space-y-3" data-tool-page="Tasks">\n {8}<ObjectivesTable \/>\n {8}<WorkLogTable \/>\n {6}<\/div>/);
  assert.deepEqual([...page.slice(page.indexOf('data-tool-page="Tasks"')).matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['ObjectivesTable', 'WorkLogTable'], 'the two mounts, in order, nothing else');
  assert.deepEqual([count(page, '<ObjectivesTable />'), count(page, '<WorkLogTable />')], [1, 1]);
  const said = comments(PAGE).replace(/\n \* ?/g, ' ').replace(/\s+/g, ' ');
  assert.ok(said.indexOf('WORKLOG-01b (Alex, 2026-12-22) — TASKS IS THE WORK LOG, FILLED BY HAND.') < said.indexOf('OBJECTIVES-01a (Alex, 2026-12-24) — TASKS IS KICKED OFF BY AN OBJECTIVE.'), 'the dated paragraph stands after WORKLOG-01b\'s');
  for (const part of ['Over the work log the Tasks container mounts the three levels (src/components/worklog/ObjectivesTable.tsx)', 'The two-lists law holds the container to the two mounts, in that order: ObjectivesTable, then WorkLogTable, and nothing else.']) assert.ok(said.includes(part), part);
  // The law's three lines.
  const law = whole(LAW).split('\n');
  assert.ok(law[3926].startsWith('  // WORKLOG-01b — the ruling (Alex, 2026-12-22): Tasks is THE WORK LOG, filled by hand.'), ':3927 is the WORKLOG-01b note');
  assert.ok(law[3926].endsWith('These nine lines stand where the two mounts\' nine stood, so no later line of this file moves. OBJECTIVES-01a — the ruling (Alex, 2026-12-24): Tasks is kicked off by an objective. Over the work log the container mounts the three levels (src/components/worklog/ObjectivesTable.tsx — the objectives and their descriptions): exactly the two mounts, ObjectivesTable then WorkLogTable, and nothing else. Edited on these lines, so no later line of this file moves.'), ':3927 gains OBJECTIVES-01a at its end');
  assert.equal(law[3927], "  const WORK_LOG_MOUNT = '<WorkLogTable />'; const logMounts = page.split(WORK_LOG_MOUNT).length - 1;", ':3928 stands as it is');
  assert.ok(law[3928].startsWith('  if (logMounts !== 1) twoListsFail('), ':3929 stands as it is');
  assert.equal(law[3933], "  if (pageMounts.join(' ') !== 'ObjectivesTable WorkLogTable') twoListsFail(`${TWO_LISTS_PAGE} mounts [${pageMounts.join(' ')}] in the Tasks container — exactly the three levels and then the work log, nothing else (OBJECTIVES-01a; the work log alone until then — WORKLOG-01b) (EXPENSES-01; WORK-01d; WORK-01; TASKS-ONE-02; LEDGER-01; TIME-01)`); // OBJECTIVES-01a (2026-12-24): compared to 'WorkLogTable' until then — the work log alone (WORKLOG-01b).");
  assert.ok(law[4126].startsWith('if (twoListsViolations === 0) console.log(`✔ The two-lists law passed — '), ':4127 is the ✔ line');
  assert.ok(law[4126].includes('and the page labels no pipe; the Tasks container mounts the three levels and then the work log, nothing else (OBJECTIVES-01a; the work log alone until then — WORKLOG-01b); ${STREAK_WRITERS.length} streak writers untouched'), ':4127 says the two mounts');
  assert.ok(!law[4126].includes('mounts the work log alone (WORKLOG-01b)'));
  assert.equal(count(code(LAW), "pageMounts.join(' ') !== "), 1);
  // The law and the page agree: what the law compares is what the container mounts.
  const compared = /pageMounts\.join\(' '\) !== '([^']+)'/.exec(code(LAW));
  assert.equal(compared?.[1], [...page.slice(page.indexOf('data-tool-page="Tasks"')).matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]).join(' '));
  // This step's files stand; the folders beside [key] shadow no task's address.
  for (const file of [RULES, WORDS, TABLE, ...ROUTES, MIGRATION]) assert.ok(existsSync(resolve(process.cwd(), file)), file);
  for (const folder of ['objectives', 'projects']) assert.ok(!worklogRules.ANY_KEY_SHAPE.test(folder), `${folder} is no task's key`);
});
