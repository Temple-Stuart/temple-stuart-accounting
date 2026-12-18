/**
 * LEDGER-03 (Alex, 2026-10-19) — THE MATCH COLUMN READS THE BOOKS' LINK.
 *
 * "Match — amount from Books … never auto link due to risk for error." A stop
 * record's Match is the posting that settled it, linked BY HAND on
 * planned_item_links (LINK-01) — the link the books already hold for a routine
 * occurrence or a line. The ledger route reads the caller's links in ONE query;
 * the rule joins each record to its links by the record's own three fields
 * (kind, target_id, occurrence_at) = the link's (target_kind, target_id,
 * target_instant); the cell prints the sum with a cue against ACTUAL; the
 * picker (LinkPicker.tsx) is LINK-01's list on the row — date order, nothing
 * pre-selected, nothing ranked; a link is audited from this ruling.
 *
 * The rule (src/lib/operations/ledger.ts) is DRIVEN over a fixture built the
 * Budget's own way, as ledger02.test.ts builds its own, with links of both
 * kinds; the routes, the leaf, the hook, the picker, the section, the
 * migration and the schema are anchored to their source with comments
 * stripped (TEST-TRUTH-01). The pins that moved in ledger01, ledger02, move01
 * and the migration-order ladder carry dated LEDGER-03 notes there.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOnceRRule } from '../operations/rruleHelpers'; // EDIT-01 (2026-11-28): the fixture states each routine's one-off-ness by the rule's own test
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { AuditActionType } from '@prisma/client';
import { code, comments, rejoin } from '../sourceText';
import { buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import type { RoutineWords } from '../budget/planLines';
import type { StayRow } from '../operations/stay';
import type { StopRecordRow } from '../operations/stopRecord';
import { POSTING_LINES_SELECT, amountCentsOf } from '../calendar/postingAmount';
import {
  routineClocksOf, routineSchedulesOf, CANDIDATES_WORDS, LEDGER_HEAD_WORDS, LINKED_POSTINGS_WORDS, LINKS_LOADING_WORDS, LINK_WORDS, NO_CANDIDATES_WORDS, NO_LINKED_POSTINGS_WORDS, NO_READABLE_AMOUNT_WORDS, NO_SUGGESTION_WORDS,
  PICKER_CANCEL_WORDS, UNLINK_WORDS,
  ledgerCsv, ledgerOf, ledgerTotals, linkKeyOf, matchCellTitle, matchCellWords, matchCoverageWords, matchOf, matchState, matchTotalWords, planMinutesOf, postingAmountWords, postingDateWords, readableMatchCents,
  unreadableWords, varianceCoverageWords,
  type LedgerInput, type LedgerLinkInput, type LedgerRecordInput, type LedgerRow, type LedgerVendorRow,
} from '../operations/ledger';

const RULES = 'src/lib/operations/ledger.ts';
const SECTION = 'src/components/workbench/operations/ledger/LedgerSection.tsx';
const PICKER = 'src/components/workbench/operations/ledger/LinkPicker.tsx';
const HOOK = 'src/components/hub/useLineLinks.tsx';
const PANEL = 'src/components/hub/EventDetailPanel.tsx';
const LEAF = 'src/lib/calendar/postingAmount.ts';
const LINKS_ROUTE = 'src/app/api/calendar/links/route.ts';
const LEDGER_ROUTE = 'src/app/api/operations/ledger/route.ts';
// READS-01b (Alex, 2026-11-07): the route's body — the links read among its eight — is this answer function; its pins moved with the code (db., userId).
const LEDGER_ANSWER = 'src/lib/operations/ledgerAnswer.ts';
const AUDIT_ROUTE = 'src/app/api/audit-log/route.ts';
const SCHEMA = 'prisma/schema.prisma';
const MIGRATIONS = 'prisma/migrations';
const MIGRATION_DIR = '20261019230000_ledger_03_planned_item_link_audit';
const MIGRATION = `${MIGRATIONS}/${MIGRATION_DIR}/migration.sql`;
/** The drill panel at 9680cf7b (main after #1833), whole file — LEDGER-03 touches it not at all. */
// CAL-02 (Alex, 2026-10-27): the panel's Category (COA) row became ACCOUNT for a routine occurrence and each line prints its own account words (cal02b.test.ts) — the byte-for-byte pin moved from 9680cf7b's 4e448408… to this change's file.
// LINK-LAW-01 (Alex, 2026-10-28, ruling C): a reversed linked posting wears a tag and the actual's note says how many were left out; each candidate list says how
// many reversed postings it did not offer — the byte-for-byte pin moved from CAL-02's 333c96a6… to this change's file (linkLaw01.test.ts drives the words).
const PANEL_SHA256 = '3fee9d0e91d12c00255b71ab50c38c395a2a09a04aba9eef364e8d3cd9dc36d3'; // SPLIT-02 (2026-12-08): the panel's unlink names its row — :253 guards its target and :255's DELETE reads linkShares.ts unlinkQuery, in place, its import joining :69 (split02.test.ts) — 8d6af740f7e2453227a839db45ee3168cf4f450e333c19dd0282cf5acfdad2a1 until then // LINKNEAR-01 (2026-12-08): the panel's load refuses an answer without the window's count and keeps it beside the reversed count, and both its lists say what they left out (linkNear01.test.ts) — 9abda0f9d38a23af8e86a437e450adc82c7678673b845c1ec7c6a9a2482588b2 until then // CAL-EDIT (2026-12-07): the panel takes moreFacts and box, and draws its census line only with no box — 423fa7e0de793233eb1da0cf68ed51cebffd7e07500ca1f954f73bf31995c4e7 until then // DAYS-02 (2026-12-07): labelClass exported for the calendar's day card, the file's one change — LINK-LAW-01's f8eb9e968096e40178e61db8488444ac02f13793f61b6428906b67ec4b578e6c until then

// ── FIXTURES (the Budget's own shapes, as ledger02.test.ts builds them) ─────

const BKK = 'Asia/Bangkok';
const FROM = '2026-10-11';
const TO = '2026-10-13';
const NOW = new Date('2026-10-14T00:00:00.000Z');
const MORNING_11 = '2026-10-11T00:00:00.000Z';
const MORNING_12 = '2026-10-12T00:00:00.000Z';
const MORNING_13 = '2026-10-13T00:00:00.000Z';
const CLIENT_13 = '2026-10-13T05:30:00.000Z';
const YOGA_12 = '2026-10-12T10:00:00.000Z';

const routine = (over: Partial<RoutinePlanInput> & { id: string; name: string; scheduleRrule: string }): RoutinePlanInput => ({
  entityId: 'P', entityType: 'personal', timezone: BKK, startDate: null, endDate: null, covers: null, removedDays: [], budgetAmount: null, coaCode: null, steps: [], startTime: null, endTime: null, role: 'none', ...over, // SUPERSEDE-01c (2026-11-08): the role, stated
});
const ROUTINES: RoutinePlanInput[] = [
  routine({ id: 'morning', name: 'Morning', scheduleRrule: 'FREQ=DAILY;BYHOUR=7;BYMINUTE=0', steps: [
    { id: 'coffee', stepOrder: 1, budgetAmount: 10, coaCode: '5100', durationMinutes: null, timeOfDay: null },
    { id: 'stretch', stepOrder: 2, budgetAmount: 8, coaCode: '5100', durationMinutes: null, timeOfDay: null },
    { id: 'lunch', stepOrder: 3, budgetAmount: 15, coaCode: '5200', durationMinutes: null, timeOfDay: null },
  ] }),
  routine({ id: 'client', name: 'Client lunch', scheduleRrule: 'FREQ=DAILY;BYHOUR=12;BYMINUTE=30', entityId: 'B', entityType: 'sole_prop', budgetAmount: 25, coaCode: '6100' }),
];
const ROLES = new Map([['morning', 'place'], ['client', 'place'], ['yoga', 'place']]);
const WORDS = new Map<string, RoutineWords>([
  ['morning', { name: 'Morning', timezone: BKK, steps: new Map([['coffee', { activity: 'Coffee', timeOfDay: '07:30' }], ['stretch', { activity: 'Stretch', timeOfDay: '06:30' }], ['lunch', { activity: 'Lunch', timeOfDay: '12:00' }]]) }],
  ['client', { name: 'Client lunch', timezone: BKK, steps: new Map() }],
]);
const VENDORS: LedgerVendorRow[] = []; // TIMESHEET-04b (2026-11-27): the ledger's vendor rows carry their planned items and their vendor's Instagram tag (ledger.ts LedgerVendorRow; PlanVendorRow until then) — none in this fixture
const STAYS: StayRow[] = [{ id: 'cnx', place: 'Chiang Mai, Thailand 🇹🇭', starts_on: '2026-10-13', ends_on: '2026-10-20' }];
const ACCOUNTS = [{ entityId: 'P', code: '5100', name: 'Meals' }, { entityId: 'B', code: '6100', name: 'Client meals' }];
const BOOKS = [{ id: 'P', entityType: 'personal' }, { id: 'B', entityType: 'sole_prop' }];

const record = (over: Partial<StopRecordRow> & { id: string; kind: StopRecordRow['kind']; target_id: string; occurrence_at: string }): StopRecordRow => ({
  outcome: 'done', done_at: `${over.occurrence_at.slice(0, 11)}00:41:00.000Z`, actual_cents: null, rating: null, note: null, notes: null, what: null, actual_minutes: null, ...over, // RECWHAT-01 (2026-12-05): and its what — none here
});
const morningLine = (r: StopRecordRow, activity: string, timeOfDay: string): LedgerRecordInput => ({ record: r, routineId: 'morning', routineName: 'Morning', zone: BKK, role: 'place', activity, timeOfDay, durationMinutes: null }); // TIME-03: the input grows additively — null here, time03.test.ts drives the minutes

