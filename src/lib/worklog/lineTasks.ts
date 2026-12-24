/**
 * OBJECTIVES-01b (Alex, 2026-12-24) — THE RULES OF TASKS ON LINES, here and only here.
 *
 * A task of the work log is put on a line of an objective: work_log_line_tasks, one row per (line, task). From those rows,
 * the three levels' answer (src/lib/worklog/objectives.ts objectivesAnswerOf) and the log's tasks, these rules tell how far
 * an objective got and where it was left off:
 *   · A STAGE — each of the work log's nine statuses is one of four: not started, in flight, done, closed.
 *   · A LINE IS DONE — a task is on the line AND every task on it is done. No task: not done.
 *   · AN OBJECTIVE IS FINISHED — it holds a line, and every line of it is done. Told anew at each read; no column holds it.
 *   · WHERE IT WAS LEFT OFF — the task that changed last; the others in flight, not started and closed, each list by key; the
 *     lines no task is on.
 *   · THE ANSWER — what GET /api/worklog/objectives says. A row the database holds that breaks a rule of the one route that
 *     writes them is thrown by name, never drawn.
 * Pure: no database, no clock, no console. It reads src/lib/worklog/objectives.ts, which reaches node's crypto, so the table
 * (src/components/worklog/ObjectivesTable.tsx) and the words (src/lib/worklog/lineTasksWords.ts) import its TYPES alone.
 */
import { compareNames, type DescriptionRow, type ObjectiveRow, type ObjectivesAnswer, type ProjectRow } from './objectives';
import { storedStatusOf } from './worklog';
import type { WorkStatus } from './worklogWords';

// ─── a stage, a line done, an objective finished ─────────────────────────────

/** The four stages. */
export type Stage = 'not_started' | 'in_flight' | 'done' | 'closed';
/** Each of the nine statuses (worklogWords.ts WORK_STATUS_WORDS) and its stage — a tenth status does not compile until it is placed here. */
export const STATUS_STAGES = {
  asked: 'not_started',
  prompt_handed: 'in_flight',
  building: 'in_flight',
  stopped: 'in_flight',
  reported: 'in_flight',
  pr_open: 'in_flight',
  merged: 'done',
  live: 'done',
  closed: 'closed',
} as const satisfies Record<WorkStatus, Stage>;
export const stageOf = (status: WorkStatus): Stage => STATUS_STAGES[status];

/** A task on a line: its key, and its status in the work log. */
export interface LineTask {
  readonly key: string;
  readonly status: WorkStatus;
}

/** A line is done: a task is on the line AND every task on it is done. No task: not done. */
export const isLineDone = (tasks: readonly LineTask[]): boolean => tasks.length > 0 && tasks.every((t) => stageOf(t.status) === 'done');
/** An objective is finished: it holds a line, and every line of it is done. */
export const isFinished = (done: number, lines: number): boolean => lines > 0 && done === lines;

// ─── where it was left off ───────────────────────────────────────────────────

/** Where an objective was left off: the task that changed last, then what the others are at, each list by key. */
export interface LeftOff {
  /** The task whose last change is latest, and that instant (ISO); null while no line holds a task. */
  readonly last: { readonly key: string; readonly status: WorkStatus; readonly at: string } | null;
  readonly inFlight: readonly LineTask[];
  readonly notStarted: readonly string[];
  readonly closed: readonly string[];
  /** The numbers of the lines no task is on, ascending. */
  readonly bare: readonly number[];
}

/**
 * An objective's lines, and each task's last change → where it was left off. Its tasks are the tasks on its lines, each
 * once; a tie for the last change goes to the first by key; the others that are done are in no list. Thrown by name for a
 * task on a line that is not among the tasks handed in.
 */
