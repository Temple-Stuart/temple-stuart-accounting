/**
 * WORKLOG-01e (Alex, 2026-12-24): LOAD THE PAST — the file one git command makes fills an account's work log with the pull requests and the
 * commits its history holds.
 *   F1 THE FILE · F2 ITS REFUSALS · T1 THE TASKS · P1 THE PLAN · R1 THE ROUTE · R2 THE ROUTE, BY CONTENT · H1 THE WEBHOOK
 *   V1 THE PANEL AND THE CHIP · C1 THE CONTAINER
 * The two routes RUN on a stand-in prisma and a stand-in limiter (worklog01c.test.ts's way: each route's code transpiled, every import handed
 * in). The stand-in honours each where and select it is asked, refuses as the database's unique keys and CHECKs do, and rolls a transaction
 * back — another hand's write in the middle of one stays. The panel and the chip are RENDERED (renderToStaticMarkup). Every file is read through
 * the one reader (src/lib/sourceText.ts). This file pins this step's own files and lines alone (PINS-01).
 * Every history, sha, title, key, number, branch, account, secret and instant here is made up. No database, no browser, no network, no git.
 */
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac, randomUUID } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { Prisma } from '@prisma/client';
import { code, comments, functionBody } from '../sourceText';
import * as rules from '../worklog/worklog';
import * as github from '../worklog/github';
import * as history from '../worklog/history';
import { checkOf, pastOf, planOf, tasksOf, type LogAsRead, type LogFact, type LogTask, type Past, type Plan } from '../worklog/history';
import * as historyWords from '../worklog/historyWords';
import { HISTORY_COMMAND, HISTORY_MAX_BYTES, dayTitleWords, historyCheckOf, historyLoadedOf, isNothingNew, pastCountWords, type HistoryCheck } from '../worklog/historyWords';
import * as words from '../worklog/worklogWords';
import * as cipher from '../secrets/tokenCipher';
import { failClosed } from '../http/failClosed';
import { HistoryPanel, type HistoryPanelProps, type PastSaid } from '@/components/worklog/HistoryPanel';
import { EMPTY_BLANK, NO_WORKLOG_FILTERS, WorkLogView, type WorkLogViewProps } from '@/components/worklog/WorkLogTable';

Object.assign(globalThis, { React });

const RULES = 'src/lib/worklog/history.ts';
const WORDS = 'src/lib/worklog/historyWords.ts';
const ROUTE = 'src/app/api/worklog/history/route.ts';
const PANEL = 'src/components/worklog/HistoryPanel.tsx';
const TABLE = 'src/components/worklog/WorkLogTable.tsx';
const HOOK_ROUTE = 'src/app/api/webhooks/github/[hook]/route.ts';
const MIDDLEWARE = 'src/middleware.ts';

type Row = Record<string, unknown>;
const said = (value: unknown): string => JSON.stringify(value, (_k, v: unknown) => (typeof v === 'bigint' ? v.toString() : v instanceof Error ? { name: v.name, message: v.message } : v));
const bytesOf = (s: string): Uint8Array => new TextEncoder().encode(s);

// ─── a made-up history, in the command's own form ────────────────────────────

const FIELD = '\u001f';
const END = '\u001e';
const shaOf = (id: string): string => createHash('sha1').update(`made-up commit ${id}`).digest('hex');
/** A made-up commit: its name here, its parents' names, its committer's instant as git's %cI writes it, its whole message. */
interface MadeUp { readonly id: string; readonly parents: readonly string[]; readonly at: string; readonly message: string }
const commit = (id: string, parents: string, at: string, message: string): MadeUp => ({ id, parents: parents === '' ? [] : parents.split(' '), at, message });
/** A pull request's merge as GitHub writes it: its subject names the number and the branch, the title is the next line. */
const pullMerge = (id: string, parents: string, at: string, number: number, title: string): MadeUp => commit(id, parents, at, `Merge pull request #${number} from kite-co/branch-${number}\n\n${title}`);
/** One record, as the command writes it — git's own line break after it. */
const rawOf = (sha: string, parents: string, at: string, message: string): string => `${[sha, parents, at, message].join(FIELD)}${END}\n`;
const recordOf = (c: MadeUp): string => rawOf(shaOf(c.id), c.parents.map(shaOf).join(' '), c.at, c.message);
/** The file: git writes the newest first, and these are listed the oldest first. */
const fileOf = (commits: readonly MadeUp[]): string => [...commits].reverse().map(recordOf).join('');

/** The oldest first: every kind of commit the rules tell apart. */
const HISTORY: readonly MadeUp[] = [
  commit('root', '', '2026-11-02T09:00:00Z', 'Lay the made-up keel\n'),
  // A pull request with a task key.
  commit('dock-a', 'root', '2026-11-02T10:00:00Z', 'DOCK-01: plane the made-up planks\n\na body no row keeps\n'),
  commit('dock-b', 'dock-a', '2026-11-02T11:00:00Z', 'DOCK-01: nail them down\n'),
  pullMerge('merge-3', 'root dock-b', '2026-11-03T08:00:00Z', 3, 'DOCK-01: a made-up dock fix'),
  // Straight to the main line, late in the evening of its committer's own day — the next day in UTC.
  commit('late', 'merge-3', '2026-11-03T22:30:00-05:00', 'Oil the made-up winch\n'),
  // A pull request with no task key; its message's lines end as a web form ends them.
  commit('sail-a', 'late', '2026-11-05T09:00:00+01:00', 'mend a made-up sail\n'),
  commit('merge-5', 'late sail-a', '2026-11-05T10:00:00Z', 'Merge pull request #5 from kite-co/sails\r\n\r\nmend the made-up sails\r\n\r\nand a note no row keeps'),
  // One whose branch took in the main line.
  commit('kite-a', 'late', '2026-11-05T12:00:00Z', 'KITE-02: a made-up tail\n'),
  commit('kite-takes-main', 'kite-a merge-5', '2026-11-05T13:00:00Z', "Merge branch 'main' into kite-02\n"),
  commit('kite-b', 'kite-takes-main', '2026-11-05T14:00:00Z', 'KITE-02: a longer tail\n'),
  pullMerge('merge-6', 'merge-5 kite-b', '2026-11-06T08:00:00Z', 6, 'KITE-02: a made-up kite tail'),
  // One with another pull request merged into its own branch.
  commit('oar-a', 'merge-6', '2026-11-06T09:00:00Z', 'OAR-07: the first made-up oar\n'),
  commit('oar-nested', 'oar-a', '2026-11-06T10:00:00Z', 'OAR-08: a grip for it\n'),
  pullMerge('merge-8', 'oar-a oar-nested', '2026-11-06T11:00:00Z', 8, 'OAR-08: a made-up grip'),
  commit('oar-b', 'merge-8', '2026-11-06T12:00:00Z', 'OAR-07: the second oar\n'),
  pullMerge('merge-9', 'merge-6 oar-b', '2026-11-07T08:00:00Z', 9, 'OAR-07: a made-up pair of oars'),
  // One squashed into the main line: no merge.
  commit('squashed', 'merge-9', '2026-11-07T09:00:00Z', 'MAST-03: a made-up squashed mast (#12)\n\n* one made-up step\n* another\n'),
  // A merge that is no pull request's.
  commit('topic-a', 'squashed', '2026-11-08T09:00:00Z', 'Chart a made-up reef\n'),
  commit('merge-topic', 'squashed topic-a', '2026-11-08T10:00:00Z', "Merge branch 'reef'\n"),
  // No subject; a subject that wraps in two lines; a message with the fields' own mark in it.
  commit('blank', 'merge-topic', '2026-11-08T11:00:00Z', '\n   \n'),
  commit('wrapped', 'blank', '2026-11-09T09:00:00Z', 'Splice a made-up rope that is long enough\nto need two lines\n\nand its body\n'),
  commit('parted', 'wrapped', '2026-11-09T10:00:00Z', `Stow the made-up${FIELD}anchor\n\nand a body${FIELD}too\n`),
];
const FILE = fileOf(HISTORY);
const madeUp = (id: string): MadeUp => {
  const found = HISTORY.find((c) => c.id === id);
  assert.ok(found !== undefined, `the made-up commit ${id}`);
  return found;
};
/** A commit as the past keeps it: its day and its subject typed here, by hand. */
const kept = (id: string, day: string, subject: string) => ({ sha: shaOf(id), instant: new Date(madeUp(id).at), day, subject });
/** The file read, or the test fails on its refusal's words. */
function pastIn(file: string): Past {
  const read = pastOf(file);
  if (!read.ok) assert.fail(`refused: ${read.words}`);
  return read.past;
}
const NO_LOG: LogAsRead = { facts: [], tasks: [] };

// ─── F1 — the file ───────────────────────────────────────────────────────────

test('F1a THE FILE → THE PAST: two merged pull requests, one with a task key and one without, a merge that is no pull request\'s, commits straight to the main line, a branch that took in the main line, a pull request nested in another\'s branch, a squashed one, a commit with no subject — read to exactly the past expected', () => {
  assert.deepEqual(pastIn(FILE), {
    pulls: [
      { number: 3, title: 'DOCK-01: a made-up dock fix', sha: shaOf('merge-3'), instant: new Date('2026-11-03T08:00:00Z'), day: '2026-11-03', commits: [
        kept('dock-a', '2026-11-02', 'DOCK-01: plane the made-up planks'), kept('dock-b', '2026-11-02', 'DOCK-01: nail them down'),
      ] },
      { number: 5, title: 'mend the made-up sails', sha: shaOf('merge-5'), instant: new Date('2026-11-05T10:00:00Z'), day: '2026-11-05', commits: [kept('sail-a', '2026-11-05', 'mend a made-up sail')] },
      { number: 6, title: 'KITE-02: a made-up kite tail', sha: shaOf('merge-6'), instant: new Date('2026-11-06T08:00:00Z'), day: '2026-11-06', commits: [
        kept('kite-a', '2026-11-05', 'KITE-02: a made-up tail'), kept('kite-takes-main', '2026-11-05', "Merge branch 'main' into kite-02"), kept('kite-b', '2026-11-05', 'KITE-02: a longer tail'),
      ] },
      { number: 9, title: 'OAR-07: a made-up pair of oars', sha: shaOf('merge-9'), instant: new Date('2026-11-07T08:00:00Z'), day: '2026-11-07', commits: [
        kept('oar-a', '2026-11-06', 'OAR-07: the first made-up oar'), kept('oar-nested', '2026-11-06', 'OAR-08: a grip for it'),
        kept('merge-8', '2026-11-06', 'Merge pull request #8 from kite-co/branch-8'), kept('oar-b', '2026-11-06', 'OAR-07: the second oar'),
      ] },
    ],
    days: [
      { day: '2026-11-02', commits: [kept('root', '2026-11-02', 'Lay the made-up keel')] },
      { day: '2026-11-03', commits: [kept('late', '2026-11-03', 'Oil the made-up winch')] },
      { day: '2026-11-07', commits: [kept('squashed', '2026-11-07', 'MAST-03: a made-up squashed mast (#12)')] },
      { day: '2026-11-08', commits: [kept('topic-a', '2026-11-08', 'Chart a made-up reef')] },
      { day: '2026-11-09', commits: [kept('wrapped', '2026-11-09', 'Splice a made-up rope that is long enough'), kept('parted', '2026-11-09', `Stow the made-up${FIELD}anchor`)] },
    ],
  });
});

test('F1b EVERY COMMIT ACCOUNTED FOR, ONCE: on a pull request, on a day, or a merge of the main line — the one with no subject is on no row', () => {
  const past = pastIn(FILE);
  const placed = [
    ...past.pulls.flatMap((p) => p.commits.map((c) => c.sha)), ...past.days.flatMap((d) => d.commits.map((c) => c.sha)),
    ...past.pulls.map((p) => p.sha), shaOf('merge-topic'), shaOf('blank'),
  ];
  assert.deepEqual([...placed].sort(), HISTORY.map((c) => shaOf(c.id)).sort());
  // Nothing of a message but its subject, and a pull request's title, is anywhere in the past.
  for (const never of ['a body no row keeps', 'a note no row keeps', 'to need two lines', 'and its body', 'one made-up step', 'OAR-08: a made-up grip']) assert.ok(!said(past).includes(never), never);
});

test('F1c THE DAY is the one on the committer\'s own clock, where it differs from the day in UTC — either way', () => {
  const file = fileOf([commit('west', '', '2026-11-03T22:30:00-05:00', 'a made-up evening'), commit('east', 'west', '2026-11-05T01:15:00+09:00', 'a made-up night')]);
  const past = pastIn(file);
  assert.deepEqual(past.days.map((d) => d.day), ['2026-11-03', '2026-11-05']);
  assert.deepEqual(past.days.map((d) => d.commits[0].instant.toISOString()), ['2026-11-04T03:30:00.000Z', '2026-11-04T16:15:00.000Z'], 'in UTC both are the 4th');
});

