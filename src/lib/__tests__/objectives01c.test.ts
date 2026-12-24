/**
 * OBJECTIVES-01c (Alex, 2026-12-25): A NAME IS CHANGED, OR IT IS DELETED — a project, an objective or a description: one route
 * (PATCH and DELETE /api/worklog/names/[level]/[id]), one panel in the Objectives table, and two live routes edited because a
 * line can go now — the tables' read is one snapshot, and a task on a line writes its objective's row first.
 *   N1 THE NEW NAME · C1 THE COUNTS A DELETE CARRIES · W1 THE WORDS
 *   R1 THE GATE AND THE REFUSALS · R2 A RENAME · R3 A DELETE · R4 A WRITE CONFLICT, AND A FAULT · R5 THE ROUTE, BY CONTENT
 *   S1 THE READ · K1 THE KICK-OFF · L1 A TASK ON A LINE
 *   V1 THE PANEL, RENDERED · V2 THE BAR AND THE BLANK ROWS, RENDERED · T1 THE TABLE, RUN
 * The routes RUN on a stand-in prisma written here (objectives01a.test.ts's way: each route's code transpiled, every import
 * handed in) that honours each where and each select it is asked, cascades a delete as the foreign keys do, refuses as the
 * unique indexes, the CHECKs and the foreign keys do, moves an @updatedAt column nobody writes, keeps the isolation level it
 * was asked, and rolls a transaction back; a query runs when it is awaited, or when the transaction it was handed to runs it.
 * The views are RENDERED (renderToStaticMarkup), and the table is RUN on hooks of its own (objectives01b.test.ts's way), its
 * network the routes themselves. Every file is read through the one reader (src/lib/sourceText.ts). It pins this step's own
 * files and lines alone (PINS-01). No database, no browser, no network. Every name, line, task, account, id and day here is
 * made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { Prisma } from '@prisma/client';
import { code, comments } from '../sourceText';
import * as worklogRules from '../worklog/worklog';
import * as worklogWords from '../worklog/worklogWords';
import { SAVING_WORDS, WRITE_FAILED_WORDS, unknownFieldWords } from '../worklog/worklogWords';
import * as levelRules from '../worklog/objectives';
import { objectivesAnswerOf, type ProjectRead } from '../worklog/objectives';
import * as levelWords from '../worklog/objectivesWords';
import * as lineRules from '../worklog/lineTasks';
import { tasksOnLinesOf, type LinesAnswer, type LinkRead, type LogTaskRead } from '../worklog/lineTasks';
import * as lineWords from '../worklog/lineTasksWords';
import * as rules from '../worklog/names';
import { NAME_FIELD, holdsOf, isAsTold, linesTakenOf, newNameOf, toldOf } from '../worklog/names';
import * as words from '../worklog/namesWords';
import { NAMED_LEVELS, NAME_COUNTS, deleteQuestionWords, descriptionPickWords, isNamedLevel, type NameCount, type NameHolds, type NamedLevel } from '../worklog/namesWords';
import { BODY_NOT_JSON_WORDS } from '../operations/stopRecord';
import DataTable, { chipClass } from '@/components/table/DataTable';
import { NOTHING_HELD, NOTHING_SAID, NamesPanel, nameHoldsOf, namesOf, type NamedRow, type NamesHeld, type NamesPanelProps } from '@/components/worklog/NamesPanel';
import ObjectivesTable, {
  EMPTY_DESCRIPTION_BLANK, EMPTY_OBJECTIVE_BLANK, EMPTY_PROJECT_BLANK, NO_DESCRIPTIONS_FILTERS, NO_OBJECTIVES_FILTERS, ObjectivesView, type ObjectivesViewProps,
} from '@/components/worklog/ObjectivesTable';

Object.assign(globalThis, { React });

const RULES = 'src/lib/worklog/names.ts';
const WORDS = 'src/lib/worklog/namesWords.ts';
const NAMES_ROUTE = 'src/app/api/worklog/names/[level]/[id]/route.ts';
const PANEL = 'src/components/worklog/NamesPanel.tsx';
const TABLE = 'src/components/worklog/ObjectivesTable.tsx';
const READ_ROUTE = 'src/app/api/worklog/objectives/route.ts';
const LINE_ROUTE = 'src/app/api/worklog/descriptions/[id]/tasks/[key]/route.ts';
const MIDDLEWARE = 'src/middleware.ts';

const count = (text: string, part: string): number => text.split(part).length - 1;
/** A file's comments as one line of words. */
const said = (file: string): string => comments(file).replace(/\n\s*(?:\*|\/\/) ?/g, ' ').replace(/\s+/g, ' ');
/** What an audit row may keep of a name or a line, worked out here: its length and its sha256. */
const printOf = (text: string): { length: number; sha256: string } => ({ length: Array.from(text).length, sha256: createHash('sha256').update(text, 'utf8').digest('hex') });

// Made-up names and lines; made-up tasks, by made-up keys.
const GREENHOUSE = 'Madeup Greenhouse';
const CELLAR = 'Madeup Cellar';
const FERNS = 'Raise the made-up ferns';
const MOSS = 'Dry the made-up moss';
const JARS = 'Label the made-up jars';
const FERN_LINES = ['Soak the made-up trays', 'Sift the made-up loam', 'Shade the made-up bench', 'Count the made-up fronds'];
const MOSS_LINES = ['Peel the made-up bark', 'Turn the made-up rack'];
const JAR_LINES = ['Rinse the made-up crock'];
const THEIRS = { project: 'Their made-up vault', objective: 'Their made-up objective', description: 'Their made-up line' };
/** New words, none of them in the lists above. */
const NEW_WORDS = 'Oil the made-up hinge';

// ─── N1 THE NEW NAME ────────────────────────────────────────────────────────

test('N1 THE NEW NAME, at each level: trimmed, never blank, one line, at most 80 characters (a project), 200 (an objective) or 500 (a description) — a character counted once however many bytes it takes; what is no words is refused as such; the field is `name` at every level', () => {
  assert.equal(NAME_FIELD, 'name');
  for (const [level, max, blank, oneLine, tooLong] of [
    ['project', 80, 'Name the project', 'A name is one line', 'A project name is at most 80 characters'],
    ['objective', 200, 'Name the objective', 'A name is one line', 'An objective name is at most 200 characters'],
    ['description', 500, 'Type the description', 'A description is one line', 'A description is at most 500 characters'],
  ] as const) {
    const refused = (value: unknown, why: string): void => assert.deepEqual(newNameOf(level, value), { ok: false, field: 'name', words: why }, `${level}: ${String(JSON.stringify(value)).slice(0, 60)}`);
    for (const typed of [NEW_WORDS, `  ${NEW_WORDS}\t`, `\n${NEW_WORDS}\r\n`]) assert.deepEqual(newNameOf(level, typed), { ok: true, name: NEW_WORDS }, `${level}: ${JSON.stringify(typed)} is trimmed`);
    for (const none of [undefined, '', ' ', '\n', ' \t\r\n ']) refused(none, blank);
    for (const other of [null, 7, true, [NEW_WORDS], { name: NEW_WORDS }]) refused(other, 'name must be words');
    for (const two of ['one\ntwo', 'one\r\ntwo', 'one\rtwo']) refused(two, oneLine);
    for (const one of ['x', '字', '😀']) {
      assert.deepEqual(newNameOf(level, one.repeat(max)), { ok: true, name: one.repeat(max) }, `${level}: ${max} of ${one} are taken`);
      refused(one.repeat(max + 1), tooLong);
    }
    assert.equal(Buffer.byteLength('😀'.repeat(max)), 4 * max, 'the longest taken, in characters of four bytes');
  }
});

// ─── C1 THE COUNTS A DELETE CARRIES ─────────────────────────────────────────

/** The counts each level's question tells, in its order. */
const COUNTS: Readonly<Record<NamedLevel, readonly NameCount[]>> = { project: ['objectives', 'descriptions', 'tasks'], objective: ['descriptions', 'tasks'], description: ['tasks'] };

test('C1 THE COUNTS A DELETE CARRIES, read from its address: each count of its level there exactly once, a whole number of at most nine digits with no leading zero — else the refusal, naming the first that is not; as told, or not, count by count; what a name holds, a task on two lines once; and what an audit row keeps of a line', () => {
  assert.deepEqual(NAME_COUNTS, COUNTS);
  const UNTOLD = 'Say what it holds, as the question told it';
  for (const level of NAMED_LEVELS) {
    const counts = COUNTS[level];
    const full = Object.fromEntries(counts.map((c, i) => [c, String(i * 7)]));
    assert.deepEqual(toldOf(level, new URLSearchParams(full)), { ok: true, told: Object.fromEntries(counts.map((c, i) => [c, i * 7])) }, `${level}: every count of it, none too`);
    for (const name of counts) {
      const refused = (change: (address: URLSearchParams) => void, why: string): void => {
        const address = new URLSearchParams(full);
        change(address);
        assert.deepEqual(toldOf(level, address), { ok: false, field: name, words: UNTOLD }, `${level}, ${name}: ${why}`);
      };
      refused((a) => a.delete(name), 'missing');
      refused((a) => a.append(name, full[name]), 'twice');
      for (const given of ['', ' ', '3x', '-1', '+1', '1.5', '03', '00', ' 3', '3 ', '1e3', '0x1', '1234567890', 'three', '٣']) refused((a) => a.set(name, given), JSON.stringify(given));
      for (const [given, read] of [['0', 0], ['9', 9], ['40', 40], ['999999999', 999_999_999]] as const) {
        const address = new URLSearchParams(full);
        address.set(name, given);
        const told = toldOf(level, address);
        assert.equal(told.ok && told.told[name], read, `${level}, ${name}: ${given}`);
      }
    }
    // Two that are not: the first of them is named.
    assert.deepEqual(toldOf(level, new URLSearchParams()), { ok: false, field: counts[0], words: UNTOLD });
    // AS TOLD: every count of its level, and one of them off by one is not. A count that is none of its level plays no part.
    const holds: NameHolds = { objectives: 2, descriptions: 6, tasks: 4 };
    assert.ok(isAsTold(level, holds, holds));
    for (const name of ['objectives', 'descriptions', 'tasks'] as const) {
      for (const off of [-1, 1]) assert.equal(isAsTold(level, { ...holds, [name]: holds[name] + off }, holds), !counts.includes(name), `${level}: ${name} told ${off > 0 ? 'one over' : 'one short'}`);
    }
  }
  assert.deepEqual(toldOf('description', new URLSearchParams('tasks=2&objectives=x&colour=1')), { ok: true, told: { tasks: 2 } }, 'a count of another level is not asked');

  const links = [{ description_id: 'line-2', task_key: 'FERN-02' }, { description_id: 'line-1', task_key: 'FERN-01' }, { description_id: 'line-2', task_key: '#8' }, { description_id: 'line-2', task_key: 'FERN-01' }];
  assert.deepEqual([holdsOf(2, 6, links), holdsOf(0, 0, [])], [{ objectives: 2, descriptions: 6, tasks: 3 }, { objectives: 0, descriptions: 0, tasks: 0 }], 'a task on two lines is one task');
  const lines = [{ id: 'line-9', no: 10, text: FERN_LINES[2] }, { id: 'line-2', no: 4, text: FERN_LINES[1] }, { id: 'line-1', no: 1, text: FERN_LINES[0] }];
  assert.deepEqual(linesTakenOf(lines, links), [
    { id: 'line-1', no: 1, ...printOf(FERN_LINES[0]), tasks: ['FERN-01'] },
    { id: 'line-2', no: 4, ...printOf(FERN_LINES[1]), tasks: ['#8', 'FERN-01', 'FERN-02'] },
    { id: 'line-9', no: 10, ...printOf(FERN_LINES[2]), tasks: [] },
  ], 'by their numbers, each task\'s key sorted, never the words');
  assert.deepEqual([lines.map((l) => l.no), links.length], [[10, 4, 1], 4], 'what was read is left as it was');
});

// ─── W1 THE WORDS ───────────────────────────────────────────────────────────

