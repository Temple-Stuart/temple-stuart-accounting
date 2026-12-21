/**
 * UNCOMMIT-SAFE-01 (2026-12-21) — THE TICKED ROWS GO TO THE COMMIT AND UNCOMMIT ROUTES IN SLICES, ONE REQUEST AFTER
 * ANOTHER: what one request may carry, how the slices are sent, how each answer is read, and every word the screen
 * says about a run.
 *
 * WHAT IT IS. The Categorize screen (src/components/dashboard/SpendingTab.tsx) commits the ticked pending rows
 * (POST /api/transactions/commit-to-ledger) and uncommits the ticked committed ones (POST /api/transactions/uncommit).
 * Each route works row by row and answers for every row it was sent, by the row's id (`txnId`): a row it wrote in
 * `results`, a row it would not write in `errors` with its words. One request carrying every ticked row could be cut
 * off with nothing to read; here the rows go in slices of REVERSAL_SLICE — the one slice size of every row sender in
 * the books (src/lib/books/postingsWithNoBankRow.ts) — each request awaited before the next is sent.
 *
 * WHO READS IT. Both routes bound what they take with transactionIdsOf — 400 with TRANSACTION_IDS_WORDS, before the
 * ownership read; the screen sends through sendRowsInSlices and prints the words below. What a row writes is the
 * routes' own and nothing here touches it.
 *
 * NOTHING IS RETRIED. The first answer that is not a row answer ends the run with its reason and no later slice is
 * sent; the rows not done stay ticked, and pressing again is the user's.
 *
 * THIS FILE IS PURE: no Prisma, no fetch, no clock, no React. The request is handed in (post).
 */
import { REVERSAL_SLICE, slicesOf } from './postingsWithNoBankRow';

// ── THE TWO ROUTES ───────────────────────────────────────────────────────────

/** Where the bulk Commit sends its slices. */
export const COMMIT_ROUTE = '/api/transactions/commit-to-ledger';

/** Where Uncommit sends its slices. */
export const UNCOMMIT_ROUTE = '/api/transactions/uncommit';

// ── WHAT ONE REQUEST MAY CARRY ───────────────────────────────────────────────

/** What both routes refuse a body with — 400, before the ownership read. */
export const TRANSACTION_IDS_WORDS = `transactionIds must be 1 to ${REVERSAL_SLICE} distinct transaction ids`;

/** THE BOUND: 1 to REVERSAL_SLICE distinct non-empty strings. The ids as given, or null: the route answers 400 with TRANSACTION_IDS_WORDS. */
export function transactionIdsOf(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > REVERSAL_SLICE) return null;
  const strings = value.filter((id): id is string => typeof id === 'string' && id !== '');
  if (strings.length !== value.length || new Set(strings).size !== strings.length) return null;
  return strings;
}

// ── HOW ONE ANSWER IS READ ───────────────────────────────────────────────────

/** A row a route answered as not done, and the route's words for it. */
export interface RowNotDone {
  readonly id: string;
  readonly words: string;
}

/** One answer read: the rows it did and the rows it did not, each in the order sent. */
export interface SliceAnswer {
  readonly done: string[];
  readonly notDone: RowNotDone[];
}

/** An answer that is not JSON: the route and its status, nothing guessed. */
export const notJsonWords = (route: string, status: number): string => `${route} answered ${status} and its answer was not JSON`;

/** JSON that is not a row answer and states no reason (src/components/dashboard/StatementScopeSelect.tsx failedAnswerWords says the same). */
export const noReasonWords = (route: string, status: number): string => `${route} answered ${status} and gave no reason`;

/** A row answer that does not name exactly the rows sent. */
export const notAllAnsweredWords = (route: string, answered: number, sent: number): string => `${route} answered for ${answered} of the ${sent} rows sent`;

const isWords = (value: unknown): value is string => typeof value === 'string' && value !== '';
const txnIdOf = (row: unknown): unknown => (row as { txnId?: unknown } | null)?.txnId;
const wordsOf = (row: unknown): unknown => (row as { error?: unknown } | null)?.error;

/**
 * ONE ANSWER, READ AGAINST THE IDS ITS REQUEST CARRIED. A ROW ANSWER is JSON whose `results` and `errors` arrays name,
 * by txnId, exactly the ids sent — every error with the route's words — whatever its status (the commit route answers
 * 409 when every row in it failed): each result's txnId is done, each error a row not done. Anything else throws its
 * reason — the stated `error` when it is a non-empty string, else the status by name — and no row of it is counted.
 */