const RECORDS: LedgerRecordInput[] = [
  morningLine(record({ id: 'r-coffee-13', kind: 'routine_line', target_id: 'coffee', occurrence_at: MORNING_13, actual_cents: 898, rating: 4, note: 'khao soi, "the good one"' }), 'Coffee', '07:30'),
  morningLine(record({ id: 'r-stretch-13', kind: 'routine_line', target_id: 'stretch', occurrence_at: MORNING_13, outcome: 'skipped', done_at: null, note: 'rain' }), 'Stretch', '06:30'),
  morningLine(record({ id: 'r-lunch-13', kind: 'routine_line', target_id: 'lunch', occurrence_at: MORNING_13, rating: 3 }), 'Lunch', '12:00'),
  { record: record({ id: 'r-client-13', kind: 'routine', target_id: 'client', occurrence_at: CLIENT_13, actual_cents: 3000, rating: 5 }), routineId: 'client', routineName: 'Client lunch', zone: BKK, role: 'place', activity: null, timeOfDay: null, durationMinutes: null },
  morningLine(record({ id: 'r-coffee-12', kind: 'routine_line', target_id: 'coffee', occurrence_at: MORNING_12, actual_cents: 1200, rating: 5, note: 'latte' }), 'Coffee', '07:30'),
  { record: record({ id: 'r-yoga-12', kind: 'routine', target_id: 'yoga', occurrence_at: YOGA_12, actual_cents: 500, rating: 2 }), routineId: 'yoga', routineName: 'Yoga', zone: BKK, role: 'place', activity: null, timeOfDay: null, durationMinutes: null },
  morningLine(record({ id: 'r-coffee-11', kind: 'routine_line', target_id: 'coffee', occurrence_at: MORNING_11, actual_cents: 1000 }), 'Coffee', '07:30'),
];

/** The links as the route reads them — both kinds; the ones that must NOT join are named. */
const LINKS: LedgerLinkInput[] = [ // SPLIT-03 (2026-12-08): every link below is whole — shareOfCents null (postingAmount.ts linkShareOfCents); without the field until then
  // The coffee line on Oct 13: one posting, equal to the actual to the cent.
  { kind: 'routine_line', targetId: 'coffee', instant: MORNING_13, journalEntryId: 'je-coffee-13', amountCents: 898, shareOfCents: null, reversed: false },
  // The stepless client lunch on Oct 13: two postings that sum to the actual.
  { kind: 'routine', targetId: 'client', instant: CLIENT_13, journalEntryId: 'je-client-a', amountCents: 2500, shareOfCents: null, reversed: false },
  { kind: 'routine', targetId: 'client', instant: CLIENT_13, journalEntryId: 'je-client-b', amountCents: 500, shareOfCents: null, reversed: false },
  // The coffee line on Oct 12: a posting that differs from the actual.
  { kind: 'routine_line', targetId: 'coffee', instant: MORNING_12, journalEntryId: 'je-coffee-12', amountCents: 1000, shareOfCents: null, reversed: false },
  // The yoga (no plan line): one posting the books cannot read — reported, never summed as zero.
  { kind: 'routine', targetId: 'yoga', instant: YOGA_12, journalEntryId: 'je-yoga', amountCents: null, shareOfCents: null, reversed: false },
  // The lunch line on Oct 13: a posting, but the record carries no actual — a sum with no cue.
  { kind: 'routine_line', targetId: 'lunch', instant: MORNING_13, journalEntryId: 'je-lunch', amountCents: 1500, shareOfCents: null, reversed: false },
  // MUST NOT JOIN: the same step and day as r-coffee-11 but one millisecond off — byte for byte, or nothing.
  { kind: 'routine_line', targetId: 'coffee', instant: '2026-10-11T00:00:00.001Z', journalEntryId: 'je-off-by-one', amountCents: 1000, shareOfCents: null, reversed: false },
  // MUST NOT JOIN: the step's id under the ROUTINE kind.
  { kind: 'routine', targetId: 'coffee', instant: MORNING_11, journalEntryId: 'je-wrong-kind', amountCents: 1000, shareOfCents: null, reversed: false },
  // MUST NOT JOIN: a day with no record of this routine.
  { kind: 'routine', targetId: 'client', instant: '2026-10-12T05:30:00.000Z', journalEntryId: 'je-no-record', amountCents: 2500, shareOfCents: null, reversed: false },
];

const built = buildRoutineBudgetLines(ROUTINES, FROM, TO);
const input = (over: Partial<LedgerInput> = {}): LedgerInput => ({
  from: FROM, to: TO, now: NOW, records: RECORDS, links: LINKS, hosts: [], lines: built.lines, open: [], notPlaced: built.notPlaced, lineItems: new Map([...WORDS.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: WORDS, roles: ROLES, minutes: planMinutesOf(ROUTINES), vendors: VENDORS, places: new Map([['morning', null], ['gym', STAYS[0].place], ['client', STAYS[0].place], ['netflix', null], ['yoga', null]]) /* ROWPLACE-01 (2026-11-30): each routine's own place — the gym's and the client's the trip's (STAYS, kept for its words), the morning's, Netflix's and Yoga's none; `stays: STAYS` until then, and a row took the trip covering its day */, accounts: ACCOUNTS, books: BOOKS, once: new Map(ROUTINES.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])), clocks: routineClocksOf(ROUTINES), schedules: routineSchedulesOf(ROUTINES), locations: new Map([...ROLES.keys()].map((id): [string, null] => [id, null])), subAccounts: [], ...over, // COALEVELS-01 (2026-11-27): the input grows additively — every routine's Location (none says one in this fixture) and the caller's sub-accounts (none). TIMESHEET-01 (2026-11-24): the input grows additively — each plan's planned minutes, stated (planMinutesOf over this fixture's routines; none states any) · PASTE-03 (2026-11-28): the input says its open occurrences — the lines that name their account and no amount; none here; EDIT-01 (2026-11-28): and each routine's one-off-ness — isOnceRRule over its own rule, as the answer builds it // HOST-03 (2026-12-18): the input says its hosted events — none here
});
const ledger = ledgerOf(input());
const rowOf = (id: string): LedgerRow => {
  const row = ledger.rows.find((r) => r.id === id);
  assert.ok(row !== undefined, `row ${id}`);
  return row;
};

/** Each step found AFTER the one before it — a step that is missing, or out of order, fails by name. */
function inOrder(body: string, steps: readonly string[], what: string): void {
  let at = 0;
  for (const stepText of steps) {
    const i = body.indexOf(stepText, at);
    assert.notEqual(i, -1, `${what}: ${JSON.stringify(stepText)} comes after the step before it`);
    at = i + stepText.length;
  }
}
const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');

// ── R2 · THE READ AND THE JOIN ──────────────────────────────────────────────

