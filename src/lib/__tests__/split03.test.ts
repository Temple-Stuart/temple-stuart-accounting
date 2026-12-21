/**
 * SPLIT-03 (2026-12-08) — THE SHEET SAYS A SPLIT: A TIME ROW WHOSE MATCH IS A SHARE OF A BIGGER CHARGE SAYS WHAT OF.
 *
 * A link is the whole posting or a share of it (SPLIT-01). The whole a share is of is read by one rule
 * (postingAmount.ts linkShareOfCents) — the links GET answers it by that rule, the ledger's link carries it (linkInputOf), and a
 * record's match keeps the wholes of the paying shares it holds, in the links' order (matchOf's splitOf). The Time sheet's MATCH
 * cell draws them after its sum, in the sheet's own dollars: "$12 · split of $35". A whole link says nothing more; the TOTAL row
 * and the CSV keep the share's cents alone; Bill Pay and THE WORK read as they did.
 *
 * The rules are driven over made-up links and a made-up day (ledgerOf, ledgerCsv); the route, the sheet's cell, Bill Pay, THE
 * WORK and the law are anchored to their source with comments stripped (TEST-TRUTH-01). Every posting, id, cent and day here is
 * made up: one $35.00 charge shared $12.00, $3.00 and $20.00; a $20.00 charge; a $35.50 one.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code, comments, rejoin } from '../sourceText';
import { isOnceRRule } from '../operations/rruleHelpers';
import { amountCentsOf, linkAmountCentsOf, linkShareOfCents, type LinkedPostingRow } from '../calendar/postingAmount';
import {
  LEDGER_HEAD_WORDS, ledgerCsv, ledgerOf, linkInputOf, matchCellWords, matchOf, matchSplitWords, planMinutesOf, readableMatchCents, routineClocksOf, routineSchedulesOf,
  type LedgerInput, type LedgerLinkInput, type LedgerMatch, type LedgerRecordInput, type LedgerSheetRow,
} from '../operations/ledger';
import { taskMatchesOf } from '../operations/taskMatch';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import type { RoutineWords } from '../budget/planLines';
import { csvMoney } from '../table/csv';
import type { StopRecordRow } from '../operations/stopRecord';

const AMOUNT = 'src/lib/calendar/postingAmount.ts';
const ROUTE = 'src/app/api/calendar/links/route.ts';
const RULES = 'src/lib/operations/ledger.ts';
const BILL_PAY = 'src/lib/operations/billPay.ts';
const TASKS = 'src/lib/operations/taskMatch.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const LAW = 'scripts/assert-tool-registry.ts';

/** The file as it stands, comments and all — rejoin is exact, so its lines are the file's lines. */
const whole = (file: string): string => rejoin(code(file), comments(file));
const linesOf = (file: string): string[] => whole(file).split('\n');
/** How many lines the file holds, as `wc -l` counts them. */
const lineCount = (file: string): number => linesOf(file).length - 1;
/** The file's code lines, comments blanked — a dated note never stands in for the code it describes. */
const codeLinesOf = (file: string): string[] => code(file).split('\n');

// ── MADE-UP POSTINGS ────────────────────────────────────────────────────────────

/** A paying posting with one debit line of `cents` and its credit. */
const posting = (cents: number): LinkedPostingRow => ({
  ledger_entries: [{ entry_type: 'D', amount: BigInt(cents) }, { entry_type: 'C', amount: BigInt(cents) }],
  status: 'posted', is_reversal: false, reversed_by_entry_id: null,
});
const P35 = posting(3500);
const P20 = posting(2000);
const P3550 = posting(3550);
const P5 = posting(500);
/** The same $35.00 posting, reversed — it pays nothing. */
const P35_REVERSED: LinkedPostingRow = { ...P35, status: 'reversed', reversed_by_entry_id: 'je-made-up-reversal' };

