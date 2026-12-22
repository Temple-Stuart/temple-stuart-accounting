/**
 * ONELIST-02 (Alex, 2026-12-22) — THE GO: what a Preview of the clean list shows is MADE, in the browser, after the press, through
 * the routes the app already has — each behind its own gate, with its own checks and its own audit. Nothing here writes; the request
 * is handed in (send), as sendRowsInSlices takes its post (src/lib/books/rowsInSlices.ts).
 *
 * THE PHASES, in this order — each starts from a FRESH Preview of the same text and does only what that preview still lists:
 *   ADD     each subcategory, then each item, the plan adds, in the order the plan took their codes in — the order of their codes
 *           while a level's tens last — so the one code rule answers each the code the preview showed: POST { accountId, name },
 *           POST { subAccountId, name }. No code is sent. An answered code that is not the plan's stops the Go, said.
 *   COMMIT  the waiting charges, grouped by book, account and Sub-account: sendRowsInSlices to COMMIT_ROUTE.
 *   MOVE    the lines that move: sendRowsInSlices to UNCOMMIT_ROUTE, then the rows it uncommitted are committed as above.
 *   PLANS   each account whose plans all go to one account: PATCH { movePlansTo }.
 *   RETIRE  each account, subcategory and item the fresh preview shows retiring and holding nothing: PATCH { archived: true }.
 * Then one more Preview — what is left is what did not go, each with its reason. Pressing Go again does only what is left.
 *
 * A ROW A ROUTE ANSWERS AS NOT DONE is named with the route's words and the run goes on. An answer that is not a row answer, a 401,
 * a 5xx, or a request that throws ENDS THE RUN THERE, said. Nothing is retried. A row the preview shows refused or waiting, and a
 * line or a charge in a closed month, carries no call — so it is never sent.
 *
 * THIS FILE IS PURE: no Prisma, no fetch, no React, no clock.
 */
import {
  COMMIT_ROUTE, COMMIT_WORDS, UNCOMMIT_ROUTE, UNCOMMIT_WORDS, noReasonWords, notJsonWords, runningWords, sendRowsInSlices,
  type RowNotDone, type RunWords,
} from '@/lib/books/rowsInSlices';
import type { AddCall, ChargeCall, CleanListPlan, CleanPlanRow, FateTone } from '@/lib/coa/cleanList';

// ── THE ROUTES ───────────────────────────────────────────────────────────────

/** The one new route: it reads, and answers the plan. */
export const PREVIEW_ROUTE = '/api/chart-of-accounts/clean-list/preview';
/** Where a subcategory is added (POST) and retired (PATCH). */
export const SUBCATEGORIES_ROUTE = '/api/chart-of-accounts/sub-accounts';
/** Where an item is added (POST) and retired (PATCH). */
export const ITEMS_ROUTE = '/api/chart-of-accounts/items';
/** Where an account's plans move and an account retires (PATCH). */
export const accountRouteOf = (id: string): string => `/api/chart-of-accounts/${encodeURIComponent(id)}`;

export type GoMethod = 'POST' | 'PATCH';
/** One request: its method, its route, its body; back, the answer's status and its text. A fetch Response is one. */
export type GoSend = (method: GoMethod, route: string, body: unknown) => Promise<{ readonly status: number; text(): Promise<string> }>;

// ── WHAT THE PANEL SAYS — each typed once ────────────────────────────────────

export const CLEAN_LIST_PANEL_WORDS = {
  title: 'Your clean list',
  box: 'Paste your whole list here — its header row too',
  preview: 'Preview',
  go: 'Go',
  nothingWritten: 'Preview — nothing written.',
  goTitle: 'Make every move this preview shows in green',
  nothingToDo: 'Nothing to make — no row of this preview adds, commits, moves or retires anything',
  previewFirst: 'Preview this text first',
  notInList: 'Not in your list',
  stale: 'The text changed — press Preview again.',
} as const;
/** The preview's columns, in order. */
export const CLEAN_LIST_HEADS = ['Code', 'Category › Subcategory › Item', 'Decision', 'What the move does', 'Books lines'] as const;
/** A fate's color, as the sets' panel colors a row's: adds or moves emerald, stays muted, waits amber, refused red. */
export const FATE_CLASS: Readonly<Record<FateTone, string>> = {
  go: 'text-emerald-700',
  stay: 'text-text-muted',
  wait: 'text-amber-700',
  no: 'text-red-600',
};

