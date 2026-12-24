/**
 * WORKLOG-01e (Alex, 2026-12-24) — THE WORDS OF LOAD THE PAST, here and only here.
 *
 * "load the past" fills an account's work log with the pull requests and commits its git history already holds: one command, run in the
 * project's own folder, and the file it makes, chosen in the panel. Every word the panel says (src/components/worklog/HistoryPanel.tsx)
 * and the route answers (src/app/api/worklog/history/route.ts) is typed here, once — with what the two hand each other: the file's cap,
 * the two steps, the command, and the two answers, each with the one reader the panel reads it by, so the panel never guesses.
 * Pure and safe in the browser: it imports nothing. The rules are src/lib/worklog/history.ts.
 */

// ─── the file, the steps, the command ────────────────────────────────────────

/** The file: at most 4 MiB — refused in the browser before it is sent, and by the route before it is read whole. */
export const HISTORY_MAX_BYTES = 4 * 1024 * 1024;

/** The route's two steps: 'check' says what the file holds and what of it is new, and saves nothing; 'load' saves what is new. */
export type HistoryStep = 'check' | 'load';

/**
 * THE COMMAND, exactly as it is run: every commit of the main branch — its sha, its parents, its committer's instant in strict ISO 8601, its
 * whole message — its fields parted by U+001F and each commit ended by U+001E, git adding a line break after it (git-log, "PRETTY FORMATS").
 */
export const HISTORY_COMMAND = "git fetch -q origin && git log origin/main --format='%H%x1f%P%x1f%cI%x1f%B%x1e' > ~/Desktop/work-history.txt";

// ─── the chip and the panel ──────────────────────────────────────────────────

/** The chip beside "connect GitHub", and the panel's title. */
export const LOAD_PAST_WORDS = 'load the past';
export const LOAD_PAST_TITLE = 'Load the past';
/** The first line, over the command; and the muted line under it. */
export const COMMAND_LINE_WORDS = 'In Terminal, go to the folder of your project. Paste this and press Enter:';
export const OTHER_BRANCH_WORDS = 'If your main branch has another name, type it in place of main.';
/** The second line, beside the box the file is chosen in. */
export const CHOOSE_FILE_WORDS = 'It saves work-history.txt on your Desktop. Choose that file here:';
export const LOAD_IT_WORDS = 'load it';
/** While the file is checked, and while it is loaded. */
export const FILE_READING_WORDS = 'Reading the file…';
export const LOADING_WORDS = 'Loading…';

/** A count of the two, each its own number: 'pull request' and 'commit' for exactly one. */
export const pastCountWords = (pulls: number, commits: number): string =>
  `${pulls.toLocaleString('en-US')} ${pulls === 1 ? 'pull request' : 'pull requests'} and ${commits.toLocaleString('en-US')} ${commits === 1 ? 'commit' : 'commits'}`;

// ─── what the two steps answer ───────────────────────────────────────────────

/** What ?step=check answers: what the file holds, its first day and its last, and what of it the work log has none of. */
export interface HistoryCheck {
  readonly pulls: number;
  readonly commits: number;
  /** YYYY-MM-DD, both. */
  readonly from: string;
  readonly to: string;
  readonly newPulls: number;
  readonly newCommits: number;
}
/** What ?step=load answers: the pull requests and the commits it wrote. */
export interface HistoryLoaded {
  readonly pulls: number;
  readonly commits: number;
}

const fieldsIn = (body: unknown): Record<string, unknown> => (typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {});
/** A count is a whole number, 0 or more. */
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;
const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** The check's answer, or null for an answer not of its shape — said as no answer, never guessed at. */
export function historyCheckOf(body: unknown): HistoryCheck | null {
  const { pulls, commits, from, to, newPulls, newCommits } = fieldsIn(body);
  if (!isCount(pulls) || !isCount(commits) || !isDay(from) || !isDay(to) || !isCount(newPulls) || !isCount(newCommits)) return null;
  return { pulls, commits, from, to, newPulls, newCommits };
}

/** The load's answer, or null for an answer not of its shape. */
export function historyLoadedOf(body: unknown): HistoryLoaded | null {
  const { pulls, commits } = fieldsIn(body);
  return isCount(pulls) && isCount(commits) ? { pulls, commits } : null;
}

/** Nothing of the file is new: every pull request and every commit in it is in the log already. */
export const isNothingNew = (check: HistoryCheck): boolean => check.newPulls === 0 && check.newCommits === 0;

/** What the file holds; what of it is new; what was loaded. */
export const inFileWords = (check: HistoryCheck): string => `In this file: ${pastCountWords(check.pulls, check.commits)}, ${check.from} to ${check.to}.`;
export const newToLogWords = (check: HistoryCheck): string => (isNothingNew(check) ? 'All of it is in your log already.' : `New to your log: ${pastCountWords(check.newPulls, check.newCommits)}.`);
export const loadedWords = (loaded: HistoryLoaded): string => `Loaded ${pastCountWords(loaded.pulls, loaded.commits)}.`;

// ─── a day's row ─────────────────────────────────────────────────────────────

/** The title of the row a day's other commits stand on, by its key, 'day-YYYY-MM-DD'. */
export const dayTitleWords = (key: string): string => `${key}: other commits of that day`;

// ─── the refusals ────────────────────────────────────────────────────────────

export const FILE_TOO_LARGE_WORDS = 'The file is over 4 MiB — type --since=2026-01-01 after origin/main to load less';
export const NOT_THE_FILE_WORDS = 'This is not the file the command makes';
/** A commit of the file, counted from 1. */
export const commitRefusedWords = (n: number): string => `Commit ${n.toLocaleString('en-US')} of the file is not what the command writes`;
export const titleMissingWords = (number: number): string => `Pull request #${number} has no title in the file`;
export const titleTooLongWords = (number: number): string => `Pull request #${number} has a title over 500 characters`;
export const mergedTwiceWords = (number: number): string => `Pull request #${number} is merged twice in the file`;
export const STEP_UNKNOWN_WORDS = 'step is check or load';
export const TOO_MANY_TRIES_WORDS = 'Too many tries — wait an hour, then try again';

// ─── the audit row (counts alone: no title, no subject) ──────────────────────

export const pastLoadedWords = (pulls: number, commits: number): string => `Loaded ${pastCountWords(pulls, commits)} from git history`;
