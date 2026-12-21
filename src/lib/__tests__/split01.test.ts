/**
 * SPLIT-01 (2026-12-08) — ONE POSTING, SHARED ACROSS TIME ROWS: THE DATA AND THE RULES.
 *
 * A link is the whole posting, as every link before was, or a SHARE of it in cents on a Time row — a routine's occurrence
 * or its line's. The migration 20261208150000_split_01_link_shares holds it in the database: share_cents on the link; a
 * share above zero, on a Time row alone; one whole link per posting and one share per posting per occurrence (two partial
 * unique indexes, where LINK-01's one-item-per-posting index stood); and a trigger that locks the posting's row, then
 * refuses a whole link beside anything, a share beside a whole link, a posting without one debit line, and shares past it.
 * The links POST takes shareCents and says each refusal before the database must (src/lib/calendar/linkShares.ts); a
 * write another beat is said, not a 500; the DELETE unlinks one row's share at a time. Every Time row's MATCH reads its
 * link's amount by the one rule (postingAmount.ts linkAmountCentsOf): its share, else its posting's. The books do not change.
 *
 * The rules are driven over made-up postings, rows and cents; the migration, the schema, the routes, the rekey and the law
 * are anchored to their source with comments stripped (TEST-TRUTH-01). Every posting, id, day and amount here is made up.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { code, comments, rejoin } from '../sourceText';
import { amountCentsOf, linkAmountCentsOf, type LinkedPostingRow } from '../calendar/postingAmount';
import {
  LINKED_WHOLE_WORDS, LINK_CHANGED_WORDS, LINK_SHARES_TAG, SAME_ROW_SHARE_WORDS, SHARE_INPUT_WORDS, SHARE_KINDS, SHARE_KIND_WORDS, SHARE_OF_WHOLE_WORDS,
  debitLinesWords, isLinkRace, linkRefusalOf, readShareCents, shareOverWords, sharedUnlinkWords, sharedWholeWords, type HeldLink,
} from '../calendar/linkShares';
import { LINKABLE_KINDS } from '../calendar/linkKeys';
import { linkInputOf, matchOf } from '../operations/ledger';
import { billPayOf, type BillLinkRow, type BillPosting, type BillRoutine } from '../operations/billPay';
import type { RoutinePlanInput } from '../budget/days';
import type { PlanVendorRow } from '../budget/planLines';

const MIGRATION = 'prisma/migrations/20261208150000_split_01_link_shares/migration.sql';
const SCHEMA = 'prisma/schema.prisma';
const LEAF = 'src/lib/calendar/linkShares.ts';
const AMOUNT = 'src/lib/calendar/postingAmount.ts';
const ROUTE = 'src/app/api/calendar/links/route.ts';
const LEDGER = 'src/lib/operations/ledger.ts';
const BILL_PAY = 'src/lib/operations/billPay.ts';
const READS: readonly (readonly [string, number, string])[] = [
  ['src/lib/operations/ledgerAnswer.ts', 104, 'LINKED_POSTING_SELECT'],
  ['src/app/api/operations/routines/month/route.ts', 66, 'LINKED_POSTING_SELECT'],
  ['src/app/api/bill-pay/route.ts', 65, 'BILL_POSTING_SELECT'],
];
const REKEY = 'src/app/api/operations/routines/[id]/route.ts';
const LAW = 'scripts/assert-tool-registry.ts';

/** The file as it stands, comments and all — rejoin is exact, so its lines are the file's lines. */
const whole = (file: string): string => rejoin(code(file), comments(file));
const linesOf = (file: string): string[] => whole(file).split('\n');
/** How many lines the file holds, as `wc -l` counts them. */
const lineCount = (file: string): number => linesOf(file).length - 1;
const count = (text: string, needle: string): number => text.split(needle).length - 1;
const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');
const bodyOf = (src: string, verb: string): string => {
  const at = src.indexOf(`export async function ${verb}(`);
  assert.notEqual(at, -1, `${verb} exists`);
  const next = src.indexOf('export async function', at + 1);
  return next < 0 ? src.slice(at) : src.slice(at, next);
};
/** Each step found AFTER the one before it — a step missing or out of order fails by name. */
function inOrder(body: string, steps: readonly string[], what: string): void {
  let at = 0;
  for (const step of steps) {
    const i = body.indexOf(step, at);
    assert.notEqual(i, -1, `${what}: ${JSON.stringify(step)} comes after the step before it`);
    at = i + step.length;
  }
}

// ── THE FIXTURE — made up ────────────────────────────────────────────────────

/** A made-up card charge of $35.00: one debit line, one credit line. */
const LINES_35 = [{ entry_type: 'D', amount: BigInt(3500) }, { entry_type: 'C', amount: BigInt(3500) }];
const POSTING_35 = { ledger_entries: LINES_35 };
const TWO_DEBITS = { ledger_entries: [{ entry_type: 'D', amount: BigInt(2000) }, { entry_type: 'D', amount: BigInt(1500) }, { entry_type: 'C', amount: BigInt(3500) }] };
const NO_DEBIT = { ledger_entries: [{ entry_type: 'C', amount: BigInt(3500) }] };
const PAYING: LinkedPostingRow = { status: 'posted', is_reversal: false, reversed_by_entry_id: null, ledger_entries: LINES_35 };

/** Three made-up occurrences of three made-up lines, on one made-up day. */
const AT_1 = new Date('2031-06-02T02:00:00.000Z');
const AT_2 = new Date('2031-06-02T06:30:00.000Z');
const AT_3 = new Date('2031-06-02T12:00:00.000Z');
const held = (target_kind: string, target_id: string, target_instant: Date | null, cents: number | null): HeldLink => ({ target_kind, target_id, target_instant, share_cents: cents === null ? null : BigInt(cents) });
const lineRow = (id: string, instant: Date) => ({ kind: 'routine_line', id, instant });
const SHARE_1 = held('routine_line', 'line-1', AT_1, 1200);
const SHARE_2 = held('routine_line', 'line-2', AT_2, 800);
const SHARE_3 = held('routine_line', 'line-3', AT_3, 1500);
const WHOLE_EVENT = held('calendar_event', 'event-9', null, null);

// ── THE AMOUNT RULE — linkAmountCentsOf ──────────────────────────────────────

