/**
 * WORKLOG-01e (Alex, 2026-12-24) — LOAD THE PAST: ITS RULES, here and only here.
 *
 * Git already holds an account's past work: every commit of its main branch, and a merge commit for each pull request merged with one. One
 * command writes it to a file (src/lib/worklog/historyWords.ts HISTORY_COMMAND), and the history route
 * (src/app/api/worklog/history/route.ts) fills the work log from that file through these rules:
 *   · THE FILE → THE PAST (pastOf), or the refusal at the first thing the command does not write. The main line is the file's first commit and
 *     its first parents. Along it, the oldest first, a commit stands on its day's row, and a merge brings the commits no earlier merge brought:
 *     GitHub's own merge of a pull request keeps them as that pull request's; any other merge is no work of its own, and they stand on their
 *     days' rows. A commit nothing reached (a file cut short with --since can hold one) stands on its day's row too: none is dropped in silence.
 *     A commit with no subject is kept by no row, as GitHub's route skips it; of every other its subject alone is kept.
 *   · A DAY is the day on the committer's own clock: the first ten characters of the instant git wrote.
 *   · THE PAST → THE TASKS IT FILLS (tasksOf): a pull request on its task key's row, else on '#N'; a day's commits on 'day-YYYY-MM-DD'.
 *   · THE PAST AND THE LOG AS IT STANDS → THE PLAN (planOf): all that loading writes. What the log holds is never written again and never moved.
 *   · WHAT THE CHECK ANSWERS (checkOf).
 * WHAT GIT DOES NOT HOLD IS NEVER GUESSED: when a pull request was opened, when it went live, and one closed without a merge — so no 'pr_opened',
 * no 'live' and no 'pr_closed' is ever made here, and a past pull request reads Merged. One squashed into the branch leaves no merge: its one
 * commit stands on its day's row under its own subject, and no '(#N)' in it is read.
 * NO FACT MADE HERE NAMES A BRANCH. GitHub's route puts live every pull request merged into a deploy's branch before it that still reads Merged
 * (src/app/api/webhooks/github/[hook]/route.ts logDeploy): were a branch kept on a past merge, the next deploy would stamp all of them live at
 * its own instant, which is false. So branch is null on every one, and that route reads the merges GitHub told it of alone (source 'github').
 * The work log's own rules are used, none retyped: the sha, the subject, the pull request's key, the refs, the status and the span
 * (src/lib/worklog/github.ts), the title's and the text's limits and the sources (src/lib/worklog/worklog.ts). Pure: no database, no clock, no
 * console. The words are src/lib/worklog/historyWords.ts.
 */
import { SHA_SHAPE, commitRefOf, githubStatusOf, prKeyOf, prRefOf, spanOf, subjectOf, type FactDraft } from './github';
import { TEXT_MAX, TITLE_MAX, type Source } from './worklog';
import { NOT_THE_FILE_WORDS, commitRefusedWords, dayTitleWords, mergedTwiceWords, titleMissingWords, titleTooLongWords, type HistoryCheck } from './historyWords';
import type { WorkStatus } from './worklogWords';

/** The source of every fact the past fills the log with. */
export const IMPORT_SOURCE: Source = 'import';

// ─── the file → the past ─────────────────────────────────────────────────────

/** A commit as the past keeps it: its subject alone, never its whole message. */
export interface PastCommit {
  readonly sha: string;
  readonly instant: Date;
  /** The day on its committer's own clock, YYYY-MM-DD. */
  readonly day: string;
  readonly subject: string;
}
/** A pull request merged with a merge commit: its number, its title, the merge's sha, instant and day, and the commits it brought, by instant then sha. */
export interface PastPull {
  readonly number: number;
  readonly title: string;
  readonly sha: string;
  readonly instant: Date;
  readonly day: string;
  readonly commits: readonly PastCommit[];
}
/** A day's other commits, by instant then sha. */
export interface PastDay {
  readonly day: string;
  readonly commits: readonly PastCommit[];
}
/** The past a file holds: its pull requests, the first merged first; its days, the first first. Never both empty. */
export interface Past {
  readonly pulls: readonly PastPull[];
  readonly days: readonly PastDay[];
}
export type PastRead = { readonly ok: true; readonly past: Past } | { readonly ok: false; readonly words: string };
const refuse = (words: string): PastRead => ({ ok: false, words });

/** Between a commit's fields, and at its end (git-log, "PRETTY FORMATS": %x1f and %x1e). */
const FIELD_END = '\u001f';
const COMMIT_END = '\u001e';
/** git's %cI, strict ISO 8601: whole seconds, with Z or an offset. */
const GIT_INSTANT_SHAPE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/;
/** GitHub's own subject for a pull request's merge: its number — 1 to 9,999,999, as the log's refs hold it — and the branch it came from, one word. */
const PULL_MERGE_SHAPE = /^Merge pull request #([1-9][0-9]{0,6}) from \S+$/;

