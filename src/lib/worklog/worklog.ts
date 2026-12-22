/**
 * WORKLOG-01b (Alex, 2026-12-22) — THE WORK LOG'S RULES, here and only here.
 *
 * Tasks is the work log, filled by hand: an account types a task's name — starting with its key — pastes the idea it gave
 * Claude, the prompt Claude wrote and what Claude Code sent back, and picks the status. The three routes under
 * src/app/api/worklog write and read it through these rules, and nothing else holds one:
 *   · THE KEY — a typed task's key is its name's first word, up to its first colon or space, in the task-key shape and at
 *     most 48 characters; its title is the whole name, trimmed, at most 500 characters. '#N' and 'day-YYYY-MM-DD' stay
 *     GitHub's: a name never makes one.
 *   · THE TEXTS — Claude Idea Input keeps 'ask' facts, Claude Idea Output Prompt 'prompt', CC Output 'report'. A text is
 *     never blank and at most 100,000 characters, and is kept exactly as given.
 *   · THE REF — a text's ref is 'text:' and the sha256 of its task's key, its kind and the text (textRefOf). Every writer
 *     of a text uses it: these routes now, the hookups and the history import after them.
 *   · TYPED OR HOOKED UP — a task holding a fact from GitHub, Claude Code or the history import is hooked up, and its
 *     status is theirs to set; a task of 'hand' facts alone is typed, and its status is picked by hand.
 *   · THE ROWS — what the table reads: first lines, cut at 200 characters with a flag, never a whole text; and one task's
 *     texts whole, by column, in time order.
 * Pure but for readBody, which reads the request's own body and nothing else: no database, no clock (each instant is handed
 * in), no console. The words are src/lib/worklog/worklogWords.ts.
 */
import { createHash } from 'crypto';
import { BODY_NOT_JSON_WORDS } from '@/lib/operations/stopRecord';
import {
  BODY_TOO_LARGE_WORDS, COLUMN_UNKNOWN_WORDS, HOOKED_UP_STATUS_WORDS, KEY_TOO_LONG_WORDS, NAME_KEY_WORDS, NAME_TOO_LONG_WORDS, STATUS_UNKNOWN_WORDS, TEXT_COLUMNS,
  isTextColumn, isWorkStatus, textBlankWords, textNotWordsWords, textTooLongWords, type TextColumn, type WorkStatus,
} from './worklogWords';

// ─── the limits ──────────────────────────────────────────────────────────────