test('A1 a link’s amount: whole → the debit’s cents; a share → the share; whole and unreadable → null, never 0', () => {
  assert.equal(linkAmountCentsOf({ share_cents: null, journal_entry: POSTING_35 }), 3500, 'whole: the posting’s debit');
  assert.equal(linkAmountCentsOf({ share_cents: BigInt(1200), journal_entry: POSTING_35 }), 1200, 'a share: its own cents');
  assert.equal(linkAmountCentsOf({ share_cents: null, journal_entry: NO_DEBIT }), null, 'whole and unreadable: null');
  assert.equal(linkAmountCentsOf({ share_cents: null, journal_entry: { ledger_entries: [] } }), null);
  assert.equal(linkAmountCentsOf({ share_cents: null, journal_entry: POSTING_35 }), amountCentsOf(POSTING_35), 'whole is the amount rule’s, not a second copy');
  const leaf = code(AMOUNT);
  assert.match(leaf, /export function linkAmountCentsOf\(link: \{ readonly share_cents: bigint \| null; readonly journal_entry: PostingLines \}\): number \| null \{\n\s*return link\.share_cents === null \? amountCentsOf\(link\.journal_entry\) : Number\(link\.share_cents\);\n\}/);
  assert.match(comments(AMOUNT), /and a link's amount: its share, else its posting's \(SPLIT-01, 2026-12-08 — linkAmountCentsOf\), and the whole a share is of \(SPLIT-03 — linkShareOfCents\)\. All three at the end\./, ':7 names it'); // SPLIT-03 (2026-12-08): the sentence names linkShareOfCents too, in place — `linkAmountCentsOf\)\. Both at the end\.` until then
  assert.equal(lineCount(AMOUNT), 138, 'appended at the end — nothing above :114 moved'); // SPLIT-03 (2026-12-08): linkShareOfCents appended after :125 (split03.test.ts) — 125 until then
  assert.equal(linesOf(AMOUNT)[113], "export const candidateDayWords = (near: string): string => `${dayWords(near)} · this row’s day`;", ':114 where it stood');
});

// ── THE POST'S shareCents — readShareCents ───────────────────────────────────

test('S1 readShareCents: none or null is a whole link on every kind; a whole number of cents above zero is a share on a Time row', () => {
  for (const kind of LINKABLE_KINDS) {
    assert.deepEqual(readShareCents(undefined, kind), { ok: true, cents: null }, `${kind}: none is whole`);
    assert.deepEqual(readShareCents(null, kind), { ok: true, cents: null }, `${kind}: null is whole`);
  }
  assert.deepEqual([...SHARE_KINDS], ['routine', 'routine_line'], 'a Time row: a routine’s occurrence, or its line’s');
  assert.deepEqual(readShareCents(1200, 'routine'), { ok: true, cents: 1200 });
  assert.deepEqual(readShareCents(1, 'routine_line'), { ok: true, cents: 1 });
  assert.deepEqual(readShareCents(Number.MAX_SAFE_INTEGER, 'routine_line'), { ok: true, cents: Number.MAX_SAFE_INTEGER });
});

test('S2 readShareCents refuses 0, below 0, a fraction, a string, NaN and past the safe integers by its words; a share on any other kind by its own', () => {
  for (const bad of [0, -1, -1200, 12.5, 0.01, '1200', '12.00', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, true, {}, []]) {
    assert.deepEqual(readShareCents(bad, 'routine'), { ok: false, words: SHARE_INPUT_WORDS }, `${String(bad)} is refused`);
    assert.deepEqual(readShareCents(bad, 'stay'), { ok: false, words: SHARE_INPUT_WORDS }, `${String(bad)} on a stay: the input first`);
  }
  const others = LINKABLE_KINDS.filter((k) => !(SHARE_KINDS as readonly string[]).includes(k));
  assert.deepEqual([...others].sort(), ['calendar_event', 'project_task', 'stay', 'travel_expense', 'trip_item'], 'every kind but a Time row’s');
  for (const kind of ['stay', 'travel_expense', 'project_task', 'calendar_event', 'trip_item']) {
    assert.deepEqual(readShareCents(1200, kind), { ok: false, words: SHARE_KIND_WORDS }, `${kind} takes no share`);
  }
  assert.equal(SHARE_INPUT_WORDS, 'shareCents must be a whole number of cents above zero.');
  assert.equal(SHARE_KIND_WORDS, 'Only a Time row — a routine’s occurrence or its line’s — takes a share of a posting.');
});

// ── WHAT THE POSTING HOLDS — linkRefusalOf ───────────────────────────────────

test('R1 a whole link: refused onto a whole link, naming where it sits; onto three shares by their count; free otherwise', () => {
  assert.equal(linkRefusalOf({ held: [], shareCents: null, target: lineRow('line-1', AT_1), posting: POSTING_35 }), null, 'a posting held by nothing');
  assert.deepEqual(linkRefusalOf({ held: [WHOLE_EVENT], shareCents: null, target: lineRow('line-1', AT_1), posting: POSTING_35 }), {
    words: 'That posting is already linked to another item. A posting is linked whole to one item, or shared across Time rows — unlink it there first.',
    linkedTo: { kind: 'calendar_event', id: 'event-9', instant: null },
  });
  assert.deepEqual(linkRefusalOf({ held: [held('routine', 'plan-4', AT_2, null)], shareCents: null, target: lineRow('line-1', AT_1), posting: POSTING_35 })?.linkedTo, { kind: 'routine', id: 'plan-4', instant: '2031-06-02T06:30:00.000Z' }, 'the instant as ISO');
  assert.deepEqual(linkRefusalOf({ held: [SHARE_1, SHARE_2, SHARE_3], shareCents: null, target: { kind: 'stay', id: 'stay-5', instant: null }, posting: POSTING_35 }), {
    words: 'That posting is shared across 3 rows — unlink its shares to link it whole.',
    linkedTo: null,
  });
  assert.equal(linkRefusalOf({ held: [SHARE_2], shareCents: null, target: lineRow('line-1', AT_1), posting: POSTING_35 })?.words, 'That posting is shared across 1 row — unlink its shares to link it whole.');
  assert.equal(LINKED_WHOLE_WORDS, 'That posting is already linked to another item. A posting is linked whole to one item, or shared across Time rows — unlink it there first.');
});