/** Every piece of text a file types: its strings, the pieces of its templates, the words between its tags. */
function typedBy(file: string): string[] {
  const pieces: string[] = [];
  const walk = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node) || ts.isJsxText(node)) pieces.push(node.text);
    ts.forEachChild(node, walk);
  };
  walk(ts.createSourceFile(file, code(file), ts.ScriptTarget.ES2022, false, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
  return pieces;
}

test('W1 THE WORDS, exactly: the levels and their groups; the panel\'s; the pick\'s, a description\'s words cut at eighty characters; the question at each level with none, one and many; the refusals; the audit rows\' — each typed in the words file, and in no other file of this step', () => {
  // The levels: own keys alone.
  assert.deepEqual(NAMED_LEVELS, ['project', 'objective', 'description']);
  assert.deepEqual(NAMED_LEVELS.map((level) => words.NAME_GROUP_WORDS[level]), ['Projects', 'Objectives', 'Descriptions']);
  for (const level of NAMED_LEVELS) assert.ok(isNamedLevel(level), level);
  for (const none of ['', 'projects', 'Project', ' project', 'task', '__proto__', 'constructor', 'toString', 'hasOwnProperty', undefined, null, 0, ['project']]) assert.ok(!isNamedLevel(none), String(none));
  // The panel.
  const PANEL_WORDS = [
    words.NAMES_CHIP_WORDS, words.NAMES_TITLE, words.CHOOSE_NAME_WORDS, words.NAME_BOX_WORDS, words.SAVE_NAME_WORDS, words.DELETE_NAME_WORDS, words.CLOSE_NAMES_WORDS, words.YES_DELETE_WORDS,
    words.KEEP_NAME_WORDS, words.NAME_SAVED_WORDS, words.NAME_DELETED_WORDS,
  ];
  assert.deepEqual(PANEL_WORDS, ['rename or delete', 'Rename or delete a name', 'choose a name', 'The name', 'save the name', 'delete', 'close', 'yes, delete it', 'keep it', 'Saved.', 'Deleted.']);
  // A description in the pick: its project, its objective, its number and its words — eighty characters whole, eighty-one cut.
  const line = `${GREENHOUSE} › ${FERNS} › 3. ${FERN_LINES[2]}`;
  assert.equal(descriptionPickWords(GREENHOUSE, FERNS, 3, FERN_LINES[2]), line);
  assert.equal(words.DESCRIPTION_PICK_MAX, 80);
  for (const one of ['x', '字', '😀']) {
    assert.equal(descriptionPickWords('P', 'O', 12, one.repeat(80)), `P › O › 12. ${one.repeat(80)}`, `eighty of ${one}: whole`);
    assert.equal(descriptionPickWords('P', 'O', 12, one.repeat(81)), `P › O › 12. ${one.repeat(80)}…`, `eighty-one of ${one}: cut at eighty`);
  }
  // The question: none, one, many.
  const objective = `${GREENHOUSE} › ${FERNS}`;
  for (const [level, pick, objectives, descriptions, tasks, question] of [
    ['project', GREENHOUSE, 0, 0, 0, `Delete ${GREENHOUSE}? It holds no objective. This can't be undone.`],
    ['project', GREENHOUSE, 1, 0, 0, `Delete ${GREENHOUSE}? Its 1 objective and 0 descriptions go with it. This can't be undone.`],
    ['project', GREENHOUSE, 1, 1, 1, `Delete ${GREENHOUSE}? Its 1 objective and 1 description go with it. Its 1 task stays in your work log. This can't be undone.`],
    ['project', GREENHOUSE, 2, 6, 4, `Delete ${GREENHOUSE}? Its 2 objectives and 6 descriptions go with it. Its 4 tasks stay in your work log. This can't be undone.`],
    ['objective', objective, 0, 0, 0, `Delete ${objective}? It holds no description. This can't be undone.`],
    ['objective', objective, 0, 1, 0, `Delete ${objective}? Its 1 description goes with it. This can't be undone.`],
    ['objective', objective, 0, 1, 1, `Delete ${objective}? Its 1 description goes with it. Its 1 task stays in your work log. This can't be undone.`],
    ['objective', objective, 0, 4, 3, `Delete ${objective}? Its 4 descriptions go with it. Its 3 tasks stay in your work log. This can't be undone.`],
    ['description', line, 0, 0, 0, `Delete ${line}? This can't be undone.`],
    ['description', line, 0, 0, 1, `Delete ${line}? Its 1 task stays in your work log. This can't be undone.`],
    ['description', line, 0, 0, 2, `Delete ${line}? Its 2 tasks stay in your work log. This can't be undone.`],
  ] as const) assert.equal(deleteQuestionWords(level, pick, { objectives, descriptions, tasks }), question);
  // The refusals, and the audit rows'.
  const REFUSALS = [words.NAME_LEVEL_UNKNOWN_WORDS, words.DESCRIPTION_BLANK_WORDS, words.DESCRIPTION_ONE_LINE_WORDS, words.DESCRIPTION_TOO_LONG_WORDS, words.HOLDS_UNTOLD_WORDS, words.CHANGED_MEANWHILE_WORDS];
  assert.deepEqual(REFUSALS, [
    'A name is a project, an objective or a description', 'Type the description', 'A description is one line', 'A description is at most 500 characters',
    'Say what it holds, as the question told it', 'It has changed meanwhile — look again, then press once more',
  ]);
  assert.deepEqual(NAMED_LEVELS.map((level) => words.RENAMED_WORDS[level]), ['Renamed a project', 'Renamed an objective', 'Reworded a description']);
  const deleted = (objectives: number, descriptions: number): string[] => NAMED_LEVELS.map((level) => words.DELETED_WORDS[level]({ objectives, descriptions, tasks: 9 }));
  assert.deepEqual(deleted(2, 6), ['Deleted a project with 2 objectives and 6 descriptions', 'Deleted an objective with 6 descriptions', 'Deleted a description']);
  assert.deepEqual(deleted(1, 1), ['Deleted a project with 1 objective and 1 description', 'Deleted an objective with 1 description', 'Deleted a description']);
  assert.deepEqual(deleted(0, 0), ['Deleted a project with 0 objectives and 0 descriptions', 'Deleted an objective with 0 descriptions', 'Deleted a description']);

  // The words file is pure, and imports how a pick says an objective alone; what was said before this step is read, never retyped.
  assert.deepEqual([...code(WORDS).matchAll(/^import (.*) from '([^']+)';$/gm)].map((m) => [m[1], m[2]]), [['{ objectivePickWords }', './objectivesWords']]);
  const own = typedBy(WORDS);
  for (const shared of ['›', 'saving', 'No such', 'already', 'must be words', 'Name the', 'is one of your']) assert.ok(!own.some((piece) => piece.includes(shared)), `the words file does not retype ${shared}`);
  assert.doesNotMatch(code(WORDS), /console\.|Date\.now|new Date\(|prisma|fetch\(/);
  // Typed once: a sentence of the words file is in no string, no template and between no tags of the panel, the table, the route or the rules.
  const SENTENCES = [
    ...PANEL_WORDS, ...REFUSALS, ...NAMED_LEVELS.map((level) => words.NAME_GROUP_WORDS[level]), ...NAMED_LEVELS.map((level) => words.RENAMED_WORDS[level]),
    'It holds no objective.', 'It holds no description.', 'with it.', 'in your work log.', "This can't be undone.", 'Deleted a project with', 'Deleted an objective with', 'Deleted a description',
  ];
  const typed = (pieces: readonly string[], sentence: string): boolean => pieces.some((piece) => (sentence.includes(' ') ? piece.includes(sentence) : piece.trim() === sentence));
  for (const sentence of SENTENCES) assert.ok(typed(own, sentence), `the words file types: ${sentence}`);
  for (const file of [PANEL, TABLE, NAMES_ROUTE, RULES]) {
    const pieces = typedBy(file).filter((piece) => !piece.startsWith('Failed to ')); // a fault's line is typed in its own route, as every route of the work log types its own
    assert.ok(pieces.length > 0, file);
    for (const sentence of SENTENCES) assert.ok(!typed(pieces, sentence), `${file} does not type: ${sentence}`);
  }
});

// ─── A STAND-IN PRISMA ──────────────────────────────────────────────────────

type Row = Record<string, unknown>;
interface Answer { readonly status: number; readonly body: Row; readonly thrown?: unknown }
const TABLES = ['users', 'work_log_projects', 'work_log_objectives', 'work_log_descriptions', 'work_log_line_tasks', 'work_log_tasks'] as const;
type Table = (typeof TABLES)[number];
type Rows = Record<Table, Row[]>;
/** A statement, as it was asked. */
interface Asked { readonly call: string; readonly where?: Row; readonly data?: Row | readonly Row[]; readonly select?: Row; readonly orderBy?: readonly Row[] }
interface World {
  email: string | null;
  rows: Rows;
  /** Every call, in order — a transaction's own as 'tx.' — and how it ended: 'commit', or 'rollback'. */
  calls: string[];
  asked: Asked[];
  /** The isolation level each transaction was asked. */
  levels: (string | undefined)[];
  audits: Row[];
  /** A fault the named call throws, on its nth time. */
  fault: { readonly call: string; readonly nth: number; readonly error: unknown } | null;
  /** What another request does just before the named call: it stands, whatever becomes of this one's transaction. */
  meanwhile: { readonly call: string; readonly run: () => void } | null;
  ids: number;
  clock: number;
}
const CALLER = { id: 'user-made-up-caller', email: 'caller@made-up.example' };
const OTHER = { id: 'user-made-up-other', email: 'other@made-up.example' };
const idOf = (world: World): string => `abcdef00-0000-4000-8000-${String((world.ids += 1)).padStart(12, '0')}`;
const tick = (world: World): Date => new Date(Date.UTC(2026, 2, 3, 9, 0, 0) + (world.clock += 1) * 1000);
const NO_SUCH_ID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
const copied = (rows: Rows): Rows => Object.fromEntries(TABLES.map((table) => [table, rows[table].map((row) => ({ ...row }))])) as Rows;
/** What the database holds, whole: two of these alike and nothing was kept between them. */
const standing = (world: World): Rows => JSON.parse(JSON.stringify(world.rows)) as Rows;

const clientVersion = Prisma.prismaVersion.client;
/** A refusal of the database's own, by its code — its message carries the row, as Postgres's does. */
const refusal = (codeOf: string, why: string, row: unknown): Error => new Prisma.PrismaClientKnownRequestError(`made-up: ${why} — failing row ${JSON.stringify(row)}`, { code: codeOf, clientVersion });
const checkRefusal = (constraint: string, row: unknown): Error =>
  new Prisma.PrismaClientUnknownRequestError(`made-up: new row violates check constraint "${constraint}" — failing row ${JSON.stringify(row)}`, { clientVersion });

/** The words a table keeps, and how many characters of them. */
const KEEPS: Partial<Record<Table, readonly [string, number]>> = { work_log_projects: ['name', 80], work_log_objectives: ['name', 200], work_log_descriptions: ['text', 500] };
/** Each unique index, by what it holds one row of. */
const ONE_PER: readonly (readonly [Table, string, (row: Row) => string])[] = [
  ['work_log_projects', 'work_log_projects_one_per_name', (r) => `${String(r.user_id)} ${String(r.name).toLowerCase()}`],
  ['work_log_objectives', 'work_log_objectives_one_per_name', (r) => `${String(r.project_id)} ${String(r.name).toLowerCase()}`],
  ['work_log_descriptions', 'work_log_descriptions_objective_id_no_key', (r) => `${String(r.objective_id)} ${String(r.no)}`],
  ['work_log_line_tasks', 'work_log_line_tasks_description_id_task_key_key', (r) => `${String(r.description_id)} ${String(r.task_key)}`],
];
/** Each level and the one it stands under: its foreign key, ON DELETE CASCADE, and the name a nested select calls it by. */
const UNDER: readonly { readonly table: Table; readonly up: string; readonly parent: Table; readonly nested: string }[] = [
  { table: 'work_log_objectives', up: 'project_id', parent: 'work_log_projects', nested: 'objectives' },
  { table: 'work_log_descriptions', up: 'objective_id', parent: 'work_log_objectives', nested: 'descriptions' },
  { table: 'work_log_line_tasks', up: 'description_id', parent: 'work_log_descriptions', nested: '' },
];
/** The tables whose updated_at is @updatedAt: Prisma moves it on every write that does not say it. */
const MOVES: readonly Table[] = ['work_log_objectives', 'work_log_tasks'];

/** A row, held to its table's CHECKs, unique indexes and foreign keys — thrown as Prisma tells the database's refusal. */
function admit(rows: Rows, table: Table, row: Row): void {
  const keeps = KEEPS[table];
  if (keeps !== undefined) {
    const [column, max] = keeps;
    const text = row[column];
    if (typeof text !== 'string' || !/^\S(?:[^]*\S)?$/.test(text)) throw checkRefusal(`${table}_${column}_shape`, row);
    if (/[\n\r]/.test(text)) throw checkRefusal(`${table}_${column}_one_line`, row);
    if (Array.from(text).length > max) throw refusal('P2000', 'value too long for the column', row);
  }
  if (table === 'work_log_objectives' && row.status !== 'open' && row.status !== 'parked') throw checkRefusal('work_log_objectives_status_known', row);
  if (table === 'work_log_descriptions' && !(Number.isInteger(row.no) && (row.no as number) >= 1)) throw checkRefusal('work_log_descriptions_no_from_one', row);
  for (const [on, index, one] of ONE_PER) if (on === table && rows[table].some((r) => r.id !== row.id && one(r) === one(row))) throw refusal('P2002', index, row);
  const up = UNDER.find((u) => u.table === table);
  if (up !== undefined && !rows[up.parent].some((r) => r.id === row[up.up])) throw refusal('P2003', `${table}_${up.up}_fkey`, row);
  if (table === 'work_log_line_tasks' && !rows.work_log_tasks.some((t) => t.user_id === row.user_id && t.key === row.task_key)) throw refusal('P2003', 'work_log_line_tasks_task_fkey', row);
  if (!rows.users.some((u) => u.id === row.user_id)) throw refusal('P2003', `${table}_user_id_fkey`, row);
}
/** Rows gone, and what stands under them with them: a project's objectives, an objective's lines, the rows of tasks on a line — never a task of the log. */
function takeAway(rows: Rows, table: Table, gone: readonly Row[]): void {
  rows[table] = rows[table].filter((row) => !gone.includes(row));
  const under = UNDER.find((u) => u.parent === table);
  if (under !== undefined) takeAway(rows, under.table, rows[under.table].filter((row) => gone.some((g) => g.id === row[under.up])));
}

/** A row against a where: equality, { in } and { not } — any other shape, or a column the row has not, is thrown, never read as no filter. */
function matches(row: Row, where: Row): boolean {
  return Object.entries(where).every(([column, want]) => {
    if (want === undefined || !Object.hasOwn(row, column)) throw new Error(`objectives01c: the stand-in was asked ${column}: ${String(want)}`);
    if (typeof want !== 'object' || want === null) return row[column] === want;
    const asked = Object.entries(want as Row);
    if (asked.length === 1 && asked[0][0] === 'in' && Array.isArray(asked[0][1])) return asked[0][1].includes(row[column]);
    if (asked.length === 1 && asked[0][0] === 'not') return row[column] !== asked[0][1];
    throw new Error(`objectives01c: the stand-in reads no where of the shape ${column}: ${JSON.stringify(want)}`);
  });
}
/** A row as a select asks it: its own columns, and the level under it by its own where and select. No select: the row whole. */
function selected(rows: Rows, table: Table, row: Row, select: Row | undefined): Row {
  if (select === undefined) return { ...row };
  return Object.fromEntries(Object.entries(select).map(([field, how]) => {
    if (how === true && Object.hasOwn(row, field)) return [field, row[field]];
    const under = UNDER.find((u) => u.parent === table && u.nested === field);
    if (how === true || under === undefined) throw new Error(`objectives01c: ${table} has no ${field}`);
    const nested = how as { where: Row; select: Row };
    return [field, rows[under.table].filter((r) => r[under.up] === row.id && matches(r, nested.where)).map((r) => selected(rows, under.table, r, nested.select))];
  }));
}
/** The rows in the orders asked, the first first. */
const ordered = (rows: readonly Row[], orderBy: readonly Row[]): Row[] => [...rows].sort((a, b) => {
  for (const [column, way] of orderBy.flatMap((o) => Object.entries(o))) {
    const [x, y] = [a[column], b[column]] as [string | Date, string | Date];
    if (x > y || x < y) return (x > y ? 1 : -1) * (way === 'asc' ? 1 : -1);
  }
  return 0;
});

/** Where a statement runs: on its own, or in a transaction — over the rows as they stand, or over the snapshot it began with. */
interface Place { readonly own: '' | 'tx.'; readonly rows: () => Rows; ended: boolean }
/** A query, as Prisma hands one: nothing runs until it is awaited — or until the transaction it was handed to runs it. */
class Query implements PromiseLike<unknown> {
  constructor(private readonly place: Place, readonly runIn: (place: Place) => Promise<unknown>) {}
  then<A = unknown, B = never>(yes?: ((value: unknown) => A | PromiseLike<A>) | null, no?: ((error: unknown) => B | PromiseLike<B>) | null): Promise<A | B> {
    return this.runIn(this.place).then(yes, no);
  }
}

function prismaOf(world: World) {
  const times = new Map<string, number>();
  const others: (() => void)[] = [];
  const step = (call: string, asked: Omit<Asked, 'call'> | null = null): void => {
    if (world.meanwhile?.call === call) {
      const { run } = world.meanwhile;
      world.meanwhile = null;
      others.push(run);
      run();
    }
    world.calls.push(call);
    if (asked !== null) world.asked.push({ call, ...asked });
    const nth = (times.get(call) ?? 0) + 1;
    times.set(call, nth);
    if (world.fault?.call === call && world.fault.nth === nth) {
      const { error } = world.fault;
      world.fault = null;
      throw error;
    }
  };
  const added = (rows: Rows, table: Table, data: Row): Row => {
    const now = tick(world);
    const row: Row = { id: idOf(world), created_at: now, ...(MOVES.includes(table) ? { updated_at: now } : {}), ...data };
    admit(rows, table, row);
    rows[table].push(row);
    return row;
  };
  const modelsIn = (place: Place) => Object.fromEntries(TABLES.map((table) => {
    const query = (method: string, asked: Omit<Asked, 'call'>, run: (rows: Rows) => unknown): Query => new Query(place, async (at) => {
      const call = `${at.own}${table}.${method}`;
      if (at.ended) throw new Error(`objectives01c: ${call} — a refused statement ended the transaction`);
      try {
        step(call, asked);
        return run(at.rows());
      } catch (error) {
        at.ended = at.own === 'tx.';
        throw error;
      }
    });
    const found = (rows: Rows, where: Row): Row[] => rows[table].filter((row) => matches(row, where));
    return [table, {
      findFirst: (asked: { where: Row; select?: Row }) => query('findFirst', asked, (rows) => found(rows, asked.where).map((row) => selected(rows, table, row, asked.select))[0] ?? null),
      findMany: (asked: { where: Row; select: Row; orderBy?: readonly Row[] }) => query('findMany', asked, (rows) => ordered(found(rows, asked.where), asked.orderBy ?? []).map((row) => selected(rows, table, row, asked.select))),
      create: (asked: { data: Row; select: Row }) => query('create', asked, (rows) => selected(rows, table, added(rows, table, asked.data), asked.select)),
      createMany: (asked: { data: readonly Row[] }) => query('createMany', asked, (rows) => ({ count: asked.data.map((data) => added(rows, table, data)).length })),
      updateMany: (asked: { where: Row; data: Row }) => query('updateMany', asked, (rows) => {
        const written = found(rows, asked.where);
        for (const row of written) {
          const next = { ...row, ...(MOVES.includes(table) ? { updated_at: tick(world) } : {}), ...asked.data };
          admit(rows, table, next);
          Object.assign(row, next);
        }
        return { count: written.length };
      }),
      deleteMany: (asked: { where: Row }) => query('deleteMany', asked, (rows) => {
        const gone = found(rows, asked.where);
        takeAway(rows, table, gone);
        return { count: gone.length };
      }),
    }];
  }));
  const $transaction = async (work: ((tx: unknown) => Promise<unknown>) | readonly Query[], options?: { isolationLevel?: string }): Promise<unknown> => {
    step('$transaction');
    world.levels.push(options?.isolationLevel);
    const saved = copied(world.rows);
    try {
      let answer: unknown;
      if (typeof work === 'function') answer = await work(modelsIn({ own: 'tx.', rows: () => world.rows, ended: false }));
      else {
        // A list, each read in its order: at RepeatableRead over the rows as they stood when it began, else over the rows as they stand at each.
        const place: Place = { own: 'tx.', rows: () => (options?.isolationLevel === 'RepeatableRead' ? saved : world.rows), ended: false };
        const answers: unknown[] = [];
        for (const query of work) answers.push(await query.runIn(place));
        answer = answers;
      }
      step('commit');
      return answer;
    } catch (error) {
      world.rows = saved;
      for (const other of others) other();
      world.calls.push('rollback');
      throw error;
    }
  };
  return { prisma: { ...modelsIn({ own: '', rows: () => world.rows, ended: false }), $transaction }, step };
}

type Handler = (request: Request, context: { params: Promise<Row> }) => Promise<Answer>;
/** A route, its code transpiled and run with every import handed in: the stand-in prisma, the cookie, the audit's writer, the fixed fault line; the rules and the words themselves. */
function routeOf(world: World, file: string): Record<string, Handler> {
  const { prisma, step } = prismaOf(world);
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: Row, init?: { status?: number }): Answer => ({ status: init?.status ?? 200, body }) } };
      case '@prisma/client': return { Prisma };
      case '@/lib/prisma': return { prisma };
      case '@/lib/cookie-auth': return { getVerifiedEmail: async (): Promise<string | null> => { world.calls.push('getVerifiedEmail'); return world.email; } };
      case '@/lib/audit/writeAuditLog': return { writeAuditLog: async (entry: Row): Promise<void> => { step('audit'); world.audits.push(entry); } };
      case '@/lib/http/failClosedResponse': return { failClosedResponse: (label: string, message: string, error: unknown): Answer => ({ status: 500, body: { error: message, label }, thrown: error }) };
      case '@/lib/worklog/worklog': return worklogRules;
      case '@/lib/worklog/worklogWords': return worklogWords;
      case '@/lib/worklog/objectives': return levelRules;
      case '@/lib/worklog/objectivesWords': return levelWords;
      case '@/lib/worklog/lineTasks': return lineRules;
      case '@/lib/worklog/lineTasksWords': return lineWords;
      case '@/lib/worklog/names': return rules;
      case '@/lib/worklog/namesWords': return words;
      default: throw new Error(`objectives01c: ${file} imports ${name} — not one of the fourteen it is handed`);
    }
  };
  const js = ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  return exported as Record<string, Handler>;
}