/** A typed task's key: the migration's task-key shape (work_log_tasks_key_shape, its first alternative). */
export const TASK_KEY_SHAPE = /^[A-Z][A-Za-z0-9]*(-[A-Za-z0-9]+)+$/;
/** Every key a task of the log can hold — work_log_tasks_key_shape whole: a task key, '#N' or 'day-YYYY-MM-DD'. */
export const ANY_KEY_SHAPE = /^([A-Z][A-Za-z0-9]*(-[A-Za-z0-9]+)+|#[1-9][0-9]{0,6}|day-[0-9]{4}-[0-9]{2}-[0-9]{2})$/;
/** work_log_tasks.key is VARCHAR(48); title VARCHAR(500); a text at most 100,000 characters (work_log_events_text_100000). */
export const KEY_MAX = 48;
export const TITLE_MAX = 500;
export const TEXT_MAX = 100_000;
/** A write's body: at most 1 MiB, refused 413 before it is parsed. */
export const BODY_MAX_BYTES = 1024 * 1024;
/** A first line, as the table's cells read it: at most 200 characters. */
export const FIRST_LINE_MAX = 200;

/** The nine kinds of fact (work_log_events_kind_known) and the four sources (work_log_events_source_known, WORKLOG-01b). */
export const FACT_KINDS = ['ask', 'prompt', 'report', 'stop', 'commit', 'pr_opened', 'pr_merged', 'pr_closed', 'live'] as const;
export type FactKind = (typeof FACT_KINDS)[number];
export const SOURCES = ['github', 'claude', 'import', 'hand'] as const;
export type Source = (typeof SOURCES)[number];
/** The sources of a hookup: a task holding a fact from one of these is hooked up. */
export const HOOKUP_SOURCES: readonly Source[] = ['github', 'claude', 'import'];
/** A fact typed or pasted in by the account itself. */
export const HAND_SOURCE: Source = 'hand';

/** A refusal, by the field it names. */
export interface Refusal {
  readonly ok: false;
  readonly field: string;
  readonly words: string;
}
const refuse = (field: string, words: string): Refusal => ({ ok: false, field, words });

/** Thrown by name: a kind that is none of the nine. */
function knownKind(kind: string): FactKind {
  if (!(FACT_KINDS as readonly string[]).includes(kind)) throw new Error(`worklog: no kind ${JSON.stringify(kind)}`);
  return kind as FactKind;
}

/** A status as the log holds it — thrown by name for one that is none of the nine. */
export function storedStatusOf(status: string): WorkStatus {
  if (!isWorkStatus(status)) throw new Error(`worklog: no status ${JSON.stringify(status)}`);
  return status;
}

// ─── the key ─────────────────────────────────────────────────────────────────

/** A typed task's name → its key and its title, or the refusal in its words. */
export function taskNameOf(value: unknown): { readonly ok: true; readonly key: string; readonly title: string } | Refusal {
  if (typeof value !== 'string') return refuse('name', NAME_KEY_WORDS);
  const title = value.trim();
  const key = title.split(/[:\s]/, 1)[0];
  if (!TASK_KEY_SHAPE.test(key)) return refuse('name', NAME_KEY_WORDS);
  if (key.length > KEY_MAX) return refuse('name', KEY_TOO_LONG_WORDS);
  if (Array.from(title).length > TITLE_MAX) return refuse('name', NAME_TOO_LONG_WORDS);
  return { ok: true, key, title };
}

// ─── the texts ───────────────────────────────────────────────────────────────

/** The kind of fact each text column keeps. */
export const TEXT_KIND_OF = { input: 'ask', prompt: 'prompt', output: 'report' } as const satisfies Record<TextColumn, FactKind>;
export type TextKind = (typeof TEXT_KIND_OF)[TextColumn];
/** The three kinds the text columns keep, in the columns' order. */
export const TEXT_KINDS: readonly TextKind[] = TEXT_COLUMNS.map((c) => TEXT_KIND_OF[c]);

/** A text column's kind — thrown by name for a column that is none of the three. */
export function kindOfColumn(column: string): TextKind {
  if (!isTextColumn(column)) throw new Error(`worklog: no text column ${JSON.stringify(column)}`);
  return TEXT_KIND_OF[column];
}

/** The column a kind of fact is shown in — null for a kind no text column keeps; thrown by name for an unknown kind. */
export function columnOfKind(kind: string): TextColumn | null {
  const known = knownKind(kind);
  return TEXT_COLUMNS.find((c) => TEXT_KIND_OF[c] === known) ?? null;
}

/** A column named by a write → the column, or the refusal. */
export function columnOf(value: unknown): { readonly ok: true; readonly column: TextColumn } | Refusal {
  return isTextColumn(value) ? { ok: true, column: value } : refuse('column', COLUMN_UNKNOWN_WORDS);
}

/** A text given for a column → the text exactly as given, or the refusal by its column: never blank, at most 100,000 characters. */
export function textOf(column: TextColumn, value: unknown): { readonly ok: true; readonly text: string } | Refusal {
  if (typeof value !== 'string') return refuse(column, textNotWordsWords(column));
  if (value.trim() === '') return refuse(column, textBlankWords(column));
  if (Array.from(value).length > TEXT_MAX) return refuse(column, textTooLongWords(column));
  return { ok: true, text: value };
}

/** A text's ref: 'text:' and the lowercase sha256 hex of its task's key, a newline, its kind, a newline and the text. */
export function textRefOf(key: string, kind: string, text: string): string {
  return `text:${createHash('sha256').update(`${key}\n${knownKind(kind)}\n${text}`, 'utf8').digest('hex')}`;
}

// ─── typed or hooked up; the status ──────────────────────────────────────────

/** Hooked up: the task holds a fact from GitHub, Claude Code or the history import. Thrown by name for an unknown source. */
export function isHookedUp(facts: readonly { readonly source: string }[]): boolean {
  for (const f of facts) if (!(SOURCES as readonly string[]).includes(f.source)) throw new Error(`worklog: no source ${JSON.stringify(f.source)}`);
  return facts.some((f) => HOOKUP_SOURCES.includes(f.source as Source));
}

/** A status named by a write → the status, or the refusal. */
export function statusOf(value: unknown): { readonly ok: true; readonly status: WorkStatus } | Refusal {
  return isWorkStatus(value) ? { ok: true, status: value } : refuse('status', STATUS_UNKNOWN_WORDS);
}

/** A status picked by hand for a task with these facts: a typed task's is set; a hooked-up task's is refused. */
export function statusPickOf(facts: readonly { readonly source: string }[], status: WorkStatus): { readonly ok: true; readonly status: WorkStatus } | Refusal {
  return isHookedUp(facts) ? refuse('status', HOOKED_UP_STATUS_WORDS) : { ok: true, status };
}

// ─── the body ────────────────────────────────────────────────────────────────

export type BodyRead = { readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly status: 400 | 413; readonly words: string };
const NOT_JSON: BodyRead = { ok: false, status: 400, words: BODY_NOT_JSON_WORDS };

/** A body's raw bytes as sent, or its 413 in the words its reader was handed. */
export type BytesRead = { readonly ok: true; readonly bytes: Uint8Array } | { readonly ok: false; readonly status: 413; readonly words: string };

/** The request declares a body over the cap — by its Content-Length, before a byte of it is read. */
export function declaresOver(request: Request, cap: number): boolean {
  const declared = request.headers.get('content-length');
  return declared !== null && /^\d+$/.test(declared.trim()) && Number(declared.trim()) > cap;
}

/**
 * A body's raw bytes, read from the request's own stream — the one reader of a body, its cap and its 413 words handed in
 * (WORKLOG-01c, 2026-12-22: readBody's own, shared with GitHub's route, whose signature is over these bytes as sent): over
 * the cap → 413 by the length it declares, or by the bytes as they come — the read stops there.
 */
export async function readBytes(request: Request, cap: number, tooLarge: string): Promise<BytesRead> {
  if (declaresOver(request, cap)) return { ok: false, status: 413, words: tooLarge };
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  if (request.body !== null) {
    const reader = request.body.getReader();
    for (;;) {
      const read = await reader.read();
      if (read.done) break;
      bytes += read.value.byteLength;
      if (bytes > cap) {
        await reader.cancel();
        return { ok: false, status: 413, words: tooLarge };
      }
      chunks.push(read.value);
    }
  }
  const whole = new Uint8Array(bytes);
  let at = 0;
  for (const chunk of chunks) {
    whole.set(chunk, at);
    at += chunk.byteLength;
  }
  return { ok: true, bytes: whole };
}

/** Bytes read as JSON: not UTF-8, or not JSON → 400 in BODY_NOT_JSON_WORDS. */
export function jsonOf(bytes: Uint8Array): BodyRead {
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return NOT_JSON;
  }
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return NOT_JSON;
  }
}