test('R2 a share: refused onto a whole link (naming it), on a row that holds one, on a posting of two debit lines or none', () => {
  assert.deepEqual(linkRefusalOf({ held: [WHOLE_EVENT], shareCents: 1200, target: lineRow('line-1', AT_1), posting: POSTING_35 }), {
    words: 'That posting is linked whole to another item — unlink it there to share it.',
    linkedTo: { kind: 'calendar_event', id: 'event-9', instant: null },
  });
  assert.equal(SHARE_OF_WHOLE_WORDS, 'That posting is linked whole to another item — unlink it there to share it.');
  assert.deepEqual(linkRefusalOf({ held: [SHARE_1], shareCents: 100, target: lineRow('line-1', new Date(AT_1.getTime())), posting: POSTING_35 }), {
    words: 'This row already holds a share of that posting — unlink it to change the share.',
    linkedTo: null,
  }, 'the same occurrence twice — kind, id and instant');
  assert.equal(SAME_ROW_SHARE_WORDS, 'This row already holds a share of that posting — unlink it to change the share.');
  assert.equal(linkRefusalOf({ held: [SHARE_1], shareCents: 100, target: lineRow('line-1', AT_2), posting: POSTING_35 }), null, 'the same line on another occurrence is another row');
  assert.equal(linkRefusalOf({ held: [SHARE_1], shareCents: 100, target: { kind: 'routine', id: 'line-1', instant: AT_1 }, posting: POSTING_35 }), null, 'another kind is another row');
  assert.deepEqual(linkRefusalOf({ held: [], shareCents: 1200, target: lineRow('line-1', AT_1), posting: TWO_DEBITS }), { words: 'That posting has 2 debit lines — only a posting with one is shared.', linkedTo: null });
  assert.deepEqual(linkRefusalOf({ held: [], shareCents: 1200, target: lineRow('line-1', AT_1), posting: NO_DEBIT }), { words: 'That posting has 0 debit lines — only a posting with one is shared.', linkedTo: null });
  assert.equal(debitLinesWords(1), 'That posting has 1 debit line — only a posting with one is shared.');
});

test('R3 $12.00, $8.00 and $15.00 of a $35.00 posting are allowed one by one — to the cent; $15.01 is refused by the words', () => {
  const ask = (heldNow: readonly HeldLink[], cents: number, row: { kind: string; id: string; instant: Date }) => linkRefusalOf({ held: heldNow, shareCents: cents, target: row, posting: POSTING_35 });
  assert.equal(ask([], 1200, lineRow('line-1', AT_1)), null, '$12.00 of $35.00');
  assert.equal(ask([SHARE_1], 800, lineRow('line-2', AT_2)), null, '$8.00 more — $20.00 of $35.00');
  assert.equal(ask([SHARE_1, SHARE_2], 1500, lineRow('line-3', AT_3)), null, '$15.00 more — exactly the posting');
  assert.deepEqual(ask([SHARE_1, SHARE_2], 1501, lineRow('line-3', AT_3)), { words: 'That share is $15.01; $15.00 of the posting’s $35.00 is left to share.', linkedTo: null });
  assert.equal(ask([SHARE_1, SHARE_2, SHARE_3], 1, lineRow('line-4', AT_3))?.words, 'That share is $0.01; $0.00 of the posting’s $35.00 is left to share.', 'nothing left — one cent refused');
  assert.equal(shareOverWords(3600, 3500, 3500), 'That share is $36.00; $35.00 of the posting’s $35.00 is left to share.');
  // Only the shares that are set are summed — a whole link is refused before any sum.
  assert.equal(count(code(LEAF), '?? 0'), 0, 'no unknown counted as nothing');
  assert.match(code(LEAF), /const shares = held\.flatMap\(\(l\) => \(l\.share_cents === null \? \[\] : \[\{ link: l, cents: l\.share_cents \}\]\)\);/);
});

test('R4 the other words, word for word; the race: the tag in the message or the meta, or P2002 — nothing else', () => {
  assert.equal(LINK_SHARES_TAG, 'LINK_SHARES');
  assert.equal(LINK_CHANGED_WORDS, 'That posting’s links changed while this was saved — read them again.');
  assert.equal(sharedWholeWords(3), 'That posting is shared across 3 rows — unlink its shares to link it whole.');
  assert.equal(sharedUnlinkWords(3), 'That posting is shared across 3 rows — name the row whose share to unlink.');
  assert.equal(sharedUnlinkWords(1), 'That posting is shared across 1 row — name the row whose share to unlink.');
  assert.equal(debitLinesWords(2), 'That posting has 2 debit lines — only a posting with one is shared.');
  assert.equal(isLinkRace(new Error('LINK_SHARES: the shares would come to 3600 of the posting\'s 3500 cents')), true, 'the tag in the message');
  assert.equal(isLinkRace(Object.assign(new Error('Invalid `prisma.planned_item_links.create()` invocation'), { meta: { message: 'LINK_SHARES: this posting is linked whole — it is not shared while that link stands' } })), true, 'the tag in the meta');
  assert.equal(isLinkRace(Object.assign(new Error('Unique constraint failed on the fields: (`journal_entry_id`)'), { code: 'P2002' })), true, 'a unique index');
  assert.equal(isLinkRace(new Error('connection reset')), false, 'a plain Error');
  assert.equal(isLinkRace(Object.assign(new Error('Record to update not found.'), { code: 'P2025' })), false, 'another code');
  assert.equal(isLinkRace('LINK_SHARES: a string'), false, 'a string is not an Error');
  assert.equal(isLinkRace({ message: 'LINK_SHARES', code: 'P2002' }), false, 'nor a look-alike object');
});

