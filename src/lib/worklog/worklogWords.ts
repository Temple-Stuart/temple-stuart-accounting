/**
 * WORKLOG-01b (Alex, 2026-12-22) — THE WORK LOG'S WORDS, here and only here.
 *
 * Tasks is the work log: one table in the Time tab's style (src/components/worklog/WorkLogTable.tsx). Every word it says is
 * here — its title, its eight column heads in order, its chips, the nine status words, its refusals, its commits cell and
 * its days — and the three routes under src/app/api/worklog answer in these words too. Pure and safe in the browser: no
 * database, no hash, no clock. A day is told in the viewer's own time zone, handed in (src/lib/time.ts instantToZoned).
 * The rules are src/lib/worklog/worklog.ts.
 * WORKLOG-01c (Alex, 2026-12-22): and every word of connect GitHub — the chip and its panel, the account's two routes
 * (src/app/api/worklog/github) and GitHub's own (src/app/api/webhooks/github/[hook]); its rules are src/lib/worklog/github.ts.
 */
import { BLANK } from '@/lib/table/words';
import { instantToZoned } from '@/lib/time';

// ─── the table ───────────────────────────────────────────────────────────────

/** The table's title, over its controls. */
export const WORKLOG_TITLE = 'Work log';

/** The eight columns, in order: each its key and the words of its head. */
export const WORKLOG_COLUMNS = [
  { key: 'start', label: 'Start Date' },
  { key: 'end', label: 'End Date' },
  { key: 'name', label: 'Task Name' },
  { key: 'input', label: 'Claude Idea Input' },
  { key: 'prompt', label: 'Claude Idea Output Prompt' },
  { key: 'output', label: 'CC Output' },
  { key: 'commits', label: 'GitHub Commits' },
  { key: 'status', label: 'Status' },
] as const;
export type WorkLogColumnKey = (typeof WORKLOG_COLUMNS)[number]['key'];

/** The three columns that keep texts, in order: what the account gave Claude, the prompt Claude wrote, what Claude Code sent back. */
export const TEXT_COLUMNS = ['input', 'prompt', 'output'] as const;
export type TextColumn = (typeof TEXT_COLUMNS)[number];
export const isTextColumn = (value: unknown): value is TextColumn => typeof value === 'string' && (TEXT_COLUMNS as readonly string[]).includes(value);

/** A column's head — thrown by name for a key that is none of the eight. */
export function columnWords(column: string): string {
  const found = WORKLOG_COLUMNS.find((c) => c.key === column);
  if (found === undefined) throw new Error(`worklogWords: no column ${JSON.stringify(column)}`);
  return found.label;
}

// ─── the status ──────────────────────────────────────────────────────────────

/** The nine statuses, in the migration's order (work_log_tasks_status_known), each with its words. */
export const WORK_STATUS_WORDS = {
  asked: 'Asked',
  prompt_handed: 'Prompt handed',
  building: 'Building',
  stopped: 'Stopped',
  reported: 'Reported',
  pr_open: 'PR open',
  merged: 'Merged',
  live: 'Live',
  closed: 'Closed',
} as const;
export type WorkStatus = keyof typeof WORK_STATUS_WORDS;
export const WORK_STATUSES = Object.keys(WORK_STATUS_WORDS) as WorkStatus[];
export const isWorkStatus = (value: unknown): value is WorkStatus => typeof value === 'string' && Object.hasOwn(WORK_STATUS_WORDS, value);
/** The status a blank row starts with. */
export const FIRST_STATUS: WorkStatus = 'asked';

/** A status's words — thrown by name for one that is none of the nine. */
export function statusWords(status: string): string {
  if (!isWorkStatus(status)) throw new Error(`worklogWords: no status ${JSON.stringify(status)}`);
  return WORK_STATUS_WORDS[status];
}

// ─── the chips and the states ────────────────────────────────────────────────