test('F1d IN ORDER: the first merged first; a pull request\'s and a day\'s commits by instant, then sha; a commit an earlier merge brought is not brought again; a merge of three parents brings both its others', () => {
  const same = '2026-11-04T09:00:00Z';
  const past = pastIn(fileOf([
    commit('trunk', '', '2026-11-04T07:00:00Z', 'a made-up trunk'),
    commit('x1', 'trunk', same, 'x1'), commit('x2', 'x1', same, 'x2'), commit('x3', 'x2', same, 'x3'), commit('x4', 'x3', '2026-11-04T08:00:00Z', 'x4, its clock behind'),
    // #31 stands on #30's branch and lands first: it brings that branch's commits, and #30's own merge brings none.
    commit('y1', 'x4', '2026-11-04T10:00:00Z', 'y1'),
    pullMerge('merge-31', 'trunk y1', '2026-11-04T11:00:00Z', 31, 'the made-up upper half'),
    pullMerge('merge-30', 'merge-31 x4', '2026-11-04T12:00:00Z', 30, 'the made-up lower half'),
    commit('a1', 'merge-30', '2026-11-04T13:00:00Z', 'a1'), commit('b1', 'merge-30', '2026-11-04T12:30:00Z', 'b1'),
    pullMerge('merge-32', 'merge-30 a1 b1', '2026-11-04T14:00:00Z', 32, 'two made-up branches at once'),
  ]));
  assert.deepEqual(past.pulls.map((p) => p.number), [31, 30, 32]);
  assert.deepEqual(past.pulls[0].commits.map((c) => c.sha), [shaOf('x4'), ...['x1', 'x2', 'x3'].map(shaOf).sort(), shaOf('y1')]);
  assert.deepEqual(past.pulls[1].commits, []);
  assert.deepEqual(past.pulls[2].commits.map((c) => c.subject), ['b1', 'a1']);
  assert.deepEqual(past.days.map((d) => d.commits.map((c) => c.subject)), [['a made-up trunk']]);
});

test('F1e A FILE CUT SHORT: a commit nothing in it reaches stands on its day\'s row — a merge too — and none is dropped', () => {
  const cut = pastIn([madeUp('merge-9'), madeUp('oar-nested'), madeUp('oar-a'), madeUp('kite-takes-main')].map(recordOf).join(''));
  assert.deepEqual(cut.pulls.map((p) => [p.number, p.commits.length]), [[9, 0]], 'its branch\'s last commit is not in the file, so nothing of it is reached');
  assert.deepEqual(cut.days, [
    { day: '2026-11-05', commits: [kept('kite-takes-main', '2026-11-05', "Merge branch 'main' into kite-02")] },
    { day: '2026-11-06', commits: [kept('oar-a', '2026-11-06', 'OAR-07: the first made-up oar'), kept('oar-nested', '2026-11-06', 'OAR-08: a grip for it')] },
  ]);
});

/** Run with an end: a walk that never ends is stopped after a second and fails by the engine's own words. */
const ends = <T,>(run: () => T): T => runInNewContext('run()', { run }, { timeout: 1_000 }) as T;

test('F1f A PARENT THAT NAMES ITS OWN CHILD: the walk ends — on the main line, and inside a branch', () => {
  const day = '2026-11-02';
  const at = `${day}T09:00:00Z`;
  const subjects = (file: string): string[] => ends(() => pastIn(file)).days.flatMap((d) => d.commits.map((c) => c.subject)).sort();
  assert.deepEqual(subjects(fileOf([commit('hen', 'egg', at, 'hen'), commit('egg', 'hen', at, 'egg')])), ['egg', 'hen']);
  assert.deepEqual(subjects(recordOf(commit('ouroboros', 'ouroboros', at, 'its own parent'))), ['its own parent']);
  const inside = ends(() => pastIn(fileOf([commit('p', 'q', at, 'p'), commit('q', 'p', at, 'q'), pullMerge('merge-40', 'none q', `${day}T10:00:00Z`, 40, 'a made-up loop')])));
  assert.deepEqual(inside.pulls.map((p) => p.commits.map((c) => c.subject).sort()), [['p', 'q']]);
});

test('F1g THE FILE\'S EDGES: a blank tail is git\'s own; a subject of 100,000 characters and a title of 500 are kept, each counted by character; a merge\'s subject names a number of 1 to 9,999,999 and one word, or it is no pull request\'s', () => {
  assert.deepEqual(pastIn(`${FILE}\n \n`), pastIn(FILE));
  assert.deepEqual(pastIn(FILE.trimEnd()), pastIn(FILE));
  const wave = '🌊';
  assert.equal(pastIn(recordOf(commit('long', '', '2026-11-02T09:00:00Z', wave.repeat(100_000)))).days[0].commits[0].subject, wave.repeat(100_000));
  assert.equal(pastIn(recordOf(pullMerge('m', 'a b', '2026-11-02T09:00:00Z', 7, wave.repeat(500)))).pulls[0].title, wave.repeat(500));
  const merged = (subject: string): Past => pastIn(fileOf([commit('b', '', '2026-11-02T09:00:00Z', 'what it brought'), commit('m', 'a b', '2026-11-02T10:00:00Z', `${subject}\n\na made-up title`)]));
  assert.deepEqual(merged('Merge pull request #9999999 from kite-co/last').pulls.map((p) => p.number), [9_999_999]);
  for (const other of ['Merge pull request #0 from kite-co/none', 'Merge pull request #10000000 from kite-co/over', 'Merge pull request #07 from kite-co/zero', 'Merge pull request #7 from two words', 'Merge pull request #7 from', 'merge pull request #7 from kite-co/small', 'Merge pull request #7 from kite-co/x (by hand)', 'Merge the made-up pull request #7 from kite-co/x']) {
    const past = merged(other);
    assert.deepEqual([past.pulls, past.days.map((d) => d.commits.map((c) => c.subject))], [[], [['what it brought']]], other);
  }
});

// ─── F2 — every refusal, by its exact words ──────────────────────────────────

const NOT_THE_FILE = 'This is not the file the command makes';
const commitRefused = (n: string): string => `Commit ${n} of the file is not what the command writes`;
const GOOD = recordOf(commit('good', '', '2026-11-02T09:00:00Z', 'a made-up commit'));
const SHA = shaOf('bent');
const AT = '2026-11-02T10:00:00Z';
/** Each file that is refused, with the words it is refused by. */
const REFUSED: readonly (readonly [what: string, file: string, words: string])[] = [
  ['an empty file', '', NOT_THE_FILE],
  ['no end of a commit at all', `${SHA}${FIELD}${FIELD}${AT}${FIELD}a made-up commit`, NOT_THE_FILE],
  ['words of another kind', 'a made-up shopping list\nrope, oil\n', NOT_THE_FILE],
  ['something after the last commit', `${GOOD}a made-up tail`, NOT_THE_FILE],
  ['a U+0000 in a message', GOOD + rawOf(SHA, '', AT, 'a made-up\u0000 commit'), NOT_THE_FILE],
  ['a first record that starts with no sha', `commit ${GOOD}`, NOT_THE_FILE],
  ['a line break before the first', `\n${GOOD}`, NOT_THE_FILE],
  ['a first sha in capitals', rawOf(SHA.toUpperCase(), '', AT, 'x'), NOT_THE_FILE],
  ['a first sha of thirty-nine', rawOf(SHA.slice(1), '', AT, 'x'), NOT_THE_FILE],
  ['a first record of a sha alone', `${SHA}${END}`, NOT_THE_FILE],
  ['a file of one commit with no subject', rawOf(SHA, '', AT, '\n\n'), NOT_THE_FILE],
  ['a file of one merge that is no pull request\'s and brings nothing', rawOf(SHA, `${shaOf('a')} ${shaOf('b')}`, AT, "Merge branch 'reef'"), NOT_THE_FILE],
  ['the first commit\'s parent of no shape', rawOf(SHA, 'root', AT, 'x'), commitRefused('1')],
  ['a sha of thirty-nine', GOOD + rawOf(SHA.slice(1), '', AT, 'x'), commitRefused('2')],
  ['a sha in capitals', GOOD + rawOf(SHA.toUpperCase(), '', AT, 'x'), commitRefused('2')],
  ['two line breaks before a commit', `${GOOD}\n${rawOf(SHA, '', AT, 'x')}`, commitRefused('2')],
  ['a parent of no shape', GOOD + rawOf(SHA, shaOf('a').slice(1), AT, 'x'), commitRefused('2')],
  ['two spaces between two parents', GOOD + rawOf(SHA, `${shaOf('a')}  ${shaOf('b')}`, AT, 'x'), commitRefused('2')],
  ['a space after a parent', GOOD + rawOf(SHA, `${shaOf('a')} `, AT, 'x'), commitRefused('2')],
  ['an instant with no offset', GOOD + rawOf(SHA, '', '2026-11-02T10:00:00', 'x'), commitRefused('2')],
  ['an instant in git\'s other form', GOOD + rawOf(SHA, '', '2026-11-02 10:00:00 +0000', 'x'), commitRefused('2')],
  ['an instant with a fraction', GOOD + rawOf(SHA, '', '2026-11-02T10:00:00.000Z', 'x'), commitRefused('2')],
  ['a day no calendar holds', GOOD + rawOf(SHA, '', '2026-02-30T10:00:00Z', 'x'), commitRefused('2')],
  ['a month no calendar holds', GOOD + rawOf(SHA, '', '2026-13-02T10:00:00Z', 'x'), commitRefused('2')],
  ['an hour no clock holds', GOOD + rawOf(SHA, '', '2026-11-02T24:00:00Z', 'x'), commitRefused('2')],
  ['a minute no clock holds', GOOD + rawOf(SHA, '', '2026-11-02T10:60:00Z', 'x'), commitRefused('2')],
  ['no message\'s field', GOOD + `${[SHA, '', AT].join(FIELD)}${END}\n`, commitRefused('2')],
  ['a sha alone', `${GOOD}${SHA}${END}\n`, commitRefused('2')],
  ['a record with nothing in it', `${GOOD}${END}\n`, commitRefused('2')],
  ['a subject of 100,001 characters', GOOD + rawOf(SHA, '', AT, 'x'.repeat(100_001)), commitRefused('2')],
  ['a commit written twice', GOOD + GOOD, commitRefused('2')],
  ['the thousand and first commit', Array.from({ length: 1_000 }, (_, i) => rawOf(shaOf(`n${i}`), '', AT, 'x')).join('') + rawOf('x', '', AT, 'x'), commitRefused('1,001')],
  ['a pull request whose merge says no more', rawOf(SHA, `${shaOf('a')} ${shaOf('b')}`, AT, 'Merge pull request #7 from kite-co/x'), 'Pull request #7 has no title in the file'],
  ['a pull request whose title is blank', rawOf(SHA, `${shaOf('a')} ${shaOf('b')}`, AT, 'Merge pull request #1234 from kite-co/x\n\n  \n\t\n'), 'Pull request #1234 has no title in the file'],
  ['a title of 501 characters', recordOf(pullMerge('m', 'a b', AT, 7, 'x'.repeat(501))), 'Pull request #7 has a title over 500 characters'],
  ['a pull request merged twice', fileOf([pullMerge('m1', 'a b', AT, 7, 'once'), pullMerge('m2', 'm1 c', '2026-11-02T11:00:00Z', 7, 'and again')]), 'Pull request #7 is merged twice in the file'],
];

test('F2 EVERY REFUSAL of a file, by its exact words — the first thing the command does not write, with the number of the commit where one is named', () => {
  for (const [what, file, refused] of REFUSED) assert.deepEqual(pastOf(file), { ok: false, words: refused }, what);
});

// ─── T1 — the tasks the past fills ───────────────────────────────────────────

/** Two pull requests of one key, one with none, one whose number the log may hold, and a day's commit. */
const SHARED = fileOf([
  commit('s0', '', '2026-11-10T08:00:00Z', 'a made-up day'),
  commit('s1', 's0', '2026-11-10T09:00:00Z', 'PIER-04: the first half'),
  pullMerge('merge-21', 's0 s1', '2026-11-10T10:00:00Z', 21, 'PIER-04: a made-up pier'),
  commit('s2', 'merge-21', '2026-11-11T09:00:00Z', 'no key in this one'),
  pullMerge('merge-22', 'merge-21 s2', '2026-11-11T10:00:00Z', 22, 'paint a made-up buoy'),
  commit('s3', 'merge-22', '2026-11-12T09:00:00Z', 'PIER-04: the second half'),
  pullMerge('merge-23', 'merge-22 s3', '2026-11-12T10:00:00Z', 23, 'PIER-04: the made-up pier, its second half'),
]);
const task = (key: string, status: string, first: string, last: string = first): LogTask => ({ id: `task ${key}`, key, status, first_at: new Date(first), last_at: new Date(last) });
const fact = (key: string | null, kind: string, at: string, ref: string, pr_number: number | null = null): LogFact => ({ ref, kind, at: new Date(at), pr_number, task_id: key === null ? null : `task ${key}` });
const commitRef = (id: string): string => `commit:${shaOf(id)}`;
const textRef = (s: string): string => `text:${createHash('sha256').update(s).digest('hex')}`;
/** A task as its key, its title and its facts' refs. */
const shape = (past: Past, log: LogAsRead) => tasksOf(past, log).map((t) => [t.key, t.title, t.facts.map((f) => f.ref)]);

test('T1a THE TASKS, in the order they first landed: two pull requests of one key on one row under the first\'s title; \'#N\' for a title with no key; a day', () => {
  assert.deepEqual(shape(pastIn(SHARED), NO_LOG), [
    ['day-2026-11-10', 'day-2026-11-10: other commits of that day', [commitRef('s0')]],
    ['PIER-04', 'PIER-04: a made-up pier', ['pr:21:merged', commitRef('s1'), 'pr:23:merged', commitRef('s3')]],
    ['#22', 'paint a made-up buoy', ['pr:22:merged', commitRef('s2')]],
  ]);
  assert.equal(dayTitleWords('day-2026-11-10'), 'day-2026-11-10: other commits of that day');
});