/** Run with the console caught: nothing a route does may be logged. */
async function quiet<T>(run: () => Promise<T>): Promise<T> {
  const logged: unknown[][] = [];
  const saved = { log: console.log, info: console.info, warn: console.warn, error: console.error, debug: console.debug };
  const catchIt = (...args: unknown[]): void => { logged.push(args); };
  Object.assign(console, { log: catchIt, info: catchIt, warn: catchIt, error: catchIt, debug: catchIt });
  try {
    return await run();
  } finally {
    Object.assign(console, saved);
    assert.deepEqual(logged, [], 'the route logged nothing');
  }
}
/** A request a handler may not read: any look at it is thrown. */
const UNREAD = new Proxy({} as Request, { get: (_target, field) => { throw new Error(`objectives01c: the request's ${String(field)} is read`); } });
const requestOf = (method: string, address: string, body?: unknown, headers: Record<string, string> = {}): Request =>
  new Request(`http://made-up.example${address}`, { method, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } });
/** One request to a route: what was noted of the last one is let go. */
const ask = (world: World, file: string, method: string, request: Request, params: Row = {}): Promise<Answer> => {
  Object.assign(world, { calls: [], asked: [], levels: [], audits: [] });
  return quiet(() => routeOf(world, file)[method](request, { params: Promise.resolve(params) }));
};
const nameAddress = (level: string, id: string): string => `/api/worklog/names/${encodeURIComponent(level)}/${encodeURIComponent(id)}`;
const rename = (world: World, level: string, id: string, body: unknown, headers: Record<string, string> = {}): Promise<Answer> => ask(world, NAMES_ROUTE, 'PATCH', requestOf('PATCH', nameAddress(level, id), body, headers), { level, id });
/** A delete, with the counts given — each as it is told, or the address's own words. */
const remove = (world: World, level: string, id: string, told: Partial<NameHolds> | string): Promise<Answer> =>
  ask(world, NAMES_ROUTE, 'DELETE', requestOf('DELETE', `${nameAddress(level, id)}?${typeof told === 'string' ? told : new URLSearchParams(Object.entries(told).map(([k, v]) => [k, String(v)])).toString()}`), { level, id });
const LEVEL_TABLES: Readonly<Record<NamedLevel, Table>> = { project: 'work_log_projects', objective: 'work_log_objectives', description: 'work_log_descriptions' };
/** The column a level's own words stand in. */
const COLUMN: Readonly<Record<NamedLevel, 'name' | 'text'>> = { project: 'name', objective: 'name', description: 'text' };
const NOT_FOUND: Readonly<Record<NamedLevel, string>> = { project: 'No such project in your list', objective: 'No such objective in your list', description: 'No such description in your list' };

const GATE = ['getVerifiedEmail', 'users.findFirst'];
const ACTOR = { user_id: CALLER.id, email: CALLER.email, type: 'human_user' };
const SAVE_FAULT = { error: 'Failed to save the name', label: 'Work log name PATCH' };
const DELETE_FAULT = { error: 'Failed to delete the name', label: 'Work log name DELETE' };
/** Every name and every line a world holds, and the new words: none may stand in an audit row or a fault. */
const NAMES = [GREENHOUSE, CELLAR, FERNS, MOSS, JARS, ...FERN_LINES, ...MOSS_LINES, ...JAR_LINES, ...Object.values(THEIRS), NEW_WORDS];
const holdsNoName = (value: unknown): void => {
  const whole = JSON.stringify(value, (_key, v: unknown) => (v instanceof Error ? { name: v.name, message: v.message } : v)).toLowerCase();
  for (const name of NAMES) assert.ok(!whole.includes(name.toLowerCase()), `it holds no name and no line: "${name}" in ${whole.slice(0, 300)}`);
};
/** Every statement over the work log's tables names the caller: its where, or each row it writes. */
function scoped(world: World): void {
  const asked = world.asked.filter((a) => a.call !== 'users.findFirst');
  assert.ok(asked.length > 0, 'the stand-in was asked something');
  for (const a of asked) for (const names of a.where !== undefined ? [a.where] : Array.isArray(a.data) ? (a.data as Row[]) : [a.data as Row]) assert.equal(names.user_id, CALLER.id, `${a.call} names the caller — ${JSON.stringify(a)}`);
}

interface Seeded {
  readonly world: World;
  readonly greenhouse: string;
  readonly cellar: string;
  readonly ferns: string;
  readonly moss: string;
  readonly jars: string;
  /** The lines of ferns, of moss and of jars, by their numbers. */
  readonly f: string[];
  readonly m: string[];
  readonly j: string[];
  readonly theirs: Readonly<Record<NamedLevel, string>>;
  /** One name of each level, and what it holds. */
  readonly one: Readonly<Record<NamedLevel, string>>;
}
/** What the one name of each level holds: the greenhouse; its ferns; the ferns' second line. */
const HOLDS: Readonly<Record<NamedLevel, Partial<NameHolds>>> = { project: { objectives: 2, descriptions: 6, tasks: 4 }, objective: { descriptions: 4, tasks: 3 }, description: { tasks: 2 } };
/** The caller's two projects, three objectives, seven lines and five tasks, four of them on lines — one on two; the other account's own of each, a task of the same key too. The rows of lines and of tasks on them stand last first: no order is the database's. */
function seeded(): Seeded {
  const world: World = { email: CALLER.email, rows: Object.fromEntries(TABLES.map((table) => [table, []])) as unknown as Rows, calls: [], asked: [], levels: [], audits: [], fault: null, meanwhile: null, ids: 0, clock: 0 };
  world.rows.users.push({ ...CALLER }, { ...OTHER });
  const add = (table: Table, row: Row): string => { const id = idOf(world); world.rows[table].push({ id, ...row }); return id; };
  const project = (user: { id: string }, name: string): string => add('work_log_projects', { user_id: user.id, name, created_at: tick(world) });
  const objective = (user: { id: string }, project_id: string, name: string, status: string): string => { const now = tick(world); return add('work_log_objectives', { user_id: user.id, project_id, name, status, created_at: now, updated_at: now }); };
  const lines = (user: { id: string }, objective_id: string, texts: readonly string[]): string[] => texts.map((text, i) => add('work_log_descriptions', { user_id: user.id, objective_id, no: i + 1, text, created_at: tick(world) }));
  const task = (user: { id: string }, key: string, status: string): string => { const now = tick(world); return add('work_log_tasks', { user_id: user.id, key, title: `${key}: a made-up task`, status, first_at: now, last_at: now, updated_at: now }); };
  const on = (user: { id: string }, description_id: string, task_key: string): string => add('work_log_line_tasks', { user_id: user.id, description_id, task_key, created_at: tick(world) });
  const greenhouse = project(CALLER, GREENHOUSE);
  const cellar = project(CALLER, CELLAR);
  const ferns = objective(CALLER, greenhouse, FERNS, 'open');
  const moss = objective(CALLER, greenhouse, MOSS, 'parked');
  const jars = objective(CALLER, cellar, JARS, 'open');
  const [f, m, j] = [lines(CALLER, ferns, FERN_LINES), lines(CALLER, moss, MOSS_LINES), lines(CALLER, jars, JAR_LINES)];
  const vault = project(OTHER, THEIRS.project);
  const their = objective(OTHER, vault, THEIRS.objective, 'open');
  const [theirLine] = lines(OTHER, their, [THEIRS.description]);
  for (const user of [OTHER, CALLER]) task(user, 'FERN-01', 'building');
  for (const [key, status] of [['FERN-02', 'live'], ['MOSS-01', 'asked'], ['#8', 'reported'], ['day-2026-03-04', 'asked']]) task(CALLER, key, status);
  for (const [line, key] of [[f[0], 'FERN-01'], [f[1], 'FERN-01'], [f[1], 'FERN-02'], [f[3], '#8'], [m[0], 'MOSS-01']]) on(CALLER, line, key);
  on(OTHER, theirLine, 'FERN-01');
  world.rows.work_log_descriptions.reverse();
  world.rows.work_log_line_tasks.reverse();
  return { world, greenhouse, cellar, ferns, moss, jars, f, m, j, theirs: { project: vault, objective: their, description: theirLine }, one: { project: greenhouse, objective: ferns, description: f[1] } };
}
const rowOf = (rows: Rows, table: Table, id: string): Row => rows[table].find((row) => row.id === id)!;
/** Another request's own delete, done now. */
const goes = (world: World, table: Table, id: string): void => takeAway(world.rows, table, world.rows[table].filter((row) => row.id === id));

// ─── R1 THE GATE AND THE REFUSALS ───────────────────────────────────────────

test('R1a THE GATE, both handlers: no cookie 401 before any query; an email of no user — an address in another case is one — 404 with the one lookup alone, by equality; the request is read by neither; the file exports exactly the two', async () => {
  for (const method of ['PATCH', 'DELETE']) {
    const { world, one } = seeded();
    const before = standing(world);
    world.email = null;
    const shut = await ask(world, NAMES_ROUTE, method, UNREAD, { level: 'project', id: one.project });
    assert.deepEqual([shut.status, shut.body, world.calls], [401, { error: 'Unauthorized' }, ['getVerifiedEmail']], `${method}: no cookie`);
    for (const email of ['nobody@made-up.example', CALLER.email.toUpperCase()]) {
      world.email = email;
      const nobody = await ask(world, NAMES_ROUTE, method, UNREAD, { level: 'project', id: one.project });
      assert.deepEqual([nobody.status, nobody.body, world.calls], [404, { error: 'User not found' }, GATE], `${method}: ${email}`);
      assert.deepEqual(world.asked, [{ call: 'users.findFirst', where: { email } }]);
    }
    assert.deepEqual([standing(world), world.audits], [before, []], `${method}: nothing written`);
  }
  assert.deepEqual(Object.keys(routeOf(seeded().world, NAMES_ROUTE)).sort(), ['DELETE', 'PATCH']);
});

test('R1b A RENAME\'S REFUSALS, in their order: the body — over 1 MiB 413, not JSON 400 — a field that is not `name` 400, a level that is none of the three 404, the name 400, then the id 404; each before any query but the user\'s, nothing written', async () => {
  const { world, one } = seeded();
  const before = standing(world);
  const refused = async (level: string, id: string, body: unknown, status: number, answer: Row, headers: Record<string, string> = {}): Promise<void> => {
    const got = await rename(world, level, id, body, headers);
    assert.deepEqual([got.status, got.body, world.calls, standing(world), world.audits], [status, answer, GATE, before, []], `${level} ${id}: ${String(JSON.stringify(body)).slice(0, 60)}`);
  };
  // Each is refused with every later step wrong too: a level of none, an id of no shape.
  await refused('colour', 'x', { name: 'x'.repeat(1024 * 1024) }, 413, { error: 'The request is over 1 MiB' });
  await refused('colour', 'x', { name: NEW_WORDS }, 413, { error: 'The request is over 1 MiB' }, { 'content-length': String(1024 * 1024 + 1) });
  for (const none of [undefined, '{', 'made-up words']) await refused('colour', 'x', none, 400, { error: BODY_NOT_JSON_WORDS });
  for (const stray of ['colour', 'id', 'level', 'user_id', 'text', 'no']) await refused('colour', 'x', { name: '', [stray]: 1 }, 400, { error: unknownFieldWords(stray), field: stray });
  assert.equal(unknownFieldWords('text'), 'text is not a field here');
  for (const level of ['', 'colour', 'projects', 'Project', 'PROJECT', ' project', 'task', '__proto__', 'constructor', 'toString']) await refused(level, 'x', { name: '' }, 404, { error: 'A name is a project, an objective or a description' });
  for (const [level, blank] of [['project', 'Name the project'], ['objective', 'Name the objective'], ['description', 'Type the description']] as const) {
    for (const none of [{}, [], { name: ' ' }]) await refused(level, 'x', none, 400, { error: blank, field: 'name' });
    await refused(level, 'x', { name: 7 }, 400, { error: 'name must be words', field: 'name' });
    await refused(level, 'x', { name: 'one\ntwo' }, 400, { error: level === 'description' ? 'A description is one line' : 'A name is one line', field: 'name' });
    await refused(level, 'x', { name: NEW_WORDS }, 404, { error: NOT_FOUND[level] });
  }
  // Nothing of the address is read for a rename: a count changes nothing of it.
  const counted = await ask(world, NAMES_ROUTE, 'PATCH', requestOf('PATCH', `${nameAddress('project', one.project)}?objectives=x`, { name: ' ' }), { level: 'project', id: one.project });
  assert.deepEqual([counted.status, counted.body], [400, { error: 'Name the project', field: 'name' }]);
});

