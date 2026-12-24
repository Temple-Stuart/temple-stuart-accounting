/**
 * OBJECTIVES-01a (Alex, 2026-12-24) — THE THREE LEVELS' RULES, here and only here.
 *
 * Tasks is kicked off by an objective: a project, an objective under it, and the objective's descriptions, one line each —
 * typed by hand. The four routes under src/app/api/worklog/projects and src/app/api/worklog/objectives write and read them
 * through these rules, and nothing else holds one:
 *   · A NAME — a project's or an objective's: trimmed, never blank, one line, at most 80 (a project) or 200 (an objective)
 *     characters.
 *   · THE DESCRIPTIONS — typed one per line: each line trimmed, a blank line skipped; at least one, at most 100 at once,
 *     each at most 500 characters.
 *   · AN ID — a lower-case uuid; a project is picked by its id.
 *   · THE STATUS — 'open' or 'parked'.
 *   · A FINGERPRINT — what an audit row keeps of a name or a line: its length and its sha256, never its words.
 *   · THE ANSWER — from one read of the tree to what the two tables read, in their orders.
 * Pure: no database, no clock, no console. It reads node's crypto, so the table imports its TYPES alone. The words are
 * src/lib/worklog/objectivesWords.ts; a refusal is the work log's own (src/lib/worklog/worklog.ts Refusal).
 */
import { createHash } from 'crypto';
import type { Refusal } from './worklog';
import {
  DESCRIPTIONS_BLANK_WORDS, DESCRIPTIONS_TOO_MANY_WORDS, NAME_ONE_LINE_WORDS, OBJECTIVE_NAME_BLANK_WORDS, OBJECTIVE_NAME_TOO_LONG_WORDS, OBJECTIVE_STATUS_UNKNOWN_WORDS,
  PICK_PROJECT_WORDS, PROJECT_NAME_BLANK_WORDS, PROJECT_NAME_TOO_LONG_WORDS, descriptionTooLongWords, isObjectiveStatus, notWordsWords, type ObjectiveStatus,
} from './objectivesWords';

// ─── the limits ──────────────────────────────────────────────────────────────

/** work_log_projects.name is VARCHAR(80); work_log_objectives.name VARCHAR(200); work_log_descriptions.text VARCHAR(500). */
export const PROJECT_NAME_MAX = 80;
export const OBJECTIVE_NAME_MAX = 200;
export const DESCRIPTION_MAX = 500;
/** The descriptions one write takes. */
export const DESCRIPTIONS_AT_ONCE_MAX = 100;

/** How many characters a text holds — a character counted once, however many bytes it takes. */
export const charactersOf = (text: string): number => Array.from(text).length;

const refuse = (field: string, words: string): Refusal => ({ ok: false, field, words });

// ─── a name ──────────────────────────────────────────────────────────────────

/** The two levels that carry a name: each its field, its length and its words. */
const NAME_LEVELS = {
  project: { field: 'name', max: PROJECT_NAME_MAX, blank: PROJECT_NAME_BLANK_WORDS, tooLong: PROJECT_NAME_TOO_LONG_WORDS },
  objective: { field: 'objective', max: OBJECTIVE_NAME_MAX, blank: OBJECTIVE_NAME_BLANK_WORDS, tooLong: OBJECTIVE_NAME_TOO_LONG_WORDS },
} as const;
export type NameLevel = keyof typeof NAME_LEVELS;

/** A name given for a project or an objective → the name trimmed, or the refusal in its words. */
export function nameOf(level: NameLevel, value: unknown): { readonly ok: true; readonly name: string } | Refusal {
  const { field, max, blank, tooLong } = NAME_LEVELS[level];
  if (value === undefined) return refuse(field, blank);
  if (typeof value !== 'string') return refuse(field, notWordsWords(field));
  const name = value.trim();
  if (name === '') return refuse(field, blank);
  if (/[\n\r]/.test(name)) return refuse(field, NAME_ONE_LINE_WORDS);
  if (charactersOf(name) > max) return refuse(field, tooLong);
  return { ok: true, name };
}

// ─── the descriptions ────────────────────────────────────────────────────────

/** The descriptions typed, one per line → the lines kept (each trimmed, a blank one skipped), or the refusal. */
export function descriptionsOf(value: unknown): { readonly ok: true; readonly lines: readonly string[] } | Refusal {
  const field = 'descriptions';
  if (value === undefined) return refuse(field, DESCRIPTIONS_BLANK_WORDS);
  if (typeof value !== 'string') return refuse(field, notWordsWords(field));
  const lines = value.split(/\r\n|\n|\r/).map((l) => l.trim()).filter((l) => l !== '');
  if (lines.length === 0) return refuse(field, DESCRIPTIONS_BLANK_WORDS);
  if (lines.length > DESCRIPTIONS_AT_ONCE_MAX) return refuse(field, DESCRIPTIONS_TOO_MANY_WORDS);
  const long = lines.findIndex((l) => charactersOf(l) > DESCRIPTION_MAX);
  if (long >= 0) return refuse(field, descriptionTooLongWords(long + 1));
  return { ok: true, lines };
}