export const ADD_WORDS: RunWords = { running: 'Adding', done: 'Added', notDone: 'not added' };
export const PLANS_WORDS: RunWords = { running: 'Moving plans', done: 'Moved plans', notDone: 'plans not moved' };
export const RETIRE_WORDS: RunWords = { running: 'Retiring', done: 'Retired', notDone: 'not retired' };

/** A count with thousands separators. */
const counted = (n: number): string => n.toLocaleString('en-US');

export interface GoTally {
  readonly added: number;
  readonly committed: number;
  readonly moved: number;
  readonly plansMoved: number;
  readonly retired: number;
}
const tallyWords = (t: GoTally): string =>
  `${counted(t.added)} added, ${counted(t.committed)} committed, ${counted(t.moved)} moved, ${counted(t.plansMoved)} ${t.plansMoved === 1 ? 'plan' : 'plans'} moved, ${counted(t.retired)} retired`;
/** The end line of a run that reached its end. */
export const doneWords = (tally: GoTally, notDone: number): string => `Done — ${tallyWords(tally)}; ${counted(notDone)} not done`;
/** The end line of a run that ended early: why, and what was done before it. */
export const stoppedWords = (reason: string, tally: GoTally, notDone: number): string =>
  `Stopped — ${reason}. Before that: ${tallyWords(tally)}; ${counted(notDone)} not done. Press ${CLEAN_LIST_PANEL_WORDS.preview} to see where it stands.`;
/** A row not done, named: what it is, what was not done, the route's words. */
export const notDoneWords = (what: string, words: RunWords, said: string): string => `${what} — ${words.notDone}: ${said}`;
/** An add the route answered with another code than the preview showed. */
export const wrongCodeWords = (what: string, planned: string, answered: string): string =>
  `${what} was added with code ${answered} — the preview showed ${planned}; nothing more was sent`;
export const noCodeWords = (what: string, route: string, status: number): string => `${route} answered ${status} for ${what} without its code`;
export const noMovedCountWords = (what: string, route: string, status: number): string => `${route} answered ${status} for ${what} without the plans it moved`;
/** An item whose subcategory the fresh preview does not show on the chart yet. */
export const NO_SUBCATEGORY_YET_WORDS = 'its subcategory is not on the chart yet';
export const noPlanWords = (status: number): string => `${PREVIEW_ROUTE} answered ${status} without a plan`;
/** A row the uncommit did and the commit was never asked for: the run ended between the two. */
export const LEFT_WAITING_WORDS = 'uncommitted — it waits in Books; Go again commits it';

// ── THE PREVIEW'S ANSWER ─────────────────────────────────────────────────────

export type PreviewAnswer =
  | { readonly ok: true; readonly plan: CleanListPlan }
  | { readonly ok: false; readonly words: string };

const isWords = (value: unknown): value is string => typeof value === 'string' && value !== '';
const fieldOf = (body: unknown, key: string): unknown => (typeof body === 'object' && body !== null ? (body as Record<string, unknown>)[key] : undefined);
const isPlan = (value: unknown): value is CleanListPlan =>
  typeof fieldOf(value, 'read') === 'string' && Array.isArray(fieldOf(value, 'counts')) && Array.isArray(fieldOf(value, 'rows'))
  && Array.isArray(fieldOf(value, 'others')) && typeof fieldOf(value, 'calls') === 'number';

/**
 * THE PREVIEW ROUTE'S ANSWER, READ: 200 with its plan; else the reason in the route's words — `message` when it carries one (a 413's
 * { error: 'Payload Too Large', message }), else `error` — else the status by name. Never a plan made up for one that did not come.
 */
export function previewAnswerFrom(status: number, text: string): PreviewAnswer {
  let body: unknown;
  try { body = JSON.parse(text); } catch { return { ok: false, words: notJsonWords(PREVIEW_ROUTE, status) }; }
  if (status === 200) {
    const plan = fieldOf(body, 'plan');
    return isPlan(plan) ? { ok: true, plan } : { ok: false, words: noPlanWords(status) };
  }
  const message = fieldOf(body, 'message');
  const error = fieldOf(body, 'error');
  return { ok: false, words: isWords(message) ? message : isWords(error) ? error : noReasonWords(PREVIEW_ROUTE, status) };
}