test('T1b A PULL REQUEST THE LOG HOLDS UNDER ANOTHER KEY stays there, whatever its title says now — the next of that title\'s key begins a row of its own', () => {
  const log: LogAsRead = { tasks: [task('JETTY-02', 'pr_open', '2026-11-10T07:00:00Z')], facts: [fact('JETTY-02', 'pr_opened', '2026-11-10T07:00:00Z', 'pr:21:opened', 21)] };
  assert.deepEqual(shape(pastIn(SHARED), log).slice(1), [
    ['JETTY-02', 'PIER-04: a made-up pier', ['pr:21:merged', commitRef('s1')]],
    ['#22', 'paint a made-up buoy', ['pr:22:merged', commitRef('s2')]],
    ['PIER-04', 'PIER-04: the made-up pier, its second half', ['pr:23:merged', commitRef('s3')]],
  ]);
});

test('T1c THE FACTS: a merge\'s instant, sha and number and no text; a commit\'s instant, sha and subject — no fact names a branch, none is of another kind, every ref is of the work log\'s shapes, each once', () => {
  for (const past of [pastIn(FILE), pastIn(SHARED)]) {
    const tasks = tasksOf(past, NO_LOG);
    const facts = tasks.flatMap((t) => t.facts);
    assert.deepEqual(facts.filter((f) => f.branch !== null), [], 'no branch');
    assert.deepEqual([...new Set(facts.map((f) => f.kind))].sort(), ['commit', 'pr_merged'], 'git holds no opening and no going live');
    for (const f of facts) assert.match(f.ref, f.kind === 'commit' ? /^commit:[0-9a-f]{40}$/ : /^pr:[1-9][0-9]{0,6}:merged$/);
    assert.equal(new Set(facts.map((f) => f.ref)).size, facts.length, 'each once');
    for (const t of tasks) assert.match(t.key, rules.ANY_KEY_SHAPE);
  }
  const dock = tasksOf(pastIn(FILE), NO_LOG).find((t) => t.key === 'DOCK-01');
  assert.deepEqual(dock?.facts.slice(0, 2), [
    { kind: 'pr_merged', at: new Date('2026-11-03T08:00:00Z'), ref: 'pr:3:merged', text: null, sha: shaOf('merge-3'), pr_number: 3, branch: null },
    { kind: 'commit', at: new Date('2026-11-02T10:00:00Z'), ref: commitRef('dock-a'), text: 'DOCK-01: plane the made-up planks', sha: shaOf('dock-a'), pr_number: null, branch: null },
  ]);
  assert.equal(history.IMPORT_SOURCE, 'import');
});

// ─── P1 — the plan ───────────────────────────────────────────────────────────

/** The log as a plan leaves it: its tasks and its facts, the waiting commits joined. */
function logAfter(log: LogAsRead, plan: Plan): LogAsRead {
  const changed = new Map(plan.changed.map((c) => [c.id, c]));
  const joinedTo = new Map(plan.joined.flatMap((j) => j.refs.map((ref): [string, string] => [ref, `task ${j.key}`])));
  const idOf = new Map([...log.tasks, ...plan.tasks.map((t) => ({ ...t, id: `task ${t.key}` }))].map((t): [string, string] => [t.key, t.id]));
  return {
    tasks: [...log.tasks.map((t) => ({ ...t, ...changed.get(t.id) })), ...plan.tasks.map(({ key, status, first_at, last_at }) => ({ id: `task ${key}`, key, status, first_at, last_at }))],
    facts: [...log.facts.map((f) => ({ ...f, task_id: joinedTo.get(f.ref) ?? f.task_id })), ...plan.facts.map(({ key, fact: f }) => ({ ref: f.ref, kind: f.kind, at: f.at, pr_number: f.pr_number, task_id: idOf.get(key) ?? null }))],
  };
}
const NOTHING_PLANNED: Plan = { tasks: [], facts: [], joined: [], changed: [], newPulls: 0, newCommits: 0 };
const at = (s: string): Date => new Date(s);

test('P1a AN EMPTY LOG takes all of it: each task with its span and its status Merged, each fact by its task\'s key, the counts — and the same past again plans nothing', () => {
  const past = pastIn(SHARED);
  const plan = planOf(past, NO_LOG);
  assert.deepEqual(plan.tasks, [
    { key: 'day-2026-11-10', title: 'day-2026-11-10: other commits of that day', status: 'merged', first_at: at('2026-11-10T08:00:00Z'), last_at: at('2026-11-10T08:00:00Z') },
    { key: 'PIER-04', title: 'PIER-04: a made-up pier', status: 'merged', first_at: at('2026-11-10T09:00:00Z'), last_at: at('2026-11-12T10:00:00Z') },
    { key: '#22', title: 'paint a made-up buoy', status: 'merged', first_at: at('2026-11-11T09:00:00Z'), last_at: at('2026-11-11T10:00:00Z') },
  ]);
  assert.deepEqual(plan.facts.map((f) => [f.key, f.fact.ref]), [
    ['day-2026-11-10', commitRef('s0')], ['PIER-04', 'pr:21:merged'], ['PIER-04', commitRef('s1')], ['PIER-04', 'pr:23:merged'], ['PIER-04', commitRef('s3')], ['#22', 'pr:22:merged'], ['#22', commitRef('s2')],
  ]);
  assert.deepEqual([plan.joined, plan.changed, plan.newPulls, plan.newCommits], [[], [], 3, 4]);
  assert.deepEqual(planOf(past, logAfter(NO_LOG, plan)), NOTHING_PLANNED, 'the same past again');
  assert.deepEqual(checkOf(past, plan), { pulls: 3, commits: 4, from: '2026-11-10', to: '2026-11-12', newPulls: 3, newCommits: 4 });
  assert.deepEqual(checkOf(past, NOTHING_PLANNED), { pulls: 3, commits: 4, from: '2026-11-10', to: '2026-11-12', newPulls: 0, newCommits: 0 });
});

test('P1b A TASK TYPED BY HAND is joined: no task is made, its title is not in the plan and its own facts are not touched, its span takes in both, and its status is now the merge\'s', () => {
  const log: LogAsRead = { tasks: [task('PIER-04', 'building', '2026-11-01T12:00:00Z')], facts: [fact('PIER-04', 'ask', '2026-11-01T12:00:00Z', textRef('a made-up idea'))] };
  const plan = planOf(pastIn(SHARED), log);
  assert.deepEqual(plan.tasks.map((t) => t.key), ['day-2026-11-10', '#22']);
  assert.deepEqual(plan.changed, [{ id: 'task PIER-04', status: 'merged', first_at: at('2026-11-01T12:00:00Z'), last_at: at('2026-11-12T10:00:00Z') }]);
  assert.ok(!plan.facts.some((f) => f.fact.ref.startsWith('text:')));
});

test('P1c THE STATUS IS THE LATEST PULL REQUEST FACT\'S: one open since stays open, one gone live stays live, one closed since stays closed — each span takes in what the past adds', () => {
  for (const [kind, status, ref] of [['pr_opened', 'pr_open', 'pr:29:opened'], ['live', 'live', 'pr:23:live'], ['pr_closed', 'closed', 'pr:29:closed']] as const) {
    const log: LogAsRead = { tasks: [task('PIER-04', status, '2026-11-20T08:00:00Z')], facts: [fact('PIER-04', kind, '2026-11-20T08:00:00Z', ref, 29)] };
    assert.deepEqual(planOf(pastIn(SHARED), log).changed, [{ id: 'task PIER-04', status, first_at: at('2026-11-10T09:00:00Z'), last_at: at('2026-11-20T08:00:00Z') }], status);
  }
  // A task that changes in nothing but its facts is not among the changed.
  const within: LogAsRead = { tasks: [task('PIER-04', 'merged', '2026-11-01T00:00:00Z', '2026-11-30T00:00:00Z')], facts: [] };
  assert.deepEqual(planOf(pastIn(SHARED), within).changed, []);
});

test('P1d A COMMIT THAT WAITED is joined, never written again and never counted new — the span by the instant the log holds, not the file\'s', () => {
  const waiting = fact(null, 'commit', '2026-11-11T06:00:00Z', commitRef('s2'));
  const plan = planOf(pastIn(SHARED), { tasks: [], facts: [waiting] });
  assert.deepEqual(plan.joined, [{ key: '#22', refs: [commitRef('s2')] }]);
  assert.ok(!plan.facts.some((f) => f.fact.ref === commitRef('s2')));
  assert.deepEqual([plan.newPulls, plan.newCommits], [3, 3]);
  assert.deepEqual(plan.tasks.find((t) => t.key === '#22'), { key: '#22', title: 'paint a made-up buoy', status: 'merged', first_at: at('2026-11-11T06:00:00Z'), last_at: at('2026-11-11T10:00:00Z') });
  // On a task of the log: the same.
  const held = planOf(pastIn(SHARED), { tasks: [task('#22', 'pr_open', '2026-11-11T08:00:00Z')], facts: [waiting, fact('#22', 'pr_opened', '2026-11-11T08:00:00Z', 'pr:22:opened', 22)] });
  assert.deepEqual(held.changed, [{ id: 'task #22', status: 'merged', first_at: at('2026-11-11T06:00:00Z'), last_at: at('2026-11-11T10:00:00Z') }]);
});

test('P1e A COMMIT ON ANOTHER TASK is left there: not written, not joined, not in the span — and a day\'s row with nothing new is not made', () => {
  const log: LogAsRead = { tasks: [task('ROPE-06', 'building', '2026-11-10T07:30:00Z', '2026-11-11T09:00:00Z')], facts: [fact('ROPE-06', 'commit', '2026-11-10T08:00:00Z', commitRef('s0')), fact('ROPE-06', 'commit', '2026-11-11T09:00:00Z', commitRef('s2'))] };
  const plan = planOf(pastIn(SHARED), log);
  assert.deepEqual(plan.tasks.map((t) => t.key), ['PIER-04', '#22'], 'no row for the day: its one commit is on ROPE-06');
  assert.deepEqual([plan.joined, plan.changed], [[], []]);
  assert.ok(!plan.facts.some((f) => [commitRef('s0'), commitRef('s2')].includes(f.fact.ref)));
  assert.equal(plan.tasks.find((t) => t.key === '#22')?.first_at.toISOString(), '2026-11-11T10:00:00.000Z', 'its span holds its merge alone');
});

test('P1f A DAY\'S ROW THE LOG HOLDS gains the day\'s next commit and keeps the status it has', () => {
  const log: LogAsRead = { tasks: [task('day-2026-11-10', 'merged', '2026-11-10T06:00:00Z')], facts: [fact('day-2026-11-10', 'commit', '2026-11-10T06:00:00Z', commitRef('an earlier one'))] };
  assert.deepEqual(planOf(pastIn(SHARED), log).changed, [{ id: 'task day-2026-11-10', status: 'merged', first_at: at('2026-11-10T06:00:00Z'), last_at: at('2026-11-10T08:00:00Z') }]);
});

test('P1g A FACT ON A TASK THAT IS NOT IN THE READ is thrown by name — never guessed at', () => {
  const orphan: LogAsRead = { tasks: [], facts: [fact('GONE-01', 'pr_opened', '2026-11-10T07:00:00Z', 'pr:77:opened', 77)] };
  for (const run of [() => planOf(pastIn(SHARED), orphan), () => tasksOf(pastIn(SHARED), orphan)]) assert.throws(run, { message: 'worklog history: the fact pr:77:opened is on a task that is not in the read' });
});

// ─── the made-up world ───────────────────────────────────────────────────────

// The house's own cipher, under a made-up key — set for this file's run alone, and put back after it.
const ENV_BEFORE = { key: process.env.TOKEN_ENCRYPTION_KEY, id: process.env.TOKEN_ENCRYPTION_KEY_ID };
process.env.TOKEN_ENCRYPTION_KEY = Buffer.alloc(32, 9).toString('base64');
process.env.TOKEN_ENCRYPTION_KEY_ID = 'madeup2';
after(() => {
  if (ENV_BEFORE.key === undefined) delete process.env.TOKEN_ENCRYPTION_KEY; else process.env.TOKEN_ENCRYPTION_KEY = ENV_BEFORE.key;
  if (ENV_BEFORE.id === undefined) delete process.env.TOKEN_ENCRYPTION_KEY_ID; else process.env.TOKEN_ENCRYPTION_KEY_ID = ENV_BEFORE.id;
});

type Hook = { id: string; user_id: string; hook_key: string; secret_cipher: string; repo_id: bigint | null; repo_name: string | null; last_delivery_at: Date | null; updated_at: Date };
type Task = { id: string; user_id: string; key: string; title: string; status: string; first_at: Date; last_at: Date };
type Fact = { id: string; user_id: string; task_id: string | null; kind: string; at: Date; source: string; ref: string; text: string | null; sha: string | null; pr_number: number | null; branch: string | null };
interface Tables { hooks: Hook[]; tasks: Task[]; facts: Fact[] }
interface World extends Tables {
  email: string | null;
  readonly users: { id: string; email: string }[];
  /** Every call, in order — the transaction's own as 'tx.'; the body's read as 'body'. */
  calls: string[];
  /** Every where a call was asked, and every created row's owner. */
  asked: { call: string; where: Row }[];
  /** The rows each createMany was handed. */
  readonly lots: { call: string; rows: number }[];
  /** What each transaction was opened with. */
  readonly opened: unknown[];
  readonly audits: Row[];
  /** The limiter's count by key, and what it was asked; or the fault it throws of its own. */
  readonly tries: Map<string, number>;
  readonly limited: { key: string; options: Row }[];
  limiterFault: unknown;
  /** Another hand's write, landing just before the named call — its own transaction, so a rollback here does not undo it. */
  race: { readonly call: string; readonly run: (tables: Tables) => void } | null;
  /** A fault the named call throws, once. */
  fault: { readonly call: string; readonly error: unknown } | null;
  /** The body's stream was stopped before its end. */
  cancelled: boolean;
  ids: number;
}
const CALLER = { id: 'user-made-up-caller', email: 'caller@made-up.example' };
const OTHER = { id: 'user-made-up-other', email: 'other@made-up.example' };
const REPO = { id: 4343001, name: 'kite-co/dock-app' } as const;
const HOOK_KEY = '1b2c3d4e5f6a7b8c';
const SECRET = createHash('sha256').update('a made-up secret of this file').digest('hex');
const EARLY = at('2026-10-01T00:00:00Z');
const hookOf = (userId: string, key: string): Hook => ({ id: `hook-${key}`, user_id: userId, hook_key: key, secret_cipher: cipher.encryptToken(SECRET), repo_id: BigInt(REPO.id), repo_name: REPO.name, last_delivery_at: EARLY, updated_at: EARLY });
const worldOf = (tables: Partial<Tables> = {}): World => ({
  hooks: [hookOf(CALLER.id, HOOK_KEY), hookOf(OTHER.id, 'ffeeddccbbaa9988')], tasks: [], facts: [], ...tables,
  email: CALLER.email, users: [CALLER, OTHER], calls: [], asked: [], lots: [], opened: [], audits: [], tries: new Map(), limited: [], limiterFault: null, race: null, fault: null, cancelled: false, ids: 0,
});