// ─── an id, a pick, the status ───────────────────────────────────────────────

/** An id: a lower-case uuid, 8-4-4-4-12 hex. */
export const ID_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isId = (value: unknown): value is string => typeof value === 'string' && ID_SHAPE.test(value);

/** The project picked for a new objective → its id, or the refusal. */
export function projectPickOf(value: unknown): { readonly ok: true; readonly id: string } | Refusal {
  return isId(value) ? { ok: true, id: value } : refuse('project', PICK_PROJECT_WORDS);
}

/** A status named by a write → the status, or the refusal. */
export function objectiveStatusOf(value: unknown): { readonly ok: true; readonly status: ObjectiveStatus } | Refusal {
  return isObjectiveStatus(value) ? { ok: true, status: value } : refuse('status', OBJECTIVE_STATUS_UNKNOWN_WORDS);
}

/** A status as the database holds it — thrown by name for one that is neither: never drawn. */
export function storedObjectiveStatusOf(status: string): ObjectiveStatus {
  if (!isObjectiveStatus(status)) throw new Error(`objectives: no status ${JSON.stringify(status)}`);
  return status;
}

// ─── a fingerprint ───────────────────────────────────────────────────────────

/** What an audit row keeps of a name or a line: its length in characters and the sha256 of its UTF-8 text, in hex. Never the words. */
export interface Fingerprint {
  readonly length: number;
  readonly sha256: string;
}
export const fingerprintOf = (text: string): Fingerprint => ({ length: charactersOf(text), sha256: createHash('sha256').update(text, 'utf8').digest('hex') });

// ─── the answer the tables read ──────────────────────────────────────────────

/** A project as the one read selects it: its objectives, each with its descriptions. */
export interface ProjectRead {
  readonly id: string;
  readonly name: string;
  readonly objectives: readonly {
    readonly id: string;
    readonly name: string;
    readonly status: string;
    readonly created_at: Date;
    readonly updated_at: Date;
    readonly descriptions: readonly { readonly id: string; readonly no: number; readonly text: string }[];
  }[];
}

/** A project, as a pick lists it. */
export interface ProjectRow {
  readonly id: string;
  readonly name: string;
}
/** A row of the Objectives table. */
export interface ObjectiveRow {
  readonly id: string;
  readonly projectId: string;
  readonly project: string;
  readonly name: string;
  readonly status: ObjectiveStatus;
  readonly firstAt: string;
  readonly lastAt: string;
  /** How many lines it holds. */
  readonly descriptions: number;
}
/** A row of the Descriptions table. */
export interface DescriptionRow {
  readonly id: string;
  readonly objectiveId: string;
  readonly project: string;
  readonly objective: string;
  readonly no: number;
  readonly text: string;
}
/** What GET /api/worklog/objectives answers. */
export interface ObjectivesAnswer {
  readonly projects: readonly ProjectRow[];
  readonly objectives: readonly ObjectiveRow[];
  readonly descriptions: readonly DescriptionRow[];
}

/** Two names compared as a reader would — case and accents aside, digits as numbers — a tie broken by the plain string compare. */
export function compareNames(a: string, b: string): number {
  const read = a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true });
  if (read !== 0) return read;
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * One read of the tree → what the tables read: the projects by name; the objectives newest change first, a tie by project
 * then by name; the descriptions in their objectives' order, each by its number. Thrown by name for a stored status that
 * is neither.
 */
export function objectivesAnswerOf(projects: readonly ProjectRead[]): ObjectivesAnswer {
  const ranked = projects
    .flatMap((p) => p.objectives.map((o) => ({ project: p, objective: o })))
    .sort((a, b) => b.objective.updated_at.getTime() - a.objective.updated_at.getTime() || compareNames(a.project.name, b.project.name) || compareNames(a.objective.name, b.objective.name));
  return {
    projects: projects.map((p) => ({ id: p.id, name: p.name })).sort((a, b) => compareNames(a.name, b.name)),
    objectives: ranked.map(({ project, objective }) => ({
      id: objective.id,
      projectId: project.id,
      project: project.name,
      name: objective.name,
      status: storedObjectiveStatusOf(objective.status),
      firstAt: objective.created_at.toISOString(),
      lastAt: objective.updated_at.toISOString(),
      descriptions: objective.descriptions.length,
    })),
    descriptions: ranked.flatMap(({ project, objective }) =>
      [...objective.descriptions].sort((a, b) => a.no - b.no).map((d) => ({ id: d.id, objectiveId: objective.id, project: project.name, objective: objective.name, no: d.no, text: d.text }))),
  };
}