const reasonOf = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/** ONE PREVIEW: the text sent, the answer read. A request that throws is said in its own words. */
export async function previewCleanList(send: GoSend, text: string): Promise<PreviewAnswer> {
  try {
    const res = await send('POST', PREVIEW_ROUTE, { text });
    return previewAnswerFrom(res.status, await res.text());
  } catch (err) {
    return { ok: false, words: reasonOf(err) };
  }
}

/** A preview as the panel shows it: the plan, and the text it was made of. */
export interface CleanListShown {
  readonly text: string;
  readonly plan: CleanListPlan;
}

/**
 * WHAT THE PANEL SHOWS AFTER A PREVIEW'S ANSWER: the plan of that text — or, the call having failed, its words and NO preview. The
 * preview that stood is taken down with it: a failed call is said in the panel, never an empty preview, never the last one left up
 * as if it were this text's.
 */
export const afterPreview = (answer: PreviewAnswer, text: string): { readonly shown: CleanListShown | null; readonly error: string | null } =>
  (answer.ok ? { shown: { text, plan: answer.plan }, error: null } : { shown: null, error: answer.words });

/** THE GO IS THERE TO PRESS only when the shown preview is of the text now in the box, it has calls to make, and nothing runs. */
export const goEnabled = (shown: CleanListShown | null, text: string, busy: boolean): boolean =>
  !busy && shown !== null && shown.text === text && shown.plan.calls > 0;

// ── THE RUN ──────────────────────────────────────────────────────────────────

export interface GoRun {
  /** The text in the box at the press — every preview of the run is of it. */
  readonly text: string;
  readonly send: GoSend;
  /** Asked before each request; false ends the run there with no words (the screen is gone). */
  readonly keepGoing: () => boolean;
  /** While it runs: what it is doing, in words. */
  readonly onProgress: (words: string) => void;
}
export interface GoOutcome {
  readonly tally: GoTally;
  /** Every row not done, named with its words, in the order met. */
  readonly notDone: readonly string[];
  /** Why the run ended early, or null when it reached its end. */
  readonly stopped: string | null;
  /** The end line. */
  readonly line: string;
  /** The fresh preview at the end — null when the run ended early: what is shown then is no longer what stands. */
  readonly plan: CleanListPlan | null;
}

/** The run ended: with a reason (said), or with none (the screen is gone). */
class GoEnd extends Error {
  constructor(readonly reason: string | null) { super(reason ?? 'the screen is gone'); }
}

const callsOf = <T>(plan: CleanListPlan, pick: (row: CleanPlanRow) => readonly T[]): T[] => plan.rows.flatMap(pick);

/** Rows answered so far, of the rows asked — across the requests of one phase. */
interface Progress { answered: number; readonly asked: number }
/** What a send of rows came to: the rows done, the rows answered (done or not), and how the run ended there, if it did. */
interface Sent { readonly done: ReadonlySet<string>; readonly answered: ReadonlySet<string>; readonly end: GoEnd | null }

/** The charges of one commit request: one book, one account, one Sub-account. */
interface ChargeGroup { readonly entityId: string; readonly accountCode: string; readonly subAccount: string | null; readonly calls: ChargeCall[] }
function groupsOf(calls: readonly ChargeCall[]): ChargeGroup[] {
  const groups = new Map<string, ChargeGroup>();
  for (const call of calls) {
    const key = JSON.stringify([call.entityId, call.accountCode, call.subAccount]);
    const group = groups.get(key);
    if (group === undefined) groups.set(key, { entityId: call.entityId, accountCode: call.accountCode, subAccount: call.subAccount, calls: [call] });
    else group.calls.push(call);
  }
  return [...groups.values()];
}

/**
 * THE GO. See the head of this file for the phases. It answers the tally, every row not done by name, why it ended early (or null),
 * the end line, and — when it reached its end — the fresh preview.
 */