const clientVersion = Prisma.prismaVersion.client;
const uniqueViolation = (target: readonly string[], row: unknown): Error => new Prisma.PrismaClientKnownRequestError(`made-up: Unique constraint failed — row ${said(row)}`, { code: 'P2002', clientVersion, meta: { target } });
const notFound = (): Error => new Prisma.PrismaClientKnownRequestError('made-up: Record to update not found', { code: 'P2025', clientVersion });
/** A CHECK, a length or a foreign key the stand-in's database refuses, by name — its message carries the row, as Postgres's does. */
const refusal = (name: string, row: unknown): Error => new Prisma.PrismaClientUnknownRequestError(`made-up: new row violates "${name}" — failing row ${said(row)}`, { clientVersion });

// The work log's own CHECKs, as WORKLOG-01a's and WORKLOG-01b's migrations write them.
const KEY_CHECK = /^([A-Z][A-Za-z0-9]*(-[A-Za-z0-9]+)+|#[1-9][0-9]{0,6}|day-[0-9]{4}-[0-9]{2}-[0-9]{2})$/;
const REF_CHECK = /^(commit:[0-9a-f]{40}|pr:[1-9][0-9]{0,6}:(opened|merged|closed|live)|live:day-[0-9]{4}-[0-9]{2}-[0-9]{2}|text:[0-9a-f]{64})$/;
function checkTask(t: Task, world: World): void {
  if (t.key.length > 48 || !KEY_CHECK.test(t.key)) throw refusal('work_log_tasks_key_shape', t);
  if (Array.from(t.title).length > 500 || t.title.trim() === '') throw refusal('work_log_tasks_title_not_blank', t);
  if (!['asked', 'prompt_handed', 'building', 'stopped', 'reported', 'pr_open', 'merged', 'live', 'closed'].includes(t.status)) throw refusal('work_log_tasks_status_known', t);
  if (t.first_at.getTime() > t.last_at.getTime()) throw refusal('work_log_tasks_first_not_after_last', t);
  if (!world.users.some((u) => u.id === t.user_id)) throw refusal('work_log_tasks_user_id_fkey', t);
}
function checkFact(f: Fact, world: World): void {
  if (!['ask', 'prompt', 'report', 'stop', 'commit', 'pr_opened', 'pr_merged', 'pr_closed', 'live'].includes(f.kind)) throw refusal('work_log_events_kind_known', f);
  if (!['github', 'claude', 'import', 'hand'].includes(f.source)) throw refusal('work_log_events_source_known', f);
  if (f.ref.length > 90 || !REF_CHECK.test(f.ref)) throw refusal('work_log_events_ref_shape', f);
  if (!['pr_merged', 'pr_closed', 'live'].includes(f.kind) && (f.text === null || f.text.trim() === '')) throw refusal('work_log_events_text_not_blank', f);
  if (f.text !== null && Array.from(f.text).length > 100_000) throw refusal('work_log_events_text_100000', f);
  if (f.sha !== null && !/^[0-9a-f]{40}$/.test(f.sha)) throw refusal('work_log_events_sha_shape', f);
  if (f.kind === 'commit' && f.ref !== `commit:${f.sha}`) throw refusal('work_log_events_commit_ref_is_sha', f);
  if (f.kind.startsWith('pr_') && f.pr_number === null) throw refusal('work_log_events_pr_has_number', f);
  if (f.pr_number !== null && f.pr_number <= 0) throw refusal('work_log_events_pr_number_positive', f);
  if (f.task_id === null && f.kind !== 'commit') throw refusal('work_log_events_only_commits_wait', f);
  if (!world.users.some((u) => u.id === f.user_id)) throw refusal('work_log_events_user_id_fkey', f);
  if (f.task_id !== null && !world.tasks.some((t) => t.id === f.task_id)) throw refusal('work_log_events_task_id_fkey', f);
}

function matches(row: Row, where: Row): boolean {
  return Object.entries(where).every(([field, want]) => {
    const have = row[field];
    if (typeof want !== 'object' || want === null) return have === want;
    const { in: among, lte } = want as { in?: unknown; lte?: unknown };
    if (Array.isArray(among)) return among.includes(have);
    if (lte instanceof Date) return have instanceof Date && have.getTime() <= lte.getTime();
    throw new Error(`worklog01e: the stand-in reads no where of the shape ${said(want)}`);
  });
}
const sortable = (v: unknown): number | string => (v instanceof Date ? v.getTime() : typeof v === 'number' ? v : String(v));

/** A stand-in prisma: honours the where, the order and the select (a task's events nested) it is asked; refuses as the database's unique keys and CHECKs do; a transaction rolls back. */
function prismaOf(world: World) {
  let saved: Tables | null = null;
  const step = (call: string): void => {
    world.calls.push(call);
    const { race, fault: broken } = world;
    if (race !== null && race.call === call) {
      world.race = null;
      race.run(world);
      if (saved !== null) race.run(saved);
    }
    if (broken !== null && broken.call === call) {
      world.fault = null;
      throw broken.error;
    }
  };
  const picked = (call: string, row: Row, select: Row | undefined): Row => {
    if (select === undefined) return { ...row };
    return Object.fromEntries(Object.entries(select).map(([field, how]) => {
      if (how === true) return [field, row[field]];
      assert.equal(field, 'events', `the stand-in selects no ${field} of the shape ${said(how)}`);
      const { where, select: inner } = how as { where: Row; select: Row };
      world.asked.push({ call: `${call} → events`, where });
      return [field, world.facts.filter((f) => f.task_id === row.id && matches(f, where)).map((f) => picked(call, f, inner))];
    }));
  };
  const tableOf = <T extends Row>(prefix: string, name: string, of: 'users' | keyof Tables, check: (row: T) => void, uniques: readonly (readonly string[])[]) => {
    const rows = (): T[] => world[of] as unknown as T[];
    const called = (verb: string, where: Row): string => {
      const call = `${prefix}${name}.${verb}`;
      step(call);
      world.asked.push({ call, where });
      return call;
    };
    const first = async (verb: string, { where, orderBy, select }: { where: Row; orderBy?: Row[]; select?: Row }): Promise<Row | null> => {
      const call = called(verb, where);
      const found = rows().filter((r) => matches(r, where)).sort((a, b) => {
        for (const o of orderBy ?? []) {
          const [field, direction] = Object.entries(o)[0];
          const [x, y] = [sortable(a[field]), sortable(b[field])];
          if (x !== y) return (x < y ? -1 : 1) * (direction === 'desc' ? -1 : 1);
        }
        return 0;
      })[0];
      return found === undefined ? null : picked(call, found, select);
    };
    /** Rows created by one statement: all of them, or — one refused — none. */
    const insert = (call: string, data: readonly Row[], skipDuplicates: boolean): T[] => {
      const made: T[] = [];
      for (const d of data) {
        world.asked.push({ call: `${call} → data`, where: { user_id: d.user_id } });
        const row = { id: `made-up-${(world.ids += 1)}`, ...(of === 'facts' ? { task_id: null, text: null, sha: null, pr_number: null, branch: null } : {}), ...d } as unknown as T;
        check(row);
        const taken = uniques.find((fields) => [...rows(), ...made].some((r) => fields.every((f) => r[f] === row[f])));
        if (taken === undefined) made.push(row);
        else if (!skipDuplicates) throw uniqueViolation(taken, row);
      }
      rows().push(...made);
      return made;
    };
    const change = (where: Row, data: Row): T[] => {
      const hits = rows().filter((r) => matches(r, where));
      for (const hit of hits) check({ ...hit, ...data });
      for (const hit of hits) Object.assign(hit, data);
      return hits;
    };
    return {
      findFirst: (q: { where: Row; orderBy?: Row[]; select?: Row }) => first('findFirst', q),
      findUnique: (q: { where: Row; select?: Row }) => first('findUnique', q),
      findMany: async ({ where, select }: { where: Row; select?: Row }) => {
        const call = called('findMany', where);
        return rows().filter((r) => matches(r, where)).map((r) => picked(call, r, select));
      },
      create: async ({ data, select }: { data: Row; select?: Row }) => {
        const call = `${prefix}${name}.create`;
        step(call);
        return picked(call, insert(call, [data], false)[0], select);
      },
      createMany: async ({ data, skipDuplicates }: { data: Row[]; skipDuplicates?: boolean }) => {
        const call = `${prefix}${name}.createMany`;
        step(call);
        world.lots.push({ call, rows: data.length });
        return { count: insert(call, data, skipDuplicates === true).length };
      },
      update: async ({ where, data, select }: { where: Row; data: Row; select?: Row }) => {
        const call = called('update', where);
        const [hit] = change(where, data);
        if (hit === undefined) throw notFound();
        return picked(call, hit, select);
      },
      updateMany: async ({ where, data }: { where: Row; data: Row }) => {
        called('updateMany', where);
        return { count: change(where, data).length };
      },
    };
  };
  const models = (prefix: string) => ({
    users: tableOf<{ id: string; email: string }>(prefix, 'users', 'users', () => undefined, []),
    work_log_github_hooks: tableOf<Hook>(prefix, 'work_log_github_hooks', 'hooks', () => undefined, [['user_id'], ['hook_key']]),
    work_log_tasks: tableOf<Task>(prefix, 'work_log_tasks', 'tasks', (t) => checkTask(t, world), [['user_id', 'key']]),
    work_log_events: tableOf<Fact>(prefix, 'work_log_events', 'facts', (f) => checkFact(f, world), [['user_id', 'ref']]),
  });
  return {
    ...models(''),
    $transaction: async <T,>(run: (tx: unknown) => Promise<T>, options?: unknown): Promise<T> => {
      step('$transaction');
      world.opened.push(options);
      const before: Tables = { hooks: world.hooks.map((h) => ({ ...h })), tasks: world.tasks.map((t) => ({ ...t })), facts: world.facts.map((f) => ({ ...f })) };
      saved = before;
      try {
        return await run(models('tx.'));
      } catch (error) {
        Object.assign(world, before);
        throw error;
      } finally {
        saved = null;
      }
    },
  };
}

// ─── the routes, run ─────────────────────────────────────────────────────────

interface Answer { readonly status: number; readonly body: Row; readonly headers?: Record<string, string> }
/** The house's limiter refuses with its own error, its Retry-After on it. */
class StandInRateLimitError extends Error {
  constructor(readonly retryAfterSeconds: number) {
    super('made-up: over the limit');
    this.name = 'RateLimitError';
  }
}
const transpiled = new Map<string, string>();
type Handler = (request: Request, context?: { params: Promise<{ hook: string }> }) => Promise<Answer>;
/** A route, its code transpiled and run with every import handed in: the stand-ins, and the rules, the words, the cipher and the fail-closed line themselves. */
function routeOf(world: World, file: string): Handler {
  const prisma = prismaOf(world);
  const hand = (name: string): unknown => {
    switch (name) {
      case 'crypto': return { randomUUID };
      case 'next/server': return { NextResponse: { json: (body: Row, init?: { status?: number; headers?: Record<string, string> }): Answer => ({ status: init?.status ?? 200, body, ...(init?.headers === undefined ? {} : { headers: init.headers }) }) } };
      case '@/lib/prisma': return { prisma };
      case '@/lib/cookie-auth': return { getVerifiedEmail: async (): Promise<string | null> => { world.calls.push('getVerifiedEmail'); return world.email; } };
      case '@/lib/rateLimit': return {
        rateLimit: async (key: string, options: { limit: number; windowSeconds: number }): Promise<void> => {
          world.calls.push('rateLimit');
          world.limited.push({ key, options });
          if (world.limiterFault !== null) throw world.limiterFault;
          const count = (world.tries.get(key) ?? 0) + 1;
          world.tries.set(key, count);
          if (count > options.limit) throw new StandInRateLimitError(1_234);
        },
        RateLimitError: StandInRateLimitError,
      };
      case '@/lib/secrets/tokenCipher': return cipher;
      case '@/lib/audit/writeAuditLog': return { writeAuditLog: async (entry: Row): Promise<void> => { world.calls.push('audit'); world.audits.push(entry); } };
      case '@/lib/http/failClosedResponse': return { failClosedResponse: (stage: string, message: string, error: unknown, status?: number): Answer => { const failed = failClosed(stage, message, error, status); return { status: failed.status, body: failed.body as unknown as Row }; } };
      case '@/lib/worklog/worklog': return rules;
      case '@/lib/worklog/worklogWords': return words;
      case '@/lib/worklog/github': return github;
      case '@/lib/worklog/history': return history;
      case '@/lib/worklog/historyWords': return historyWords;
      default: throw new Error(`worklog01e: ${file} imports ${name} — not one it is handed`);
    }
  };
  let js = transpiled.get(file);
  if (js === undefined) {
    js = ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
    transpiled.set(file, js);
  }
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  return exported.POST as Handler;
}

/** A request whose body is a stream of the bytes: its read recorded as the call 'body', a read stopped seen. */
function requestOf(world: World, url: string, headers: Record<string, string>, bytes: Uint8Array, chunks = 1): Request {
  const size = Math.max(1, Math.ceil(bytes.byteLength / chunks));
  const parts: Uint8Array[] = [];
  for (let from = 0; from < bytes.byteLength; from += size) parts.push(bytes.slice(from, from + size));
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = parts.shift();
      if (next === undefined) controller.close();
      else controller.enqueue(next);
    },
    cancel() { world.cancelled = true; },
  }, { highWaterMark: 0 });
  let touched = false;
  return {
    url, headers: new Headers(headers),
    get body() {
      if (!touched) world.calls.push('body');
      touched = true;
      return stream;
    },
  } as unknown as Request;
}
interface Pressed { readonly query?: string; readonly file?: string; readonly bytes?: Uint8Array; readonly headers?: Record<string, string>; readonly chunks?: number }
/** The file sent as the panel sends it. */
const send = (world: World, { query = '?step=check', file = FILE, bytes, headers = {}, chunks }: Pressed = {}): Promise<Answer> =>
  routeOf(world, ROUTE)(requestOf(world, `https://made-up.example/api/worklog/history${query}`, { 'content-type': 'text/plain; charset=utf-8', ...headers }, bytes ?? bytesOf(file), chunks));