test('R1c A DELETE\'S REFUSALS, in their order: a level that is none of the three 404, the counts of its level 400 naming the first that is not told, then the id 404; each before any query but the user\'s, nothing written', async () => {
  const { world, one } = seeded();
  const before = standing(world);
  const refused = async (level: string, id: string, told: string, status: number, answer: Row): Promise<void> => {
    const got = await remove(world, level, id, told);
    assert.deepEqual([got.status, got.body, world.calls, standing(world), world.audits], [status, answer, GATE, before, []], `${level} ${id} ?${told}`);
  };
  for (const level of ['', 'colour', 'projects', 'Project', '__proto__', 'constructor', 'toString']) await refused(level, 'x', '', 404, { error: 'A name is a project, an objective or a description' });
  const UNTOLD = 'Say what it holds, as the question told it';
  for (const [level, told, first] of [
    ['project', '', 'objectives'], ['project', 'descriptions=6&tasks=4', 'objectives'], ['project', 'objectives=2&tasks=4', 'descriptions'], ['project', 'objectives=2&descriptions=6', 'tasks'],
    ['project', 'objectives=2&objectives=2&descriptions=6&tasks=4', 'objectives'], ['project', 'objectives=2&descriptions=3x&tasks=-1', 'descriptions'],
    ['objective', '', 'descriptions'], ['objective', 'descriptions=4', 'tasks'], ['objective', 'descriptions=1.5&tasks=3', 'descriptions'], ['objective', 'descriptions=4&tasks=03', 'tasks'],
    ['description', '', 'tasks'], ['description', 'tasks=', 'tasks'], ['description', 'tasks=2&tasks=2', 'tasks'], ['description', 'tasks=1234567890', 'tasks'],
  ] as const) {
    // With an id of no shape, and with the one that is there: the counts are read first, and nothing is read without them.
    for (const id of ['x', one[level]]) await refused(level, id, told, 400, { error: UNTOLD, field: first });
  }
});

test('R1d AN ID of no shape, of no row, and of another account\'s row, at each level and in both handlers: the same 404, in the level\'s own words; nothing written, no audit row', async () => {
  for (const level of NAMED_LEVELS) {
    for (const method of ['PATCH', 'DELETE'] as const) {
      const { world, one, theirs } = seeded();
      const before = standing(world);
      const tried = (id: string): Promise<Answer> => (method === 'PATCH' ? rename(world, level, id, { name: NEW_WORDS }) : remove(world, level, id, { objectives: 1, descriptions: 1, tasks: 1 }));
      for (const id of ['', 'x', one[level].toUpperCase(), `${one[level]} `, one[level].slice(1), 'FERN-01']) {
        const answer = await tried(id);
        assert.deepEqual([answer.status, answer.body, world.calls], [404, { error: NOT_FOUND[level] }, GATE], `${method} ${level}: the id ${JSON.stringify(id)} is of no shape`);
      }
      const others = NAMED_LEVELS.filter((other) => other !== level).map((other) => one[other]);
      for (const id of [NO_SUCH_ID, theirs[level], ...others]) {
        const answer = await tried(id);
        assert.deepEqual([answer.status, answer.body, world.calls], [404, { error: NOT_FOUND[level] }, [...GATE, '$transaction', `tx.${LEVEL_TABLES[level]}.findFirst`, 'rollback']], `${method} ${level}: ${id === theirs[level] ? 'another account\'s row' : 'no row of the level'}`);
        scoped(world);
      }
      assert.deepEqual([standing(world), world.audits], [before, []], `${method} ${level}: nothing written, no audit row`);
    }
  }
});

// ─── R2 A RENAME ────────────────────────────────────────────────────────────

test('R2a A RENAME at each level: its statements in order over one snapshot, each naming the caller; that row\'s words and nothing else of the database — an objective\'s updated_at written back as it was read, a line\'s number, its tasks and its objective\'s row as they were; ONE audit row after it, fingerprints before and after', async () => {
  const { world, one, greenhouse } = seeded();
  const ferns = rowOf(world.rows, 'work_log_objectives', one.objective);
  const statements: Readonly<Record<NamedLevel, Asked[]>> = {
    project: [
      { call: 'tx.work_log_projects.findFirst', where: { id: one.project, user_id: CALLER.id }, select: { name: true } },
      { call: 'tx.work_log_projects.updateMany', where: { id: one.project, user_id: CALLER.id }, data: { name: NEW_WORDS } },
    ],
    objective: [
      { call: 'tx.work_log_objectives.findFirst', where: { id: one.objective, user_id: CALLER.id }, select: { project_id: true, name: true, updated_at: true } },
      { call: 'tx.work_log_projects.findFirst', where: { id: greenhouse, user_id: CALLER.id }, select: { name: true } },
      { call: 'tx.work_log_objectives.updateMany', where: { id: one.objective, user_id: CALLER.id }, data: { name: NEW_WORDS, updated_at: ferns.updated_at } },
    ],
    description: [
      { call: 'tx.work_log_descriptions.findFirst', where: { id: one.description, user_id: CALLER.id }, select: { text: true } },
      { call: 'tx.work_log_descriptions.updateMany', where: { id: one.description, user_id: CALLER.id }, data: { text: NEW_WORDS } },
    ],
  };
  const was: Readonly<Record<NamedLevel, string>> = { project: GREENHOUSE, objective: FERNS, description: FERN_LINES[1] };
  const audited: Readonly<Record<NamedLevel, string>> = { project: 'Renamed a project', objective: 'Renamed an objective', description: 'Reworded a description' };
  for (const level of NAMED_LEVELS) {
    const expected = standing(world);
    rowOf(expected, LEVEL_TABLES[level], one[level])[COLUMN[level]] = NEW_WORDS;
    const answer = await rename(world, level, one[level], { name: `  ${NEW_WORDS} ` });
    assert.deepEqual([answer.status, answer.body], [200, { name: NEW_WORDS, changed: true }], level);
    assert.deepEqual(world.calls, [...GATE, '$transaction', ...statements[level].map((a) => a.call), 'commit', 'audit'], `${level}: its statements, then the one audit row`);
    assert.deepEqual(world.levels, ['RepeatableRead'], `${level}: one transaction, over one snapshot`);
    assert.deepEqual(world.asked.slice(1), statements[level], `${level}: each statement as it is asked`);
    scoped(world);
    assert.deepEqual(standing(world), expected, `${level}: its words, and nothing else`);
    assert.deepEqual(world.audits, [{
      actor: ACTOR,
      action: { type: 'system_other', description: audited[level] },
      target: { table: LEVEL_TABLES[level], id: one[level] },
      payload: { before: { name: printOf(was[level]) }, after: { name: printOf(NEW_WORDS) } },
    }], level);
    holdsNoName(world.audits);
  }
});

test('R2b THE SAME WORDS AGAIN write nothing and no audit row — 200 { name, changed: false }; a name\'s own words in another case are its own to take', async () => {
  const { world, one } = seeded();
  for (const level of NAMED_LEVELS) {
    const now = String(rowOf(world.rows, LEVEL_TABLES[level], one[level])[COLUMN[level]]);
    const before = standing(world);
    const again = await rename(world, level, one[level], { name: ` ${now}\n` });
    assert.deepEqual([again.status, again.body], [200, { name: now, changed: false }], level);
    assert.deepEqual(world.calls, [...GATE, '$transaction', `tx.${LEVEL_TABLES[level]}.findFirst`, 'rollback'], `${level}: it stops there`);
    assert.deepEqual([standing(world), world.audits], [before, []], level);
    // The same words, shouted: another name to the audit, and no other name's to the unique index.
    const shouted = await rename(world, level, one[level], { name: now.toUpperCase() });
    assert.deepEqual([shouted.status, shouted.body, world.audits.length], [200, { name: now.toUpperCase(), changed: true }, 1], level);
    assert.equal(rowOf(world.rows, LEVEL_TABLES[level], one[level])[COLUMN[level]], now.toUpperCase());
  }
});

test('R2c A TAKEN NAME, in any case, is the database\'s to refuse: 409 in words with the field `name`, nothing kept, no audit row, and no statement after the refused one; the same name is free in another project and in another account; two descriptions may say the same', async () => {
  const { world, one, jars } = seeded();
  const before = standing(world);
  for (const [level, taken, answer] of [
    ['project', CELLAR.toUpperCase(), `${CELLAR.toUpperCase()} is already one of your projects`],
    ['objective', MOSS.toLowerCase(), `${GREENHOUSE} already holds an objective named ${MOSS.toLowerCase()}`],
  ] as const) {
    const refused = await rename(world, level, one[level], { name: taken });
    assert.deepEqual([refused.status, refused.body], [409, { error: answer, field: 'name' }], level);
    assert.deepEqual(world.calls.slice(-2), [`tx.${LEVEL_TABLES[level]}.updateMany`, 'rollback'], level);
    assert.deepEqual([standing(world), world.audits], [before, []], `${level}: nothing kept`);
    scoped(world);
  }
  // No lookup of the name stands before the write: what is asked is the row by its id, and an objective's project by its.
  assert.ok(world.asked.every((a) => a.where?.name === undefined), 'the unique index is the judge');
  // Free: another account's name of a project; the name of an objective of another project; another line's words.
  for (const [level, id, free] of [['project', one.project, THEIRS.project], ['objective', jars, MOSS], ['description', one.description, FERN_LINES[0]]] as const) {
    const answer = await rename(world, level, id, { name: free });
    assert.deepEqual([answer.status, answer.body, world.audits.length], [200, { name: free, changed: true }, 1], `${level}: ${free}`);
  }
});

// ─── R3 A DELETE ────────────────────────────────────────────────────────────

/** The two reads of what stands under some objectives, as they are asked. */
const readsUnder = (objectives: readonly string[], lines: readonly string[]): Asked[] => [
  { call: 'tx.work_log_descriptions.findMany', where: { objective_id: { in: objectives }, user_id: CALLER.id }, select: { id: true, objective_id: true, no: true, text: true } },
  { call: 'tx.work_log_line_tasks.findMany', where: { description_id: { in: lines }, user_id: CALLER.id }, select: { description_id: true, task_key: true } },
];
/** The lines as an audit row keeps them: by their numbers, each task's key sorted. */
const takenLines = (ids: readonly string[], texts: readonly string[], tasks: readonly (readonly string[])[]): Row[] => ids.map((id, i) => ({ id, no: i + 1, ...printOf(texts[i]), tasks: tasks[i] }));
const FERN_TASKS = [['FERN-01'], ['FERN-01', 'FERN-02'], [], ['#8']];
const MOSS_TASKS = [['MOSS-01'], []];

test('R3a A PROJECT DELETED: its own row, its objectives, their lines and the rows of tasks on those, each by its own read over one snapshot, then ONE delete — its own row; its objectives, their lines and the tasks\' rows on them go with it; every task of the log, every other name and the other account\'s stay as they were; ONE audit row of what went', async () => {
  const { world, one, greenhouse, ferns, moss, f, m, cellar, jars, j, theirs } = seeded();
  const before = standing(world);
  const answer = await remove(world, 'project', greenhouse, HOLDS.project);
  assert.deepEqual([answer.status, answer.body], [200, { deleted: true }]);
  assert.equal(one.project, greenhouse);
  assert.deepEqual(world.asked.slice(1), [
    { call: 'tx.work_log_projects.findFirst', where: { id: greenhouse, user_id: CALLER.id }, select: { name: true } },
    { call: 'tx.work_log_objectives.findMany', where: { project_id: greenhouse, user_id: CALLER.id }, select: { id: true, project_id: true, name: true, status: true } },
    ...readsUnder([ferns, moss], [...m].reverse().concat([...f].reverse())),
    { call: 'tx.work_log_projects.deleteMany', where: { id: greenhouse, user_id: CALLER.id } },
  ], 'each statement as it is asked');
  assert.deepEqual(world.calls, [...GATE, '$transaction', ...world.asked.slice(1).map((a) => a.call), 'commit', 'audit']);
  assert.deepEqual(world.levels, ['RepeatableRead']);
  scoped(world);
  // What stays: the other project whole, the other account's own, and every task of both logs — each row as it was.
  const kept = (table: Table, ids: readonly string[]): Row[] => before[table].filter((row) => ids.includes(String(row.id)));
  const after = standing(world);
  assert.deepEqual([after.users, after.work_log_tasks], [before.users, before.work_log_tasks], 'no task of the log goes, and none is written');
  assert.deepEqual(after.work_log_projects, kept('work_log_projects', [cellar, theirs.project]));
  assert.deepEqual(after.work_log_objectives, kept('work_log_objectives', [jars, theirs.objective]));
  assert.deepEqual(after.work_log_descriptions, kept('work_log_descriptions', [...j, theirs.description]));
  assert.deepEqual(after.work_log_line_tasks, before.work_log_line_tasks.filter((row) => row.description_id === theirs.description));
  assert.equal(after.work_log_line_tasks.length, 1);
  assert.deepEqual(world.audits, [{
    actor: ACTOR,
    action: { type: 'system_other', description: 'Deleted a project with 2 objectives and 6 descriptions' },
    target: { table: 'work_log_projects', id: greenhouse },
    payload: {
      before: {
        name: printOf(GREENHOUSE),
        objectives: [
          { id: ferns, project: greenhouse, status: 'open', name: printOf(FERNS), descriptions: takenLines(f, FERN_LINES, FERN_TASKS) },
          { id: moss, project: greenhouse, status: 'parked', name: printOf(MOSS), descriptions: takenLines(m, MOSS_LINES, MOSS_TASKS) },
        ],
      },
    },
  }]);
  holdsNoName(world.audits);

  // One of each; then a project that holds nothing.
  assert.equal((await remove(world, 'project', cellar, { objectives: 1, descriptions: 1, tasks: 0 })).status, 200);
  assert.equal((world.audits[0].action as Row).description, 'Deleted a project with 1 objective and 1 description');
  const bare = idOf(world);
  world.rows.work_log_projects.push({ id: bare, user_id: CALLER.id, name: GREENHOUSE, created_at: tick(world) });
  const none = await remove(world, 'project', bare, { objectives: 0, descriptions: 0, tasks: 0 });
  assert.deepEqual([none.status, none.body, world.audits.length], [200, { deleted: true }, 1]);
  assert.deepEqual([(world.audits[0].action as Row).description, world.audits[0].payload], ['Deleted a project with 0 objectives and 0 descriptions', { before: { name: printOf(GREENHOUSE), objectives: [] } }]);
  assert.deepEqual(standing(world).work_log_tasks, before.work_log_tasks, 'the log whole, after every delete');
});

test('R3b AN OBJECTIVE DELETED: its own row, its lines and the rows of tasks on them read over one snapshot, then ONE delete — its own row; its lines and the tasks\' rows on them go with it; its project, its project\'s other objective and every task of the log stay as they were; ONE audit row of what went', async () => {
  const { world, greenhouse, ferns, f } = seeded();
  const before = standing(world);
  const answer = await remove(world, 'objective', ferns, HOLDS.objective);
  assert.deepEqual([answer.status, answer.body], [200, { deleted: true }]);
  assert.deepEqual(world.asked.slice(1), [
    { call: 'tx.work_log_objectives.findFirst', where: { id: ferns, user_id: CALLER.id }, select: { id: true, project_id: true, name: true, status: true } },
    ...readsUnder([ferns], [...f].reverse()),
    { call: 'tx.work_log_objectives.deleteMany', where: { id: ferns, user_id: CALLER.id } },
  ], 'each statement as it is asked');
  assert.deepEqual(world.calls, [...GATE, '$transaction', ...world.asked.slice(1).map((a) => a.call), 'commit', 'audit']);
  assert.deepEqual(world.levels, ['RepeatableRead']);
  scoped(world);
  assert.deepEqual(standing(world), {
    ...before,
    work_log_objectives: before.work_log_objectives.filter((row) => row.id !== ferns),
    work_log_descriptions: before.work_log_descriptions.filter((row) => row.objective_id !== ferns),
    work_log_line_tasks: before.work_log_line_tasks.filter((row) => !f.includes(String(row.description_id))),
  }, 'what stood under it, and nothing else');
  assert.deepEqual(world.audits, [{
    actor: ACTOR,
    action: { type: 'system_other', description: 'Deleted an objective with 4 descriptions' },
    target: { table: 'work_log_objectives', id: ferns },
    payload: { before: { id: ferns, project: greenhouse, status: 'open', name: printOf(FERNS), descriptions: takenLines(f, FERN_LINES, FERN_TASKS) } },
  }]);
  holdsNoName(world.audits);
});