/**
 * A write's body, read from the request's own stream: over 1 MiB → 413 before it is parsed (by the length it declares, or
 * by the bytes as they come — the read stops there); not UTF-8, or not JSON → 400 in BODY_NOT_JSON_WORDS.
 */
export async function readBody(request: Request): Promise<BodyRead> {
  const read = await readBytes(request, BODY_MAX_BYTES, BODY_TOO_LARGE_WORDS);
  return read.ok ? jsonOf(read.bytes) : read;
}

/** A body's fields: a JSON object's own, else none — so each field is then refused by its name. */
export const fieldsOf = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

/** The first field a body holds beyond those named, or null. */
export const strayFieldOf = (fields: Record<string, unknown>, named: readonly string[]): string | null => Object.keys(fields).find((f) => !named.includes(f)) ?? null;

// ─── the faults ──────────────────────────────────────────────────────────────

/**
 * A fault in a work-log route, told by its name and its code alone. A database refusal's message can carry the row it
 * refused, and the row a text — so a route hands failClosedResponse this, never the error itself: no text is logged.
 */
export function faultOf(error: unknown): Error {
  const name = error instanceof Error ? error.name : typeof error;
  const code = typeof error === 'object' && error !== null && typeof (error as { code?: unknown }).code === 'string' ? (error as { code: string }).code : null;
  const fault = new Error(`${name}${code === null ? '' : ` ${code}`} — its message is not logged: it can carry a text`);
  fault.name = 'WorkLogFault';
  return code === null ? fault : Object.assign(fault, { code });
}

