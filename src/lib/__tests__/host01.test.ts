/**
 * HOST-01 (2026-12-18): A HOSTED EVENT AND ITS GUESTS — TWO TABLES AND THE RULES, NOTHING DRAWN YET.
 * A row of the Time sheet, at one occurrence, may be opened to guests in one of four modes (idea · open · rsvp · apply); a guest
 * stands in one of five places on it (in · applied · accepted · declined · out). One migration
 * (prisma/migrations/20261218120000_host_01_hosted_events) creates the two tables with their CHECKs, foreign keys and indexes; the
 * schema's two models stand after its last and declare the one relation between them; one pure rules file
 * (src/lib/operations/hostedEvents.ts) says what a route accepts, what state an event is in, what a guest may do, what the host may
 * answer and what anyone may be shown. No page draws them yet. HOST-02 (2026-12-18): a route reads them now — src/app/api/operations/hosted-events/route.ts, held by host02.test.ts; "No route reads them and no page draws them yet." until then.
 *   E1 THE MIGRATION · E2 THE SCHEMA · E3 hostInput · E4 hostedStateOf · E5 guestMoveOf · E6 hostDecisionOf · E7 hostedPublicOf · E8 PURE.
 * Every id, instant, invite, note, host and guest here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { Prisma } from '@prisma/client';
import { code, comments, rejoin } from '../sourceText';
import { STOP_KINDS, planOf } from '../operations/stopRecord';
import {
  ALREADY_ACCEPTED_WORDS, ALREADY_APPLIED_WORDS, ALREADY_IN_WORDS, DECIDE_APPLY_ONLY_WORDS, GUEST_ACCEPTED_WORDS, GUEST_DECLINED_WORDS, GUEST_MOVES, GUEST_NOTE_MAX, GUEST_STATUSES,
  HOSTED_STATES, HOST_ANSWERED_WORDS, HOST_BODY_WORDS, HOST_DECISIONS, HOST_HEADS, HOST_ID_WORDS, HOST_KIND_WORDS, HOST_MODES, HOST_MODE_WORDS, HOST_WORDS, INVITE_CONTROL_WORDS, INVITE_MAX,
  INVITE_NOT_TEXT_WORDS, JOIN_APPLY_WORDS, NOTE_CONTROL_WORDS, NOTE_NOT_TEXT_WORDS, NOT_APPLY_WORDS, NOT_IN_WORDS, NO_APPLICATION_WORDS, OWN_EVENT_WORDS, RSVP_NEEDS_WORDS, SPOTS_MAX,
  SPOTS_TAKEN_WORDS, STATE_WORDS, appliedOf, cutoffAfterStartWords, cutoffPassedWords, goingOf, guestMoveOf, hostDecisionOf, hostInput, hostedPublicOf, hostedStateOf, inviteLongWords,
  noCutoffWords, noSpotsWords, notInstantWords, noteLongWords, spotsWords, startedWords,
  type GuestMove, type GuestMoveResult, type GuestStatus, type HostDecision, type HostDecisionResult, type HostField, type HostMode, type HostedEvent, type HostedGuest, type HostedState,
} from '../operations/hostedEvents';

const RULES = 'src/lib/operations/hostedEvents.ts';
const MIGRATIONS = 'prisma/migrations';
const HOST_DIR = '20261218120000_host_01_hosted_events';
const MIGRATION = `${MIGRATIONS}/${HOST_DIR}/migration.sql`;
/** STOP-01's migration — the precedent for the address, its one-plan CHECK and its two partial unique indexes; it has run and is never edited. */
const STOP_MIGRATION = `${MIGRATIONS}/20261012140000_stop_01_operations_stop_records/migration.sql`;
const SCHEMA = 'prisma/schema.prisma';
const EVENTS = 'operations_hosted_events';
const GUESTS = 'operations_event_guests';

const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A file whole — its code and its comments, rejoined: its bytes. */
const whole = (file: string): string => rejoin(code(file), comments(file));

// ── E1 · THE MIGRATION ────────────────────────────────────────────────────────

/** The two tables, column for column, as the migration says them. */
const EVENT_COLUMNS = [
  '"id" UUID NOT NULL DEFAULT gen_random_uuid()',
  '"user_id" TEXT NOT NULL',
  '"routine_id" UUID',
  '"step_id" UUID',
  '"occurrence_at" TIMESTAMPTZ(6) NOT NULL',
  '"mode" VARCHAR(5) NOT NULL',
  '"spots" INTEGER',
  '"rsvp_by" TIMESTAMPTZ(6)',
  '"invite" VARCHAR(500)',
  '"created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP',
  '"updated_at" TIMESTAMPTZ(6) NOT NULL',
] as const;
const GUEST_COLUMNS = [
  '"id" UUID NOT NULL DEFAULT gen_random_uuid()',
  '"event_id" UUID NOT NULL',
  '"user_id" TEXT NOT NULL',
  '"status" VARCHAR(10) NOT NULL',
  '"note" VARCHAR(280)',
  '"decided_at" TIMESTAMPTZ(6)',
  '"created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP',
  '"updated_at" TIMESTAMPTZ(6) NOT NULL',
] as const;
/** Every CHECK, by name, with what it holds — seven on the event, three on the guest. */
const EVENT_CHECKS = [
  ['operations_hosted_events_one_plan', 'num_nonnulls("routine_id", "step_id") = 1'],
  ['operations_hosted_events_mode_known', `"mode" IN ('idea', 'open', 'rsvp', 'apply')`],
  ['operations_hosted_events_spots_1_to_500', '"spots" IS NULL OR ("spots" BETWEEN 1 AND 500)'],
  ['operations_hosted_events_open_has_no_limit', `"mode" NOT IN ('idea', 'open') OR ("spots" IS NULL AND "rsvp_by" IS NULL)`],
  ['operations_hosted_events_rsvp_has_a_limit', `"mode" <> 'rsvp' OR num_nonnulls("spots", "rsvp_by") >= 1`],
  ['operations_hosted_events_rsvp_by_not_after_start', '"rsvp_by" IS NULL OR "rsvp_by" <= "occurrence_at"'],
  ['operations_hosted_events_invite_not_blank', '"invite" IS NULL OR length(btrim("invite")) > 0'],
] as const;
const GUEST_CHECKS = [
  ['operations_event_guests_status_known', `"status" IN ('in', 'applied', 'accepted', 'declined', 'out')`],
  ['operations_event_guests_decided_iff_decided', `("decided_at" IS NOT NULL) = ("status" IN ('accepted', 'declined'))`],
  ['operations_event_guests_note_not_blank', '"note" IS NULL OR length(btrim("note")) > 0'],
] as const;
const tableOf = (table: string, columns: readonly string[], checks: ReadonlyArray<readonly [string, string]>): string =>
  `CREATE TABLE "${table}" ( ${[...columns, `CONSTRAINT "${table}_pkey" PRIMARY KEY ("id")`, ...checks.map(([name, holds]) => `CONSTRAINT "${name}" CHECK (${holds})`)].join(', ')} )`;
const foreignKeyOf = (table: string, column: string, target: string): string =>
  `ALTER TABLE "${table}" ADD CONSTRAINT "${table}_${column}_fkey" FOREIGN KEY ("${column}") REFERENCES "${target}"("id") ON DELETE CASCADE ON UPDATE CASCADE`;
/** The migration's twelve statements, in its order. */
const STATEMENTS = [
  tableOf(EVENTS, EVENT_COLUMNS, EVENT_CHECKS),
  foreignKeyOf(EVENTS, 'user_id', 'users'),
  foreignKeyOf(EVENTS, 'routine_id', 'operations_routines'),
  foreignKeyOf(EVENTS, 'step_id', 'operations_routine_steps'),
  'CREATE INDEX "operations_hosted_events_user_id_occurrence_at_idx" ON "operations_hosted_events"("user_id", "occurrence_at")',
  'CREATE UNIQUE INDEX "operations_hosted_events_routine_occurrence_key" ON "operations_hosted_events"("routine_id", "occurrence_at") WHERE "routine_id" IS NOT NULL',
  'CREATE UNIQUE INDEX "operations_hosted_events_step_occurrence_key" ON "operations_hosted_events"("step_id", "occurrence_at") WHERE "step_id" IS NOT NULL',
  tableOf(GUESTS, GUEST_COLUMNS, GUEST_CHECKS),
  foreignKeyOf(GUESTS, 'event_id', EVENTS),
  foreignKeyOf(GUESTS, 'user_id', 'users'),
  'CREATE UNIQUE INDEX "operations_event_guests_one_per_guest" ON "operations_event_guests"("event_id", "user_id")',
  'CREATE INDEX "operations_event_guests_user_id_idx" ON "operations_event_guests"("user_id")',
] as const;
const kindOf = (statement: string): string => {
  if (/^CREATE TABLE "\w+" \(/.test(statement)) return 'table';
  if (/^ALTER TABLE "\w+" ADD CONSTRAINT "\w+" FOREIGN KEY /.test(statement)) return 'foreign key';
  if (/^CREATE UNIQUE INDEX "\w+" ON "\w+"\([^)]*\) WHERE /.test(statement)) return 'partial unique index';
  if (/^CREATE UNIQUE INDEX "\w+" ON "\w+"\([^)]*\)$/.test(statement)) return 'unique index';
  if (/^CREATE INDEX "\w+" ON "\w+"\([^)]*\)$/.test(statement)) return 'index';
  return `not one of the five kinds: ${statement.slice(0, 60)}`;
};