const check = (world: World, file: string = FILE): Promise<Answer> => send(world, { query: '?step=check', file });
const load = (world: World, file: string = FILE): Promise<Answer> => send(world, { query: '?step=load', file });

/** Run with the console caught; what was said comes back with the answer. */
async function heard<T>(run: () => Promise<T>): Promise<{ value: T; lines: unknown[][] }> {
  const lines: unknown[][] = [];
  const was = { log: console.log, info: console.info, warn: console.warn, error: console.error, debug: console.debug };
  const catchIt = (...args: unknown[]): void => { lines.push(args); };
  Object.assign(console, { log: catchIt, info: catchIt, warn: catchIt, error: catchIt, debug: catchIt });
  try {
    return { value: await run(), lines };
  } finally {
    Object.assign(console, was);
  }
}
/** Run with the console caught: nothing may be logged. */
async function quiet<T>(run: () => Promise<T>): Promise<T> {
  const { value, lines } = await heard(run);
  assert.deepEqual(lines, [], 'nothing was logged');
  return value;
}
const stateOf = (tables: Tables): string => said({ hooks: tables.hooks, tasks: tables.tasks, facts: tables.facts });
const GATE = ['getVerifiedEmail', 'users.findFirst', 'rateLimit', 'body'];

/** The caller's log before the load: a task typed by hand of a pull request's key; one GitHub opened under another key; a commit that waits. And another account's own rows, of the same keys and refs. */
function standing(): World {
  const mine = CALLER.id;
  const row = (userId: string, id: string, key: string, title: string, status: string, when: string): Task => ({ id, user_id: userId, key, title, status, first_at: at(when), last_at: at(when) });
  const told = (over: Partial<Fact> & Pick<Fact, 'id' | 'user_id' | 'task_id' | 'kind' | 'at' | 'ref'>): Fact => ({ source: 'github', text: null, sha: null, pr_number: null, branch: null, ...over });
  return worldOf({
    tasks: [
      row(mine, 'typed', 'DOCK-01', 'DOCK-01: as it was typed by hand', 'building', '2026-11-01T12:00:00Z'),
      row(mine, 'edited', 'SAIL-05', 'SAIL-05: mend the made-up sails', 'pr_open', '2026-11-05T08:30:00Z'),
      row(OTHER.id, 'others', 'KITE-02', 'KITE-02: another account\'s own', 'asked', '2026-11-01T12:00:00Z'),
    ],
    facts: [
      told({ id: 'f1', user_id: mine, task_id: 'typed', kind: 'ask', at: at('2026-11-01T12:00:00Z'), source: 'hand', ref: textRef('a made-up idea'), text: 'a made-up idea' }),
      told({ id: 'f2', user_id: mine, task_id: 'edited', kind: 'pr_opened', at: at('2026-11-05T08:30:00Z'), ref: 'pr:5:opened', text: 'SAIL-05: mend the made-up sails', pr_number: 5, branch: 'sails' }),
      told({ id: 'f3', user_id: mine, task_id: null, kind: 'commit', at: at('2026-11-05T14:05:00Z'), ref: commitRef('kite-b'), text: 'KITE-02: a longer tail', sha: shaOf('kite-b'), branch: 'kite-02' }),
      told({ id: 'f4', user_id: OTHER.id, task_id: 'others', kind: 'pr_merged', at: at('2026-11-01T12:00:00Z'), ref: 'pr:6:merged', sha: shaOf('another merge'), pr_number: 6, branch: 'main' }),
      told({ id: 'f5', user_id: OTHER.id, task_id: null, kind: 'commit', at: at('2026-11-05T14:05:00Z'), ref: commitRef('kite-b'), text: 'KITE-02: a longer tail', sha: shaOf('kite-b'), branch: 'kite-02' }),
      told({ id: 'f6', user_id: OTHER.id, task_id: 'others', kind: 'commit', at: at('2026-11-02T10:00:00Z'), ref: commitRef('dock-a'), text: 'DOCK-01: plane the made-up planks', sha: shaOf('dock-a'), branch: 'x' }),
    ],
  });
}
const rowsOf = (world: World, userId: string) => ({ tasks: world.tasks.filter((t) => t.user_id === userId), facts: world.facts.filter((f) => f.user_id === userId) });
/** An account's tasks, by key: its title, its status, its span, and its facts' refs. */
function logOf(world: World, userId: string = CALLER.id): Record<string, readonly [string, string, string, string, string[]]> {
  const { tasks, facts } = rowsOf(world, userId);
  return Object.fromEntries(tasks.map((t) => [t.key, [t.title, t.status, t.first_at.toISOString(), t.last_at.toISOString(), facts.filter((f) => f.task_id === t.id).map((f) => f.ref).sort()] as const]));
}
/** Every where and every created row, but the user's own lookup, names this account. */
function scopedTo(world: World, userId: string): void {
  const named = world.asked.filter((a) => !a.call.endsWith('users.findFirst'));
  assert.ok(named.length > 0, 'the stand-in saw the wheres');
  for (const { call, where } of named) assert.equal(where.user_id, userId, `${call} names the caller — ${said(where)}`);
}

// ─── R1 — the route ──────────────────────────────────────────────────────────

test('R1a THE GATE: no verified cookie 401 before any query; an email of no user 404 with the one lookup alone; each wrong step 400 before the limit and the body', async () => {
  for (const query of ['?step=check', '?step=load', '']) {
    const none = { ...standing(), email: null };
    assert.deepEqual(await quiet(() => send(none, { query })), { status: 401, body: { error: 'Unauthorized' } });
    assert.deepEqual(none.calls, ['getVerifiedEmail']);
    const nobody = { ...standing(), email: 'nobody@made-up.example' };
    assert.deepEqual(await quiet(() => send(nobody, { query })), { status: 404, body: { error: 'User not found' } });
    assert.deepEqual(nobody.calls, ['getVerifiedEmail', 'users.findFirst']);
  }
  for (const query of ['', '?', '?step=', '?step=Check', '?step=LOAD', '?step=load%20', '?step=both', '?steps=check', '?step=check&step=load', '?step=check&step=check']) {
    const world = standing();
    assert.deepEqual(await quiet(() => send(world, { query })), { status: 400, body: { error: 'step is check or load' } }, query);
    assert.deepEqual(world.calls, ['getVerifiedEmail', 'users.findFirst'], query);
  }
});

test('R1b THE LIMIT: thirty tries an hour an account, counted before the body — the thirty-first is 429 with Retry-After and no byte read; a fault of the limiter\'s own is the house\'s 500', async () => {
  const world = standing();
  for (let n = 1; n <= 30; n += 1) assert.equal((await quiet(() => check(world))).status, 200, `try ${n}`);
  assert.deepEqual([...world.tries], [[`worklog-history:${CALLER.id}`, 30]]);
  world.calls = [];
  assert.deepEqual(await quiet(() => load(world)), { status: 429, body: { error: 'Too many tries — wait an hour, then try again' }, headers: { 'Retry-After': '1234' } });
  assert.deepEqual(world.calls, ['getVerifiedEmail', 'users.findFirst', 'rateLimit'], 'no byte of the body was read');
  for (const { key, options } of world.limited) assert.deepEqual([key, options], [`worklog-history:${CALLER.id}`, { limit: 30, windowSeconds: 3600 }]);
  const broken = { ...standing(), limiterFault: new Error('made-up: the limiter is down') };
  const { value } = await heard(() => check(broken));
  assert.deepEqual([value.status, value.body.error], [500, 'Failed to load the past']);
  assert.ok(!broken.calls.includes('body'));
});

test('R1c THE FILE\'S SIZE AND ITS BYTES: over 4 MiB by the length declared, 413 with no byte read; by the bytes as they come, 413 where the cap is passed; at the cap it is read; bytes that are not UTF-8, 400', async () => {
  assert.equal(HISTORY_MAX_BYTES, 4_194_304);
  const TOO_LARGE = { status: 413, body: { error: 'The file is over 4 MiB — type --since=2026-01-01 after origin/main to load less' } };
  const declared = standing();
  assert.deepEqual(await quiet(() => send(declared, { headers: { 'content-length': '4194305' } })), TOO_LARGE);
  assert.deepEqual(declared.calls, GATE.slice(0, 3));
  const streamed = standing();
  assert.deepEqual(await quiet(() => send(streamed, { bytes: new Uint8Array(4_194_304 * 2).fill(120), chunks: 8 })), TOO_LARGE);
  assert.deepEqual([streamed.calls, streamed.cancelled], [GATE, true], 'the read stopped there');
  const padded = FILE + ' '.repeat(4_194_304 - bytesOf(FILE).byteLength);
  assert.equal((await quiet(() => check(standing(), padded))).status, 200, 'at the cap');
  const bytes = bytesOf(FILE);
  bytes[bytes.byteLength - 4] = 0xff;
  const bent = standing();
  assert.deepEqual(await quiet(() => send(bent, { bytes })), { status: 400, body: { error: NOT_THE_FILE } });
  assert.deepEqual(bent.calls, GATE);
});

test('R1d EACH REFUSAL OF A FILE is 400 in its words, for either step — after the limit, before any read of the log', async () => {
  for (const [what, file, refused] of REFUSED) {
    for (const query of ['?step=check', '?step=load']) {
      const world = standing();
      assert.deepEqual(await quiet(() => send(world, { query, file })), { status: 400, body: { error: refused } }, what);
      assert.deepEqual([world.calls, world.audits], [GATE, []], what);
    }
  }
});

test('R1e CHECK: the six numbers — and NOTHING is written: no transaction, no hookup row held, no audit row', async () => {
  const world = standing();
  const before = stateOf(world);
  assert.deepEqual(await quiet(() => check(world)), { status: 200, body: { pulls: 4, commits: 16, from: '2026-11-02', to: '2026-11-09', newPulls: 4, newCommits: 15 } });
  assert.deepEqual(world.calls, [...GATE, 'work_log_events.findMany', 'work_log_tasks.findMany'], 'the facts first, then the tasks');
  assert.deepEqual([stateOf(world), world.audits], [before, []]);
  scopedTo(world, CALLER.id);
  assert.deepEqual((await quiet(() => check(worldOf()))).body, { pulls: 4, commits: 16, from: '2026-11-02', to: '2026-11-09', newPulls: 4, newCommits: 16 }, 'an empty log');
});

