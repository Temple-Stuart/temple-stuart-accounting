/**
 * OBJECTIVES-01b (Alex, 2026-12-24) — THE WORDS OF TASKS ON LINES, here and only here.
 *
 * A task of the work log is put on a line of an objective. Every word the two tables
 * (src/components/worklog/ObjectivesTable.tsx) say of a line's tasks is here — how many lines are done, where an objective
 * was left off, a line's tasks and their statuses, the opened line — and every word the route that puts a task on a line and
 * takes it off answers (src/app/api/worklog/descriptions/[id]/tasks/[key]/route.ts). Pure and safe in the browser: it reads
 * the work log's own words (src/lib/worklog/worklogWords.ts), the objectives' pick words (src/lib/worklog/objectivesWords.ts)
 * and the shared table's blank dash, never retyped, and the rules' TYPES alone (src/lib/worklog/lineTasks.ts). A day is told
 * in the viewer's own time zone, handed in.
 */
import { BLANK } from '@/lib/table/words';
import type { LeftOff, LineTask, LogTask } from './lineTasks';
import { objectivePickWords } from './objectivesWords';
import { SAVING_WORDS, dayWords, statusWords } from './worklogWords';

// ─── the Objectives table ────────────────────────────────────────────────────

/** Its Descriptions cell: how many lines are done, of how many. */
export const linesDoneWords = (done: number, lines: number): string => `${done} of ${lines} done`;
/** Its Status cell once every line is done — told, never picked. */
export const OBJECTIVE_DONE_WORDS = 'Done';

/** Line numbers, ascending, as words: three or more in a row read as the run's two ends joined by an en dash, every other number alone, all joined ', '. */
export function lineNumbersWords(numbers: readonly number[]): string {
  const runs: number[][] = [];
  for (const n of numbers) {
    const run = runs[runs.length - 1];
    if (run !== undefined && run[run.length - 1] + 1 === n) run.push(n);
    else runs.push([n]);
  }
  return runs.map((run) => (run.length >= 3 ? `${run[0]}–${run[run.length - 1]}` : run.join(', '))).join(', ');
}

const taskAndStatusWords = (task: LineTask): string => `${task.key} ${statusWords(task.status)}`;

/** Its Where I Left Off cell, up to five parts joined by a space: the last change, on its day in the viewer's zone; the others In flight, Not started and Closed, each list by key; the numbers of the lines with no task. A part with nothing to say is left out; with no part at all, the blank dash. */
export function leftOffWords(leftOff: LeftOff, zone: string): string {
  const { last, inFlight, notStarted, closed, bare } = leftOff;
  const parts: string[] = [];
  if (last !== null) parts.push(`${dayWords(last.at, zone)}: ${taskAndStatusWords(last)}.`);
  if (inFlight.length > 0) parts.push(`In flight: ${inFlight.map(taskAndStatusWords).join(', ')}.`);
  if (notStarted.length > 0) parts.push(`Not started: ${notStarted.join(', ')}.`);
  if (closed.length > 0) parts.push(`Closed: ${closed.join(', ')}.`);
  if (bare.length > 0) parts.push(`Lines with no task: ${lineNumbersWords(bare)}.`);
  return parts.length === 0 ? BLANK : parts.join(' ');
}

// ─── the Descriptions table ──────────────────────────────────────────────────

/** A line's Task cell: its tasks' keys, in their order; — when no task is on it. */
export const lineKeysWords = (tasks: readonly LineTask[]): string => (tasks.length === 0 ? BLANK : tasks.map((t) => t.key).join(' · '));
/** A line's Status cell: each task's status in the work log's own words, in the keys' order; — when no task is on it. */
export const lineStatusesWords = (tasks: readonly LineTask[]): string => (tasks.length === 0 ? BLANK : tasks.map((t) => statusWords(t.status)).join(' · '));

// ─── the opened line ─────────────────────────────────────────────────────────

export const LINE_TASKS_TITLE = 'Tasks on this line';
export const NO_LINE_TASK_WORDS = 'No task on this line yet.';
/** The pick's first option, shut: nothing chosen yet. */
export const CHOOSE_TASK_WORDS = 'choose a task';
export const PUT_TASK_WORDS = 'put on this line';
export const TAKE_OFF_TASK_WORDS = 'take off';
export const CLOSE_LINE_WORDS = 'close';
/** While a write runs: the work log's own words. */
export const LINE_SAVING_WORDS = SAVING_WORDS;
export const NO_LOG_TASK_WORDS = 'Your work log holds no task yet — log one with + task, then put it on this line.';
export const EVERY_TASK_ON_LINE_WORDS = 'Every task of your work log is on this line.';

/** A task's words in the pick: at most this many characters, then an ellipsis. */
export const TASK_PICK_MAX = 80;
/** A task in the pick: its title when the title starts with its key, else its key and its title — cut at TASK_PICK_MAX characters. */
export function taskPickWords(task: Pick<LogTask, 'key' | 'title'>): string {
  const words = task.title.startsWith(task.key) ? task.title : `${task.key} — ${task.title}`;
  const characters = Array.from(words);
  return characters.length > TASK_PICK_MAX ? `${characters.slice(0, TASK_PICK_MAX).join('')}…` : words;
}

// ─── the refusals ────────────────────────────────────────────────────────────

export const LINE_NOT_FOUND_WORDS = 'No such description in your list';
/** A task that is on the lines of another objective: where it is, and what to do first. */
export const taskElsewhereWords = (key: string, project: string, objective: string): string => `${key} is on ${objectivePickWords(project, objective)} — take it off there first`;

// ─── the audit rows (no name and no line: the task's key and the two ids) ────

export const taskPutWords = (key: string): string => `Put ${key} on a description`;
export const taskTakenOffWords = (key: string): string => `Took ${key} off a description`;