export async function runCleanListGo(run: GoRun): Promise<GoOutcome> {
  const tally = { added: 0, committed: 0, moved: 0, plansMoved: 0, retired: 0 };
  const notDone: string[] = [];

  const ask = async (method: GoMethod, route: string, body: unknown): Promise<{ readonly status: number; readonly text: string }> => {
    if (!run.keepGoing()) throw new GoEnd(null);
    const res = await run.send(method, route, body);
    return { status: res.status, text: await res.text() };
  };
  /** A fresh Preview of the same text — one that cannot be read ends the run. */
  const fresh = async (): Promise<CleanListPlan> => {
    const answer = await ask('POST', PREVIEW_ROUTE, { text: run.text });
    const read = previewAnswerFrom(answer.status, answer.text);
    if (!read.ok) throw new GoEnd(read.words);
    return read.plan;
  };
  /**
   * ONE ROW'S CALL, READ. 2xx: done — its status and its JSON back. A 401 or a 5xx, an answer that is not JSON, or one that states
   * no reason: the run ends there. Any other status with the route's words: the row is not done, named, and the run goes on (null).
   */
  const one = async (method: GoMethod, route: string, body: unknown, what: string, words: RunWords): Promise<{ readonly status: number; readonly json: unknown } | null> => {
    const answer = await ask(method, route, body);
    let json: unknown;
    try { json = JSON.parse(answer.text); } catch { throw new GoEnd(notJsonWords(route, answer.status)); }
    if (answer.status >= 200 && answer.status < 300) return { status: answer.status, json };
    const said = fieldOf(json, 'error');
    if (answer.status === 401 || answer.status >= 500 || !isWords(said)) throw new GoEnd(isWords(said) ? said : noReasonWords(route, answer.status));
    notDone.push(notDoneWords(what, words, said));
    return null;
  };
  /**
   * Rows through sendRowsInSlices: the rows done; the rows answered, done or not (the rows not done are named here); and how the
   * run ended, when it did — the caller ends the Go with it, after it has named what that leaves.
   */
  const rows = async (route: string, calls: readonly ChargeCall[], bodyOf: (slice: readonly string[]) => unknown, words: RunWords, progress: Progress): Promise<Sent> => {
    const before = progress.answered;
    const outcome = await sendRowsInSlices({
      route,
      ids: calls.map((call) => call.id),
      bodyOf,
      post: (to, body) => run.send('POST', to, body),
      keepGoing: run.keepGoing,
      onAnswered: (done, refused) => {
        progress.answered = before + done.length + refused.length;
        run.onProgress(runningWords(words, progress.answered, progress.asked));
      },
    });
    // Every row not done is one of the rows sent (the sender names only those): each named by its own call's words, in the order sent.
    const saidOf = new Map(outcome.notDone.map((row: RowNotDone) => [row.id, row.words]));
    for (const call of calls) {
      const said = saidOf.get(call.id);
      if (said !== undefined) notDone.push(notDoneWords(call.words, words, said));
    }
    return {
      done: new Set(outcome.done),
      answered: new Set([...outcome.done, ...outcome.notDone.map((row) => row.id)]),
      end: outcome.stopped !== null ? new GoEnd(outcome.stopped) : run.keepGoing() ? null : new GoEnd(null),
    };
  };
  /** The commits of some charges, a group to a request's body — the groups one after another, until one ends the run. */
  const commit = async (calls: readonly ChargeCall[]): Promise<Sent> => {
    const progress: Progress = { answered: 0, asked: calls.length };
    const done = new Set<string>();
    const answered = new Set<string>();
    for (const group of groupsOf(calls)) {
      const sent = await rows(COMMIT_ROUTE, group.calls, (slice) => ({ transactionIds: slice, accountCode: group.accountCode, entityId: group.entityId, subAccount: group.subAccount }), COMMIT_WORDS, progress);
      sent.done.forEach((id) => done.add(id));
      sent.answered.forEach((id) => answered.add(id));
      if (sent.end !== null) return { done, answered, end: sent.end };
    }
    return { done, answered, end: null };
  };
  /** The adds of one level, in the order the plan took their codes in. */
  const add = async (calls: readonly AddCall[], route: string, bodyOf: (call: AddCall) => unknown | null, codeOf: (json: unknown) => unknown): Promise<void> => {
    const ordered = [...calls].sort((a, b) => a.order - b.order);
    let answered = 0;
    for (const call of ordered) {
      run.onProgress(runningWords(ADD_WORDS, answered, ordered.length));
      answered += 1;
      const body = bodyOf(call);
      if (body === null) { notDone.push(notDoneWords(call.words, ADD_WORDS, NO_SUBCATEGORY_YET_WORDS)); continue; }
      const answer = await one('POST', route, body, call.words, ADD_WORDS);
      if (answer === null) continue;
      const code = codeOf(answer.json);
      if (!isWords(code)) throw new GoEnd(noCodeWords(call.words, route, answer.status));
      tally.added += 1;
      if (code !== call.code) throw new GoEnd(wrongCodeWords(call.words, call.code, code));
    }
  };

  let stopped: string | null = null;
  let plan: CleanListPlan | null = null;
  try {
    // ADD — the subcategories; then, from a fresh preview that shows them on the chart, the items.
    let now = await fresh();
    await add(callsOf(now, (row) => row.calls.adds).filter((call) => call.level === 'subcategory'), SUBCATEGORIES_ROUTE,
      (call) => ({ accountId: call.accountId, name: call.name }), (json) => fieldOf(fieldOf(json, 'subAccount'), 'code'));
    now = await fresh();
    await add(callsOf(now, (row) => row.calls.adds).filter((call) => call.level === 'item'), ITEMS_ROUTE,
      (call) => (call.subAccountId === null ? null : { subAccountId: call.subAccountId, name: call.name }), (json) => fieldOf(fieldOf(json, 'item'), 'code'));

    // COMMIT — the waiting charges.
    now = await fresh();
    const committed = await commit(callsOf(now, (row) => row.calls.commits));
    tally.committed += committed.done.size;
    if (committed.end !== null) throw committed.end;

    // MOVE — the lines that move: uncommitted, then the rows that were are committed to where they go. A run that ends between a
    // row's uncommit and its commit names each such row: it waits in Books, and the next Go commits it.
    now = await fresh();
    const moves = callsOf(now, (row) => row.calls.moves);
    const taken = await rows(UNCOMMIT_ROUTE, moves, (slice) => ({ transactionIds: slice }), UNCOMMIT_WORDS, { answered: 0, asked: moves.length });
    const back = moves.filter((call) => taken.done.has(call.id));
    const leftWaiting = (answered: ReadonlySet<string>): void => {
      notDone.push(...back.filter((call) => !answered.has(call.id)).map((call) => notDoneWords(call.words, COMMIT_WORDS, LEFT_WAITING_WORDS)));
    };
    if (taken.end !== null) { leftWaiting(new Set()); throw taken.end; }
    const put = await commit(back);
    tally.moved += put.done.size;
    if (put.end !== null) { leftWaiting(put.answered); throw put.end; }

    // PLANS — each account whose plans all go to one account.
    now = await fresh();
    const plans = now.rows.flatMap((row) => (row.calls.plans === null ? [] : [row.calls.plans]));
    for (const [i, call] of plans.entries()) {
      run.onProgress(runningWords(PLANS_WORDS, i, plans.length));
      const answer = await one('PATCH', accountRouteOf(call.accountId), { movePlansTo: call.movePlansTo }, call.words, PLANS_WORDS);
      if (answer === null) continue;
      const moved = fieldOf(fieldOf(answer.json, 'moved'), 'plans');
      if (typeof moved !== 'number') throw new GoEnd(noMovedCountWords(call.words, accountRouteOf(call.accountId), answer.status));
      tally.plansMoved += moved;
    }

    // RETIRE — what the fresh preview shows retiring and holding nothing.
    now = await fresh();
    const retires = now.rows.flatMap((row) => (row.calls.retire === null ? [] : [row.calls.retire]));
    for (const [i, call] of retires.entries()) {
      run.onProgress(runningWords(RETIRE_WORDS, i, retires.length));
      const answer = call.level === 'category'
        ? await one('PATCH', accountRouteOf(call.id), { archived: true }, call.words, RETIRE_WORDS)
        : await one('PATCH', call.level === 'subcategory' ? SUBCATEGORIES_ROUTE : ITEMS_ROUTE, { id: call.id, archived: true }, call.words, RETIRE_WORDS);
      if (answer !== null) tally.retired += 1;
    }

    // What is left is what did not go.
    plan = await fresh();
  } catch (err) {
    if (err instanceof GoEnd && err.reason === null) return { tally, notDone, stopped: null, line: '', plan: null };
    stopped = reasonOf(err);
  }
  return { tally, notDone, stopped, line: stopped === null ? doneWords(tally, notDone.length) : stoppedWords(stopped, tally, notDone.length), plan };
}