test('R1f LOAD: one transaction, its statements in order — the hookup\'s row FIRST, the facts, the tasks, the new tasks, the new facts, the commit that waited, each task that changed — then ONE audit row of counts and days alone', async () => {
  const world = standing();
  const others = said(rowsOf(world, OTHER.id));
  assert.deepEqual(await quiet(() => load(world)), { status: 200, body: { pulls: 4, commits: 15 } });
  assert.deepEqual(world.calls, [
    ...GATE, '$transaction', 'tx.work_log_github_hooks.updateMany', 'tx.work_log_events.findMany', 'tx.work_log_tasks.findMany',
    'tx.work_log_tasks.createMany', 'tx.work_log_events.createMany', 'tx.work_log_events.updateMany', 'tx.work_log_tasks.update', 'tx.work_log_tasks.update', 'audit',
  ]);
  assert.deepEqual(world.opened, [{ maxWait: 10_000, timeout: 100_000 }]);
  assert.deepEqual(world.lots, [{ call: 'tx.work_log_tasks.createMany', rows: 7 }, { call: 'tx.work_log_events.createMany', rows: 19 }]);
  scopedTo(world, CALLER.id);
  assert.equal(said(rowsOf(world, OTHER.id)), others, 'another account\'s rows stand as they were');
  assert.deepEqual(world.hooks.map((h) => h.updated_at.getTime() > EARLY.getTime()), [true, false], 'the caller\'s hookup row alone was held');

  assert.deepEqual(logOf(world), {
    'DOCK-01': ['DOCK-01: as it was typed by hand', 'merged', '2026-11-01T12:00:00.000Z', '2026-11-03T08:00:00.000Z', [commitRef('dock-a'), commitRef('dock-b'), 'pr:3:merged', textRef('a made-up idea')].sort()],
    'SAIL-05': ['SAIL-05: mend the made-up sails', 'merged', '2026-11-05T08:00:00.000Z', '2026-11-05T10:00:00.000Z', [commitRef('sail-a'), 'pr:5:merged', 'pr:5:opened'].sort()],
    'KITE-02': ['KITE-02: a made-up kite tail', 'merged', '2026-11-05T12:00:00.000Z', '2026-11-06T08:00:00.000Z', [commitRef('kite-a'), commitRef('kite-takes-main'), commitRef('kite-b'), 'pr:6:merged'].sort()],
    'OAR-07': ['OAR-07: a made-up pair of oars', 'merged', '2026-11-06T09:00:00.000Z', '2026-11-07T08:00:00.000Z', [commitRef('oar-a'), commitRef('oar-nested'), commitRef('merge-8'), commitRef('oar-b'), 'pr:9:merged'].sort()],
    'day-2026-11-02': ['day-2026-11-02: other commits of that day', 'merged', '2026-11-02T09:00:00.000Z', '2026-11-02T09:00:00.000Z', [commitRef('root')]],
    'day-2026-11-03': ['day-2026-11-03: other commits of that day', 'merged', '2026-11-04T03:30:00.000Z', '2026-11-04T03:30:00.000Z', [commitRef('late')]],
    'day-2026-11-07': ['day-2026-11-07: other commits of that day', 'merged', '2026-11-07T09:00:00.000Z', '2026-11-07T09:00:00.000Z', [commitRef('squashed')]],
    'day-2026-11-08': ['day-2026-11-08: other commits of that day', 'merged', '2026-11-08T09:00:00.000Z', '2026-11-08T09:00:00.000Z', [commitRef('topic-a')]],
    'day-2026-11-09': ['day-2026-11-09: other commits of that day', 'merged', '2026-11-09T09:00:00.000Z', '2026-11-09T10:00:00.000Z', [commitRef('wrapped'), commitRef('parted')].sort()],
  });
  const mine = rowsOf(world, CALLER.id);
  const imported = mine.facts.filter((f) => f.source === 'import');
  assert.equal(imported.length, 19);
  assert.deepEqual([...new Set(imported.map((f) => said([f.kind, f.branch, f.task_id === null])))].sort(), ['["commit",null,false]', '["pr_merged",null,false]']);
  // The commit that waited is the row GitHub sent, on its task now: its own source, instant and branch kept.
  const joined = mine.facts.find((f) => f.ref === commitRef('kite-b'));
  assert.deepEqual([joined?.id, joined?.source, joined?.branch, joined?.at.toISOString(), mine.tasks.find((t) => t.id === joined?.task_id)?.key], ['f3', 'github', 'kite-02', '2026-11-05T14:05:00.000Z', 'KITE-02']);
  assert.deepEqual(world.audits, [{
    actor: { user_id: CALLER.id, email: CALLER.email, type: 'human_user' },
    action: { type: 'system_other', description: 'Loaded 4 pull requests and 15 commits from git history' },
    target: { table: 'work_log_tasks' },
    payload: { after: { pulls: 4, commits: 15, tasks: 7, from: '2026-11-02', to: '2026-11-09' } },
  }]);
});

test('R1g AGAIN: the same file adds nothing — 0 and 0, no write past the hookup\'s row, no audit row; the check says so too', async () => {
  const world = standing();
  await quiet(() => load(world));
  const { tasks, facts } = world;
  const before = said({ tasks, facts });
  world.calls = [];
  assert.deepEqual(await quiet(() => load(world)), { status: 200, body: { pulls: 0, commits: 0 } });
  assert.deepEqual(world.calls, [...GATE, '$transaction', 'tx.work_log_github_hooks.updateMany', 'tx.work_log_events.findMany', 'tx.work_log_tasks.findMany']);
  assert.deepEqual([said({ tasks: world.tasks, facts: world.facts }), world.audits.length], [before, 1]);
  assert.deepEqual((await quiet(() => check(world))).body, { pulls: 4, commits: 16, from: '2026-11-02', to: '2026-11-09', newPulls: 0, newCommits: 0 });
  // The past goes on: the file made again holds one pull request more, and that alone is loaded.
  const more = fileOf([...HISTORY, commit('buoy-a', 'parted', '2026-11-10T09:00:00Z', 'a made-up buoy'), pullMerge('merge-14', 'parted buoy-a', '2026-11-10T10:00:00Z', 14, 'BUOY-01: a made-up buoy')]);
  assert.deepEqual((await quiet(() => load(world, more))).body, { pulls: 1, commits: 1 });
  assert.equal(world.audits.length, 2);
});

test('R1h IN LOTS OF 1,000: 1,001 tasks and 1,001 facts are two statements each; 1,000 are one', async () => {
  const pulls = (count: number): string => fileOf(Array.from({ length: count }, (_, i) => pullMerge(`lot-${i}`, i === 0 ? 'none gone' : `lot-${i - 1} gone`, new Date(Date.UTC(2026, 9, 1) + i * 60_000).toISOString().replace('.000Z', 'Z'), i + 1, `a made-up change ${i + 1}`)));
  const over = worldOf();
  assert.deepEqual((await quiet(() => load(over, pulls(1_001)))).body, { pulls: 1_001, commits: 0 });
  assert.deepEqual(over.lots, [
    { call: 'tx.work_log_tasks.createMany', rows: 1_000 }, { call: 'tx.work_log_tasks.createMany', rows: 1 },
    { call: 'tx.work_log_events.createMany', rows: 1_000 }, { call: 'tx.work_log_events.createMany', rows: 1 },
  ]);
  assert.deepEqual([over.tasks.length, over.facts.length], [1_001, 1_001]);
  const exact = worldOf();
  await quiet(() => load(exact, pulls(1_000)));
  assert.deepEqual(exact.lots.map((l) => l.rows), [1_000, 1_000]);
});

test('R1i A DELIVERY THAT LANDS WHILE THE LOAD WAITS on the hookup\'s row is in the log the plan is made from — nothing is doubled; a task and its fact that land between the two reads do not stop the load', async () => {
  const landed = (tables: Tables): void => {
    tables.tasks.push({ id: 'delivered', user_id: CALLER.id, key: 'OAR-07', title: 'OAR-07: as GitHub told it', status: 'merged', first_at: at('2026-11-07T08:00:00Z'), last_at: at('2026-11-07T08:00:00Z') });
    tables.facts.push({ id: 'g1', user_id: CALLER.id, task_id: 'delivered', kind: 'pr_merged', at: at('2026-11-07T08:00:00Z'), source: 'github', ref: 'pr:9:merged', text: null, sha: shaOf('merge-9'), pr_number: 9, branch: 'main' });
  };
  const delivered = standing();
  delivered.race = { call: 'tx.work_log_github_hooks.updateMany', run: landed };
  assert.deepEqual(await quiet(() => load(delivered)), { status: 200, body: { pulls: 3, commits: 15 } });
  assert.deepEqual(logOf(delivered)['OAR-07'].slice(0, 2), ['OAR-07: as GitHub told it', 'merged']);
  const refs = rowsOf(delivered, CALLER.id).facts.map((f) => f.ref);
  assert.equal(new Set(refs).size, refs.length, 'each ref once');
  // A row typed by hand between the reads: the facts were read first, so none of them is on a task the second read has not seen.
  const typed = (tables: Tables): void => {
    tables.tasks.push({ id: 'typed-meanwhile', user_id: CALLER.id, key: 'NET-09', title: 'NET-09: typed meanwhile', status: 'asked', first_at: EARLY, last_at: EARLY });
    tables.facts.push({ id: 'h1', user_id: CALLER.id, task_id: 'typed-meanwhile', kind: 'ask', at: EARLY, source: 'hand', ref: textRef('typed meanwhile'), text: 'typed meanwhile', sha: null, pr_number: null, branch: null });
  };
  for (const [prefix, press] of [['tx.', load], ['', check]] as const) {
    for (const read of ['work_log_events.findMany', 'work_log_tasks.findMany']) {
      const world = standing();
      world.race = { call: `${prefix}${read}`, run: typed };
      assert.equal((await quiet(() => press(world))).status, 200, `${prefix}${read}`);
      assert.equal(world.race, null);
    }
  }
});

test('R1j A CREATE THE UNIQUE INDEX REFUSES — another hand wrote the same key meanwhile — is 500 in the house\'s words, nothing kept and nothing of a title logged; pressed again, it is right. A fault in the middle keeps nothing either', async () => {
  const meanwhile = (tables: Tables): void => { tables.tasks.push({ id: 'meanwhile', user_id: CALLER.id, key: 'OAR-07', title: 'OAR-07: typed meanwhile', status: 'asked', first_at: EARLY, last_at: EARLY }); };
  const world = standing();
  const before = standing();
  world.race = { call: 'tx.work_log_tasks.createMany', run: meanwhile };
  const { value, lines } = await heard(() => load(world));
  assert.deepEqual(value, { status: 500, body: { ok: false, stage: 'Work log history POST', error: 'Failed to load the past', message: 'Failed to load the past' } });
  meanwhile(before);
  assert.deepEqual([said(world.tasks), said(world.facts), world.audits], [said(before.tasks), said(before.facts), []], 'the other hand\'s row, and nothing of the load');
  assert.equal(lines.length, 1);
  assert.match(said(lines), /P2002/);
  for (const never of ['made-up', 'OAR-07', 'DOCK-01', 'typed meanwhile', shaOf('merge-9')]) assert.ok(!said(lines).includes(never), `the log line holds no "${never}"`);
  assert.deepEqual(await quiet(() => load(world)), { status: 200, body: { pulls: 4, commits: 15 } });
  assert.deepEqual(logOf(world)['OAR-07'].slice(0, 2), ['OAR-07: typed meanwhile', 'merged']);

  for (const call of ['tx.work_log_events.createMany', 'tx.work_log_events.updateMany', 'tx.work_log_tasks.update']) {
    const broken = standing();
    const was = stateOf(broken);
    broken.fault = { call, error: new Error('made-up: the database went away with OAR-07: a made-up pair of oars') };
    const failed = await heard(() => load(broken));
    assert.deepEqual([failed.value.status, stateOf(broken), broken.audits], [500, was, []], call);
    assert.ok(!said(failed.lines).includes('OAR-07'), call);
  }
});

test('R1k AN ACCOUNT WITH NO HOOKUP loads the same — there is no row to hold; and a file that only finds a waiting commit its row says 0 and 0, and leaves its audit row', async () => {
  const world = { ...standing(), hooks: [] };
  assert.deepEqual(await quiet(() => load(world)), { status: 200, body: { pulls: 4, commits: 15 } });
  assert.deepEqual([world.calls.at(-1), Object.keys(logOf(world)).length], ['audit', 9]);
  // A commit pushed to a branch waits in the log; the main line took it in with no pull request, so the file has it on its day's row.
  const waits = worldOf({ facts: [{ id: 'w', user_id: CALLER.id, task_id: null, kind: 'commit', at: at('2026-11-02T09:00:00Z'), source: 'github', ref: commitRef('root'), text: 'Lay the made-up keel', sha: shaOf('root'), pr_number: null, branch: 'keel' }] });
  assert.deepEqual(await quiet(() => load(waits, recordOf(madeUp('root')))), { status: 200, body: { pulls: 0, commits: 0 } });
  assert.deepEqual(logOf(waits), { 'day-2026-11-02': ['day-2026-11-02: other commits of that day', 'merged', '2026-11-02T09:00:00.000Z', '2026-11-02T09:00:00.000Z', [commitRef('root')]] });
  assert.deepEqual(waits.audits.map((a) => a.payload), [{ after: { pulls: 0, commits: 0, tasks: 1, from: '2026-11-02', to: '2026-11-02' } }], 'a write is never without its audit row');
});

// ─── R2 — the route, by content ──────────────────────────────────────────────

