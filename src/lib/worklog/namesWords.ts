/**
 * OBJECTIVES-01c (Alex, 2026-12-25) — THE WORDS OF RENAMING AND DELETING A NAME, here and only here.
 *
 * A name is a project's, an objective's or a description's own words. One panel over the two tables
 * (src/components/worklog/NamesPanel.tsx) changes a name or deletes it, and one route
 * (src/app/api/worklog/names/[level]/[id]/route.ts) writes what it asks. What the two say is here, typed once: the three
 * levels and their groups, the chip, the pick, the question a delete asks, what came of a write, the refusals and the audit
 * rows' words. What was said before this step is read where it stands — a name that is not there, a name already taken
 * (src/lib/worklog/objectivesWords.ts, src/lib/worklog/lineTasksWords.ts), a write that runs (src/lib/worklog/worklogWords.ts).
 * Pure and safe in the browser: it imports how a pick says an objective (objectivePickWords) and nothing else. The rules are
 * src/lib/worklog/names.ts.
 */
import { objectivePickWords } from './objectivesWords';

// ─── the levels ──────────────────────────────────────────────────────────────

/** The three levels that carry a name, coarse to fine, each with its group in the pick. */
export const NAME_GROUP_WORDS = {
  project: 'Projects',
  objective: 'Objectives',
  description: 'Descriptions',
} as const;
export type NamedLevel = keyof typeof NAME_GROUP_WORDS;
export const NAMED_LEVELS = Object.keys(NAME_GROUP_WORDS) as NamedLevel[];
/** A level as an address gives it: own keys alone — '__proto__' is none. */
export const isNamedLevel = (value: unknown): value is NamedLevel => typeof value === 'string' && Object.hasOwn(NAME_GROUP_WORDS, value);

// ─── the panel ───────────────────────────────────────────────────────────────

/** The chip that opens it, and its title. */
export const NAMES_CHIP_WORDS = 'rename or delete';
export const NAMES_TITLE = 'Rename or delete a name';
/** The pick's first option, shut: nothing chosen yet. */
export const CHOOSE_NAME_WORDS = 'choose a name';
/** The box that holds the picked name's words, as a screen reader says it. */
export const NAME_BOX_WORDS = 'The name';
export const SAVE_NAME_WORDS = 'save the name';
export const DELETE_NAME_WORDS = 'delete';
export const CLOSE_NAMES_WORDS = 'close';
export const YES_DELETE_WORDS = 'yes, delete it';
export const KEEP_NAME_WORDS = 'keep it';
/** What came of a write. */
export const NAME_SAVED_WORDS = 'Saved.';
export const NAME_DELETED_WORDS = 'Deleted.';

/** A description's own words in the pick: at most this many characters, then an ellipsis. */
export const DESCRIPTION_PICK_MAX = 80;
/** A description in the pick: its project, its objective, then its number and its words — cut at DESCRIPTION_PICK_MAX, a character counted once however many bytes it takes. */
export function descriptionPickWords(project: string, objective: string, no: number, text: string): string {
  const characters = Array.from(text);
  const words = characters.length > DESCRIPTION_PICK_MAX ? `${characters.slice(0, DESCRIPTION_PICK_MAX).join('')}…` : text;
  return objectivePickWords(objectivePickWords(project, objective), `${no}. ${words}`);
}

// ─── what a name holds, and the question a delete asks ───────────────────────

/** What a name holds: the objectives and the descriptions under it, and the tasks on those descriptions, each task once. */
export interface NameHolds {
  readonly objectives: number;
  readonly descriptions: number;
  readonly tasks: number;
}
export type NameCount = keyof NameHolds;
/** The counts each level's question tells, in order — and the ones its delete carries. */
export const NAME_COUNTS: Readonly<Record<NamedLevel, readonly NameCount[]>> = {
  project: ['objectives', 'descriptions', 'tasks'],
  objective: ['descriptions', 'tasks'],
  description: ['tasks'],
};

const objectiveCountWords = (n: number): string => `${n} ${n === 1 ? 'objective' : 'objectives'}`;
const descriptionCountWords = (n: number): string => `${n} ${n === 1 ? 'description' : 'descriptions'}`;

/** What goes with a name, by its level: a sentence, or none — nothing goes with a description. */
const GOES_WITH_WORDS: Readonly<Record<NamedLevel, (holds: NameHolds) => readonly string[]>> = {
  project: ({ objectives, descriptions }) => [objectives === 0 ? 'It holds no objective.' : `Its ${objectiveCountWords(objectives)} and ${descriptionCountWords(descriptions)} go with it.`],
  objective: ({ descriptions }) => [descriptions === 0 ? 'It holds no description.' : `Its ${descriptionCountWords(descriptions)} ${descriptions === 1 ? 'goes' : 'go'} with it.`],
  description: () => [],
};
/** What stays: the tasks on its lines, when it holds one. */
const staysWords = (tasks: number): readonly string[] => (tasks === 0 ? [] : [tasks === 1 ? 'Its 1 task stays in your work log.' : `Its ${tasks} tasks stay in your work log.`]);

/** The question a delete asks, its sentences joined by a space: the name as the pick says it, what goes with it, what stays, and that nothing brings it back. */
export const deleteQuestionWords = (level: NamedLevel, pick: string, holds: NameHolds): string =>
  [`Delete ${pick}?`, ...GOES_WITH_WORDS[level](holds), ...staysWords(holds.tasks), "This can't be undone."].join(' ');

// ─── the refusals ────────────────────────────────────────────────────────────

export const NAME_LEVEL_UNKNOWN_WORDS = 'A name is a project, an objective or a description';
export const DESCRIPTION_BLANK_WORDS = 'Type the description';
export const DESCRIPTION_ONE_LINE_WORDS = 'A description is one line';
export const DESCRIPTION_TOO_LONG_WORDS = 'A description is at most 500 characters';
/** A delete that does not carry a count its question told. */
export const HOLDS_UNTOLD_WORDS = 'Say what it holds, as the question told it';
/** What the name holds is not what the question told, or another write reached it first: nothing is kept. */
export const CHANGED_MEANWHILE_WORDS = 'It has changed meanwhile — look again, then press once more';

// ─── the audit rows (no name and no line: ids, a status, numbers, task keys, a length and a sha256) ──

export const RENAMED_WORDS: Readonly<Record<NamedLevel, string>> = {
  project: 'Renamed a project',
  objective: 'Renamed an objective',
  description: 'Reworded a description',
};
/** A delete's, by its level: what went with the name, counted. */
export const DELETED_WORDS: Readonly<Record<NamedLevel, (holds: NameHolds) => string>> = {
  project: ({ objectives, descriptions }) => `Deleted a project with ${objectiveCountWords(objectives)} and ${descriptionCountWords(descriptions)}`,
  objective: ({ descriptions }) => `Deleted an objective with ${descriptionCountWords(descriptions)}`,
  description: () => 'Deleted a description',
};
