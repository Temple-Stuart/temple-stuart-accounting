/**
 * OBJECTIVES-01a (Alex, 2026-12-24) — THE THREE LEVELS' WORDS, here and only here.
 *
 * Tasks is kicked off by an objective: a project, an objective under it, and the objective's descriptions, one line each —
 * typed by hand. Two tables over the work log draw them (src/components/worklog/ObjectivesTable.tsx), and every word they
 * say is here — the two titles, the heads in order, the chips, the picks, the states, the two statuses, the refusals and the
 * audit rows' words — and the four routes under src/app/api/worklog/projects and src/app/api/worklog/objectives answer in
 * these words too. Pure and safe in the browser: it imports nothing but the work log's own words
 * (src/lib/worklog/worklogWords.ts), whose three shared heads, cancel and unanswered-write words are read, never retyped.
 * The rules are src/lib/worklog/objectives.ts.
 */
import { CANCEL_WORDS, WRITE_FAILED_WORDS, columnWords } from './worklogWords';

// ─── the two tables ──────────────────────────────────────────────────────────

/** The two titles, each over its table's controls. */
export const OBJECTIVES_TITLE = 'Objectives';
export const DESCRIPTIONS_TITLE = 'Descriptions';

/**
 * The Objectives table's seven columns, in order: each its key and the words of its head — three of them the work log's own.
 * OBJECTIVES-01b (2026-12-24): six until then; Where I Left Off stands before Status, and what it says is
 * src/lib/worklog/lineTasksWords.ts.
 */
export const OBJECTIVES_COLUMNS = [
  { key: 'start', label: columnWords('start') },
  { key: 'end', label: columnWords('end') },
  { key: 'project', label: 'Project' },
  { key: 'objective', label: 'Objective' },
  { key: 'descriptions', label: 'Descriptions' },
  { key: 'leftOff', label: 'Where I Left Off' },
  { key: 'status', label: columnWords('status') },
] as const;
export type ObjectivesColumnKey = (typeof OBJECTIVES_COLUMNS)[number]['key'];

/**
 * The Descriptions table's six columns, in order. OBJECTIVES-01b (2026-12-24): four until then; Task and Status — the work
 * log's own head — stand after the line, and what they say is src/lib/worklog/lineTasksWords.ts.
 */
export const DESCRIPTIONS_COLUMNS = [
  { key: 'project', label: 'Project' },
  { key: 'objective', label: 'Objective' },
  { key: 'no', label: 'No.' },
  { key: 'description', label: 'Description' },
  { key: 'task', label: 'Task' },
  { key: 'status', label: columnWords('status') },
] as const;
export type DescriptionsColumnKey = (typeof DESCRIPTIONS_COLUMNS)[number]['key'];

/** A head of the Objectives table — thrown by name for a key that is none of the seven (OBJECTIVES-01b, 2026-12-24: six until then). */
export function objectivesColumnWords(column: string): string {
  const found = OBJECTIVES_COLUMNS.find((c) => c.key === column);
  if (found === undefined) throw new Error(`objectivesWords: no objectives column ${JSON.stringify(column)}`);
  return found.label;
}

/** A head of the Descriptions table — thrown by name for a key that is none of the six (OBJECTIVES-01b, 2026-12-24: four until then). */
export function descriptionsColumnWords(column: string): string {
  const found = DESCRIPTIONS_COLUMNS.find((c) => c.key === column);
  if (found === undefined) throw new Error(`objectivesWords: no descriptions column ${JSON.stringify(column)}`);
  return found.label;
}

// ─── the status ──────────────────────────────────────────────────────────────

/** The two statuses, in the migration's order (work_log_objectives_status_known), each with its words. */
export const OBJECTIVE_STATUS_WORDS = {
  open: 'Open',
  parked: 'Parked',
} as const;
export type ObjectiveStatus = keyof typeof OBJECTIVE_STATUS_WORDS;
export const OBJECTIVE_STATUSES = Object.keys(OBJECTIVE_STATUS_WORDS) as ObjectiveStatus[];
export const isObjectiveStatus = (value: unknown): value is ObjectiveStatus => typeof value === 'string' && Object.hasOwn(OBJECTIVE_STATUS_WORDS, value);
/** A new objective is open. */
export const FIRST_OBJECTIVE_STATUS: ObjectiveStatus = 'open';