test('R3c A DESCRIPTION DELETED: its row and the rows of tasks on it read over one snapshot; its objective\'s own row written FIRST, its updated_at alone, then the line goes; the lines left keep their numbers, their words and their tasks; every task of the log stays; ONE audit row of what went', async () => {
  const { world, ferns, f } = seeded();
  const before = standing(world);
  const answer = await remove(world, 'description', f[1], HOLDS.description);
  assert.deepEqual([answer.status, answer.body], [200, { deleted: true }]);
  const now = (world.asked[3].data as Row).updated_at as Date;
  assert.ok(now instanceof Date && now.toISOString() > String(rowOf(before, 'work_log_objectives', ferns).updated_at), 'its lines changed: its objective\'s updated_at moves');
  assert.deepEqual(world.asked.slice(1), [
    { call: 'tx.work_log_descriptions.findFirst', where: { id: f[1], user_id: CALLER.id }, select: { id: true, objective_id: true, no: true, text: true } },
    { call: 'tx.work_log_line_tasks.findMany', where: { description_id: f[1], user_id: CALLER.id }, select: { description_id: true, task_key: true } },
    { call: 'tx.work_log_objectives.updateMany', where: { id: ferns, user_id: CALLER.id }, data: { updated_at: now } },
    { call: 'tx.work_log_descriptions.deleteMany', where: { id: f[1], user_id: CALLER.id } },
  ], 'each statement as it is asked: the objective\'s row before the line');
  assert.deepEqual(world.calls, [...GATE, '$transaction', ...world.asked.slice(1).map((a) => a.call), 'commit', 'audit']);
  assert.deepEqual(world.levels, ['RepeatableRead']);
  scoped(world);
  assert.deepEqual(standing(world), {
    ...before,
    work_log_objectives: before.work_log_objectives.map((row) => (row.id === ferns ? { ...row, updated_at: now.toISOString() } : row)),
    work_log_descriptions: before.work_log_descriptions.filter((row) => row.id !== f[1]),
    work_log_line_tasks: before.work_log_line_tasks.filter((row) => row.description_id !== f[1]),
  }, 'the line and the tasks\' rows on it, and nothing else');
  assert.deepEqual(world.rows.work_log_descriptions.filter((row) => row.objective_id === ferns).map((row) => [row.no, row.text]).reverse(), [[1, FERN_LINES[0]], [3, FERN_LINES[2]], [4, FERN_LINES[3]]], 'no other line is renumbered');
  assert.deepEqual(world.audits, [{
    actor: ACTOR,
    action: { type: 'system_other', description: 'Deleted a description' },
    target: { table: 'work_log_descriptions', id: f[1] },
    payload: { before: { objective: ferns, id: f[1], no: 2, ...printOf(FERN_LINES[1]), tasks: ['FERN-01', 'FERN-02'] } },
  }]);
  holdsNoName(world.audits);
});

test('R3d NOT AS TOLD: one count of its level one over or one short, count by count — 409 in words, nothing gone and nothing written, no audit row; told again as it is, it goes', async () => {
  for (const level of NAMED_LEVELS) {
    const { world, one } = seeded();
    const before = standing(world);
    for (const name of COUNTS[level]) {
      for (const off of [-1, 1]) {
        const told = { ...HOLDS[level], [name]: HOLDS[level][name]! + off };
        const answer = await remove(world, level, one[level], told);
        assert.deepEqual([answer.status, answer.body], [409, { error: 'It has changed meanwhile — look again, then press once more' }], `${level}: ${name} told ${off > 0 ? 'one over' : 'one short'}`);
        assert.deepEqual([standing(world), world.audits, world.calls.at(-1)], [before, [], 'rollback'], `${level}, ${name}: nothing gone`);
        assert.ok(!world.calls.some((call) => /deleteMany|updateMany/.test(call)), `${level}, ${name}: it stops at what it read`);
      }
    }
    assert.deepEqual((await remove(world, level, one[level], HOLDS[level])).body, { deleted: true }, `${level}: as told, it goes`);
  }
});

// ─── R4 A WRITE CONFLICT, AND A FAULT ───────────────────────────────────────

/** The route's six writes: each handler at each level, how it is asked, and its fault's line. */
const WRITES = NAMED_LEVELS.flatMap((level) => [
  { which: `PATCH ${level}`, level, run: (s: Seeded): Promise<Answer> => rename(s.world, level, s.one[level], { name: NEW_WORDS }), fault: SAVE_FAULT, statements: { project: 2, objective: 3, description: 2 }[level] },
  { which: `DELETE ${level}`, level, run: (s: Seeded): Promise<Answer> => remove(s.world, level, s.one[level], HOLDS[level]), fault: DELETE_FAULT, statements: { project: 5, objective: 4, description: 4 }[level] },
]);
/** Each statement of a write's transaction, by its call and its time, and its end. */
async function statementsOf(write: (typeof WRITES)[number]): Promise<{ call: string; nth: number }[]> {
  const s = seeded();
  assert.equal((await write.run(s)).status, 200, write.which);
  const calls = s.world.calls.filter((call) => call.startsWith('tx.') || call === 'commit');
  assert.equal(calls.length, write.statements + 1, `${write.which}: its statements, and its end`);
  return calls.map((call, i) => ({ call, nth: calls.slice(0, i + 1).filter((c) => c === call).length }));
}

test('R4a A WRITE CONFLICT (P2034) out of the transaction, at any statement of it and at its end, in both handlers at each level: 409 in its words, nothing kept, no audit row', async () => {
  for (const write of WRITES) {
    for (const at of await statementsOf(write)) {
      const s = seeded();
      const before = standing(s.world);
      s.world.fault = { ...at, error: refusal('P2034', 'write conflict', { name: GREENHOUSE }) };
      const answer = await write.run(s);
      assert.deepEqual([answer.status, answer.body], [409, { error: 'It has changed meanwhile — look again, then press once more' }], `${write.which}, at ${at.call}`);
      assert.deepEqual([s.world.fault, s.world.calls.at(-1), standing(s.world), s.world.audits], [null, 'rollback', before, []], `${write.which}, at ${at.call}: nothing kept, no audit row`);
    }
  }
});

test('R4b THE SAME CODE OUT OF THE AUDIT\'S WRITER, or of the user\'s lookup, is a fault, never "nothing kept": 500 — and what the transaction did stands', async () => {
  for (const { which, level, run, fault } of WRITES) {
    const s = seeded();
    s.world.fault = { call: 'audit', nth: 1, error: refusal('P2034', 'write conflict', { name: GREENHOUSE }) };
    const answer = await run(s);
    assert.deepEqual([answer.status, answer.body, (answer.thrown as Error & { code?: string }).code], [500, fault, 'P2034'], which);
    assert.deepEqual([s.world.calls.slice(-2), s.world.audits], [['commit', 'audit'], []], which);
    const row = s.world.rows[LEVEL_TABLES[level]].find((r) => r.id === s.one[level]);
    assert.equal(which.startsWith('PATCH') ? row?.[COLUMN[level]] : row, which.startsWith('PATCH') ? NEW_WORDS : undefined, `${which}: the change stands`);
    const early = seeded();
    early.world.fault = { call: 'users.findFirst', nth: 1, error: refusal('P2034', 'write conflict', null) };
    const lookup = await run(early);
    assert.deepEqual([lookup.status, lookup.body, early.world.calls], [500, fault, GATE], `${which}: at the lookup`);
  }
});

test('R4c A FAULT at any statement of the transaction and at its end: rolled back whole, no audit row, 500 in the house\'s words — told by its name and its code alone; a unique violation on a description\'s words is one too', async () => {
  for (const write of WRITES) {
    for (const at of await statementsOf(write)) {
      for (const [codeOf, error] of [
        ['P2003', refusal('P2003', 'a made-up constraint', { name: GREENHOUSE, text: FERN_LINES[1] })],
        [undefined, new Error(`made-up fault carrying ${FERNS}`)],
        ...(write.which === 'PATCH description' ? [['P2002', refusal('P2002', 'a made-up index', { text: FERN_LINES[1] })] as const] : []),
      ] as const) {
        const s = seeded();
        const before = standing(s.world);
        s.world.fault = { ...at, error };
        const answer = await write.run(s);
        assert.deepEqual([answer.status, answer.body], [500, write.fault], `${write.which}, at ${at.call}`);
        assert.deepEqual([s.world.fault, s.world.calls.at(-1), standing(s.world), s.world.audits], [null, 'rollback', before, []], `${write.which}, at ${at.call}: rolled back whole`);
        const thrown = answer.thrown as Error & { code?: string };
        assert.deepEqual([thrown.name, thrown.code], ['WorkLogFault', codeOf], `${write.which}, at ${at.call}`);
        holdsNoName(answer);
      }
    }
  }
});

// ─── R5 THE ROUTE, BY CONTENT ───────────────────────────────────────────────