export const ADD_TASK_WORDS = '+ task';
export const SAVE_TASK_WORDS = 'save the task';
export const CANCEL_WORDS = 'cancel';
export const SAVE_WORDS = 'save';
export const EMPTY_LOG_WORDS = 'Nothing logged yet.';
export const READING_WORDS = 'Reading your work log…';
export const UNREADABLE_WORDS = 'Your work log could not be read — nothing is shown in its place. Reload the page to try again.';
export const TEXTS_READING_WORDS = 'Reading the texts…';
export const TEXTS_UNREADABLE_WORDS = "This row's texts could not be read.";
export const SAVING_WORDS = 'saving…';
/** A write the server did not answer in words (the network, a fault): said so, never guessed. */
export const WRITE_FAILED_WORDS = 'Not saved — the work log did not answer. Try again.';
/** Under an opened cell, when the column holds no text yet. */
export const NO_TEXT_WORDS = 'No text yet.';

// ─── the refusals ────────────────────────────────────────────────────────────

/** A name that does not start with a task key — a blank one too. */
export const NAME_KEY_WORDS = 'Start the task name with its key, like PLAN-01: …';
export const KEY_TOO_LONG_WORDS = 'A task key is at most 48 characters';
export const NAME_TOO_LONG_WORDS = 'A task name is at most 500 characters';
export const keyTakenWords = (key: string): string => `${key} is already in your log — open its row to paste more`;
export const TEXT_KEPT_WORDS = 'That text is already in this row';
export const HOOKED_UP_STATUS_WORDS = "GitHub and Claude Code set this row's status";
export const STATUS_UNKNOWN_WORDS = 'Pick a status from the list';
export const COLUMN_UNKNOWN_WORDS = 'Pick a column: Claude Idea Input, Claude Idea Output Prompt or CC Output';
export const textNotWordsWords = (column: TextColumn): string => `${columnWords(column)} must be words`;
export const textBlankWords = (column: TextColumn): string => `${columnWords(column)} is blank`;
export const textTooLongWords = (column: TextColumn): string => `${columnWords(column)} is over 100,000 characters`;
export const unknownFieldWords = (field: string): string => `${field} is not a field here`;
export const BODY_TOO_LARGE_WORDS = 'The request is over 1 MiB';
export const TASK_NOT_FOUND_WORDS = 'No such task in your log';

// ─── the cells ───────────────────────────────────────────────────────────────

/** The commits cell: each PR as '#N', then 'k commits' ('1 commit'), joined ' · '; — when there is neither. */
export function commitsCellWords(prs: readonly number[], commits: number): string {
  const parts = prs.map((n) => `#${n}`);
  if (commits > 0) parts.push(commits === 1 ? '1 commit' : `${commits} commits`);
  return parts.length === 0 ? BLANK : parts.join(' · ');
}

/** An instant's day, YYYY-MM-DD, in the viewer's own time zone. */
export const dayWords = (instant: string, zone: string): string => instantToZoned(new Date(instant), zone).date;

/** An instant as an opened cell names a text's: its day and its time, HH:MM, in the viewer's own time zone. */
export function instantWords(instant: string, zone: string): string {
  const at = instantToZoned(new Date(instant), zone);
  return `${at.date} ${at.time}`;
}

/** How many characters a text holds, as an opened cell names it. */
export const lengthWords = (characters: number): string => `${characters.toLocaleString('en-US')} ${characters === 1 ? 'character' : 'characters'}`;

// ─── the audit rows (no text: the key, the column, a text's length and ref) ──

export const loggedWords = (key: string): string => `Logged ${key} by hand`;
export const pastedWords = (key: string, column: TextColumn): string => `Pasted a text into ${columnWords(column)} of ${key}`;
export const statusSetWords = (key: string, from: WorkStatus, to: WorkStatus): string => `Set ${key}'s status from ${statusWords(from)} to ${statusWords(to)}`;

// ─── connect GitHub — WORKLOG-01c (Alex, 2026-12-22) ─────────────────────────
// The panel under "connect GitHub" (WorkLogTable.tsx), the account's two routes (src/app/api/worklog/github) and GitHub's
// own (src/app/api/webhooks/github/[hook]) say these. The rules are src/lib/worklog/github.ts.