export function sliceAnswerFrom(route: string, status: number, text: string, sent: readonly string[]): SliceAnswer {
  let body: unknown;
  try { body = JSON.parse(text); } catch { throw new Error(notJsonWords(route, status)); }
  const results: unknown = (body as { results?: unknown } | null)?.results;
  const errors: unknown = (body as { errors?: unknown } | null)?.errors;
  if (!Array.isArray(results) || !Array.isArray(errors) || !errors.every((row) => isWords(wordsOf(row)))) {
    const reason = wordsOf(body);
    throw new Error(isWords(reason) ? reason : noReasonWords(route, status));
  }
  const named = [...results, ...errors].map(txnIdOf);
  const once = sent.filter((id) => named.filter((n) => n === id).length === 1).length;
  if (once !== sent.length || named.length !== sent.length) {
    // The count the words give: every row it names when it names more rows than were sent; else the rows sent it names once.
    throw new Error(notAllAnsweredWords(route, named.length > sent.length ? named.length : once, sent.length));
  }
  const refused = new Map(errors.map((row) => [txnIdOf(row), wordsOf(row)]));
  return {
    done: sent.filter((id) => results.some((row) => txnIdOf(row) === id)),
    notDone: sent.flatMap((id) => { const words = refused.get(id); return isWords(words) ? [{ id, words }] : []; }),
  };
}

// ── THE SEND ─────────────────────────────────────────────────────────────────

/** The request for one slice: the route and the body; back, the answer's status and its text. A fetch Response is one. */
export type RowsPost = (route: string, body: unknown) => Promise<{ readonly status: number; text(): Promise<string> }>;

/** One press. */
export interface RowsSend {
  readonly route: string;
  /** The ids ticked at the press, in the order sent. */
  readonly ids: readonly string[];
  /** The body for one slice: its ids, and whatever was picked at the press — built once, at the press. */
  readonly bodyOf: (slice: readonly string[]) => unknown;
  readonly post: RowsPost;
  /** Asked before each request is sent; false ends the run there with no stop words (the screen is gone). */
  readonly keepGoing: () => boolean;
  /** After each row answer: every row done and not done so far, in the order sent. */
  readonly onAnswered: (done: readonly string[], notDone: readonly RowNotDone[]) => void;
}

/** A run's end: the rows asked; the rows done and not done, in the order sent; why it stopped — null when every slice was answered, or when keepGoing ended it. */
export interface RowsOutcome {
  readonly asked: number;
  readonly done: readonly string[];
  readonly notDone: readonly RowNotDone[];
  readonly stopped: string | null;
}

const reasonOf = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/**
 * THE SEND: the ids in slices of REVERSAL_SLICE, ONE REQUEST AT A TIME — each awaited before the next is sent. A row
 * answer's rows are counted and the run goes on; any other answer, a request that throws, or an answer that cannot be
 * read ends the run with its reason, and no later slice is sent. Nothing is retried.
 */
export async function sendRowsInSlices(send: RowsSend): Promise<RowsOutcome> {
  const done: string[] = [];
  const notDone: RowNotDone[] = [];
  const end = (stopped: string | null): RowsOutcome => ({ asked: send.ids.length, done, notDone, stopped });
  for (const slice of slicesOf(send.ids)) {
    if (!send.keepGoing()) return end(null);
    try {
      const res = await send.post(send.route, send.bodyOf(slice));
      const answer = sliceAnswerFrom(send.route, res.status, await res.text(), slice);
      done.push(...answer.done);
      notDone.push(...answer.notDone);
    } catch (err) {
      return end(reasonOf(err));
    }
    send.onAnswered([...done], [...notDone]);
  }
  return end(null);
}

/** Every row asked was done. */
export const everyRowDone = (outcome: RowsOutcome): boolean => outcome.done.length === outcome.asked;

// ── WHAT THE SCREEN SAYS ─────────────────────────────────────────────────────

/** A run's three words: while it goes, when it is done, for a row it did not do. */
export interface RunWords {
  readonly running: string;
  readonly done: string;
  readonly notDone: string;
}

export const UNCOMMIT_WORDS: RunWords = { running: 'Uncommitting', done: 'Uncommitted', notDone: 'not uncommitted' };
export const COMMIT_WORDS: RunWords = { running: 'Committing', done: 'Committed', notDone: 'not committed' };

/** A count with thousands separators. */
const counted = (n: number): string => n.toLocaleString('en-US');

/** While a run goes: the rows answered so far, of the rows asked. */
export const runningWords = (words: RunWords, answered: number, asked: number): string => `${words.running} ${counted(answered)} of ${counted(asked)}…`;

/** Every row done: the green note, in the words the screen used before this step. */
export const allDoneWords = (words: RunWords, done: number): string => `${words.done} ${counted(done)} transaction${done !== 1 ? 's' : ''}`;

/** The end line of a run that did not do every row. */
export function endLineWords(words: RunWords, outcome: RowsOutcome): string {
  const notDone = outcome.notDone.length;
  return `${words.done} ${counted(outcome.done.length)} of ${counted(outcome.asked)}`
    + (notDone > 0 ? ` — ${counted(notDone)} ${words.notDone}:` : '')
    + (notDone === 0 && outcome.stopped !== null ? ` — stopped: ${outcome.stopped}` : '');
}

/** The last line, after the rows not done, when the run also stopped; null when it did not do both. */
export const lastLineWords = (outcome: RowsOutcome): string | null =>
  (outcome.notDone.length > 0 && outcome.stopped !== null ? `Stopped: ${outcome.stopped}` : null);