test('R2 the join: a record meets its links by (kind, target_id, occurrence_at) = (target_kind, target_id, target_instant), byte for byte, for both kinds; off by a millisecond, the other kind, or another day joins nothing; match is null / the readable sum / the unreadable counted', () => {
  assert.equal(linkKeyOf('routine_line', 'coffee', MORNING_13), `routine_line:coffee:${MORNING_13}`);
  const coffee = rowOf('r-coffee-13');
  assert.deepEqual(coffee.address, { kind: 'routine_line', id: 'coffee', instant: MORNING_13 }, 'the record’s own three fields — the picker’s props');
  // LINK-LAW-01 (Alex, 2026-10-28, ruling C): a match counts the reversed postings it left out — none in these fixtures (linkLaw01.test.ts drives it). · SPLIT-03 (2026-12-08): and the wholes of the shares each holds — none here, every link whole (splitOf []); the field absent until then
  assert.deepEqual(coffee.match, { cents: 898, postings: 1, unreadable: 0, reversed: 0, splitOf: [] }, 'a line: one posting');
  const client = rowOf('r-client-13');
  assert.deepEqual(client.address, { kind: 'routine', id: 'client', instant: CLIENT_13 });
  assert.deepEqual(client.match, { cents: 3000, postings: 2, unreadable: 0, reversed: 0, splitOf: [] }, 'a stepless routine: two postings summed');
  assert.deepEqual(rowOf('r-coffee-12').match, { cents: 1000, postings: 1, unreadable: 0, reversed: 0, splitOf: [] });
  assert.deepEqual(rowOf('r-yoga-12').match, { cents: null, postings: 1, unreadable: 1, reversed: 0, splitOf: [] }, 'a posting with no readable amount: counted, never summed as zero');
  assert.deepEqual(rowOf('r-lunch-13').match, { cents: 1500, postings: 1, unreadable: 0, reversed: 0, splitOf: [] });
  assert.equal(rowOf('r-coffee-11').match, null, 'the off-by-one-millisecond link and the wrong-kind link join nothing — null, not a guess');
  assert.equal(rowOf('r-stretch-13').match, null, 'no link: null');
  assert.equal(ledger.rows.filter((r) => r.match !== null).length, 5);
  // The rule alone.
  assert.equal(matchOf([]), null);
  // LINK-LAW-01 (2026-10-28, ruling C): a link says whether its posting was reversed, and the match counts the reversed it left out (0 here). · SPLIT-03 (2026-12-08): and whether it is a share (shareOfCents — null, whole), the match the wholes of its shares (splitOf [])
  assert.deepEqual(matchOf([{ amountCents: 100, shareOfCents: null, reversed: false }, { amountCents: null, shareOfCents: null, reversed: false }, { amountCents: 250, shareOfCents: null, reversed: false }]), { cents: 350, postings: 3, unreadable: 1, reversed: 0, splitOf: [] });
  assert.deepEqual(matchOf([{ amountCents: null, shareOfCents: null, reversed: false }]), { cents: null, postings: 1, unreadable: 1, reversed: 0, splitOf: [] });
  assert.equal(readableMatchCents(null), null);
  assert.equal(readableMatchCents({ cents: 350, postings: 3, unreadable: 1, reversed: 0, splitOf: [] }), null, 'any unreadable posting: no readable sum'); // SPLIT-03 (2026-12-08): a match spelled out says its splitOf — none, every link whole; the field absent until then
  assert.equal(readableMatchCents({ cents: 350, postings: 2, unreadable: 0, reversed: 0, splitOf: [] }), 350); // SPLIT-03 (2026-12-08): as above
  // In the source: the links indexed once by the record's own key; no per-record query anywhere.
  const rules = code(RULES);
  assert.match(rules, /export const linkKeyOf = \(kind: string, id: string, instant: string\): string => `\$\{kind\}:\$\{id\}:\$\{instant\}`;/);
  assert.match(rules, /const address: LedgerAddress = \{ kind: r\.record\.kind, id: r\.record\.target_id, instant: r\.record\.occurrence_at \};/, 'the record’s fields, as stopRecord.ts answers them');
  assert.match(rules, /match: matchOf\(linksByKey\.get\(linkKeyOf\(address\.kind, address\.id, address\.instant\)\) \?\? \[\]\),/);
  assert.match(rules, /readonly links: readonly LedgerLinkInput\[\];/);
  assert.doesNotMatch(rules, /\bfetch\b|@prisma\/client|from 'react'/, 'pure');
  // The route: ONE query for the span's window, both kinds, the caller's, with each posting's lines for the one amount rule.
  const route = code(LEDGER_ANSWER);
  assert.equal((route.match(/db\.planned_item_links\.findMany\(/g) ?? []).length, 1, 'one query');
  // LINK-LAW-01 (Alex, 2026-10-28, ruling C): the select is LINKED_POSTING_SELECT — the lines plus the reversal state.
  // SUPERSEDE-01c (Alex, 2026-11-08, ruling D): the records' window by its one owner, stopRecord.ts recordsWindowOf — the links' instants in it (pin moved).
  assert.match(route, /db\.planned_item_links\.findMany\(\{\n\s*where: \{ user_id: userId, target_kind: \{ in: \['routine', 'routine_line'\] \}, target_instant: recordsWindowOf\(from, to\), journal_entry: \{ userId: userId \} \},\n\s*select: \{ target_kind: true, target_id: true, target_instant: true, journal_entry_id: true, share_cents: true, journal_entry: \{ select: LINKED_POSTING_SELECT \} \},/, 'the records’ own window, user-scoped twice'); // SPLIT-01 (2026-12-08): and each link's share (share_cents) — the select without it until then
  assert.match(route, /const \[chart, routineGroups, roles, subAccountRows, planVendors, recordRows, firstRow, linkRows, hostRows\] = await Promise\.all\(\[/, 'read beside the records, not per record'); // ROWPLACE-01 (2026-11-30): eight reads — stayRows left with the stays read · COALEVELS-01 (2026-11-27): nine reads side by side — the caller's sub-accounts (subAccountRows) after the roles; eight until then // HOST-03 (2026-12-18): nine reads side by side — the caller's hosted events (hostRows) after the links; eight until then
  assert.match(route, /links: linkRows\.map\(linkInputOf\),/);
  // ROUTINES-03 (Alex, 2026-10-25): linkInputOf moved to ledger.ts, unchanged, so the routines' month route reads a link the same way — the pins moved with it.
  // READS-01b (Alex, 2026-11-07): the import split with the body — the route keeps spanInput; the answer file takes ledgerOf, linkInputOf and the input type.
  assert.match(route, /import \{ accountPlacesOf, allSpanOf, bookingSharesOf, firstPlanDayOf, ledgerOf, linkInputOf, planMinutesOf, routineClocksOf, routineSchedulesOf, type AllSpanResult, type LedgerRecordInput \} from '@\/lib\/operations\/ledger';/); // SHEET-04b (2026-12-02): and firstPlanDayOf — the first day of each open-ended plan after ALL's TO (allSpanAsked) · SHEET-04 (2026-11-30): and allSpanOf with its result's type (allSpanAsked, ALL's span) — `… routineSchedulesOf, type LedgerRecordInput }` until then · SHEET-02 (2026-11-29): and routineSchedulesOf (each plan's rule and days, for END DATE, RECURRING and FREQUENCY) — `… routineClocksOf, type LedgerRecordInput }` until then · TIMESHEET-03 (Alex, 2026-11-24): and accountPlacesOf (each account's place, for the pills' tones) — `{ ledgerOf, linkInputOf, planMinutesOf, type LedgerRecordInput }` until then. TIMESHEET-01 (Alex, 2026-11-24): the answer function reads planMinutesOf too (each plan's planned minutes, for the sheet) — `{ ledgerOf, linkInputOf, type LedgerRecordInput }` until then; EDIT-02 (2026-11-28) (PART 1): and routineClocksOf — each routine's own clock, for the editing entry · ROW-02 (2026-11-30) (PART 3): and bookingSharesOf — each booking's share, by routine
  assert.match(code(LEDGER_ROUTE), /import \{ allAskInput, spanInput \} from '@\/lib\/operations\/ledger';/); // SHEET-04 (2026-11-30): and ALL's ask — `{ spanInput }` alone until then
  for (const f of [LEDGER_ROUTE, LEDGER_ANSWER]) assert.doesNotMatch(code(f), /function linkInputOf\(/, `${f}: the mapper lives in ledger.ts now`);
  // LINK-LAW-01 (Alex, 2026-10-28, ruling C): the mapper reads the posting's reversal state too (LinkedPostingRow) and says whether it was reversed.
  assert.match(rules, /export function linkInputOf\(row: \{ target_kind: string; target_id: string; target_instant: Date \| null; journal_entry_id: string; share_cents: bigint \| null; journal_entry: LinkedPostingRow \}\): LedgerLinkInput \{/); // SPLIT-01 (2026-12-08): the row carries its share — without share_cents until then
  // LINK-LAW-01 (Alex, 2026-10-28, ruling C): the link also says whether its posting was reversed (isReversedPosting).
  assert.match(rules, /return \{ kind: row\.target_kind, targetId: row\.target_id, instant: row\.target_instant\.toISOString\(\), journalEntryId: row\.journal_entry_id, amountCents: linkAmountCentsOf\(row\), shareOfCents: linkShareOfCents\(row\), reversed: isReversedPosting\(row\.journal_entry\) \};/, 'the instant as the record’s occurrence_at is answered — toISOString'); // SPLIT-01 (2026-12-08): the amount by linkAmountCentsOf — a share's cents, else its posting's — `amountCentsOf\(row\.journal_entry\)` until then · SPLIT-03 (2026-12-08): and the whole a share is of by linkShareOfCents (split03.test.ts) — without it until then
  assert.match(rules, /has no instant — the migration's CHECK holds one/, 'a routine kind with no instant is the database’s error');
  assert.match(code('src/app/api/operations/routines/month/route.ts'), /links: linkRows\.map\(linkInputOf\)/, 'the month route reads a link through the same mapper');
  assert.doesNotMatch(route, /planned_item_links\.findFirst|planned_item_links\.findUnique|planned_item_links\.count/, 'no per-record read');
});

test('R2 the one amount rule: amountCentsOf lives in a pure leaf both routes import — the debit’s cents, NULL with no readable debit, never zero', () => {
  assert.equal(amountCentsOf({ ledger_entries: [{ entry_type: 'D', amount: BigInt(2200) }, { entry_type: 'C', amount: BigInt(2200) }] }), 2200);
  assert.equal(amountCentsOf({ ledger_entries: [{ entry_type: 'C', amount: BigInt(2200) }] }), null, 'no debit line: null');
  assert.equal(amountCentsOf({ ledger_entries: [] }), null);
  assert.equal(amountCentsOf({ ledger_entries: [{ entry_type: 'C', amount: BigInt(1) }, { entry_type: 'D', amount: BigInt(969) }] }), 969, 'the first debit, wherever it sits');
  assert.deepEqual(POSTING_LINES_SELECT, { ledger_entries: { select: { entry_type: true, amount: true } } });
  const leaf = code(LEAF);
  assert.doesNotMatch(leaf, /@prisma\/client|\bfetch\b|from 'react'|from 'next/, 'pure');
  assert.match(leaf, /export function amountCentsOf\(entry: PostingLines\): number \| null \{\n\s*const debit = entry\.ledger_entries\.find\(\(l\) => l\.entry_type === 'D'\);\n\s*if \(!debit\) return null;\n\s*const n = Number\(debit\.amount\);\n\s*return Number\.isFinite\(n\) \? n : null;\n\}/, 'the links route’s rule, moved whole');
  const links = code(LINKS_ROUTE);
  // LINK-LAW-01 (Alex, 2026-10-28, ruling C): the select is LINKED_POSTING_SELECT — the same lines plus the reversal state (postingAmount.ts) —
  // in the links route, the ledger route and the rules' mapper; the amount rule is unchanged and still the leaf's one copy.
  assert.match(links, /import \{ LINKED_POSTING_SELECT, PAYING_POSTING_WHERE, REVERSED_POSTING_WHERE, amountCentsOf, isReversedPosting, linkAmountCentsOf, linkShareOfCents, nearestPostings, reversedRefusalWords \} from '@\/lib\/calendar\/postingAmount';/); // SPLIT-01 (2026-12-08): and linkAmountCentsOf — the GET's amount, a share's cents else its posting's — the import without it until then. LINKNEAR-01 (2026-12-08): the candidates' nearest rule comes from the same leaf (nearestPostings) — the import without it until then · SPLIT-03 (2026-12-08): and linkShareOfCents — the GET's shareOfCents by the one rule, worked out inline until then
  assert.doesNotMatch(links, /function amountCentsOf/, 'no second copy');
  assert.match(links, /const ENTRY_SELECT = \{\n\s*id: true, date: true, description: true,\n\s*\.\.\.LINKED_POSTING_SELECT,\n\} as const;/, 'the same select');
  assert.match(code(LEAF), /export const LINKED_POSTING_SELECT = \{ \.\.\.POSTING_LINES_SELECT, \.\.\.POSTING_STATE_SELECT \} as const;/, 'the lines select, unchanged, inside it');
  // ROUTINES-03 (2026-10-25): the route keeps the select; the amount rule is read by ledger.ts linkInputOf, which both routes call.
  assert.match(code(LEDGER_ANSWER), /import \{ LINKED_POSTING_SELECT \} from '@\/lib\/calendar\/postingAmount';/); // READS-01b (2026-11-07): the select rides with the read, in the answer file
  assert.match(code(RULES), /import \{ isReversedPosting, linkAmountCentsOf, linkShareOfCents, type LinkedPostingRow \} from '@\/lib\/calendar\/postingAmount';/); // SPLIT-01 (2026-12-08): the mapper's amount is linkAmountCentsOf — `{ amountCentsOf, isReversedPosting, type LinkedPostingRow }` until then · SPLIT-03 (2026-12-08): and linkShareOfCents, the whole a share is of — `{ isReversedPosting, linkAmountCentsOf, type LinkedPostingRow }` until then
  assert.match(comments(LEAF), /LEDGER-03, Alex, 2026-10-19/);
});

// ── R3 · THE CELL, THE TOTAL, THE COVERAGE, THE CSV ─────────────────────────

test('R3 the MATCH cell: the sum in dollars; "—" with no link or any unreadable posting (the title names them); the cue — equal to ACTUAL green, differing red, none when ACTUAL is null; the TOTAL row’s MATCH sums the readable rows; the coverage line replaces the LEDGER-02 note; the CSV writes the sum or empty', () => {
  assert.equal(matchCellWords(rowOf('r-coffee-13').match), '$8.98');
  assert.equal(matchCellWords(rowOf('r-client-13').match), '$30');
  assert.equal(matchCellWords(rowOf('r-yoga-12').match), '—', 'an unreadable posting: no sum shown');
  assert.equal(matchCellTitle(rowOf('r-yoga-12').match), '1 posting unreadable');
  assert.equal(matchCellWords(null), '—');
  assert.equal(matchCellTitle(null), null);
  assert.equal(matchCellTitle(rowOf('r-coffee-13').match), null);
  assert.equal(unreadableWords(2), '2 postings unreadable');
  assert.equal(matchState(rowOf('r-coffee-13').match, 898), 'equal', 'to the cent');
  assert.equal(matchState(rowOf('r-coffee-13').match, 899), 'differs');
  assert.equal(matchState(rowOf('r-client-13').match, 3000), 'equal', 'two postings summed against the actual');
  assert.equal(matchState(rowOf('r-coffee-12').match, 1200), 'differs');
  assert.equal(matchState(rowOf('r-lunch-13').match, null), null, 'no actual: no cue');
  assert.equal(matchState(rowOf('r-yoga-12').match, 500), null, 'no readable sum: no cue');
  assert.equal(matchState(null, 500), null);
  // The totals: Σ over the rows with a readable sum — the yoga's unreadable posting and the unlinked rows add nothing.
  const t = ledgerTotals(ledger.rows);
  assert.deepEqual([t.matchCents, t.withMatch], [898 + 3000 + 1000 + 1500, 4], '$8.98 + $30 + $10 + $15 over the 4 of 7 rows with a readable sum');
  assert.equal(matchTotalWords(t.matchCents), '$63.98');
  assert.equal(matchTotalWords(null), '—');
  assert.deepEqual([ledgerTotals([rowOf('r-yoga-12')]).matchCents, ledgerTotals([rowOf('r-yoga-12')]).withMatch], [null, 0], 'one unreadable posting: "—", not $0');
  assert.deepEqual([ledgerTotals([]).matchCents, ledgerTotals([]).withMatch], [null, 0]);
  // The coverage words — the same rule as the variance's, pluralised the same way.
  assert.equal(matchCoverageWords(4, 7), 'MATCH totals the 4 of 7 rows linked to the books');
  assert.equal(matchCoverageWords(7, 7), 'MATCH totals all 7 rows');
  assert.equal(matchCoverageWords(1, 1), 'MATCH totals all 1 row');
  assert.equal(matchCoverageWords(0, 25), 'MATCH totals none of the 25 rows — no row is linked to the books');
  assert.equal(matchCoverageWords(0, 1), 'MATCH totals none of the 1 row — no row is linked to the books');
  assert.throws(() => matchCoverageWords(3, 2), /3 of 2 rows is no coverage/);
  assert.equal(varianceCoverageWords(4, 7), 'VARIANCE totals the 4 of 7 rows that carry both a budget and an actual', 'the variance words unchanged');
  const rules = code(RULES);
  assert.match(rules, /export const varianceCoverageWords = \(n: number, m: number\): string => coverageWordsOf\('VARIANCE', \{ rows: 'that carry both a budget and an actual', none: 'no row carries both a budget and an actual' \}, n, m\);/);
  assert.match(rules, /export const matchCoverageWords = \(n: number, m: number\): string => coverageWordsOf\('MATCH', \{ rows: 'linked to the books', none: 'no row is linked to the books' \}, n, m\);/, 'one words rule');
  assert.doesNotMatch(rules, /MATCH_NOTE_WORDS|MATCH_CELL_WORDS|nothing is linked yet/, 'the LEDGER-02 note is gone');
  // The CSV: the readable sum, two decimals; empty with no link or an unreadable posting.
  const lines = ledgerCsv(ledger.rows).split('\r\n');
  const field = (id: string, i: number): string => lines[1 + ledger.rows.findIndex((r) => r.id === id)].split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)[i]; // COALEVELS-01 (2026-11-27): split at the commas OUTSIDE a quoted field — a quoted ITEMS field (its own comma inside) stands before MATCH now; a bare split(',') until then, when the one quoted field was the line's last
  const MATCH = LEDGER_HEAD_WORDS.indexOf('MATCH');
  assert.equal(MATCH, 34); // VIA-01 (2026-11-30): BOOKED VIA and its tag sit before it — 27 until then · SHEET-03 (2026-11-29): COVERS FROM, COVERS TO, DAYS and DAILY COST sit before it, after BUDGET — 23 until then · SHEET-02 (2026-11-29): END DATE, RECURRING and FREQUENCY sit before it, the minutes' two no more — 22 until then · COALEVELS-01 (2026-11-27): REGION, LOCATION and ITEMS sit before it too — 19 until then. TIMESHEET-04b (2026-11-27): INSTAGRAM TAG sits before it too, after VENDOR — 18 until then. TIMESHEET-01 (Alex, 2026-11-24): START, END and WENT sit before it — 15 until then. TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13. · PLANWHY-01 (2026-12-04): WHY sits before it — 29 until then // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE sit before it, after WHY — 30 until then
  assert.equal(field('r-coffee-13', MATCH), '8.98');
  assert.match(lines[1 + ledger.rows.findIndex((r) => r.id === 'r-coffee-13')], /,"khao soi, ""the good one""",,,,,,,,,,went,4,P-5100,10\.00,2026-10-13,2026-10-13,1,10\.00,8\.98,-1\.02,8\.98,under,,$/, 'BUDGET · COVERS FROM and COVERS TO its date · DAYS 1 · DAILY COST its BUDGET · ACTUAL · VARIANCE · MATCH 8.98 · UNDER / OVER'); // RECUR-03 (2026-12-02): a recurring row covers its own day — four empty fields until then · VIA-01 (2026-11-30): BOOKED VIA and its tag, two empty fields before WENT · SHEET-03 (2026-11-29): COVERS FROM · COVERS TO · DAYS · DAILY COST, four empty fields after BUDGET · SHEET-02 (2026-11-29): no minutes' two empty fields between STARS and the COA (`went,4,,,P-5100` until then) · COALEVELS-01 (2026-11-27): the quoted ITEMS field stands before the (empty) VENDOR, the COA before BUDGET, and the line ends with the empty NOTES field after UNDER / OVER · TIMESHEET-04b (2026-11-27): the line ends with the empty NOTES field after DESCRIPTION — it ended with DESCRIPTION until then · PLANWHY-01 (2026-12-04): WHY, one empty field more before WENT // RECWHAT-01 (2026-12-05): then the empty NOTES and the empty WHAT — one field more at the line's end // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE, four empty fields more before WENT
  assert.match(lines[1 + ledger.rows.findIndex((r) => r.id === 'r-client-13')], /,B-6100,25\.00,2026-10-13,2026-10-13,1,25\.00,30\.00,5\.00,30\.00,over,,$/); // RECUR-03 (2026-12-02): a recurring row covers its own day — four empty fields until then · SHEET-03 (2026-11-29): the booking's four empty after BUDGET · COALEVELS-01 (2026-11-27): the COA, the five, then the empty NOTES — the empty ITEMS stands before the VENDOR now · TIMESHEET-04b (2026-11-27): an empty DESCRIPTION, then the empty NOTES // RECWHAT-01 (2026-12-05): then the empty NOTES and the empty WHAT
  assert.equal(field('r-yoga-12', MATCH), '', 'unreadable: empty');
  assert.equal(field('r-stretch-13', MATCH), '', 'no link: empty');
  assert.equal(field('r-lunch-13', MATCH), '15.00');
  assert.match(rules, /csvMoney\(readableMatchCents\(row\.match\)\),/);
  // The section: the cell, its tone, its title; the TOTAL row's MATCH; the coverage line where the note was.
  const s = code(SECTION);
  assert.match(s, /<td className=\{`\$\{money\} \$\{NOT_TYPED_TINT\} \$\{readableMatchCents\(row\.match\) === null \? BLANK_CLASS : `font-semibold \$\{matchTone\(matchState\(row\.match, row\.actualCents\)\)\}`\}`\} data-ledger-cell="match" title=\{titleOf\(row, 'match', matchCellTitle\(row\.match\) \?\? undefined\)\}>/, 'the cell'); // TIMESHEET-03 (Alex, 2026-11-24): the cell carries the tint of the cells nobody types on a row — `${money} ${readableMatchCents(row.match) === null ? …` until then; EDIT-01 (2026-11-28): every cell carries a title now — why it never opens, why it does not open here, or its own — and a cell he types its click and its box
  assert.match(s, /const matchTone = \(state: MatchState \| null\): string => \(state === null \? '' : state === 'equal' \? 'text-brand-green' : 'text-brand-red'\);/, 'the cue — and no third colour');
  assert.match(s, /<span data-ledger-match>\{matchCellWords\(row\.match\)\}<\/span>/);
  assert.match(s, /<td className=\{`\$\{money\} \$\{totals\.matchCents === null \? BLANK_CLASS : ''\}`\} data-ledger-total-match>\{matchTotalWords\(totals\.matchCents\)\}<\/td>/, 'the TOTAL row’s MATCH, no tone');
  assert.doesNotMatch(s, /\{shown\.length > 0 && <p data-ledger-said-match>\{matchCoverageWords\(totals\.withMatch, shown\.length\)\}<\/p>\}/, 'no coverage line — the notes are gone; matchCoverageWords stays in the rule file, uncalled'); // SHEET-01 (2026-11-28): re-pointed to its absence — the notes and the summary under the table are gone
  assert.doesNotMatch(s, /MATCH_NOTE_WORDS|MATCH_CELL_WORDS/);
  assert.equal(LEDGER_HEAD_WORDS.length, 38, 'the cue is a tone, not a column (HOST-03 HOST, SPOTS, RSVP BY and INVITE; RECWHAT-01 WHAT; PLANWHY-01 WHY; TIME-03 added the two minutes columns, TIMESHEET-01 START, END and WENT, TIMESHEET-04b INSTAGRAM TAG and NOTES, COALEVELS-01 REGION and LOCATION, SHEET-02 END DATE, RECURRING and FREQUENCY and took the minutes’ two away, SHEET-03 COVERS FROM, COVERS TO, DAYS and DAILY COST, VIA-01 BOOKED VIA and BOOKED VIA INSTAGRAM TAG — not a MATCH cue)'); // VIA-01 (2026-11-30): thirty-two — 30 until then · SHEET-03 (2026-11-29): thirty — 26 until then · SHEET-02 (2026-11-29): twenty-six — 25 until then · COALEVELS-01 (2026-11-27): twenty-five — 23 until then. TIMESHEET-04b (2026-11-27): twenty-three — 21 until then. TIMESHEET-01 (Alex, 2026-11-24): twenty-one — 18 until then. TIME-03 (Alex, 2026-10-26): Time is LIVE — PLANNED MIN · LOGGED MIN after STARS, nothing reordered; the summary adds up the hours; 4 · 8 · 13 → 5 · 7 · 13. · PLANWHY-01 (2026-12-04): thirty-three — 32 until then // RECWHAT-01 (2026-12-05): thirty-four — WHAT after NOTES; 33 until then // HOST-03 (2026-12-18): thirty-eight — HOST · SPOTS · RSVP BY · INVITE after WHY; 34 until then
});

// ── R4 · THE PICKER ─────────────────────────────────────────────────────────

test('R4 the picker: one leaf the ledger mounts under the row with the record’s own (kind, id, instant) and near = its day; LINK-01’s list as the route answers it — date order, nothing pre-selected, nothing ranked, no amount closeness, no vendor match; linked postings with unlink above; the ledger re-reads after a link or unlink; nothing stored', () => {
  const p = code(PICKER);
  assert.match(p, /^'use client';/m);
  // LINK-LAW-01 (Alex, 2026-10-28, ruling C): the picker also reads the hook's reversed tag.
  assert.match(p, /import \{ REVERSED_TAG_WORDS, useItemLinks, type CandidatePosting \} from '@\/components\/hub\/useLineLinks';/, 'the generalised hook'); // SPLIT-04 (2026-12-09): and the candidate's type, CandidatePosting — a shared candidate's whole is read by it (split04.test.ts); `REVERSED_TAG_WORDS, useItemLinks` alone until then
  assert.match(p, /export default function LinkPicker\(\{ kind, id, instant, near, onChanged, onClose, splitRows \}: Props\)/); // SPLIT-02 (2026-12-08): and splitRows, the rows of the record's day — the time sheet's mount alone hands them (split02.test.ts); without it until then
  // TRAVEL-02b (2026-11-03): the instant is null for a kind that carries none — the TRAVEL LEDGER's typed expense; a routine's is still a string. Moved, not loosened.
  assert.match(p, /readonly kind: LinkableKind;\n\s*readonly id: string;\n\s*readonly instant: string \| null;\s*readonly near: string;\s*readonly onChanged: \(\) => void;\n\s*readonly onClose: \(\) => void;/, 'the four props the ruling names, then the two callbacks');
  assert.match(p, /const item = useItemLinks\(kind, id, instant, splitRows !== undefined\);/); // SPLIT-04 (2026-12-09): the fourth argument, shares — asked only with the day's rows, which the time sheet's mount alone hands (split04.test.ts); `useItemLinks(kind, id, instant)` until then
  assert.match(p, /useEffect\(\(\) => \{ void openPicker\(near\); \}, \[openPicker, near\]\);/, 'the candidates near the record’s day, on open');
  inOrder(p, ['data-link-picker-no-suggestion>{NO_SUGGESTION_WORDS}', '{LINKED_POSTINGS_WORDS}', 'data-link-picker-linked={l.journalEntryId}', '{postingDateWords(l.date)}', '{l.description}', '{postingAmountWords(l.amountCents)}', 'data-link-picker-unlink={l.journalEntryId}>{UNLINK_WORDS}', '{CANDIDATES_WORDS}', 'data-link-picker-candidate={c.journalEntryId}', '{postingDateWords(c.date)}', '{c.description}', '{postingAmountWords(c.amountCents)}', 'data-link-picker-link={c.journalEntryId}>{LINK_WORDS}', 'data-link-picker-cancel>{PICKER_CANCEL_WORDS}'], 'linked above, each with unlink; then the candidates, each date · description · amount · link');
  assert.match(p, /item\.candidates\.map\(\(c, i\) => \(/, 'the candidates as the route answers them — mapped, not sorted'); // LINKNEAR-01 (2026-12-08): the map takes the index too — the day's line sits among the postings, before the first on or after the day, and they keep the route's order (linkNear01.test.ts) — `item.candidates.map((c) => (` until then
  assert.match(p, /if \(await item\.link\(c\.journalEntryId, near\)\) onChanged\(\);/, 'a link the route accepted tells the ledger');
  assert.match(p, /if \(await item\.unlink\(l\.journalEntryId, near\)\) onChanged\(\);/);
  // THE ABSENCE: no sort, no best, no closeness, no vendor match, no pre-check, no auto anything, nothing stored.
  assert.doesNotMatch(p, /\.sort\(|\.toSorted\(|Math\.abs|closest|nearest(?!CandidatesWords\b|>)|\bbest\b|\brank|\bscore|suggest(?!ion>)|confidence|vendor|defaultChecked|checked=|selected=|autoLink|auto-link|localStorage|sessionStorage|document\.cookie|\bfetch\s*\(/, 'nothing chosen for the person'); // LINKNEAR-01 (2026-12-08): "nearest" stays banned but for the count's words (postingAmount.ts nearestCandidatesWords) and the line's hook (data-link-picker-nearest>) — the route keeps the nearest, the picker chooses nothing; `nearest` whole until then
  for (const w of [LINKS_LOADING_WORDS, LINKED_POSTINGS_WORDS, NO_LINKED_POSTINGS_WORDS, CANDIDATES_WORDS, NO_SUGGESTION_WORDS, NO_CANDIDATES_WORDS, NO_READABLE_AMOUNT_WORDS]) {
    assert.doesNotMatch(p, new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `${JSON.stringify(w)} is printed from the rules file, not typed here`);
  }
  assert.doesNotMatch(p, />\s*(link|unlink|cancel)\s*</i, 'the chip words are the rules file’s constants, not text nodes');
  assert.deepEqual([LINK_WORDS, UNLINK_WORDS, PICKER_CANCEL_WORDS], ['link', 'unlink', 'cancel']);
  assert.equal(NO_SUGGESTION_WORDS, 'In date order. Nothing is selected for you and no match is suggested — pick the one that settled this.');
  assert.match(code(PANEL), /In date order\. Nothing is selected for you and no match is suggested — pick the one that settled this\./, 'the drill panel’s own sentence, word for word');
  assert.equal(NO_CANDIDATES_WORDS, 'No unlinked postings within the window. A posting already linked to another item is not offered.');
  assert.equal(postingAmountWords(2200), '$22.00');
  assert.equal(postingAmountWords(null), 'no readable amount');
  assert.equal(postingDateWords('2026-10-13'), '2026-10-13');
  assert.equal(postingDateWords(null), '—');
  // The section mounts it once, under the row, keyed on the row; the chip is the one way in; React state only.
  const s = code(SECTION);
  assert.match(s, /import LinkPicker from '\.\/LinkPicker';/);
  assert.match(s, /const \[picking, setPicking\] = useState<string \| null>\(null\);/);
  assert.match(s, /<button type="button" className=\{`\$\{chip\} ml-1 font-normal`\} onClick=\{\(\) => setPicking\(picking === row\.key \? null : row\.key\)\} data-ledger-link=\{row\.key\} aria-expanded=\{picking === row\.key\}>\{LINK_WORDS\}<\/button>/, 'the chip in the MATCH cell');
  assert.match(s, /\{picking === row\.key && \(\n\s*<tr className="border-t border-border" data-ledger-picker=\{row\.key\}>\n\s*<td colSpan=\{LEDGER_COLUMNS\.length\} className=\{cell\}>\n\s*<LinkPicker kind=\{row\.address\.kind\} id=\{row\.address\.id\} instant=\{row\.address\.instant\} near=\{row\.day\} onChanged=\{\(\) => setWrites\(\(n\) => n \+ 1\)\} onClose=\{\(\) => setPicking\(null\)\} splitRows=\{splitDayRows\(rows, row\.day\)\} \/>/, 'under the row; a link or unlink bumps writes, which reads the span again'); // SPLIT-02 (2026-12-08): the mount hands the split box the rows of the record's day — the rows loaded, never the rows shown (split02.test.ts); without splitRows until then // TIMEDAY-01 (Alex, 2026-11-24): the row beneath spans the columns still shown — every one, less the four a single day folds (ledger.ts dayFoldCount; timeday01.test.ts); `colSpan={LEDGER_HEAD_WORDS.length}` until then; SHEET-01 (2026-11-28): every column — the fold is gone
  assert.equal((s.match(/<LinkPicker /g) ?? []).length, 1);
  assert.doesNotMatch(s, /\bfetch\s*\(|\/api\/|localStorage|sessionStorage|document\.cookie/, 'the section fetches nothing — the picker’s hook does');
  assert.match(s, /\[today, writes\]/, 'writes is the one re-read trigger'); // SHEET-04 (2026-11-30): ALL, keyed on today and the writes — `[period?.from, period?.to, writes]` until then
});

test('R4 the hook: useItemLinks(kind, id, instant) is the general form; the three requests are one implementation; useLineLinks keeps its signature and its requests for the drill panel, which is byte for byte the file it was', () => {
  const h = code(HOOK);
  assert.match(h, /export function useItemLinks\(kind: LinkableKind, id: string, instant: string \| null, shares: boolean\) \{/); // SPLIT-04 (2026-12-09): and shares — the Time sheet's list asks for the postings held by shares with something left too (split04.test.ts); without it until then
  assert.match(h, /export function useLineLinks\(stepIds: readonly string\[\], instant: string \| null\) \{/, 'unchanged signature');
  // The requests, once each — the same URLs, bodies and refusal words LINES-01 made.
  assert.match(h, /async function readLinks\(kind: LinkableKind, id: string, instant: string \| null, near: string \| undefined, shares: boolean\)[\s\S]*?const q = new URLSearchParams\(\{ kind, id \}\);\n\s*if \(instant\) q\.set\('instant', instant\);\n\s*if \(near\) q\.set\('near', near\); if \(near && shares\) q\.set\('shares', '1'\);\n\s*const res = await fetch\(`\/api\/calendar\/links\?\$\{q\.toString\(\)\}`\);/, 'GET kind, id, instant, near — in that order — then shares=1, with near and when asked'); // SPLIT-04 (2026-12-09): shares joins near's line (split04.test.ts); `near?: string)` and the near line alone until then
  assert.match(h, /`Links could not be read \(HTTP \$\{res\.status\}\)\.`/);
  assert.match(h, /async function postLink\(kind: LinkableKind, id: string, instant: string \| null, journalEntryId: string, shareCents: number \| null\)[\s\S]*?method: 'POST', headers: \{ 'Content-Type': 'application\/json' \},\n\s*body: JSON\.stringify\(\{ kind, id, instant, journalEntryId, shareCents \}\),/, 'POST the same body, the same key order'); // SPLIT-02 (2026-12-08): postLink takes shareCents last and sends it last — null, the whole posting, from both hooks' link; a share from postShares (split02.test.ts); `journalEntryId: string)` and `{ kind, id, instant, journalEntryId }` until then
  assert.match(h, /`The link was not made \(HTTP \$\{res\.status\}\)\.`/);
  assert.match(h, /async function deleteLink\(journalEntryId: string, item: \{ readonly kind: LinkableKind; readonly id: string; readonly instant: string \| null \}\)[\s\S]*?fetch\(`\/api\/calendar\/links\?\$\{unlinkQuery\(journalEntryId, item\)\}`, \{ method: 'DELETE' \}\);/); // SPLIT-02 (2026-12-08): every unlink names its row — the posting, then the item, by linkShares.ts unlinkQuery (split02.test.ts); `deleteLink(journalEntryId: string)` and `?journalEntryId=${encodeURIComponent(journalEntryId)}` until then
  assert.match(h, /`The link was not removed \(HTTP \$\{res\.status\}\)\.`/);
  assert.equal((h.match(/\bfetch\s*\(/g) ?? []).length, 3, 'three requests, one implementation');
  assert.match(h, /const read = await readLinks\('routine_line', stepId, instant, near, false\);/, 'the lines hook reads through it, on its kind — asking for no shares'); // SPLIT-04 (2026-12-09): false — the drill panel's lines ask for no shares (split04.test.ts); `readLinks('routine_line', stepId, instant, near)` until then
  assert.match(h, /const done = await postLink\('routine_line', stepId, instant, journalEntryId, null\);/); // SPLIT-02 (2026-12-08): a whole link, its shareCents null — without it until then
  assert.match(h, /if \(!done\.ok\) \{ setRefusal\(done\.words\); return; \}\n\s*setPicking\(null\); setCandidates\(null\);\n\s*await reload\(\);/, 'the lines hook’s behaviour after a link, as before');
  // LINK-LAW-01 (Alex, 2026-10-28, ruling C): both hooks also answer how many reversed postings the candidate window left out.
  assert.match(h, /return \{ byStep, summed, picking, candidates, candidatesReversed, candidatesWindow, refusal, openPicker, closePicker, link, unlink \};/, 'the lines hook’s answer, plus the reversed count'); // LINKNEAR-01 (2026-12-08): and the window's count and days (candidatesWindow) — the answer without it until then
  assert.match(h, /return \{ links, summed, candidates, candidatesReversed, candidatesWindow, refusal, busy, openPicker, closePicker, link, unlink, reload \};/); // LINKNEAR-01 (2026-12-08): candidatesWindow too — without it until then
  assert.doesNotMatch(h, /\.sort\(|localStorage|sessionStorage/, 'nothing ranked, nothing stored');
  // The drill panel: untouched — the whole file, byte for byte (rejoin is exact: TRAVEL-01).
  assert.equal(sha256(rejoin(code(PANEL), comments(PANEL))), PANEL_SHA256, 'EventDetailPanel.tsx is the file LINK-LAW-01 left');
  assert.match(code(PANEL), /import \{ CANDIDATES_REVERSED_MISSING_WORDS, CANDIDATES_WINDOW_MISSING_WORDS, REVERSED_TAG_WORDS, useLineLinks \} from '@\/components\/hub\/useLineLinks';/); // LINKNEAR-01 (2026-12-08): the panel refuses a candidate answer without the window's count by the hook's words too — the import without them until then
});

// ── R5 · THE AUDIT TRAIL ────────────────────────────────────────────────────

test('R5 the audit: the migration adds the two values the MOVE-01 way and says a new value is used at request time; the schema and the client carry them last; the audit-log route lists them; the links route’s POST and DELETE write the row with the ruling’s payload; the ladder moved by one', () => {
  const dirs = readdirSync(resolve(process.cwd(), MIGRATIONS)).filter((d) => /^\d{14}_/.test(d)).sort();
  // DOCUMENTS-02 (Alex, 2026-10-30): the reconciliation's supersession — the newest; every position above moved by one.
  // HOME-SERVICES-02 (2026-11-16): its migration, 20261116132400_home_services_02_answers (proposals gains answers), is the newest now — every position read from the end below moved by one, and a message that says "the newest" names the one before it.
  // TIMESHEET-04a (2026-11-27): its migration, 20261127160000_timesheet_04_tag_items_notes (three columns — a vendor's Instagram tag, a plan's planned items, a stop's notes), is the newest now — every position read from the end below moved by one more. COALEVELS-01 (2026-11-27): and its migration, 20261127230000_coa_levels_01_sub_accounts_location (a table of the chart's sub-accounts, and a routine's Location), is the newest now — every position moved by one more again. ROW-01 (2026-11-29): and its migration, 20261129100000_row_01_removed_days (a routine's removed days), is the newest now — every position moved by one more again. SHEET-02c (2026-11-29): and its migration, 20261129130000_sheet_02c_time_window (the time-window CHECK replaced), is the newest now — every position moved by one more again. SHEET-03 (2026-11-29): and its migration, 20261129150000_sheet_03_covers (a booking's days and their CHECK), is the newest now — every position moved by one more again. ROWPLACE-01 (2026-11-30): and its migration, 20261130120000_rowplace_01_routine_place (a routine's own place, its CHECK and its labelled backfill), is the newest now — every position moved by one more again. ITEMS-01 (2026-12-01): and its migration, 20261201120000_items_01_line_items (a line's own ITEMS, its CHECK and its two triggers), is the newest now — every position moved by one more again. VIA-01 (2026-11-30): and its migration, 20261201130000_via_01_booked_via (a vendor row's booked via — its RESTRICT, its CHECK and its index), is the newest now — every position moved by one more again. PLANWHY-01 (2026-12-04): and its migration, 20261204120000_why_01_plan_why (a vendor row's why — its column and its CHECK), is the newest now — every position moved by one more again. RECWHAT-01 (2026-12-05): and its migration, 20261205120000_recwhat_01_record_what (a stop record's what — what got done there — and its CHECK), is the newest now — every position moved by one more again. SUMMARY-01 (2026-12-06): and its migration, 20261206120000_summary_01_trip_stop_summaries (a live stop's three summaries — the table, its CHECKs and one audit value), is the newest now — every position moved by one more again. SUMMARY-02 (2026-12-06): and its migration, 20261206130000_summary_02_why_checks (a why's two CHECKs), is the newest now — every position moved by one more again. PLACES-01 (2026-12-07): and its migration, 20261207120000_places_01_trip_stop_places (a live stop's places — the table, its CHECKs and one audit value), is the newest now — every position moved by one more again. DAYS-01 (2026-12-07): and its migration, 20261207130000_days_01_trip_stop_days (a live stop's days — PLACES-01's table dropped behind a guard, one new table, one audit value renamed), is the newest now — every position moved by one more again. SPLIT-01 (2026-12-08): and its migration, 20261208150000_split_01_link_shares (a link's share — one column, two CHECKs, LINK-01's one-item-per-posting index given way to two partial unique indexes, a plain index and a locking trigger), is the newest now — every position moved by one more again. FIXED-01 (2026-12-10): and its migration, 20261210140000_fixed_01_location_fixed (a routine's Location gains a third key — its CHECK dropped and added again, no row rewritten), is the newest now — every position moved by one more again. HOST-01 (2026-12-18): and its migration, 20261218120000_host_01_hosted_events (a hosted event and its guests — two new tables with their CHECKs, foreign keys and indexes; no existing table, column or row changed), is the newest now — every position moved by one more again. HOST-02 (2026-12-18): and its migration, 20261218130000_host_02_hosting_audit_types (hosting's four audit values added to AuditActionType — no table, column or row changed), is the newest now — every position moved by one more again.
  assert.equal(dirs[dirs.length - 34], MIGRATION_DIR, 'the migration before the newest (BACKLOG-01 followed)');
  // BACKLOG-01 (Alex, 2026-10-20): the capture's columns and the four statuses — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 33], '20261020120000_backlog_01_capture', 'the migration before the newest (BACKLOG-01b followed)');
  // BACKLOG-01b (Alex, 2026-10-20): the brief's three columns — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 32], '20261020140000_backlog_01b_brief', 'the migration before the newest (JOURNAL-06 followed)');
  // JOURNAL-06 (Alex, 2026-10-20): the evening's five columns, the two CHECKs re-made — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 31], '20261020150000_journal_06_reflection', 'the migration before the newest (BACKLOG-02 followed)');
  // BACKLOG-02 (Alex, 2026-10-20): the reorder route's one audit value — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 30], '20261020160000_backlog_02_reranked', 'the migration before the newest (DOCUMENTS-01 followed)');
  // DOCUMENTS-01 (Alex, 2026-10-28): source_documents, the receipt on its posting — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 29], '20261028120000_documents_01_source_documents', 'the migration before the newest (DOCUMENTS-02 followed)');
  assert.equal(dirs[dirs.length - 28], '20261030120000_documents_02_reconciliation_supersession', 'the migration before the newest (FX-01 followed)');
  // FX-01 (2026-10-30): the transactions currency migration followed — every pin above moved by one.
  assert.equal(dirs[dirs.length - 27], '20261030150000_fx_01_transactions_currency', 'the migration before the newest (TRAVEL-02b followed)');
  // TRAVEL-02b (2026-11-03): travel_expenses and the sixth link kind followed — every pin above moved by one.
  assert.equal(dirs[dirs.length - 26], '20261103120000_travel_02b_travel_expenses', 'the migration before the newest (TRAVEL-02c followed)');
  // TRAVEL-02c (2026-11-03): living_baselines and the seventh link kind followed — every pin above moved by one.
  assert.equal(dirs[dirs.length - 25], '20261103200000_travel_02c_stay_link_living_baselines', 'the migration before the newest (ONE-FORM-01 followed)');
  // ONE-FORM-01 (2026-11-06): the sixth need, 'close', followed — every pin above moved by one.
  assert.equal(dirs[dirs.length - 24], '20261106120000_one_form_01_close_need', 'the migration before the newest (CRM-01a followed)');
  // CRM-01a (2026-11-07): crm_contacts, the CRM's working table, followed — every pin above moved by one.
  assert.equal(dirs[dirs.length - 23], '20261106150000_crm_01a_crm_contacts', 'right before CRM-02\'s');
  // CRM-02 (2026-11-07): crm_forms and crm_form_submissions, the intake form's two tables, followed — every pin above moved by one more.
  assert.equal(dirs[dirs.length - 22], '20261107212000_crm_02_intake_forms', 'right before SERVICES-01\'s');
  // SERVICES-01 (2026-11-08): proposals_need_chk gains 'bookkeeping' — every pin above moved by one more.
  assert.equal(dirs[dirs.length - 21], '20261108111500_services_01_bookkeeping_need', 'right before CASH-02a\'s');
  // CASH-02a (2026-11-08): travel_expenses gains paid_with — every pin above moved by one more.
  assert.equal(dirs[dirs.length - 20], '20261108120000_cash_02a_paid_with', 'the newest migration');
  assert.equal(dirs[dirs.length - 35], '20261019210000_journal_04_evening_answers', 'right after JOURNAL-04’s');
  const sql = code(MIGRATION);
  assert.equal(sql.trim(), `ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'planned_item_linked';\nALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'planned_item_unlinked';`, 'the two lines and nothing else');
  assert.doesNotMatch(sql, /ALTER TABLE|CREATE TABLE|ADD COLUMN|UPDATE|INSERT|DELETE/i, 'no table, no column, no row');
  assert.match(comments(MIGRATION), /applied at deploy/);
  assert.match(comments(MIGRATION), /cannot be used in the same transaction that adds it/);
  assert.match(comments(MIGRATION), /the route\s*\n?-- ?writes them at request time, after this migration has committed at deploy/);
  const auditEnum = /enum AuditActionType \{([\s\S]*?)\n\}/.exec(code(SCHEMA));
  assert.ok(auditEnum);
  const values = auditEnum[1].split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  // SUMMARY-01 (Alex, 2026-12-06): operations_stop_summary_published was appended after the pair, by the owner's ruling — the pin reads the three before the last (`values.slice(-3)` until then). PLACES-01 (Alex, 2026-12-07): operations_stop_places_published was appended after it — the three before the last two (`values.slice(-4, -1)` until then). DAYS-01 (2026-12-07): it is renamed operations_stop_days_published, in place — no position moved.
  assert.deepEqual(values.slice(-9, -6), ['operations_routines_moved', 'planned_item_linked', 'planned_item_unlinked'], 'appended in ALTER TYPE order'); // HOST-02 (2026-12-18): hosting's four values were appended after operations_stop_days_published (migration 20261218130000_host_02_hosting_audit_types) — every position read from the enum's end moved by four; `values.slice(-5, -2)` until then.
  assert.equal(AuditActionType.planned_item_linked, 'planned_item_linked', 'prisma generate ran');
  assert.equal(AuditActionType.planned_item_unlinked, 'planned_item_unlinked');
  assert.match(code(AUDIT_ROUTE), /planned_item_: \[\n\s*'planned_item_linked',\n\s*'planned_item_unlinked',\n\s*\],\n\};/, 'its own family — the operations_ list is untouched');
  assert.match(code(AUDIT_ROUTE), /'operations_routine_rekeyed',\s*'operations_routines_moved',\s*'operations_hosted_event_set',\s*'operations_hosted_event_cleared',\s*'operations_event_guest_set',\s*'operations_event_guest_decided',\s*\],/, 'MOVE-01’s tail stands'); // HOST-02 (2026-12-18): hosting's four follow operations_routines_moved on its line (the audit-log route :83), in the migration's order — they end the list now; `'operations_routines_moved',\s*\],/` until then.
  // The links route: the two writes, after the row they describe, with the ruling's payload.
  const r = code(LINKS_ROUTE);
  assert.match(r, /import \{ writeAuditLog \} from '@\/lib\/audit\/writeAuditLog';/);
  const post = r.slice(r.indexOf('export async function POST('), r.indexOf('export async function DELETE('));
  const del = r.slice(r.indexOf('export async function DELETE('));
  // LINK-LAW-01 (Alex, 2026-10-28, ruling C) and B: the POST reads the posting with its date, description and reversal state (the refusal names it); the DELETE reads the same select.
  inOrder(post, ['const user = await caller()', "{ status: 401 }", 'ownsTarget(targetOwnerQuery(t.kind, t.id, user.id))', 'const entry = await prisma.journal_entries.findFirst({', 'select: { id: true, date: true, description: true, ...LINKED_POSTING_SELECT },', 'prisma.planned_item_links.findMany({ where: { journal_entry_id: entry.id, user_id: user.id }', 'const link = await prisma.planned_item_links.create({', 'await writeAuditLog({', "action: { type: 'planned_item_linked'", "target: { table: 'planned_item_links', id: link.id },", 'payload: { after: { kind: t.kind, id: t.id, instant: t.instant === null ? null : t.instant.toISOString(), journal_entry_id: entry.id, amountCents: amountCentsOf(entry), shareCents: share.cents } },', '{ status: 201 }'], 'POST: the ownership checks, the write, then its audit'); // SPLIT-01 (2026-12-08): the cardinality read is every link the posting holds, user-scoped, and the payload names the share — 'prisma.planned_item_links.findUnique({ where: { journal_entry_id: entry.id } })' and the payload without shareCents until then
  inOrder(del, ['const user = await caller()', "{ status: 401 }", 'const links = await prisma.planned_item_links.findMany({', 'where: { journal_entry_id: journalEntryId, user_id: user.id, ...(item === null ? {} : { target_kind: item.kind, target_id: item.id, target_instant: item.instant }) },', 'include: { journal_entry: { select: LINKED_POSTING_SELECT } },', "{ status: 404 }", 'const removed = await prisma.planned_item_links.deleteMany({', 'where: { id: link.id, user_id: user.id },', 'await writeAuditLog({', "action: { type: 'planned_item_unlinked'", "target: { table: 'planned_item_links', id: link.id },", 'payload: { before: { kind: link.target_kind, id: link.target_id, instant: link.target_instant === null ? null : link.target_instant.toISOString(), journal_entry_id: link.journal_entry_id, amountCents: amountCentsOf(link.journal_entry), shareCents: link.share_cents === null ? null : Number(link.share_cents) } },', 'return NextResponse.json({ unlinked: journalEntryId });'], 'DELETE: read the row user-scoped, delete it, then its audit'); // SPLIT-01 (2026-12-08): the posting's links are read user-scoped — narrowed to the item when its kind, id and instant are named — and the one row is deleted by its id, still scoped; the payload names the share — 'const link = await prisma.planned_item_links.findFirst({', both WHEREs by journal_entry_id and the payload without shareCents until then
  assert.equal((r.match(/await writeAuditLog\(/g) ?? []).length, 2, 'two writes — one per verb');
  assert.doesNotMatch(r.slice(r.indexOf('export async function GET('), r.indexOf('export async function POST(')), /writeAuditLog/, 'a read is not audited');
  assert.match(r, /actor: \{ user_id: user\.id, email: user\.email, type: 'human_user' \}/);
});

// ── R6 · SECURITY ───────────────────────────────────────────────────────────

test('R6 security: no new route; the ledger’s read is scoped by user_id (and the posting’s userId); the picker uses the existing route, whose every verb is cookie → user → user-scoped query; a posting of another user is never a candidate', () => {
  const r = code(LINKS_ROUTE);
  inOrder(r, ['async function caller()', 'const email = await getVerifiedEmail();', 'if (!email) return null;', 'return prisma.users.findFirst({'], 'the cookie, then the user');
  const get = r.slice(r.indexOf('export async function GET('), r.indexOf('export async function POST('));
  inOrder(get, ['const user = await caller();', "{ status: 401 }", 'where: { user_id: user.id, target_kind: t.kind, target_id: t.id, target_instant: t.instant },', 'where: { id: { in: entryIds }, userId: user.id }', 'userId: user.id,', 'date: { gte: from, lte: to },', 'planned_item_links: shares === null ? { none: {} } : { none: { OR: [{ share_cents: null }, { target_kind: t.kind, target_id: t.id, target_instant: t.instant }] } },', "orderBy: { date: 'desc' },", 'const kept = nearestPostings(open, anchor, CANDIDATE_LIMIT);', 'where: { userId: user.id, id: { in: kept.map((k) => k.id) } }, select: ENTRY_SELECT'], 'GET: the links by user_id, the candidates by userId — another user’s posting is never offered'); // LINKNEAR-01 (2026-12-08): the window's offered postings by id and date, the CANDIDATE_LIMIT nearest kept, then the kept read again in full — by userId too; `take: CANDIDATE_LIMIT,` until then · SPLIT-04 (2026-12-09): the where in both arms — a Time row's list that asks (shares=1) is offered a posting held by shares with something left too — and the nearest kept from the open ones (split04.test.ts); `planned_item_links: { none: {} },` and `nearestPostings(offered,` until then
  assert.doesNotMatch(r, /status: 403/, 'a cross-user read is the defensive 404');
  // READS-01b (Alex, 2026-11-07): the gate on the route hands user.id to the answer function, whose links read is scoped twice to that parameter.
  const g = code(LEDGER_ROUTE);
  inOrder(g, ['const userEmail = await getVerifiedEmail();', "{ status: 401 }", 'const user = await prisma.users.findFirst(', "{ status: 404 }", 'taskLedgerAnswerOf(prisma, user.id,'], 'the ledger’s gate, then the caller’s id into the answer function');
  inOrder(code(LEDGER_ANSWER), ['taskLedgerAnswerOf(db: Db, userId: string,', 'db.planned_item_links.findMany({', 'where: { user_id: userId, target_kind:', 'journal_entry: { userId: userId }'], 'the ledger’s read, scoped twice');
  const picker = code(PICKER);
  assert.doesNotMatch(picker, /\/api\//, 'the picker names no route — its hook does, and that hook names the one LINK-01 route');
  assert.equal((code(HOOK).match(/\/api\/calendar\/links/g) ?? []).length, 3, 'the one route, three verbs');
  assert.doesNotMatch(code(HOOK), /\/api\/(?!calendar\/links)/, 'no other route');
});

// ── R7 · NOTHING ELSE ───────────────────────────────────────────────────────

test('R7 nothing else: the candidate rule is as LINK-01 left it — and, LINKNEAR-01 (Alex, 2026-12-08), the CANDIDATE_LIMIT nearest the day, in date order, the window’s count said; no column on operations_stop_records, no link table; the day card and the stop form know nothing of the picker', () => {
  const r = code(LINKS_ROUTE);
  assert.match(r, /const CANDIDATE_DAYS = 45;\nconst CANDIDATE_LIMIT = 100;/);
  assert.match(r, /from\.setUTCDate\(from\.getUTCDate\(\) - CANDIDATE_DAYS\);/);
  assert.match(r, /planned_item_links: shares === null \? \{ none: \{\} \} : \{ none: \{ OR: \[\{ share_cents: null \}, \{ target_kind: t\.kind, target_id: t\.id, target_instant: t\.instant \}\] \} \},/); // SPLIT-04 (2026-12-09): the offered read's where, both arms — not linked, or, asked by a Time row's list, held by shares on other rows alone (split04.test.ts); `planned_item_links: { none: {} },` — which, once :174 changed, matched the reversed count's line alone — until then
  assert.match(r, /select: \{ id: true, date: true, \.\.\.LINKED_POSTING_SELECT, planned_item_links: \{ where: \{ user_id: user\.id \}, select: \{ target_kind: true, target_id: true, target_instant: true, share_cents: true \} \} \}, orderBy: \{ date: 'desc' \},\n\s*\}\);\n\s*const open = offered\.filter\(\(o\) => openToShare\(o, o\.planned_item_links\)\); candidatesInWindow = open\.length; const kept = nearestPostings\(open, anchor, CANDIDATE_LIMIT\);/); // LINKNEAR-01 (Alex, 2026-12-08): the rule changes here — every offered posting of the window, by id and date, then the CANDIDATE_LIMIT nearest the day, in date order (linkNear01.test.ts); `orderBy: { date: 'desc' },\n take: CANDIDATE_LIMIT,` — the newest — until then · SPLIT-04 (2026-12-09): the select gains the posting's lines and the links it holds, the caller's; the open postings counted, the nearest kept from them (split04.test.ts); `select: { id: true, date: true },` and `candidatesInWindow = offered.length; const kept = nearestPostings(offered,` until then
  assert.doesNotMatch(r, /orderBy[\s\S]{0,80}amount/, 'never by amount');
  assert.doesNotMatch(code(MIGRATION), /ALTER TABLE|CREATE TABLE|operations_stop_records|planned_item_links/, 'the migration touches no table');
  for (const f of ['src/components/workbench/operations/day/DayCard.tsx', 'src/components/workbench/operations/stops/StopForm.tsx', 'src/components/workbench/operations/day/dayCard.ts']) {
    assert.doesNotMatch(code(f), /LinkPicker|useItemLinks|planned_item_links/, `${f} knows nothing of the link`);
  }
  assert.doesNotMatch(code(PANEL), /useItemLinks|LinkPicker/, 'the drill-down keeps its own words and hook');
});