// ─── the rows the table reads ────────────────────────────────────────────────

/** A text's first non-blank line, trimmed, cut at 200 characters — `cut` says it was. */
export interface FirstLine {
  readonly line: string;
  readonly cut: boolean;
}

/** A text's first line — thrown when it has none: a text is never blank. */
export function firstLineOf(text: string): FirstLine {
  const line = text.split(/\r\n|\r|\n/).map((l) => l.trim()).find((l) => l !== '');
  if (line === undefined) throw new Error('worklog: a text with no line that is not blank');
  const characters = Array.from(line);
  return characters.length > FIRST_LINE_MAX ? { line: characters.slice(0, FIRST_LINE_MAX).join(''), cut: true } : { line, cut: false };
}

/** A fact as the log's read selects it: no branch, no sha. */
export interface FactRead {
  readonly kind: string;
  readonly source: string;
  readonly at: Date;
  readonly text: string | null;
  readonly pr_number: number | null;
}

/** A task as the log's read selects it, its facts in time order. */
export interface TaskRead {
  readonly key: string;
  readonly title: string;
  readonly status: string;
  readonly first_at: Date;
  readonly last_at: Date;
  readonly events: readonly FactRead[];
}

/** A row of the work log, as GET /api/worklog answers it: no whole text, no branch, no sha. */
export interface WorkLogRow {
  readonly key: string;
  readonly title: string;
  readonly status: WorkStatus;
  /** Hooked up (its status set by GitHub and Claude Code), or typed (picked by hand). */
  readonly hookedUp: boolean;
  readonly firstAt: string;
  readonly lastAt: string;
  /** Each text column's texts, as first lines, in time order. */
  readonly texts: Readonly<Record<TextColumn, readonly FirstLine[]>>;
  /** The PR numbers its facts name, each once, ascending. */
  readonly prs: readonly number[];
  /** How many commits it holds. */
  readonly commits: number;
}

/** A task and its facts → its row. Thrown by name for an unknown status, kind or source, and for a text kind with no text. */
export function logRowOf(task: TaskRead): WorkLogRow {
  const texts: Record<TextColumn, FirstLine[]> = { input: [], prompt: [], output: [] };
  const prs = new Set<number>();
  let commits = 0;
  for (const fact of task.events) {
    const column = columnOfKind(fact.kind);
    if (column !== null) {
      if (fact.text === null) throw new Error(`worklog: ${task.key} holds a ${fact.kind} with no text`);
      texts[column].push(firstLineOf(fact.text));
    }
    if (fact.kind === 'commit') commits += 1;
    if (fact.pr_number !== null) prs.add(fact.pr_number);
  }
  return {
    key: task.key,
    title: task.title,
    status: storedStatusOf(task.status),
    hookedUp: isHookedUp(task.events),
    firstAt: task.first_at.toISOString(),
    lastAt: task.last_at.toISOString(),
    texts,
    prs: [...prs].sort((a, b) => a - b),
    commits,
  };
}

/** A text kept whole, with its instant. */
export interface WorkLogText {
  readonly at: string;
  readonly text: string;
}

/** One task's texts whole, as GET /api/worklog/[key] answers them: by column, in time order. */
export interface WorkLogTexts {
  readonly key: string;
  readonly texts: Readonly<Record<TextColumn, readonly WorkLogText[]>>;
}

/** A task's text facts, in time order → its texts whole, by column. Thrown by name for a fact no text column keeps: the read selects the three kinds alone. */
export function logTextsOf(key: string, facts: readonly Pick<FactRead, 'kind' | 'at' | 'text'>[]): WorkLogTexts {
  const texts: Record<TextColumn, WorkLogText[]> = { input: [], prompt: [], output: [] };
  for (const fact of facts) {
    const column = columnOfKind(fact.kind);
    if (column === null) throw new Error(`worklog: ${key}'s texts hold a ${fact.kind} — no text column keeps one`);
    if (fact.text === null) throw new Error(`worklog: ${key} holds a ${fact.kind} with no text`);
    texts[column].push({ at: fact.at.toISOString(), text: fact.text });
  }
  return { key, texts };
}