test('R2 THE ROUTE, BY CONTENT: POST alone, opening with the gate; every prisma call names the caller; no skipDuplicates, no fetch, no paid call; nothing logged but through faultOf; behind the cookie, not public', () => {
  const route = code(ROUTE);
  assert.deepEqual([...route.matchAll(/^export (?:async )?(?:const|function) (\w+)/gm)].map((m) => m[1]), ['maxDuration', 'POST']);
  assert.match(route, /^export const maxDuration = 120;$/m);
  const post = functionBody(route, 'POST') ?? '';
  assert.ok(post.startsWith(`export async function POST(request: Request) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
`), 'the gate, the house\'s way, before anything is read');
  // Every call on the work log, its first argument read to its end: the caller is in its where, or in the rows it creates.
  const calls = [...route.matchAll(/\b(?:prisma|tx|db)\.(work_log_\w+)\.(\w+)\(\{ (.*?) \}\);/g)].map((m) => ({ on: `${m[1]}.${m[2]}`, asked: m[3] }));
  assert.deepEqual(calls.map((c) => c.on), [
    'work_log_events.findMany', 'work_log_tasks.findMany', 'work_log_github_hooks.updateMany', 'work_log_tasks.createMany', 'work_log_events.createMany', 'work_log_events.updateMany', 'work_log_tasks.update',
  ]);
  assert.equal([...route.matchAll(/\b(?:prisma|tx|db)\.\w+\.\w+\(/g)].length, calls.length + 1, 'and the user\'s own lookup: no other');
  for (const { on, asked } of calls) {
    if (on.endsWith('.createMany')) assert.equal(asked, 'data: lot', on);
    else assert.match(asked, /^where: \{ (?:id, )?user_id: (?:userId|user\.id)[ ,]/, on);
  }
  assert.match(route, /planned\.tasks\.map\(\(task\) => \(\{ id: randomUUID\(\), user_id: user\.id, \.\.\.task \}\)\)/);
  assert.match(route, /planned\.facts\.map\(\(\{ key, fact \}\) => \(\{ user_id: user\.id, task_id: taskIdOf\(key\), source: IMPORT_SOURCE, \.\.\.fact \}\)\)/);
  assert.match(post, /await logAsRead\(prisma, user\.id\)/);
  assert.match(post, /await logAsRead\(tx, user\.id\)/);
  assert.doesNotMatch(route, /skipDuplicates|\bfetch\(|console\.|\$queryRaw|\$executeRaw|deleteMany|\.delete\(/);
  assert.deepEqual([...route.matchAll(/from '([^']+)'/g)].map((m) => m[1]), [
    'crypto', 'next/server', '@prisma/client', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/rateLimit', '@/lib/audit/writeAuditLog', '@/lib/http/failClosedResponse', '@/lib/worklog/worklog', '@/lib/worklog/history', '@/lib/worklog/historyWords',
  ]);
  assert.match(post, /\} catch \(error\) \{\n {4}return failClosedResponse\('Work log history POST', 'Failed to load the past', faultOf\(error\)\);\n {2}\}\n\}$/);
  assert.equal([...route.matchAll(/failClosedResponse\(/g)].length, 1);
  // Why the facts are read first is said where they are read.
  assert.match(comments(ROUTE).replace(/\s*\n\s*/g, ' '), /No route deletes a task, so a fact read first always finds its task in the read after it\./);
  const open = /const PUBLIC_PATHS\b[^=]*= \[([\s\S]*?)\n\];/.exec(code(MIDDLEWARE));
  assert.ok(open !== null, 'the middleware\'s public paths');
  for (const [, path] of open[1].matchAll(/'([^']+)'/g)) assert.ok(!'/api/worklog/history'.startsWith(path) || path === '/', `${path} does not open the route`);
  // The rules are pure: no database, no clock, no console.
  assert.deepEqual([...code(RULES).matchAll(/from '([^']+)'/g)].map((m) => m[1]), ['./github', './worklog', './historyWords', './worklogWords']);
  assert.doesNotMatch(code(RULES), /console\.|Date\.now|new Date\(\)|process\.|prisma/);
  assert.doesNotMatch(code(WORDS), /\bimport\b/, 'the words import nothing');
});

// ─── H1 — the webhook ────────────────────────────────────────────────────────

const deliver = (world: World, event: string, payload: Row): Promise<Answer> => {
  const bytes = bytesOf(JSON.stringify({ ...payload, repository: { id: REPO.id, full_name: REPO.name, default_branch: 'main' } }));
  const signature = `sha256=${createHmac('sha256', SECRET).update(bytes).digest('hex')}`;
  const headers = { 'content-type': 'application/json', 'x-github-event': event, 'x-github-delivery': '3c4d5e6f-1a2b-4c3d-8e9f-0a1b2c3d4e5f', 'x-hub-signature-256': signature };
  return routeOf(world, HOOK_ROUTE)(requestOf(world, `https://made-up.example/api/webhooks/github/${HOOK_KEY}`, headers, bytes), { params: Promise.resolve({ hook: HOOK_KEY }) });
};
const deployed = (sha: string, when: string): Row => ({ deployment_status: { state: 'success', created_at: when }, deployment: { sha, environment: 'Production' } });
const mergedPull = (number: number, title: string, opened: string, mergedAt: string): Row => ({
  action: 'closed', number,
  pull_request: { title, state: 'closed', created_at: opened, merged: true, merged_at: mergedAt, merge_commit_sha: shaOf(`merge-${number}`), closed_at: mergedAt, head: { ref: `branch-${number}`, repo: { id: REPO.id } }, base: { ref: 'main', repo: { id: REPO.id } } },
});
/** The work log's rows, without the hookup's own instants. */
const workOf = (world: World): string => said({ tasks: world.tasks, facts: world.facts });

test('H1a A DEPLOY OF A MERGE LOADED FROM THE PAST answers GitHub 200, adds nothing and moves nothing', async () => {
  const world = worldOf();
  await quiet(() => load(world));
  const before = workOf(world);
  for (const id of ['merge-3', 'merge-9']) assert.deepEqual(await quiet(() => deliver(world, 'deployment_status', deployed(shaOf(id), '2026-11-20T10:00:00Z'))), { status: 200, body: { ok: true, event: 'deployment_status', added: 0, skipped: 0 } }, id);
  assert.equal(workOf(world), before);
});

test('H1b A DEPLOY OF A PULL REQUEST GITHUB MERGED goes live with the ones GitHub merged before it — and with none loaded from the past, not even one that named the branch', async () => {
  const world = worldOf();
  await quiet(() => load(world));
  // A row no load makes: a merge of the past that names the branch. The deploy is told by the source, not by the branch that is missing.
  world.tasks.push({ id: 'bent', user_id: CALLER.id, key: '#2', title: 'a made-up past merge', status: 'merged', first_at: EARLY, last_at: EARLY });
  world.facts.push({ id: 'bent-fact', user_id: CALLER.id, task_id: 'bent', kind: 'pr_merged', at: EARLY, source: 'import', ref: 'pr:2:merged', text: null, sha: shaOf('merge-2'), pr_number: 2, branch: 'main' });
  const past = logOf(world);
  assert.equal((await quiet(() => deliver(world, 'pull_request', mergedPull(41, 'LAMP-01: a made-up lamp', '2026-11-20T08:00:00Z', '2026-11-20T09:00:00Z')))).status, 200);
  assert.equal((await quiet(() => deliver(world, 'pull_request', mergedPull(42, 'LAMP-02: a made-up wick', '2026-11-21T08:00:00Z', '2026-11-21T09:00:00Z')))).status, 200);
  assert.deepEqual(await quiet(() => deliver(world, 'deployment_status', deployed(shaOf('merge-42'), '2026-11-21T10:00:00Z'))), { status: 200, body: { ok: true, event: 'deployment_status', added: 2, skipped: 0 } });
  const { 'LAMP-01': lamp, 'LAMP-02': wick, ...rest } = logOf(world);
  assert.deepEqual([lamp[1], wick[1]], ['live', 'live']);
  assert.deepEqual(rest, past, 'every row of the past as it was: Merged');
  assert.deepEqual(world.facts.filter((f) => f.kind === 'live').map((f) => f.ref).sort(), ['pr:41:live', 'pr:42:live']);
  const before = workOf(world);
  assert.deepEqual((await quiet(() => deliver(world, 'deployment_status', deployed(shaOf('merge-2'), '2026-11-22T10:00:00Z')))).body, { ok: true, event: 'deployment_status', added: 0, skipped: 0 });
  assert.equal(workOf(world), before);
});

test('H1c THE FILE: its two reads of a merge name source \'github\' on their own lines; its length and its four cited lines are as they were; its header and logDeploy\'s own line say what a deploy moves, dated', () => {
  const lines = code(HOOK_ROUTE).split('\n');
  assert.equal(lines.length - 1, 252, 'line for line');
  assert.equal(lines[138], "    where: { user_id: userId, kind: 'pr_merged', source: 'github', sha: deploy.sha },");
  assert.equal(lines[145], "    where: { user_id: userId, kind: 'pr_merged', source: 'github', branch: merged.branch, at: { lte: merged.at } },");
  assert.deepEqual([110, 129, 157, 220].map((n) => lines[n - 1]), [
    '  const { count } = await tx.work_log_events.createMany({ data: rowsOf(userId, taskId, facts), skipDuplicates: true });',
    '  const { count } = await tx.work_log_events.createMany({ data: rowsOf(userId, taskId, facts), skipDuplicates: true });',
    '  const { count } = await tx.work_log_events.createMany({ data: rows, skipDuplicates: true });',
    '      const bind = await tx.work_log_github_hooks.updateMany({',
  ]);
  const notes = comments(HOOK_ROUTE).split('\n');
  assert.match(notes[37], /WORKLOG-01e \(2026-12-24\): it moves only PRs GitHub told the log of, never one loaded from git history\.$/);
  assert.match(notes[135], /PRs GitHub told the log of alone \(source 'github'\).*WORKLOG-01e, 2026-12-24/);
});

// ─── V1 — the panel and the chip, rendered ───────────────────────────────────

const NOOP = (): void => undefined;
const PANEL_PROPS: HistoryPanelProps = { said: { kind: 'none' }, onChoose: NOOP, onLoad: NOOP, copied: null, onCopy: NOOP };
const panel = (over: Partial<HistoryPanelProps> = {}): string => renderToStaticMarkup(React.createElement(HistoryPanel, { ...PANEL_PROPS, ...over }));
const VIEW: WorkLogViewProps = {
  read: { kind: 'read', rows: [] }, zone: 'UTC', filters: NO_WORKLOG_FILTERS, onFilters: NOOP, sort: null, onSort: NOOP, openFilter: null, onOpenFilter: NOOP,
  adding: false, onToggleAdding: NOOP, blank: EMPTY_BLANK, onBlank: NOOP, blankRefused: null, blankSaving: false, onSaveBlank: NOOP, onCancelBlank: NOOP,
  opened: null, onOpenCell: NOOP, texts: null, draft: '', onDraft: NOOP, draftRefused: null, draftSaving: false, onSaveDraft: NOOP, onCloseCell: NOOP,
  picks: new Map(), rowRefused: new Map(), onPickStatus: NOOP, connecting: false, onToggleConnecting: NOOP,
  github: { hookup: { kind: 'reading' }, origin: null, secret: { kind: 'dots' }, onShow: NOOP, onHide: NOOP, copy: null, onCopyAddress: NOOP, onCopySecret: NOOP, asking: false, onAsk: NOOP, onKeep: NOOP, onRenew: NOOP, renewing: false, renewRefused: null },
  loadingPast: false, onToggleLoadingPast: NOOP, past: PANEL_PROPS,
};
const view = (over: Partial<WorkLogViewProps> = {}): string => renderToStaticMarkup(React.createElement(WorkLogView, { ...VIEW, ...over }));
const escaped = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const marked = (name: string): string => `data-worklog-${name}="true"`;
const drawn = (html: string, name: string): boolean => html.includes(marked(name));
/** The opening tag of the element a marker is on, and the text inside it. */
function tagOf(html: string, name: string): string {
  const here = html.indexOf(marked(name));
  assert.ok(here >= 0, `${name} is drawn`);
  return html.slice(html.lastIndexOf('<', here), html.indexOf('>', here) + 1);
}
function textOf(html: string, name: string): string {
  const tag = tagOf(html, name);
  const start = html.indexOf(tag) + tag.length;
  return html.slice(start, html.indexOf('</', start));
}
const CHECK: HistoryCheck = { pulls: 1_234, commits: 5_678, from: '2026-01-02', to: '2026-11-09', newPulls: 1, newCommits: 1 };
const DONE: HistoryCheck = { ...CHECK, newPulls: 0, newCommits: 0 };
/** What is drawn under the two steps. */
const UNDER = ['past-checking', 'past-in-file', 'past-new', 'past-load', 'past-loading', 'past-loaded', 'past-refused'];
const under = (html: string): string[] => UNDER.filter((name) => drawn(html, name));

test('V1a THE TWO STEPS, whatever is said of the file: the title; the command\'s exact characters and its copy, the line on another branch\'s name; the file\'s line and one box for a text file', () => {
  assert.equal(HISTORY_COMMAND, "git fetch -q origin && git log origin/main --format='%H%x1f%P%x1f%cI%x1f%B%x1e' > ~/Desktop/work-history.txt");
  const states: PastSaid[] = [{ kind: 'none' }, { kind: 'checking' }, { kind: 'checked', check: CHECK }, { kind: 'loading', check: CHECK }, { kind: 'loaded', loaded: { pulls: 1, commits: 1 } }, { kind: 'refused', words: 'made up' }];
  for (const state of states) {
    const html = panel({ said: state });
    assert.equal(textOf(html, 'past-title'), 'Load the past');
    assert.deepEqual([...html.matchAll(/data-worklog-past-line="([a-z]+)"/g)].map((m) => m[1]), ['command', 'file']);
    assert.equal(textOf(html, 'past-command'), escaped(HISTORY_COMMAND));
    let from = -1;
    for (const sentence of ['In Terminal, go to the folder of your project. Paste this and press Enter:', HISTORY_COMMAND, 'If your main branch has another name, type it in place of main.', 'It saves work-history.txt on your Desktop. Choose that file here:']) {
      const next = html.indexOf(escaped(sentence), from + 1);
      assert.ok(next > from, `"${sentence}", in order`);
      from = next;
    }
    assert.match(tagOf(html, 'past-branch'), /text-text-muted/);
    assert.match(tagOf(html, 'past-command'), /font-mono[^"]*bg-bg-row[^"]*break-all/, 'mono, tinted, broken anywhere');
    assert.equal([...html.matchAll(/<input /g)].length, 1);
    assert.match(tagOf(html, 'past-file'), /^<input type="file" accept="\.txt,text\/plain"/);
    // Shut while a file is read or loaded.
    assert.equal(/disabled=""/.test(tagOf(html, 'past-file')), state.kind === 'checking' || state.kind === 'loading', state.kind);
  }
  // The dress of GitHub's panel.
  const dress = (html: string, name: string): string | undefined => /class="([^"]*)"/.exec(tagOf(html, name))?.[1];
  const both = view({ connecting: true, loadingPast: true });
  assert.deepEqual([dress(both, 'past'), dress(both, 'past-title')], [dress(both, 'github'), dress(both, 'github-title')]);
});

test('V1b THE SIX STATES, each drawing its own words alone: nothing; reading; what it holds and what is new, with "load it"; loading; what was loaded; the refusal in red', () => {
  assert.deepEqual(under(panel()), []);
  const checking = panel({ said: { kind: 'checking' } });
  assert.deepEqual([under(checking), textOf(checking, 'past-checking')], [['past-checking'], 'Reading the file…']);
  const checked = panel({ said: { kind: 'checked', check: CHECK } });
  assert.deepEqual(under(checked), ['past-in-file', 'past-new', 'past-load']);
  assert.equal(textOf(checked, 'past-in-file'), 'In this file: 1,234 pull requests and 5,678 commits, 2026-01-02 to 2026-11-09.');
  assert.equal(textOf(checked, 'past-new'), 'New to your log: 1 pull request and 1 commit.');
  assert.equal(textOf(checked, 'past-load'), 'load it');
  assert.doesNotMatch(tagOf(checked, 'past-load'), /disabled=""/);
  const nothing = panel({ said: { kind: 'checked', check: DONE } });
  assert.deepEqual(under(nothing), ['past-in-file', 'past-new', 'past-load']);
  assert.equal(textOf(nothing, 'past-new'), 'All of it is in your log already.');
  assert.match(tagOf(nothing, 'past-load'), /disabled=""/, 'shut: nothing is new');
  const loading = panel({ said: { kind: 'loading', check: CHECK } });
  assert.deepEqual([under(loading), textOf(loading, 'past-loading')], [['past-in-file', 'past-new', 'past-load', 'past-loading'], 'Loading…']);
  assert.match(tagOf(loading, 'past-load'), /disabled="" aria-busy="true"/, 'shut while it loads');
  const loaded = panel({ said: { kind: 'loaded', loaded: { pulls: 2, commits: 1 } } });
  assert.deepEqual([under(loaded), textOf(loaded, 'past-loaded')], [['past-loaded'], 'Loaded 2 pull requests and 1 commit.']);
  assert.match(tagOf(loaded, 'past-loaded'), /font-semibold/);
  const refused = panel({ said: { kind: 'refused', words: 'Commit 2 of the file is not what the command writes' } });
  assert.deepEqual([under(refused), textOf(refused, 'past-refused')], [['past-refused'], 'Commit 2 of the file is not what the command writes']);
  assert.match(tagOf(refused, 'past-refused'), /text-brand-red/);
});

test('V1c ONE AND MANY in the words; what is new is new while either count is; the two answers\' readers give null for any other shape', () => {
  assert.deepEqual([[0, 0], [1, 1], [1, 2], [2, 1], [1_000, 12_345]].map(([p, c]) => pastCountWords(p, c)), [
    '0 pull requests and 0 commits', '1 pull request and 1 commit', '1 pull request and 2 commits', '2 pull requests and 1 commit', '1,000 pull requests and 12,345 commits',
  ]);
  assert.deepEqual([DONE, { ...DONE, newPulls: 1 }, { ...DONE, newCommits: 1 }].map(isNothingNew), [true, false, false]);
  assert.deepEqual(historyCheckOf({ ...CHECK, more: 'and more' }), CHECK);
  assert.deepEqual(historyCheckOf(DONE), DONE);
  assert.deepEqual(historyLoadedOf({ pulls: 0, commits: 3 }), { pulls: 0, commits: 3 });
  for (const other of [null, undefined, 'x', 7, [], {}, { ...CHECK, pulls: -1 }, { ...CHECK, commits: 1.5 }, { ...CHECK, newPulls: '1' }, { ...CHECK, newCommits: null }, { ...CHECK, from: '' }, { ...CHECK, to: '2026-11-9' }, { ...CHECK, from: 20261102 }]) assert.equal(historyCheckOf(other), null, said(other));
  for (const other of [null, [], {}, { pulls: 1 }, { pulls: 1, commits: -1 }, { pulls: 0.5, commits: 1 }, { pulls: '1', commits: 1 }, { pulls: Number.NaN, commits: 1 }]) assert.equal(historyLoadedOf(other), null, said(other));
});

test('V1d THE COPY: asked for, taken — "copied" — or refused by the browser, said in red', () => {
  assert.deepEqual([textOf(panel(), 'past-copy'), drawn(panel(), 'past-not-copied')], ['copy', false]);
  const taken = panel({ copied: true });
  assert.deepEqual([textOf(taken, 'past-copy'), drawn(taken, 'past-not-copied')], ['copied', false]);
  const refused = panel({ copied: false });
  assert.deepEqual([textOf(refused, 'past-copy'), textOf(refused, 'past-not-copied')], ['copy', escaped('Not copied — select it and copy it by hand.')]);
  assert.match(tagOf(refused, 'past-not-copied'), /text-brand-red/);
});

/** Every element of a drawn tree, by the marker it carries. */
function elementOf(node: React.ReactNode, name: string): Record<string, unknown> {
  const found: Record<string, unknown>[] = [];
  const walk = (n: React.ReactNode): void => {
    if (Array.isArray(n)) n.forEach(walk);
    else if (React.isValidElement<Record<string, unknown>>(n)) {
      if (n.props[`data-worklog-${name}`] === true) found.push(n.props);
      walk(n.props.children as React.ReactNode);
    }
  };
  walk(node);
  assert.equal(found.length, 1, `one ${name}`);
  return found[0];
}

test('V1e WHAT IS PRESSED reaches its caller: the file chosen, or none; the box pressed lets go of the file before it, so the same file made again is a choice again; "load it"; "copy"', () => {
  const chosen: unknown[] = [];
  const pressed: string[] = [];
  const tree = HistoryPanel({ said: { kind: 'checked', check: CHECK }, onChoose: (file) => { chosen.push(file); }, onLoad: () => { pressed.push('load'); }, copied: null, onCopy: () => { pressed.push('copy'); } });
  const box = elementOf(tree, 'past-file') as { onClick: (e: unknown) => void; onChange: (e: unknown) => void };
  const file = { name: 'work-history.txt' };
  box.onChange({ target: { files: [file] } });
  box.onChange({ target: { files: [] } });
  const target = { value: 'C:\\fakepath\\work-history.txt' };
  box.onClick({ currentTarget: target });
  assert.deepEqual([chosen, target.value], [[file, null, null], '']);
  (elementOf(tree, 'past-load') as { onClick: () => void }).onClick();
  (elementOf(tree, 'past-copy') as { onClick: () => void }).onClick();
  assert.deepEqual(pressed, ['load', 'copy']);
});

test('V1f THE CHIP: "load the past" after "connect GitHub", pressed or not — its panel drawn only while it is pressed, under GitHub\'s when both are open, above the log', () => {
  const closed = view();
  assert.equal(textOf(closed, 'load-past'), 'load the past');
  assert.match(tagOf(closed, 'load-past'), /aria-pressed="false"/);
  assert.ok(closed.indexOf(marked('add')) < closed.indexOf(marked('connect')) && closed.indexOf(marked('connect')) < closed.indexOf(marked('load-past')), 'the third chip');
  assert.equal(drawn(closed, 'past'), false);
  const looks = (html: string, name: string): string | undefined => /class="([^"]*)"/.exec(tagOf(html, name))?.[1];
  const both = view({ connecting: true, loadingPast: true });
  assert.match(tagOf(both, 'load-past'), /aria-pressed="true"/);
  assert.deepEqual([looks(closed, 'load-past'), looks(both, 'load-past')], [looks(closed, 'connect'), looks(both, 'connect')], 'the looks of the chip beside it, pressed and not');
  assert.notEqual(looks(closed, 'load-past'), looks(both, 'load-past'));
  assert.ok(both.indexOf(marked('github')) < both.indexOf(marked('past')) && both.indexOf(marked('past')) < both.indexOf(marked('empty')), 'under GitHub\'s, above the log');
  const alone = view({ loadingPast: true, past: { ...PANEL_PROPS, said: { kind: 'checked', check: CHECK } } });
  assert.deepEqual([drawn(alone, 'github'), drawn(alone, 'past'), textOf(alone, 'past-new')], [false, true, 'New to your log: 1 pull request and 1 commit.']);
});