const BKK = 'Asia/Bangkok';
const DAY = '2031-06-10';
/** Each routine's one occurrence on DAY, as the books key it — the day's clock in Bangkok, UTC+7. */
const AT = { bakery: '2031-06-10T01:30:00.000Z', noodles: '2031-06-10T05:30:00.000Z', tea: '2031-06-10T08:00:00.000Z', ferry: '2031-06-10T10:00:00.000Z' } as const;

/** A planned_item_links row as the ledger GET reads it: a Time row's link, whole (share null) or a share in cents. */
const dbLink = (targetId: string, at: string, journalEntryId: string, share: number | null, entry: LinkedPostingRow) => ({
  target_kind: 'routine', target_id: targetId, target_instant: new Date(at), journal_entry_id: journalEntryId,
  share_cents: share === null ? null : BigInt(share), journal_entry: entry,
});

// ── THE ONE RULE ────────────────────────────────────────────────────────────────

test('A1 linkShareOfCents: a whole link → null; a share → the whole of its posting by the amount rule; a share whose posting cannot be read → thrown by name', () => {
  assert.equal(linkShareOfCents({ share_cents: null, journal_entry: P35 }), null, 'a whole link is a share of nothing');
  assert.equal(linkShareOfCents({ share_cents: BigInt(1200), journal_entry: P35 }), 3500, 'a $12.00 share of the $35.00 charge');
  assert.equal(linkShareOfCents({ share_cents: BigInt(1200), journal_entry: P35 }), amountCentsOf(P35), 'the whole is the amount rule’s, not a second copy');
  assert.equal(linkAmountCentsOf({ share_cents: BigInt(1200), journal_entry: P35 }), 1200, 'its amount stays the share (SPLIT-01)');
  assert.throws(
    () => linkShareOfCents({ share_cents: BigInt(1200), journal_entry: { ledger_entries: [{ entry_type: 'C', amount: BigInt(3500) }] } }),
    /linkShareOfCents: a share of 1200 cents is of a posting whose whole cannot be read — SPLIT-01's migration shares a posting with one debit line alone/,
    'never null for a share — the migration shares a posting with one debit line alone',
  );
  // By source: called, never restated; appended after :125, the header's sentence naming it in place.
  const leaf = code(AMOUNT);
  assert.match(leaf, /export function linkShareOfCents\(link: \{ readonly share_cents: bigint \| null; readonly journal_entry: PostingLines \}\): number \| null \{\n {2}if \(link\.share_cents === null\) return null;\n {2}const whole = amountCentsOf\(link\.journal_entry\);\n {2}if \(whole === null\) throw new Error\(/);
  assert.match(comments(AMOUNT), /\(SPLIT-01, 2026-12-08 — linkAmountCentsOf\), and the whole a share is of \(SPLIT-03 — linkShareOfCents\)\. All three at the end\./, ':7 names it');
  assert.equal(lineCount(AMOUNT), 138, 'appended after :125');
  assert.equal(linesOf(AMOUNT)[124], '}', ':125 still closes linkAmountCentsOf');
  assert.equal(linesOf(AMOUNT)[122], 'export function linkAmountCentsOf(link: { readonly share_cents: bigint | null; readonly journal_entry: PostingLines }): number | null {', ':123 where it stood');
});

test('A2 linkInputOf: each link carries the whole its share is of — null for a whole link, 3500 for a share of the $35.00 charge', () => {
  const wholeLink = linkInputOf(dbLink('tea', AT.tea, 'je-made-up-tea', null, P20));
  assert.equal(wholeLink.shareOfCents, null);
  assert.equal(wholeLink.amountCents, 2000, 'a whole link reads the whole, as before');
  const share = linkInputOf(dbLink('bakery', AT.bakery, 'je-made-up-shared', 1200, P35));
  assert.equal(share.shareOfCents, 3500);
  assert.equal(share.amountCents, 1200, 'its amount is the share');
  assert.deepEqual(share, { kind: 'routine', targetId: 'bakery', instant: AT.bakery, journalEntryId: 'je-made-up-shared', amountCents: 1200, shareOfCents: 3500, reversed: false });
});

// ── THE MATCH ───────────────────────────────────────────────────────────────────

test('M1 matchOf: each share’s row sums its share and keeps the whole; a whole link keeps none; a reversed share is left out of both; two charges in the links’ order', () => {
  const shares = [
    linkInputOf(dbLink('bakery', AT.bakery, 'je-made-up-shared', 1200, P35)),
    linkInputOf(dbLink('noodles', AT.noodles, 'je-made-up-shared', 300, P35)),
    linkInputOf(dbLink('ferry', AT.ferry, 'je-made-up-shared', 2000, P35)),
  ];
  assert.deepEqual(shares.map((l) => matchOf([l])), [
    { cents: 1200, postings: 1, unreadable: 0, reversed: 0, splitOf: [3500] },
    { cents: 300, postings: 1, unreadable: 0, reversed: 0, splitOf: [3500] },
    { cents: 2000, postings: 1, unreadable: 0, reversed: 0, splitOf: [3500] },
  ], 'three rows, each its own share, each a split of the $35.00 charge');
  assert.deepEqual(matchOf([linkInputOf(dbLink('tea', AT.tea, 'je-made-up-tea', null, P35))]), { cents: 3500, postings: 1, unreadable: 0, reversed: 0, splitOf: [] }, 'a whole link: a split of nothing');
  const reversedShare = linkInputOf(dbLink('bakery', AT.bakery, 'je-made-up-shared', 1200, P35_REVERSED));
  assert.equal(reversedShare.reversed, true);
  assert.deepEqual(matchOf([reversedShare, linkInputOf(dbLink('bakery', AT.bakery, 'je-made-up-five', null, P5))]), { cents: 500, postings: 1, unreadable: 0, reversed: 1, splitOf: [] }, 'a reversed share pays nothing — out of the sum and out of splitOf');
  assert.deepEqual(matchOf([reversedShare]), { cents: null, postings: 0, unreadable: 0, reversed: 1, splitOf: [] });
  const of35 = linkInputOf(dbLink('ferry', AT.ferry, 'je-made-up-shared', 2000, P35));
  const of20 = linkInputOf(dbLink('ferry', AT.ferry, 'je-made-up-second', 500, P20));
  assert.deepEqual(matchOf([of35, of20]), { cents: 2500, postings: 2, unreadable: 0, reversed: 0, splitOf: [3500, 2000] }, 'shares of two charges, in the links’ order');
  assert.deepEqual(matchOf([of20, of35])?.splitOf, [2000, 3500], 'the links’ order, never sorted');
  assert.equal(matchOf([]), null);
});

// ── THE WORDS ───────────────────────────────────────────────────────────────────

test('W1 matchSplitWords: null with no match or no share; otherwise "· split of" and each whole in the sheet’s own dollars, joined by ", "', () => {
  const m = (splitOf: number[]): LedgerMatch => ({ cents: 1200, postings: splitOf.length, unreadable: 0, reversed: 0, splitOf });
  assert.equal(matchSplitWords(null), null, 'no link');
  assert.equal(matchSplitWords(matchOf([linkInputOf(dbLink('tea', AT.tea, 'je-made-up-tea', null, P20))])), null, 'a whole link says nothing more');
  assert.equal(matchSplitWords(m([3500])), '· split of $35');
  assert.equal(matchSplitWords(m([3500, 2000])), '· split of $35, $20');
  assert.equal(matchSplitWords(m([3550])), '· split of $35.50', 'cents that exist are kept');
  assert.equal(matchSplitWords(matchOf([linkInputOf(dbLink('noodles', AT.noodles, 'je-made-up-odd', 1250, P3550))])), '· split of $35.50');
  const cell = matchOf([linkInputOf(dbLink('bakery', AT.bakery, 'je-made-up-shared', 1200, P35))]);
  assert.equal(`${matchCellWords(cell)} ${matchSplitWords(cell)}`, '$12 · split of $35', 'the cell reads its share, then the whole it is a share of');
  // By source: appended in SPLIT-02's block, by planDollars (the MATCH cell's own rule), the last export.
  const rules = code(RULES);
  assert.match(rules, /export const matchSplitWords = \(match: LedgerMatch \| null\): string \| null => \(match === null \|\| match\.splitOf\.length === 0 \|\| readableMatchCents\(match\) === null \? null : `· split of \$\{match\.splitOf\.map\(\(cents\) => planDollars\(cents\)\)\.join\(', '\)\}`\);/); // SPLIT-04 (2026-12-09): null too when the cell has no figure (readableMatchCents — split04.test.ts); `match.splitOf.length === 0 ? null` until then
  assert.equal(rules.split('\n')[3981].startsWith('export const matchSplitWords = '), true, ':3982 (:3909 when it was appended) — the last export until SPLIT-04’s words followed it'); // SPLIT-04 (2026-12-09): SPLIT-04's words are appended after it (split04.test.ts); `.filter((l) => /^export /.test(l)).at(-1)` and 'the last export' until then // HOST-03 (2026-12-18): :3982 — 73 lines stand above it that did not; [3908], ':3909', until then
});

// ── THE SHEET AND ITS CSV ───────────────────────────────────────────────────────

const routine = (id: string, name: string, hour: number, minute: number): RoutinePlanInput => ({
  id, name, entityId: 'P', entityType: 'personal', timezone: BKK, scheduleRrule: `FREQ=DAILY;BYHOUR=${hour};BYMINUTE=${minute}`, startDate: null, endDate: null,
  covers: null, removedDays: [], budgetAmount: 15, coaCode: '6150', steps: [], startTime: null, endTime: null, role: 'place',
});
const ROUTINES: RoutinePlanInput[] = [routine('bakery', 'Made Up Bakery', 8, 30), routine('noodles', 'Made Up Noodles', 12, 30), routine('tea', 'Made Up Tea', 15, 0), routine('ferry', 'Made Up Ferry', 17, 0)];
const recordOf = (r: RoutinePlanInput, at: string, cents: number): LedgerRecordInput => {
  const record: StopRecordRow = { id: `r-${r.id}`, kind: 'routine', target_id: r.id, occurrence_at: at, outcome: 'done', done_at: at, actual_cents: cents, rating: null, note: null, notes: null, what: null, actual_minutes: null };
  return { record, routineId: r.id, routineName: r.name, zone: BKK, role: 'place', activity: null, timeOfDay: null, durationMinutes: null };
};
const RECORDS: LedgerRecordInput[] = [recordOf(ROUTINES[0], AT.bakery, 1200), recordOf(ROUTINES[1], AT.noodles, 300), recordOf(ROUTINES[2], AT.tea, 2000), recordOf(ROUTINES[3], AT.ferry, 2000)];
const LINKS: LedgerLinkInput[] = [
  dbLink('bakery', AT.bakery, 'je-made-up-shared', 1200, P35),
  dbLink('noodles', AT.noodles, 'je-made-up-shared', 300, P35),
  dbLink('tea', AT.tea, 'je-made-up-tea', null, P20),
  dbLink('ferry', AT.ferry, 'je-made-up-shared', 2000, P35),
].map(linkInputOf);
const built = buildRoutineBudgetLines(ROUTINES, DAY, DAY);
const INPUT: LedgerInput = {
  from: DAY, to: DAY, now: new Date('2031-06-11T00:00:00.000Z'), records: RECORDS, links: LINKS, hosts: [], lines: built.lines, open: [], notPlaced: built.notPlaced, // HOST-03 (2026-12-18): the input says its hosted events — none here
  lineItems: new Map(), routines: new Map(ROUTINES.map((r): [string, RoutineWords] => [r.id, { name: r.name, timezone: BKK, steps: new Map() }])),
  roles: new Map(ROUTINES.map((r): [string, string] => [r.id, 'place'])), minutes: planMinutesOf(ROUTINES), vendors: [], places: new Map(ROUTINES.map((r): [string, null] => [r.id, null])),
  accounts: [{ entityId: 'P', code: '6150', name: 'Made Up Meals' }], books: [{ id: 'P', entityType: 'personal' }], once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])),
  clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES), locations: new Map(ROUTINES.map((r): [string, null] => [r.id, null])), subAccounts: [],
};