export function leftOffOf(lines: readonly { readonly no: number; readonly tasks: readonly LineTask[] }[], lastChange: ReadonlyMap<string, Date>): LeftOff {
  const statusOf = new Map(lines.flatMap((l) => l.tasks).map((t) => [t.key, t.status]));
  const tasks = [...statusOf].map(([key, status]) => {
    const at = lastChange.get(key);
    if (at === undefined) throw new Error(`lineTasks: ${key} is on a line and is no task of the read`);
    return { key, status, at };
  }).sort((a, b) => compareNames(a.key, b.key));
  const last = tasks.reduce<(typeof tasks)[number] | null>((latest, t) => (latest === null || t.at.getTime() > latest.at.getTime() ? t : latest), null);
  const othersAt = (stage: Stage): LineTask[] => tasks.filter((t) => t !== last && stageOf(t.status) === stage).map(({ key, status }) => ({ key, status }));
  return {
    last: last === null ? null : { key: last.key, status: last.status, at: last.at.toISOString() },
    inFlight: othersAt('in_flight'),
    notStarted: othersAt('not_started').map((t) => t.key),
    closed: othersAt('closed').map((t) => t.key),
    bare: lines.filter((l) => l.tasks.length === 0).map((l) => l.no).sort((a, b) => a - b),
  };
}

// ─── the answer the tables read ──────────────────────────────────────────────

/** A task of the log, as the opened line's pick lists it. */
export interface LogTask {
  readonly key: string;
  readonly title: string;
  readonly status: WorkStatus;
}
/** A row of the Objectives table: the objective, how many of its lines are done, whether every one is, and where it was left off. */
export interface ObjectiveLinesRow extends ObjectiveRow {
  readonly done: number;
  readonly finished: boolean;
  readonly leftOff: LeftOff;
}
/** A row of the Descriptions table: the line, the tasks on it by key, and whether it is done. */
export interface LineRow extends DescriptionRow {
  readonly tasks: readonly LineTask[];
  readonly done: boolean;
}
/** What GET /api/worklog/objectives answers. */
export interface LinesAnswer {
  readonly projects: readonly ProjectRow[];
  readonly objectives: readonly ObjectiveLinesRow[];
  readonly descriptions: readonly LineRow[];
  readonly tasks: readonly LogTask[];
}

/** A row of work_log_line_tasks as the read selects it. */
export interface LinkRead {
  readonly description_id: string;
  readonly task_key: string;
}
/** A task of the log as the read selects it. */
export interface LogTaskRead {
  readonly key: string;
  readonly title: string;
  readonly status: string;
  readonly last_at: Date;
}

/**
 * The three levels' answer, the rows of tasks on lines and the log's tasks → what the two tables read: the projects as they
 * are; each objective with how far it got; each line with its tasks by key; the log's tasks in the order read. Thrown by
 * name, never drawn: a stored status that is none of the nine; a row whose line, or whose task, is not in the read; a task
 * on the lines of two objectives.
 */
export function tasksOnLinesOf(answer: ObjectivesAnswer, links: readonly LinkRead[], tasks: readonly LogTaskRead[]): LinesAnswer {
  const log = tasks.map((t): LogTask => ({ key: t.key, title: t.title, status: storedStatusOf(t.status) }));
  const statusOf = new Map(log.map((t) => [t.key, t.status]));
  const lastChange = new Map(tasks.map((t) => [t.key, t.last_at]));
  const lines = new Map(answer.descriptions.map((d) => [d.id, { line: d, held: [] as LineTask[] }]));
  const objectiveOf = new Map<string, string>();
  for (const { description_id, task_key } of links) {
    const on = lines.get(description_id);
    if (on === undefined) throw new Error(`lineTasks: ${task_key} is on a line that is not in the read`);
    const status = statusOf.get(task_key);
    if (status === undefined) throw new Error(`lineTasks: a line holds ${task_key}, which is no task of the read`);
    const objective = objectiveOf.get(task_key);
    if (objective !== undefined && objective !== on.line.objectiveId) throw new Error(`lineTasks: ${task_key} is on the lines of two objectives`);
    objectiveOf.set(task_key, on.line.objectiveId);
    on.held.push({ key: task_key, status });
  }
  const descriptions = [...lines.values()].map(({ line, held }): LineRow => {
    const byKey = held.sort((a, b) => compareNames(a.key, b.key));
    return { ...line, tasks: byKey, done: isLineDone(byKey) };
  });
  const objectives = answer.objectives.map((o): ObjectiveLinesRow => {
    const own = descriptions.filter((d) => d.objectiveId === o.id);
    const done = own.filter((d) => d.done).length;
    return { ...o, done, finished: isFinished(done, own.length), leftOff: leftOffOf(own, lastChange) };
  });
  return { projects: answer.projects, objectives, descriptions, tasks: log };
}