test('E1 the migration: one new folder, the newest, holding exactly twelve statements in order — two CREATE TABLE, five foreign keys (ON DELETE CASCADE, each), two partial unique indexes, the guests’ unique index, two plain indexes; every CHECK by name; no existing table altered, no row written, nothing dropped, no type altered; the stop record’s migration byte for byte as it was', () => {
  const dirs = readdirSync(resolve(process.cwd(), MIGRATIONS)).filter((d) => /^\d{14}_/.test(d)).sort();
  // PINS-01 (2026-12-20): its migration, by its place counted back from the newest — a snapshot of main; read by name
  assert.ok(dirs.includes(HOST_DIR), 'the migration exists');
  assert.deepEqual(dirs.filter((d) => /host_01/.test(d)), [HOST_DIR], 'one folder of its own');
  assert.deepEqual(readdirSync(resolve(process.cwd(), MIGRATIONS, HOST_DIR)), ['migration.sql'], 'the folder holds the one file');
  const sql = code(MIGRATION);
  const statements = sql.split(';').map(flat).filter(Boolean);
  assert.deepEqual(statements, [...STATEMENTS]);
  // By kind: two tables, five foreign keys, two partial unique indexes, the guests' unique index, two plain indexes — and no sixth kind.
  const kinds: Record<string, number> = {};
  for (const s of statements) kinds[kindOf(s)] = (kinds[kindOf(s)] ?? 0) + 1;
  assert.deepEqual(kinds, { table: 2, 'foreign key': 5, index: 2, 'partial unique index': 2, 'unique index': 1 });
  // Every CHECK by name — seven and three, each named for its table, no two alike, none unnamed.
  const named = [...sql.matchAll(/CONSTRAINT "(\w+)" CHECK \(/g)].map((m) => m[1]);
  assert.deepEqual(named, [...EVENT_CHECKS, ...GUEST_CHECKS].map(([name]) => name));
  assert.equal(new Set(named).size, 10);
  assert.equal((sql.match(/\bCHECK\b/g) ?? []).length, 10, 'no CHECK without a name');
  // The two partial unique indexes are the stop record's own shape, one per plan column (STOP-01's precedent).
  const precedent = code(STOP_MIGRATION);
  for (const plan of ['routine', 'step']) {
    assert.ok(precedent.includes(`CREATE UNIQUE INDEX "operations_stop_records_${plan}_occurrence_key" ON "operations_stop_records"("${plan}_id", "occurrence_at") WHERE "${plan}_id" IS NOT NULL;`), `the precedent: ${plan}`);
    assert.ok(statements.includes(`CREATE UNIQUE INDEX "operations_hosted_events_${plan}_occurrence_key" ON "operations_hosted_events"("${plan}_id", "occurrence_at") WHERE "${plan}_id" IS NOT NULL`), `one event per (${plan}, occurrence)`);
  }
  assert.ok(precedent.includes('CHECK (num_nonnulls("routine_id", "step_id") = 1)'), 'the precedent’s one-plan CHECK, the same');
  // No existing table altered: every ALTER names one of the two new tables, and adds a foreign key to it.
  for (const s of statements) {
    const altered = /^ALTER TABLE "(\w+)"/.exec(s);
    if (altered !== null) assert.ok([EVENTS, GUESTS].includes(altered[1]) && kindOf(s) === 'foreign key', `alters ${altered[1]}`);
  }
  assert.deepEqual([...sql.matchAll(/CREATE TABLE "(\w+)"/g)].map((m) => m[1]), [EVENTS, GUESTS]);
  // No row written, nothing dropped, no type altered: outside the five foreign keys' own ON DELETE CASCADE ON UPDATE CASCADE, none of the words.
  assert.equal((sql.match(/ ON DELETE CASCADE ON UPDATE CASCADE;/g) ?? []).length, 5, 'ON DELETE CASCADE on all five');
  assert.doesNotMatch(sql.replace(/ ON DELETE CASCADE ON UPDATE CASCADE;/g, ';'), /\b(UPDATE|DELETE|INSERT|DROP|TRUNCATE|RENAME|TYPE|TRIGGER|COLUMN)\b/i, 'no UPDATE, no DELETE, no INSERT, no DROP, no ALTER TYPE, no column of another table');
  // The header, in the house form: what each table holds, the address, the CHECKs by name, onDelete, no backfill, authored and not applied.
  const header = flat(comments(MIGRATION).replace(/^\s*--/gm, ''));
  assert.match(header, /^HOST-01 \(Alex, 2026-12-18\) — A HOSTED EVENT AND ITS GUESTS: two tables, and nothing drawn yet\./);
  assert.match(header, /operations_hosted_events the event: whose it is, which row at which occurrence, its mode, its spots, the instant to answer by, and the host's invite/);
  assert.match(header, /operations_event_guests one row per \(event, guest\): where the guest stands/);
  assert.match(header, /THE ADDRESS is the stop record's own .* exactly one of step_id \(a routine's line\) or routine_id \(a routine with no lines\), and the occurrence's INSTANT — never a calendar day/);
  for (const [name] of [...EVENT_CHECKS, ...GUEST_CHECKS]) assert.ok(header.includes(`${name} `), `the header names ${name}`);
  assert.match(header, /THE FOREIGN KEYS are held here too, all five\. schema\.prisma declares the guests' relation to their event and NO relation to users, operations_routines or operations_routine_steps/);
  assert.match(header, /onDelete: CASCADE on all five\./);
  assert.match(header, /NO BACKFILL: no row existed/);
  assert.match(header, /No existing table, column, row, type or index is changed\./);
  assert.match(header, /AUTHORED, NOT APPLIED: the production build applies it after the merge/);
  assert.match(header, /Once applied it is never edited or renamed\./);
  // The migration's own bytes, as authored — once applied it is never edited.
  assert.equal(sha256(whole(MIGRATION)), 'e16b43390e23d15cbcafd524e762de0ec4bb8a4e7e6b8bc29f8a415dead5b7fe');
  // STOP-01's migration has run: its bytes are main's (e50f543b's tree), untouched.
  assert.equal(sha256(whole(STOP_MIGRATION)), 'c275e3be1e6040227ad78fc3c4230d2b840a19ddbfc3f769d509fcda1b5d6725');
});

// ── E2 · THE SCHEMA ───────────────────────────────────────────────────────────

/** The two models, line for line (their `///` comments aside). */
const EVENT_MODEL = [
  'id String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid',
  'user_id String',
  'routine_id String? @db.Uuid',
  'step_id String? @db.Uuid',
  'occurrence_at DateTime @db.Timestamptz(6)',
  'mode String @db.VarChar(5)',
  'spots Int?',
  'rsvp_by DateTime? @db.Timestamptz(6)',
  'invite String? @db.VarChar(500)',
  'created_at DateTime @default(now()) @db.Timestamptz(6)',
  'updated_at DateTime @updatedAt @db.Timestamptz(6)',
  'guests operations_event_guests[]',
  '@@index([user_id, occurrence_at])',
  '@@map("operations_hosted_events")',
] as const;
const GUEST_MODEL = [
  'id String @id @default(dbgenerated("gen_random_uuid()")) @db.Uuid',
  'event_id String @db.Uuid',
  'user_id String',
  'status String @db.VarChar(10)',
  'note String? @db.VarChar(280)',
  'decided_at DateTime? @db.Timestamptz(6)',
  'created_at DateTime @default(now()) @db.Timestamptz(6)',
  'updated_at DateTime @updatedAt @db.Timestamptz(6)',
  'event operations_hosted_events @relation(fields: [event_id], references: [id], onDelete: Cascade)',
  '@@unique([event_id, user_id], map: "operations_event_guests_one_per_guest")',
  '@@index([user_id])',
  '@@map("operations_event_guests")',
] as const;
const modelOf = (name: string): string[] => {
  const model = new RegExp(`model ${name} \\{\\n([\\s\\S]*?)\\n\\}`).exec(code(SCHEMA));
  assert.ok(model !== null, `model ${name}`);
  return model[1].split('\n').map(flat).filter(Boolean);
};
/** A model's scalar field as the SQL column it stands for — the two said in one form, so they are held together column for column. A type this does not know is thrown, never guessed. */
const columnOf = (field: string): string => {
  const [name, type, ...attributes] = field.split(' ');
  const native = attributes.find((a) => a.startsWith('@db.')) ?? '';
  const base = type.replace(/\?$/, '');
  const varchar = /^@db\.VarChar\((\d+)\)$/.exec(native);
  let sqlType: string;
  if (base === 'String' && native === '@db.Uuid') sqlType = 'UUID';
  else if (base === 'String' && native === '') sqlType = 'TEXT';
  else if (base === 'String' && varchar !== null) sqlType = `VARCHAR(${varchar[1]})`;
  else if (base === 'DateTime' && native === '@db.Timestamptz(6)') sqlType = 'TIMESTAMPTZ(6)';
  else if (base === 'Int' && native === '') sqlType = 'INTEGER';
  else throw new Error(`host01: no SQL type for the field ${JSON.stringify(field)}`);
  const byDefault = attributes.includes('@default(dbgenerated("gen_random_uuid()"))') ? ' DEFAULT gen_random_uuid()' : attributes.includes('@default(now())') ? ' DEFAULT CURRENT_TIMESTAMP' : '';
  return `"${name}" ${sqlType}${type.endsWith('?') ? '' : ' NOT NULL'}${byDefault}`;
};
/** A model's scalar fields: every line that is no relation (its type a model) and no `@@` attribute. */
const scalarsOf = (model: readonly string[]): string[] => model.filter((l) => !l.startsWith('@@') && !/^\w+ operations_\w+/.test(l));

test('E2 the schema: the two models stand after :4918 and nothing above them changed; each column’s type is the migration’s, column for column; the guests’ relation to their event is the one relation, and no other block gains a line; the generated client knows both; the rules’ lists are the CHECKs’ lists and the three maxima are the columns’', () => {
  const lines = whole(SCHEMA).replace(/\n$/, '').split('\n');
  assert.equal(lines.length, 5056, 'the schema’s length — 4,984 until the work log’s two models stood after these two, 4,918 until these two stood after trip_stop_days'); // WORKLOG-01a (2026-12-21): 5,056 — the work log's two models stand after these two (:4985–:5056), and no line above them moved; 4,984, and 'the schema’s length — 4,918 until the two models stood after it', until then
  // Nothing from :1 to :4918 changed: those lines are main's whole file (e50f543b), byte for byte, and they name neither table. HOST-02 (2026-12-18): but for the audit enum's tail — :3151–:3158, changed in place by HOST-02 (the hash below is theirs as it leaves them); they still name neither table.
  const above = `${lines.slice(0, 4918).join('\n')}\n`;
  assert.equal(sha256(above), 'ace4813495e68bf8bde64652963f7bc5bcf9923c637f8132b2fbd7dbe8727361', ':1–:4918 are main’s'); // HOST-02 (2026-12-18): :1–:4918 as HOST-02 leaves them — of those lines the audit enum's tail alone changed (:3151–:3158: hosting's four values, LEDGER-03's note beside its two); 'bbd411381b59e8cbb773f56291746614cd5a5367715acb72d60f74ffa6273dad' until then
  assert.doesNotMatch(above, /operations_hosted_events|operations_event_guests|HOST-01/, 'no other block names them — users, operations_routines and operations_routine_steps gain no line');
  // Where they stand: after trip_stop_days (its close, :4918), each under its own `///` comment.
  assert.equal(lines[4917], '}', ':4918 — trip_stop_days’ close, the last line until HOST-01');
  assert.equal(lines[4918], '', ':4919 — the blank line between');
  assert.match(lines[4919], /^\/\/\/ HOST-01 \(Alex, 2026-12-18\): a hosted event — /, ':4920 — the first model’s comment begins');
  assert.equal(lines[4929], 'model operations_hosted_events {', ':4930');
  assert.equal(lines[4954], '}', ':4955 — its close');
  assert.match(lines[4956], /^\/\/\/ HOST-01 \(Alex, 2026-12-18\): a guest of a hosted event — /, ':4957 — the second model’s comment begins');
  assert.equal(lines[4963], 'model operations_event_guests {', ':4964');
  assert.equal(lines[4983], '}', ':4984 — operations_event_guests’ close, the last line of :1–:4984'); // WORKLOG-01a (2026-12-21): the last line of :1–:4984 — the work log's two models stand after it (:4985–:5056); ':4984 — the schema’s last line' until then
  const schema = code(SCHEMA);
  const upTo4984 = schema.split('\n').slice(0, 4984).join('\n'); // WORKLOG-01a (2026-12-21): the two checks below read :1–:4984 alone — the work log's two models stand after it (:4985–:5056)
  assert.deepEqual(upTo4984.slice(upTo4984.indexOf('@@map("trip_stop_days")\n}')).match(/^model \w+/gm), ['model operations_hosted_events', 'model operations_event_guests'], 'the two models after trip_stop_days — the last two of :1–:4984'); // WORKLOG-01a (2026-12-21): read in `schema` whole, 'the schema’s last two', until then
  assert.ok(upTo4984.trimEnd().endsWith('@@map("operations_event_guests")\n}'), 'operations_event_guests is the last model of :1–:4984'); // WORKLOG-01a (2026-12-21): read in `schema` whole, 'operations_event_guests is the schema’s last', until then
  // The models, line for line.
  const events = modelOf(EVENTS);
  const guests = modelOf(GUESTS);
  assert.deepEqual(events, [...EVENT_MODEL]);
  assert.deepEqual(guests, [...GUEST_MODEL]);
  // Each column's type is the migration's — column for column, in the migration's order.
  assert.deepEqual(scalarsOf(events).map(columnOf), [...EVENT_COLUMNS]);
  assert.deepEqual(scalarsOf(guests).map(columnOf), [...GUEST_COLUMNS]);
  // The one relation: a guest's to their event, ON DELETE CASCADE, and its other side. No relation to users, operations_routines or operations_routine_steps is declared — user_id, routine_id and step_id are scalars; the database holds their foreign keys.
  assert.deepEqual(events.filter((l) => !scalarsOf(events).includes(l) && !l.startsWith('@@')), ['guests operations_event_guests[]']);
  assert.deepEqual(guests.filter((l) => !scalarsOf(guests).includes(l) && !l.startsWith('@@')), ['event operations_hosted_events @relation(fields: [event_id], references: [id], onDelete: Cascade)']);
  assert.equal([...events, ...guests].filter((l) => l.includes('@relation')).length, 1, 'one @relation in the two models');
  for (const l of [...events, ...guests]) assert.doesNotMatch(l, /^\w+\s+(users|operations_routines|operations_routine_steps)\b/, `no relation to another block: ${l}`);
  // The five foreign keys the migration holds: one declared here (the guest's event), four held by the database alone.
  const foreignKeys = STATEMENTS.filter((s) => kindOf(s) === 'foreign key').map((s) => /ADD CONSTRAINT "(\w+)_fkey"/.exec(s)?.[1]);
  assert.deepEqual(foreignKeys, ['operations_hosted_events_user_id', 'operations_hosted_events_routine_id', 'operations_hosted_events_step_id', 'operations_event_guests_event_id', 'operations_event_guests_user_id']);
  // Each model's comment says what it holds and where its CHECKs, foreign keys and partial unique indexes live, and that no relation is declared.
  const notes = flat(comments(SCHEMA).replace(/^\s*\/\/\//gm, ''));
  assert.match(notes, /HOST-01 \(Alex, 2026-12-18\): a hosted event — one row of the Time sheet, at one occurrence, opened to guests in one of four modes \('idea' \| 'open' \| 'rsvp' \| 'apply'\)/);
  assert.match(notes, /its foreign keys to users, operations_routines and operations_routine_steps \(ON DELETE CASCADE, each\) and its two partial unique indexes live in the migration \(20261218120000_host_01_hosted_events\)\. NO relation to users, operations_routines or operations_routine_steps is declared here/);
  assert.match(notes, /so user_id, routine_id and step_id are scalars here and the database holds their foreign keys\./);
  assert.match(notes, /HOST-01 \(Alex, 2026-12-18\): a guest of a hosted event — one row per \(event, guest\)/);
  assert.match(notes, /and its foreign key to users \(ON DELETE CASCADE\) live in the migration \(20261218120000_host_01_hosted_events\); it has no partial unique index/);
  assert.match(notes, /Its relation to its event is declared here, the one relation of the two models\. NO relation to users is declared/);
  // The generated client knows both, column for column (schema.prisma and prisma generate move together).
  assert.equal(Prisma.ModelName.operations_hosted_events, 'operations_hosted_events');
  assert.equal(Prisma.ModelName.operations_event_guests, 'operations_event_guests');
  assert.deepEqual(Object.keys(Prisma.Operations_hosted_eventsScalarFieldEnum), ['id', 'user_id', 'routine_id', 'step_id', 'occurrence_at', 'mode', 'spots', 'rsvp_by', 'invite', 'created_at', 'updated_at']);
  assert.deepEqual(Object.keys(Prisma.Operations_event_guestsScalarFieldEnum), ['id', 'event_id', 'user_id', 'status', 'note', 'decided_at', 'created_at', 'updated_at']);

  // THE RULES' LISTS ARE THE CHECKS' LISTS — read out of the migration, in its order.
  const sql = code(MIGRATION);
  const listIn = (constraint: string): string[] => {
    const held = new RegExp(`CONSTRAINT "${constraint}" CHECK \\(.*?IN \\(([^)]*)\\)`).exec(sql);
    assert.ok(held !== null, constraint);
    return held[1].split(',').map((word) => word.trim().replace(/^'|'$/g, ''));
  };
  assert.deepEqual([...HOST_MODES], ['idea', 'open', 'rsvp', 'apply']);
  assert.deepEqual([...GUEST_STATUSES], ['in', 'applied', 'accepted', 'declined', 'out']);
  assert.deepEqual(listIn('operations_hosted_events_mode_known'), [...HOST_MODES], 'the modes are the mode CHECK’s');
  assert.deepEqual(listIn('operations_event_guests_status_known'), [...GUEST_STATUSES], 'the statuses are the status CHECK’s');
  // …and the two CHECKs by mode say what hostInput says: the modes that take no limit, and the one that needs one.
  const asked = new Date('2031-01-05T08:00:00.000Z');
  const ask = (mode: HostMode, over: Record<string, unknown>): Record<string, unknown> => ({ kind: 'routine', id: 'made-up-routine-e2', instant: '2031-01-09T19:00:00.000Z', mode, ...over });
  const takesNoLimit = HOST_MODES.filter((mode) => { const r = hostInput(ask(mode, { spots: 4 }), asked); return !r.ok && r.field === 'spots'; });
  assert.deepEqual(listIn('operations_hosted_events_open_has_no_limit'), takesNoLimit, 'open_has_no_limit names the modes hostInput refuses spots on');
  const needsLimit = HOST_MODES.filter((mode) => !hostInput(ask(mode, {}), asked).ok);
  assert.deepEqual(needsLimit, ['rsvp']);
  assert.ok(sql.includes(`CONSTRAINT "operations_hosted_events_rsvp_has_a_limit" CHECK ("mode" <> '${needsLimit[0]}' OR num_nonnulls("spots", "rsvp_by") >= 1)`), 'rsvp_has_a_limit names the mode hostInput refuses with neither');
  // …the decided CHECK names the two statuses a host's answer gives, and no status a guest's move gives.
  assert.deepEqual(listIn('operations_event_guests_decided_iff_decided'), ['accepted', 'declined']);
  // …and the address: planOf, the stops route's own, gives exactly one plan column for each kind — the one-plan CHECK.
  for (const kind of STOP_KINDS) assert.equal(Object.values(planOf(kind, 'made-up-id')).filter((v) => v !== null).length, 1, kind);

  // THE THREE MAXIMA ARE THE COLUMNS' — and every mode and status fits its column.
  assert.equal(SPOTS_MAX, 500);
  assert.equal(INVITE_MAX, 500);
  assert.equal(GUEST_NOTE_MAX, 280);
  assert.ok(sql.includes(`CONSTRAINT "operations_hosted_events_spots_1_to_${SPOTS_MAX}" CHECK ("spots" IS NULL OR ("spots" BETWEEN 1 AND ${SPOTS_MAX}))`), 'SPOTS_MAX is the spots CHECK’s');
  assert.ok((EVENT_COLUMNS as readonly string[]).includes(`"invite" VARCHAR(${INVITE_MAX})`) && events.includes(`invite String? @db.VarChar(${INVITE_MAX})`), 'INVITE_MAX is the invite column’s');
  assert.ok((GUEST_COLUMNS as readonly string[]).includes(`"note" VARCHAR(${GUEST_NOTE_MAX})`) && guests.includes(`note String? @db.VarChar(${GUEST_NOTE_MAX})`), 'GUEST_NOTE_MAX is the note column’s');
  assert.ok(HOST_MODES.every((mode) => mode.length <= 5) && events.includes('mode String @db.VarChar(5)'), 'every mode fits VARCHAR(5)');
  assert.ok(GUEST_STATUSES.every((status) => status.length <= 10) && guests.includes('status String @db.VarChar(10)'), 'every status fits VARCHAR(10)');
  // Each maximum's comment names its column and its CHECK.
  const said = flat(comments(RULES).replace(/^\s*\/?\*+\/?/gm, ''));
  assert.match(said, /The most spots an event may say — the spots column \(operations_hosted_events\.spots, an INTEGER\) and its CHECK \(operations_hosted_events_spots_1_to_500/);
  assert.match(said, /The longest invite — the invite column \(operations_hosted_events\.invite, VARCHAR\(500\)\) and its CHECK \(operations_hosted_events_invite_not_blank/);
  assert.match(said, /The longest note a guest applies with — the note column \(operations_event_guests\.note, VARCHAR\(280\)\) and its CHECK \(operations_event_guests_note_not_blank/);
});

// ── E3 · hostInput ────────────────────────────────────────────────────────────

/** The clock handed to the rule — made up, like every instant here. */
const NOW = new Date('2031-03-10T09:00:00.000Z');
const NOW_ISO = '2031-03-10T09:00:00.000Z';
/** The event's instant, four days on; and a time to answer by, between the two. */
const START = '2031-03-14T18:30:00.000Z';
const CUTOFF = '2031-03-12T12:00:00.000Z';
const LINE = '7a1c2e9e-0b1d-4c6f-9a55-3f0e8d2b6c01';
const ROUTINE = '5d9e3b7a-42c1-4f0a-8e66-1b2c3d4e5f02';
const INVITE = 'Lanterns on the made-up pier — bring a jacket';
const good = (over: Record<string, unknown> = {}): Record<string, unknown> => ({ kind: 'routine_line', id: LINE, instant: START, mode: 'open', ...over });
const refused = (body: unknown, field: HostField, message: string): void => {
  assert.deepEqual(hostInput(body, NOW), { ok: false, field, message }, `${field}: ${message}`);
};
const kept = (body: Record<string, unknown>, value: Record<string, unknown>): void => {
  const r = hostInput(body, NOW);
  assert.deepEqual(r, { ok: true, value }, JSON.stringify(body));
  if (r.ok) assert.deepEqual(Object.keys(r.value), ['kind', 'id', 'instant', 'mode', 'spots', 'rsvpBy', 'invite'], 'the value holds these seven and no other');
};

test('E3 hostInput, what is kept: each mode with what it may carry — an idea and an open event bare, an rsvp event with spots, a cutoff or both, an apply event with either, both or neither; both kinds of address; what is absent is null, never filled in; a key the rule does not know is not read', () => {
  const at = new Date(START);
  const by = new Date(CUTOFF);
  kept(good(), { kind: 'routine_line', id: LINE, instant: at, mode: 'open', spots: null, rsvpBy: null, invite: null });
  kept(good({ mode: 'idea', invite: INVITE }), { kind: 'routine_line', id: LINE, instant: at, mode: 'idea', spots: null, rsvpBy: null, invite: INVITE });
  kept(good({ mode: 'rsvp', spots: 6 }), { kind: 'routine_line', id: LINE, instant: at, mode: 'rsvp', spots: 6, rsvpBy: null, invite: null });
  kept(good({ mode: 'rsvp', rsvp_by: CUTOFF }), { kind: 'routine_line', id: LINE, instant: at, mode: 'rsvp', spots: null, rsvpBy: by, invite: null });
  kept(good({ mode: 'rsvp', spots: 6, rsvp_by: CUTOFF, invite: INVITE }), { kind: 'routine_line', id: LINE, instant: at, mode: 'rsvp', spots: 6, rsvpBy: by, invite: INVITE });
  kept(good({ mode: 'apply' }), { kind: 'routine_line', id: LINE, instant: at, mode: 'apply', spots: null, rsvpBy: null, invite: null });
  kept(good({ mode: 'apply', spots: 1 }), { kind: 'routine_line', id: LINE, instant: at, mode: 'apply', spots: 1, rsvpBy: null, invite: null });
  kept(good({ mode: 'apply', rsvp_by: CUTOFF }), { kind: 'routine_line', id: LINE, instant: at, mode: 'apply', spots: null, rsvpBy: by, invite: null });
  kept(good({ mode: 'apply', spots: 2, rsvp_by: CUTOFF }), { kind: 'routine_line', id: LINE, instant: at, mode: 'apply', spots: 2, rsvpBy: by, invite: null });
  // null is "not given", exactly as absent is.
  kept(good({ mode: 'apply', spots: null, rsvp_by: null, invite: null }), { kind: 'routine_line', id: LINE, instant: at, mode: 'apply', spots: null, rsvpBy: null, invite: null });
  // Both kinds of address — the stop record's own two — and planOf turns each into its plan columns (a route's step, not this rule's).
  assert.deepEqual([...STOP_KINDS], ['routine_line', 'routine']);
  for (const [kind, id] of [['routine_line', LINE], ['routine', ROUTINE]] as const) {
    const r = hostInput(good({ kind, id }), NOW);
    assert.ok(r.ok, kind);
    assert.deepEqual([r.value.kind, r.value.id], [kind, id]);
    assert.deepEqual(planOf(r.value.kind, r.value.id), kind === 'routine_line' ? { routine_id: null, step_id: LINE } : { routine_id: ROUTINE, step_id: null });
  }
  // The instant with its offset stated is the same instant (instantOf's reading); the value's instant is a Date, never the text.
  const offset = hostInput(good({ instant: '2031-03-15T03:30:00+09:00', mode: 'rsvp', rsvp_by: '2031-03-12T21:00:00+09:00' }), NOW);
  assert.ok(offset.ok);
  assert.equal(offset.value.instant.toISOString(), START);
  assert.equal(offset.value.rsvpBy?.toISOString(), CUTOFF);
  // A key the rule does not know is not read — nothing of a guest, a host or a state comes in through the body.
  kept({ ...good(), user_id: 'made-up-someone', status: 'accepted', state: 'full', going: 99 }, { kind: 'routine_line', id: LINE, instant: at, mode: 'open', spots: null, rsvpBy: null, invite: null });
});

test('E3 hostInput, what is refused, field by field: a body that is no object; kind; id; an instant that is no ISO instant, or not after now — an event that has started is not opened; mode; spots that are not a whole number 1–500; a cutoff that is no instant, not after now, or after the start (at the start it is kept); an invite that is no string, holds a control character, or is longer than 500 — refused, never cut', () => {
  for (const body of [null, undefined, 'open', 7, [good()]]) refused(body, 'kind', 'the body must be an object with kind, id, instant and mode');
  assert.equal(HOST_BODY_WORDS, 'the body must be an object with kind, id, instant and mode');
  // kind — the stop record's two, and no third (a task has no occurrence to open).
  for (const kind of [undefined, null, '', 'project_task', 'Routine', 3]) refused(good({ kind }), 'kind', 'kind must be one of routine_line, routine');
  assert.equal(HOST_KIND_WORDS, `kind must be one of ${STOP_KINDS.join(', ')}`);
  // id — a string, not empty.
  for (const id of [undefined, null, '', 12, [LINE]]) refused(good({ id }), 'id', "required (the line's id for a routine_line, the routine's for a routine)");
  assert.equal(HOST_ID_WORDS, "required (the line's id for a routine_line, the routine's for a routine)");
  // instant — an ISO instant with its offset stated (instantOf), a real date…
  refused(good({ instant: 'tomorrow' }), 'instant', 'instant "tomorrow" is not an ISO instant');
  refused(good({ instant: '2031-03-14' }), 'instant', 'instant "2031-03-14" is not an ISO instant');
  refused(good({ instant: '2031-03-14T18:30' }), 'instant', 'instant "2031-03-14T18:30" is not an ISO instant');
  refused(good({ instant: '2031-02-30T18:30:00Z' }), 'instant', 'instant "2031-02-30T18:30:00Z" is not an ISO instant');
  refused(good({ instant: 1931625000000 }), 'instant', 'instant 1931625000000 is not an ISO instant');
  refused(good({ instant: null }), 'instant', 'instant null is not an ISO instant');
  refused({ kind: 'routine_line', id: LINE, mode: 'open' }, 'instant', 'instant undefined is not an ISO instant');
  assert.equal(notInstantWords('instant', 'x'), 'instant "x" is not an ISO instant');
  // …and AFTER now: at now it has started, and before now it has.
  refused(good({ instant: NOW_ISO }), 'instant', 'instant 2031-03-10T09:00:00.000Z is not after now — an event that has started is not opened');
  refused(good({ instant: '2031-03-10T08:59:59.999Z' }), 'instant', 'instant 2031-03-10T08:59:59.999Z is not after now — an event that has started is not opened');
  refused(good({ instant: '2030-12-31T23:00:00Z' }), 'instant', startedWords(new Date('2030-12-31T23:00:00.000Z')));
  assert.equal(hostInput(good({ instant: '2031-03-10T09:00:00.001Z' }), NOW).ok, true, 'a millisecond after now is after now');
  // mode — one of the four, as its key.
  for (const mode of [undefined, null, '', 'party', 'Open', 'RSVP', 2]) refused(good({ mode }), 'mode', 'mode must be one of idea, open, rsvp, apply');
  assert.equal(HOST_MODE_WORDS, `mode must be one of ${HOST_MODES.join(', ')}`);
  // spots — a whole number 1 to 500; the two ends are kept.
  for (const spots of [0, -1, 501, 2.5, '5', '', true, [3]]) refused(good({ mode: 'rsvp', spots }), 'spots', `spots ${JSON.stringify(spots)} is not a whole number from 1 to 500`);
  assert.equal(spotsWords(0), 'spots 0 is not a whole number from 1 to 500');
  for (const spots of [1, 500]) kept(good({ mode: 'rsvp', spots }), { kind: 'routine_line', id: LINE, instant: new Date(START), mode: 'rsvp', spots, rsvpBy: null, invite: null });
  // rsvp_by — an ISO instant…
  refused(good({ mode: 'rsvp', rsvp_by: '2031-03-12' }), 'rsvp_by', 'rsvp_by "2031-03-12" is not an ISO instant');
  refused(good({ mode: 'rsvp', rsvp_by: '' }), 'rsvp_by', 'rsvp_by "" is not an ISO instant');
  refused(good({ mode: 'rsvp', rsvp_by: 5 }), 'rsvp_by', 'rsvp_by 5 is not an ISO instant');
  // …after now…
  refused(good({ mode: 'rsvp', rsvp_by: NOW_ISO }), 'rsvp_by', 'rsvp_by 2031-03-10T09:00:00.000Z is not after now');
  refused(good({ mode: 'rsvp', rsvp_by: '2031-03-09T12:00:00Z' }), 'rsvp_by', cutoffPassedWords(new Date('2031-03-09T12:00:00.000Z')));
  assert.equal(hostInput(good({ mode: 'rsvp', rsvp_by: '2031-03-10T09:00:00.001Z' }), NOW).ok, true, 'a millisecond after now is after now');
  // …and not after the event's instant: a millisecond after it is refused, at it is kept (the CHECK's own <=).
  refused(good({ mode: 'rsvp', rsvp_by: '2031-03-14T18:30:00.001Z' }), 'rsvp_by', "rsvp_by 2031-03-14T18:30:00.001Z is after the event's instant (2031-03-14T18:30:00.000Z)");
  refused(good({ mode: 'apply', rsvp_by: '2031-03-20T00:00:00Z' }), 'rsvp_by', cutoffAfterStartWords(new Date('2031-03-20T00:00:00.000Z'), new Date(START)));
  kept(good({ mode: 'rsvp', rsvp_by: START }), { kind: 'routine_line', id: LINE, instant: new Date(START), mode: 'rsvp', spots: null, rsvpBy: new Date(START), invite: null });
  // invite — one line: trimmed, every run of whitespace one space; '' and only spaces are none.
  kept(good({ invite: '  Lanterns   on\tthe \n made-up pier ' }), { kind: 'routine_line', id: LINE, instant: new Date(START), mode: 'open', spots: null, rsvpBy: null, invite: 'Lanterns on the made-up pier' });
  for (const invite of ['', '   ', '\n\t ']) kept(good({ invite }), { kind: 'routine_line', id: LINE, instant: new Date(START), mode: 'open', spots: null, rsvpBy: null, invite: null });
  for (const invite of [12, true, ['come'], { text: 'come' }]) refused(good({ invite }), 'invite', 'invite must be a string');
  for (const invite of ['come\u0000along', 'come \u001b[31malong', 'come\u0085along', 'come \ud83d along']) refused(good({ invite }), 'invite', 'control characters are not an invite');
  assert.deepEqual([INVITE_NOT_TEXT_WORDS, INVITE_CONTROL_WORDS], ['invite must be a string', 'control characters are not an invite']);
  // At most 500 characters, measured after the trim — one longer is refused with its length, never cut.
  const longest = 'x'.repeat(500);
  kept(good({ invite: `  ${longest}  ` }), { kind: 'routine_line', id: LINE, instant: new Date(START), mode: 'open', spots: null, rsvpBy: null, invite: longest });
  refused(good({ invite: `${longest}y` }), 'invite', 'invite is at most 500 characters (501 given)');
  assert.equal(inviteLongWords(777), 'invite is at most 500 characters (777 given)');
});

test('E3 hostInput, by mode — an idea and an open event take no spots and no cutoff, one given is refused with its field named; an rsvp event needs spots, a cutoff or both, and neither is refused naming spots; an apply event takes either, both or neither — and the first bad field is the one named, in the order kind · id · instant · mode · spots · rsvp_by · invite, then the mode’s own rule', () => {
  for (const mode of ['idea', 'open'] as const) {
    refused(good({ mode, spots: 3 }), 'spots', `${HOST_WORDS[mode]} takes no spots`);
    refused(good({ mode, rsvp_by: CUTOFF }), 'rsvp_by', `${HOST_WORDS[mode]} takes no rsvp_by`);
    refused(good({ mode, spots: 3, rsvp_by: CUTOFF }), 'spots', `${HOST_WORDS[mode]} takes no spots`);
  }
  assert.deepEqual([noSpotsWords('idea'), noSpotsWords('open'), noCutoffWords('idea'), noCutoffWords('open')], ['Idea takes no spots', 'Open takes no spots', 'Idea takes no rsvp_by', 'Open takes no rsvp_by']);
  refused(good({ mode: 'rsvp' }), 'spots', 'RSVP needs spots, an rsvp_by, or both');
  refused(good({ mode: 'rsvp', spots: null, rsvp_by: null, invite: INVITE }), 'spots', RSVP_NEEDS_WORDS);
  for (const over of [{}, { spots: 4 }, { rsvp_by: CUTOFF }, { spots: 4, rsvp_by: CUTOFF }]) assert.equal(hostInput(good({ mode: 'apply', ...over }), NOW).ok, true, `apply with ${JSON.stringify(over)}`);
  // THE FIRST BAD FIELD IS NAMED: every field bad at once, then mended one at a time, in the rule's order.
  const bad: Record<string, unknown> = { kind: 'project_task', id: '', instant: 'someday', mode: 'party', spots: 0, rsvp_by: 'later', invite: 7 };
  const mend: ReadonlyArray<readonly [HostField, Record<string, unknown>]> = [
    ['kind', { kind: 'routine' }],
    ['id', { id: ROUTINE }],
    ['instant', { instant: START }],
    ['mode', { mode: 'idea' }],
    ['spots', { spots: 3 }],
    ['rsvp_by', { rsvp_by: CUTOFF }],
    ['invite', { invite: INVITE }],
    // Every field now reads; the mode's own rule comes last — an idea takes no spots, then no cutoff.
    ['spots', { spots: null }],
    ['rsvp_by', { rsvp_by: null }],
  ];
  let body = bad;
  for (const [field, fix] of mend) {
    const r = hostInput(body, NOW);
    assert.ok(!r.ok && r.field === field, `the first bad field is ${field}: ${JSON.stringify(r)}`);
    assert.deepEqual(Object.keys(r), ['ok', 'field', 'message'], 'a refusal holds the field and the words, and no value');
    body = { ...body, ...fix };
  }
  assert.deepEqual(hostInput(body, NOW), { ok: true, value: { kind: 'routine', id: ROUTINE, instant: new Date(START), mode: 'idea', spots: null, rsvpBy: null, invite: INVITE } });
  // The rule reads the clock it is handed and no other: the same body, a later now, and the event has started.
  assert.equal(hostInput(good(), new Date('2031-03-14T18:29:59.999Z')).ok, true);
  assert.deepEqual(hostInput(good(), new Date(START)), { ok: false, field: 'instant', message: `instant ${START} is not after now — an event that has started is not opened` });
});

// ── THE EVENT, ITS GUESTS AND THE FOUR INSTANTS THE RULES ARE ASKED AT — all made up ──

/** The event's instant, and its time to answer by, two days before. */
const AT = new Date('2031-06-14T18:00:00.000Z');
const BY = new Date('2031-06-12T18:00:00.000Z');
/** Before the cutoff · a millisecond after it · the event's instant itself. */
const T_OPEN = new Date('2031-06-10T12:00:00.000Z');
const T_CLOSED = new Date('2031-06-12T18:00:00.001Z');
const T_PAST = new Date('2031-06-14T18:00:00.000Z');
const HOST = 'made-up-host-01';
const GUEST = 'made-up-guest-07';
const OTHER_A = 'made-up-guest-21';
const OTHER_B = 'made-up-guest-22';
const OTHER_C = 'made-up-guest-23';
const event = (mode: HostMode, over: Partial<HostedEvent> = {}): HostedEvent => ({ mode, instant: AT, spots: null, rsvpBy: null, invite: null, ...over });
const guest = (userId: string, status: GuestStatus, note: string | null = null): HostedGuest => ({ userId, status, note });
/** An rsvp event and an apply event, each with two spots and the cutoff. */
const RSVP = event('rsvp', { spots: 2, rsvpBy: BY });
const APPLY = event('apply', { spots: 2, rsvpBy: BY });

// ── E4 · hostedStateOf ────────────────────────────────────────────────────────

test('E4 hostedStateOf: the first that holds — past (now at or after the event’s instant), closed (a cutoff, and now after it — at it, not yet), full (spots, and those going at least them — in and accepted count, applied, declined and out do not), open; and the order when two or three hold', () => {
  assert.deepEqual([...HOSTED_STATES], ['past', 'closed', 'full', 'open'], 'the order the rule tries them');
  assert.deepEqual(STATE_WORDS, { open: 'Open', full: 'Full', closed: 'RSVPs are closed', past: 'It already happened' });
  // past: at the instant itself, and after; a millisecond before, not yet.
  for (const mode of HOST_MODES) {
    assert.equal(hostedStateOf(event(mode), [], AT), 'past', `${mode} at its instant`);
    assert.equal(hostedStateOf(event(mode), [], new Date('2031-06-15T00:00:00.000Z')), 'past', `${mode} after`);
    assert.equal(hostedStateOf(event(mode), [], new Date('2031-06-14T17:59:59.999Z')), 'open', `${mode} a millisecond before`);
  }
  // closed: a cutoff, and now AFTER it — at the cutoff itself the event is still open.
  assert.equal(hostedStateOf(RSVP, [], BY), 'open', 'at the cutoff');
  assert.equal(hostedStateOf(RSVP, [], T_CLOSED), 'closed', 'a millisecond after the cutoff');
  assert.equal(hostedStateOf(event('rsvp', { spots: 2 }), [], T_CLOSED), 'open', 'no cutoff, never closed');
  // full: spots, and those going at least them. In and accepted are going; applied, declined and out are not.
  const two = [guest(OTHER_A, 'in'), guest(OTHER_B, 'accepted')];
  assert.equal(goingOf(two), 2);
  assert.equal(hostedStateOf(RSVP, two, T_OPEN), 'full');
  assert.equal(hostedStateOf(RSVP, [guest(OTHER_A, 'in')], T_OPEN), 'open', 'one going of two');
  const notGoing = [guest(OTHER_A, 'in'), guest(OTHER_B, 'applied'), guest(OTHER_C, 'declined'), guest(GUEST, 'out')];
  assert.deepEqual([goingOf(notGoing), appliedOf(notGoing)], [1, 1]);
  assert.equal(hostedStateOf(APPLY, notGoing, T_OPEN), 'open', 'applied, declined and out take no spot');
  assert.equal(hostedStateOf(event('rsvp', { rsvpBy: BY }), [...two, guest(OTHER_C, 'in')], T_OPEN), 'open', 'no spots, never full');
  assert.equal(hostedStateOf(event('open'), [...two, guest(OTHER_C, 'in'), guest(GUEST, 'in')], T_OPEN), 'open', 'an open event is never full');
  assert.equal(hostedStateOf(RSVP, [...two, guest(OTHER_C, 'in')], T_OPEN), 'full', 'more going than spots is full still');
  // The order when more than one holds: past before closed before full.
  assert.equal(hostedStateOf(RSVP, two, T_CLOSED), 'closed', 'closed and full: closed');
  assert.equal(hostedStateOf(RSVP, two, T_PAST), 'past', 'past, closed and full: past');
  assert.equal(hostedStateOf(RSVP, [], T_PAST), 'past', 'past and closed: past');
  assert.equal(hostedStateOf(event('rsvp', { spots: 2 }), two, T_PAST), 'past', 'past and full: past');
  // The counts read every row and nothing else.
  assert.deepEqual([goingOf([]), appliedOf([])], [0, 0]);
  assert.deepEqual(GUEST_STATUSES.map((status) => [status, goingOf([guest(GUEST, status)]), appliedOf([guest(GUEST, status)])]), [['in', 1, 0], ['applied', 0, 1], ['accepted', 1, 0], ['declined', 0, 0], ['out', 0, 0]]);
});

// ── E5 · guestMoveOf ──────────────────────────────────────────────────────────

interface Scene { readonly name: string; readonly event: HostedEvent; readonly others: readonly HostedGuest[]; readonly now: Date; readonly state: HostedState }
/** Every mode in every state it can be in: an idea and an open event carry no spots and no cutoff, so they are open or past; an rsvp and an apply event may be full or closed too. */
const SCENES: readonly Scene[] = [
  { name: 'idea · open', event: event('idea'), others: [guest(OTHER_A, 'in')], now: T_OPEN, state: 'open' },
  { name: 'idea · past', event: event('idea'), others: [guest(OTHER_A, 'in')], now: T_PAST, state: 'past' },
  { name: 'open · open', event: event('open'), others: [guest(OTHER_A, 'in'), guest(OTHER_B, 'in'), guest(OTHER_C, 'in')], now: T_OPEN, state: 'open' },
  { name: 'open · past', event: event('open'), others: [guest(OTHER_A, 'in')], now: T_PAST, state: 'past' },
  { name: 'rsvp · open', event: RSVP, others: [guest(OTHER_A, 'in')], now: T_OPEN, state: 'open' },
  { name: 'rsvp · full', event: RSVP, others: [guest(OTHER_A, 'in'), guest(OTHER_B, 'in')], now: T_OPEN, state: 'full' },
  { name: 'rsvp · closed', event: RSVP, others: [guest(OTHER_A, 'in')], now: T_CLOSED, state: 'closed' },
  { name: 'rsvp · past', event: RSVP, others: [guest(OTHER_A, 'in')], now: T_PAST, state: 'past' },
  { name: 'apply · open', event: APPLY, others: [guest(OTHER_A, 'accepted'), guest(OTHER_B, 'applied')], now: T_OPEN, state: 'open' },
  { name: 'apply · full', event: APPLY, others: [guest(OTHER_A, 'accepted'), guest(OTHER_B, 'accepted')], now: T_OPEN, state: 'full' },
  { name: 'apply · closed', event: APPLY, others: [guest(OTHER_A, 'accepted'), guest(OTHER_B, 'applied')], now: T_CLOSED, state: 'closed' },
  { name: 'apply · past', event: APPLY, others: [guest(OTHER_A, 'accepted'), guest(OTHER_B, 'applied')], now: T_PAST, state: 'past' },
];
const IN: GuestMoveResult = { ok: true, status: 'in', note: null };
const APPLIED: GuestMoveResult = { ok: true, status: 'applied', note: null };
const OUT: GuestMoveResult = { ok: true, status: 'out', note: null };
const no = (words: string): GuestMoveResult => ({ ok: false, words });
/** The guest's move in a scene: their own row (when they stand somewhere) beside the others'. */
const moveIn = (scene: Scene, move: GuestMove, standing: GuestStatus | null, note?: unknown): GuestMoveResult =>
  guestMoveOf({ event: scene.event, guests: standing === null ? scene.others : [...scene.others, guest(GUEST, standing)], hostId: HOST, guestId: GUEST, move, note, now: scene.now });
const sceneOf = (name: string): Scene => {
  const scene = SCENES.find((s) => s.name === name);
  if (scene === undefined) throw new Error(`host01: no scene ${name}`);
  return scene;
};

test('E5 guestMoveOf, a guest with no row — every move in every mode and every state: join makes them in on an idea, an open and an rsvp event that is open, and is refused in the state’s own words when it is full, closed or past; an apply event refuses a join; apply makes them applied on an apply event that is open, and no other mode takes one; nobody leaves who is not in', () => {
  assert.deepEqual([...GUEST_MOVES], ['join', 'apply', 'leave']);
  const FULL = 'Full';
  const CLOSED = 'RSVPs are closed';
  const PAST = 'It already happened';
  const JOIN_AN_APPLY = 'Apply to this event — the host answers each guest';
  const NOT_AN_APPLY = 'only an Apply event takes an application';
  const NOT_IN = 'you are not in';
  assert.deepEqual([JOIN_APPLY_WORDS, NOT_APPLY_WORDS, NOT_IN_WORDS], [JOIN_AN_APPLY, NOT_AN_APPLY, NOT_IN]);
  // Each scene's row: what join, apply and leave make of a guest with no row.
  const expected: Readonly<Record<string, readonly [GuestMoveResult, GuestMoveResult, GuestMoveResult]>> = {
    'idea · open': [IN, no(NOT_AN_APPLY), no(NOT_IN)],
    'idea · past': [no(PAST), no(NOT_AN_APPLY), no(NOT_IN)],
    'open · open': [IN, no(NOT_AN_APPLY), no(NOT_IN)],
    'open · past': [no(PAST), no(NOT_AN_APPLY), no(NOT_IN)],
    'rsvp · open': [IN, no(NOT_AN_APPLY), no(NOT_IN)],
    'rsvp · full': [no(FULL), no(NOT_AN_APPLY), no(NOT_IN)],
    'rsvp · closed': [no(CLOSED), no(NOT_AN_APPLY), no(NOT_IN)],
    'rsvp · past': [no(PAST), no(NOT_AN_APPLY), no(NOT_IN)],
    'apply · open': [no(JOIN_AN_APPLY), APPLIED, no(NOT_IN)],
    'apply · full': [no(JOIN_AN_APPLY), no(FULL), no(NOT_IN)],
    'apply · closed': [no(JOIN_AN_APPLY), no(CLOSED), no(NOT_IN)],
    'apply · past': [no(JOIN_AN_APPLY), no(PAST), no(NOT_IN)],
  };
  assert.deepEqual(SCENES.map((s) => s.name), Object.keys(expected), 'every scene has its row');
  // Every mode is here, in every state it can be in — and each scene is in the state it says.
  assert.deepEqual([...new Set(SCENES.map((s) => s.event.mode))], [...HOST_MODES]);
  assert.deepEqual(SCENES.map((s) => `${s.event.mode} · ${hostedStateOf(s.event, s.others, s.now)}`), SCENES.map((s) => s.name));
  for (const scene of SCENES) {
    assert.equal(scene.name, `${scene.event.mode} · ${scene.state}`);
    GUEST_MOVES.forEach((move, i) => assert.deepEqual(moveIn(scene, move, null), expected[scene.name][i], `${scene.name}: ${move}`));
  }
});

test('E5 guestMoveOf, a guest who stands somewhere: one who is in is not in twice, and may leave; one who left may join again; one who applied or is accepted does not apply twice, and may leave; one the host declined may not apply again — the host has answered — and is not in; nobody leaves an event that has passed; the guest’s own standing is read before the event’s state', () => {
  const [ALREADY_IN, ALREADY_APPLIED, ALREADY_ACCEPTED, ANSWERED] = ['you are already in', 'you have already applied', 'you are already accepted', 'the host has answered'];
  assert.deepEqual([ALREADY_IN_WORDS, ALREADY_APPLIED_WORDS, ALREADY_ACCEPTED_WORDS, HOST_ANSWERED_WORDS], [ALREADY_IN, ALREADY_APPLIED, ALREADY_ACCEPTED, ANSWERED]);
  // An idea, an open and an rsvp event, each open: in → not twice, may leave; out → may join again, is not in.
  for (const name of ['idea · open', 'open · open', 'rsvp · open']) {
    const scene = sceneOf(name);
    assert.deepEqual(GUEST_MOVES.map((move) => moveIn(scene, move, 'in')), [no(ALREADY_IN), no(NOT_APPLY_WORDS), OUT], `${name}: a guest who is in`);
    assert.deepEqual(GUEST_MOVES.map((move) => moveIn(scene, move, 'out')), [IN, no(NOT_APPLY_WORDS), no(NOT_IN_WORDS)], `${name}: a guest who left may join again`);
  }
  // An apply event, open: applied / accepted → not twice, may leave; declined → may not apply again, is not in; out → may apply again.
  const applying = sceneOf('apply · open');
  assert.deepEqual(GUEST_MOVES.map((move) => moveIn(applying, move, 'applied')), [no(JOIN_APPLY_WORDS), no(ALREADY_APPLIED), OUT]);
  assert.deepEqual(GUEST_MOVES.map((move) => moveIn(applying, move, 'accepted')), [no(JOIN_APPLY_WORDS), no(ALREADY_ACCEPTED), OUT]);
  assert.deepEqual(GUEST_MOVES.map((move) => moveIn(applying, move, 'declined')), [no(JOIN_APPLY_WORDS), no(ANSWERED), no(NOT_IN_WORDS)]);
  assert.deepEqual(GUEST_MOVES.map((move) => moveIn(applying, move, 'out')), [no(JOIN_APPLY_WORDS), APPLIED, no(NOT_IN_WORDS)]);
  // A declined guest may not apply again in any state — their standing is read before the event's state.
  for (const name of ['apply · open', 'apply · full', 'apply · closed', 'apply · past']) assert.deepEqual(moveIn(sceneOf(name), 'apply', 'declined'), no(ANSWERED), name);
  for (const name of ['apply · closed', 'apply · past']) assert.deepEqual(moveIn(sceneOf(name), 'apply', 'applied'), no(ALREADY_APPLIED), name);
  // A full event: the guest who is one of the two going is told they are in, not that it is full — and may leave, which frees their spot.
  const full: Scene = { name: 'rsvp · full', event: RSVP, others: [guest(OTHER_A, 'in')], now: T_OPEN, state: 'full' };
  assert.equal(hostedStateOf(RSVP, [...full.others, guest(GUEST, 'in')], T_OPEN), 'full');
  assert.deepEqual(moveIn(full, 'join', 'in'), no(ALREADY_IN));
  assert.deepEqual(moveIn(full, 'leave', 'in'), OUT);
  assert.equal(hostedStateOf(RSVP, [...full.others, guest(GUEST, 'out')], T_OPEN), 'open', 'the spot is free again');
  assert.deepEqual(moveIn(sceneOf('rsvp · full'), 'join', 'out'), no('Full'), 'a guest who left a full event does not join it');
  // Leaving: from in, applied or accepted, in every state but past — a closed or a full event is left still.
  for (const [name, standing] of [['rsvp · closed', 'in'], ['rsvp · full', 'in'], ['apply · closed', 'applied'], ['apply · closed', 'accepted'], ['apply · full', 'applied']] as const) assert.deepEqual(moveIn(sceneOf(name), 'leave', standing), OUT, `${name}: leave from ${standing}`);
  for (const [name, standing] of [['idea · past', 'in'], ['open · past', 'in'], ['rsvp · past', 'in'], ['apply · past', 'applied'], ['apply · past', 'accepted']] as const) assert.deepEqual(moveIn(sceneOf(name), 'leave', standing), no('It already happened'), `${name}: nobody leaves what has passed`);
  for (const [name, standing] of [['apply · past', 'declined'], ['rsvp · past', 'out'], ['apply · open', null]] as const) assert.deepEqual(moveIn(sceneOf(name), 'leave', standing), no(NOT_IN_WORDS), `${name}: ${standing} is not in`);
  // A closed event is not joined, by a newcomer or by one who left.
  assert.deepEqual(moveIn(sceneOf('rsvp · closed'), 'join', 'out'), no('RSVPs are closed'));
  // At the cutoff itself the event is open still; a millisecond after, closed.
  assert.deepEqual(guestMoveOf({ event: RSVP, guests: [], hostId: HOST, guestId: GUEST, move: 'join', now: BY }), IN);
  assert.deepEqual(guestMoveOf({ event: RSVP, guests: [], hostId: HOST, guestId: GUEST, move: 'join', now: T_CLOSED }), no('RSVPs are closed'));
});

test('E5 guestMoveOf, the host and the note: the host is never a guest of their own event — every move, every mode, every state; an application’s note is read as hostInput reads the invite, at most 280 characters and never cut; join and leave read no note and keep none; two rows for one guest, and a move the rule does not know, are thrown by name', () => {
  assert.equal(OWN_EVENT_WORDS, 'the host is not a guest of their own event');
  for (const scene of SCENES) {
    for (const move of GUEST_MOVES) {
      assert.deepEqual(guestMoveOf({ event: scene.event, guests: scene.others, hostId: HOST, guestId: HOST, move, now: scene.now }), no('the host is not a guest of their own event'), `${scene.name}: the host, ${move}`);
      // …even were a row of theirs handed in: the host is refused before any row is read.
      assert.deepEqual(guestMoveOf({ event: scene.event, guests: [...scene.others, guest(HOST, 'in')], hostId: HOST, guestId: HOST, move, now: scene.now }), no(OWN_EVENT_WORDS), `${scene.name}: the host with a row, ${move}`);
    }
  }
  // The note, on apply: trimmed, every run of whitespace one space; '' and only spaces are none; absent and null are none.
  const applying = sceneOf('apply · open');
  assert.deepEqual(moveIn(applying, 'apply', null, '  two of us,\n one   made-up kayak '), { ok: true, status: 'applied', note: 'two of us, one made-up kayak' });
  for (const note of [undefined, null, '', '   ', '\t\n']) assert.deepEqual(moveIn(applying, 'apply', null, note), APPLIED, `note ${JSON.stringify(note)} is none`);
  for (const note of [9, false, ['hello'], { text: 'hello' }]) assert.deepEqual(moveIn(applying, 'apply', null, note), no('note must be a string'));
  for (const note of ['hello\u0000', 'hello \u009b', 'hello \udc00']) assert.deepEqual(moveIn(applying, 'apply', null, note), no('control characters are not a note'));
  assert.deepEqual([NOTE_NOT_TEXT_WORDS, NOTE_CONTROL_WORDS], ['note must be a string', 'control characters are not a note']);
  const longest = 'n'.repeat(280);
  assert.deepEqual(moveIn(applying, 'apply', null, ` ${longest} `), { ok: true, status: 'applied', note: longest }, '280 are kept whole');
  assert.deepEqual(moveIn(applying, 'apply', null, `${longest}!`), no('note is at most 280 characters (281 given)'), '281 are refused, never cut');
  assert.equal(noteLongWords(300), 'note is at most 280 characters (300 given)');
  // A note is read only where an application is taken: a refused apply never reaches it, and its words are the refusal's own.
  assert.deepEqual(moveIn(sceneOf('apply · closed'), 'apply', null, 9), no('RSVPs are closed'));
  assert.deepEqual(moveIn(sceneOf('rsvp · open'), 'apply', null, 9), no(NOT_APPLY_WORDS));
  // join and leave read no note and keep none — whatever is handed in, and whatever the row held.
  assert.deepEqual(moveIn(sceneOf('rsvp · open'), 'join', null, 'made-up words nobody reads'), IN);
  assert.deepEqual(moveIn(sceneOf('rsvp · open'), 'join', 'out', 12), IN);
  assert.deepEqual(guestMoveOf({ event: APPLY, guests: [guest(GUEST, 'applied', 'made-up note they applied with')], hostId: HOST, guestId: GUEST, move: 'leave', note: 'kept?', now: T_OPEN }), OUT);
  // A result holds its status and its note, or its words — and nothing else; the rows handed in are not changed.
  assert.deepEqual(Object.keys(moveIn(applying, 'apply', null, 'hi')), ['ok', 'status', 'note']);
  assert.deepEqual(Object.keys(moveIn(applying, 'join', null)), ['ok', 'words']);
  const frozen = Object.freeze([Object.freeze(guest(OTHER_A, 'accepted')), Object.freeze(guest(GUEST, 'out', 'made-up earlier note'))]);
  assert.deepEqual(guestMoveOf({ event: Object.freeze({ ...APPLY }), guests: frozen, hostId: HOST, guestId: GUEST, move: 'apply', note: 'made-up new note', now: T_OPEN }), { ok: true, status: 'applied', note: 'made-up new note' });
  // Two rows for one guest on one event is the database's error (its unique index holds one) — thrown by name, never read as the first.
  assert.throws(() => guestMoveOf({ event: APPLY, guests: [guest(GUEST, 'applied'), guest(GUEST, 'out')], hostId: HOST, guestId: GUEST, move: 'leave', now: T_OPEN }), { message: 'hostedEvents: guest made-up-guest-07 holds 2 rows on one event — the unique index (operations_event_guests_one_per_guest) holds one' });
  // A move the rule does not know is the caller's error.
  assert.throws(() => guestMoveOf({ event: APPLY, guests: [], hostId: HOST, guestId: GUEST, move: 'maybe' as GuestMove, now: T_OPEN }), { message: 'hostedEvents: "maybe" is not a guest\'s move (join, apply, leave)' });
});

// ── E6 · hostDecisionOf ───────────────────────────────────────────────────────

const decide = (e: HostedEvent, guests: readonly HostedGuest[], decision: HostDecision, now: Date = T_OPEN, guestId: string = GUEST): HostDecisionResult => hostDecisionOf({ event: e, guests, guestId, decision, now });
const ACCEPTED: HostDecisionResult = { ok: true, status: 'accepted' };
const DECLINED: HostDecisionResult = { ok: true, status: 'declined' };

test('E6 hostDecisionOf: an apply event alone; never once it has passed — but a cutoff that has passed does not stop the host; the guest must have applied (or been answered — an answer may be changed); accept is refused when they already are, or when spots are set and the accepted are at least them; decline is refused when they already are', () => {
  assert.deepEqual([...HOST_DECISIONS], ['accept', 'decline']);
  const [APPLY_ONLY, NO_APPLICATION, IS_ACCEPTED, IS_DECLINED, TAKEN] = ['only an Apply event has applications to answer', 'this guest has not applied', 'this guest is already accepted', 'this guest is already declined', 'every spot is taken'];
  assert.deepEqual([DECIDE_APPLY_ONLY_WORDS, NO_APPLICATION_WORDS, GUEST_ACCEPTED_WORDS, GUEST_DECLINED_WORDS, SPOTS_TAKEN_WORDS], [APPLY_ONLY, NO_APPLICATION, IS_ACCEPTED, IS_DECLINED, TAKEN]);
  const applied = [guest(GUEST, 'applied', 'made-up note')];
  // An apply event alone: no other mode has an application to answer.
  for (const mode of ['idea', 'open', 'rsvp'] as const) {
    for (const decision of HOST_DECISIONS) assert.deepEqual(decide(event(mode, mode === 'rsvp' ? { spots: 2 } : {}), applied, decision), { ok: false, words: APPLY_ONLY }, `${mode}: ${decision}`);
  }
  // The plain answers.
  assert.deepEqual(decide(APPLY, applied, 'accept'), ACCEPTED);
  assert.deepEqual(decide(APPLY, applied, 'decline'), DECLINED);
  // Never once the event has passed — at its instant itself.
  for (const decision of HOST_DECISIONS) assert.deepEqual(decide(APPLY, applied, decision, T_PAST), { ok: false, words: 'It already happened' }, `past: ${decision}`);
  // A cutoff that has passed stops the guests, not the host: the event is closed, and both answers still stand.
  assert.equal(hostedStateOf(APPLY, applied, T_CLOSED), 'closed');
  assert.deepEqual(decide(APPLY, applied, 'accept', T_CLOSED), ACCEPTED);
  assert.deepEqual(decide(APPLY, applied, 'decline', T_CLOSED), DECLINED);
  assert.deepEqual(guestMoveOf({ event: APPLY, guests: applied, hostId: HOST, guestId: OTHER_C, move: 'apply', now: T_CLOSED }), no('RSVPs are closed'), 'the same instant, a guest');
  // The guest must have applied: no row, in, or out is no application.
  assert.deepEqual(decide(APPLY, [], 'accept'), { ok: false, words: NO_APPLICATION });
  assert.deepEqual(decide(APPLY, applied, 'accept', T_OPEN, OTHER_C), { ok: false, words: NO_APPLICATION }, 'another guest, who has no row');
  for (const standing of ['in', 'out'] as const) {
    for (const decision of HOST_DECISIONS) assert.deepEqual(decide(APPLY, [guest(GUEST, standing)], decision), { ok: false, words: NO_APPLICATION }, `${standing}: ${decision}`);
  }
  // An answer may be changed — and is refused only when it is the answer they already have.
  assert.deepEqual(decide(APPLY, [guest(GUEST, 'accepted')], 'accept'), { ok: false, words: IS_ACCEPTED });
  assert.deepEqual(decide(APPLY, [guest(GUEST, 'accepted')], 'decline'), DECLINED);
  assert.deepEqual(decide(APPLY, [guest(GUEST, 'declined')], 'decline'), { ok: false, words: IS_DECLINED });
  assert.deepEqual(decide(APPLY, [guest(GUEST, 'declined')], 'accept'), ACCEPTED);
  // THE SPOTS ARE HELD: two spots, two accepted — a third is not accepted; they may still be declined; and one answer changed frees the spot.
  const twoAccepted = [guest(OTHER_A, 'accepted'), guest(OTHER_B, 'accepted'), guest(GUEST, 'applied')];
  assert.deepEqual(decide(APPLY, twoAccepted, 'accept'), { ok: false, words: TAKEN });
  assert.deepEqual(decide(APPLY, twoAccepted, 'decline'), DECLINED);
  assert.deepEqual(decide(APPLY, [guest(OTHER_A, 'accepted'), guest(OTHER_B, 'declined'), guest(GUEST, 'applied')], 'accept'), ACCEPTED, 'one answer changed, one spot free');
  assert.deepEqual(decide(APPLY, [guest(OTHER_A, 'accepted'), guest(OTHER_B, 'applied'), guest(GUEST, 'applied')], 'accept'), ACCEPTED, 'one of two accepted: the applicants waiting take no spot');
  assert.deepEqual(decide(event('apply', { spots: 1 }), [guest(OTHER_A, 'accepted'), guest(GUEST, 'declined')], 'accept'), { ok: false, words: TAKEN }, 'a changed answer needs a spot too');
  // With no spots set, every applicant may be accepted.
  const many = [guest(OTHER_A, 'accepted'), guest(OTHER_B, 'accepted'), guest(OTHER_C, 'accepted'), guest(GUEST, 'applied')];
  assert.deepEqual(decide(event('apply'), many, 'accept'), ACCEPTED);
  // A result holds its status, or its words — and nothing else.
  assert.deepEqual(Object.keys(decide(APPLY, applied, 'accept')), ['ok', 'status']);
  assert.deepEqual(Object.keys(decide(APPLY, [], 'accept')), ['ok', 'words']);
  // What a host's answer gives is what the decided CHECK names; what a guest's move gives is not.
  assert.deepEqual([ACCEPTED.ok && ACCEPTED.status, DECLINED.ok && DECLINED.status], ['accepted', 'declined']);
  assert.deepEqual([IN, APPLIED, OUT].map((r) => r.ok && r.status), ['in', 'applied', 'out']);
  // Two rows for one guest, and a decision the rule does not know, are thrown by name.
  assert.throws(() => decide(APPLY, [guest(GUEST, 'applied'), guest(GUEST, 'declined')], 'accept'), { message: 'hostedEvents: guest made-up-guest-07 holds 2 rows on one event — the unique index (operations_event_guests_one_per_guest) holds one' });
  assert.throws(() => decide(APPLY, applied, 'perhaps' as HostDecision), { message: 'hostedEvents: "perhaps" is not a host\'s decision (accept, decline)' });
});

// ── E7 · hostedPublicOf ───────────────────────────────────────────────────────

test('E7 hostedPublicOf: exactly eight keys — mode, state, spots, spotsLeft, rsvpBy, going, applied, invite — and nothing of a guest: no id, no note and no status of any guest is in what it answers; spotsLeft is the spots less those going, never below 0, and null with no spots; rsvpBy is ISO text or null', () => {
  const NOTES = ['made-up note: bringing the tall ladder', 'made-up note: allergic to walnuts', 'made-up note: back by nine'];
  const guests = [guest(OTHER_A, 'accepted', NOTES[0]), guest(OTHER_B, 'applied', NOTES[1]), guest(OTHER_C, 'declined', NOTES[2]), guest(GUEST, 'out')];
  const shown = hostedPublicOf(event('apply', { spots: 3, rsvpBy: BY, invite: INVITE }), guests, T_OPEN);
  assert.deepEqual(Object.keys(shown), ['mode', 'state', 'spots', 'spotsLeft', 'rsvpBy', 'going', 'applied', 'invite'], 'these eight and no other');
  assert.deepEqual(shown, { mode: 'apply', state: 'open', spots: 3, spotsLeft: 2, rsvpBy: '2031-06-12T18:00:00.000Z', going: 1, applied: 1, invite: INVITE });
  // Nothing of a guest: every value is a word, a number or null — no list, no row — and no guest's id, note or status is anywhere in it.
  const scenes: ReadonlyArray<readonly [HostedEvent, readonly HostedGuest[], Date]> = [
    [event('apply', { spots: 3, rsvpBy: BY, invite: INVITE }), guests, T_OPEN],
    [event('apply', { spots: 1 }), guests, T_CLOSED],
    [event('rsvp', { spots: 2, rsvpBy: BY }), [guest(OTHER_A, 'in', NOTES[0]), guest(OTHER_B, 'in', NOTES[1]), guest(OTHER_C, 'out', NOTES[2])], T_OPEN],
    [event('open', { invite: INVITE }), [guest(OTHER_A, 'in'), guest(GUEST, 'in', NOTES[2])], T_PAST],
    [event('idea'), [], T_OPEN],
  ];
  for (const [e, g, now] of scenes) {
    const answer = hostedPublicOf(e, g, now);
    assert.deepEqual(Object.keys(answer), ['mode', 'state', 'spots', 'spotsLeft', 'rsvpBy', 'going', 'applied', 'invite']);
    for (const value of Object.values(answer)) {
      assert.ok(value === null || typeof value === 'string' || typeof value === 'number', `a word, a number or null: ${JSON.stringify(value)}`);
      assert.ok(!(GUEST_STATUSES as readonly unknown[]).includes(value), `no guest's status: ${JSON.stringify(value)}`);
    }
    const json = JSON.stringify(answer);
    for (const id of [HOST, GUEST, OTHER_A, OTHER_B, OTHER_C]) assert.ok(!json.includes(id), `no id: ${id}`);
    for (const note of NOTES) assert.ok(!json.includes(note) && !json.includes('made-up note'), 'no note');
    assert.doesNotMatch(json, /userId|user_id|guest|note|status|"(in|accepted|declined|out)"/, 'no key and no word of a guest’s row');
    assert.equal(answer.state, hostedStateOf(e, g, now));
    assert.deepEqual([answer.going, answer.applied], [goingOf(g), appliedOf(g)]);
  }
  // spotsLeft: the spots less those going; 0 when they are taken, and never below it; null with no spots.
  const going = (n: number): HostedGuest[] => [OTHER_A, OTHER_B, OTHER_C, GUEST].slice(0, n).map((id) => guest(id, 'in'));
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => hostedPublicOf(event('rsvp', { spots: 3 }), going(n), T_OPEN).spotsLeft), [3, 2, 1, 0, 0]);
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => hostedPublicOf(event('rsvp', { spots: 3 }), going(n), T_OPEN).state), ['open', 'open', 'open', 'full', 'full']);
  assert.deepEqual(hostedPublicOf(event('open'), going(4), T_OPEN), { mode: 'open', state: 'open', spots: null, spotsLeft: null, rsvpBy: null, going: 4, applied: 0, invite: null });
  // rsvpBy: ISO text, or null with none; the state is the one rule's, at the instant handed in.
  assert.equal(hostedPublicOf(RSVP, [], T_OPEN).rsvpBy, '2031-06-12T18:00:00.000Z');
  assert.equal(hostedPublicOf(event('rsvp', { spots: 2 }), [], T_OPEN).rsvpBy, null);
  assert.deepEqual([T_OPEN, T_CLOSED, T_PAST].map((now) => hostedPublicOf(RSVP, [], now).state), ['open', 'closed', 'past']);
});

// ── E8 · PURE ─────────────────────────────────────────────────────────────────

test('E8 pure: the rules import three names from stopRecord.ts and nothing else, retype none of them, and reach no Prisma, no fetch, no clock and no environment — every instant is an argument; every word is a constant of the file', () => {
  const rules = code(RULES);
  // One import: STOP_KINDS, holdsControl and instantOf, from stopRecord.ts — and no other module, by any door.
  assert.deepEqual(rules.match(/^import .*$/gm)?.map((l) => l.trimEnd()), ["import { STOP_KINDS, holdsControl, instantOf } from './stopRecord'; import { HOST_HEADS } from './ledgerColumns';"]); // SHEETWORDS-01 (2026-12-21): re-pointed — and HOST_HEADS from ledgerColumns.ts, the leaf that imports nothing, on the same line; stopRecord.ts's three alone until then
  assert.doesNotMatch(rules, /\brequire\s*\(|\bimport\s*\(|export \* from|export \{[^}]*\} from/, 'no other door to another module');
  // None of the three is retyped: no kind typed as a word, no pattern for a control character or an instant, no second reading of a date.
  assert.doesNotMatch(rules, /'routine_line'|'routine'/, 'STOP_KINDS is read, never retyped');
  assert.doesNotMatch(rules, /\\u00|\\ud8|\\x[0-9a-f]{2}/i, 'holdsControl is read, never retyped');
  assert.doesNotMatch(rules, /Date\.parse|\\d\{4\}|getUTC|T\\d/, 'instantOf is read, never retyped');
  for (const name of ['STOP_KINDS', 'holdsControl', 'instantOf']) assert.ok((rules.match(new RegExp(`\\b${name}\\b`, 'g')) ?? []).length >= 2, `${name} is imported and used`);
  assert.doesNotMatch(rules, /planOf/, 'the address becomes its columns in a route (stopRecord.ts planOf), not here');
  // No Prisma, no fetch, no clock, no environment, nothing that waits and nothing kept between calls.
  assert.doesNotMatch(rules, /prisma/i, 'no Prisma');
  assert.doesNotMatch(rules, /\bfetch\b/, 'no fetch');
  assert.doesNotMatch(rules, /new Date|Date\.now|performance\.now|setTimeout|setInterval/, 'no clock — every instant is an argument');
  assert.doesNotMatch(rules, /process\.|globalThis|window\.|document\.|localStorage|sessionStorage/, 'no environment');
  assert.doesNotMatch(rules, /\basync\b|\bawait\b|Promise|Math\.random|crypto/, 'nothing that waits, nothing random');
  assert.doesNotMatch(rules, /^(let|var) /m, 'no state kept at module scope');
  // The same question at the same instant is the same answer — asked twice, and with the clock handed in a second time as a copy.
  const body = good({ mode: 'rsvp', spots: 4, rsvp_by: CUTOFF, invite: INVITE });
  assert.deepEqual(hostInput(body, NOW), hostInput(body, new Date(NOW.getTime())));
  assert.deepEqual(hostedPublicOf(RSVP, [guest(OTHER_A, 'in')], T_OPEN), hostedPublicOf(RSVP, [guest(OTHER_A, 'in')], new Date(T_OPEN.getTime())));
  // Every word is a constant of the file: the modes', the states', the four column heads — typed once, there.
  assert.deepEqual(HOST_WORDS, { idea: 'Idea', open: 'Open', rsvp: 'RSVP', apply: 'Apply' });
  assert.deepEqual(Object.keys(HOST_WORDS), [...HOST_MODES]);
  assert.deepEqual([...HOST_HEADS], ['Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text']); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(Object.keys(STATE_WORDS).sort(), [...HOSTED_STATES].sort());
  assert.ok(rules.includes("export const HOST_MODES = ['idea', 'open', 'rsvp', 'apply'] as const;"));
  assert.ok(rules.includes('export { HOST_HEADS };')); // SHEETWORDS-01 (2026-12-21): re-pointed — the four new names, typed once in ledgerColumns.ts and re-exported here; "export const HOST_HEADS = ['HOST', 'SPOTS', 'RSVP BY', 'INVITE'] as const;" in this file until then // PINS-01 (SHEETGROUPS-01, 2026-12-21): the half that read ledgerColumns.ts's HOST_HEADS line — a file HOST-01 never changed — removed; the re-export, this step's file, stands
  assert.ok(rules.includes("export const GUEST_STATUSES = ['in', 'applied', 'accepted', 'declined', 'out'] as const;"));
  assert.ok(rules.includes('export const SPOTS_MAX = 500;') && rules.includes('export const INVITE_MAX = 500;') && rules.includes('export const GUEST_NOTE_MAX = 280;'));
  // …and every refusal: no function answers words typed where it refuses — each `words:` and each refusal's message is a name.
  assert.doesNotMatch(rules, /words: ['"`]/, 'a refusal’s words are a constant, never typed in place');
  assert.doesNotMatch(rules, /refuse\('\w+', ['"`]/, 'hostInput’s messages are constants, never typed in place');
});