test('R5 the leaf is pure, and reads the amount rule rather than restating it', () => {
  const leaf = code(LEAF);
  assert.match(leaf, /^import \{ formatCents \} from '@\/lib\/budget\/format';\nimport \{ amountCentsOf, type PostingLines \} from '@\/lib\/calendar\/postingAmount';$/m);
  assert.equal(count(leaf, 'import '), 2, 'its two imports');
  assert.doesNotMatch(leaf, /prisma|@prisma|fetch\(|from 'react'|new Date\(\)|Date\.now/, 'no Prisma, no fetch, no React, no clock');
  assert.doesNotMatch(leaf, /entry\.ledger_entries\.find\(|Number\(debit\.amount\)/, 'no second amount rule');
  assert.match(leaf, /if \(debits !== 1 \|\| wholeCents === null\) return \{ words: debitLinesWords\(debits\), linkedTo: null \};/);
  assert.match(leaf, /if \(error\.message\.includes\(LINK_SHARES_TAG\) \|\| \(meta !== undefined && JSON\.stringify\(meta\)\.includes\(LINK_SHARES_TAG\)\)\) return true;\n\s*return \(error as \{ code\?: unknown \}\)\.code === 'P2002';/);
});

// ── THE SHEET'S MATCH AND BILL PAY'S PAID ───────────────────────────────────

test('M1 the sheet: three made-up shares of one made-up posting read their own shares, and together the posting once; a whole link reads the whole', () => {
  const row = (target_id: string, at: Date, cents: number | null) => ({ target_kind: 'routine_line', target_id, target_instant: at, journal_entry_id: 'je-shared', share_cents: cents === null ? null : BigInt(cents), journal_entry: PAYING });
  const shares = [row('line-1', AT_1, 1200), row('line-2', AT_2, 800), row('line-3', AT_3, 1500)];
  const inputs = shares.map(linkInputOf);
  assert.deepEqual(inputs.map((l) => l.amountCents), [1200, 800, 1500], 'each row its own share');
  assert.deepEqual(inputs.map((l) => l.journalEntryId), ['je-shared', 'je-shared', 'je-shared'], 'one posting');
  const matches = inputs.map((l) => matchOf([l]));
  assert.deepEqual(matches, [ // SPLIT-03 (2026-12-08): each a split of the $35.00 posting (splitOf [3500]); the field absent until then
    { cents: 1200, postings: 1, unreadable: 0, reversed: 0, splitOf: [3500] },
    { cents: 800, postings: 1, unreadable: 0, reversed: 0, splitOf: [3500] },
    { cents: 1500, postings: 1, unreadable: 0, reversed: 0, splitOf: [3500] },
  ]);
  assert.equal(matches.reduce((sum, m) => sum + (m === null || m.cents === null ? Number.NaN : m.cents), 0), amountCentsOf(PAYING), 'the three rows together: the posting once, never three times');
  const wholeLink = linkInputOf(row('line-1', AT_1, null));
  assert.equal(wholeLink.amountCents, 3500, 'a whole link reads the whole');
  assert.deepEqual(matchOf([wholeLink]), { cents: 3500, postings: 1, unreadable: 0, reversed: 0, splitOf: [] }); // SPLIT-03 (2026-12-08): a whole link, a split of nothing — the field absent until then
  assert.equal(linkInputOf({ ...row('line-2', AT_2, 800), journal_entry: { ...PAYING, status: 'reversed', reversed_by_entry_id: 'je-r' } }).reversed, true, 'a share of a reversed posting pays nothing, as any link');
});

const LA = 'America/Los_Angeles';
const billPlan = (id: string, name: string, budgetAmount: string): RoutinePlanInput => ({
  id, name, entityId: 'P', entityType: 'personal', timezone: LA, scheduleRrule: 'FREQ=MONTHLY;BYMONTHDAY=7;BYHOUR=0;BYMINUTE=0;BYSECOND=0', startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount, coaCode: '6300', steps: [], startTime: null, endTime: null, role: 'all_day',
});
const billOf = (id: string, name: string, budgetAmount: string): BillRoutine => ({ plan: billPlan(id, name, budgetAmount), role: 'all_day', lineNames: {} });
const everyVendor = (id: string, routine_id: string): PlanVendorRow => ({ id, routine_id, step_id: null, task_id: null, occurrence_at: null, vendor: { id: `v-${id}`, vendor_name: `Vendor ${id}`, entity_id: 'P' }, routine: null, step: null, task: null });
const BILL_POSTING_35: BillPosting = { status: 'posted', is_reversal: false, reversed_by_entry_id: null, ledger_entries: [{ entry_type: 'D', amount: BigInt(3500), account: { code: '6300', name: 'Bills', entity_id: 'P' } }, { entry_type: 'C', amount: BigInt(3500), account: { code: '1010', name: 'Checking', entity_id: 'P' } }] };
const DUE = '2031-10-07T07:00:00.000Z'; // 00:00 on the 7th, Los Angeles (PDT)
const billLink = (target_id: string, cents: number | null): BillLinkRow => ({ target_kind: 'routine', target_id, target_instant: new Date(DUE), journal_entry_id: 'je-bills', share_cents: cents === null ? null : BigInt(cents), journal_entry: BILL_POSTING_35 });

test('M2 bill pay: one made-up charge shared by two bills’ due days — each row PAID its own share, together the charge once', () => {
  const input = {
    from: '2031-10-01', to: '2031-10-31', now: new Date('2031-10-20T00:00:00.000Z'),
    books: [{ id: 'P', name: 'Personal', entity_type: 'personal' }],
    charts: { P: [{ code: '6300', name: 'Bills', account_type: 'expense', entity_id: 'P' }, { code: '1010', name: 'Checking', account_type: 'asset', entity_id: 'P' }] },
    routines: [billOf('bill-a', 'Bill A', '20'), billOf('bill-b', 'Bill B', '15')],
    vendors: [everyVendor('pv-a', 'bill-a'), everyVendor('pv-b', 'bill-b')],
  };
  const read = billPayOf({ ...input, links: [billLink('bill-a', 2000), billLink('bill-b', 1500)] });
  assert.ok(read.ok, 'the rule read');
  const paid = (bill: string) => { const r = read.rows.filter((x) => x.bill === bill && x.due === '2031-10-07'); assert.equal(r.length, 1, `${bill} is one row`); return r[0]; };
  assert.deepEqual([paid('Bill A').status, paid('Bill A').paid_cents], ['paid', 2000], 'Bill A: its share');
  assert.deepEqual([paid('Bill B').status, paid('Bill B').paid_cents], ['paid', 1500], 'Bill B: its share');
  assert.equal((paid('Bill A').paid_cents ?? Number.NaN) + (paid('Bill B').paid_cents ?? Number.NaN), 3500, 'the charge once');
  const wholeRead = billPayOf({ ...input, links: [billLink('bill-a', null)] });
  assert.ok(wholeRead.ok);
  assert.equal(wholeRead.rows.find((x) => x.bill === 'Bill A' && x.due === '2031-10-07')?.paid_cents, 3500, 'a whole link pays the whole');
});

// ── THE MIGRATION ─────────────────────────────────────────────────────────────

test('D1 the migration: its statements in order — the column, its two CHECKs, LINK-01’s index given way to two partial unique indexes and a plain one, the locking trigger', () => {
  const sql = code(MIGRATION);
  inOrder(sql, [
    'ALTER TABLE "planned_item_links" ADD COLUMN "share_cents" BIGINT;',
    'ALTER TABLE "planned_item_links" ADD CONSTRAINT "planned_item_links_share_above_zero"\n  CHECK ("share_cents" IS NULL OR "share_cents" > 0);',
    'ALTER TABLE "planned_item_links" ADD CONSTRAINT "planned_item_links_share_on_time_rows"\n  CHECK ("share_cents" IS NULL OR "target_kind" IN (\'routine\', \'routine_line\'));',
    'DROP INDEX "planned_item_links_one_item_per_posting";',
    'CREATE UNIQUE INDEX "planned_item_links_one_whole_per_posting"\n  ON "planned_item_links" ("journal_entry_id") WHERE "share_cents" IS NULL;',
    'CREATE UNIQUE INDEX "planned_item_links_one_share_per_occurrence"\n  ON "planned_item_links" ("journal_entry_id", "target_kind", "target_id", "target_instant") WHERE "share_cents" IS NOT NULL;',
    'CREATE INDEX "planned_item_links_journal_entry_id_idx" ON "planned_item_links" ("journal_entry_id");',
    'CREATE FUNCTION "planned_item_links_whole_or_shares"() RETURNS TRIGGER AS $$',
    'PERFORM 1 FROM "journal_entries" WHERE "id" = NEW."journal_entry_id" FOR NO KEY UPDATE;',
    'SELECT count(*) INTO held',
    'AND (NEW."share_cents" IS NULL OR l."share_cents" IS NULL);',
    'IF held > 0 THEN',
    'SELECT count(*), min("amount") INTO debits, whole',
    'WHERE "journal_entry_id" = NEW."journal_entry_id" AND "entry_type" = \'D\';',
    'IF debits <> 1 THEN',
    'SELECT COALESCE(sum(l."share_cents"), 0) INTO shared',
    'WHERE l."id" <> NEW."id" AND l."journal_entry_id" = NEW."journal_entry_id";',
    'IF shared + NEW."share_cents" > whole THEN',
    'RETURN NEW;',
    '$$ LANGUAGE plpgsql;',
    'CREATE TRIGGER "planned_item_links_whole_or_shares"\n  BEFORE INSERT OR UPDATE ON "planned_item_links"\n  FOR EACH ROW EXECUTE FUNCTION "planned_item_links_whole_or_shares"();',
  ], 'the migration');
  assert.equal(count(sql, 'PERFORM 1 FROM "journal_entries"'), 1, 'one lock, first');
  assert.ok(sql.indexOf('FOR NO KEY UPDATE;') < sql.indexOf('SELECT count(*) INTO held'), 'the posting locked before anything is read');
});

test('D2 the migration’s four refusals, each tagged LINK_SHARES and a check_violation; no backfill; authored, not applied; byte for byte as ruled', () => {
  const sql = code(MIGRATION);
  inOrder(sql, [
    "RAISE EXCEPTION 'LINK_SHARES: this posting is held by % other link(s) — a whole link stands alone', held\n        USING ERRCODE = 'check_violation';",
    "RAISE EXCEPTION 'LINK_SHARES: this posting is linked whole — it is not shared while that link stands'\n        USING ERRCODE = 'check_violation';",
    "RAISE EXCEPTION 'LINK_SHARES: this posting has % debit line(s) — only a posting with one is shared', debits\n        USING ERRCODE = 'check_violation';",
    "RAISE EXCEPTION 'LINK_SHARES: the shares would come to % of the posting''s % cents', shared + NEW.\"share_cents\", whole\n        USING ERRCODE = 'check_violation';",
  ], 'the refusals');
  assert.equal(count(sql, 'RAISE EXCEPTION '), 4, 'four refusals');
  assert.equal(count(sql, `RAISE EXCEPTION '${LINK_SHARES_TAG}: `), 4, 'each tagged with the leaf’s tag');
  assert.doesNotMatch(sql, /INSERT INTO|(^|\n)\s*UPDATE\s+"|DELETE FROM|ALTER TABLE "journal_entries"|ALTER TABLE "ledger_entries"/, 'no backfill, no row written, the books untouched');
  const notes = comments(MIGRATION);
  assert.match(notes, /-- SPLIT-01 \(Alex, 2026-12-08\) — ONE POSTING, SHARED ACROSS TIME ROWS\./);
  assert.match(notes, /-- AUTHORED, NOT APPLIED to any database\. Claude Code cannot reach Azure Postgres\./);
  assert.match(notes, /NO BACKFILL: every link before this is whole,\n-- and share_cents NULL says exactly that\./);
  assert.deepEqual([lineCount(MIGRATION), sha256(whole(MIGRATION))], [103, 'a1814315b0b30bffc4e94d969e9faadd5e0b75067cbf6ca8f13b3a6ea50b205f'], 'the migration as ruled, byte for byte');
});

// ── THE SCHEMA ────────────────────────────────────────────────────────────────

test('D3 the schema: the model where it stood, :366 without @unique, share_cents on :369, the posting’s index on :372; no line moved', () => {
  const lines = linesOf(SCHEMA);
  assert.equal(lineCount(SCHEMA), 5056, 'its length unchanged — its lines are cited'); // WORKLOG-01a (2026-12-21): 5,056 — the work log's two models stand after the last model (:4985–:5056), and no line above them moved; 4,984 until then. HOST-01 (2026-12-18): 4,984 — operations_hosted_events and operations_event_guests stand after the last model (:4919–:4984), and no line above them moved; 4,918 until then
  assert.equal(lines[358], 'model planned_item_links {', ':359');
  assert.equal(lines[365], '  journal_entry_id String', ':366 — no @unique: one posting, a whole link or shares');
  assert.match(lines[368], /^ {2}share_cents {6}BigInt\? {3}\/\/ SPLIT-01 \(2026-12-08\): NULL is the whole posting; set, a share of it in cents — whole or shares, never both/, ':369, on the blank that stood there');
  assert.equal(lines[371], '  @@index([journal_entry_id])', ':372, on the blank that stood there — the migration’s planned_item_links_journal_entry_id_idx');
  assert.deepEqual([lines[374], lines[375]], ['  @@map("planned_item_links")', '}'], ':375–:376');
  const model = code(SCHEMA).slice(code(SCHEMA).indexOf('model planned_item_links {'), code(SCHEMA).indexOf('@@map("planned_item_links")'));
  assert.doesNotMatch(model, /@unique/, 'nothing unique by Prisma — the partial indexes are the migration’s');
  assert.match(model, /^ {2}share_cents {6}BigInt\? *$/m, 'a nullable BigInt, nothing more — its words are a comment');
  assert.match(code(SCHEMA), /^ {2}planned_item_links planned_item_links\[\]$/m, 'journal_entries’ back-relation, a list already');
});

// ── THE LINKS ROUTE ───────────────────────────────────────────────────────────

test('P1 the POST: the share read with the body, then ownership, the posting, reversed, the held read user-scoped, the refusal, the create on :269 with share_cents, the race said, the audit with the share', () => {
  const post = bodyOf(code(ROUTE), 'POST');
  inOrder(post, [
    'let body: { kind?: string; id?: string; instant?: string | null; journalEntryId?: string; shareCents?: unknown };',
    "if (!body.journalEntryId) return NextResponse.json({ error: 'journalEntryId is required' }, { status: 400 }); const share = readShareCents(body.shareCents, t.kind); if (!share.ok) return NextResponse.json({ error: share.words }, { status: 400 });",
    'if (!(await ownsTarget(targetOwnerQuery(t.kind, t.id, user.id)))) {',
    'const entry = await prisma.journal_entries.findFirst({',
    'where: { id: body.journalEntryId, userId: user.id },',
    'if (isReversedPosting(entry)) return NextResponse.json({ error: reversedRefusalWords(entry) }, { status: 409 });',
    'const held = await prisma.planned_item_links.findMany({ where: { journal_entry_id: entry.id, user_id: user.id }, select: { target_kind: true, target_id: true, target_instant: true, share_cents: true } });',
    'const refused = linkRefusalOf({ held, shareCents: share.cents, target: t, posting: entry });',
    'if (refused !== null) {',
    'error: refused.words,',
    'linkedTo: refused.linkedTo,',
    '}, { status: 409 });',
    'const link = await prisma.planned_item_links.create({',
    'journal_entry_id: entry.id,',
    'linked_by: user.email, share_cents: share.cents === null ? null : BigInt(share.cents),',
    '}).catch((error: unknown) => { if (isLinkRace(error)) return null; throw error; });',
    'if (link === null) return NextResponse.json({ error: LINK_CHANGED_WORDS }, { status: 409 });',
    'await writeAuditLog({',
    'journal_entry_id: entry.id, amountCents: amountCentsOf(entry), shareCents: share.cents } },',
    'return NextResponse.json({ link: { journalEntryId: link.journal_entry_id, linkedAt: link.linked_at.toISOString(), shareCents: share.cents } }, { status: 201 });',
  ], 'the POST');
  assert.equal(linesOf(ROUTE)[268], '  const link = await prisma.planned_item_links.create({', ':269 the one create, as PipelineDeck.tsx cites it');
  assert.doesNotMatch(code(ROUTE), /findUnique\(\{ where: \{ journal_entry_id/, 'no read of a link as if a posting held one');
  assert.doesNotMatch(code(ROUTE), /ALLOC-01|at most one item/, 'LINK-01’s words gave way to the leaf’s');
  assert.equal(count(post, 'planned_item_links.create('), 1, 'one create');
  assert.match(code(ROUTE), /^import \{ stayRowOf \} from '@\/lib\/operations\/stay'; import \{ LINK_CHANGED_WORDS, SHARES_ASK_WORDS, SHARE_KINDS, heldSharesOf, isLinkRace, linkRefusalOf, openToShare, readShareCents, sharedUnlinkWords, type HeldShare \} from '@\/lib\/calendar\/linkShares';$/m, ':67 joined'); // SPLIT-04 (2026-12-09): and the GET's shares names — SHARES_ASK_WORDS, SHARE_KINDS, heldSharesOf, openToShare, HeldShare (split04.test.ts); without them until then
});

test('P2 the DELETE: one row’s share at a time — the item by kind, id and instant; the posting alone while it holds one link; never more than one link goes', () => {
  const del = bodyOf(code(ROUTE), 'DELETE');
  inOrder(del, [
    'const user = await caller();',
    "if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
    'const q = request.nextUrl.searchParams;',
    "const journalEntryId = q.get('journalEntryId');",
    "if (!journalEntryId) return NextResponse.json({ error: 'journalEntryId is required' }, { status: 400 });",
    "const item = q.get('kind') === null ? null : readTarget(q.get('kind'), q.get('id'), q.get('instant'));",
    'if (item !== null && !item.ok) return NextResponse.json({ error: item.reason }, { status: 400 });',
    'const links = await prisma.planned_item_links.findMany({',
    'where: { journal_entry_id: journalEntryId, user_id: user.id, ...(item === null ? {} : { target_kind: item.kind, target_id: item.id, target_instant: item.instant }) },',
    'include: { journal_entry: { select: LINKED_POSTING_SELECT } },',
    "if (links.length === 0) return NextResponse.json({ error: 'No such link' }, { status: 404 });",
    'if (links.length > 1) return NextResponse.json({ error: sharedUnlinkWords(links.length) }, { status: 400 });',
    'const link = links[0];',
    'const removed = await prisma.planned_item_links.deleteMany({',
    'where: { id: link.id, user_id: user.id },',
    "if (removed.count === 0) return NextResponse.json({ error: 'No such link' }, { status: 404 });",
    'await writeAuditLog({',
    'amountCents: amountCentsOf(link.journal_entry), shareCents: link.share_cents === null ? null : Number(link.share_cents) } },',
    'return NextResponse.json({ unlinked: journalEntryId });',
  ], 'the DELETE');
  assert.equal(count(code(ROUTE), 'planned_item_links.deleteMany('), 1, 'one delete, of one row');
  assert.doesNotMatch(del, /deleteMany\(\{\s*where: \{ journal_entry_id/, 'never every link of a posting at once');
});

test('P3 the GET: each link’s amount by the one rule and the whole a share is of; the candidates as they were — a posting with any link is not offered', () => {
  const get = bodyOf(code(ROUTE), 'GET');
  assert.equal(linesOf(ROUTE)[194].slice(0, linesOf(ROUTE)[194].indexOf(' // SPLIT-01')), '      return { ...posting, amountCents: e ? linkAmountCentsOf({ share_cents: l.share_cents, journal_entry: e }) : null, shareOfCents: e ? linkShareOfCents({ share_cents: l.share_cents, journal_entry: e }) : null, linkedAt: l.linked_at.toISOString(), linkedBy: l.linked_by };', ':195, in place'); // SPLIT-03 (2026-12-08): the whole a share is of by the one rule, linkShareOfCents — `e && l.share_cents !== null ? amountCentsOf(e) : null` until then
  assert.match(get, /planned_item_links: shares === null \? \{ none: \{\} \} : \{ none: \{ OR: \[\{ share_cents: null \}, \{ target_kind: t\.kind, target_id: t\.id, target_instant: t\.instant \}\] \} \},\n\s*\.\.\.PAYING_POSTING_WHERE,/, 'not asked: still not offered while it holds any link; asked by a Time row’s list: held by shares on other rows alone'); // SPLIT-04 (2026-12-09): both arms of :174 (split04.test.ts); `planned_item_links: { none: {} },` and 'still not offered while it holds any link' until then
  assert.match(code(ROUTE), /^import \{ LINKED_POSTING_SELECT, PAYING_POSTING_WHERE, REVERSED_POSTING_WHERE, amountCentsOf, isReversedPosting, linkAmountCentsOf, linkShareOfCents, nearestPostings, reversedRefusalWords \} from '@\/lib\/calendar\/postingAmount';$/m, ':63'); // SPLIT-03 (2026-12-08): and linkShareOfCents, joining :63 — without it until then
  assert.equal(linesOf(ROUTE)[187], '  return NextResponse.json({', ':188 the answer, unmoved');
});

// ── EVERY TIME ROW'S MATCH, BY THE ONE RULE ───────────────────────────────────

test('T1 the three reads that feed a Time row’s MATCH select share_cents, on their own lines', () => {
  for (const [file, line, select] of READS) {
    assert.match(linesOf(file)[line - 1], new RegExp(`^ +select: \\{ target_kind: true, target_id: true, target_instant: true, journal_entry_id: true, share_cents: true, journal_entry: \\{ select: ${select} \\} \\},$`), `${file}:${line}`);
  }
});

test('T2 ledger.ts and billPay.ts take a link’s amount by linkAmountCentsOf — no other read of a posting’s amount there', () => {
  const ledger = code(LEDGER);
  assert.match(ledger, /^import \{ isReversedPosting, linkAmountCentsOf, linkShareOfCents, type LinkedPostingRow \} from '@\/lib\/calendar\/postingAmount';$/m, ':340'); // SPLIT-03 (2026-12-08): and linkShareOfCents, joining :340 — without it until then
  assert.match(ledger, /export function linkInputOf\(row: \{ target_kind: string; target_id: string; target_instant: Date \| null; journal_entry_id: string; share_cents: bigint \| null; journal_entry: LinkedPostingRow \}\): LedgerLinkInput \{/);
  assert.equal(linesOf(LEDGER)[410], '  return { kind: row.target_kind, targetId: row.target_id, instant: row.target_instant.toISOString(), journalEntryId: row.journal_entry_id, amountCents: linkAmountCentsOf(row), shareOfCents: linkShareOfCents(row), reversed: isReversedPosting(row.journal_entry) };', ':411'); // SPLIT-03 (2026-12-08): and the whole a share is of, in place — without shareOfCents until then // HOST-03 (2026-12-18): :411 — the import of the hosting rules and its note stand above it, two lines; :409 until then
  assert.doesNotMatch(ledger, /\bamountCentsOf\(/, 'ledger.ts reads no posting’s amount but through the one rule');
  const bill = code(BILL_PAY);
  assert.match(bill, /^import \{ isReversedPosting, linkAmountCentsOf, linkShareOfCents, reversedLinkedWords, type PostingState \} from '@\/lib\/calendar\/postingAmount';$/m, ':37'); // SPLIT-03 (2026-12-08): and linkShareOfCents, joining :37 — without it until then
  assert.equal(linesOf(BILL_PAY)[64].slice(0, linesOf(BILL_PAY)[64].indexOf(' //')), '  readonly journal_entry_id: string; readonly share_cents: bigint | null;', ':65 joined');
  assert.match(bill, /const match: LedgerMatch \| null = matchOf\(links\.map\(\(l\) => \(\{ amountCents: linkAmountCentsOf\(l\), shareOfCents: linkShareOfCents\(l\), reversed: isReversedPosting\(l\.journal_entry\) \}\)\)\);/, ':258'); // SPLIT-03 (2026-12-08): each link also says the whole its share is of, in place — without shareOfCents until then
  assert.doesNotMatch(bill, /\bamountCentsOf\(/, 'billPay.ts reads no posting’s amount but through the one rule');
});

// ── THE REKEY ─────────────────────────────────────────────────────────────────

test('K1 the rekey: the links read with their posting, key and share; a moving share whose new key is taken refused by name before any write; the move unchanged; no line moved', () => {
  const lines = linesOf(REKEY);
  assert.equal(lineCount(REKEY), 1007, 'no line moved');
  assert.equal(lines[824].slice(0, lines[824].indexOf(' //')), '          const links = await tx.planned_item_links.findMany({ where: { user_id: user.id, target_instant: { not: null }, OR: linkOr }, select: { id: true, target_instant: true, journal_entry_id: true, target_kind: true, target_id: true, share_cents: true } }); const hosted = await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr }, select: { id: true, routine_id: true, step_id: true, occurrence_at: true, rsvp_by: true } });', ':825'); // HOST-02 (2026-12-18): the plan's hosted events are read beside its links, on this line, under a note — the links' read stands as it was and the events' joins it, so the line is read to its note (as :409 reads a joined line); `assert.equal(lines[824], …, ':825')` — the line whole, the links' alone — until then
  const proof = code(REKEY).split('\n')[844];
  inOrder(proof, [
    'const shareKey = (l: { journal_entry_id: string; target_kind: string; target_id: string }, at: Date) => `${l.journal_entry_id}|${l.target_kind}|${l.target_id}|${at.getTime()}`;',
    'const takenShares = new Set((await tx.planned_item_links.findMany({ where: { user_id: user.id, OR: linkOr, share_cents: { not: null }, target_instant: { in: targets } }, select: { journal_entry_id: true, target_kind: true, target_id: true, target_instant: true } })).map((l) => shareKey(l, l.target_instant as Date)));',
    'for (const l of links) { const to = toOf.get((l.target_instant as Date).getTime()); if (to && l.share_cents !== null && takenShares.has(shareKey(l, to))) throw new RekeyRefused(409, occupiedWords(\'plan_links\', to, nextTz)); }',
  ], ':845 the proof');
  assert.match(comments(REKEY).split('\n')[844], /SPLIT-01 \(2026-12-08\): a share is one per posting per occurrence .* a whole link is one per posting, never keyed by its instant/, ':845 says why');
  assert.equal(lines[852].slice(0, lines[852].indexOf(' //')), '          for (const l of links) { const to = toOf.get((l.target_instant as Date).getTime()); if (to) { await tx.planned_item_links.update({ where: { id: l.id }, data: { target_instant: to } }); counts.plan_links += 1; } } for (const h of hosted) { const to = toOf.get(h.occurrence_at.getTime()); if (to) { await tx.operations_hosted_events.update({ where: { id: h.id, user_id: user.id }, data: { occurrence_at: to } }); counts.hosted_events += 1; } }', ':853 the links’ move, unchanged, and the hosted events’ after it'); // HOST-02 (2026-12-18): the hosted events' move follows the links' on this line, under a note — the links' move stands as it was, so the line is read to its note; `assert.equal(lines[852], …, ':853 the move, unchanged')` — the line whole, the links' alone — until then
  inOrder(code(REKEY), ["throw new RekeyRefused(409, occupiedWords('plan_vendors', to, nextTz));", "throw new RekeyRefused(409, occupiedWords('plan_links', to, nextTz));", 'const counts = { completions: 0, stop_records: 0, plan_vendors: 0, plan_links: 0, hosted_events: 0 };', 'await tx.planned_item_links.update({ where: { id: l.id }, data: { target_instant: to } });'], 'proven, then moved'); // HOST-02 (2026-12-18): the counts gain hosted_events, the fifth table — 'const counts = { completions: 0, stop_records: 0, plan_vendors: 0, plan_links: 0 };' until then
});

// ── THE LAW ───────────────────────────────────────────────────────────────────

test('L1 the link law re-said in place: rule 6 holds whole or shares by SPLIT-01’s migration alone, and every Time row’s MATCH by the one rule; 11,254 lines', () => {
  const lines = linesOf(LAW);
  assert.equal(lineCount(LAW), 11254, 'its length kept — lines of it are read by number');
  assert.match(lines[2838], /^\/\/ 6\. THE CARDINALITY IS THE DATABASE'S, not a convention\. SPLIT-01 \(Alex, 2026-12-08\): LINK-01's one-item-per-posting index gave way to WHOLE OR SHARES/, ':2839 its comment');
  const law = code(LAW);
  for (const piece of [
    "const SPLIT_MIGRATION = 'prisma/migrations/20261208150000_split_01_link_shares/migration.sql'; const splitMigration = codeOf(SPLIT_MIGRATION);",
    'if (!/CREATE UNIQUE INDEX "planned_item_links_one_item_per_posting"[\\s\\S]{0,120}\\("journal_entry_id"\\)/.test(linkMigration)) linkFail(',
    "const droppedBy = ALL_MIGRATIONS.filter((m) => /^DROP INDEX \"planned_item_links_one_item_per_posting\";$/m.test(m.sql)).map((m) => m.dir); if (droppedBy.join(', ') !== '20261208150000_split_01_link_shares') linkFail(",
    'if (!/CREATE UNIQUE INDEX "planned_item_links_one_whole_per_posting"\\s+ON "planned_item_links" \\("journal_entry_id"\\) WHERE "share_cents" IS NULL;/.test(splitMigration)) linkFail(',
    'if (!/CREATE UNIQUE INDEX "planned_item_links_one_share_per_occurrence"\\s+ON "planned_item_links" \\("journal_entry_id", "target_kind", "target_id", "target_instant"\\) WHERE "share_cents" IS NOT NULL;/.test(splitMigration)) linkFail(',
    'if (!/ADD CONSTRAINT "planned_item_links_share_above_zero"\\s+CHECK \\("share_cents" IS NULL OR "share_cents" > 0\\);/.test(splitMigration)) linkFail(',
    'if (!/ADD CONSTRAINT "planned_item_links_share_on_time_rows"\\s+CHECK \\("share_cents" IS NULL OR "target_kind" IN \\(\'routine\', \'routine_line\'\\)\\);/.test(splitMigration)) linkFail(',
    'if (!/PERFORM 1 FROM "journal_entries" WHERE "id" = NEW\\."journal_entry_id" FOR NO KEY UPDATE;/.test(splitMigration)) linkFail(',
    "if (!/WHERE \"journal_entry_id\" = NEW\\.\"journal_entry_id\" AND \"entry_type\" = 'D';/.test(splitMigration)) linkFail(",
    'if (!/BEFORE INSERT OR UPDATE ON "planned_item_links"/.test(splitMigration)) linkFail(',
    "if (raises.length === 0 || (splitMigration.match(/RAISE EXCEPTION 'LINK_SHARES: /g) ?? []).length !== raises.length) linkFail(",
    "if (!codeOf('src/lib/calendar/linkShares.ts').includes(\"export const LINK_SHARES_TAG = 'LINK_SHARES';\")) linkFail(",
    "for (const f of ['src/lib/operations/ledgerAnswer.ts', 'src/app/api/operations/routines/month/route.ts', 'src/app/api/bill-pay/route.ts']) { if (!codeOf(f).includes('journal_entry_id: true, share_cents: true, journal_entry: { select:')) linkFail(",
    "if (!codeOf('src/lib/operations/ledger.ts').includes('amountCents: linkAmountCentsOf(row),')) linkFail(",
    "if (!linkRoute.includes('amountCents: e ? linkAmountCentsOf({ share_cents: l.share_cents, journal_entry: e }) : null')) linkFail(",
  ]) assert.ok(law.includes(piece), piece);
  assert.match(lines[2907], /^ {2}if \(!\/matchOf\\\(links\\\.map\\\(\\\(l\\\) => \\\(\\\{ amountCents: linkAmountCentsOf\\\(l\\\), shareOfCents: linkShareOfCents\\\(l\\\), reversed: isReversedPosting\\\(l\\\.journal_entry\\\) \\\}\\\)\\\)\\\)\/\.test\(codeOf\('src\/lib\/operations\/billPay\.ts'\)\)\) linkFail\(/, ':2908 bill pay’s MATCH by the one rule'); // SPLIT-03 (2026-12-08): the law quotes Bill Pay's new expression, in place — without shareOfCents until then
  assert.match(lines[2944], /^if \(linkViolations === 0\) console\.log\(`✔ The link law passed — \$\{LINKABLE_KINDS\.length\} linkable kinds, the occurrence keyed on its instant, whole or shares enforced in SQL \(SPLIT-01\); no matcher/, ':2945 the pass line');
  assert.doesNotMatch(law, /does not enforce one item per posting/, 'LINK-01’s one-item clause gave way');
  // The law's own probes of the migration hold today.
  const split = code(MIGRATION);
  assert.ok(/CREATE UNIQUE INDEX "planned_item_links_one_whole_per_posting"\s+ON "planned_item_links" \("journal_entry_id"\) WHERE "share_cents" IS NULL;/.test(split));
  assert.ok(/CREATE UNIQUE INDEX "planned_item_links_one_item_per_posting"[\s\S]{0,120}\("journal_entry_id"\)/.test(code('prisma/migrations/20260917120000_link_01_planned_item_links/migration.sql')), 'LINK-01’s migration, never rewritten');
});