/** An instant as git's %cI writes it, or null for none of its shape or none on the calendar: a 30 February, which Date rolls into March, is refused. */
function instantOf(text: string): Date | null {
  if (!GIT_INSTANT_SHAPE.test(text)) return null;
  const at = new Date(text);
  const clock = text.slice(0, 19);
  const asRead = new Date(`${clock}Z`);
  if (Number.isNaN(at.getTime()) || Number.isNaN(asRead.getTime()) || asRead.toISOString().slice(0, 19) !== clock) return null;
  return at;
}

/** A commit as the file writes it. Its message is read for a pull request's title, and kept by nothing. */
interface FileCommit {
  readonly sha: string;
  readonly parents: readonly string[];
  readonly instant: Date;
  readonly day: string;
  readonly subject: string | null;
  readonly message: string;
}

/** One record of the file → its commit, or null for one the command does not write. */
function commitOf(record: string): FileCommit | null {
  const [sha, parentsText, instantText, ...rest] = record.split(FIELD_END);
  if (rest.length === 0 || !SHA_SHAPE.test(sha)) return null;
  const parents = parentsText === '' ? [] : parentsText.split(' ');
  if (!parents.every((p) => SHA_SHAPE.test(p))) return null;
  const instant = instantOf(instantText);
  if (instant === null) return null;
  const message = rest.join(FIELD_END);
  const subject = subjectOf(message);
  if (subject !== null && Array.from(subject).length > TEXT_MAX) return null;
  return { sha, parents, instant, day: instantText.slice(0, 10), subject, message };
}

/** A record starts as a commit does: its sha, then the end of a field. */
function startsAsCommit(record: string): boolean {
  const end = record.indexOf(FIELD_END);
  return end >= 0 && SHA_SHAPE.test(record.slice(0, end));
}

const byInstantThenSha = (a: PastCommit, b: PastCommit): number => a.instant.getTime() - b.instant.getTime() || (a.sha < b.sha ? -1 : 1);

/** The commits as the past keeps them, by instant then sha — one with no subject is kept by no row, as GitHub's route skips it. */
function keptOf(commits: readonly FileCommit[]): PastCommit[] {
  const kept: PastCommit[] = [];
  for (const { sha, instant, day, subject } of commits) if (subject !== null) kept.push({ sha, instant, day, subject });
  return kept.sort(byInstantThenSha);
}

/** The commits a merge brings: all its other parents reach that nothing has placed yet — not the main line, not an earlier merge. Each is placed as it is brought. */
function broughtBy(merge: FileCommit, bySha: ReadonlyMap<string, FileCommit>, placed: Set<string>): FileCommit[] {
  const brought: FileCommit[] = [];
  const next = merge.parents.slice(1);
  for (let sha = next.pop(); sha !== undefined; sha = next.pop()) {
    const commit = bySha.get(sha);
    if (commit === undefined || placed.has(sha)) continue;
    placed.add(sha);
    brought.push(commit);
    for (const parent of commit.parents) next.push(parent);
  }
  return brought;
}

/** The text of the file the command makes → the past it holds, or the refusal in its words (the header's rules). */
export function pastOf(text: string): PastRead {
  const records = text.split(COMMIT_END);
  const afterTheLast = records.pop();
  if (records.length === 0 || afterTheLast === undefined || afterTheLast.trim() !== '' || text.includes('\u0000') || !startsAsCommit(records[0])) return refuse(NOT_THE_FILE_WORDS);

  // Every commit, by its place in the file. The line break before each but the first is git's own. Git writes no commit twice.
  const commits: FileCommit[] = [];
  const bySha = new Map<string, FileCommit>();
  for (const [i, record] of records.entries()) {
    const commit = commitOf(record.startsWith('\n') ? record.slice(1) : record);
    if (commit === null || bySha.has(commit.sha)) return refuse(commitRefusedWords(i + 1));
    commits.push(commit);
    bySha.set(commit.sha, commit);
  }

  // THE MAIN LINE, back from the file's first commit as far as the file holds it; a commit already walked ends the walk, so no file loops it.
  const mainLine: FileCommit[] = [];
  const placed = new Set<string>();
  for (let at: FileCommit | undefined = commits[0]; at !== undefined && !placed.has(at.sha); at = bySha.get(at.parents[0])) {
    placed.add(at.sha);
    mainLine.push(at);
  }

  const pulls: PastPull[] = [];
  const numbers = new Set<number>();
  const onDays: FileCommit[] = [];
  for (const commit of mainLine.reverse()) {
    if (commit.parents.length < 2) {
      onDays.push(commit);
      continue;
    }
    const brought = broughtBy(commit, bySha, placed);
    const named = commit.subject === null ? null : PULL_MERGE_SHAPE.exec(commit.subject);
    if (commit.subject === null || named === null) {
      for (const b of brought) onDays.push(b);
      continue;
    }
    // A pull request, by GitHub's own words: its title is the next line of the message that is not blank.
    const number = Number(named[1]);
    const title = subjectOf(commit.message.slice(commit.message.indexOf(commit.subject) + commit.subject.length));
    if (title === null) return refuse(titleMissingWords(number));
    if (Array.from(title).length > TITLE_MAX) return refuse(titleTooLongWords(number));
    if (numbers.has(number)) return refuse(mergedTwiceWords(number));
    numbers.add(number);
    pulls.push({ number, title, sha: commit.sha, instant: commit.instant, day: commit.day, commits: keptOf(brought) });
  }
  for (const commit of commits) if (!placed.has(commit.sha)) onDays.push(commit);

  const byDay = new Map<string, PastCommit[]>();
  for (const commit of keptOf(onDays)) {
    const day = byDay.get(commit.day);
    if (day === undefined) byDay.set(commit.day, [commit]);
    else day.push(commit);
  }
  const days = [...byDay].map(([day, kept]): PastDay => ({ day, commits: kept })).sort((a, b) => (a.day < b.day ? -1 : 1));
  if (pulls.length === 0 && days.length === 0) return refuse(NOT_THE_FILE_WORDS);
  return { ok: true, past: { pulls, days } };
}

