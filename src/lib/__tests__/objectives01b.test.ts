/**
 * OBJECTIVES-01b (Alex, 2026-12-24): A TASK IS PUT ON A LINE — one table (one migration), one route that puts a task of the
 * work log on a line of an objective and takes it off it, the objectives' read with the tasks on the lines, and the two
 * tables' new cells.
 *   S1 A STAGE, A LINE DONE, AN OBJECTIVE FINISHED · L1 WHERE IT WAS LEFT OFF · A1 THE ANSWER · W1 THE WORDS
 *   M1 THE MIGRATION, BY NAME · R1 THE ROUTE · R2 THE READ · T1 THE TABLES, RENDERED
 * The two routes RUN on a stand-in prisma written here (objectives01a.test.ts's way: each route's code transpiled, every
 * import handed in) that honours each where and each select it is asked, refuses as the migration's unique index and foreign
 * keys do, and rolls a transaction back — a task's updated_at too. The view is RENDERED (renderToStaticMarkup), and the table
 * itself is RUN on stand-in hooks (addEvent01.test.ts's way), its controls pressed by their own handlers. Every file is read
 * through the one reader (src/lib/sourceText.ts). It pins this step's own files and lines alone (PINS-01).
 * No database, no browser, no network. Every name, line, task, account, id and day here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { Prisma } from '@prisma/client';
import { code, comments, rejoin } from '../sourceText';
import * as worklogRules from '../worklog/worklog';
import * as worklogWords from '../worklog/worklogWords';
import { SAVING_WORDS, TASK_NOT_FOUND_WORDS, WORK_STATUSES, WRITE_FAILED_WORDS, columnWords, type WorkStatus } from '../worklog/worklogWords';
import * as levelRules from '../worklog/objectives';
import { objectivesAnswerOf, type ObjectivesAnswer } from '../worklog/objectives';
import * as levelWords from '../worklog/objectivesWords';
import * as rules from '../worklog/lineTasks';
import {
  STATUS_STAGES, isFinished, isLineDone, leftOffOf, stageOf, tasksOnLinesOf, type LeftOff, type LineRow, type LineTask, type LinesAnswer, type LinkRead, type LogTaskRead,
} from '../worklog/lineTasks';
import * as words from '../worklog/lineTasksWords';
import { leftOffWords, lineKeysWords, lineNumbersWords, lineStatusesWords, linesDoneWords, taskPickWords } from '../worklog/lineTasksWords';
import { tableCsv } from '../table/csv';
import { columnValuesOf, filterRows, withFilter } from '../table/filters';
import { sortRows } from '../table/sort';
import { BLANK } from '../table/words';
import DataTable from '@/components/table/DataTable';
import ObjectivesTable, {
  DESCRIPTIONS_TABLE_COLUMNS, EMPTY_DESCRIPTION_BLANK, EMPTY_OBJECTIVE_BLANK, EMPTY_PROJECT_BLANK, NO_DESCRIPTIONS_FILTERS, NO_OBJECTIVES_FILTERS, OBJECTIVES_ROW_TINT,
  OBJECTIVES_TABLE_COLUMNS, ObjectivesView, answerOf, objectiveLinesOf, type ObjectivesViewProps,
} from '@/components/worklog/ObjectivesTable';
import { NOTHING_HELD } from '@/components/worklog/NamesPanel'; // OBJECTIVES-01c (2026-12-25): the view draws the names' panel, and it is closed here

Object.assign(globalThis, { React });

const RULES = 'src/lib/worklog/lineTasks.ts';
const WORDS = 'src/lib/worklog/lineTasksWords.ts';
const HEADS = 'src/lib/worklog/objectivesWords.ts';
const TABLE = 'src/components/worklog/ObjectivesTable.tsx';
const ROUTE = 'src/app/api/worklog/descriptions/[id]/tasks/[key]/route.ts';
const READ_ROUTE = 'src/app/api/worklog/objectives/route.ts';
const MIGRATION_NAME = '20261224180000_objectives_01b_tasks_on_lines';
const MIGRATION_DIR = `prisma/migrations/${MIGRATION_NAME}`;
const MIGRATION = `${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';

const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (text: string, part: string): number => text.split(part).length - 1;
/** A file's comments as one line of words. */
const said = (file: string): string => comments(file).replace(/\n\s*(?:\*|--|\/\/\/?) ?/g, ' ').replace(/\s+/g, ' ');

// Made-up names and lines; made-up tasks, by made-up keys.
const ORRERY = 'Madeup Orrery';
const FOUNDRY = 'Madeup Foundry';
const PLANETS = 'Turn the made-up planets';
const BRASS = 'Polish the made-up brass';
const CHIME = 'Cast the made-up chime';
const PLANET_LINES = ['Cut the made-up gear', 'Hang the made-up moon', 'Oil the made-up crank', 'Dim the made-up lamp'];
const BRASS_LINES = ['Rub the made-up rim', 'Buff the made-up base'];
const CHIME_LINES = ['Pour the made-up bronze', 'Strike the made-up chime'];
/** Two zones a day apart for the same instant. */
const EAST = 'Pacific/Kiritimati';
const WEST = 'Pacific/Pago_Pago';

const on = (key: string, status: WorkStatus): LineTask => ({ key, status });
const at = (instant: string): Date => new Date(instant);

// ─── S1 A STAGE, A LINE DONE, AN OBJECTIVE FINISHED ─────────────────────────

test('S1 A STAGE, A LINE DONE, AN OBJECTIVE FINISHED: each of the nine statuses has its one stage, and a tenth would not compile; a line with no task is not done, nor is one holding a task at any stage but done; an objective is finished when it holds a line and none of its lines is short of done', () => {
  const stages: Record<WorkStatus, string> = {
    asked: 'not_started', prompt_handed: 'in_flight', building: 'in_flight', stopped: 'in_flight', reported: 'in_flight', pr_open: 'in_flight', merged: 'done', live: 'done', closed: 'closed',
  };
  assert.deepEqual(STATUS_STAGES, stages);
  assert.deepEqual(Object.keys(STATUS_STAGES), WORK_STATUSES, 'all nine, in the work log\'s order');
  assert.equal(WORK_STATUSES.length, 9);
  for (const status of WORK_STATUSES) assert.equal(stageOf(status), stages[status], status);
  assert.match(code(RULES), /\} as const satisfies Record<WorkStatus, Stage>;/, 'typed whole: a tenth status does not compile until it is placed');

  // A LINE: no task; one task in each status; two done; one done and one not.
  assert.equal(isLineDone([]), false, 'a line with no task is not done');
  assert.deepEqual(WORK_STATUSES.filter((status) => isLineDone([on('GEAR-01', status)])), ['merged', 'live']);
  assert.equal(isLineDone([on('GEAR-01', 'merged'), on('GEAR-02', 'live')]), true);
  for (const other of WORK_STATUSES.filter((status) => stages[status] !== 'done')) {
    assert.deepEqual([isLineDone([on('GEAR-01', 'live'), on('GEAR-02', other)]), isLineDone([on('GEAR-01', other), on('GEAR-02', 'live')])], [false, false], `live beside ${other}`);
  }

  // AN OBJECTIVE: 0 of 0, 0 of 3, 2 of 3, 3 of 3, 1 of 1.
  assert.deepEqual(([[0, 0], [0, 3], [2, 3], [3, 3], [1, 1]] as const).map(([done, lines]) => isFinished(done, lines)), [false, false, false, true, true]);
});

// ─── L1 WHERE IT WAS LEFT OFF ───────────────────────────────────────────────

const NOTHING: LeftOff = { last: null, inFlight: [], notStarted: [], closed: [], bare: [] };

test('L1a WHERE IT WAS LEFT OFF: the task that changed last, a tie going to the first by key; the others by key in their three lists, the done ones in none; a task on three lines counted once; the lines with no task ascending; no task at all; a task that is not in the read thrown by name', () => {
  const change = new Map([
    ['GEAR-2', at('2026-11-02T09:00:00.000Z')], ['GEAR-10', at('2026-11-01T09:00:00.000Z')], ['MOON-1', at('2026-11-05T02:30:00.000Z')], ['MOON-2', at('2026-11-03T02:30:00.000Z')],
    ['CRANK-1', at('2026-10-30T09:00:00.000Z')], ['CRANK-02', at('2026-10-29T09:00:00.000Z')], ['#3', at('2026-11-04T09:00:00.000Z')], ['#12', at('2026-11-04T08:00:00.000Z')], ['GEAR-9', at('2026-10-01T09:00:00.000Z')],
  ]);
  const lines = [
    { no: 7, tasks: [] },
    { no: 2, tasks: [on('GEAR-10', 'asked'), on('GEAR-2', 'building'), on('GEAR-9', 'asked')] },
    { no: 1, tasks: [on('GEAR-2', 'building'), on('MOON-1', 'live'), on('MOON-2', 'merged')] },
    { no: 5, tasks: [] },
    { no: 3, tasks: [on('GEAR-2', 'building'), on('CRANK-02', 'closed'), on('CRANK-1', 'closed'), on('#12', 'stopped'), on('#3', 'pr_open')] },
  ];
  const left = leftOffOf(lines, change);
  assert.deepEqual(left, {
    last: { key: 'MOON-1', status: 'live', at: '2026-11-05T02:30:00.000Z' },
    inFlight: [on('#3', 'pr_open'), on('#12', 'stopped'), on('GEAR-2', 'building')],
    notStarted: ['GEAR-9', 'GEAR-10'],
    closed: ['CRANK-1', 'CRANK-02'],
    bare: [5, 7],
  }, 'the last change; the rest by key, digits read as numbers; GEAR-2, on three lines, once; MOON-2, done, in no list');
  assert.deepEqual(lines.map((l) => l.no), [7, 2, 1, 5, 3], 'what was handed in stands as it was');

  // The last can be of any stage, and is then in no list of the others.
  for (const [status, list] of [['asked', 'notStarted'], ['reported', 'inFlight'], ['closed', 'closed'], ['merged', null]] as const) {
    const only = leftOffOf([{ no: 1, tasks: [on('GEAR-2', status)] }], change);
    assert.deepEqual(only, { ...NOTHING, last: { key: 'GEAR-2', status, at: '2026-11-02T09:00:00.000Z' } }, `${status}: said once, not in ${list ?? 'any list'} again`);
  }
  // A tie for the last change: the first by key — GEAR-2 before GEAR-10 — whichever is read first.
  const same = at('2026-11-06T12:00:00.000Z');
  const tie = new Map([['GEAR-10', same], ['GEAR-2', at('2026-11-06T12:00:00.000Z')], ['GEAR-9', at('2026-11-06T11:59:59.999Z')]]);
  for (const tasks of [[on('GEAR-10', 'asked'), on('GEAR-2', 'asked'), on('GEAR-9', 'asked')], [on('GEAR-9', 'asked'), on('GEAR-2', 'asked'), on('GEAR-10', 'asked')]]) {
    const tied = leftOffOf([{ no: 1, tasks }], tie);
    assert.deepEqual([tied.last?.key, tied.notStarted], ['GEAR-2', ['GEAR-9', 'GEAR-10']]);
  }
  // No task at all; no line at all.
  assert.deepEqual(leftOffOf([{ no: 3, tasks: [] }, { no: 1, tasks: [] }], change), { ...NOTHING, bare: [1, 3] });
  assert.deepEqual(leftOffOf([], change), NOTHING);
  // A task on a line that is not among the tasks handed in.
  assert.throws(() => leftOffOf([{ no: 1, tasks: [on('LAMP-1', 'asked')] }], change), /^Error: lineTasks: LAMP-1 is on a line and is no task of the read$/);
});

test('L1b ITS WORDS: each part alone and all five together, in order; the day in the viewer\'s own zone; no part — the blank dash; line numbers as words, three or more in a row by the run\'s two ends', () => {
  const last = { key: 'GEAR-02', status: 'pr_open', at: '2026-11-05T02:30:00.000Z' } as const;
  assert.equal(leftOffWords({ ...NOTHING, last }, 'UTC'), '2026-11-05: GEAR-02 PR open.');
  assert.equal(leftOffWords({ ...NOTHING, inFlight: [on('#7', 'reported'), on('GEAR-03', 'prompt_handed')] }, 'UTC'), 'In flight: #7 Reported, GEAR-03 Prompt handed.');
  assert.equal(leftOffWords({ ...NOTHING, notStarted: ['MOON-9', 'MOON-10'] }, 'UTC'), 'Not started: MOON-9, MOON-10.');
  assert.equal(leftOffWords({ ...NOTHING, closed: ['CRANK-01'] }, 'UTC'), 'Closed: CRANK-01.');
  assert.equal(leftOffWords({ ...NOTHING, bare: [2, 3, 4, 9] }, 'UTC'), 'Lines with no task: 2–4, 9.');
  const all: LeftOff = { last, inFlight: [on('#7', 'reported')], notStarted: ['MOON-9', 'MOON-10'], closed: ['CRANK-01'], bare: [4] };
  assert.equal(leftOffWords(all, 'UTC'), '2026-11-05: GEAR-02 PR open. In flight: #7 Reported. Not started: MOON-9, MOON-10. Closed: CRANK-01. Lines with no task: 4.');
  // The day is the viewer's own: the same instant, a day apart.
  assert.deepEqual([EAST, 'UTC', WEST].map((zone) => leftOffWords({ ...NOTHING, last }, zone)), ['2026-11-05: GEAR-02 PR open.', '2026-11-05: GEAR-02 PR open.', '2026-11-04: GEAR-02 PR open.']);
  // No part at all.
  assert.equal(leftOffWords(NOTHING, 'UTC'), BLANK);
  // The line numbers.
  for (const [numbers, read] of [[[], ''], [[4], '4'], [[1, 2], '1, 2'], [[1, 2, 3], '1–3'], [[2, 3, 4, 9], '2–4, 9'], [[1, 3, 5], '1, 3, 5'], [[1, 2, 4, 5, 6, 8, 9], '1, 2, 4–6, 8, 9']] as [number[], string][]) {
    assert.equal(lineNumbersWords(numbers), read, JSON.stringify(numbers));
  }
});

// ─── A1 THE ANSWER ──────────────────────────────────────────────────────────

