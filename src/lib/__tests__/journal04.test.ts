/**
 * journal04.test.ts — JOURNAL-04 (Alex, 2026-10-19): THE EVENING'S THREE ANSWERS — audit · learned · next.
 *
 * One additive migration (three nullable columns, the evening's not-blank
 * CHECK, the at-least-one CHECK re-made in ONE statement as JOURNAL-02's
 * expression OR the three — an evening alone is a journal), the schema's three
 * lines, the rule carrying seven answers (audit a BLOCK whose line breaks are
 * kept; learned and next texts), and the route unchanged in code: PUT writes
 * Answers whole, so a body carrying the three stores them and a body without
 * them stores NULL for them — so every writer sends the whole row as held: the
 * cards (decision 6), and, by the amendment the same day, the plate's tick and
 * the form's save (T7). No card yet; no words on a page.
 *
 * The migration-order pins moved by one in journal01, journal02, move01,
 * retro01, role01, routine02b, stay01, stop01, tasksOne02 and week02, each
 * dated; the shape pins in journal01 and journal02 moved to seven answers.
 *
 * JOURNAL-06 (Alex, 2026-10-20): the evening's five blocks joined (gaps,
 * evolution, direction, alignment, on_track — each the audit's rule) and
 * learned RETIRED, JOURNAL-03's way; eleven answers. Every pin on learned here
 * moved to a block (gaps) or to next, dated; this migration's own pins stand.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { Prisma } from '@prisma/client';
import { code, comments } from '../sourceText';
import {
  ANSWER_FIELDS, ANSWER_MAX, BIDI_WORDS, BLOCK_MAX_LINES, CONTROLS_WORDS, NOTHING_TYPED_WORDS, NO_ANSWERS, RETIRED_FIELDS,
  answersOf, journalInput, journalRowOf, journalUnchanged, notStringWords, retiredFieldWords, tooLongWords, tooManyLinesWords,
  type Answers, type JournalInputResult,
} from '../operations/journal';

const MIGRATIONS = 'prisma/migrations';
const MIGRATION_DIR = '20261019210000_journal_04_evening_answers';
const MIGRATION = `${MIGRATIONS}/${MIGRATION_DIR}/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const RULE = 'src/lib/operations/journal.ts';
const ROUTE = 'src/app/api/operations/journal/route.ts';
const FORM = 'src/components/workbench/operations/stops/JournalForm.tsx';
const CARD = 'src/components/workbench/operations/day/DayCard.tsx';
const DAY = '2026-10-19';

const accepted = (body: unknown): Answers => {
  const r = journalInput(body);
  assert.ok(r.ok, r.ok ? '' : `${r.field}: ${r.message}`);
  return r.ok ? r.value.answers : NO_ANSWERS;
};
const refused = (body: unknown): { field: string; message: string } => {
  const r: JournalInputResult = journalInput(body);
  assert.ok(!r.ok, 'expected a refusal');
  return r.ok ? { field: '', message: '' } : { field: r.field, message: r.message };
};

// ── T1 · THE MIGRATION ───────────────────────────────────────────────────────

test('T1 the migration: the newest; three nullable columns with no default; the evening not-blank CHECK; at-least-one re-made in ONE statement as JOURNAL-02’s OR the three; no DROP COLUMN, no enum, no row; the header says so', () => {
  const dirs = readdirSync(resolve(process.cwd(), MIGRATIONS)).filter((d) => /^\d{14}_/.test(d)).sort();
  // DOCUMENTS-02 (Alex, 2026-10-30): the reconciliation's supersession — the newest; every position above moved by one.
  // HOME-SERVICES-02 (2026-11-16): its migration, 20261116132400_home_services_02_answers (proposals gains answers), is the newest now — every position read from the end below moved by one, and a message that says "the newest" names the one before it.
  // TIMESHEET-04a (2026-11-27): its migration, 20261127160000_timesheet_04_tag_items_notes (three columns — a vendor's Instagram tag, a plan's planned items, a stop's notes), is the newest now — every position read from the end below moved by one more. COALEVELS-01 (2026-11-27): and its migration, 20261127230000_coa_levels_01_sub_accounts_location (a table of the chart's sub-accounts, and a routine's Location), is the newest now — every position moved by one more again. ROW-01 (2026-11-29): and its migration, 20261129100000_row_01_removed_days (a routine's removed days), is the newest now — every position moved by one more again. SHEET-02c (2026-11-29): and its migration, 20261129130000_sheet_02c_time_window (the time-window CHECK replaced), is the newest now — every position moved by one more again. SHEET-03 (2026-11-29): and its migration, 20261129150000_sheet_03_covers (a booking's days and their CHECK), is the newest now — every position moved by one more again. ROWPLACE-01 (2026-11-30): and its migration, 20261130120000_rowplace_01_routine_place (a routine's own place, its CHECK and its labelled backfill), is the newest now — every position moved by one more again. ITEMS-01 (2026-12-01): and its migration, 20261201120000_items_01_line_items (a line's own ITEMS, its CHECK and its two triggers), is the newest now — every position moved by one more again. VIA-01 (2026-11-30): and its migration, 20261201130000_via_01_booked_via (a vendor row's booked via — its RESTRICT, its CHECK and its index), is the newest now — every position moved by one more again. PLANWHY-01 (2026-12-04): and its migration, 20261204120000_why_01_plan_why (a vendor row's why — its column and its CHECK), is the newest now — every position moved by one more again. RECWHAT-01 (2026-12-05): and its migration, 20261205120000_recwhat_01_record_what (a stop record's what — what got done there — and its CHECK), is the newest now — every position moved by one more again. SUMMARY-01 (2026-12-06): and its migration, 20261206120000_summary_01_trip_stop_summaries (a live stop's three summaries — the table, its CHECKs and one audit value), is the newest now — every position moved by one more again. SUMMARY-02 (2026-12-06): and its migration, 20261206130000_summary_02_why_checks (a why's two CHECKs), is the newest now — every position moved by one more again. PLACES-01 (2026-12-07): and its migration, 20261207120000_places_01_trip_stop_places (a live stop's places — the table, its CHECKs and one audit value), is the newest now — every position moved by one more again. DAYS-01 (2026-12-07): and its migration, 20261207130000_days_01_trip_stop_days (a live stop's days — PLACES-01's table dropped behind a guard, one new table, one audit value renamed), is the newest now — every position moved by one more again. SPLIT-01 (2026-12-08): and its migration, 20261208150000_split_01_link_shares (a link's share — one column, two CHECKs, LINK-01's one-item-per-posting index given way to two partial unique indexes, a plain index and a locking trigger), is the newest now — every position moved by one more again. FIXED-01 (2026-12-10): and its migration, 20261210140000_fixed_01_location_fixed (a routine's Location gains a third key — its CHECK dropped and added again, no row rewritten), is the newest now — every position moved by one more again. HOST-01 (2026-12-18): and its migration, 20261218120000_host_01_hosted_events (a hosted event and its guests — two new tables with their CHECKs, foreign keys and indexes; no existing table, column or row changed), is the newest now — every position moved by one more again. HOST-02 (2026-12-18): and its migration, 20261218130000_host_02_hosting_audit_types (hosting's four audit values added to AuditActionType — no table, column or row changed), is the newest now — every position moved by one more again.
  assert.equal(dirs[dirs.length - 35], MIGRATION_DIR, 'the migration before the newest (LEDGER-03 followed)');
  // LEDGER-03 (Alex, 2026-10-19): two audit values for the planned-item link — the newest; every position above moved by one.
  assert.equal(dirs[dirs.length - 34], '20261019230000_ledger_03_planned_item_link_audit', 'the migration before the newest (BACKLOG-01 followed)');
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
  assert.equal(dirs[dirs.length - 36], '20261019090000_move_01_moved_audit_type', 'right after MOVE-01’s');
  const sql = code(MIGRATION);
  assert.match(sql, /ALTER TABLE "operations_day_journals"\n\s*ADD COLUMN "audit"\s+TEXT,\n\s*ADD COLUMN "learned" VARCHAR\(500\),\n\s*ADD COLUMN "next"\s+VARCHAR\(500\);/, 'the three columns, nullable, no default');
  assert.doesNotMatch(sql, /NOT NULL|DEFAULT/, 'NULL is unanswered — no default, nothing required');
  assert.match(sql, /ADD CONSTRAINT "operations_day_journals_evening_not_blank" CHECK \(\n\s*\("audit" IS NULL OR length\(btrim\("audit"\)\) > 0\)\n\s*AND \("learned" IS NULL OR length\(btrim\("learned"\)\) > 0\)\n\s*AND \("next" IS NULL OR length\(btrim\("next"\)\) > 0\)\n\s*\);/);
  // The at-least-one CHECK: dropped and re-added in ONE statement — JOURNAL-02's expression, then OR the three.
  assert.match(sql, /ALTER TABLE "operations_day_journals"\n\s*DROP CONSTRAINT "operations_day_journals_at_least_one",\n\s*ADD CONSTRAINT "operations_day_journals_at_least_one" CHECK \(\n\s*num_nonnulls\("adjustment", "one_thing", "plan_1_if", "plan_2_if", "plan_3_if", "obstacle_if", "blocker", "witness", "shipped"\) >= 1\n\s*OR cardinality\("goals"\) > 0\n\s*OR cardinality\("plan_steps"\) > 0\n\s*OR num_nonnulls\("audit", "learned", "next"\) >= 1\n\s*\);/);
  const journal02 = code(`${MIGRATIONS}/20261013200000_journal_02_the_simple_journal/migration.sql`);
  const j02 = /ADD CONSTRAINT "operations_day_journals_at_least_one" CHECK \(\n([\s\S]*?)\n\s*\);/.exec(journal02)![1];
  const j04 = /ADD CONSTRAINT "operations_day_journals_at_least_one" CHECK \(\n([\s\S]*?)\n\s*\);/.exec(sql)![1];
  assert.equal(j04.trim().startsWith(j02.trim()), true, 'JOURNAL-02’s expression, verbatim, then the three');
  assert.equal(j04.trim().slice(j02.trim().length).trim(), 'OR num_nonnulls("audit", "learned", "next") >= 1');
  assert.equal((sql.match(/\bDROP\b/g) ?? []).length, 1, 'the one DROP is the at-least-one CHECK being re-made');
  assert.doesNotMatch(sql, /DROP COLUMN/, 'nothing dropped');
  assert.doesNotMatch(sql, /ALTER TYPE/, 'no enum value — operations_journal_set and _cleared cover the writes');
  assert.doesNotMatch(sql, /(^|\n)\s*(UPDATE|DELETE FROM|INSERT INTO)\s+"/, 'no backfill, no row written');
  assert.equal((sql.match(/ALTER TABLE/g) ?? []).length, 3, 'three statements: the columns, the not-blank CHECK, the re-make');
  assert.doesNotMatch(sql, /(?<!")\bnext\b(?!")/, '"next" is quoted everywhere it appears');
  const head = comments(MIGRATION);
  assert.match(head, /JOURNAL-04 \(Alex, 2026-10-19\) — THE EVENING'S THREE ANSWERS: audit · learned · next\./);
  assert.match(head, /NO BACKFILL, no row\s*\n?-- written/);
  assert.match(head, /HELD HERE: no blank answer/);
  assert.match(head, /HELD BY THE RULE \(src\/lib\/operations\/journal\.ts journalInput\)/);
  assert.match(head, /a row of an evening alone is a journal \(Alex, decision 7\)/);
  assert.match(head, /No DROP COLUMN, no enum value/);
});

// ── T2 · THE SCHEMA ──────────────────────────────────────────────────────────

test('T2 the schema: the three fields after plan_done, in order, each documented; the client generated with them', () => {
  const model = /model operations_day_journals \{([\s\S]*?)\n\}/.exec(code(SCHEMA));
  assert.ok(model !== null);
  const m = model![1];
  // JOURNAL-06 (2026-10-20): the five blocks follow next, before created_at (journal06.test.ts pins them); learned's line stays, retired.
  assert.match(m, /\n\s+plan_done\s+Boolean\[\] @default\(\[\]\)\n\s+audit\s+String\?\s+@db\.Text\n\s+learned\s+String\?\s+@db\.VarChar\(500\)\n\s+next\s+String\?\s+@db\.VarChar\(500\)\n\s+gaps\s+String\?\s+@db\.Text\n\s+evolution\s+String\?\s+@db\.Text\n\s+direction\s+String\?\s+@db\.Text\n\s+alignment\s+String\?\s+@db\.Text\n\s+on_track\s+String\?\s+@db\.Text\n\s+created_at/);
  const docs = comments(SCHEMA);
  assert.match(docs, /JOURNAL-04 \(Alex, 2026-10-19\): the evening's three, nullable — NULL is unanswered, never "" \(the not-blank CHECK\)\. The pasted audit — paragraphs; the rule caps it at 4000 code points and 200 lines \(journal\.ts blockOf\)/);
  assert.match(docs, /What I learned, or what surprised me — VARCHAR\(500\), counted in code points by the rule\./);
  assert.match(docs, /Where I want to take it next — the line tomorrow's morning card shows first and the reel's cliffhanger \(REEL-02\); VARCHAR\(500\)\./);
  const fields = Object.keys(Prisma.Operations_day_journalsScalarFieldEnum);
  for (const f of ['audit', 'learned', 'next']) assert.ok(fields.includes(f), `prisma generate ran — the client knows ${f}`);
});

// ── T3 · THE RULE'S SHAPES ───────────────────────────────────────────────────

test('T3 eleven answers (JOURNAL-06): ANSWER_MAX, ANSWER_FIELDS in order, NO_ANSWERS, answersOf exactly the eleven and no other key', () => {
  // JOURNAL-06 (Alex, 2026-10-20): the five blocks at the audit's 4000; learned left ANSWER_MAX, ANSWER_FIELDS and NO_ANSWERS (retired) — answersOf drops it like any other key.
  assert.deepEqual(ANSWER_MAX, { blocker: 280, audit: 4000, gaps: 4000, evolution: 4000, direction: 4000, alignment: 4000, on_track: 4000, next: 500 });
  assert.equal(BLOCK_MAX_LINES, 200);
  assert.deepEqual(ANSWER_FIELDS, ['goals', 'blocker', 'plan_steps', 'plan_done', 'audit', 'gaps', 'evolution', 'direction', 'alignment', 'on_track', 'next']);
  assert.deepEqual(NO_ANSWERS, { goals: [], blocker: null, plan_steps: [], plan_done: [], audit: null, gaps: null, evolution: null, direction: null, alignment: null, on_track: null, next: null });
  const a = answersOf({ audit: 'a\n\nb', learned: 'l', next: 'n', id: 'x', shipped: 'old', user_id: 'u' } as unknown as Partial<Answers>);
  assert.deepEqual(Object.keys(a), [...ANSWER_FIELDS], 'built fresh from the list — no other key passes');
  assert.deepEqual(a, { goals: [], blocker: null, plan_steps: [], plan_done: [], audit: 'a\n\nb', gaps: null, evolution: null, direction: null, alignment: null, on_track: null, next: 'n' });
  assert.deepEqual(answersOf({}), NO_ANSWERS, 'absent is unanswered');
  assert.match(comments(RULE), /audit's 4000 is the rule's OWN cap on a TEXT column/);
  assert.match(comments(RULE), /NEVER\s*\n?\s*\*?\s*flattened to one line — a block keeps its line breaks, which textOf does not/);
});

// ── T4 · journalInput: THE EVENING'S THREE ───────────────────────────────────

test('T4 journalInput: each of the three present and clean; absent and blank null; too long refused by name in code points; a control and a bidi control refused; a retired field still refused; the order', () => {
  // JOURNAL-06 (Alex, 2026-10-20): every pin on learned (retired) moved to gaps, a block — the three driven here are audit, gaps, next.
  const a = accepted({ day: DAY, goals: ['g'], audit: '  where we   got to ', gaps: ' the cards\tsurprised me ', next: '  ship JOURNAL-05  ' });
  assert.deepEqual([a.audit, a.gaps, a.next], ['where we got to', 'the cards surprised me', 'ship JOURNAL-05'], 'trimmed, runs of whitespace one space');
  assert.deepEqual(Object.keys(a), [...ANSWER_FIELDS], 'the eleven, in order — and nothing else');
  // Absent, null and blank are unanswered — null, never "".
  assert.deepEqual([accepted({ day: DAY, goals: ['g'] }).audit, accepted({ day: DAY, goals: ['g'] }).gaps, accepted({ day: DAY, goals: ['g'] }).next], [null, null, null], 'absent');
  assert.deepEqual([accepted({ day: DAY, goals: ['g'], audit: null, gaps: null, next: null }).audit, accepted({ day: DAY, goals: ['g'], audit: null, gaps: null, next: null }).next], [null, null], 'null');
  assert.deepEqual([accepted({ day: DAY, goals: ['g'], audit: '  \n\n  ', gaps: '   ', next: '\t' }).audit, accepted({ day: DAY, goals: ['g'], audit: '  \n\n  ', gaps: '   ', next: '\t' }).gaps, accepted({ day: DAY, goals: ['g'], audit: '  \n\n  ', gaps: '   ', next: '\t' }).next], [null, null, null], 'blank');
  assert.equal(accepted({ day: DAY, goals: ['g'], audit: '\u200b\n\u200b' }).audit, null, 'invisible across every line is unanswered');
  // Not a string.
  for (const f of ['audit', 'gaps', 'next'] as const) assert.deepEqual(refused({ day: DAY, goals: ['g'], [f]: 7 }), { field: f, message: notStringWords(f) });
  // The lengths, in CODE POINTS: a surrogate pair counts once.
  // JOURNAL-06 (2026-10-20): learned's 500 pins moved to gaps, a block at the audit's 4000 (the five share it).
  assert.equal(accepted({ day: DAY, gaps: 'x'.repeat(4000) }).gaps, 'x'.repeat(4000));
  assert.deepEqual(refused({ day: DAY, gaps: 'x'.repeat(4001) }), { field: 'gaps', message: tooLongWords('gaps', 4001) });
  assert.equal(tooLongWords('gaps', 4001), 'gaps is at most 4000 characters (4001 given)');
  assert.equal(accepted({ day: DAY, next: '😀'.repeat(500) }).next, '😀'.repeat(500), '500 code points of two UTF-16 units each');
  assert.deepEqual(refused({ day: DAY, next: '😀'.repeat(501) }), { field: 'next', message: tooLongWords('next', 501) });
  assert.equal(accepted({ day: DAY, audit: 'a'.repeat(4000) }).audit, 'a'.repeat(4000));
  assert.deepEqual(refused({ day: DAY, audit: 'a'.repeat(4001) }), { field: 'audit', message: tooLongWords('audit', 4001) });
  assert.equal(accepted({ day: DAY, audit: '😀'.repeat(4000) }).audit, '😀'.repeat(4000), 'the block counts code points too');
  assert.equal(accepted({ day: DAY, audit: `${'a'.repeat(1999)}\n${'b'.repeat(2000)}` }).audit?.length, 4000, 'the line break counts — 1999 + 1 + 2000');
  assert.deepEqual(refused({ day: DAY, audit: `${'a'.repeat(2000)}\n${'b'.repeat(2000)}` }), { field: 'audit', message: tooLongWords('audit', 4001) });
  // A control, a lone surrogate, a bidi control — the text answers' own words; audit's line breaks are not controls.
  for (const f of ['audit', 'gaps', 'next'] as const) {
    assert.deepEqual(refused({ day: DAY, [f]: 'a\u0007b' }), { field: f, message: CONTROLS_WORDS }, `${f}: a bell`);
    assert.deepEqual(refused({ day: DAY, [f]: 'a\ud83db' }), { field: f, message: CONTROLS_WORDS }, `${f}: a lone surrogate`);
    assert.deepEqual(refused({ day: DAY, [f]: 'a\u202eb' }), { field: f, message: BIDI_WORDS }, `${f}: a bidi control`);
  }
  assert.equal(accepted({ day: DAY, next: 'one\ntwo' }).next, 'one two', 'next is one line: a line break is whitespace there, flattened (cleanText) — JOURNAL-06: the pin moved from learned, retired');
  assert.equal(accepted({ day: DAY, audit: 'one\ntwo' }).audit, 'one\ntwo', 'audit is a block: the line break is kept');
  // A retired field is still refused by name, before anything else.
  for (const f of RETIRED_FIELDS) assert.deepEqual(refused({ day: DAY, next: 'n', [f]: 'x' }), { field: f, message: retiredFieldWords(f) });
  // The order: the morning's four first, then audit, the five blocks, next — the first bad field named (journal06.test.ts drives the five's order).
  assert.equal(refused({ day: DAY, goals: ['x'.repeat(161)], audit: 'a\u0007', gaps: 'l'.repeat(4001) }).field, 'goals');
  assert.equal(refused({ day: DAY, audit: 'a\u0007', gaps: 'l'.repeat(4001), next: 7 }).field, 'audit');
  assert.equal(refused({ day: DAY, gaps: 'l'.repeat(4001), next: 7 }).field, 'gaps');
  assert.equal(refused({ day: DAY, next: 7 }).field, 'next');
});

test('T4b journalInput: audit is a block — line breaks kept (CR, LF, CRLF), each line cleaned, blank runs one paragraph break, none at the edges, at most 200 lines; never flattened', () => {
  assert.equal(accepted({ day: DAY, audit: 'line one\n\n\n\nline two' }).audit, 'line one\n\nline two', 'a stack of blank lines is one paragraph break');
  assert.equal(accepted({ day: DAY, audit: '\n\n  line one  \r\n  \r\n\r\nline   two\r\n\n' }).audit, 'line one\n\nline two', 'CRLF and CR split too; edges dropped; each line trimmed and collapsed');
  assert.equal(accepted({ day: DAY, audit: 'a\rb\r\nc\nd' }).audit, 'a\nb\nc\nd');
  assert.equal(accepted({ day: DAY, goals: ['g'], audit: '   \n\u00a0\t \n' }).audit, null, 'only whitespace on every line is nothing typed');
  assert.equal(accepted({ day: DAY, audit: 'p1\n \n \t\n p2 \n\n\n p3' }).audit, 'p1\n\np2\n\np3', 'whitespace-only lines are blank lines');
  const lines = (n: number): string => Array.from({ length: n }, (_, i) => `line ${i + 1}`).join('\n');
  assert.equal(accepted({ day: DAY, audit: lines(200) }).audit?.split('\n').length, 200);
  assert.deepEqual(refused({ day: DAY, audit: lines(201) }), { field: 'audit', message: tooManyLinesWords('audit', 201) });
  assert.equal(tooManyLinesWords('audit', 201), 'audit is at most 200 lines (201 given)');
  assert.equal(accepted({ day: DAY, audit: `${lines(100)}\n\n\n\n${lines(99)}` }).audit?.split('\n').length, 200, 'counted after the collapse — 100 + one break + 99');
  assert.deepEqual(refused({ day: DAY, audit: `${lines(100)}\n\n${lines(100)}` }), { field: 'audit', message: tooManyLinesWords('audit', 201) }, 'a paragraph break is a line');
  // Never flattened: the code says so, and a block of many lines comes back with every break.
  assert.match(code(RULE), /const text = lines\.join\('\\n'\);/, 'joined with the line break, not a space');
  assert.doesNotMatch(/function blockOf[\s\S]*?\n\}/.exec(code(RULE))![0], /replace\(\/\\s\+\/g, ' '\)/, 'blockOf collapses whitespace per line through cleanText, never across lines');
  assert.equal(accepted({ day: DAY, audit: 'a\nb\nc' }).audit, 'a\nb\nc');
});

test('T4c journalInput: an evening alone is a journal; an all-empty body is nothing typed; the value is built from the seven alone', () => {
  for (const evening of [{ audit: 'where we got to' }, { gaps: 'x' }, { next: 'y' }, { audit: 'a', gaps: 'b', next: 'c' }]) {
    const a = accepted({ day: DAY, ...evening });
    assert.deepEqual([a.goals, a.blocker, a.plan_steps, a.plan_done], [[], null, [], []], 'the morning empty');
    assert.deepEqual(Object.keys(a), [...ANSWER_FIELDS]);
  }
  for (const none of [{}, { goals: [], plan_steps: [], plan_done: [] }, { blocker: '  ' }, { audit: '\n\n', gaps: '  ', next: null }, { audit: null, gaps: null, next: '' }]) {
    assert.deepEqual(refused({ day: DAY, ...none }), { field: 'goals', message: NOTHING_TYPED_WORDS }, JSON.stringify(none));
  }
  assert.equal(NOTHING_TYPED_WORDS, 'nothing typed — a journal is at least one answer', 'the words unchanged');
  const check = /if \(goals\.lines\.length === 0 [^\n]*NOTHING_TYPED_WORDS\);/.exec(code(RULE))![0];
  for (const f of ['audit', 'gaps', 'evolution', 'direction', 'alignment', 'on_track', 'next']) assert.match(check, new RegExp(`${f}\\.text === null`), `the nothing-typed check reads ${f}`);
  assert.doesNotMatch(check, /learned/, 'learned no longer counts (JOURNAL-06)');
  assert.doesNotMatch(check, /shipped/);
  const smuggled = journalInput({ day: DAY, next: 'n', id: 'mine', user_id: 'someone', updated_at: '1970', retired: {} });
  assert.ok(smuggled.ok);
  if (smuggled.ok) assert.deepEqual(Object.keys(smuggled.value.answers), [...ANSWER_FIELDS], 'no other key passes');
});

// ── T5 · journalUnchanged ────────────────────────────────────────────────────

test('T5 journalUnchanged compares the eleven (JOURNAL-06) — each of the evening’s changes a write', () => {
  const held = answersOf({ goals: ['a'], blocker: 'x', plan_steps: ['s'], plan_done: [false], audit: 'p1\n\np2', gaps: 'g', next: 'n' });
  assert.equal(journalUnchanged(held, answersOf({ goals: ['a'], blocker: 'x', plan_steps: ['s'], plan_done: [false], audit: 'p1\n\np2', gaps: 'g', next: 'n' })), true);
  assert.equal(journalUnchanged(held, answersOf({ ...held, audit: 'p1\np2' })), false, 'a paragraph break removed');
  assert.equal(journalUnchanged(held, answersOf({ ...held, audit: null })), false, 'the audit cleared');
  assert.equal(journalUnchanged(held, answersOf({ ...held, gaps: 'G' })), false);
  assert.equal(journalUnchanged(held, answersOf({ ...held, next: null })), false);
  assert.equal(journalUnchanged(NO_ANSWERS, answersOf({})), true);
  assert.match(/export const journalUnchanged = [\s\S]*?;\n/.exec(code(RULE))![0], /row\.audit === answers\.audit\n\s*&& row\.gaps === answers\.gaps\n\s*&& row\.evolution === answers\.evolution\n\s*&& row\.direction === answers\.direction\n\s*&& row\.alignment === answers\.alignment\n\s*&& row\.on_track === answers\.on_track\n\s*&& row\.next === answers\.next/);
});

// ── T6 · THE ROUTE, AS IT READS — NO CODE CHANGE ─────────────────────────────

test('T6 the route is unchanged in code and writes Answers whole: a PUT carrying the three stores them, a PUT without them stores NULL for them (decision 6); the doc says so', () => {
  const r = code(ROUTE);
  assert.match(r, /data: answers \}\)\);/, 'the guarded update writes the rule’s answers — all seven');
  assert.match(r, /data: \{ user_id: user\.id, day: asJournalDate\(day\), \.\.\.answers \}/, 'the create spreads them');
  assert.doesNotMatch(r.replace("'@/lib/audit/writeAuditLog'", ''), /\b(audit|learned)\b|\bnext\b(?!Url|\/server)/, 'the route names no field — the row is written from Answers whole');
  assert.match(comments(ROUTE), /JOURNAL-04 \(Alex, 2026-10-19\): the row is SEVEN answers since this\s*\n\s*\*\s*ruling/);
  assert.match(comments(ROUTE), /a PUT WITHOUT\s*\n\s*\*\s*them stores NULL for them — which is why JOURNAL-05's cards must each\s*\n\s*\*\s*send the whole row as held \(decision 6\)/);
  // Driven as the route does: journalInput → journalUnchanged → the row written from `data: answers` (Prisma writes every key of data).
  const retired = Object.fromEntries(RETIRED_FIELDS.map((f) => [f, null])) as Record<(typeof RETIRED_FIELDS)[number], string | null>;
  const stamp = { id: 'j1', day: new Date(`${DAY}T00:00:00.000Z`), updated_at: new Date('2026-10-19T21:00:00.000Z') };
  // 1. a PUT with the morning's four alone: the three are null in `data`.
  const morning = journalInput({ day: DAY, goals: ['a'] });
  assert.ok(morning.ok);
  if (!morning.ok) return;
  assert.deepEqual([morning.value.answers.audit, morning.value.answers.gaps, morning.value.answers.next], [null, null, null]);
  const row1 = journalRowOf({ ...retired, ...morning.value.answers, ...stamp });
  assert.deepEqual([row1.audit, row1.gaps, row1.next], [null, null, null], 'GET shows the three null');
  // 2. a PUT carrying the three: stored as cleaned, the audit's paragraph break kept.
  const evening = journalInput({ day: DAY, goals: ['a'], audit: 'line one\n\n\n\nline two', gaps: 'x', next: 'y' });
  assert.ok(evening.ok);
  if (!evening.ok) return;
  assert.equal(journalUnchanged(row1, evening.value.answers), false, 'a change, so the route writes');
  const row2 = journalRowOf({ ...retired, ...evening.value.answers, ...stamp });
  assert.deepEqual([row2.audit, row2.gaps, row2.next], ['line one\n\nline two', 'x', 'y'], 'GET shows them');
  assert.equal(journalUnchanged(row2, evening.value.answers), true, 'the same answers again — nothing written');
  // 3. a PUT of the morning's four alone over that row CLEARS the three — the whole row is written (decision 6).
  const again = journalInput({ day: DAY, goals: ['a'] });
  assert.ok(again.ok);
  if (!again.ok) return;
  assert.equal(journalUnchanged(row2, again.value.answers), false, 'the route would write');
  const row3 = journalRowOf({ ...retired, ...again.value.answers, ...stamp });
  assert.deepEqual([row3.audit, row3.gaps, row3.next], [null, null, null], 'the evening is gone — JOURNAL-05’s cards must send the whole row');
  // 4. an evening alone is a row.
  const alone = journalInput({ day: DAY, next: 'y' });
  assert.ok(alone.ok);
  if (alone.ok) assert.deepEqual(alone.value.answers, { goals: [], blocker: null, plan_steps: [], plan_done: [], audit: null, gaps: null, evolution: null, direction: null, alignment: null, on_track: null, next: 'y' });
});

// ── T7 · WHAT DOES NOT CHANGE ────────────────────────────────────────────────

test('T7 every writer sends the row as held (the JOURNAL-04 amendment): the form carries audit, learned and next from the journal prop at save time; the tick spreads the row with the one flag flipped — neither names only the four', () => {
  // FOUND in the browser (JOURNAL-04, 2026-10-19): both bodies named the four morning fields, so a tick or a morning save
  // stored NULL over an evening. Alex's amendment (the same day): the invariant "every writer sends the whole row as held"
  // belongs to the data layer, here — R5 overridden for exactly these two bodies. Pinned exact.
  // JOURNAL-06 (Alex, 2026-10-20): the form carries the evening's seven as held — the five blocks joined, learned retired and never sent; the pin moved with it, as exact.
  assert.match(code(FORM), /const read = journalInput\(\{ day, goals: linesOf\(draft\.goals\)\.map\(stripListMarker\), blocker: draft\.blocker === '' \? null : draft\.blocker, plan_steps: steps, plan_done: ticks, audit: journal === null \? null : journal\.audit, gaps: journal === null \? null : journal\.gaps, evolution: journal === null \? null : journal\.evolution, direction: journal === null \? null : journal\.direction, alignment: journal === null \? null : journal\.alignment, on_track: journal === null \? null : journal\.on_track, next: journal === null \? null : journal\.next \}\);/);
  assert.match(code(CARD), /const read = journalInput\(\{ day, \.\.\.answersOf\(row\), plan_done: row\.plan_done\.map\(\(d, j\) => \(j === i \? !d : d\)\) \}\);/);
  assert.doesNotMatch(code(FORM), /plan_done: ticks \}\)/, 'the form never sends the four alone');
  assert.doesNotMatch(code(CARD), /journalInput\(\{ day, goals: row\.goals/, 'the tick never names the four alone');
  assert.match(comments(FORM), /JOURNAL-04 \(Alex, 2026-10-19\): the form asks the morning's four and carries the evening's three/);
  assert.match(comments(CARD), /JOURNAL-04, 2026-10-19 \/ JOURNAL-06, 2026-10-20: the evening's seven ride as held, learned never sent, so a tick never clears an evening/);
  assert.match(comments(ROUTE), /every writer sends the\s*\n\s*\*\s*row as held since JOURNAL-04 \(the tick, the form\); JOURNAL-05's cards do\s*\n\s*\*\s*the same/);
  // JOURNAL-05 (Alex, 2026-10-19): the three have their boxes and their questions now — on the EVENING form (stops/EveningForm.tsx, data-evening-field) and in the rule;
  // JOURNAL-06 (Alex, 2026-10-20): seven questions (EVENING_AUDIT_QUESTION reworded to ACCOMPLISHED's, the five's, EVENING_NEXT_QUESTION unchanged), EVENING_LEARNED_QUESTION gone with
  // learned — journal06.test.ts pins the seven verbatim; the morning form still asks none of them (journal05.test.ts pins both forms).
  assert.doesNotMatch(code(FORM), /data-journal-field="(audit|gaps|evolution|direction|alignment|on_track|learned|next)"/, 'no box for the evening’s on the morning form — they are the evening form’s (JOURNAL-05)');
  assert.match(code(RULE), /export const EVENING_AUDIT_QUESTION = 'What got done today — the narrative\. Copy the reflection prompt, paste the chat\\'s narrative here\.';\nexport const EVENING_GAPS_QUESTION = /, 'ACCOMPLISHED’s question, here, since JOURNAL-06');
  assert.match(code(RULE), /export const EVENING_NEXT_QUESTION = 'Where do I want to take it next\?';/, 'NEXT’s question unchanged since JOURNAL-05');
  assert.doesNotMatch(code(RULE), /EVENING_LEARNED_QUESTION/, 'learned’s question went with learned (JOURNAL-06)');
});