test('R5 THE ROUTE, BY CONTENT: both handlers open with the gate; every statement names the caller word for word; no raw query, no paid call, no fetch, nothing logged but through faultOf; the conflict is read from the transaction alone, the audit row written after it; not in PUBLIC_PATHS; `names` is no task\'s key; the rules pure, no rule retyped', () => {
  const route = code(NAMES_ROUTE);
  assert.deepEqual([...route.matchAll(/^export (?:async function|const) (\w+)/gm)].map((m) => m[1]), ['PATCH', 'DELETE']);
  const [, ...handlers] = route.split(/^export async function /m);
  for (const [handler, method, message] of [[handlers[0], 'PATCH', 'Failed to save the name'], [handlers[1], 'DELETE', 'Failed to delete the name']]) {
    assert.ok(handler.startsWith(`${method}(request: Request, { params }: { params: Promise<{ level: string; id: string }> }) {\n  try {\n${[
      '    const userEmail = await getVerifiedEmail();',
      "    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
      '    const user = await prisma.users.findFirst({ where: { email: userEmail } });',
      "    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });",
    ].join('\n')}\n`), `${method} opens with the gate`);
    assert.ok(handler.trimEnd().endsWith(`  } catch (error) {\n    if (error instanceof NothingKept) return NextResponse.json(error.answer, { status: error.status });\n    return failClosedResponse('Work log name ${method}', '${message}', faultOf(error));\n  }\n}`), `${method}: what is thrown out is answered outside, and a fault is faultOf's`);
    assert.deepEqual([count(handler, 'overOneSnapshot('), count(handler, 'await writeAuditLog(')], [1, 1]);
    assert.ok(handler.indexOf('await writeAuditLog(') > handler.indexOf('overOneSnapshot('), `${method}: the audit row after its transaction`);
  }
  // The conflict's code is read in one place, around the one transaction.
  const [snapshot] = /^async function overOneSnapshot(?:.|\n)*?^\}$/m.exec(route) ?? [''];
  assert.ok(snapshot.includes("return await prisma.$transaction(run, { isolationLevel: 'RepeatableRead' });") && snapshot.includes("if (isDatabaseRefusal(error, 'P2034')) throw changedMeanwhile();"));
  assert.deepEqual([count(route, "(error, 'P2034')"), count(route, 'prisma.$transaction('), count(route, 'prisma.')], [1, 1, 3], 'the two user lookups and the one transaction');
  // Every statement names the caller, word for word: { …, user_id: user.id }.
  const statements = route.match(/\btx\.work_log_\w+\.\w+\(\{(?:.|\n)*?\}\)/g) ?? [];
  assert.deepEqual([statements.length, count(route, 'tx.work_log_')], [18, 18]);
  const WHERE = /^tx\.work_log_\w+\.\w+\(\{ where: \{ (?:id|project_id: id|id: objective\.project_id|id: line\.objective_id|objective_id: \{ in: objectives \}|description_id: \{ in: lines\.map\(\(l\) => l\.id\) \}|description_id: line\.id), user_id: user\.id \}/;
  for (const statement of statements) assert.match(statement, WHERE, `${statement.slice(0, 70)} names the caller`);
  const writes = statements.filter((statement) => /\.(?:updateMany|deleteMany)\(/.test(statement));
  assert.deepEqual(writes.map((statement) => /^tx\.work_log_(\w+\.\w+)\(/.exec(statement)![1]), ['projects.updateMany', 'objectives.updateMany', 'descriptions.updateMany', 'projects.deleteMany', 'objectives.deleteMany', 'objectives.updateMany', 'descriptions.deleteMany']);
  assert.doesNotMatch(route, /\$queryRaw|\$executeRaw|fetch\(|console\.|process\.env|rateLimit|requireTier|mode: '|\.(?:create|createMany|update|upsert|delete)\(/);
  assert.deepEqual([...route.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]), [
    'next/server', '@prisma/client', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/audit/writeAuditLog', '@/lib/http/failClosedResponse', '@/lib/worklog/worklog', '@/lib/worklog/worklogWords', '@/lib/worklog/objectives',
    '@/lib/worklog/objectivesWords', '@/lib/worklog/lineTasksWords', '@/lib/worklog/names', '@/lib/worklog/namesWords',
  ]);
  // Not public: no path of the middleware's list opens it.
  const open = /const PUBLIC_PATHS\b[^=]*= \[([\s\S]*?)\n\];/.exec(code(MIDDLEWARE));
  assert.ok(open !== null, 'the middleware\'s public paths');
  const paths = [...open[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(paths.includes('/pricing'), 'the list is read');
  for (const path of paths) assert.ok(!`${nameAddress('project', NO_SUCH_ID)}`.startsWith(path) || path === '/', `${path} does not open the route`);
  // The new folder hides no task's address.
  assert.ok(!worklogRules.ANY_KEY_SHAPE.test('names'), 'names is no task\'s key');
  // The rules: pure, and what stands is read — no length, no fingerprint and no words of an older rule typed again.
  assert.deepEqual([...code(RULES).matchAll(/from '([^']+)';$/gm)].map((m) => m[1]), ['./namesWords', './objectives', './objectivesWords', './worklog']);
  assert.doesNotMatch(code(RULES), /console\.|Date\.now|new Date\(|prisma|fetch\(|createHash|Array\.from|\b(?:80|200|500)\b|must be/);
});

// ─── S1 THE READ ────────────────────────────────────────────────────────────

const READS = ['tx.work_log_line_tasks.findMany', 'tx.work_log_tasks.findMany', 'tx.work_log_projects.findMany'];
/** The levels as the route answers them, in JSON — what the tables read. */
const readLevels = async (world: World): Promise<LinesAnswer> => {
  const answer = await ask(world, READ_ROUTE, 'GET', UNREAD);
  assert.equal(answer.status, 200, JSON.stringify(answer.body));
  return JSON.parse(JSON.stringify(answer.body)) as LinesAnswer;
};

test('S1 THE READ: ONE transaction of its three reads in their order, over one snapshot, each naming the caller, the tree\'s nested levels too; the caller\'s own rows alone; a line that goes between two of them is read whole, with its tasks, or not at all; a fault is the house\'s line', async () => {
  const { world, f, theirs } = seeded();
  const before = standing(world);
  const body = await readLevels(world);
  assert.deepEqual(world.calls, [...GATE, '$transaction', ...READS, 'commit'], 'one transaction, the three reads in it');
  assert.deepEqual(world.levels, ['RepeatableRead'], 'over one snapshot');
  // Each names the caller, and so does each level nested in the tree (what each selects is OBJECTIVES-01a's and 01b's, pinned there).
  const nested = world.asked[3].select as { objectives: { where: Row; select: { descriptions: { where: Row } } } };
  const CALLERS = { user_id: CALLER.id };
  assert.deepEqual(world.asked.slice(1).map((a) => [a.call, a.where]), READS.map((call) => [call, CALLERS]));
  assert.deepEqual([nested.objectives.where, nested.objectives.select.descriptions.where], [CALLERS, CALLERS]);
  // The answer is the rules' over the caller's own rows, and holds nothing of the other account's.
  const own = (table: Table): Row[] => world.rows[table].filter((row) => row.user_id === CALLER.id);
  const tree = own('work_log_projects').map((p) => ({ ...p, objectives: own('work_log_objectives').filter((o) => o.project_id === p.id).map((o) => ({ ...o, descriptions: own('work_log_descriptions').filter((d) => d.objective_id === o.id) })) }));
  const log = [...own('work_log_tasks')].reverse();
  assert.deepEqual(body, JSON.parse(JSON.stringify(tasksOnLinesOf(objectivesAnswerOf(tree as unknown as ProjectRead[]), own('work_log_line_tasks') as unknown as LinkRead[], log as unknown as LogTaskRead[]))));
  for (const word of [...Object.values(THEIRS), ...Object.values(theirs)]) assert.ok(!JSON.stringify(body).includes(word), `another account's ${word} is in no part of the answer`);
  assert.deepEqual([standing(world), world.audits], [before, []], 'a read writes nothing');

  // A line with a task on it goes just before each of the reads: the answer is the levels as they stood when it began.
  for (const call of READS) {
    const s = seeded();
    s.world.meanwhile = { call, run: () => goes(s.world, 'work_log_descriptions', f[1]) };
    assert.deepEqual(await readLevels(s.world), body, `a line gone before ${call}`);
    assert.equal(s.world.meanwhile, null);
    const after = await readLevels(s.world);
    assert.deepEqual(after.descriptions.map((d) => d.id), body.descriptions.map((d) => d.id).filter((id) => id !== f[1]), 'and the next read is without it');
  }
  for (const call of [...READS, 'commit']) {
    const broken = seeded().world;
    broken.fault = { call, nth: 1, error: refusal('P2034', 'write conflict', { text: FERN_LINES[0] }) };
    const fault = await ask(broken, READ_ROUTE, 'GET', UNREAD);
    assert.deepEqual([fault.status, fault.body], [500, { error: 'Failed to read the objectives', label: 'Work log objectives GET' }], call);
    holdsNoName(fault);
  }
});

// ─── K1 THE KICK-OFF ────────────────────────────────────────────────────────

test('K1 THE KICK-OFF whose project goes after it was read: its objective\'s insert meets the foreign key, and it answers the 404 of a project that never was, nothing kept, no audit row; a foreign key\'s refusal anywhere else is a fault', async () => {
  const kickOff = (world: World, project: string): Promise<Answer> => ask(world, READ_ROUTE, 'POST', requestOf('POST', '/api/worklog/objectives', { project, objective: NEW_WORDS, descriptions: 'one made-up line\nanother made-up line' }));
  const s = seeded();
  const never = await kickOff(s.world, NO_SUCH_ID);
  assert.deepEqual([never.status, never.body, world404(s.world)], [404, { error: 'No such project in your list', field: 'project' }, true]);
  s.world.meanwhile = { call: 'tx.work_log_objectives.create', run: () => goes(s.world, 'work_log_projects', s.greenhouse) };
  const without = seeded().world;
  goes(without, 'work_log_projects', s.greenhouse);
  const gone = await kickOff(s.world, s.greenhouse);
  assert.deepEqual([gone.status, gone.body], [never.status, never.body], 'the same 404');
  assert.deepEqual(world404(s.world), false);
  assert.deepEqual(s.world.calls, [...GATE, 'work_log_projects.findFirst', '$transaction', 'tx.work_log_objectives.create', 'rollback']);
  assert.deepEqual([standing(s.world), s.world.audits], [standing(without), []], 'the project is gone, and nothing of the kick-off is kept');
  // The same code at the lines' insert, or at the transaction's end, is no project that went.
  for (const call of ['tx.work_log_descriptions.createMany', 'commit']) {
    const broken = seeded();
    const before = standing(broken.world);
    broken.world.fault = { call, nth: 1, error: refusal('P2003', 'a made-up constraint', { text: NEW_WORDS }) };
    const fault = await kickOff(broken.world, broken.greenhouse);
    assert.deepEqual([fault.status, fault.body, standing(broken.world), broken.world.audits], [500, { error: 'Failed to kick off the objective', label: 'Work log objectives POST' }, before, []], call);
    holdsNoName(fault);
  }
  // And with its project there, it is kicked off.
  const kept = seeded();
  assert.equal((await kickOff(kept.world, kept.greenhouse)).status, 201);
  assert.ok(said(READ_ROUTE).includes('the violation of its foreign key (P2003) is thrown out the same way (ProjectGone), nothing is kept, and it answers the 404 of a project that never was'), 'the header says it');
});
/** Whether a request stopped before any transaction. */
function world404(world: World): boolean { return !world.calls.includes('$transaction'); }

// ─── L1 A TASK ON A LINE ────────────────────────────────────────────────────

const taskOnLine = (world: World, method: 'PUT' | 'DELETE', id: string, key: string): Promise<Answer> => ask(world, LINE_ROUTE, method, UNREAD, { id, key });
/** The database as another request's delete leaves it, and nothing of this one's. */
const withoutIt = (table: Table, id: string): Rows => {
  const { world } = seeded();
  goes(world, table, id);
  return standing(world);
};

test('L1a A TASK PUT ON A LINE: the objective\'s own row is written before the task\'s row on the line; an objective that went after the line was read, and a line that went before the insert, each answer the line\'s 404, nothing kept — not the task\'s updated_at, not the objective\'s — and no audit row', async () => {
  const s = seeded();
  const ORDER = ['tx.work_log_tasks.updateMany', 'tx.work_log_descriptions.findFirst', 'tx.work_log_line_tasks.findMany', 'tx.work_log_descriptions.findFirst', 'tx.work_log_objectives.updateMany', 'tx.work_log_line_tasks.create'];
  const put = await taskOnLine(s.world, 'PUT', s.f[2], 'FERN-01');
  assert.deepEqual([put.status, put.body, s.world.calls], [201, { key: 'FERN-01', changed: true }, [...GATE, '$transaction', ...ORDER, 'commit', 'audit']]);
  scoped(s.world);
  for (const [table, call, stopped] of [
    ['work_log_objectives', 'tx.work_log_objectives.updateMany', ORDER.slice(0, 5)], // the objective gone, its lines with it
    ['work_log_descriptions', 'tx.work_log_line_tasks.create', ORDER], // the line gone at the insert: its foreign key
  ] as const) {
    const g = seeded();
    const id = table === 'work_log_objectives' ? g.ferns : g.f[2];
    g.world.meanwhile = { call, run: () => goes(g.world, table, id) };
    const answer = await taskOnLine(g.world, 'PUT', g.f[2], 'FERN-01');
    assert.deepEqual([answer.status, answer.body, g.world.calls], [404, { error: 'No such description in your list' }, [...GATE, '$transaction', ...stopped, 'rollback']], table);
    assert.deepEqual([standing(g.world), g.world.audits], [withoutIt(table, id), []], `${table}: nothing kept`);
  }
});

test('L1b A TASK TAKEN OFF A LINE: the objective\'s own row is written before the task\'s row goes; an objective that went after the line was read answers the line\'s 404, nothing kept, no audit row; the header says the order and why', async () => {
  const s = seeded();
  const ORDER = ['tx.work_log_tasks.updateMany', 'tx.work_log_descriptions.findFirst', 'tx.work_log_line_tasks.findFirst', 'tx.work_log_objectives.updateMany', 'tx.work_log_line_tasks.deleteMany'];
  const off = await taskOnLine(s.world, 'DELETE', s.f[1], 'FERN-01');
  assert.deepEqual([off.status, off.body, s.world.calls], [200, { key: 'FERN-01', changed: true }, [...GATE, '$transaction', ...ORDER, 'commit', 'audit']]);
  scoped(s.world);
  const g = seeded();
  g.world.meanwhile = { call: 'tx.work_log_objectives.updateMany', run: () => goes(g.world, 'work_log_objectives', g.ferns) };
  const answer = await taskOnLine(g.world, 'DELETE', g.f[1], 'FERN-01');
  assert.deepEqual([answer.status, answer.body, g.world.calls], [404, { error: 'No such description in your list' }, [...GATE, '$transaction', ...ORDER.slice(0, 4), 'rollback']]);
  assert.deepEqual([standing(g.world), g.world.audits], [withoutIt('work_log_objectives', g.ferns), []], 'nothing kept');
  assert.ok(said(LINE_ROUTE).includes("Whoever writes an objective's lines, or the tasks on them, writes the objective's own row first"));
});

// ─── V1 THE PANEL, RENDERED ─────────────────────────────────────────────────

/** The opening tag that carries an attribute — thrown when there is not exactly one. */
function tagOf(html: string, attribute: string): string {
  const found = html.match(new RegExp(`<[a-z0-9]+(?: [^<>]*)? ${attribute}(?:="[^"]*")?(?: [^<>]*)?/?>`, 'g')) ?? [];
  assert.equal(found.length, 1, `exactly one element carries ${attribute} — ${found.length}`);
  return found[0];
}
const textOf = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
/** An element's words, by its attribute. */
function wordsOf(html: string, attribute: string): string {
  const tag = tagOf(html, attribute);
  const from = html.indexOf(tag) + tag.length;
  return textOf(html.slice(from, html.indexOf(`</${/^<([a-z0-9]+)/.exec(tag)![1]}>`, from)));
}
const has = (html: string, attribute: string): boolean => new RegExp(` ${attribute}(?:="[^"]*")?[ />]`).test(html);
const shut = (html: string, attribute: string): boolean => / disabled=""/.test(tagOf(html, attribute));
const never = (): void => { throw new Error('objectives01c: a rendered view calls nothing'); };
const panelProps = (over: Partial<NamesPanelProps>): NamesPanelProps => ({ answer: null, held: NOTHING_HELD, onPick: never, onType: never, onSave: never, onAsk: never, onKeep: never, onYes: never, onClose: never, ...over });
const drawPanel = (answer: LinesAnswer | null, held: Partial<NamesHeld> = {}): string => renderToStaticMarkup(React.createElement(NamesPanel, panelProps({ answer, held: { ...NOTHING_HELD, ...held } })));
/** The pick: each option's value and words, an option shut or picked said so; and each group's words. */
const pickOf = (html: string): { groups: string[]; options: string[][]; picked: string[] } => {
  const options = [...html.matchAll(/<option([^>]*)>([^<]*)<\/option>/g)];
  return {
    groups: [...html.matchAll(/<optgroup([^>]*)>/g)].map((m) => `${/ data-names-group="(\w+)"/.exec(m[1])![1]}: ${/ label="([^"]*)"/.exec(m[1])![1]}`),
    options: options.map((m) => [/ value="([^"]*)"/.exec(m[1])![1], `${/ disabled=""/.test(m[1]) ? '(shut) ' : ''}${textOf(m[2])}`]),
    picked: options.filter((m) => / selected=""/.test(m[1])).map((m) => textOf(m[2])),
  };
};
const CONTROLS = ['data-names-pick', 'data-names-box', 'data-names-save', 'data-names-delete', 'data-names-close', 'data-names-yes', 'data-names-keep'];
const SAID = ['data-names-saving', 'data-names-saved', 'data-names-deleted', 'data-names-refused'];

test('V1a EVERY NAME, AND WHAT IT HOLDS, from the levels as read: a project by its name, an objective after its project, a description after both with its number — each level in the read\'s own order; the counts under a name, a task on two lines once', async () => {
  const { world, greenhouse, cellar, ferns, moss, jars, f, m, j } = seeded();
  const answer = await readLevels(world);
  const names = namesOf(answer);
  assert.deepEqual(names.filter((n) => n.level === 'project'), [
    { level: 'project', id: cellar, name: CELLAR, pick: CELLAR }, { level: 'project', id: greenhouse, name: GREENHOUSE, pick: GREENHOUSE },
  ]);
  assert.deepEqual(new Map(names.filter((n) => n.level === 'objective').map((n) => [n.id, [n.name, n.pick]])), new Map([
    [ferns, [FERNS, `${GREENHOUSE} › ${FERNS}`]], [moss, [MOSS, `${GREENHOUSE} › ${MOSS}`]], [jars, [JARS, `${CELLAR} › ${JARS}`]],
  ]));
  const linesOf = (objective: string, ids: readonly string[], texts: readonly string[]): [string, string[]][] => ids.map((id, i) => [id, [texts[i], `${objective} › ${i + 1}. ${texts[i]}`]]);
  assert.deepEqual(new Map(names.filter((n) => n.level === 'description').map((n) => [n.id, [n.name, n.pick]])), new Map([
    ...linesOf(`${GREENHOUSE} › ${FERNS}`, f, FERN_LINES), ...linesOf(`${GREENHOUSE} › ${MOSS}`, m, MOSS_LINES), ...linesOf(`${CELLAR} › ${JARS}`, j, JAR_LINES),
  ]));
  assert.deepEqual(names.map((n) => n.id), [...answer.projects, ...answer.objectives, ...answer.descriptions].map((row) => row.id), 'coarse to fine, each level in the read\'s order');
  for (const [level, id, objectives, descriptions, tasks] of [
    ['project', greenhouse, 2, 6, 4], ['project', cellar, 1, 1, 0], ['objective', ferns, 0, 4, 3], ['objective', moss, 0, 2, 1], ['objective', jars, 0, 1, 0],
    ['description', f[0], 0, 0, 1], ['description', f[1], 0, 0, 2], ['description', f[2], 0, 0, 0], ['description', f[3], 0, 0, 1],
  ] as const) assert.deepEqual(nameHoldsOf(answer, { level, id }), { objectives, descriptions, tasks }, `${level} ${id}`);
  // The panel's counts are the route's: each name of each level, asked to be deleted with them, goes.
  for (const { level, id } of names) {
    const s = seeded();
    assert.equal((await remove(s.world, level, id, nameHoldsOf(answer, { level, id }))).status, 200, `${level} ${id}: as told`);
  }
});

test('V1b THE PANEL, RENDERED — nothing picked; a name of each level picked; its words changed: one select of every name in its groups, its first option shut; the box and its two chips once a name is picked, the save shut while the words are the saved ones; close always; a picked name that is gone is no pick; an empty group is not drawn', async () => {
  const { world, one } = seeded();
  const answer = await readLevels(world);
  const names = namesOf(answer);
  const nothing = drawPanel(answer);
  assert.equal(wordsOf(nothing, 'data-names-title'), 'Rename or delete a name');
  assert.match(nothing, /^<section class="[^"]+" aria-busy="false" data-names="true">/);
  assert.match(tagOf(nothing, 'data-names-pick'), /^<select class="min-w-\[16rem\] max-w-full px-1 py-0\.5 border border-border rounded text-xs bg-white" aria-label="choose a name" data-names-pick="true">$/);
  assert.deepEqual(pickOf(nothing), {
    groups: ['project: Projects', 'objective: Objectives', 'description: Descriptions'],
    options: [['', '(shut) choose a name'], ...names.map((n) => [n.id, n.pick])],
    picked: ['choose a name'],
  });
  assert.deepEqual([wordsOf(nothing, 'data-names-close'), shut(nothing, 'data-names-close')], ['close', false]);
  for (const mark of ['data-names-box', 'data-names-save', 'data-names-delete', 'data-names-asked', ...SAID]) assert.ok(!has(nothing, mark), `nothing picked: ${mark} is not drawn`);

  for (const level of NAMED_LEVELS) {
    const name = names.find((n) => n.id === one[level])!;
    const picked = drawPanel(answer, { picked: name.id, typed: name.name });
    assert.deepEqual(pickOf(picked).picked, [name.pick], level);
    assert.match(tagOf(picked, 'data-names-box'), new RegExp(`^<input type="text" class="block w-full max-w-\\[64rem\\] px-1 py-0\\.5 border border-border rounded text-xs bg-white" aria-label="The name" data-names-box="true" value="${name.name}"/>$`), level);
    assert.deepEqual([wordsOf(picked, 'data-names-save'), wordsOf(picked, 'data-names-delete'), wordsOf(picked, 'data-names-close')], ['save the name', 'delete', 'close']);
    assert.deepEqual([shut(picked, 'data-names-save'), shut(picked, 'data-names-delete'), shut(picked, 'data-names-close')], [true, false, false], `${level}: the words are the saved ones`);
    assert.ok(picked.indexOf('data-names-save') < picked.indexOf('data-names-delete') && picked.indexOf('data-names-delete') < picked.indexOf('data-names-close'));
    const typed = drawPanel(answer, { picked: name.id, typed: NEW_WORDS });
    assert.deepEqual([shut(typed, 'data-names-save'), / value="Oil the made-up hinge"\/>$/.test(tagOf(typed, 'data-names-box')), pickOf(typed).picked], [false, true, [name.pick]], `${level}: other words may be saved`);
    for (const html of [picked, typed]) for (const mark of ['data-names-asked', ...SAID]) assert.ok(!has(html, mark), `${level}: ${mark} is not drawn`);
  }
  // Gone from the read, or a read that is not in: no pick, whatever was typed or asked.
  for (const [levels, held] of [[answer, { picked: NO_SUCH_ID, typed: NEW_WORDS, asked: true }], [null, { picked: one.project, typed: NEW_WORDS, asked: true }]] as const) {
    const html = drawPanel(levels, held);
    assert.deepEqual(pickOf(html).picked, ['choose a name']);
    for (const mark of ['data-names-box', 'data-names-save', 'data-names-delete', 'data-names-asked', 'data-names-yes']) assert.ok(!has(html, mark), `${mark} is not drawn`);
    assert.ok(!shut(html, 'data-names-close'));
  }
  // An empty group is not drawn.
  const bare = drawPanel({ ...answer, objectives: [], descriptions: [] });
  assert.deepEqual(pickOf(bare).groups, ['project: Projects']);
  assert.deepEqual([pickOf(drawPanel(null)).groups, pickOf(drawPanel(null)).options], [[], [['', '(shut) choose a name']]]);
});

test('V1c THE PANEL, RENDERED — the question in red with its two chips, at each level, and the counts it tells are the counts "yes, delete it" hands back; a write running, every control shut and said; each of the three things said', async () => {
  const { world, one, f } = seeded();
  const answer = await readLevels(world);
  const names = namesOf(answer);
  const questions: Readonly<Record<NamedLevel, string>> = {
    project: `Delete ${GREENHOUSE}? Its 2 objectives and 6 descriptions go with it. Its 4 tasks stay in your work log. This can't be undone.`,
    objective: `Delete ${GREENHOUSE} › ${FERNS}? Its 4 descriptions go with it. Its 3 tasks stay in your work log. This can't be undone.`,
    description: `Delete ${GREENHOUSE} › ${FERNS} › 2. ${FERN_LINES[1]}? Its 2 tasks stay in your work log. This can't be undone.`,
  };
  for (const level of NAMED_LEVELS) {
    const name = names.find((n) => n.id === one[level])!;
    const held: NamesHeld = { ...NOTHING_HELD, picked: name.id, typed: name.name, asked: true };
    const html = drawPanel(answer, held);
    assert.equal(wordsOf(html, 'data-names-question'), questions[level]);
    assert.match(tagOf(html, 'data-names-question'), /^<p class="text-brand-red"/);
    assert.deepEqual([wordsOf(html, 'data-names-yes'), wordsOf(html, 'data-names-keep')], ['yes, delete it', 'keep it']);
    assert.match(tagOf(html, 'data-names-yes'), / class="px-2 py-0\.5 border border-brand-red\/40 text-brand-red rounded hover:bg-brand-red\/10 text-xs disabled:opacity-50"/);
    assert.ok(tagOf(html, 'data-names-keep').includes(`class="${chipClass}"`));
    assert.ok(html.indexOf('data-names-chips') < html.indexOf('data-names-asked'), 'under the chips');
    assert.ok(CONTROLS.filter((mark) => mark !== 'data-names-save').every((mark) => !shut(html, mark)));
    // What it tells is what a yes hands back, with the name.
    const yes: [NamedRow, NameHolds][] = [];
    const panel = NamesPanel(panelProps({ answer, held, onYes: (n, told) => { yes.push([n, told]); } }));
    pressIn(elementsIn(panel), 'data-names-yes');
    assert.deepEqual(yes, [[name, { objectives: 0, descriptions: 0, tasks: 0, ...HOLDS[level] }]]);
    assert.equal(deleteQuestionWords(level, name.pick, yes[0][1]), questions[level]);
    // A write running: every control shut, and said.
    const saving = drawPanel(answer, { ...held, saving: true });
    assert.deepEqual(CONTROLS.map((mark) => shut(saving, mark)), CONTROLS.map(() => true), `${level}: every control is shut`);
    assert.deepEqual([wordsOf(saving, 'data-names-saving'), SAVING_WORDS], ['saving…', 'saving…']);
    assert.match(saving, /^<section [^>]*aria-busy="true"/);
  }
  // A name that holds nothing is asked too.
  assert.equal(wordsOf(drawPanel(answer, { picked: f[2], typed: FERN_LINES[2], asked: true }), 'data-names-question'), `Delete ${GREENHOUSE} › ${FERNS} › 3. ${FERN_LINES[2]}? This can't be undone.`);
  // What came of the last write, beside the chips: one thing, or none.
  for (const [mark, held, spoken] of [
    ['data-names-saved', { picked: one.project, typed: GREENHOUSE, said: { kind: 'saved' } }, 'Saved.'],
    ['data-names-deleted', { said: { kind: 'deleted' } }, 'Deleted.'],
    ['data-names-refused', { picked: one.project, typed: CELLAR, said: { kind: 'refused', words: `${CELLAR} is already one of your projects` } }, `${CELLAR} is already one of your projects`],
  ] as [string, Partial<NamesHeld>, string][]) {
    const html = drawPanel(answer, held);
    assert.equal(wordsOf(html, mark), spoken);
    assert.deepEqual(SAID.filter((other) => has(html, other)), [mark]);
    assert.equal(/text-brand-red/.test(tagOf(html, mark)), mark === 'data-names-refused', `${mark}: a refusal alone is red`);
    assert.ok(html.indexOf('data-names-close') < html.indexOf(mark), 'beside the chips');
  }
});

test('V1d THE PANEL\'S FILE: words, the shared table\'s chip and the TYPE of the levels\' answer — nothing of the rules, which reach node\'s crypto; no state, no clock, nothing asked; its words read, its chip in red typed whole', () => {
  const panel = code(PANEL);
  assert.deepEqual([...panel.matchAll(/from '([^']+)';$/gm)].map((m) => m[1]).sort(), ['@/components/table/DataTable', '@/lib/worklog/lineTasks', '@/lib/worklog/namesWords', '@/lib/worklog/objectivesWords', '@/lib/worklog/worklogWords']);
  assert.match(panel, /^import type \{ LinesAnswer \} from '@\/lib\/worklog\/lineTasks';$/m);
  assert.doesNotMatch(panel, /\buse[A-Z]\w*\(|fetch\(|localStorage|sessionStorage|document\.|createHash|new Date\(|Date\.now/);
  // ObjectivesTable reads the panel, the words and — of the rules — nothing: the browser's bundle reaches no node crypto through it.
  assert.doesNotMatch(code(TABLE), /'@\/lib\/worklog\/names'|'@\/lib\/worklog\/objectives'/);
  assert.ok(said(TABLE).includes('A NAME RENAMED OR DELETED — OBJECTIVES-01c (Alex, 2026-12-25)'), 'the table\'s header says the step');
});

// ─── V2 THE BAR AND THE BLANK ROWS, RENDERED ────────────────────────────────

const viewProps = (answer: LinesAnswer, over: Partial<ObjectivesViewProps>): ObjectivesViewProps => ({
  read: { kind: 'read', answer }, zone: 'UTC',
  filters: NO_OBJECTIVES_FILTERS, onFilters: never, sort: null, onSort: never, openFilter: null, onOpenFilter: never,
  adding: null, onToggleProject: never, onToggleObjective: never, onToggleNames: never,
  names: { held: NOTHING_HELD, onPick: never, onType: never, onSave: never, onAsk: never, onKeep: never, onYes: never, onClose: never },
  projectBlank: EMPTY_PROJECT_BLANK, onProjectBlank: never, objectiveBlank: EMPTY_OBJECTIVE_BLANK, onObjectiveBlank: never,
  blankRefused: null, blankSaving: false, onSaveProject: never, onSaveObjective: never, onCancelBlank: never,
  picks: new Map(), rowRefused: new Map(), onPickStatus: never,
  lineFilters: NO_DESCRIPTIONS_FILTERS, onLineFilters: never, lineSort: null, onLineSort: never, lineOpenFilter: null, onLineOpenFilter: never,
  addingLines: false, onToggleLines: never, lineBlank: EMPTY_DESCRIPTION_BLANK, onLineBlank: never, lineRefused: null, lineSaving: false, onSaveLines: never, onCancelLines: never,
  openLine: null, onOpenLine: never, onCloseLine: never, taskPicked: '', onTaskPicked: never, taskSaving: false, taskRefused: null, onPutTask: never, onTakeOffTask: never,
  ...over,
});
const draw = (answer: LinesAnswer, over: Partial<ObjectivesViewProps> = {}): string => renderToStaticMarkup(React.createElement(ObjectivesView, viewProps(answer, over)));

test('V2a THE BAR: "rename or delete" after "+ objective", in the same looks pressed and not, shut when "+ objective" is; pressed, the panel stands first among the table\'s lines, over the names as read, and no blank row is drawn', async () => {
  const { world, one } = seeded();
  const answer = await readLevels(world);
  const closed = draw(answer);
  assert.equal(wordsOf(closed, 'data-objectives-names'), 'rename or delete');
  assert.ok(closed.indexOf('data-objectives-add-objective') < closed.indexOf('data-objectives-names'), 'after "+ objective"');
  const like = (html: string, mark: string): string => tagOf(html, mark).replace(mark, '…');
  assert.equal(like(closed, 'data-objectives-names'), like(closed, 'data-objectives-add-objective'), 'not pressed: the looks of "+ objective"');
  assert.ok(!has(closed, 'data-names') && !has(closed, 'data-names-pick'), 'closed: no panel');

  const open = draw(answer, { adding: 'names' });
  assert.equal(like(open, 'data-objectives-names'), like(draw(answer, { adding: 'objective' }), 'data-objectives-add-objective'), 'pressed: the looks of "+ objective" pressed');
  assert.match(tagOf(open, 'data-objectives-names'), / aria-pressed="true"/);
  assert.deepEqual([has(open, 'data-names'), pickOf(open.slice(open.indexOf('data-names'), open.indexOf('</section>'))).options.length], [true, 1 + namesOf(answer).length], 'the panel, over the names as read');
  assert.ok(!has(open, 'data-objectives-blank-row') && !has(open, 'data-objectives-blank-said'), 'no blank row is drawn');
  assert.ok(open.indexOf('data-objectives-controls') < open.indexOf('data-names=') && open.indexOf('data-names=') < open.indexOf('data-objectives-table'), 'under the bar, over the table');
  assert.ok(has(draw(answer, { adding: 'names', names: { ...viewProps(answer, {}).names, held: { ...NOTHING_HELD, picked: one.project, typed: GREENHOUSE } } }), 'data-names-box'), 'what it holds is handed to it');

  // First among the lines, and still no blank row, while the account holds projects alone; shut when "+ objective" is.
  const alone: LinesAnswer = { ...answer, objectives: [], descriptions: [] };
  const first = draw(alone, { adding: 'names' });
  assert.ok(first.indexOf('data-names=') < first.indexOf('data-objectives-no-objective') && !has(first, 'data-objectives-table'));
  for (const [levels, over, closedToBoth] of [
    [alone, {}, false], [{ ...alone, projects: [] }, {}, true], [answer, { read: { kind: 'reading' } }, true], [answer, { read: { kind: 'failed', words: null } }, true], [answer, { zone: null }, true],
  ] as [LinesAnswer, Partial<ObjectivesViewProps>, boolean][]) {
    const html = draw(levels, over);
    assert.deepEqual([shut(html, 'data-objectives-add-objective'), shut(html, 'data-objectives-names')], [closedToBoth, closedToBoth], JSON.stringify(over));
  }
});

test('V2b A BLANK ROW\'S PICK WHOSE NAME IS GONE IS NO PICK: a new objective\'s project and new descriptions\' objective each read as none — "choose …" picked, never another name — and the descriptions\' save is shut; one that stands is picked', async () => {
  const { world, greenhouse, ferns } = seeded();
  const answer = await readLevels(world);
  const selectOf = (html: string, box: string): string => { const at = html.indexOf(tagOf(html, box)); return html.slice(at, html.indexOf('</select>', at)); };
  const objectiveRow = (project: string): string => selectOf(draw(answer, { adding: 'objective', objectiveBlank: { ...EMPTY_OBJECTIVE_BLANK, project } }), 'data-objectives-box="project"');
  assert.deepEqual(pickOf(objectiveRow(greenhouse)).picked, [GREENHOUSE]);
  assert.deepEqual(pickOf(objectiveRow(NO_SUCH_ID)).picked, ['choose a project']);
  const linesRow = (objective: string): string => draw(answer, { addingLines: true, lineBlank: { ...EMPTY_DESCRIPTION_BLANK, objective } });
  for (const [objective, picked, closed] of [[ferns, `${GREENHOUSE} › ${FERNS}`, false], [NO_SUCH_ID, 'choose an objective', true], ['', 'choose an objective', true]] as const) {
    const html = linesRow(objective);
    assert.deepEqual([pickOf(selectOf(html, 'data-descriptions-box="objective"')).picked, shut(html, 'data-descriptions-blank-save')], [[picked], closed]);
  }
});

// ─── T1 THE TABLE, RUN ──────────────────────────────────────────────────────

type El = React.ReactElement<Row>;
/** Every React element of a tree, its children walked. */
function elementsIn(node: React.ReactNode): El[] {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
}
/** The one element that carries a mark, open, pressed by its own handler — or, given a value, changed to it. */
function pressIn(elements: readonly El[], mark: string, value?: string): void {
  const found = elements.filter((el) => el.props[mark] !== undefined);
  assert.equal(found.length, 1, `one element carries ${mark}`);
  assert.ok(found[0].props.disabled !== true, `${mark} is open`);
  if (value === undefined) (found[0].props.onClick as () => void)();
  else (found[0].props.onChange as (event: unknown) => void)({ target: { value } });
}
/** A component called with these hooks in React's place, for that one call. */
function withHooks<T>(hooks: Row, run: () => T): T {
  const holder = (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
  const before = holder.current;
  holder.current = hooks;
  try { return run(); } finally { holder.current = before; }
}
/** The Objectives table's bar and lines as the view hands them, and the names' panel drawn from what it was handed. */
function objectivesIn(props: ObjectivesViewProps): El[] {
  const tree = withHooks({ useMemo: (make: () => unknown) => make() }, () => ObjectivesView(props));
  const table = elementsIn(tree).find((el) => (el.type as unknown) === DataTable && el.props.name === 'objectives');
  assert.ok(table !== undefined, 'the Objectives table is drawn');
  return elementsIn([table.props.controls, table.props.children] as React.ReactNode).flatMap((el) => ((el.type as unknown) === NamesPanel ? elementsIn(NamesPanel(el.props as unknown as NamesPanelProps)) : [el]));
}
const press = (props: ObjectivesViewProps, mark: string, value?: string): void => pressIn(objectivesIn(props), mark, value);

/** A network of its own: the routes themselves, over one world. A write waits while it is held; it is lost while the network is down. */
function networkOf(world: World) {
  const LEVELS_URL = '/api/worklog/objectives';
  const asked: { method: string; url: string; init: RequestInit }[] = [];
  const net = { asked, down: false, held: null as Promise<void> | null };
  const send = async (url: string, init: RequestInit): Promise<Response> => {
    const method = init.method ?? 'GET';
    asked.push({ method, url, init });
    let answer: Answer;
    if (url === LEVELS_URL && method === 'GET') answer = await routeOf(world, READ_ROUTE).GET(UNREAD, { params: Promise.resolve({}) });
    else {
      if (net.held !== null) await net.held;
      if (net.down) throw new Error('made-up: no network');
      const named = /^\/api\/worklog\/names\/([^/?]+)\/([^/?]+)(?:\?.*)?$/.exec(url);
      assert.ok(named !== null, `${method} ${url} is an address of a name`);
      answer = await routeOf(world, NAMES_ROUTE)[method](new Request(`http://made-up.example${url}`, init), { params: Promise.resolve({ level: decodeURIComponent(named[1]), id: decodeURIComponent(named[2]) }) });
    }
    return new Response(JSON.stringify(answer.body), { status: answer.status, headers: { 'content-type': 'application/json' } });
  };
  return { net, send, since: (): string[] => asked.splice(0).map((a) => `${a.method} ${a.url}`), LEVELS: `GET ${LEVELS_URL}` };
}
/** Let every pending answer land. */
const settled = async (): Promise<void> => { for (let i = 0; i < 25; i += 1) await new Promise<void>((done) => setImmediate(done)); };
/** ObjectivesTable as React runs it, as far as it needs: its states kept in call order; after a draw each effect whose deps changed runs, its last cleanup first; drawn until nothing changes. What it hands the view is what is answered. */
function mountedTable(): { draw: () => Promise<ObjectivesViewProps> } {
  const states: unknown[] = [];
  const effects: { deps: readonly unknown[]; cleanup: unknown; run: (() => unknown) | null }[] = [];
  let [first, changed] = [true, false];
  const once = (): ObjectivesViewProps => {
    let [s, e] = [0, 0];
    changed = false;
    const tree = withHooks({
      useState: (initial: unknown) => {
        const place = s++;
        if (first) states[place] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
        return [states[place], (next: unknown): void => {
          const value = typeof next === 'function' ? (next as (was: unknown) => unknown)(states[place]) : next;
          if (!Object.is(value, states[place])) { states[place] = value; changed = true; }
        }];
      },
      useEffect: (run: () => unknown, deps: readonly unknown[]) => {
        const place = e++;
        const was = effects[place];
        if (was === undefined) effects[place] = { deps, cleanup: undefined, run };
        else if (!deps.every((d, i) => Object.is(d, was.deps[i]))) Object.assign(was, { deps, run });
      },
      useCallback: (run: unknown) => run,
    }, () => ObjectivesTable()) as unknown as El;
    first = false;
    for (const effect of effects) {
      if (effect.run === null) continue;
      if (typeof effect.cleanup === 'function') (effect.cleanup as () => void)();
      effect.cleanup = effect.run();
      effect.run = null;
    }
    assert.equal(tree.type, ObjectivesView);
    return tree.props as unknown as ObjectivesViewProps;
  };
  return {
    draw: async () => {
      for (let i = 0; i < 20; i += 1) {
        const props = once();
        await settled();
        if (!changed) return props;
      }
      return assert.fail('the table never stands still');
    },
  };
}
/** The table run over the routes: mounted and read, then handed to a test; the network is put back after it. */
async function overTheRoutes(run: (s: Seeded, table: { draw: () => Promise<ObjectivesViewProps> }, network: ReturnType<typeof networkOf>) => Promise<void>): Promise<void> {
  const s = seeded();
  const network = networkOf(s.world);
  const saved = globalThis.fetch;
  globalThis.fetch = network.send as unknown as typeof fetch;
  try {
    const table = mountedTable();
    const props = await table.draw();
    assert.deepEqual([props.read.kind, props.adding, props.names.held, network.since()], ['read', null, NOTHING_HELD, [network.LEVELS]], 'read once on mount, the panel closed');
    await run(s, table, network);
  } finally {
    globalThis.fetch = saved;
  }
}
const answerIn = (props: ObjectivesViewProps): LinesAnswer => (props.read.kind === 'read' ? props.read.answer : assert.fail('the levels are read'));
/** The names the panel lists now, by their words in the pick. */
const listed = (props: ObjectivesViewProps): string[] => namesOf(answerIn(props)).map((n) => n.pick);
const heldIn = (over: Partial<NamesHeld>): NamesHeld => ({ ...NOTHING_HELD, ...over });

test('T1a THE CHIP: pressed, the panel opens and the levels are read again, so it lists a name that came since; one thing is open at a time; pressed again, or closed, it closes and what it held is let go; picking another name starts it anew; typing or asking lets go of what was said', async () => {
  await overTheRoutes(async ({ world, greenhouse, ferns, one }, table, { since, LEVELS }) => {
    let props = await table.draw();
    world.rows.work_log_projects.push({ id: idOf(world), user_id: CALLER.id, name: NEW_WORDS, created_at: tick(world) });
    assert.ok(!listed(props).includes(NEW_WORDS));
    press(props, 'data-objectives-names');
    props = await table.draw();
    assert.deepEqual([props.adding, props.names.held, since()], ['names', NOTHING_HELD, [LEVELS]], 'opened, and read again');
    assert.ok(listed(props).includes(NEW_WORDS), 'the names that stand now');

    // A name picked, its words changed, its delete asked: what the panel holds.
    press(props, 'data-names-pick', ferns);
    props = await table.draw();
    assert.deepEqual(props.names.held, heldIn({ picked: ferns, typed: FERNS }));
    press(props, 'data-names-box', NEW_WORDS);
    props = await table.draw();
    assert.deepEqual(props.names.held, heldIn({ picked: ferns, typed: NEW_WORDS }));
    press(props, 'data-names-delete');
    props = await table.draw();
    assert.deepEqual(props.names.held, heldIn({ picked: ferns, typed: NEW_WORDS, asked: true }));
    press(props, 'data-names-keep');
    props = await table.draw();
    assert.deepEqual(props.names.held, heldIn({ picked: ferns, typed: NEW_WORDS }), '"keep it": no question, the words typed stand');
    press(props, 'data-names-delete');
    props = await table.draw();
    press(props, 'data-names-pick', one.description);
    props = await table.draw();
    assert.deepEqual(props.names.held, heldIn({ picked: one.description, typed: FERN_LINES[1] }), 'another name: anew');
    assert.deepEqual(since(), [], 'a pick, a word and a question ask no route');

    // One thing open at a time: a blank row closes the panel, and the panel a blank row; what each held is let go.
    press(props, 'data-objectives-add-objective');
    props = await table.draw();
    assert.deepEqual([props.adding, props.names.held, since()], ['objective', NOTHING_HELD, []]);
    props.onObjectiveBlank({ project: greenhouse, objective: NEW_WORDS, descriptions: 'one made-up line' });
    props = await table.draw();
    press(props, 'data-objectives-names');
    props = await table.draw();
    assert.deepEqual([props.adding, props.objectiveBlank, since()], ['names', EMPTY_OBJECTIVE_BLANK, [LEVELS]]);
    press(props, 'data-objectives-add-project');
    props = await table.draw();
    assert.deepEqual([props.adding, since()], ['project', []]);

    // Pressed again, and "close": each closes it, what it held is let go, and nothing is read for it.
    for (const close of ['data-objectives-names', 'data-names-close']) {
      press(props, 'data-objectives-names');
      props = await table.draw();
      press(props, 'data-names-pick', greenhouse);
      props = await table.draw();
      assert.deepEqual([props.adding, props.names.held.picked, since()], ['names', greenhouse, [LEVELS]]);
      press(props, close);
      props = await table.draw();
      assert.deepEqual([props.adding, props.names.held, since()], [null, NOTHING_HELD, []], close);
    }
  });
});

test('T1b A SAVE: PATCH to the name\'s own address with exactly { name: the words typed }; while it runs no chip closes the panel; a yes is said, keeps the name picked with its new words, and the levels are read again; a no is said in the route\'s words, the words typed stand, and the levels are read again too', async () => {
  await overTheRoutes(async ({ world, greenhouse, ferns, one }, table, { net, since, LEVELS }) => {
    let props = await table.draw();
    press(props, 'data-objectives-names');
    await table.draw();
    since();
    for (const [level, kept] of [['project', 'Madeup Orangery'], ['objective', 'Raise the made-up palms'], ['description', 'Sift the made-up sand']] as const) {
      props = await table.draw();
      press(props, 'data-names-pick', one[level]);
      props = await table.draw();
      press(props, 'data-names-box', `  ${kept} `);
      props = await table.draw();
      let land: () => void = never;
      net.held = new Promise<void>((done) => { land = done; });
      press(props, 'data-names-save');
      props = await table.draw();
      const running = heldIn({ picked: one[level], typed: `  ${kept} `, saving: true });
      assert.deepEqual([props.adding, props.names.held], ['names', running], `${level}: it runs`);
      assert.deepEqual(net.asked.map((a) => [a.method, a.url, a.init.body, a.init.headers, a.init.cache]), [
        ['PATCH', `/api/worklog/names/${level}/${one[level]}`, JSON.stringify({ name: `  ${kept} ` }), { 'content-type': 'application/json' }, 'no-store'],
      ], `${level}: its exact address, its exact body`);
      for (const chip of ['data-objectives-add-project', 'data-objectives-add-objective', 'data-objectives-names']) {
        press(props, chip);
        props = await table.draw();
        assert.deepEqual([props.adding, props.names.held], ['names', running], `${level}: ${chip} closes nothing while it runs`);
      }
      assert.equal(since().length, 1, 'and asks nothing');
      land();
      net.held = null;
      props = await table.draw();
      assert.deepEqual([props.adding, props.names.held, since()], ['names', heldIn({ picked: one[level], typed: kept, said: { kind: 'saved' } }), [LEVELS]], `${level}: said, still picked, read again`);
      assert.ok(namesOf(answerIn(props)).some((n) => n.id === one[level] && n.name === kept), `${level}: its new words are in the pick`);
      assert.equal(rowOf(world.rows, LEVEL_TABLES[level], one[level])[COLUMN[level]], kept);
    }

    // A no: a taken name — by a project that came since the last read. It is said, the words typed stand, and the read lists it.
    press(props, 'data-names-pick', greenhouse);
    props = await table.draw();
    assert.deepEqual(props.names.held.said, NOTHING_SAID, 'another name picked: what was said is let go');
    world.rows.work_log_projects.push({ id: idOf(world), user_id: CALLER.id, name: NEW_WORDS, created_at: tick(world) });
    press(props, 'data-names-box', NEW_WORDS.toUpperCase());
    props = await table.draw();
    press(props, 'data-names-save');
    props = await table.draw();
    const refused = heldIn({ picked: greenhouse, typed: NEW_WORDS.toUpperCase(), said: { kind: 'refused', words: `${NEW_WORDS.toUpperCase()} is already one of your projects` } });
    assert.deepEqual([props.names.held, since()], [refused, [`PATCH /api/worklog/names/project/${greenhouse}`, LEVELS]], 'read again after a no');
    assert.ok(listed(props).includes(NEW_WORDS), 'the name that took it is listed now');
    // A word typed, or the delete asked, lets go of what was said.
    press(props, 'data-names-box', 'x');
    props = await table.draw();
    assert.deepEqual(props.names.held, heldIn({ picked: greenhouse, typed: 'x' }));

    // No answer in words: the network down. Said so, never guessed.
    net.down = true;
    press(props, 'data-names-save');
    props = await table.draw();
    assert.deepEqual([props.names.held, since()], [heldIn({ picked: greenhouse, typed: 'x', said: { kind: 'refused', words: WRITE_FAILED_WORDS } }), [`PATCH /api/worklog/names/project/${greenhouse}`, LEVELS]]);
    press(props, 'data-names-delete');
    props = await table.draw();
    assert.deepEqual(props.names.held, heldIn({ picked: greenhouse, typed: 'x', asked: true }), 'asking lets go of what was said');
    assert.equal(answerIn(props).objectives.some((o) => o.id === ferns), true, 'and nothing went');
  });
});

test('T1c A DELETE: DELETE to the name\'s own address with exactly the counts its question told; a no — what it holds changed meanwhile — is said, closes the question, and the levels are read again, so asked once more it tells what it holds now; a yes is said, picks nothing, and the levels are read again; no task of the log goes', async () => {
  await overTheRoutes(async ({ world, one, greenhouse, ferns, f }, table, { net, since, LEVELS }) => {
    const asking = (props: ObjectivesViewProps): string => String(elementsIn(objectivesIn(props).find((el) => el.props['data-names-question'] !== undefined))[0].props.children);
    const pickAndAsk = async (id: string): Promise<ObjectivesViewProps> => {
      let props = await table.draw();
      press(props, 'data-names-pick', id);
      props = await table.draw();
      press(props, 'data-names-delete');
      return table.draw();
    };
    press(await table.draw(), 'data-objectives-names');
    await table.draw();
    since();
    const log = JSON.stringify(world.rows.work_log_tasks);

    // THE LINE: a task comes on it after its question was told.
    let props = await pickAndAsk(one.description);
    assert.match(asking(props), / Its 2 tasks stay in your work log\. /);
    world.rows.work_log_line_tasks.push({ id: idOf(world), user_id: CALLER.id, description_id: one.description, task_key: '#8', created_at: tick(world) });
    let land: () => void = never;
    net.held = new Promise<void>((done) => { land = done; });
    press(props, 'data-names-yes');
    props = await table.draw();
    const running = heldIn({ picked: one.description, typed: FERN_LINES[1], asked: true, saving: true });
    assert.deepEqual([props.names.held, net.asked.map((a) => [a.method, a.url, a.init.body, a.init.cache])], [running, [['DELETE', `/api/worklog/names/description/${one.description}?tasks=2`, undefined, 'no-store']]]);
    for (const chip of ['data-objectives-add-project', 'data-objectives-add-objective', 'data-objectives-names']) {
      press(props, chip);
      props = await table.draw();
      assert.deepEqual([props.adding, props.names.held], ['names', running], `${chip} closes nothing while it runs`);
    }
    since();
    land();
    net.held = null;
    props = await table.draw();
    const no = heldIn({ picked: one.description, typed: FERN_LINES[1], said: { kind: 'refused', words: 'It has changed meanwhile — look again, then press once more' } });
    assert.deepEqual([props.adding, props.names.held, since()], ['names', no, [LEVELS]], 'said, the question closed, read again');
    assert.ok(world.rows.work_log_descriptions.some((row) => row.id === one.description), 'nothing went');
    // Asked once more, it tells what it holds now — and a yes takes it.
    press(props, 'data-names-delete');
    props = await table.draw();
    assert.deepEqual(props.names.held, heldIn({ picked: one.description, typed: FERN_LINES[1], asked: true }), 'asking lets go of what was said');
    assert.match(asking(props), / Its 3 tasks stay in your work log\. /);
    press(props, 'data-names-yes');
    props = await table.draw();
    assert.deepEqual([props.adding, props.names.held, since()], ['names', heldIn({ said: { kind: 'deleted' } }), [`DELETE /api/worklog/names/description/${one.description}?tasks=3`, LEVELS]], 'said, nothing picked, read again');
    assert.deepEqual(answerIn(props).descriptions.filter((d) => d.objectiveId === ferns).map((d) => d.no), [1, 3, 4], 'the lines left keep their numbers');

    // THE OBJECTIVE and THE PROJECT: each with its own counts, in their order.
    for (const [level, id, told] of [['objective', ferns, 'descriptions=3&tasks=2'], ['project', greenhouse, 'objectives=1&descriptions=2&tasks=1']] as const) {
      props = await pickAndAsk(id);
      press(props, 'data-names-yes');
      props = await table.draw();
      assert.deepEqual([props.names.held, since()], [heldIn({ said: { kind: 'deleted' } }), [`DELETE /api/worklog/names/${level}/${id}?${told}`, LEVELS]], level);
      assert.ok(!namesOf(answerIn(props)).some((n) => n.id === id), `${level}: no longer listed`);
    }
    assert.ok(!world.rows.work_log_descriptions.some((row) => f.includes(String(row.id))));
    assert.equal(JSON.stringify(world.rows.work_log_tasks), log, 'no task of the log went, and none was written');

    // A no with no words: said so, the question closed, and the levels read again.
    props = await pickAndAsk(answerIn(props).projects[0].id);
    net.down = true;
    press(props, 'data-names-yes');
    props = await table.draw();
    assert.deepEqual([props.names.held.asked, props.names.held.said, since().length], [false, { kind: 'refused', words: WRITE_FAILED_WORDS }, 2]);
    // And a name picked that another request deletes: gone from the next read, it is no pick.
    net.down = false;
    const { picked } = props.names.held;
    goes(world, 'work_log_projects', picked);
    press(props, 'data-names-delete');
    props = await table.draw();
    press(props, 'data-names-yes');
    props = await table.draw();
    assert.deepEqual(props.names.held.said, { kind: 'refused', words: 'No such project in your list' });
    assert.ok(!objectivesIn(props).some((el) => el.props['data-names-box'] !== undefined || el.props['data-names-question'] !== undefined), 'its box and its question are not drawn');
  });
});