const idFor = (tail: string): string => `00000000-0000-4000-8000-${tail.padStart(12, '0')}`;
const [P1, P2] = [idFor('a1'), idFor('a2')];
const [O_PLANETS, O_CHIME, O_BRASS] = [idFor('b1'), idFor('b2'), idFor('b3')];
const [G1, G2, G3, G4] = [idFor('c1'), idFor('c2'), idFor('c3'), idFor('c4')];
const [C1, C2] = [idFor('d1'), idFor('d2')];
const [B1, B2] = [idFor('e1'), idFor('e2')];
const linesOf = (objectiveId: string, project: string, objective: string, ids: readonly string[], texts: readonly string[]) => ids.map((id, i) => ({ id, objectiveId, project, objective, no: i + 1, text: texts[i] }));
/** Three objectives: one part-way, one with every line done, one with no task on a line. */
const LEVELS: ObjectivesAnswer = {
  projects: [{ id: P2, name: FOUNDRY }, { id: P1, name: ORRERY }],
  objectives: [
    { id: O_PLANETS, projectId: P1, project: ORRERY, name: PLANETS, status: 'open', firstAt: '2026-11-01T09:00:00.000Z', lastAt: '2026-11-05T02:30:00.000Z', descriptions: 4 },
    { id: O_CHIME, projectId: P2, project: FOUNDRY, name: CHIME, status: 'parked', firstAt: '2026-11-01T08:00:00.000Z', lastAt: '2026-11-03T08:00:00.000Z', descriptions: 2 },
    { id: O_BRASS, projectId: P1, project: ORRERY, name: BRASS, status: 'parked', firstAt: '2026-11-01T07:00:00.000Z', lastAt: '2026-11-02T08:00:00.000Z', descriptions: 2 },
  ],
  descriptions: [
    ...linesOf(O_PLANETS, ORRERY, PLANETS, [G1, G2, G3, G4], PLANET_LINES), ...linesOf(O_CHIME, FOUNDRY, CHIME, [C1, C2], CHIME_LINES), ...linesOf(O_BRASS, ORRERY, BRASS, [B1, B2], BRASS_LINES),
  ],
};
/** The log's tasks in the order read: the last change first. */
const LOG: readonly LogTaskRead[] = [
  { key: 'GEAR-02', title: 'GEAR-02: cut the made-up gear again', status: 'building', last_at: at('2026-11-05T02:30:00.000Z') },
  { key: '#7', title: 'A made-up seventh pull', status: 'reported', last_at: at('2026-11-04T10:00:00.000Z') },
  { key: 'CHIME-02', title: 'CHIME-02: strike the made-up chime', status: 'live', last_at: at('2026-11-03T08:00:00.000Z') },
  { key: 'CHIME-01', title: 'CHIME-01: pour the made-up bronze', status: 'merged', last_at: at('2026-11-02T08:00:00.000Z') },
  { key: 'GEAR-01', title: 'GEAR-01: cut the made-up gear', status: 'live', last_at: at('2026-11-01T18:00:00.000Z') },
  { key: 'MOON-10', title: 'MOON-10: hang the made-up moon', status: 'asked', last_at: at('2026-11-01T17:00:00.000Z') },
  { key: 'MOON-9', title: 'MOON-9: find the made-up moon', status: 'asked', last_at: at('2026-11-01T16:00:00.000Z') },
  { key: 'CRANK-01', title: 'CRANK-01: oil the made-up crank', status: 'closed', last_at: at('2026-11-01T15:00:00.000Z') },
  { key: 'LAMP-01', title: 'LAMP-01: dim the made-up lamp', status: 'stopped', last_at: at('2026-11-01T14:00:00.000Z') },
];
const link = (description_id: string, task_key: string): LinkRead => ({ description_id, task_key });
/** Out of order, so the answer's own order is told. LAMP-01 is on no line. */
const LINKS: readonly LinkRead[] = [
  link(G3, 'MOON-10'), link(C2, 'CHIME-02'), link(G2, 'GEAR-02'), link(G1, 'GEAR-01'), link(G3, 'MOON-9'), link(C1, 'CHIME-02'), link(G2, 'GEAR-01'), link(C1, 'CHIME-01'), link(G3, '#7'), link(G3, 'CRANK-01'),
];

test('A1 THE ANSWER: from made-up levels, rows and tasks — each line\'s tasks by key; done per line; the count, the finish and the left-off per objective; the log\'s tasks in the order read; no row at all; every line of one objective done → finished; each of the four throws by name', () => {
  const answer = tasksOnLinesOf(LEVELS, LINKS, LOG);
  assert.deepEqual(answer.projects, LEVELS.projects, 'the projects are as they were');
  assert.deepEqual(answer.descriptions, LEVELS.descriptions.map((d) => ({ ...d, ...({
    [G1]: { tasks: [on('GEAR-01', 'live')], done: true },
    [G2]: { tasks: [on('GEAR-01', 'live'), on('GEAR-02', 'building')], done: false },
    [G3]: { tasks: [on('#7', 'reported'), on('CRANK-01', 'closed'), on('MOON-9', 'asked'), on('MOON-10', 'asked')], done: false },
    [G4]: { tasks: [], done: false },
    [C1]: { tasks: [on('CHIME-01', 'merged'), on('CHIME-02', 'live')], done: true },
    [C2]: { tasks: [on('CHIME-02', 'live')], done: true },
    [B1]: { tasks: [], done: false },
    [B2]: { tasks: [], done: false },
  } as Record<string, { tasks: LineTask[]; done: boolean }>)[d.id] })), 'each line as it was, its tasks by key, and whether it is done');
  assert.deepEqual(answer.objectives, [
    { ...LEVELS.objectives[0], done: 1, finished: false, leftOff: { last: { key: 'GEAR-02', status: 'building', at: '2026-11-05T02:30:00.000Z' }, inFlight: [on('#7', 'reported')], notStarted: ['MOON-9', 'MOON-10'], closed: ['CRANK-01'], bare: [4] } },
    { ...LEVELS.objectives[1], done: 2, finished: true, leftOff: { ...NOTHING, last: { key: 'CHIME-02', status: 'live', at: '2026-11-03T08:00:00.000Z' } } },
    { ...LEVELS.objectives[2], done: 0, finished: false, leftOff: { ...NOTHING, bare: [1, 2] } },
  ]);
  assert.deepEqual(answer.tasks, LOG.map(({ key, title, status }) => ({ key, title, status })), 'the log\'s tasks, whole, in the order read');
  // The answer is what JSON carries: no Date, nothing undefined.
  assert.deepEqual(JSON.parse(JSON.stringify(answer)), answer);

  // No row at all, and no task in the log either.
  const none = tasksOnLinesOf(LEVELS, [], []);
  assert.deepEqual(none.tasks, []);
  assert.deepEqual(none.descriptions.map((d) => [d.tasks, d.done]), LEVELS.descriptions.map(() => [[], false]));
  assert.deepEqual(none.objectives.map((o) => [o.done, o.finished, o.leftOff]), [[0, false, { ...NOTHING, bare: [1, 2, 3, 4] }], [0, false, { ...NOTHING, bare: [1, 2] }], [0, false, { ...NOTHING, bare: [1, 2] }]]);
  assert.deepEqual(tasksOnLinesOf({ projects: [], objectives: [], descriptions: [] }, [], []), { projects: [], objectives: [], descriptions: [], tasks: [] });
  // One line short of done, then every line done → finished — told anew at each read, the status picked standing beside it.
  const short = tasksOnLinesOf(LEVELS, LINKS.filter((l) => l.description_id !== C2), LOG).objectives[1];
  assert.deepEqual([short.done, short.finished, short.status, short.leftOff.bare], [1, false, 'parked', [2]]);

  // THROWN BY NAME, never drawn.
  assert.throws(() => tasksOnLinesOf(LEVELS, LINKS, [...LOG, { key: 'LAMP-02', title: 'LAMP-02: a made-up lamp', status: 'shipped', last_at: at('2026-11-01T14:00:00.000Z') }]), /^Error: worklog: no status "shipped"$/);
  assert.throws(() => tasksOnLinesOf(LEVELS, [link(idFor('ff'), 'GEAR-01')], LOG), /^Error: lineTasks: GEAR-01 is on a line that is not in the read$/);
  assert.throws(() => tasksOnLinesOf(LEVELS, [link(G1, 'GEAR-99')], LOG), /^Error: lineTasks: a line holds GEAR-99, which is no task of the read$/);
  assert.throws(() => tasksOnLinesOf(LEVELS, [...LINKS, link(B1, 'GEAR-01')], LOG), /^Error: lineTasks: GEAR-01 is on the lines of two objectives$/);
});

// ─── W1 THE WORDS ───────────────────────────────────────────────────────────

/** Every sentence of this step, typed once here to be compared with the words file. */
const SENTENCES = [
  'Done', 'Tasks on this line', 'No task on this line yet.', 'choose a task', 'put on this line', 'take off', 'close',
  'Your work log holds no task yet — log one with + task, then put it on this line.', 'Every task of your work log is on this line.', 'No such description in your list',
];
/** The pieces of the sentences that are built: none may be typed outside the words file either. */
const PIECES = ['} of ${', '} done', 'In flight: ', 'Not started: ', 'Closed: ', 'Lines with no task: ', ' — take it off there first', '`Put ${', '`Took ${', ' on a description', ' off a description'];