// ─── the log as it stands ────────────────────────────────────────────────────

/** A fact of the log, as the route reads it. */
export interface LogFact {
  readonly ref: string;
  readonly kind: string;
  readonly at: Date;
  readonly pr_number: number | null;
  readonly task_id: string | null;
}
/** A task of the log, as the route reads it. */
export interface LogTask {
  readonly id: string;
  readonly key: string;
  readonly status: string;
  readonly first_at: Date;
  readonly last_at: Date;
}
export interface LogAsRead {
  readonly facts: readonly LogFact[];
  readonly tasks: readonly LogTask[];
}

/** The task a fact is on, null for a commit that waits — thrown by name for one that is not in the read. */
function taskOfFact(fact: LogFact, byId: ReadonlyMap<string, LogTask>): LogTask | null {
  if (fact.task_id === null) return null;
  const task = byId.get(fact.task_id);
  if (task === undefined) throw new Error(`worklog history: the fact ${fact.ref} is on a task that is not in the read`);
  return task;
}

// ─── the past → the tasks it fills ───────────────────────────────────────────

/** A task the past fills: its key, the title it has if it is new, and its facts. */
export interface PastTask {
  readonly key: string;
  readonly title: string;
  readonly facts: readonly FactDraft[];
}

const commitFactOf = (c: PastCommit): FactDraft => ({ kind: 'commit', at: c.instant, ref: commitRefOf(c.sha), text: c.subject, sha: c.sha, pr_number: null, branch: null });
const mergedFactOf = (p: PastPull): FactDraft => ({ kind: 'pr_merged', at: p.instant, ref: prRefOf(p.number, 'merged'), text: null, sha: p.sha, pr_number: p.number, branch: null });

/**
 * The tasks the past fills, in the order they first landed. A pull request's task is its title's task key, else '#N' (prKeyOf) — unless the log
 * already holds a fact of that number: then the task that fact is on (the first by instant, were they on two). Pull requests of one key share
 * one row, titled by the first of them. Each brings its merge and its commits; a day's task holds that day's.
 */
export function tasksOf(past: Past, log: LogAsRead): PastTask[] {
  const byId = new Map(log.tasks.map((t): [string, LogTask] => [t.id, t]));
  const keyOfHeld = new Map<number, string>();
  for (const fact of [...log.facts].sort((a, b) => a.at.getTime() - b.at.getTime() || (a.ref < b.ref ? -1 : 1))) {
    const task = taskOfFact(fact, byId);
    if (task !== null && fact.pr_number !== null && !keyOfHeld.has(fact.pr_number)) keyOfHeld.set(fact.pr_number, task.key);
  }
  const tasks = new Map<string, { readonly key: string; readonly title: string; readonly landed: number; readonly facts: FactDraft[] }>();
  const fill = (key: string, title: string, landed: Date, facts: readonly FactDraft[]): void => {
    let task = tasks.get(key);
    if (task === undefined) {
      task = { key, title, landed: landed.getTime(), facts: [] };
      tasks.set(key, task);
    }
    for (const fact of facts) task.facts.push(fact);
  };
  for (const pull of past.pulls) {
    const named = prKeyOf(pull.number, pull.title);
    const held = keyOfHeld.get(pull.number);
    fill(held === undefined ? named.key : held, named.title, pull.instant, [mergedFactOf(pull), ...pull.commits.map(commitFactOf)]);
  }
  for (const { day, commits } of past.days) fill(`day-${day}`, dayTitleWords(`day-${day}`), commits[0].instant, commits.map(commitFactOf));
  return [...tasks.values()].sort((a, b) => a.landed - b.landed || (a.key < b.key ? -1 : 1)).map(({ key, title, facts }) => ({ key, title, facts }));
}