test('L1 ledgerOf over a made-up day holding a split: each share’s row keeps the whole and says it; the whole link says nothing more; the CSV’s MATCH is the share’s cents alone', () => {
  const ledger = ledgerOf(INPUT);
  const rowOf = (id: string): LedgerSheetRow => {
    const row = ledger.sheet.find((r) => r.id === id);
    assert.ok(row !== undefined, `the sheet holds ${id}`);
    return row;
  };
  const MATCH_AT = LEDGER_HEAD_WORDS.indexOf('Transaction Match'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  for (const [id, cents, cell] of [['r-bakery', 1200, '$12'], ['r-noodles', 300, '$3'], ['r-ferry', 2000, '$20']] as const) {
    const row = rowOf(id);
    assert.deepEqual(row.match, { cents, postings: 1, unreadable: 0, reversed: 0, splitOf: [3500] }, `${id}: its own share, a split of the $35.00 charge`);
    assert.equal(matchCellWords(row.match), cell, `${id}: the cell's sum is the share`);
    assert.equal(matchSplitWords(row.match), '· split of $35', `${id}: then the whole it is a share of`);
    const fields = ledgerCsv([row]).split('\r\n')[1].split(',');
    assert.equal(fields.length, LEDGER_HEAD_WORDS.length, `${id}: one field per head word`);
    assert.equal(fields[MATCH_AT], csvMoney(cents), `${id}: the CSV's Transaction Match is the share's cents alone`); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  }
  const tea = rowOf('r-tea');
  assert.deepEqual(tea.match, { cents: 2000, postings: 1, unreadable: 0, reversed: 0, splitOf: [] });
  assert.equal(matchSplitWords(tea.match), null, 'a whole link: no words after its sum');
  assert.equal(ledgerCsv([tea]).split('\r\n')[1].split(',')[MATCH_AT], '20.00');
  assert.equal(['r-bakery', 'r-noodles', 'r-ferry'].reduce((sum, id) => sum + (readableMatchCents(rowOf(id).match) ?? Number.NaN), 0), 3500, 'the three rows together: the charge once');
  assert.doesNotMatch(ledgerCsv(ledger.sheet), /split of/, 'the CSV carries no words');
});

// ── BY SOURCE ───────────────────────────────────────────────────────────────────

test('S1 by source: the sheet’s MATCH cell, the links GET, Bill Pay, THE WORK and the law, each in place; ledger.ts’s lines :1–:3,903 keep their numbers', () => {
  // The sheet: the split words after the match's span — muted weight, purple — and nothing else of the cell changed.
  const section = linesOf(SECTION);
  assert.equal(lineCount(SECTION), 671, 'LedgerSection.tsx’s 671 lines'); // HOST-03 (2026-12-18): 671 — seven lines below :379 (a hosted event's clear asked first in commit, clearCell's branch, boxIn's note); every line to :379 where it stood; 664 until then
  assert.equal(section[391], '                  <span data-ledger-match>{matchCellWords(row.match)}</span>{matchSplitWords(row.match) !== null && <span className="ml-1 font-normal text-brand-purple" data-ledger-match-split>{matchSplitWords(row.match)}</span>}', ':392');
  assert.match(section[390], /data-ledger-cell="match" title=\{titleOf\(row, 'match', matchCellTitle\(row\.match\) \?\? undefined\)\}>$/, ':391 the cell, its tone and title as they were');
  assert.match(section[392], /data-ledger-link=\{row\.key\}/, ':393 the "link" chip as it was');
  assert.match(codeLinesOf(SECTION)[211], /splitDayRows, matchSplitWords, /, ':212 the name joins the ledger.ts import');
  // The links GET: the whole a share is of by the one rule, in place; the import joins :63.
  const route = codeLinesOf(ROUTE);
  assert.equal(lineCount(ROUTE), 323, 'route.ts keeps its 323 lines');
  assert.ok(route[194].includes('shareOfCents: e ? linkShareOfCents({ share_cents: l.share_cents, journal_entry: e }) : null,'), ':195 by linkShareOfCents');
  assert.ok(!route[194].includes('amountCentsOf(e)'), ':195 works nothing out inline');
  assert.match(route[62], /linkAmountCentsOf, linkShareOfCents, nearestPostings/, ':63');
  // Bill Pay: each link says the whole its share is of, by the one rule; its words unchanged.
  const bill = codeLinesOf(BILL_PAY);
  assert.equal(lineCount(BILL_PAY), 374);
  assert.ok(bill[257].includes('matchOf(links.map((l) => ({ amountCents: linkAmountCentsOf(l), shareOfCents: linkShareOfCents(l), reversed: isReversedPosting(l.journal_entry) })));'), ':258');
  assert.match(bill[36], /linkAmountCentsOf, linkShareOfCents, reversedLinkedWords/, ':37');
  // THE WORK: a task's link is whole — a share sits on a Time row alone.
  const tasks = codeLinesOf(TASKS);
  assert.equal(lineCount(TASKS), 68);
  assert.equal(tasks[52], '  const byTask = new Map<string, { amountCents: number | null; shareOfCents: null; reversed: boolean }[]>();', ':53');
  assert.ok(tasks[56].includes('{ amountCents: amountCentsOf(row.journal_entry), shareOfCents: null, reversed: isReversedPosting(row.journal_entry) }'), ':57');
  assert.doesNotMatch(code(TASKS), /linkAmountCentsOf|linkShareOfCents/, 'each posting read whole');
  assert.match(comments(TASKS).split('\n')[12], /SPLIT-03 \(2026-12-08\): a task's link is whole — a share sits on a Time row alone/, 'its header says so, on :13');
  const work = taskMatchesOf([{ target_kind: 'project_task', target_id: 't1', target_instant: null, journal_entry_id: 'je-made-up-task', journal_entry: P35 }]).get('t1');
  assert.deepEqual(work, { match_cents: 3500, match_links: 1, match_unreadable: 0, match_reversed: 0 }, 'THE WORK reads as it did');
  // The law, in place: :2908 quotes Bill Pay's expression; :2916 and :2918's probes say a share of nothing.
  const law = codeLinesOf(LAW);
  assert.equal(lineCount(LAW), 11254, 'the law keeps its 11,254 lines');
  assert.ok(law[2907].includes('amountCents: linkAmountCentsOf\\(l\\), shareOfCents: linkShareOfCents\\(l\\), reversed: isReversedPosting\\(l\\.journal_entry\\)'), ':2908');
  assert.equal(law[2915], '  const m = matchOf([{ amountCents: 1000, shareOfCents: null, reversed: true }, { amountCents: 250, shareOfCents: null, reversed: false }]);', ':2916');
  assert.equal(law[2917], '  const allRev = matchOf([{ amountCents: 1000, shareOfCents: null, reversed: true }]);', ':2918');
  // ledger.ts: the new text joins its lines; nothing above :3,903 moved — SPLIT-02's last line still :3,903, the new words after it.
  const rules = linesOf(RULES);
  const rulesCode = codeLinesOf(RULES);
  assert.equal(lineCount(RULES), 4117, '3,903 lines and the six appended — then SPLIT-04’s sixteen'); // SHEETGROUPS-01 (2026-12-21): 4,117 — six lines appended at the file's end (the groups' lines: GROUP_STARTS and withGroupLine), no line above them moved; 4,111 until then // SPLIT-04 (2026-12-09): sixteen lines appended after :3909 (split04.test.ts); 3909 until then // HOST-03 (2026-12-18): 4,111 — the four columns in every list, the row's event, what opens, and the pick and the write's rule at the file's end; 3,925 until then
  assert.equal(rulesCode[339], "import { isReversedPosting, linkAmountCentsOf, linkShareOfCents, type LinkedPostingRow } from '@/lib/calendar/postingAmount';", ':340');
  assert.ok(rules[392].startsWith('  readonly amountCents: number | null; /** SPLIT-03 (2026-12-08): the whole of the posting this link is a share of; null for a whole link'), ':393'); // HOST-03 (2026-12-18): :393 — the import of the hosting rules and its note stand above it, two lines; rules[390], ':391', until then
  assert.ok(rules[392].endsWith(' */ readonly shareOfCents: number | null;'), ':393 the field'); // HOST-03 (2026-12-18): :393 — rules[390], ':391', until then
  assert.ok(rulesCode[410].includes('amountCents: linkAmountCentsOf(row), shareOfCents: linkShareOfCents(row), reversed: isReversedPosting(row.journal_entry) };'), ':411'); // HOST-03 (2026-12-18): :411 — rulesCode[408], ':409', until then
  assert.ok(rules[616].startsWith('  readonly reversed: number; /** SPLIT-03 (2026-12-08): the wholes of the paying postings this record holds a share of, in the links'), ':617'); // HOST-03 (2026-12-18): :617 — four lines stand above it that did not (the hosting rules' import and its note, the input's `hosts` and its note); rules[612], ':613', until then
  assert.ok(rules[616].endsWith(' */ readonly splitOf: readonly number[];'), ':617 the field'); // HOST-03 (2026-12-18): :617 — rules[612], ':613', until then
  assert.equal(rulesCode[1052], "export function matchOf(links: readonly Pick<LedgerLinkInput, 'amountCents' | 'reversed' | 'shareOfCents'>[]): LedgerMatch | null {", ':1053'); // HOST-03 (2026-12-18): :1053 — 23 lines stand above it that did not (the row's event on both row types); rulesCode[1029], ':1030', until then
  assert.ok(rulesCode[1056].endsWith('reversed: links.length - paying.length, splitOf: paying.flatMap((l) => (l.shareOfCents === null ? [] : [l.shareOfCents])) };'), ':1057'); // HOST-03 (2026-12-18): :1057 — rulesCode[1033], ':1034', until then
  assert.equal(rules[2017], 'export const matchCellWords = (match: LedgerMatch | null): string => planDollars(readableMatchCents(match));', ':2018 the MATCH cell’s sum, as it was'); // HOST-03 (2026-12-18): :2018 — rules[1962], ':1963', until then
  assert.equal(rules[3975], 'export const splitOfWords = (wholeCents: number): string => `· split of ${formatCents(wholeCents)}`;', ':3,976 SPLIT-02’s last line (:3,903 when SPLIT-03 was appended)'); // HOST-03 (2026-12-18): :3976 — 73 lines stand above it that did not; rules[3902], ':3,903', until then
  assert.match(rules[3976], /^\/\*\*$/, 'SPLIT-03’s words begin after it'); // HOST-03 (2026-12-18): [3976] — [3903] until then
  assert.match(rules[3977], /^ \* SPLIT-03 \(Alex, 2026-12-08\): A ROW WHOSE MATCH IS A SHARE SAYS SO\./); // HOST-03 (2026-12-18): [3977] — [3904] until then
});