/** The chip beside "+ task", and the panel's title. */
export const CONNECT_GITHUB_WORDS = 'connect GitHub';
export const CONNECT_GITHUB_TITLE = 'Connect GitHub';
/** The six lines, in order. Each name GitHub's own form prints is its own word, said as GitHub says it. */
export const GITHUB_OPEN_WORDS = 'On GitHub, open your repository → Settings → Webhooks → Add webhook.';
export const PAYLOAD_URL_WORDS = 'Payload URL';
export const CONTENT_TYPE_WORDS = 'Content type';
export const JSON_TYPE_WORDS = 'application/json';
export const SECRET_WORDS = 'Secret';
export const WHICH_EVENTS_WORDS = 'Which events';
export const PICK_EVENTS_WORDS = 'Let me select individual events → tick Pushes, Pull requests and Deployment statuses.';
export const LEAVE_ACTIVE_WORDS = 'Leave Active ticked, then Add webhook.';
/** The panel's chips. */
export const COPY_WORDS = 'copy';
export const COPIED_WORDS = 'copied';
export const SHOW_WORDS = 'show';
export const HIDE_WORDS = 'hide';
export const NEW_SECRET_WORDS = 'new secret';
/** The secret while it is hidden: thirty-two dots. */
export const SECRET_DOTS = '•'.repeat(32);
/** Whether GitHub has reached the address: not yet, or the repository bound and its last delivery, in the viewer's own zone. */
export const NOTHING_RECEIVED_WORDS = 'Nothing received yet.';
export const receivingWords = (repo: string, lastDelivery: string, zone: string): string => `Receiving from ${repo} — last delivery ${instantWords(lastDelivery, zone)}.`;
/** Asked before a new secret is made, with its two answers below. */
export const NEW_SECRET_QUESTION_WORDS = 'Make a new secret? The one in GitHub stops working until you paste the new one there.';
export const MAKE_NEW_SECRET_WORDS = 'make a new secret';
export const KEEP_SECRET_WORDS = 'keep this one';
/** The clipboard refused: said in red, never swallowed. */
export const NOT_COPIED_WORDS = 'Not copied — select it and copy it by hand.';
/** Reads and writes the panel waits on, and their failures — said in words, never guessed. */
export const HOOKUP_READING_WORDS = 'Reading your GitHub hookup…';
export const HOOKUP_FAILED_WORDS = 'Your GitHub hookup could not be read — nothing is shown in its place. Press connect GitHub to close this, then again to try again.';
export const SECRET_READING_WORDS = 'reading the secret…';
export const SECRET_FAILED_WORDS = 'The secret could not be read. Try again.';
export const NEW_SECRET_FAILED_WORDS = 'No new secret was made — the work log did not answer. Try again.';

/** GitHub's own route's refusals: what a delivery's page on GitHub shows, by the field it names (never its value). */
export const HOOK_TOO_LARGE_WORDS = 'The delivery is over 4 MiB';
export const CONTENT_TYPE_REFUSED_WORDS = "Set the webhook's Content type to application/json";
export const NO_REPOSITORY_WORDS = 'Add the webhook on a repository';
export const OTHER_REPOSITORY_WORDS = 'This address is connected to another repository';
export const deliveryFieldWords = (field: string): string => `The delivery's ${field} is not what GitHub sends`;
export const deliveryFieldBlankWords = (field: string): string => `The delivery's ${field} is blank`;
export const deliveryFieldTooLongWords = (field: string, most: number): string => `The delivery's ${field} is over ${most.toLocaleString('en-US')} characters`;
/** The account's secret routes, with no hookup made yet. */
export const NO_HOOKUP_WORDS = 'No GitHub hookup yet — press connect GitHub';

/** The audit rows — the hookup's own, never its secret or its cipher. */
export const HOOKUP_MADE_WORDS = 'Made a GitHub hookup: its address and its secret';
export const SECRET_SHOWN_WORDS = "Showed the GitHub hookup's secret";
export const SECRET_RENEWED_WORDS = "Made a new secret for the GitHub hookup";
export const repositoryBoundWords = (repo: string): string => `GitHub bound the hookup's address to ${repo}`;