test('W1 THE WORDS: every word the two tables and the route say of a line\'s tasks, exactly; the pick\'s words, cut at eighty characters; saving, the task\'s 404 and the pick\'s mark are read, never retyped; the two lists of heads; the words file imports the rules\' types alone; no other file of this step types one of its sentences', () => {
  // The Objectives table: how many lines are done; done.
  assert.deepEqual([linesDoneWords(0, 4), linesDoneWords(1, 1), linesDoneWords(12, 40)], ['0 of 4 done', '1 of 1 done', '12 of 40 done']);
  assert.equal(words.OBJECTIVE_DONE_WORDS, 'Done');
  // The Descriptions table: none, one, two.
  assert.deepEqual([[], [on('GEAR-01', 'live')], [on('GEAR-01', 'live'), on('GEAR-02', 'pr_open')]].map((tasks) => [lineKeysWords(tasks), lineStatusesWords(tasks)]), [[BLANK, BLANK], ['GEAR-01', 'Live'], ['GEAR-01 · GEAR-02', 'Live · PR open']]);
  assert.equal(lineStatusesWords(WORK_STATUSES.map((status) => on('GEAR-01', status))), 'Asked · Prompt handed · Building · Stopped · Reported · PR open · Merged · Live · Closed', 'the work log\'s own nine');
  // The opened line.
  assert.deepEqual([words.LINE_TASKS_TITLE, words.NO_LINE_TASK_WORDS, words.CHOOSE_TASK_WORDS, words.PUT_TASK_WORDS, words.TAKE_OFF_TASK_WORDS, words.CLOSE_LINE_WORDS], ['Tasks on this line', 'No task on this line yet.', 'choose a task', 'put on this line', 'take off', 'close']);
  assert.deepEqual([words.NO_LOG_TASK_WORDS, words.EVERY_TASK_ON_LINE_WORDS], ['Your work log holds no task yet — log one with + task, then put it on this line.', 'Every task of your work log is on this line.']);
  assert.deepEqual([words.LINE_SAVING_WORDS, SAVING_WORDS], ['saving…', 'saving…']);
  // The pick: a title that starts with its key as it is; one that does not after its key; eighty characters whole, eighty-one cut — a character counted once however many bytes.
  assert.equal(taskPickWords({ key: 'GEAR-01', title: 'GEAR-01: cut the made-up gear' }), 'GEAR-01: cut the made-up gear');
  assert.equal(taskPickWords({ key: '#7', title: 'A made-up seventh pull' }), '#7 — A made-up seventh pull');
  assert.equal(words.TASK_PICK_MAX, 80);
  const titled = (characters: number, filler: string): string => `GEAR-01${filler.repeat(characters - 7)}`;
  for (const filler of ['x', '😀', '字']) {
    assert.equal(taskPickWords({ key: 'GEAR-01', title: titled(80, filler) }), titled(80, filler), `eighty of ${filler}: whole`);
    assert.equal(taskPickWords({ key: 'GEAR-01', title: titled(81, filler) }), `${titled(80, filler)}…`, `eighty-one of ${filler}: cut at eighty`);
  }
  assert.equal(taskPickWords({ key: '#7', title: 'x'.repeat(76) }), `#7 — ${'x'.repeat(75)}…`, 'the key and its dash are counted too');
  assert.equal(taskPickWords({ key: '#7', title: 'x'.repeat(75) }), `#7 — ${'x'.repeat(75)}`);
  // The refusals and the audit rows' words.
  assert.equal(words.LINE_NOT_FOUND_WORDS, 'No such description in your list');
  assert.equal(words.taskElsewhereWords('GEAR-01', ORRERY, PLANETS), `GEAR-01 is on ${ORRERY} › ${PLANETS} — take it off there first`);
  assert.deepEqual([words.taskPutWords('#7'), words.taskTakenOffWords('GEAR-01')], ['Put #7 on a description', 'Took GEAR-01 off a description']);

  // The two lists of heads, and the one shared head read from the work log.
  assert.deepEqual(levelWords.OBJECTIVES_COLUMNS.map((c) => [c.key, c.label]), [['start', 'Start Date'], ['end', 'End Date'], ['project', 'Project'], ['objective', 'Objective'], ['descriptions', 'Descriptions'], ['leftOff', 'Where I Left Off'], ['status', 'Status']]);
  assert.deepEqual(levelWords.DESCRIPTIONS_COLUMNS.map((c) => [c.key, c.label]), [['project', 'Project'], ['objective', 'Objective'], ['no', 'No.'], ['description', 'Description'], ['task', 'Task'], ['status', 'Status']]);
  assert.equal(levelWords.descriptionsColumnWords('status'), columnWords('status'));
  assert.equal(count(code(HEADS), "  { key: 'status', label: columnWords('status') },\n"), 2, 'Status is the work log\'s own head in both lists');
  assert.equal(count(said(HEADS), 'OBJECTIVES-01b (2026-12-24)') + count(said(HEADS), '(OBJECTIVES-01b, 2026-12-24'), 4, 'the four comments are re-said, each dated');

  // The words file: the shared words read, never retyped; the rules' types alone; pure.
  const file = code(WORDS);
  assert.deepEqual([...file.matchAll(/^import (.*) from '([^']+)';$/gm)].map((m) => [m[1], m[2]]), [
    ['{ BLANK }', '@/lib/table/words'], ['type { LeftOff, LineTask, LogTask }', './lineTasks'], ['{ objectivePickWords }', './objectivesWords'], ['{ SAVING_WORDS, dayWords, statusWords }', './worklogWords'],
  ]);
  for (const shared of [SAVING_WORDS, TASK_NOT_FOUND_WORDS, '›', `'${BLANK}'`, 'Prompt handed', 'PR open']) assert.ok(!file.includes(shared), `the words file does not retype ${shared}`);
  assert.match(file, /export const LINE_SAVING_WORDS = SAVING_WORDS;/);
  assert.match(file, /=> `\$\{key\} is on \$\{objectivePickWords\(project, objective\)\} — take it off there first`;/);
  assert.doesNotMatch(file, /prisma|console\.|Date\.now|new Date\(|fetch\(/);
  // Each sentence is typed in the words file, and in no other file of this step.
  const typedIn = (text: string, sentence: string): boolean => /^[A-Za-z]+$/.test(sentence)
    ? [`'${sentence}'`, `"${sentence}"`, `\`${sentence}\``, `>${sentence}<`].some((form) => text.includes(form))
    : text.includes(sentence);
  for (const sentence of [...SENTENCES, ...PIECES]) assert.ok(typedIn(file, sentence), `the words file types: ${sentence}`);
  for (const other of [RULES, HEADS, TABLE, ROUTE, READ_ROUTE]) {
    for (const sentence of [...SENTENCES, ...PIECES]) assert.ok(!typedIn(code(other), sentence), `${other} does not type: ${sentence}`);
  }
  // Nor does one type a head, or the work log's shared words.
  for (const other of [RULES, WORDS, TABLE, ROUTE, READ_ROUTE]) {
    for (const word of ['Where I Left Off', 'Task', 'Status', SAVING_WORDS, TASK_NOT_FOUND_WORDS]) assert.ok(!typedIn(code(other), word), `${other} does not type: ${word}`);
  }
});

// ─── M1 THE MIGRATION, BY NAME ──────────────────────────────────────────────

/** The model as this step writes it, on its own lines, under its note. */
const MODEL = {
  note: [5195, 5203], first: 5204, last: 5213,
  text: [
    'model work_log_line_tasks {',
    '  id             String   @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid',
    '  user_id        String',
    '  description_id String   @db.Uuid',
    '  task_key       String   @db.VarChar(48)',
    '  created_at     DateTime @default(now()) @db.Timestamptz(6)',
    '',
    '  @@unique([description_id, task_key])',
    '  @@index([user_id, task_key])',
    '}',
  ],
} as const;

test('M1 THE MIGRATION, BY NAME: the one file of its own folder — one CREATE TABLE; three foreign keys by name, each ON DELETE CASCADE ON UPDATE CASCADE, the task\'s to that account\'s own log; the unique index and the plain one by name; nothing existing altered; its header\'s sentences; the schema\'s one model, field for field, on its own lines, under its note, with no relation', () => {
  assert.deepEqual(readdirSync(resolve(process.cwd(), MIGRATION_DIR)), ['migration.sql']);
  const sql = code(MIGRATION);
  const statements = sql.split(';').map((s) => s.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()).filter((s) => s !== '');
  const foreign = (name: string, columns: string, to: string): string => `ALTER TABLE "work_log_line_tasks" ADD CONSTRAINT "${name}" FOREIGN KEY (${columns}) REFERENCES ${to} ON DELETE CASCADE ON UPDATE CASCADE`;
  assert.deepEqual(statements, [
    'CREATE TABLE "work_log_line_tasks" ("id" UUID NOT NULL DEFAULT gen_random_uuid(), "user_id" TEXT NOT NULL, "description_id" UUID NOT NULL, "task_key" VARCHAR(48) NOT NULL, "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "work_log_line_tasks_pkey" PRIMARY KEY ("id"))',
    foreign('work_log_line_tasks_user_id_fkey', '"user_id"', '"users"("id")'),
    foreign('work_log_line_tasks_description_id_fkey', '"description_id"', '"work_log_descriptions"("id")'),
    foreign('work_log_line_tasks_task_fkey', '"user_id", "task_key"', '"work_log_tasks"("user_id", "key")'),
    'CREATE UNIQUE INDEX "work_log_line_tasks_description_id_task_key_key" ON "work_log_line_tasks"("description_id", "task_key")',
    'CREATE INDEX "work_log_line_tasks_user_id_task_key_idx" ON "work_log_line_tasks"("user_id", "task_key")',
  ]);
  // Counted, so the list above cannot hide one; and nothing existing is altered, read or changed.
  assert.deepEqual(['CREATE TABLE ', 'FOREIGN KEY', 'ON DELETE CASCADE ON UPDATE CASCADE', 'CREATE UNIQUE INDEX ', 'CREATE INDEX ', 'ALTER TABLE '].map((part) => count(sql, part)), [1, 3, 3, 1, 1, 3]);
  for (const s of statements.filter((x) => x.startsWith('ALTER'))) assert.match(s, /^ALTER TABLE "work_log_line_tasks" ADD CONSTRAINT /, 'every ALTER adds a constraint to the new table');
  assert.doesNotMatch(sql.replaceAll('ON DELETE CASCADE ON UPDATE CASCADE', ''), /\b(UPDATE|DELETE|DROP|INSERT|TRUNCATE)\b|ALTER\s+TYPE|ALTER\s+COLUMN|SET NULL/i);
  // The header's sentences.
  const header = said(MIGRATION);
  for (const sentence of [
    'OBJECTIVES-01b (Alex, 2026-12-24) — A TASK IS PUT ON A LINE',
    'one row per (line, task): a task of the work log, by its key, on a line of an objective.',
    'Written by src/app/api/worklog/descriptions/[id]/tasks/[key]/route.ts',
    'read by src/app/api/worklog/objectives/route.ts',
    'HELD HERE, NOT BY CONVENTION, by name:',
    'work_log_line_tasks_description_id_task_key_key (description_id, task_key): a task is on a line once.',
    'work_log_line_tasks_task_fkey (user_id, task_key) is a task of THAT account\'s log: the foreign key is to work_log_tasks (user_id, key), its unique index work_log_tasks_user_id_key_key as 20261221130000_worklog_01a_work_log made it, so a row can never name another account\'s task.',
    'work_log_line_tasks_description_id_fkey the line exists.',
    'work_log_line_tasks_user_id_fkey the account exists.',
    'HELD BY ITS ONE WRITER, NOT HERE — said so:',
    '(1) THE LINE IS THE CALLER\'S OWN: the route reads the line by its id and the caller\'s id before it writes.',
    '(2) A TASK IS ON THE LINES OF ONE OBJECTIVE: the route\'s transaction writes the task\'s own row first, which holds that row until the transaction ends, so two requests for one task run one after the other; and it refuses a line of a second objective.',
    'The read throws by name on a row that breaks either: such a row is never drawn.',
    'schema.prisma DECLARES NO RELATION',
    'ON DELETE CASCADE on all three',
    'No route deletes a line, a task or an account\'s work log today.',
    'NO BACKFILL: no row existed',
    'Nothing existing is read or changed: no table, column, row, type, index or constraint.',
    'AUTHORED, NOT APPLIED: the production build applies it after the merge',
    'Once applied it is never edited or renamed.',
  ]) assert.ok(header.includes(sentence), `the header says: ${sentence}`);

  // THE SCHEMA: the one model, field for field, on its own lines, under its note — and no relation in it.
  const schema = whole(SCHEMA).split('\n');
  const model = schema.slice(MODEL.first - 1, MODEL.last);
  assert.deepEqual(model, MODEL.text, `:${MODEL.first}–:${MODEL.last}, field for field`);
  assert.doesNotMatch(model.join('\n'), /@relation|work_log_tasks|work_log_descriptions|\busers\b|\[\]/, 'no relation is declared, to any model');
  const note = schema.slice(MODEL.note[0] - 1, MODEL.note[1]);
  assert.ok(note.every((l) => l.startsWith('/// ')), `its note on :${MODEL.note[0]}–:${MODEL.note[1]}`);
  assert.deepEqual([schema[MODEL.note[0] - 3], schema[MODEL.note[0] - 2]], ['}', ''], 'a blank line above it, after the model before it');
  const noted = note.map((l) => l.slice(4)).join(' ');
  for (const part of ['OBJECTIVES-01b (Alex, 2026-12-24)', MIGRATION_NAME, 'Written by src/app/api/worklog/descriptions/[id]/tasks/[key]/route.ts', 'src/app/api/worklog/objectives/route.ts', 'each ON DELETE CASCADE', 'work_log_line_tasks_user_id_fkey', 'work_log_line_tasks_description_id_fkey', 'work_log_line_tasks_task_fkey', 'NO relation is declared']) assert.ok(noted.includes(part), `the note says: ${part}`);
});

// ─── R1 THE ROUTE, ON A STAND-IN PRISMA ─────────────────────────────────────

type Row = Record<string, unknown>;
interface Answer { readonly status: number; readonly body: Row; readonly thrown?: unknown }
interface StandInProject { id: string; user_id: string; name: string }
interface StandInObjective { id: string; user_id: string; project_id: string; name: string; status: string; created_at: Date; updated_at: Date }
interface StandInLine { id: string; user_id: string; objective_id: string; no: number; text: string }
interface StandInTask { user_id: string; key: string; title: string; status: string; first_at: Date; last_at: Date; updated_at: Date }
interface StandInLink { id: string; user_id: string; description_id: string; task_key: string; created_at: Date }
/** What a query was asked, as it was asked. */
interface Asked { readonly call: string; readonly where?: Row; readonly data?: Row; readonly orderBy?: unknown; readonly select?: Row }
interface World {
  email: string | null;
  users: { id: string; email: string }[];
  projects: StandInProject[];
  objectives: StandInObjective[];
  lines: StandInLine[];
  tasks: StandInTask[];
  links: StandInLink[];
  /** Every call, in order — the transaction's own as 'tx.', and how it ended: 'commit', or 'rollback'. */
  calls: string[];
  asked: Asked[];
  audits: Row[];
  /** A fault the named call throws, on its nth time. */
  fault: { call: string; nth: number; error: unknown } | null;
  ids: number;
  clock: number;
}
const CALLER = { id: 'user-made-up-caller', email: 'caller@made-up.example' };
const OTHER = { id: 'user-made-up-other', email: 'other@made-up.example' };
const idOf = (world: World): string => `abcdef00-0000-4000-8000-${String((world.ids += 1)).padStart(12, '0')}`;
const tick = (world: World): Date => new Date(Date.UTC(2026, 10, 3, 9, 0, 0) + (world.clock += 1) * 1000);
const NO_SUCH_ID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
/** What the database holds, whole: two of these alike and nothing was kept between them. */
const held = ({ projects, objectives, lines, tasks, links }: World): string => JSON.stringify({ projects, objectives, lines, tasks, links });

const clientVersion = Prisma.prismaVersion.client;
/** A refusal of the migration's own, by its constraint — its message carries the row, as Postgres's does. */
const refusal = (codeOf: 'P2002' | 'P2003', constraint: string, row: unknown): Error => new Prisma.PrismaClientKnownRequestError(`made-up: ${constraint} — failing row ${JSON.stringify(row)}`, { code: codeOf, clientVersion, meta: { target: constraint } });

/** A row against a where: equality, { in } and { not } — any other shape is refused, never read as no filter. */
function matches(row: Row, where: Row): boolean {
  return Object.entries(where).every(([field, want]) => {
    const have = row[field];
    if (want === undefined || !Object.hasOwn(row, field)) throw new Error(`objectives01b: the stand-in was asked ${field}: ${String(want)}`);
    if (typeof want !== 'object' || want === null) return have === want;
    const asked = Object.entries(want as Row);
    if (asked.length === 1 && asked[0][0] === 'in' && Array.isArray(asked[0][1])) return asked[0][1].includes(have);
    if (asked.length === 1 && asked[0][0] === 'not') return have !== asked[0][1];
    throw new Error(`objectives01b: the stand-in reads no where of the shape ${field}: ${JSON.stringify(want)}`);
  });
}
const picked = (row: Row, select: Row): Row => Object.fromEntries(Object.entries(select).filter(([, how]) => how === true).map(([field]) => [field, row[field]]));
/** The rows in the orders asked, the first first. */
const ordered = (rows: Row[], orderBy: readonly Record<string, 'asc' | 'desc'>[]): Row[] => [...rows].sort((a, b) => {
  for (const [field, way] of orderBy.flatMap((o) => Object.entries(o))) {
    const [x, y] = [a[field], b[field]] as [string | Date, string | Date];
    if (+(x > y) !== +(x < y)) return (x > y ? 1 : -1) * (way === 'asc' ? 1 : -1);
  }
  return 0;
});

/** A stand-in prisma: honours the where and the select it is asked (the tree's nested levels too); refuses a row as the migration's foreign keys and unique index do; a transaction that throws rolls back whole. */
function prismaOf(world: World) {
  const counts = new Map<string, number>();
  const step = (call: string, asked: Omit<Asked, 'call'> | null = null): void => {
    world.calls.push(call);
    if (asked !== null) world.asked.push({ call, ...asked });
    const nth = (counts.get(call) ?? 0) + 1;
    counts.set(call, nth);
    if (world.fault !== null && world.fault.call === call && world.fault.nth === nth) {
      const { error } = world.fault;
      world.fault = null;
      throw error;
    }
  };
  const rowsOf = (rows: readonly unknown[], where: Row): Row[] => (rows as Row[]).filter((row) => matches(row, where));
  const models = (prefix: string) => {
    /** The two reads and the one write every table of the route's is asked. */
    const table = (name: string, rows: () => readonly unknown[]) => ({
      findFirst: async ({ where, select }: { where: Row; select: Row }): Promise<Row | null> => {
        step(`${prefix}${name}.findFirst`, { where, select });
        const found = rowsOf(rows(), where)[0];
        return found === undefined ? null : picked(found, select);
      },
      findMany: async ({ where, orderBy, select }: { where: Row; orderBy?: readonly Record<string, 'asc' | 'desc'>[]; select: Row }): Promise<Row[]> => {
        step(`${prefix}${name}.findMany`, { where, ...(orderBy === undefined ? {} : { orderBy }), select });
        const found = rowsOf(rows(), where);
        return (orderBy === undefined ? found : ordered(found, orderBy)).map((row) => picked(row, select));
      },
      updateMany: async ({ where, data }: { where: Row; data: Row }): Promise<{ count: number }> => {
        step(`${prefix}${name}.updateMany`, { where, data });
        const found = rowsOf(rows(), where);
        for (const row of found) Object.assign(row, data);
        return { count: found.length };
      },
    });
    return {
      users: {
        findFirst: async ({ where }: { where: Row }) => {
          step(`${prefix}users.findFirst`, { where });
          return rowsOf(world.users, where)[0] ?? null;
        },
      },
      work_log_tasks: table('work_log_tasks', () => world.tasks),
      work_log_descriptions: table('work_log_descriptions', () => world.lines),
      work_log_objectives: table('work_log_objectives', () => world.objectives),
      work_log_projects: {
        ...table('work_log_projects', () => world.projects),
        // The tree: the projects, each with its objectives, each with its descriptions — a nested level by its own where and select.
        findMany: async ({ where, select }: { where: Row; select: Row }) => {
          const call = `${prefix}work_log_projects.findMany`;
          const second = select.objectives as { where: Row; select: Row };
          const third = second.select.descriptions as { where: Row; select: Row };
          step(call, { where, select });
          return rowsOf(world.projects, where).map((p) => ({
            ...picked(p, select),
            objectives: rowsOf(world.objectives.filter((o) => o.project_id === p.id), second.where).map((o) => ({
              ...picked(o, second.select),
              descriptions: rowsOf(world.lines.filter((l) => l.objective_id === o.id), third.where).map((l) => picked(l, third.select)),
            })),
          }));
        },
      },
      work_log_line_tasks: {
        ...table('work_log_line_tasks', () => world.links),
        create: async ({ data, select }: { data: { user_id: string; description_id: string; task_key: string }; select: Row }): Promise<Row> => {
          step(`${prefix}work_log_line_tasks.create`, { data, select });
          if (!world.users.some((u) => u.id === data.user_id)) throw refusal('P2003', 'work_log_line_tasks_user_id_fkey', data);
          if (!world.lines.some((l) => l.id === data.description_id)) throw refusal('P2003', 'work_log_line_tasks_description_id_fkey', data);
          if (!world.tasks.some((t) => t.user_id === data.user_id && t.key === data.task_key)) throw refusal('P2003', 'work_log_line_tasks_task_fkey', data);
          if (world.links.some((l) => l.description_id === data.description_id && l.task_key === data.task_key)) throw refusal('P2002', 'work_log_line_tasks_description_id_task_key_key', data);
          const row: StandInLink = { id: idOf(world), created_at: tick(world), ...data };
          world.links.push(row);
          return picked(row as unknown as Row, select);
        },
        deleteMany: async ({ where }: { where: Row }): Promise<{ count: number }> => {
          step(`${prefix}work_log_line_tasks.deleteMany`, { where });
          const gone = rowsOf(world.links, where);
          world.links = world.links.filter((l) => !gone.includes(l as unknown as Row));
          return { count: gone.length };
        },
      },
    };
  };
  const copied = <T extends object>(rows: readonly T[]): T[] => rows.map((row) => ({ ...row }));
  return {
    ...models(''),
    // OBJECTIVES-01c (2026-12-25): a list too — the tables' read hands its three reads so. They run here as they are asked, so '$transaction' is noted after them.
    $transaction: async (run: ((tx: unknown) => Promise<unknown>) | readonly Promise<unknown>[]): Promise<unknown> => {
      step('$transaction');
      const saved = { projects: copied(world.projects), objectives: copied(world.objectives), lines: copied(world.lines), tasks: copied(world.tasks), links: copied(world.links) };
      try {
        const answer = await (typeof run === 'function' ? run(models('tx.')) : Promise.all(run));
        world.calls.push('commit');
        return answer;
      } catch (error) {
        Object.assign(world, saved);
        world.calls.push('rollback');
        throw error;
      }
    },
  };
}

type Handler = (request: Request, context: { params: Promise<{ id: string; key: string }> }) => Promise<Answer>;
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
      case '@/lib/worklog/objectives': return levelRules;
      case '@/lib/worklog/objectivesWords': return levelWords;
      case '@/lib/worklog/lineTasks': return rules;
      case '@/lib/worklog/lineTasksWords': return words;
      default: throw new Error(`objectives01b: ${file} imports ${name} — not one of the twelve it is handed`);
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
/** A request neither handler may read: any look at it is thrown. */
const UNREAD = new Proxy({} as Request, { get: (_target, field) => { throw new Error(`objectives01b: the request's ${String(field)} is read`); } });
const METHODS = ['PUT', 'DELETE'] as const;
const ask = (world: World, method: (typeof METHODS)[number], id: string, key: string): Promise<Answer> => {
  world.calls = [];
  world.asked = [];
  world.audits = [];
  return quiet(() => routeOf(world, ROUTE)[method](UNREAD, { params: Promise.resolve({ id, key }) }));
};

const GATE = ['getVerifiedEmail', 'users.findFirst'];
const ACTOR = { user_id: CALLER.id, email: CALLER.email, type: 'human_user' };
const THEIR_WORDS = ['Their made-up vault', 'Their made-up objective', 'Their made-up line', 'THEIRS-01'];
/** Every name and every line a world holds: none may stand in an audit row or a fault. */
const NAMES = [ORRERY, FOUNDRY, PLANETS, BRASS, CHIME, ...PLANET_LINES, ...BRASS_LINES, ...CHIME_LINES, ...THEIR_WORDS];
const holdsNoName = (value: unknown): void => {
  const words = JSON.stringify(value, (_key, v: unknown) => (v instanceof Error ? { name: v.name, message: v.message } : v));
  for (const name of NAMES) assert.ok(!words.includes(name), `it holds no name and no line: "${name}" in ${words.slice(0, 300)}`);
};
/** Every query of the work log's tables names the caller: its where, or the row it writes. */
function scoped(world: World): void {
  const asked = world.asked.filter((a) => a.call !== 'users.findFirst');
  assert.ok(asked.length > 0, 'the stand-in was asked something');
  for (const a of asked) assert.equal((a.where ?? a.data)?.user_id, CALLER.id, `${a.call} names the caller — ${JSON.stringify(a)}`);
}

interface Seeded { readonly world: World; readonly planets: string; readonly chime: string; readonly brass: string; readonly p: string[]; readonly c: string[]; readonly b: string[]; readonly theirs: string }
/** The caller's two projects, three objectives and their lines, and five tasks logged; the other account's own of each — a task of the same key too. No task is on a line. */
function seeded(): Seeded {
  const world: World = { email: CALLER.email, users: [CALLER, OTHER], projects: [], objectives: [], lines: [], tasks: [], links: [], calls: [], asked: [], audits: [], fault: null, ids: 0, clock: 0 };
  const project = (user: string, name: string): string => { const row = { id: idOf(world), user_id: user, name }; world.projects.push(row); return row.id; };
  const objective = (user: string, project_id: string, name: string, status: string): string => { const now = tick(world); const row = { id: idOf(world), user_id: user, project_id, name, status, created_at: now, updated_at: now }; world.objectives.push(row); return row.id; };
  const lines = (user: string, objective_id: string, texts: readonly string[]): string[] => texts.map((text, i) => { const row = { id: idOf(world), user_id: user, objective_id, no: i + 1, text }; world.lines.push(row); return row.id; });
  const task = (user: string, key: string, status: string): void => { const now = tick(world); world.tasks.push({ user_id: user, key, title: `${key}: a made-up task`, status, first_at: now, last_at: now, updated_at: now }); };
  const orrery = project(CALLER.id, ORRERY);
  const foundry = project(CALLER.id, FOUNDRY);
  const vault = project(OTHER.id, 'Their made-up vault');
  const planets = objective(CALLER.id, orrery, PLANETS, 'open');
  const chime = objective(CALLER.id, foundry, CHIME, 'parked');
  const brass = objective(CALLER.id, orrery, BRASS, 'open');
  const their = objective(OTHER.id, vault, 'Their made-up objective', 'open');
  const p = lines(CALLER.id, planets, PLANET_LINES);
  const c = lines(CALLER.id, chime, CHIME_LINES);
  const b = lines(CALLER.id, brass, BRASS_LINES);
  const [theirs] = lines(OTHER.id, their, ['Their made-up line']);
  for (const user of [OTHER.id, CALLER.id]) task(user, 'GEAR-01', 'building');
  for (const [key, status] of [['GEAR-02', 'asked'], ['MOON-01', 'live'], ['#7', 'reported'], ['day-2026-11-03', 'asked']]) task(CALLER.id, key, status);
  task(OTHER.id, 'THEIRS-01', 'asked');
  return { world, planets, chime, brass, p, c, b, theirs };
}
const taskOf = (world: World, key: string, user = CALLER.id): StandInTask => world.tasks.find((t) => t.user_id === user && t.key === key)!;
const objectiveOf = (world: World, id: string): StandInObjective => world.objectives.find((o) => o.id === id)!;
/** Put on a line, the way the route does it — and it was. */
async function putOn(world: World, id: string, key: string): Promise<void> {
  const answer = await ask(world, 'PUT', id, key);
  assert.deepEqual([answer.status, answer.body], [201, { key, changed: true }]);
}

test('R1a THE GATE: each handler refuses a missing cookie 401 before any query, and an email of no user 404 with the one user lookup alone; then an id of no shape and a key of no shape, each its own 404 before anything is read; neither reads the request', async () => {
  for (const method of METHODS) {
    const { world, p } = seeded();
    const before = held(world);
    world.email = null;
    const out = await ask(world, method, p[0], 'GEAR-01');
    assert.deepEqual([out.status, out.body, world.calls], [401, { error: 'Unauthorized' }, ['getVerifiedEmail']], `${method}: no cookie`);
    world.email = 'nobody@made-up.example';
    const nobody = await ask(world, method, p[0], 'GEAR-01');
    assert.deepEqual([nobody.status, nobody.body, world.calls], [404, { error: 'User not found' }, GATE], `${method}: an email of no user`);
    assert.deepEqual(world.asked, [{ call: 'users.findFirst', where: { email: 'nobody@made-up.example' } }], 'found by equality on the address');
    world.email = CALLER.email;
    for (const id of ['', 'x', p[0].toUpperCase(), `${p[0]} `, p[0].slice(1), 'GEAR-01']) {
      const answer = await ask(world, method, id, 'GEAR-01');
      assert.deepEqual([answer.status, answer.body, world.calls], [404, { error: 'No such description in your list' }, GATE], `${method}: the id ${JSON.stringify(id)}`);
    }
    for (const key of ['', 'gear-01', 'GEAR', '#0', '#12345678', 'day-2026-1-1', ' GEAR-01', 'GEAR-01\n', '%237', p[0]]) {
      const answer = await ask(world, method, p[0], key);
      assert.deepEqual([answer.status, answer.body, world.calls], [404, { error: TASK_NOT_FOUND_WORDS }, GATE], `${method}: the key ${JSON.stringify(key)}`);
    }
    assert.deepEqual([held(world), world.audits], [before, []], `${method}: nothing kept`);
  }
});

// OBJECTIVES-01c (2026-12-25): re-pointed — the objective's own row is written before the task's row on the line (after it until then).
test('R1b PUT: ONE transaction, its statements in order, the task\'s own row FIRST and its updated_at alone; the objective\'s own row before the row on the line; that row written with the caller\'s id; ONE audit row after it, with the key and the two ids, no name and no line; 201', async () => {
  const { world, planets, p } = seeded();
  const [task, theirTask, objective] = [{ ...taskOf(world, 'GEAR-01') }, { ...taskOf(world, 'GEAR-01', OTHER.id) }, { ...objectiveOf(world, planets) }];
  const answer = await ask(world, 'PUT', p[1], 'GEAR-01');
  assert.deepEqual([answer.status, answer.body], [201, { key: 'GEAR-01', changed: true }]);
  assert.deepEqual(world.calls, [
    ...GATE, '$transaction', 'tx.work_log_tasks.updateMany', 'tx.work_log_descriptions.findFirst', 'tx.work_log_line_tasks.findMany', 'tx.work_log_descriptions.findFirst',
    'tx.work_log_objectives.updateMany', 'tx.work_log_line_tasks.create', 'commit', 'audit',
  ], 'the audit row after the transaction is kept');
  const now = world.asked[1].data?.updated_at as Date;
  assert.ok(now instanceof Date && now > task.updated_at);
  assert.deepEqual(world.asked.slice(1), [
    { call: 'tx.work_log_tasks.updateMany', where: { user_id: CALLER.id, key: 'GEAR-01' }, data: { updated_at: now } },
    { call: 'tx.work_log_descriptions.findFirst', where: { id: p[1], user_id: CALLER.id }, select: { id: true, objective_id: true } },
    { call: 'tx.work_log_line_tasks.findMany', where: { user_id: CALLER.id, task_key: 'GEAR-01' }, select: { description_id: true } },
    { call: 'tx.work_log_descriptions.findFirst', where: { user_id: CALLER.id, id: { in: [] }, objective_id: { not: planets } }, select: { objective_id: true } },
    { call: 'tx.work_log_objectives.updateMany', where: { id: planets, user_id: CALLER.id }, data: { updated_at: now } },
    { call: 'tx.work_log_line_tasks.create', data: { user_id: CALLER.id, description_id: p[1], task_key: 'GEAR-01' }, select: { id: true } },
  ], 'each statement as it is asked');
  scoped(world);
  // What is kept: the row; the task's updated_at and nothing else of it; the objective's. The other account's task of the same key is as it was.
  assert.deepEqual(world.links.map(({ user_id, description_id, task_key }) => ({ user_id, description_id, task_key })), [{ user_id: CALLER.id, description_id: p[1], task_key: 'GEAR-01' }]);
  assert.deepEqual([taskOf(world, 'GEAR-01'), taskOf(world, 'GEAR-01', OTHER.id)], [{ ...task, updated_at: now }, theirTask]);
  assert.deepEqual(objectiveOf(world, planets), { ...objective, updated_at: now });
  assert.deepEqual(world.audits, [{
    actor: ACTOR,
    action: { type: 'system_other', description: 'Put GEAR-01 on a description' },
    target: { table: 'work_log_line_tasks', id: world.links[0].id },
    payload: { after: { description: p[1], objective: planets, task: 'GEAR-01' } },
  }]);
  holdsNoName(world.audits);

  // A second line of the same objective, a second task on a line, and a '#N' and a 'day-…' key: put.
  await putOn(world, p[2], 'GEAR-01');
  assert.deepEqual(world.asked[4].where, { user_id: CALLER.id, id: { in: [p[1]] }, objective_id: { not: planets } }, 'the lines it is on, asked for one of another objective');
  for (const key of ['MOON-01', '#7', 'day-2026-11-03']) {
    await putOn(world, p[1], key);
    assert.equal((world.audits[0].action as Row).description, `Put ${key} on a description`);
  }
  assert.deepEqual(world.links.map((l) => [p.indexOf(l.description_id), l.task_key]), [[1, 'GEAR-01'], [2, 'GEAR-01'], [1, 'MOON-01'], [1, '#7'], [1, 'day-2026-11-03']]);
});

test('R1c PUT, WHEN NOTHING CHANGES: the task already on this line answers 200 { changed: false }; a key that is no task of the caller\'s, a line of another account and one that never was each answer 404; nothing is kept — the task\'s updated_at as it was — and no audit row is written', async () => {
  const { world, p, theirs } = seeded();
  await putOn(world, p[0], 'GEAR-01');
  const before = held(world);
  const again = await ask(world, 'PUT', p[0], 'GEAR-01');
  assert.deepEqual([again.status, again.body], [200, { key: 'GEAR-01', changed: false }]);
  assert.deepEqual(world.calls, [...GATE, '$transaction', 'tx.work_log_tasks.updateMany', 'tx.work_log_descriptions.findFirst', 'tx.work_log_line_tasks.findMany', 'rollback'], 'it stops there');
  assert.deepEqual([held(world), world.audits], [before, []], 'thrown out of the transaction: the task\'s updated_at is as it was');
  scoped(world);

  // No task of the caller's: never logged, or another account's — the first write meets no row, and nothing more is written.
  for (const key of ['GEAR-99', 'THEIRS-01', '#8']) {
    const answer = await ask(world, 'PUT', p[0], key);
    assert.deepEqual([answer.status, answer.body, world.calls], [404, { error: 'No such task in your log' }, [...GATE, '$transaction', 'tx.work_log_tasks.updateMany', 'rollback']], key);
    assert.deepEqual([held(world), world.audits], [before, []], key);
  }
  // Another account's line, and one that never was: the same answer, the task's first write rolled back.
  for (const id of [theirs, NO_SUCH_ID]) {
    const answer = await ask(world, 'PUT', id, 'GEAR-02');
    assert.deepEqual([answer.status, answer.body, world.calls], [404, { error: 'No such description in your list' }, [...GATE, '$transaction', 'tx.work_log_tasks.updateMany', 'tx.work_log_descriptions.findFirst', 'rollback']]);
    assert.deepEqual([held(world), world.audits], [before, []], 'nothing kept, not the task\'s updated_at either');
    scoped(world);
  }
});

test('R1d ONE OBJECTIVE: a task on a line of one objective is refused a line of another, 409, in words that name the project and the objective it is on, and nothing is kept; taken off there, it is put here; an objective or a project the caller does not hold is a fault, never guessed at', async () => {
  const { world, planets, chime, p, c, b } = seeded();
  await putOn(world, p[0], 'GEAR-01');
  await putOn(world, p[3], 'GEAR-01');
  const before = held(world);
  for (const id of [c[1], b[0]]) {
    const answer = await ask(world, 'PUT', id, 'GEAR-01');
    assert.deepEqual([answer.status, answer.body], [409, { error: `GEAR-01 is on ${ORRERY} › ${PLANETS} — take it off there first` }], 'another project\'s objective, or another objective of the same project');
    assert.deepEqual(world.calls, [
      ...GATE, '$transaction', 'tx.work_log_tasks.updateMany', 'tx.work_log_descriptions.findFirst', 'tx.work_log_line_tasks.findMany', 'tx.work_log_descriptions.findFirst',
      'tx.work_log_objectives.findFirst', 'tx.work_log_projects.findFirst', 'rollback',
    ]);
    assert.deepEqual(world.asked.slice(5).map(({ call, where, select }) => ({ call, where, select })), [
      { call: 'tx.work_log_objectives.findFirst', where: { id: planets, user_id: CALLER.id }, select: { name: true, project_id: true } },
      { call: 'tx.work_log_projects.findFirst', where: { id: world.projects[0].id, user_id: CALLER.id }, select: { name: true } },
    ], 'each name by its own query, naming the caller');
    scoped(world);
    assert.deepEqual([held(world), world.audits], [before, []], 'nothing kept, no audit row');
  }
  // Off one of its two lines it is still that objective's; off both, it goes on the other's.
  assert.equal((await ask(world, 'DELETE', p[0], 'GEAR-01')).status, 200);
  assert.equal((await ask(world, 'PUT', c[1], 'GEAR-01')).status, 409);
  assert.equal((await ask(world, 'DELETE', p[3], 'GEAR-01')).status, 200);
  await putOn(world, c[1], 'GEAR-01');
  assert.deepEqual((world.audits[0].payload as Row).after, { description: c[1], objective: chime, task: 'GEAR-01' });
  // The objective it is on, or its project, is not among the caller's: a fault, and nothing kept.
  for (const lose of [(w: World) => { objectiveOf(w, chime).user_id = OTHER.id; }, (w: World) => { w.projects[1].user_id = OTHER.id; }]) {
    const broken = seeded();
    await putOn(broken.world, broken.c[0], 'GEAR-01');
    lose(broken.world);
    const kept = held(broken.world);
    const fault = await ask(broken.world, 'PUT', broken.p[0], 'GEAR-01');
    assert.deepEqual([fault.status, fault.body], [500, { error: 'Failed to put the task on the line', label: 'Work log line task PUT' }]);
    assert.deepEqual([held(broken.world), broken.world.audits], [kept, []]);
    holdsNoName(fault);
  }
});

// OBJECTIVES-01c (2026-12-25): re-pointed — the objective's own row is written before the row goes (after it until then).
test('R1e DELETE: the row gone, the task and the line standing; its statements in order; ONE audit row with what it held; not on the line — 200 { changed: false }, nothing kept; the two 404s as PUT\'s', async () => {
  const { world, planets, p, theirs } = seeded();
  await putOn(world, p[0], 'GEAR-01');
  await putOn(world, p[1], 'GEAR-01');
  await putOn(world, p[0], '#7');
  const [row, task, objective, lines, tasks] = [world.links[0], { ...taskOf(world, 'GEAR-01') }, { ...objectiveOf(world, planets) }, JSON.stringify(world.lines), world.tasks.length];
  const answer = await ask(world, 'DELETE', p[0], 'GEAR-01');
  assert.deepEqual([answer.status, answer.body], [200, { key: 'GEAR-01', changed: true }]);
  assert.deepEqual(world.calls, [
    ...GATE, '$transaction', 'tx.work_log_tasks.updateMany', 'tx.work_log_descriptions.findFirst', 'tx.work_log_line_tasks.findFirst', 'tx.work_log_objectives.updateMany', 'tx.work_log_line_tasks.deleteMany', 'commit', 'audit',
  ], 'the audit row after the transaction is kept');
  const now = world.asked[1].data?.updated_at as Date;
  assert.deepEqual(world.asked.slice(1), [
    { call: 'tx.work_log_tasks.updateMany', where: { user_id: CALLER.id, key: 'GEAR-01' }, data: { updated_at: now } },
    { call: 'tx.work_log_descriptions.findFirst', where: { id: p[0], user_id: CALLER.id }, select: { id: true, objective_id: true } },
    { call: 'tx.work_log_line_tasks.findFirst', where: { user_id: CALLER.id, description_id: p[0], task_key: 'GEAR-01' }, select: { id: true } },
    { call: 'tx.work_log_objectives.updateMany', where: { id: planets, user_id: CALLER.id }, data: { updated_at: now } },
    { call: 'tx.work_log_line_tasks.deleteMany', where: { id: row.id, user_id: CALLER.id } },
  ], 'each statement as it is asked');
  scoped(world);
  assert.deepEqual(world.links.map((l) => [p.indexOf(l.description_id), l.task_key]), [[1, 'GEAR-01'], [0, '#7']], 'that row alone is gone');
  assert.deepEqual([taskOf(world, 'GEAR-01'), objectiveOf(world, planets), JSON.stringify(world.lines), world.tasks.length], [{ ...task, updated_at: now }, { ...objective, updated_at: now }, lines, tasks], 'the task and the line stand');
  assert.deepEqual(world.audits, [{
    actor: ACTOR,
    action: { type: 'system_other', description: 'Took GEAR-01 off a description' },
    target: { table: 'work_log_line_tasks', id: row.id },
    payload: { before: { description: p[0], objective: planets, task: 'GEAR-01' } },
  }]);
  holdsNoName(world.audits);

  const before = held(world);
  const TO_THE_LINE = [...GATE, '$transaction', 'tx.work_log_tasks.updateMany', 'tx.work_log_descriptions.findFirst'];
  for (const [id, key, status, body, calls] of [
    [p[0], 'GEAR-01', 200, { key: 'GEAR-01', changed: false }, [...TO_THE_LINE, 'tx.work_log_line_tasks.findFirst']],
    [p[2], '#7', 200, { key: '#7', changed: false }, [...TO_THE_LINE, 'tx.work_log_line_tasks.findFirst']],
    [p[0], 'GEAR-99', 404, { error: 'No such task in your log' }, TO_THE_LINE.slice(0, -1)],
    [p[0], 'THEIRS-01', 404, { error: 'No such task in your log' }, TO_THE_LINE.slice(0, -1)],
    [theirs, 'GEAR-01', 404, { error: 'No such description in your list' }, TO_THE_LINE],
    [NO_SUCH_ID, 'GEAR-01', 404, { error: 'No such description in your list' }, TO_THE_LINE],
  ] as [string, string, number, Row, string[]][]) {
    const none = await ask(world, 'DELETE', id, key);
    assert.deepEqual([none.status, none.body, world.calls], [status, body, [...calls, 'rollback']], key);
    assert.deepEqual([held(world), world.audits], [before, []], `${key}: nothing kept — the task's updated_at as it was — and no audit row`);
    scoped(world);
  }
});

// OBJECTIVES-01c (2026-12-25): re-pointed — the made-up fault carries P2002 (P2003 until then): at the insert a P2003 is a line that went, the line's 404 now (objectives01c.test.ts).
test('R1f A FAULT: at any statement of either transaction everything is rolled back, no audit row is written, and the answer is the house\'s fault line — told by its name and its code alone, nothing of a name or a line logged', async () => {
  const put = seeded();
  await putOn(put.world, put.p[0], 'GEAR-01');
  await ask(put.world, 'PUT', put.p[1], 'GEAR-01');
  const inPut = put.world.calls.filter((call) => call.startsWith('tx.'));
  await ask(put.world, 'DELETE', put.p[1], 'GEAR-01');
  const inDelete = put.world.calls.filter((call) => call.startsWith('tx.'));
  assert.deepEqual([inPut.length, inDelete.length], [6, 5]);
  for (const [method, calls, line, error, label] of [
    ['PUT', inPut, put.p[2], 'Failed to put the task on the line', 'Work log line task PUT'],
    ['DELETE', inDelete, put.p[0], 'Failed to take the task off the line', 'Work log line task DELETE'],
  ] as const) {
    for (const [i, call] of calls.entries()) {
      const before = held(put.world);
      const carrying = refusal('P2002', 'made_up_constraint', { text: PLANET_LINES[2], name: ORRERY });
      put.world.fault = { call, nth: calls.slice(0, i + 1).filter((c) => c === call).length, error: carrying };
      const answer = await ask(put.world, method, line, 'GEAR-01');
      assert.deepEqual([answer.status, answer.body, put.world.fault, put.world.calls.at(-1)], [500, { error, label }, null, 'rollback'], `${method}, a fault at ${call}`);
      assert.deepEqual([held(put.world), put.world.audits], [before, []], `${method}, a fault at ${call}: rolled back whole, no audit row`);
      const thrown = answer.thrown as Error & { code?: string };
      assert.deepEqual([thrown.name, thrown.code], ['WorkLogFault', 'P2002'], 'by its name and its code');
      holdsNoName(answer);
    }
  }
});

test('R1g THE FILE: PUT and DELETE, each opening with the gate, the house\'s way; every prisma call names the caller; no fetch, no paid call, nothing logged; every fault through faultOf; each audit row after its transaction; every answer but a change thrown out of it', () => {
  const route = code(ROUTE);
  assert.deepEqual([...route.matchAll(/^export (?:async function|const) (\w+)/gm)].map((m) => m[1]), [...METHODS]);
  const handlers = route.split(/^export async function /m).slice(1);
  for (const [i, handler] of handlers.entries()) {
    const method = METHODS[i];
    assert.ok(handler.startsWith(`${method}(_request: Request, { params }: { params: Promise<{ id: string; key: string }> }) {\n  try {\n${[
      '    const userEmail = await getVerifiedEmail();',
      "    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
      '    const user = await prisma.users.findFirst({ where: { email: userEmail } });',
      "    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });",
      '',
      '    const { id, key } = await params;',
      '    if (!isId(id)) return NextResponse.json({ error: LINE_NOT_FOUND_WORDS }, { status: 404 });',
      '    if (!ANY_KEY_SHAPE.test(key)) return NextResponse.json({ error: TASK_NOT_FOUND_WORDS }, { status: 404 });',
    ].join('\n')}\n`), `${method} opens with the gate, then the two params`);
    assert.equal(count(handler, '_request'), 1, `${method} reads nothing of the request`);
    assert.match(handler, new RegExp(`\\} catch \\(error\\) \\{\\s*if \\(error instanceof NothingKept\\) return NextResponse\\.json\\(error\\.answer, \\{ status: error\\.status \\}\\);\\s*return failClosedResponse\\('Work log line task ${method}', '[^']+', faultOf\\(error\\)\\);\\s*\\}\\s*\\}\\s*$`), `${method}: what is thrown out is answered outside, and a fault is faultOf's`);
    assert.deepEqual([count(handler, 'prisma.$transaction('), count(handler, 'await writeAuditLog(')], [1, 1]);
    assert.ok(handler.indexOf('await writeAuditLog(') > handler.lastIndexOf('tx.') && handler.indexOf('await writeAuditLog(') > handler.lastIndexOf('prisma.'), `${method}: the audit row after its transaction`);
    // Inside the transaction nothing but the change is returned; everything else is thrown.
    const inside = handler.slice(handler.indexOf('prisma.$transaction('), handler.indexOf('await writeAuditLog('));
    assert.deepEqual([...inside.matchAll(/\breturn\b[^;]*;/g)].map((m) => m[0]), ['return { row: row.id, objective: line.objective_id };'], `${method}: the change alone is returned`);
  }
  const calls = route.match(/(?:prisma|tx)\.work_log_\w+\.\w+\(\{(?:.|\n)*?\}\)/g) ?? [];
  assert.equal(calls.length, 13);
  for (const call of calls) assert.match(call, /user_id: user\.id/, `${call.slice(0, 60)} names the caller`);
  assert.equal(count(route, 'prisma.'), 4, 'the user lookup and the transaction, twice');
  assert.doesNotMatch(route, /console\.|fetch\(|process\.env|rateLimit|\.delete\(|\.update\(|\.upsert\(|\$queryRaw|\$executeRaw|mode: '/);
  assert.deepEqual([...route.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]), [
    'next/server', '@prisma/client', // OBJECTIVES-01c (2026-12-25): the insert's P2003 is read by its class and its code
    '@/lib/prisma', '@/lib/cookie-auth', '@/lib/audit/writeAuditLog', '@/lib/http/failClosedResponse', '@/lib/worklog/worklog', '@/lib/worklog/worklogWords', '@/lib/worklog/objectives', '@/lib/worklog/lineTasksWords',
  ]);
  // The folder beside [key] shadows no task's address.
  assert.ok(!worklogRules.ANY_KEY_SHAPE.test('descriptions'), 'descriptions is no task\'s key');
  // The rules are pure, and reach the three levels' and the work log's own rules alone.
  assert.deepEqual([...code(RULES).matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]), ['./objectives', './worklog', './worklogWords']);
  assert.match(code(RULES), /^import type \{ WorkStatus \} from '\.\/worklogWords';$/m);
  assert.doesNotMatch(code(RULES), /console\.|Date\.now|new Date\(|prisma|fetch\(/);
});

// ─── R2 THE READ ────────────────────────────────────────────────────────────

const READS = ['work_log_line_tasks.findMany', 'work_log_tasks.findMany', 'work_log_projects.findMany'];
const readLevels = (world: World): Promise<Answer> => {
  world.calls = [];
  world.asked = [];
  world.audits = [];
  return quiet(() => routeOf(world, READ_ROUTE).GET(UNREAD, { params: Promise.resolve({ id: '', key: '' }) }));
};

// OBJECTIVES-01c (2026-12-25): re-pointed — the three reads are one transaction, and the header's reason is its snapshot: a line can be deleted now (its order was the reason until then).
test('R2 THE READ: three reads in their order — the rows of tasks on lines, the log\'s tasks, then the tree, still ONE query — each naming the caller; another account\'s task, row and line in no part of the answer; the answer is tasksOnLinesOf of what was read; an account with nothing; a fault, and a row that breaks a rule, the house\'s line', async () => {
  const { world, planets, chime, p, c, theirs } = seeded();
  for (const [id, key] of [[p[0], 'MOON-01'], [p[1], 'GEAR-01'], [p[1], '#7'], [c[0], 'GEAR-02'], [p[2], 'GEAR-01']] as const) await putOn(world, id, key);
  // The other account's own: its task on its line.
  world.links.push({ id: idOf(world), user_id: OTHER.id, description_id: theirs, task_key: 'THEIRS-01', created_at: tick(world) }, { id: idOf(world), user_id: OTHER.id, description_id: theirs, task_key: 'GEAR-01', created_at: tick(world) });
  // Two tasks changed at one instant: read by key.
  taskOf(world, 'GEAR-02').last_at = taskOf(world, '#7').last_at;
  const before = held(world);
  const answer = await readLevels(world);
  assert.equal(answer.status, 200);
  assert.deepEqual(world.calls, [...GATE, ...READS, '$transaction', 'commit'], 'three reads, in this order, the tree one query; one transaction');
  assert.deepEqual(world.asked.slice(1), [
    { call: READS[0], where: { user_id: CALLER.id }, select: { description_id: true, task_key: true } },
    { call: READS[1], where: { user_id: CALLER.id }, orderBy: [{ last_at: 'desc' }, { key: 'asc' }], select: { key: true, title: true, status: true, last_at: true } },
    { call: READS[2], where: { user_id: CALLER.id }, select: { id: true, name: true, objectives: { where: { user_id: CALLER.id }, select: { id: true, name: true, status: true, created_at: true, updated_at: true, descriptions: { where: { user_id: CALLER.id }, select: { id: true, no: true, text: true } } } } } },
  ], 'each names the caller, the tree\'s nested levels too');
  const body = answer.body as unknown as LinesAnswer;
  for (const word of THEIR_WORDS) assert.ok(!JSON.stringify(body).includes(word), `another account's ${word} is in no part of the answer`);
  assert.deepEqual(body.tasks.map((t) => t.key), ['day-2026-11-03', '#7', 'GEAR-02', 'MOON-01', 'GEAR-01'], 'the last change first, a tie by key');
  assert.deepEqual(new Map(body.descriptions.filter((d) => d.tasks.length > 0).map((d) => [`${d.objective} ${d.no}`, [d.tasks, d.done]])), new Map([
    [`${CHIME} 1`, [[on('GEAR-02', 'asked')], false]],
    [`${PLANETS} 1`, [[on('MOON-01', 'live')], true]], [`${PLANETS} 2`, [[on('#7', 'reported'), on('GEAR-01', 'building')], false]], [`${PLANETS} 3`, [[on('GEAR-01', 'building')], false]],
  ]), 'each task on its own line');
  assert.deepEqual(new Map(body.objectives.map((o) => [o.name, [o.done, o.descriptions, o.finished]])), new Map([[PLANETS, [1, 4, false]], [CHIME, [0, 2, false]], [BRASS, [0, 2, false]]]));
  // Equal to the rules over what was read — the caller's own rows alone.
  const own = <T extends { user_id: string }>(rows: readonly T[]): T[] => rows.filter((row) => row.user_id === CALLER.id);
  const tree = own(world.projects).map((project) => ({ ...project, objectives: own(world.objectives).filter((o) => o.project_id === project.id).map((o) => ({ ...o, descriptions: own(world.lines).filter((l) => l.objective_id === o.id) })) }));
  const log = own(world.tasks).sort((a, b) => b.last_at.getTime() - a.last_at.getTime() || (a.key < b.key ? -1 : 1));
  assert.deepEqual(body, tasksOnLinesOf(objectivesAnswerOf(tree), own(world.links), log));
  assert.deepEqual([held(world), world.audits], [before, []], 'a read writes nothing');

  // An account with nothing.
  const empty = seeded().world;
  Object.assign(empty, { projects: [], objectives: [], lines: [], tasks: [], links: [] });
  const none = await readLevels(empty);
  assert.deepEqual([none.status, none.body], [200, { projects: [], objectives: [], descriptions: [], tasks: [] }]);
  // A fault at each read.
  for (const call of READS) {
    const broken = seeded().world;
    broken.fault = { call, nth: 1, error: new Error(`made-up fault carrying ${PLANET_LINES[0]}`) };
    const fault = await readLevels(broken);
    assert.deepEqual([fault.status, fault.body], [500, { error: 'Failed to read the objectives', label: 'Work log objectives GET' }], call);
    holdsNoName(fault);
  }
  // A row the one writer never makes — one task on the lines of two objectives — is thrown, never drawn.
  world.links.push({ id: idOf(world), user_id: CALLER.id, description_id: c[1], task_key: 'GEAR-01', created_at: tick(world) });
  assert.notEqual(planets, chime);
  const thrown = await readLevels(world);
  assert.deepEqual([thrown.status, thrown.body, (thrown.thrown as Error).name], [500, { error: 'Failed to read the objectives', label: 'Work log objectives GET' }, 'WorkLogFault']);
  // The header says the reads' order, and why a row read finds its line and its task.
  assert.ok(said(READ_ROUTE).includes('Three reads, each the caller\'s own, in this order: the rows of tasks on lines; the log\'s tasks; then the tree'));
  assert.ok(said(READ_ROUTE).includes('the three are ONE transaction over ONE snapshot (RepeatableRead)'));
  assert.ok(said(READ_ROUTE).includes('whatever goes or comes meanwhile, a row is read with its line and its task, or not at all'));
});

// ─── T1 THE TABLES, RENDERED ────────────────────────────────────────────────

const ANSWER: LinesAnswer = tasksOnLinesOf(LEVELS, LINKS, LOG);
const never = (): void => { throw new Error('objectives01b: a rendered view calls nothing'); };
const viewProps = (over: Partial<ObjectivesViewProps> = {}): ObjectivesViewProps => ({
  read: { kind: 'read', answer: ANSWER }, zone: 'UTC',
  filters: NO_OBJECTIVES_FILTERS, onFilters: never, sort: null, onSort: never, openFilter: null, onOpenFilter: never,
  adding: null, onToggleProject: never, onToggleObjective: never, projectBlank: EMPTY_PROJECT_BLANK, onProjectBlank: never, objectiveBlank: EMPTY_OBJECTIVE_BLANK, onObjectiveBlank: never,
  onToggleNames: never, names: { held: NOTHING_HELD, onPick: never, onType: never, onSave: never, onAsk: never, onKeep: never, onYes: never, onClose: never }, // OBJECTIVES-01c (2026-12-25): the view gained two props — the names' chip and its panel, closed
  blankRefused: null, blankSaving: false, onSaveProject: never, onSaveObjective: never, onCancelBlank: never,
  picks: new Map(), rowRefused: new Map(), onPickStatus: never,
  lineFilters: NO_DESCRIPTIONS_FILTERS, onLineFilters: never, lineSort: null, onLineSort: never, lineOpenFilter: null, onLineOpenFilter: never,
  addingLines: false, onToggleLines: never, lineBlank: EMPTY_DESCRIPTION_BLANK, onLineBlank: never, lineRefused: null, lineSaving: false, onSaveLines: never, onCancelLines: never,
  openLine: null, onOpenLine: never, onCloseLine: never, taskPicked: '', onTaskPicked: never, taskSaving: false, taskRefused: null, onPutTask: never, onTakeOffTask: never,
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
const optionsOf = (html: string): string[] => [...html.matchAll(/<option([^>]*)>([^<]*)<\/option>/g)].map((m) => `${/ disabled=""/.test(m[1]) ? '(shut) ' : ''}${/ selected=""/.test(m[1]) ? '(picked) ' : ''}${text(m[2])}`);
/** The cells of one row, each by its column: its opening tag and its markup. */
function cellsOf(html: string, name: 'objectives' | 'descriptions', id: string): Record<string, { tag: string; inner: string }> {
  const from = html.indexOf(` data-${name}-row="${id}"`);
  assert.ok(from >= 0, `the row ${id} is drawn`);
  const row = html.slice(from, html.indexOf('</tr>', from));
  return Object.fromEntries([...row.matchAll(new RegExp(`(<td[^>]* data-${name}-cell="(\\w+)"[^>]*>)((?:.|\\n)*?)</td>`, 'g'))].map((m) => [m[2], { tag: m[1], inner: m[3] }]));
}

test('T1a THE HEADS AND THE COLUMNS: the seven and the six, each sorting and filtering; Descriptions sorts by how many are done; Where I Left Off is a text column, a blank one last and nothing in the CSV; Status sorts Open, Parked, Done and filters by those words; a line\'s Task and Status are value columns, no task last and nothing in the CSV', () => {
  const full = draw();
  const heads = [['start', 'Start Date'], ['end', 'End Date'], ['project', 'Project'], ['objective', 'Objective'], ['descriptions', 'Descriptions'], ['leftOff', 'Where I Left Off'], ['status', 'Status']];
  const lineHeads = [['project', 'Project'], ['objective', 'Objective'], ['no', 'No.'], ['description', 'Description'], ['task', 'Task'], ['status', 'Status']];
  assert.deepEqual([...full.matchAll(/ data-objectives-sort="(\w+)"[^>]*>([^<]*)</g)].map((m) => [m[1], m[2]]), heads);
  assert.deepEqual([...full.matchAll(/ data-descriptions-sort="(\w+)"[^>]*>([^<]*)</g)].map((m) => [m[1], m[2]]), lineHeads);
  assert.deepEqual([...full.matchAll(/ data-objectives-filter="(\w+)"/g)].map((m) => m[1]), heads.map(([key]) => key), 'every column filters');
  assert.deepEqual([...full.matchAll(/ data-descriptions-filter="(\w+)"/g)].map((m) => m[1]), lineHeads.map(([key]) => key), 'every column filters');
  assert.deepEqual([OBJECTIVES_TABLE_COLUMNS.find((c) => c.key === 'leftOff')?.kind, ...['task', 'status'].map((key) => DESCRIPTIONS_TABLE_COLUMNS.find((c) => c.key === key)?.kind)], ['text', 'value', 'value']);

  // OBJECTIVES — the three, and one more with no line at all: where it was left off is the blank dash.
  const bare = { ...ANSWER.objectives[2], id: idFor('b9'), name: 'Hold no made-up line', status: 'open' as const, descriptions: 0, leftOff: NOTHING };
  const rows = objectiveLinesOf([...ANSWER.objectives, bare], 'UTC');
  const names = (sorted: typeof rows): string[] => sorted.map((l) => l.row.name);
  const by = (column: 'descriptions' | 'leftOff' | 'status', direction: 'asc' | 'desc'): string[] => names(sortRows(rows, { column, direction }, OBJECTIVES_TABLE_COLUMNS));
  assert.deepEqual([by('descriptions', 'asc'), by('descriptions', 'desc')], [[BRASS, bare.name, PLANETS, CHIME], [CHIME, PLANETS, BRASS, bare.name]], 'by how many are done');
  assert.deepEqual([by('status', 'asc'), by('status', 'desc')], [[PLANETS, bare.name, BRASS, CHIME], [CHIME, BRASS, PLANETS, bare.name]], 'Open, Parked, Done');
  assert.deepEqual([by('leftOff', 'asc').at(-1), by('leftOff', 'desc').at(-1)], [bare.name, bare.name], 'a blank one is last either way');
  const kept = (column: string, filter: Parameters<typeof withFilter>[2]): string[] => names(filterRows(rows, withFilter(NO_OBJECTIVES_FILTERS, column, filter), OBJECTIVES_TABLE_COLUMNS));
  assert.deepEqual([kept('leftOff', { contains: 'moon-9' }), kept('leftOff', { contains: 'lines with no TASK' }), kept('leftOff', { contains: BLANK })], [[PLANETS], [PLANETS, BRASS], []], 'its words are searched; a blank one holds none');
  assert.deepEqual(columnValuesOf(rows, OBJECTIVES_TABLE_COLUMNS.find((c) => c.key === 'status')!), [{ key: 'Open', count: 2 }, { key: 'Parked', count: 1 }, { key: 'Done', count: 1 }]);
  assert.deepEqual(kept('status', { dropped: ['Open', 'Parked'] }), [CHIME], 'filtered by the word Done');
  assert.equal(tableCsv(OBJECTIVES_TABLE_COLUMNS, rows), [
    'Start Date,End Date,Project,Objective,Descriptions,Where I Left Off,Status',
    `2026-11-01,2026-11-05,${ORRERY},${PLANETS},1 of 4 done,"2026-11-05: GEAR-02 Building. In flight: #7 Reported. Not started: MOON-9, MOON-10. Closed: CRANK-01. Lines with no task: 4.",Open`,
    `2026-11-01,2026-11-03,${FOUNDRY},${CHIME},2 of 2 done,2026-11-03: CHIME-02 Live.,Done`,
    `2026-11-01,2026-11-02,${ORRERY},${BRASS},0 of 2 done,"Lines with no task: 1, 2.",Parked`,
    `2026-11-01,2026-11-02,${ORRERY},${bare.name},0 of 0 done,,Open`,
    '',
  ].join('\r\n'), 'the CSV writes the same words, and nothing for a blank');

  // DESCRIPTIONS.
  const numbered = (sorted: readonly LineRow[]): string[] => sorted.map((d) => `${d.objective} ${d.no}`);
  const blanks = [`${PLANETS} 4`, `${BRASS} 1`, `${BRASS} 2`];
  for (const column of ['task', 'status'] as const) {
    for (const direction of ['asc', 'desc'] as const) assert.deepEqual(numbered(sortRows(ANSWER.descriptions, { column, direction }, DESCRIPTIONS_TABLE_COLUMNS)).slice(-3), blanks, `${column} ${direction}: no task is last`);
  }
  assert.deepEqual(numbered(sortRows(ANSWER.descriptions, { column: 'task', direction: 'asc' }, DESCRIPTIONS_TABLE_COLUMNS)).slice(0, 5), [`${PLANETS} 3`, `${CHIME} 1`, `${CHIME} 2`, `${PLANETS} 1`, `${PLANETS} 2`], 'by the keys');
  assert.deepEqual(numbered(filterRows(ANSWER.descriptions, withFilter(NO_DESCRIPTIONS_FILTERS, 'status', { dropped: [BLANK, 'Live'] }), DESCRIPTIONS_TABLE_COLUMNS)), [`${PLANETS} 2`, `${PLANETS} 3`, `${CHIME} 1`]);
  assert.deepEqual(columnValuesOf(ANSWER.descriptions, DESCRIPTIONS_TABLE_COLUMNS.find((c) => c.key === 'task')!).at(-1), { key: BLANK, count: 3 }, 'listed last, as the blank');
  assert.deepEqual(tableCsv(DESCRIPTIONS_TABLE_COLUMNS, ANSWER.descriptions.slice(1, 5)).split('\r\n'), [
    'Project,Objective,No.,Description,Task,Status',
    `${ORRERY},${PLANETS},2,${PLANET_LINES[1]},GEAR-01 · GEAR-02,Live · Building`,
    `${ORRERY},${PLANETS},3,${PLANET_LINES[2]},#7 · CRANK-01 · MOON-9 · MOON-10,Reported · Closed · Asked · Asked`,
    `${ORRERY},${PLANETS},4,${PLANET_LINES[3]},,`,
    `${FOUNDRY},${CHIME},1,${CHIME_LINES[0]},CHIME-01 · CHIME-02,Merged · Live`,
    '',
  ]);
});

test('T1b THE ROWS: how many lines are done; where it was left off, in the viewer\'s zone, in a span that wraps, faint when blank; the status pick, and for a finished objective the word Done and no select; a line\'s Task and Status with none, one and two tasks; a done line\'s mark; the blank rows\' dash under the new heads', () => {
  const full = draw();
  const [planets, chime, brass] = [O_PLANETS, O_CHIME, O_BRASS].map((id) => cellsOf(full, 'objectives', id));
  assert.deepEqual([planets, chime, brass].map((cells) => Object.keys(cells)), Array(3).fill(['start', 'end', 'project', 'objective', 'descriptions', 'leftOff', 'status']));
  assert.deepEqual([planets, chime, brass].map((cells) => text(cells.descriptions.inner)), ['1 of 4 done', '2 of 2 done', '0 of 2 done']);
  const LEFT = '2026-11-05: GEAR-02 Building. In flight: #7 Reported. Not started: MOON-9, MOON-10. Closed: CRANK-01. Lines with no task: 4.';
  assert.deepEqual([planets, chime, brass].map((cells) => text(cells.leftOff.inner)), [LEFT, '2026-11-03: CHIME-02 Live.', 'Lines with no task: 1, 2.']);
  // The words in a span of their own that wraps, its class typed whole.
  assert.equal(planets.leftOff.inner, `<span class="block whitespace-normal break-words min-w-[18rem] max-w-[32rem]" data-objectives-left-off="true">${LEFT}</span>`);
  assert.ok(!planets.leftOff.tag.includes('text-text-faint'));
  // The day is the viewer's own.
  assert.deepEqual([EAST, WEST].map((zone) => text(cellsOf(draw({ zone }), 'objectives', O_PLANETS).leftOff.inner).slice(0, 10)), ['2026-11-05', '2026-11-04']);
  // An objective with no line: the blank dash, faint.
  const bare = { ...ANSWER.objectives[2], id: idFor('b9'), descriptions: 0, leftOff: NOTHING };
  const blank = cellsOf(draw({ read: { kind: 'read', answer: { ...ANSWER, objectives: [bare] } } }), 'objectives', bare.id).leftOff;
  assert.equal(text(blank.inner), BLANK);
  assert.match(blank.tag, / class="[^"]*\btext-text-faint\b[^"]*"/);

  // STATUS: the pick, as it was; for a finished objective the word Done, whatever was picked, and no select.
  assert.deepEqual([planets, brass].map((cells) => optionsOf(cells.status.inner)), [['(picked) Open', 'Parked'], ['Open', '(picked) Parked']]);
  assert.ok(has(planets.status.inner, 'data-objectives-status-pick') && !has(planets.status.inner, 'data-objectives-done'));
  assert.equal(chime.status.inner, '<span data-objectives-done="true">Done</span>');
  assert.equal(count(full, 'data-objectives-status-pick'), 2, 'a finished objective has no select');
  const refusedFinished = cellsOf(draw({ rowRefused: new Map([[O_CHIME, { field: 'status', words: 'made-up refusal' }], [O_BRASS, { field: 'status', words: 'made-up refusal' }]]) }), 'objectives', O_BRASS);
  assert.ok(refusedFinished.status.inner.includes('made-up refusal'), 'the pick\'s refusal is said under it as before');

  // A LINE'S TASK AND STATUS: one task, two, four, none — in the keys' order.
  assert.deepEqual([G1, G2, G3, G4, C1, C2, B1, B2].map((id) => { const { task, status } = cellsOf(full, 'descriptions', id); return [task.inner, status.inner]; }), [
    ['GEAR-01', 'Live'], ['GEAR-01 · GEAR-02', 'Live · Building'], ['#7 · CRANK-01 · MOON-9 · MOON-10', 'Reported · Closed · Asked · Asked'], [BLANK, BLANK],
    ['CHIME-01 · CHIME-02', 'Merged · Live'], ['CHIME-02', 'Live'], [BLANK, BLANK], [BLANK, BLANK],
  ]);
  assert.deepEqual(Object.keys(cellsOf(full, 'descriptions', G1)), ['project', 'objective', 'no', 'description', 'task', 'status']);
  const [one, none] = [cellsOf(full, 'descriptions', G1), cellsOf(full, 'descriptions', G4)];
  for (const key of ['task', 'status']) assert.deepEqual([one[key].tag, none[key].tag].map((tag) => tag.includes('text-text-faint')), [false, true], `${key}: faint when blank`);
  assert.deepEqual([one.task.tag, one.status.tag, one.description.tag].map((tag) => tag.includes('cursor-pointer')), [true, false, false], 'the Task cell is the one pressed');
  // A done line's mark.
  assert.deepEqual([...full.matchAll(/ data-descriptions-row="([^"]+)" data-descriptions-done="[^"]*"/g)].map((m) => m[1]), [G1, C1, C2]);
  assert.equal(count(full, 'data-descriptions-done'), 3);
  // Nothing is open until it is pressed.
  assert.ok(!has(full, 'data-descriptions-opened') && !has(full, 'data-descriptions-cell-open'));

  // THE BLANK ROWS: the dash under Where I Left Off, and under Task and Status.
  const blankCell = (html: string, name: string, key: string): string => innerOf(html, `data-${name}-blank-cell="${key}"`) + (html.includes(`data-${name}-blank-cell="${key}"`) ? '' : 'absent');
  for (const adding of ['project', 'objective'] as const) assert.equal(text(blankCell(draw({ adding }), 'objectives', 'leftOff')), BLANK, `the blank ${adding} row`);
  assert.deepEqual(['task', 'status'].map((key) => text(blankCell(draw({ addingLines: true }), 'descriptions', key))), [BLANK, BLANK], 'the blank description row');
});

test('T1c THE OPENED LINE, in each state: directly under its line, in the blank rows\' tint, one cell across the six — the tasks on it, each with its take off, or that there is none; the pick of the log\'s other tasks, or why there is none to pick; a task picked; a write running; a refusal; close', () => {
  const opened = (id: string, over: Partial<ObjectivesViewProps> = {}): { html: string; row: string } => {
    const html = draw({ openLine: id, ...over });
    const from = html.indexOf(` data-descriptions-opened="${id}"`);
    assert.ok(from >= 0, 'the opened row is drawn');
    return { html, row: html.slice(from, html.indexOf('</tr>', from)) };
  };
  // NO TASK ON IT: the row under its own line, before the next; its cell marked; the head; that there is none; the pick, nothing picked; the two chips.
  const { html, row } = opened(G4);
  assert.match(html, new RegExp(`data-descriptions-row="${G4}">(?:(?!<tr).)*</tr><tr class="border-t border-border ${OBJECTIVES_ROW_TINT}" data-descriptions-opened="${G4}"><td colSpan="6"(?:(?!<tr).)*</td></tr><tr class="border-t border-border" data-descriptions-row="${C1}"`, 'i'), 'directly under its line, one cell across the six');
  assert.deepEqual([...html.matchAll(/ data-descriptions-opened="([^"]+)"/g)].map((m) => m[1]), [G4], 'one line open');
  assert.match(cellsOf(html, 'descriptions', G4).task.tag, / data-descriptions-cell-open=""/);
  assert.equal(count(html, 'data-descriptions-cell-open'), 1);
  assert.equal(innerOf(row, 'data-descriptions-opened-head'), 'Tasks on this line');
  assert.equal(innerOf(row, 'data-descriptions-opened-none'), 'No task on this line yet.');
  assert.ok(!has(row, 'data-descriptions-take-off') && !has(row, 'data-descriptions-task-saving') && !has(row, 'data-descriptions-task-refused'));
  assert.match(tagOf(row, 'data-descriptions-task-pick'), /^<select class="min-w-\[16rem\] max-w-\[40rem\] px-1 py-0\.5 border border-border rounded text-xs bg-white" aria-label="Task" data-descriptions-task-pick="true">$/);
  assert.deepEqual(optionsOf(row), ['(shut) (picked) choose a task', ...LOG.map((t) => taskPickWords(t))], 'every task of the log, in the order read');
  assert.ok(optionsOf(row).includes('#7 — A made-up seventh pull'));
  assert.deepEqual([innerOf(row, 'data-descriptions-put-task'), innerOf(row, 'data-descriptions-close-line')], ['put on this line', 'close']);
  assert.deepEqual([shut(tagOf(row, 'data-descriptions-put-task')), shut(tagOf(row, 'data-descriptions-close-line'))], [true, false], 'nothing picked: "put on this line" is shut');
  assert.ok(row.indexOf('data-descriptions-opened-head') < row.indexOf('data-descriptions-opened-none') && row.indexOf('data-descriptions-opened-none') < row.indexOf('data-descriptions-task-pick')
    && row.indexOf('data-descriptions-task-pick') < row.indexOf('data-descriptions-put-task') && row.indexOf('data-descriptions-put-task') < row.indexOf('data-descriptions-close-line'), 'in order');

  // ONE AND TWO TASKS ON IT: each its key, its status and its take off; the pick lists only the others.
  for (const [id, onIt] of [[G1, [['GEAR-01', 'Live']]], [G2, [['GEAR-01', 'Live'], ['GEAR-02', 'Building']]]] as [string, string[][]][]) {
    const held = opened(id).row;
    assert.deepEqual([...held.matchAll(/<div[^>]* data-descriptions-opened-task="([^"]+)">((?:.|\n)*?)<\/div>/g)].map((m) => [m[1], ...[...m[2].matchAll(/<(?:span|button)[^>]*>([^<]*)</g)].map((s) => s[1])]), onIt.map(([key, status]) => [key, key, status, 'take off']));
    for (const [key] of onIt) assert.ok(!shut(tagOf(held, `data-descriptions-take-off="${key}"`)));
    assert.ok(!has(held, 'data-descriptions-opened-none'));
    assert.deepEqual(optionsOf(held).slice(1), LOG.filter((t) => !onIt.some(([key]) => key === t.key)).map((t) => taskPickWords(t)), 'only tasks not on this line');
  }

  // NO TASK IN THE LOG; EVERY TASK ON THE LINE: said, with no pick and no "put on this line" — close stands.
  const [emptyLog, all] = [tasksOnLinesOf(LEVELS, [], []), tasksOnLinesOf(LEVELS, [link(G1, 'GEAR-01'), link(G1, 'GEAR-02')], LOG.filter((t) => t.key.startsWith('GEAR')))];
  const noTask = opened(G1, { read: { kind: 'read', answer: emptyLog } }).row;
  const every = opened(G1, { read: { kind: 'read', answer: all } }).row;
  assert.equal(innerOf(noTask, 'data-descriptions-no-log-task'), 'Your work log holds no task yet — log one with + task, then put it on this line.');
  assert.equal(innerOf(every, 'data-descriptions-every-task'), 'Every task of your work log is on this line.');
  assert.ok(has(noTask, 'data-descriptions-opened-none') && !has(noTask, 'data-descriptions-every-task') && !has(every, 'data-descriptions-no-log-task') && count(every, 'data-descriptions-take-off') === 2);
  for (const said of [noTask, every]) assert.ok(!has(said, 'data-descriptions-task-pick') && !has(said, 'data-descriptions-put-task') && !shut(tagOf(said, 'data-descriptions-close-line')));

  // A TASK PICKED: shown, and "put on this line" opens.
  const picked = opened(G1, { taskPicked: '#7' }).row;
  assert.deepEqual([optionsOf(picked).filter((o) => o.includes('(picked)')), shut(tagOf(picked, 'data-descriptions-put-task'))], [['(picked) #7 — A made-up seventh pull'], false]);
  // A WRITE RUNNING: every control shut, and said so.
  const saving = opened(G2, { taskPicked: '#7', taskSaving: true }).row;
  assert.deepEqual([...saving.matchAll(/<(button|select)([^>]*)>/g)].map((m) => [m[1], / disabled=""/.test(m[2])]), [['button', true], ['button', true], ['select', true], ['button', true], ['button', true]], 'two take off, the pick, put on this line, close');
  assert.equal(innerOf(saving, 'data-descriptions-task-saving'), 'saving…');
  assert.match(tagOf(saving, 'data-descriptions-put-task'), / aria-busy="true"/);
  // A REFUSAL, in red, in the route's own words; the pick stands.
  const words409 = words.taskElsewhereWords('GEAR-01', ORRERY, PLANETS);
  const refused = opened(B1, { taskPicked: 'GEAR-01', taskRefused: { field: undefined, words: words409 } }).row;
  assert.equal(text(innerOf(refused, 'data-descriptions-task-refused')), `GEAR-01 is on ${ORRERY} › ${PLANETS} — take it off there first`);
  assert.match(tagOf(refused, 'data-descriptions-task-refused'), /^<span class="text-brand-red" data-descriptions-task-refused="true">$/);
  assert.deepEqual(optionsOf(refused).filter((o) => o.includes('(picked)')), ['(picked) GEAR-01: cut the made-up gear']);
  // A line that is not drawn opens nothing: the filters' and the sort's rows stand as they are.
  assert.ok(!has(draw({ openLine: G4, lineFilters: withFilter(NO_DESCRIPTIONS_FILTERS, 'task', { dropped: [BLANK] }) }), 'data-descriptions-opened'));
});

// ── The table itself, run on hooks of this file's own (addEvent01.test.ts's way), over a network of its own ──

type El = React.ReactElement<Row>;
/** Every React element of a tree, its children walked. */
const elementsIn = (node: React.ReactNode): El[] => {
  if (Array.isArray(node)) return node.flatMap((kid: React.ReactNode) => elementsIn(kid));
  if (!React.isValidElement(node)) return [];
  const el = node as El;
  return [el, ...elementsIn(el.props.children as React.ReactNode)];
};
/** A component called with these hooks in React's place, for that one call. */
function withHooks<T>(hooks: Row, run: () => T): T {
  const holder = (React as unknown as { __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: { ReactCurrentDispatcher: { current: unknown } } }).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentDispatcher;
  const before = holder.current;
  holder.current = hooks;
  try { return run(); } finally { holder.current = before; }
}
/** Let every pending answer land. */
const settled = async (): Promise<void> => { for (let i = 0; i < 10; i += 1) await new Promise<void>((done) => setImmediate(done)); };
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
/** The Descriptions table's rows as the view draws them: the element that carries a mark, pressed by its own handler. */
function press(props: ObjectivesViewProps, mark: string, value: string | null, handler: 'onClick' | 'onChange' = 'onClick', event?: unknown): void {
  const tree = withHooks({ useMemo: (make: () => unknown) => make() }, () => ObjectivesView(props));
  const table = elementsIn(tree).find((el) => (el.type as unknown) === DataTable && el.props.name === 'descriptions');
  assert.ok(table !== undefined, 'the Descriptions table is drawn');
  const rows = (table.props.shown as LineRow[]).map((d) => (table.props.renderRow as (d: LineRow) => React.ReactNode)(d));
  const found = elementsIn(rows).filter((el) => (value === null ? el.props[mark] !== undefined : el.props[mark] === value));
  assert.equal(found.length, 1, `one element carries ${mark} ${value ?? ''}`);
  assert.ok(found[0].props.disabled !== true, `${mark} is open`);
  (found[0].props[handler] as (e: unknown) => void)(event);
}
/** The Task cell of a line, pressed. */
function pressLine(props: ObjectivesViewProps, id: string): void {
  const tree = withHooks({ useMemo: (make: () => unknown) => make() }, () => ObjectivesView(props));
  const table = elementsIn(tree).find((el) => (el.type as unknown) === DataTable && el.props.name === 'descriptions')!;
  const row = elementsIn((table.props.shown as LineRow[]).map((d) => (table.props.renderRow as (d: LineRow) => React.ReactNode)(d))).find((el) => el.props['data-descriptions-row'] === id)!;
  (elementsIn(row).find((el) => el.props['data-descriptions-cell'] === 'task')!.props.onClick as () => void)();
}

test('T1d THE TABLE, RUN: a line\'s Task cell pressed opens it and reads the levels again, pressed again closes it, one line open at a time; put on this line and take off ask the route by the line\'s id and the task\'s key, encoded, with no body; after a yes the pick is cleared and the levels are read again; a refusal, or no answer in words, is said under the line and the pick stands; while a write runs its line stays open', async () => {
  const LEVELS_URL = '/api/worklog/objectives';
  const asked: { method: string; url: string; init: RequestInit }[] = [];
  let links: readonly LinkRead[] = [link(G1, 'GEAR-01')];
  let reply: () => Promise<Response> = async () => assert.fail('no write is expected');
  const answered = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  const saved = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    asked.push({ method: init.method ?? 'GET', url, init });
    return url === LEVELS_URL && init.method === 'GET' ? answered(200, tasksOnLinesOf(LEVELS, links, LOG)) : reply();
  }) as unknown as typeof fetch;
  const since = (): string[] => asked.splice(0).map((a) => `${a.method} ${a.url}`);
  try {
    const table = mountedTable();
    let props = await table.draw();
    assert.deepEqual([props.read.kind, props.openLine, props.taskPicked, props.taskSaving, props.taskRefused], ['read', null, '', false, null]);
    assert.deepEqual(since(), [`GET ${LEVELS_URL}`], 'read once on mount');

    // PRESSED: it opens, and the levels are read again — a task logged since is in the pick.
    pressLine(props, G2);
    props = await table.draw();
    assert.deepEqual([props.openLine, since()], [G2, [`GET ${LEVELS_URL}`]]);
    // Another line pressed: that one opens, this one closes, its pick forgotten.
    press(props, 'data-descriptions-task-pick', null, 'onChange', { target: { value: 'MOON-9' } });
    props = await table.draw();
    assert.deepEqual([props.taskPicked, since()], ['MOON-9', []], 'a pick asks nothing');
    pressLine(props, G4);
    props = await table.draw();
    assert.deepEqual([props.openLine, props.taskPicked, since()], [G4, '', [`GET ${LEVELS_URL}`]]);
    // Pressed again: closed, and nothing is read for it.
    pressLine(props, G4);
    props = await table.draw();
    assert.deepEqual([props.openLine, since()], [null, []]);

    // PUT ON THIS LINE: a '#N' key travels encoded, with no body; while the write runs its line stays open and every other press does nothing.
    pressLine(props, G4);
    props = await table.draw();
    since();
    press(props, 'data-descriptions-task-pick', null, 'onChange', { target: { value: '#7' } });
    props = await table.draw();
    let land: (response: Response) => void = never;
    reply = () => new Promise<Response>((done) => { land = done; });
    press(props, 'data-descriptions-put-task', null);
    props = await table.draw();
    assert.deepEqual([props.taskSaving, props.taskRefused, props.taskPicked, props.openLine], [true, null, '#7', G4]);
    assert.deepEqual(asked.map((a) => [a.method, a.url, a.init.body, a.init.cache]), [['PUT', `/api/worklog/descriptions/${G4}/tasks/%237`, undefined, 'no-store']]);
    for (const id of [G1, G4]) {
      pressLine(props, id);
      props = await table.draw();
      assert.deepEqual([props.openLine, props.taskSaving], [G4, true], 'its line stays open until the route answers');
    }
    since();
    links = [...links, link(G4, '#7')];
    land(answered(201, { key: '#7', changed: true }));
    props = await table.draw();
    assert.deepEqual([props.taskSaving, props.taskPicked, props.taskRefused, props.openLine, since()], [false, '', null, G4, [`GET ${LEVELS_URL}`]], 'after a yes the pick is cleared and the levels are read again');
    assert.deepEqual(props.read.kind === 'read' && props.read.answer.descriptions.find((d) => d.id === G4)?.tasks, [on('#7', 'reported')]);

    // TAKE OFF: by the same address; a 200 is a yes too.
    reply = async () => { links = links.filter((l) => l.description_id !== G4); return answered(200, { key: '#7', changed: true }); };
    press(props, 'data-descriptions-take-off', '#7');
    props = await table.draw();
    assert.deepEqual(since(), [`DELETE /api/worklog/descriptions/${G4}/tasks/%237`, `GET ${LEVELS_URL}`]);
    assert.deepEqual(props.read.kind === 'read' && props.read.answer.descriptions.find((d) => d.id === G4)?.tasks, []);

    // REFUSED: said in the route's words, the pick stands, and nothing is read again; the next ask forgets it.
    const refusedWords = words.taskElsewhereWords('GEAR-01', ORRERY, PLANETS);
    reply = async () => answered(409, { error: refusedWords });
    press(props, 'data-descriptions-task-pick', null, 'onChange', { target: { value: 'GEAR-02' } });
    props = await table.draw();
    press(props, 'data-descriptions-put-task', null);
    props = await table.draw();
    assert.deepEqual([props.taskRefused, props.taskPicked, props.taskSaving, props.openLine], [{ field: undefined, words: refusedWords }, 'GEAR-02', false, G4]);
    assert.deepEqual(since(), [`PUT /api/worklog/descriptions/${G4}/tasks/GEAR-02`]);
    // No answer in words — the network gone, or a fault with none: said so.
    for (const gone of [async (): Promise<Response> => { throw new Error('made-up: no network'); }, async (): Promise<Response> => answered(500, {})]) {
      reply = gone;
      press(props, 'data-descriptions-put-task', null);
      props = await table.draw();
      assert.deepEqual([props.taskRefused, props.taskSaving, since().length], [{ field: undefined, words: WRITE_FAILED_WORDS }, false, 1]);
    }
    // Close: the line shut, its pick and its refusal forgotten.
    press(props, 'data-descriptions-close-line', null);
    props = await table.draw();
    assert.deepEqual([props.openLine, props.taskPicked, props.taskRefused, since()], [null, '', null, []]);
  } finally {
    globalThis.fetch = saved;
  }
});

test('T1e THE TABLE\'S FILE: the rules\' TYPES alone, the words from their two files; the new classes typed whole; an answer without the log\'s tasks is unreadable; every address encoded; nothing stored in the browser', () => {
  const table = code(TABLE);
  assert.match(table, /^import type \{ LineRow, LinesAnswer, LogTask, ObjectiveLinesRow \} from '@\/lib\/worklog\/lineTasks';$/m);
  assert.deepEqual([count(table, "'@/lib/worklog/lineTasks'"), count(table, "'@/lib/worklog/lineTasksWords'"), count(table, "'@/lib/worklog/objectives'")], [1, 1, 0]);
  assert.match(table, /^import \{ Fragment, useCallback, useEffect, useMemo, useState, type ReactNode \} from 'react';$/m);
  for (const typed of [
    "const taskPick = 'min-w-[16rem] max-w-[40rem] px-1 py-0.5 border border-border rounded text-xs bg-white';",
    "const LEFT_OFF_WHOLE = 'block whitespace-normal break-words min-w-[18rem] max-w-[32rem]';",
  ]) assert.ok(table.includes(typed), `typed whole: ${typed}`);
  assert.match(table, /=> `\/api\/worklog\/descriptions\/\$\{encodeURIComponent\(id\)\}\/tasks\/\$\{encodeURIComponent\(key\)\}`;/);
  // An answer without the log's tasks is not of the shape: read as unreadable, never guessed at.
  const { tasks, ...without } = ANSWER;
  assert.equal(tasks.length, LOG.length);
  assert.deepEqual([answerOf(ANSWER), answerOf(without), answerOf({ ...ANSWER, tasks: 'none' })], [ANSWER, null, null]);
  assert.doesNotMatch(table, /localStorage|sessionStorage|document\.cookie|createHash/);
  assert.ok(said(TABLE).includes('A TASK ON A LINE — OBJECTIVES-01b (Alex, 2026-12-24)'), 'the header says the step');
  // This step's files stand.
  for (const file of [RULES, WORDS, ROUTE, MIGRATION]) assert.ok(existsSync(resolve(process.cwd(), file)), file);
});