test('V1g EVERY SENTENCE comes from historyWords.ts: none is typed in the panel, the table, the route or the rules, and the panel holds no bare text', () => {
  const constants = Object.values<unknown>(historyWords).filter((w): w is string => typeof w === 'string');
  assert.equal(constants.length, 13, 'the command, the chip and the panel\'s own eight, and the four refusals that name nothing');
  const parts = ['In this file:', 'New to your log:', 'All of it is in your log already', 'Loaded $', 'from git history', 'other commits of that day', 'pull requests', 'of the file is not what the command writes', 'has no title in the file', 'has a title over', 'is merged twice'];
  for (const file of [PANEL, TABLE, ROUTE, RULES]) {
    // The route's one fixed line of its own is the house's fault line.
    const typed = code(file).replace("'Failed to load the past'", "''");
    for (const sentence of [...constants, ...parts]) assert.ok(!typed.includes(sentence), `${file} types "${sentence}"`);
  }
  assert.doesNotMatch(code(PANEL), />[^<>{}]*[A-Za-z][^<>{}]*<\//, 'no bare text between two tags');
  assert.deepEqual([...code(PANEL).matchAll(/from '([^']+)'/g)].map((m) => m[1]), ['@/components/table/DataTable', '@/lib/worklog/historyWords', '@/lib/worklog/worklogWords']);
});

// ─── C1 — the container, by content ──────────────────────────────────────────

test('C1 THE CONTAINER, BY CONTENT: the file and what is said of it are one state; a file over the cap is never sent; an answer is kept only for the file still chosen; the same file is loaded; the log is read again after a load; nothing is read of the rules', () => {
  const table = code(TABLE);
  const between = (from: string, to: string): string => {
    const start = table.indexOf(from);
    const end = table.indexOf(to, start);
    assert.ok(start > 0 && end > start, from);
    return table.slice(start, end);
  };
  assert.match(table, /const \[chosen, setChosen\] = useState<ChosenFile \| null>\(null\);/);
  assert.match(table, /interface ChosenFile \{\n {2}readonly file: File;\n {2}readonly said: PastSaid;\n\}/);
  // A late answer finds another file chosen, or none, and is dropped.
  assert.match(table, /const sayOf = \(file: File, said: PastSaid\) => setChosen\(\(now\) => \(now !== null && now\.file === file \? \{ file, said \} : now\)\);/);

  const choose = between('const chooseFile = async (file: File | null) => {', 'const loadFile = async () => {');
  const capped = choose.indexOf("if (file.size > HISTORY_MAX_BYTES) {\n      setChosen({ file, said: { kind: 'refused', words: FILE_TOO_LARGE_WORDS } });\n      return;\n    }");
  const sent = choose.indexOf("const answer = await sendFile(file, 'check', historyCheckOf);");
  assert.ok(capped > 0 && sent > capped, 'over the cap: refused here, before it is sent');
  assert.match(choose, /if \(file === null\) \{\n {6}setChosen\(null\);\n {6}return;\n {4}\}/);
  assert.match(choose, /await sendFile\(file, 'check', historyCheckOf\);\n {4}sayOf\(file, 'read' in answer \? \{ kind: 'checked', check: answer\.read \} : \{ kind: 'refused', words: answer\.words \}\);\n {2}\};/);

  const loading = between('const loadFile = async () => {', 'return (');
  assert.match(loading, /if \(chosen === null \|\| chosen\.said\.kind !== 'checked'\) return;\n {4}const \{ file, said \} = chosen;/, 'the same file, once checked');
  assert.match(loading, /const answer = await sendFile\(file, 'load', historyLoadedOf\);\n {4}sayOf\(file, 'read' in answer \? \{ kind: 'loaded', loaded: answer\.read \} : \{ kind: 'refused', words: answer\.words \}\);\n {4}setWrites\(\(n\) => n \+ 1\);\n {2}\};/, 'the log is read again, whatever it answered');

  // The file itself is the body, as text; an answer of no known shape, or none, is said in the log's own words.
  assert.match(table, /^const HISTORY_URL = '\/api\/worklog\/history';$/m);
  assert.match(table, /const a = await askRoute\(`\$\{HISTORY_URL\}\?step=\$\{step\}`, \{ method: 'POST', headers: \{ 'content-type': 'text\/plain; charset=utf-8' \}, body: file \}\);\n {4}if \(a\.kind !== 'yes'\) return \{ words: refusedOf\(a\)\.words \};\n {4}const read = readerOf\(a\.body\);\n {4}return read === null \? \{ words: WRITE_FAILED_WORDS \} : \{ read \};/);
  assert.equal([...table.matchAll(/HISTORY_URL/g)].length, 2, 'asked in one place');
  // The panel closed forgets the file, what was said of it, and the copy.
  assert.match(table, /const toggleLoadingPast = \(\) => \{\n {4}setLoadingPast\(\(open\) => !open\);\n {4}setChosen\(null\);\n {4}setCommandCopied\(null\);\n {2}\};/);
  assert.match(table, /await navigator\.clipboard\.writeText\(HISTORY_COMMAND\);\n {6}setCommandCopied\(true\);\n {4}\} catch \{\n {6}setCommandCopied\(false\);/, 'a refused copy is said, never swallowed');
  assert.match(table, /past=\{\{\n {8}said: chosen === null \? \{ kind: 'none' \} : chosen\.said,/);
  for (const file of [TABLE, PANEL]) assert.doesNotMatch(code(file), /lib\/worklog\/history'|localStorage|sessionStorage/, `${file} reads nothing of the rules, and keeps nothing in the browser`);
  assert.match(comments(TABLE), /WORKLOG-01e \(Alex, 2026-12-24\): "load the past"/);
});
