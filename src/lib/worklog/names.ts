/**
 * OBJECTIVES-01c (Alex, 2026-12-25) — THE RULES OF RENAMING AND DELETING A NAME, here and only here.
 *
 * A name is a project's, an objective's or a description's own words. The one route that renames and deletes
 * (src/app/api/worklog/names/[level]/[id]/route.ts) reads what it is sent, and tells what it took, through these rules:
 *   · A NEW NAME — by its level, its field `name` at all three. A project's and an objective's is held to the rule it was
 *     first typed under (src/lib/worklog/objectives.ts nameOf); a description's is trimmed, never blank, one line, at most
 *     500 characters.
 *   · THE COUNTS A DELETE CARRIES — what its question told of the name, read from the address: each count of its level
 *     (src/lib/worklog/namesWords.ts NAME_COUNTS) there exactly once, a whole number.
 *   · AS TOLD — every count told is what the name holds now. One that is not: nothing goes.
 *   · WHAT AN AUDIT ROW KEEPS of a line taken away — its id, its number, its length and sha256, and the keys of the tasks
 *     that came off it. Never its words.
 * Pure: no database, no clock, no console. It reads src/lib/worklog/objectives.ts, which reaches node's crypto, so nothing
 * the browser runs imports it. The words are src/lib/worklog/namesWords.ts.
 */
import {
  DESCRIPTION_BLANK_WORDS, DESCRIPTION_ONE_LINE_WORDS, DESCRIPTION_TOO_LONG_WORDS, HOLDS_UNTOLD_WORDS, NAME_COUNTS, type NameCount, type NameHolds, type NamedLevel,
} from './namesWords';
import { DESCRIPTION_MAX, charactersOf, fingerprintOf, nameOf, type Fingerprint } from './objectives';
import { notWordsWords } from './objectivesWords';
import type { Refusal } from './worklog';

const refuse = (field: string, words: string): Refusal => ({ ok: false, field, words });

// ─── a new name ──────────────────────────────────────────────────────────────

/** A rename's one field, at every level. */
export const NAME_FIELD = 'name';

/** The words given for a name, by its level → the words as they are kept, or the refusal: its field is `name` at every level. */
export function newNameOf(level: NamedLevel, value: unknown): { readonly ok: true; readonly name: string } | Refusal {
  if (value !== undefined && typeof value !== 'string') return refuse(NAME_FIELD, notWordsWords(NAME_FIELD));
  if (level !== 'description') {
    const read = nameOf(level, value);
    return read.ok ? read : refuse(NAME_FIELD, read.words);
  }
  if (value === undefined) return refuse(NAME_FIELD, DESCRIPTION_BLANK_WORDS);
  const name = value.trim();
  if (name === '') return refuse(NAME_FIELD, DESCRIPTION_BLANK_WORDS);
  if (/[\n\r]/.test(name)) return refuse(NAME_FIELD, DESCRIPTION_ONE_LINE_WORDS);
  if (charactersOf(name) > DESCRIPTION_MAX) return refuse(NAME_FIELD, DESCRIPTION_TOO_LONG_WORDS);
  return { ok: true, name };
}

// ─── the counts a delete carries ─────────────────────────────────────────────

/** A count as an address carries it: a whole number in digits, no leading zero, at most nine of them. */
const COUNT_SHAPE = /^(?:0|[1-9][0-9]{0,8})$/;

/** What the question told of a name: a number for each count of its level. */
export type NameTold = Readonly<Partial<Record<NameCount, number>>>;

/** A delete's address → what it was told, or the refusal, naming the first count of its level that is not there exactly once as a whole number. */
export function toldOf(level: NamedLevel, address: URLSearchParams): { readonly ok: true; readonly told: NameTold } | Refusal {
  const told: Partial<Record<NameCount, number>> = {};
  for (const count of NAME_COUNTS[level]) {
    const given = address.getAll(count);
    if (given.length !== 1 || !COUNT_SHAPE.test(given[0])) return refuse(count, HOLDS_UNTOLD_WORDS);
    told[count] = Number(given[0]);
  }
  return { ok: true, told };
}

/** What was told is what the name holds now: every count of its level. */
export const isAsTold = (level: NamedLevel, told: NameTold, holds: NameHolds): boolean => NAME_COUNTS[level].every((count) => told[count] === holds[count]);

// ─── the rows a delete reads ─────────────────────────────────────────────────

/** A line, as a delete reads it. */
export interface LineRead {
  readonly id: string;
  readonly no: number;
  readonly text: string;
}
/** A row of a task on a line, as a delete reads it. */
export interface TaskOnLineRead {
  readonly description_id: string;
  readonly task_key: string;
}

/** What a name holds, from the rows under it — a task on two lines is one task. */
export const holdsOf = (objectives: number, descriptions: number, tasks: readonly TaskOnLineRead[]): NameHolds => ({ objectives, descriptions, tasks: new Set(tasks.map((t) => t.task_key)).size });

/** What an audit row keeps of a line taken away: its id, its number, its length and sha256, and the keys of the tasks that came off it. */
export interface LineTaken extends Fingerprint {
  readonly id: string;
  readonly no: number;
  readonly tasks: readonly string[];
}
/** A line taken away and the rows of tasks read with it → what an audit row keeps of it, its own tasks' keys sorted. */
export const lineTakenOf = (line: LineRead, tasks: readonly TaskOnLineRead[]): LineTaken => ({
  id: line.id,
  no: line.no,
  ...fingerprintOf(line.text),
  tasks: tasks.filter((t) => t.description_id === line.id).map((t) => t.task_key).sort(),
});
/** Every line taken away, by its number. */
export const linesTakenOf = (lines: readonly LineRead[], tasks: readonly TaskOnLineRead[]): LineTaken[] => [...lines].sort((a, b) => a.no - b.no).map((line) => lineTakenOf(line, tasks));