/** A status's words — thrown by name for one that is neither. */
export function objectiveStatusWords(status: string): string {
  if (!isObjectiveStatus(status)) throw new Error(`objectivesWords: no status ${JSON.stringify(status)}`);
  return OBJECTIVE_STATUS_WORDS[status];
}

// ─── the chips, the picks and the states ─────────────────────────────────────

export const ADD_PROJECT_WORDS = '+ project';
export const ADD_OBJECTIVE_WORDS = '+ objective';
export const ADD_DESCRIPTION_WORDS = '+ description';
export const SAVE_PROJECT_WORDS = 'save the project';
export const SAVE_OBJECTIVE_WORDS = 'save the objective';
export const SAVE_DESCRIPTIONS_WORDS = 'save the descriptions';
/** Cancel, and a write that got no answer: the work log's own words. */
export const OBJECTIVES_CANCEL_WORDS = CANCEL_WORDS;
export const OBJECTIVES_WRITE_FAILED_WORDS = WRITE_FAILED_WORDS;

/** A pick's first option, shut: nothing chosen yet. */
export const CHOOSE_PROJECT_WORDS = 'choose a project';
export const CHOOSE_OBJECTIVE_WORDS = 'choose an objective';
/** An objective in a pick: its project, then its name. */
export const objectivePickWords = (project: string, objective: string): string => `${project} › ${objective}`;

export const OBJECTIVES_READING_WORDS = 'Reading your objectives…';
export const OBJECTIVES_UNREADABLE_WORDS = 'Your objectives could not be read — nothing is shown in their place. Reload the page to try again.';
export const NO_PROJECT_WORDS = 'No project yet.';
export const NO_OBJECTIVE_WORDS = 'No objective yet.';

// ─── the refusals ────────────────────────────────────────────────────────────

export const PROJECT_NAME_BLANK_WORDS = 'Name the project';
export const PROJECT_NAME_TOO_LONG_WORDS = 'A project name is at most 80 characters';
export const OBJECTIVE_NAME_BLANK_WORDS = 'Name the objective';
export const OBJECTIVE_NAME_TOO_LONG_WORDS = 'An objective name is at most 200 characters';
export const NAME_ONE_LINE_WORDS = 'A name is one line';
export const notWordsWords = (field: string): string => `${field} must be words`;
export const projectTakenWords = (name: string): string => `${name} is already one of your projects`;
export const objectiveTakenWords = (project: string, name: string): string => `${project} already holds an objective named ${name}`;
export const PICK_PROJECT_WORDS = 'Pick a project';
export const PROJECT_NOT_FOUND_WORDS = 'No such project in your list';
export const OBJECTIVE_NOT_FOUND_WORDS = 'No such objective in your list';
export const DESCRIPTIONS_BLANK_WORDS = 'Type at least one description, one per line';
export const DESCRIPTIONS_TOO_MANY_WORDS = 'At most 100 descriptions at once';
export const descriptionTooLongWords = (line: number): string => `Description ${line} is over 500 characters`;
export const OBJECTIVE_STATUS_UNKNOWN_WORDS = 'Pick Open or Parked';

// ─── the audit rows (no name and no line: an id, a status, a length and a sha256) ──

const descriptionCountWords = (n: number): string => `${n} ${n === 1 ? 'description' : 'descriptions'}`;
export const PROJECT_ADDED_WORDS = 'Added a project to the work log';
export const kickedOffWords = (n: number): string => `Kicked off an objective with ${descriptionCountWords(n)}`;
export const descriptionsAddedWords = (n: number): string => `Added ${descriptionCountWords(n)} to an objective`;
export const objectiveStatusSetWords = (from: ObjectiveStatus, to: ObjectiveStatus): string => `Set an objective from ${objectiveStatusWords(from)} to ${objectiveStatusWords(to)}`;