// ─── the past and the log → the plan ─────────────────────────────────────────

/** A task the log has none of. */
export interface NewTask {
  readonly key: string;
  readonly title: string;
  readonly status: WorkStatus;
  readonly first_at: Date;
  readonly last_at: Date;
}
/** A task of the log whose status or span is not what it was. */
export interface ChangedTask {
  readonly id: string;
  readonly status: string;
  readonly first_at: Date;
  readonly last_at: Date;
}
/** All that loading writes, and how much of it is new. */
export interface Plan {
  readonly tasks: readonly NewTask[];
  /** The facts the log has none of, each by its task's key. */
  readonly facts: readonly { readonly key: string; readonly fact: FactDraft }[];
  /** The commits that wait in the log with no task and now have one, by its key. */
  readonly joined: readonly { readonly key: string; readonly refs: readonly string[] }[];
  readonly changed: readonly ChangedTask[];
  readonly newPulls: number;
  readonly newCommits: number;
}

/** A new day's row: its commits are on the main line, so they landed. */
const DAY_STATUS: WorkStatus = 'merged';

/**
 * The past and the log as it stands → the plan. A fact the log holds (by ref) is never written again and never moved off the task it is on; a
 * task that would gain nothing is not in the plan. A task's span takes in all its facts, a waiting commit by the instant the log holds. Its
 * status is its latest pull request fact's (githubStatusOf); for none of a pull request, the one it has — a new day's row reads Merged.
 */
export function planOf(past: Past, log: LogAsRead): Plan {
  const byId = new Map(log.tasks.map((t): [string, LogTask] => [t.id, t]));
  const byKey = new Map(log.tasks.map((t): [string, LogTask] => [t.key, t]));
  const heldByRef = new Map(log.facts.map((f): [string, LogFact] => [f.ref, f]));
  const heldOn = new Map<string, LogFact[]>();
  for (const fact of log.facts) {
    const task = taskOfFact(fact, byId);
    if (task === null) continue;
    const on = heldOn.get(task.id);
    if (on === undefined) heldOn.set(task.id, [fact]);
    else on.push(fact);
  }

  const tasks: NewTask[] = [];
  const facts: { key: string; fact: FactDraft }[] = [];
  const joined: { key: string; refs: string[] }[] = [];
  const changed: ChangedTask[] = [];
  for (const { key, title, facts: brought } of tasksOf(past, log)) {
    const fresh = brought.filter((f) => !heldByRef.has(f.ref));
    const waiting = brought.map((f) => heldByRef.get(f.ref)).filter((f): f is LogFact => f !== undefined && f.task_id === null);
    if (fresh.length === 0 && waiting.length === 0) continue;
    for (const fact of fresh) facts.push({ key, fact });
    if (waiting.length > 0) joined.push({ key, refs: waiting.map((f) => f.ref) });

    const task = byKey.get(key);
    const own = task === undefined ? undefined : heldOn.get(task.id);
    const all: { readonly kind: string; readonly at: Date }[] = [...fresh, ...waiting, ...(own === undefined ? [] : own)];
    const told = githubStatusOf(all);
    const ats = all.map((f) => f.at);
    if (task === undefined) {
      const span = spanOf(ats[0], ats[0], ats);
      tasks.push({ key, title, status: told === null ? DAY_STATUS : told, first_at: span.first, last_at: span.last });
      continue;
    }
    const span = spanOf(task.first_at, task.last_at, ats);
    const status = told === null ? task.status : told;
    if (status === task.status && span.first.getTime() === task.first_at.getTime() && span.last.getTime() === task.last_at.getTime()) continue;
    changed.push({ id: task.id, status, first_at: span.first, last_at: span.last });
  }
  return { tasks, facts, joined, changed, newPulls: facts.filter((f) => f.fact.kind === 'pr_merged').length, newCommits: facts.filter((f) => f.fact.kind === 'commit').length };
}

// ─── what the check answers ──────────────────────────────────────────────────

/** What the file holds, the first and the last day of everything in it, and what of it the log has none of. */
export function checkOf(past: Past, plan: Plan): HistoryCheck {
  const commits = [...past.pulls.flatMap((p) => p.commits), ...past.days.flatMap((d) => d.commits)];
  const days = [...past.pulls.map((p) => p.day), ...commits.map((c) => c.day)].sort();
  return { pulls: past.pulls.length, commits: commits.length, from: days[0], to: days[days.length - 1], newPulls: plan.newPulls, newCommits: plan.newCommits };
}
