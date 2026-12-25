/**
 * HOST-02 (2026-12-18): A HOSTED EVENT IS SAVED AND CLEARED BY ITS OWN ROUTE, AND IT FOLLOWS ITS ROW — NOTHING DRAWN YET.
 * HOST-01 made the storage and the rules. Here a route reads them: /api/operations/hosted-events sets an event (POST) and clears one
 * (DELETE) — the verified cookie, then the user, then every query by the caller. One migration
 * (prisma/migrations/20261218130000_host_02_hosting_audit_types) adds hosting's four values to AuditActionType and changes no table, column
 * or row; the schema's enum, the generated client and the audit-log route's operations_ list hold the same four, in its order. The rules
 * file (src/lib/operations/hostedEvents.ts) gains the address alone, the held event beside the input, the change to a held event, a row
 * read, and every word a route refuses in. And the event keeps to its row: it is the fifth table the routines PATCH's rekey moves; a
 * removal or a split that reaches a hosted instant is refused, so is a hosted plan's move to another book, and the dated move counts it.
 *   H1 THE MIGRATION · H2 THE SCHEMA AND THE CLIENT · H3 THE LIST · H4 THE RULES · H5 THE POST · H6 THE DELETE · H7 IT FOLLOWS ITS ROW ·
 *   H8 A HOSTED DAY STAYS · H9 THE WRITERS · H10 NOTHING DRAWN.
 * H5 and H6 are held twice: by content and in order, and RUN — the route's own code over hand-made rows, every module it imports handed in.
 * Every id, instant, invite, note, name, book, host and guest here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { AuditActionType, Prisma } from '@prisma/client';
import { code, comments, functionBody, rejoin } from '../sourceText';
import * as hostedRules from '../operations/hostedEvents';
import {
  GUEST_STATUSES, HOST_ALL_DAY_WORDS, HOST_BODY_WORDS, HOST_HEADS, HOST_ID_WORDS, HOST_KIND_WORDS, HOST_LINES_WORDS, HOST_MODES, HOST_MODE_WORDS, HOST_RACE_WORDS, HOST_WORDS, HostRefused,
  NO_EVENT_WORDS, cutoffAfterStartWords, cutoffPassedWords, goingOf, hostAddressOf, hostChangeOf, hostInput, hostPersonalWords, hostedBookWords, hostedDayWords, hostedEventOf, hostedEventRowOf,
  hostedGuestOf, modeHeldWords, movedBeforeCutoffWords, notInstantWords, spotsBelowGoingWords,
  type GuestStatus, type HostedEvent, type HostedEventDbRow, type HostedEventRow, type HostedGuest,
} from '../operations/hostedEvents';
import { BOOK_WORDS } from '../operations/ledger';
import { isValidUuid } from '../operations/parseUuid';
import * as routineDayRules from '../operations/routineDay';
import { REKEY_TABLE_WORDS, occupiedWords, rekeyedWords, type RekeyCounts } from '../operations/routineRekey';
import * as stopRecord from '../operations/stopRecord';
import { ARCHIVED_LINE_WORDS, BODY_NOT_JSON_WORDS, INACTIVE_ROUTINE_WORDS, STOP_KINDS, noStopWords, planOf } from '../operations/stopRecord';
import * as stopRole from '../operations/stopRole';
import * as timeRules from '../time';

const MIGRATIONS = 'prisma/migrations';
const DIR = '20261218130000_host_02_hosting_audit_types';
const MIGRATION = `${MIGRATIONS}/${DIR}/migration.sql`;
/** HOST-01's migration — the storage; it has run and is never edited. */
const HOST_01_DIR = '20261218120000_host_01_hosted_events';
const SCHEMA = 'prisma/schema.prisma';
const AUDIT_LOG = 'src/app/api/audit-log/route.ts';
const RULES = 'src/lib/operations/hostedEvents.ts';
const REKEY = 'src/lib/operations/routineRekey.ts';
const ROUTE = 'src/app/api/operations/hosted-events/route.ts';
const PATCH = 'src/app/api/operations/routines/[id]/route.ts';
const MOVE = 'src/app/api/operations/routines/move/route.ts';
const EVENTS = 'operations_hosted_events';
const GUESTS = 'operations_event_guests';
/** The route's path, as a page would call it and as a list of paths would name it. */
const ROUTE_PATH = 'hosted-events';
/** Hosting's four audit values, in the migration's order. */
const FOUR = ['operations_hosted_event_set', 'operations_hosted_event_cleared', 'operations_event_guest_set', 'operations_event_guest_decided'] as const;

const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A file whole — its code and its comments, rejoined: its bytes. */
const whole = (file: string): string => rejoin(code(file), comments(file));
/** A file's lines as they stand, comments and all. */
const linesOf = (file: string): string[] => whole(file).replace(/\n$/, '').split('\n');
/** A file's code, line for line — each comment blanked where it stood, so a line keeps its number. */
const codeLinesOf = (file: string): string[] => code(file).split('\n').map((l) => l.trim());
const inOrder = (src: string, parts: readonly string[], what: string): void => {
  let at = 0;
  for (const part of parts) {
    const i = src.indexOf(part, at);
    assert.ok(i >= at, `${what}: "${part}" in order`);
    at = i + part.length;
  }
};
const count = (src: string, part: string): number => src.split(part).length - 1;
/** Every .ts and .tsx file under a folder of the repo, by path. */
function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(resolve(process.cwd(), dir)).sort()) {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) out.push(...filesUnder(rel));
    else if (/\.tsx?$/.test(name)) out.push(rel);
  }
  return out;
}

// ── MADE-UP ROWS ──────────────────────────────────────────────────────────────

const HOST_ID = 'made-up-host-02';
const HOST_EMAIL = 'host-02@made-up.example';
const OTHER_ID = 'made-up-other-02';
const ROUTINE_ID = '9e8d7c6b-5a4f-4e3d-9c2b-1a0f9e8d7c02';
const LINE_ID = '3c5d7e9f-1a2b-4c3d-8e4f-5a6b7c8d9e02';
const EVENT_ID = '5b6a7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c02';
const NEW_EVENT_ID = '1f2e3d4c-5b6a-4f7e-9d8c-7b6a5f4e3d02';
const NOWHERE_ID = '0a0b0c0d-1e1f-4a2b-8c3d-4e5f6a7b8c02';
const NAME = 'Kite morning (made up)';
const INVITE = 'Paper boats at the made-up canal — bring a torch';
/** The rules' clock, a made-up one — the route reads its own. */
const NOW = new Date('2031-05-01T09:00:00.000Z');
/** The occurrence: the made-up routine's stop on its day. */
const AT = new Date('2031-05-06T18:00:00.000Z');
const CUTOFF = new Date('2031-05-05T12:00:00.000Z');
/** A time to answer by that has passed — before the rules' made-up clock, and before the day this file runs on. */
const PASSED = new Date('2021-03-04T12:00:00.000Z');
const OTHER_PASSED = new Date('2021-03-03T12:00:00.000Z');
const guest = (n: number, status: GuestStatus): HostedGuest => ({ userId: `made-up-guest-${n}`, status, note: null });
const event = (over: Partial<HostedEvent> = {}): HostedEvent => ({ mode: 'rsvp', instant: AT, spots: 4, rsvpBy: CUTOFF, invite: INVITE, ...over });
const dbRow = (over: Partial<HostedEventDbRow> = {}): HostedEventDbRow => ({ id: EVENT_ID, routine_id: null, step_id: LINE_ID, occurrence_at: AT, mode: 'rsvp', spots: 4, rsvp_by: CUTOFF, invite: INVITE, ...over });
const bodyOf = (over: Record<string, unknown> = {}): Record<string, unknown> => ({ kind: 'routine', id: ROUTINE_ID, instant: AT.toISOString(), mode: 'open', ...over });

// ── H1 · THE MIGRATION ────────────────────────────────────────────────────────

test('H1 the migration: one new folder, the newest, after HOST-01’s; exactly the four ADD VALUE statements, in order, one to a line; no BEGIN, COMMIT, CREATE, UPDATE, DELETE or DROP; its header in the house form; HOST-01’s migration byte for byte as it was', () => {
  const dirs = readdirSync(resolve(process.cwd(), MIGRATIONS)).filter((d) => /^\d{14}_/.test(d)).sort();
  // PINS-01 (2026-12-20): its migration and the one before it, each by its place counted back from the newest — a snapshot of main; read by name
  assert.ok(dirs.includes(DIR), 'the migration exists');
  assert.equal(dirs[dirs.indexOf(DIR) - 1], HOST_01_DIR, 'after HOST-01’s');
  assert.deepEqual(dirs.filter((d) => /host_02/.test(d)), [DIR], 'one folder of its own');
  assert.deepEqual(readdirSync(resolve(process.cwd(), MIGRATIONS, DIR)), ['migration.sql'], 'the folder holds the one file');
  const sql = code(MIGRATION);
  const statements = sql.split(';').map(flat).filter(Boolean);
  assert.deepEqual(statements, FOUR.map((v) => `ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS '${v}'`), 'the four statements, in order, and no fifth');
  assert.deepEqual(sql.split('\n').map((l) => l.trim()).filter(Boolean), FOUR.map((v) => `ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS '${v}';`), 'one statement to a line, each closed');
  assert.equal(new Set(FOUR).size, 4);
  // Nothing else: no transaction of its own, no table, column or row touched, nothing dropped, no position named.
  assert.doesNotMatch(sql, /\b(BEGIN|COMMIT|ROLLBACK|CREATE|UPDATE|DELETE|INSERT|DROP|TRUNCATE|RENAME|TABLE|COLUMN|BEFORE|AFTER)\b/i, 'no BEGIN, no COMMIT, no CREATE, no UPDATE, no DELETE, no DROP');
  // The header, in the house form: what each value records and which route writes it, the two with no writer yet, nothing else changed, authored and not applied.
  const header = flat(comments(MIGRATION).replace(/^\s*--/gm, ''));
  assert.match(header, /^HOST-02 \(Alex, 2026-12-18\) — HOSTING'S AUDIT VOCABULARY: four values added to AuditActionType, and nothing else\./);
  assert.match(header, /operations_hosted_event_set an event set by its host — a new one, or a held one whose mode, spots, cutoff or invite changed: before → after\. Written by the hosted-events POST\./);
  assert.match(header, /operations_hosted_event_cleared an event cleared by its host — the event, and the guests' rows that went with it by their foreign key\. Written by the hosted-events DELETE\./);
  assert.match(header, /operations_event_guest_set a guest's own move on an event — in, applied, out\. NO WRITER YET: the guests' routes are not built\./);
  assert.match(header, /operations_event_guest_decided the host's answer to an application\. NO WRITER YET, for the same reason\./);
  assert.match(header, /No table, column or row is changed: four enum values, appended in the order below/);
  assert.match(header, /each idempotent \(IF NOT EXISTS\)\. No value is used in this file .* and the file opens and closes no transaction of its own\./);
  assert.match(header, /NO BACKFILL: no audit row is invented for the past\./);
  assert.match(header, /AUTHORED, NOT APPLIED: the production build applies it after the merge/);
  assert.match(header, /Once applied it is never edited or renamed\.$/);
  // Its own bytes, as authored — once applied it is never edited — and HOST-01's, unchanged.
  assert.equal(sha256(whole(MIGRATION)), 'd83acac8e2907ea5ac6f1047edafedc8856cc47d562813192f2173f24325833f');
  assert.equal(sha256(whole(`${MIGRATIONS}/${HOST_01_DIR}/migration.sql`)), 'e16b43390e23d15cbcafd524e762de0ec4bb8a4e7e6b8bc29f8a415dead5b7fe', 'HOST-01’s migration, byte for byte');
});

// ── H2 · THE SCHEMA AND THE CLIENT ────────────────────────────────────────────

/** Each new value's note, as its line says it. */
const NOTE_OF: Readonly<Record<(typeof FOUR)[number], string>> = {
  operations_hosted_event_set: "HOST-02 (Alex, 2026-12-18): a hosted event set (created or changed) by its host (the hosted-events POST), appended in ALTER TYPE order — migration 20261218130000_host_02_hosting_audit_types; in the audit-log route's operations_ list",
  operations_hosted_event_cleared: "HOST-02 (Alex, 2026-12-18): a hosted event cleared by its host (the hosted-events DELETE) — the same migration, in its order; in the audit-log route's operations_ list",
  operations_event_guest_set: "HOST-02 (Alex, 2026-12-18): a guest's own move on an event (in, applied, out) — the same migration, in its order; no writer until the guests' routes; in the audit-log route's operations_ list",
  operations_event_guest_decided: "HOST-02 (Alex, 2026-12-18): the host's answer to an application — the same migration, in its order; no writer until then; in the audit-log route's operations_ list",
};
/** LEDGER-03's note, as it stood on four comment lines above its two values — its words, kept. */
const LEDGER_03_NOTE = "LEDGER-03 (2026-10-19): a posting linked to / unlinked from a planned item by its owner (calendar/links route POST / DELETE), appended in the order ALTER TYPE ... ADD VALUE gives them — migration 20261019230000_ledger_03_planned_item_link_audit. Both are in the audit-log route's planned_item_ list.";

test('H2 the schema and the client: the four are the enum’s last four, in the migration’s order; :3151–:3158 hold LEDGER-03’s two values with its note beside them, SUMMARY-01’s and DAYS-01’s lines as they stood, then the four; :3159 the closing brace, :3160 the audit log’s model; 5,056 lines (WORKLOG-01a, 2026-12-21: 4,984 until the work log’s two models stood after the last); no line of :1–:4984 outside :3151–:3158 differs from main’s; the generated client holds each', () => {
  const lines = linesOf(SCHEMA);
  // ONELIST-01 (2026-12-22): the schema's whole length is no longer pinned here — a count of every line pins lines other steps wrote (PINS-01); this step's own lines stand checked below, each where it stood.
  assert.equal(lines[2975], 'enum AuditActionType {', ':2976 — the enum opens');
  assert.equal(lines[3158], '}', ':3159 — the enum closes where it did');
  assert.equal(lines[3159], 'model audit_log {', ':3160');
  // The values: the four last, in the migration's order, each once; before them the four that were last.
  const values = /enum AuditActionType \{([\s\S]*?)\n\}/.exec(code(SCHEMA))?.[1].split(/\s+/).filter(Boolean) ?? [];
  assert.deepEqual(values.slice(-4), [...FOUR], 'the enum’s last four, in ALTER TYPE order');
  assert.deepEqual(values.slice(-8, -4), ['planned_item_linked', 'planned_item_unlinked', 'operations_stop_summary_published', 'operations_stop_days_published'], 'after the four that were last');
  for (const v of FOUR) assert.equal(values.filter((x) => x === v).length, 1, `${v} once`);
  assert.equal(new Set(values).size, values.length, 'no value twice');
  // :3151–:3158, line for line.
  assert.equal(lines[3150], `  planned_item_linked // ${LEDGER_03_NOTE.slice(0, LEDGER_03_NOTE.indexOf(' ADD VALUE gives them'))}`, ':3151');
  assert.equal(lines[3151], `  planned_item_unlinked // ${LEDGER_03_NOTE.slice(LEDGER_03_NOTE.indexOf('ADD VALUE gives them'))}`, ':3152');
  assert.equal(`${lines[3150].split(' // ')[1]} ${lines[3151].split(' // ')[1]}`, LEDGER_03_NOTE, 'LEDGER-03’s note: its words kept, on its two values’ lines');
  assert.match(lines[3152], /^ {2}operations_stop_summary_published \/\/ SUMMARY-01 \(Alex, 2026-12-06\): /, ':3153');
  assert.equal(sha256(lines[3152]), 'ffe877c7a3295fec229787c34d08575cbc105d7ee3089352d77fe4f85bd34649', ':3153 — the line as it stood on :3157');
  assert.match(lines[3153], /^ {2}operations_stop_days_published \/\/ DAYS-01 \(Alex, 2026-12-07\): /, ':3154');
  assert.equal(sha256(lines[3153]), 'd61ac67b3fcb6e7d954fa158582030ccb06ac406de06c0b887baf3df116ae000', ':3154 — the line as it stood on :3158');
  FOUR.forEach((v, i) => assert.equal(lines[3154 + i], `  ${v} // ${NOTE_OF[v]}`, `:${3155 + i}`));
  // No line of :1–:4984 outside :3151–:3158 differs from main's (fb5783ad): the lines above them and the lines below them through :4984, byte for byte. WORKLOG-01a (2026-12-21): through :4984 — the work log's two models stand after it (:4985–:5056); "no line outside :3151–:3158", the lines below them to the file's end, until then.
  // STOPPAGE-01 (2026-12-21): :1–:3150's hash ('b83e022b…') goes — a region over :203, a line HOST-02 never made (PINS-01); :3159–:4984 below stays.
  assert.equal(sha256(`${lines.slice(3158, 4984).join('\n')}\n`), '9869690d006826cef0e833114e96f37b4211ae2fbc7bc9173c6a4c1fdc55ab87', ':3159–:4984 are main’s'); // WORKLOG-01a (2026-12-21): bounded to :3159–:4984, main's hash kept — `lines.slice(3158)`, to the file's end, until the work log's two models stood after it (:4985–:5056)
  // prisma generate ran: the client holds each.
  for (const v of FOUR) assert.equal(AuditActionType[v], v, `the client holds ${v}`);
  assert.deepEqual(Object.keys(AuditActionType).slice(-4), [...FOUR], 'the client’s last four');
});

// ── H3 · THE LIST ─────────────────────────────────────────────────────────────

test('H3 the list: the audit-log route’s operations_ list ends with the four, in the migration’s order, on the line of operations_routines_moved (:83) under a dated note; the list closes on :84; 195 lines', () => {
  assert.equal(linesOf(AUDIT_LOG).length, 195, 'the route keeps its lines');
  const src = code(AUDIT_LOG);
  const list = /\n {2}operations_: \[([\s\S]*?)\n {2}\],/.exec(src)?.[1] ?? assert.fail('the operations_ list');
  const values = [...list.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
  assert.deepEqual(values.slice(-5), ['operations_routines_moved', ...FOUR], 'the list ends with the four, after operations_routines_moved');
  for (const v of FOUR) assert.equal(values.filter((x) => x === v).length, 1, `${v} once`);
  for (const v of values) assert.ok(v.startsWith('operations_') && Object.keys(AuditActionType).includes(v), `${v} is an operations_ value of the enum`);
  const lines = codeLinesOf(AUDIT_LOG);
  assert.equal(lines[15], 'operations_: [', ':16 — the list opens');
  assert.equal(lines[82], `'operations_routines_moved', ${FOUR.map((v) => `'${v}'`).join(', ')},`, ':83 — the four, on the line of operations_routines_moved');
  assert.equal(lines[83], '],', ':84 — the list closes where it did');
  assert.match(lines[136], /^const targetTable = searchParams\.get\('target_table'\);$/, ':137 did not move');
  assert.match(flat(comments(AUDIT_LOG).split('\n')[82]), /^\/\/ HOST-02 \(2026-12-18\): hosting's four, in the migration's order, on this line so no line below it moves — a hosted event set and cleared by its host \(the hosted-events POST and DELETE\), then the two the guests' routes will write: a guest's own move, and the host's answer to an application$/);
  // No other family of the map names them.
  for (const v of FOUR) assert.equal(count(src, `'${v}'`), 1, `${v} in one list`);
});

// ── H4 · THE RULES ────────────────────────────────────────────────────────────

test('H4 the rules — hostAddressOf: the address alone, each refusal with its field, and it asks no clock; hostInput reads its address through it, one reading', () => {
  // Not an object: the body's words, naming kind.
  for (const bad of [null, undefined, 'kite', 7, true, [], [bodyOf()]]) assert.deepEqual(hostAddressOf(bad), { ok: false, field: 'kind', message: HOST_BODY_WORDS }, `the body ${JSON.stringify(bad)}`);
  // kind, then id, then instant — the first bad one named.
  for (const kind of [undefined, null, '', 'project_task', 'ROUTINE', 7]) assert.deepEqual(hostAddressOf(bodyOf({ kind })), { ok: false, field: 'kind', message: HOST_KIND_WORDS }, `kind ${JSON.stringify(kind)}`);
  assert.equal(HOST_KIND_WORDS, 'kind must be one of routine_line, routine');
  for (const id of [undefined, null, '', 7, {}]) assert.deepEqual(hostAddressOf(bodyOf({ id })), { ok: false, field: 'id', message: HOST_ID_WORDS }, `id ${JSON.stringify(id)}`);
  for (const instant of [undefined, null, 'soon', '2031-05-06', 7]) assert.deepEqual(hostAddressOf(bodyOf({ instant })), { ok: false, field: 'instant', message: notInstantWords('instant', instant) }, `instant ${JSON.stringify(instant)}`);
  assert.deepEqual(hostAddressOf({ kind: 'nowhere', id: '', instant: 'soon' }), { ok: false, field: 'kind', message: HOST_KIND_WORDS }, 'the first bad field is the one named');
  assert.deepEqual(hostAddressOf({ kind: 'routine', id: '', instant: 'soon' }), { ok: false, field: 'id', message: HOST_ID_WORDS });
  // An address: the kind, the id as given, the instant as a Date — whatever else the body holds.
  assert.deepEqual(hostAddressOf(bodyOf()), { ok: true, kind: 'routine', id: ROUTINE_ID, instant: AT });
  assert.deepEqual(hostAddressOf({ kind: 'routine_line', id: LINE_ID, instant: '2031-05-06T20:00:00.000+02:00', mode: 'no such mode', spots: -3 }), { ok: true, kind: 'routine_line', id: LINE_ID, instant: AT }, 'the address alone — nothing else of the body is read');
  assert.deepEqual(hostAddressOf({ kind: 'routine', id: 'not-a-uuid', instant: AT.toISOString() }), { ok: true, kind: 'routine', id: 'not-a-uuid', instant: AT }, 'a route answers 404 for an id that is no UUID — not this rule');
  // It asks no clock: one argument, and an instant that has passed is an address still (a clear reads one).
  assert.equal(hostAddressOf.length, 1);
  assert.deepEqual(hostAddressOf(bodyOf({ instant: PASSED.toISOString() })), { ok: true, kind: 'routine', id: ROUTINE_ID, instant: PASSED });
  assert.deepEqual(hostInput(bodyOf({ instant: PASSED.toISOString() }), NOW), { ok: false, field: 'instant', message: `instant ${PASSED.toISOString()} is not after now — an event that has started is not opened` }, 'hostInput asks it, of an event being set');
  // hostInput reads its address THROUGH it: the same refusal, object for object, and no second reading in its own lines.
  for (const bad of [null, [], bodyOf({ kind: 'project_task' }), bodyOf({ id: '' }), bodyOf({ instant: 'soon' })]) assert.deepEqual(hostInput(bad, NOW), hostAddressOf(bad), `hostInput refuses ${JSON.stringify(bad)} as hostAddressOf does`);
  const input = functionBody(code(RULES), 'hostInput') ?? assert.fail('hostInput is exported');
  inOrder(flat(input), ['const address = hostAddressOf(body);', 'if (!address.ok) return address;', 'const { kind, id, instant } = address;', 'if (instant.getTime() <= now.getTime()) return refuse('], 'hostInput');
  assert.doesNotMatch(input, /isKind\(|instantOf\(b\.instant\)|HOST_BODY_WORDS|HOST_KIND_WORDS|HOST_ID_WORDS/, 'one reading of the address — hostAddressOf’s');
  const address = functionBody(code(RULES), 'hostAddressOf') ?? assert.fail('hostAddressOf is exported');
  assert.doesNotMatch(address, /\bnow\b|getTime/, 'the address asks no clock');
});

test('H4 the rules — hostInput’s third argument: a held cutoff that has passed is kept, any other passed cutoff is refused, and two arguments read as before', () => {
  const asked = (rsvpBy: Date): Record<string, unknown> => bodyOf({ mode: 'rsvp', rsvp_by: rsvpBy.toISOString() });
  // The held event's own cutoff, though it has passed: kept as it stands — it is not being set.
  const kept = hostInput(asked(PASSED), NOW, { rsvpBy: PASSED });
  assert.deepEqual(kept, { ok: true, value: { kind: 'routine', id: ROUTINE_ID, instant: AT, mode: 'rsvp', spots: null, rsvpBy: PASSED, invite: null } });
  assert.deepEqual(hostInput(asked(PASSED), NOW, { rsvpBy: new Date(PASSED.getTime()) }), kept, 'the same instant — not the same object');
  // Any other passed cutoff: refused, as before.
  assert.deepEqual(hostInput(asked(OTHER_PASSED), NOW, { rsvpBy: PASSED }), { ok: false, field: 'rsvp_by', message: cutoffPassedWords(OTHER_PASSED) }, 'another passed cutoff is being set — refused');
  assert.deepEqual(hostInput(asked(PASSED), NOW, { rsvpBy: null }), { ok: false, field: 'rsvp_by', message: cutoffPassedWords(PASSED) }, 'the held event has no cutoff — refused');
  assert.deepEqual(hostInput(asked(PASSED), NOW, null), { ok: false, field: 'rsvp_by', message: cutoffPassedWords(PASSED) }, 'no held event — refused');
  assert.deepEqual(hostInput(asked(NOW), NOW, { rsvpBy: PASSED }), { ok: false, field: 'rsvp_by', message: cutoffPassedWords(NOW) }, 'at now is not after now');
  // The rule after it stands for a kept cutoff too: never after the event's instant.
  const late = new Date(AT.getTime() + 60_000);
  assert.deepEqual(hostInput(asked(late), NOW, { rsvpBy: late }), { ok: false, field: 'rsvp_by', message: cutoffAfterStartWords(late, AT) });
  // A cutoff still ahead reads the same with any held event.
  for (const held of [null, { rsvpBy: null }, { rsvpBy: PASSED }, { rsvpBy: CUTOFF }]) assert.deepEqual(hostInput(asked(CUTOFF), NOW, held), { ok: true, value: { kind: 'routine', id: ROUTINE_ID, instant: AT, mode: 'rsvp', spots: null, rsvpBy: CUTOFF, invite: null } });
  // Two arguments read exactly as they did: the third defaults to none.
  assert.equal(hostInput.length, 2, 'the third argument has a default');
  const bodies = [bodyOf(), bodyOf({ mode: 'idea', invite: `  ${INVITE}  ` }), asked(CUTOFF), asked(PASSED), asked(OTHER_PASSED), bodyOf({ mode: 'rsvp' }), bodyOf({ mode: 'apply', spots: 3 }), bodyOf({ mode: 'open', spots: 3 }), bodyOf({ mode: 'party' }), bodyOf({ spots: 0, mode: 'rsvp' }), null];
  for (const b of bodies) assert.deepEqual(hostInput(b, NOW), hostInput(b, NOW, null), `two arguments: ${JSON.stringify(b)}`);
  assert.deepEqual(hostInput(asked(PASSED), NOW), { ok: false, field: 'rsvp_by', message: `rsvp_by ${PASSED.toISOString()} is not after now` });
  assert.deepEqual(hostInput(bodyOf({ mode: 'party' }), NOW), { ok: false, field: 'mode', message: HOST_MODE_WORDS });
  // The one rule, where it stands.
  const input = flat(functionBody(code(RULES), 'hostInput') ?? assert.fail('hostInput is exported'));
  inOrder(input, ['const kept = held !== null && held.rsvpBy !== null && held.rsvpBy.getTime() === rsvpBy.getTime();', "if (!kept && rsvpBy.getTime() <= now.getTime()) return refuse('rsvp_by', cutoffPassedWords(rsvpBy));", "if (rsvpBy.getTime() > instant.getTime()) return refuse('rsvp_by', cutoffAfterStartWords(rsvpBy, instant));"], 'the cutoff');
  assert.equal(count(input, 'held'), 4, 'held is read by the one rule alone — its parameter and that line');
});

test('H4 the rules — hostChangeOf: new, the same again, a mode changed with nobody standing, with one standing and with three, spots below those going and at them; a row read (hostedEventRowOf, hostedEventOf, hostedGuestOf), an impossible one thrown by name; HostRefused and the route’s words; the header re-said', () => {
  // A new event: changed.
  assert.deepEqual(hostChangeOf(null, [], event()), { ok: true, changed: true });
  // The same mode, spots, cutoff (the same instant, or both none) and invite: not changed — whoever stands on it.
  const everyone = [guest(1, 'in'), guest(2, 'applied'), guest(3, 'accepted'), guest(4, 'declined'), guest(5, 'out')];
  assert.deepEqual(hostChangeOf(event(), everyone, event({ rsvpBy: new Date(CUTOFF.getTime()) })), { ok: true, changed: false }, 'the same instant, another object');
  assert.deepEqual(hostChangeOf(event({ rsvpBy: null, invite: null }), everyone, event({ rsvpBy: null, invite: null })), { ok: true, changed: false }, 'both none');
  // Each of the four, changed alone, with nobody on the event: changed.
  for (const next of [event({ mode: 'apply' }), event({ spots: 5 }), event({ spots: null }), event({ rsvpBy: AT }), event({ rsvpBy: null }), event({ invite: 'Another made-up line' }), event({ invite: null })]) {
    assert.deepEqual(hostChangeOf(event(), [], next), { ok: true, changed: true }, JSON.stringify(next));
  }
  // A mode changed with nobody standing — one the host declined and one who left do not stand: changed.
  assert.deepEqual(hostChangeOf(event(), [guest(4, 'declined'), guest(5, 'out')], event({ mode: 'apply' })), { ok: true, changed: true });
  // With one standing, and with three: refused, naming mode — in the held mode's word.
  assert.deepEqual(hostChangeOf(event(), [guest(1, 'in'), guest(5, 'out')], event({ mode: 'apply' })), { ok: false, field: 'mode', words: '1 guest stands on this event — it stays RSVP while they do' });
  assert.deepEqual(hostChangeOf(event({ mode: 'apply' }), [guest(2, 'applied')], event({ mode: 'open', spots: null, rsvpBy: null })), { ok: false, field: 'mode', words: '1 guest stands on this event — it stays Apply while they do' }, 'one who applied stands');
  assert.deepEqual(hostChangeOf(event(), everyone, event({ mode: 'apply' })), { ok: false, field: 'mode', words: '3 guests stand on this event — it stays RSVP while they do' });
  assert.equal(modeHeldWords('idea', 1), '1 guest stands on this event — it stays Idea while they do');
  assert.equal(modeHeldWords('open', 2), '2 guests stand on this event — it stays Open while they do');
  // Spots below those going (in and accepted — one who applied is not going yet): refused, naming spots; at them: changed.
  assert.equal(goingOf(everyone), 2);
  assert.deepEqual(hostChangeOf(event(), everyone, event({ spots: 1 })), { ok: false, field: 'spots', words: 'spots cannot go below the 2 going' });
  assert.equal(spotsBelowGoingWords(7), 'spots cannot go below the 7 going');
  assert.deepEqual(hostChangeOf(event(), everyone, event({ spots: 2 })), { ok: true, changed: true }, 'at those going');
  assert.deepEqual(hostChangeOf(event(), everyone, event({ spots: null })), { ok: true, changed: true }, 'no number said');
  assert.deepEqual(hostChangeOf(event(), everyone, event({ invite: null })), { ok: true, changed: true }, 'spots unchanged and above those going');
  // In this order: the mode first.
  assert.deepEqual(hostChangeOf(event(), everyone, event({ mode: 'apply', spots: 1 })), { ok: false, field: 'mode', words: modeHeldWords('rsvp', 3) });

  // A line's row and a routine's — the kind by the plan column it names, and the route's two columns back by planOf.
  const line = hostedEventRowOf(dbRow());
  assert.deepEqual(line, { id: EVENT_ID, kind: 'routine_line', target_id: LINE_ID, occurrence_at: AT.toISOString(), mode: 'rsvp', spots: 4, rsvp_by: CUTOFF.toISOString(), invite: INVITE } satisfies HostedEventRow);
  const routine = hostedEventRowOf(dbRow({ routine_id: ROUTINE_ID, step_id: null, mode: 'open', spots: null, rsvp_by: null, invite: null }));
  assert.deepEqual(routine, { id: EVENT_ID, kind: 'routine', target_id: ROUTINE_ID, occurrence_at: AT.toISOString(), mode: 'open', spots: null, rsvp_by: null, invite: null } satisfies HostedEventRow);
  assert.deepEqual([...STOP_KINDS], ['routine_line', 'routine'], 'the stop record’s two kinds, in the order the rules read them');
  assert.deepEqual(planOf(line.kind, line.target_id), { routine_id: null, step_id: LINE_ID }, 'planOf gives the line’s row back its column');
  assert.deepEqual(planOf(routine.kind, routine.target_id), { routine_id: ROUTINE_ID, step_id: null }, 'and the routine’s');
  const read = hostedEventOf(dbRow());
  assert.deepEqual(read, { mode: 'rsvp', instant: AT, spots: 4, rsvpBy: CUTOFF, invite: INVITE } satisfies HostedEvent);
  assert.deepEqual(hostChangeOf(read, [], event()), { ok: true, changed: false }, 'a row read is the event the rules compare');
  for (const mode of HOST_MODES) assert.equal(hostedEventRowOf(dbRow({ mode })).mode, mode);
  // An impossible row is the database's error, thrown by name — never read as something else.
  for (const rowOf of [hostedEventRowOf, hostedEventOf]) {
    assert.throws(() => rowOf(dbRow({ step_id: null })), { message: `hostedEvents: row ${EVENT_ID} names no plan — the migration's CHECK holds exactly one` });
    assert.throws(() => rowOf(dbRow({ routine_id: ROUTINE_ID })), { message: `hostedEvents: row ${EVENT_ID} names two plans — the migration's CHECK holds exactly one` });
    assert.throws(() => rowOf(dbRow({ mode: 'party' })), { message: `hostedEvents: row ${EVENT_ID} has mode "party" — not one of idea, open, rsvp, apply` });
  }
  // A guest's row; a status outside the five thrown by name.
  for (const status of GUEST_STATUSES) assert.deepEqual(hostedGuestOf({ id: 'made-up-row', user_id: 'made-up-guest-1', status, note: null }), { userId: 'made-up-guest-1', status, note: null });
  assert.deepEqual(hostedGuestOf({ id: 'made-up-row', user_id: 'made-up-guest-2', status: 'applied', note: 'A made-up note' }), { userId: 'made-up-guest-2', status: 'applied', note: 'A made-up note' });
  assert.throws(() => hostedGuestOf({ id: 'made-up-row', user_id: 'made-up-guest-1', status: 'maybe', note: null }), { message: 'hostedEvents: guest row made-up-row has status "maybe" — not one of in, applied, accepted, declined, out' });

  // The refusal a route throws inside its transaction, and the route's words.
  const refused = new HostRefused(409, 'spots', 'made-up words');
  assert.ok(refused instanceof Error && refused.name === 'HostRefused' && refused.status === 409 && refused.field === 'spots' && refused.words === 'made-up words' && refused.message === 'made-up words');
  assert.equal(HOST_LINES_WORDS, 'the routine has lines — host a line, not the routine');
  assert.equal(HOST_ALL_DAY_WORDS, 'the routine is all day — a charge on a date, not a stop: it hosts no event');
  assert.equal(hostPersonalWords(BOOK_WORDS.personal), 'only a Personal row is hosted');
  assert.equal(HOST_RACE_WORDS(AT.toISOString()), 'an event at 2031-05-06T18:00:00.000Z was written moments ago — read the sheet again');
  assert.equal(NO_EVENT_WORDS, 'no hosted event at this address');

  // The header re-said: a route reads these rules now, no page draws them yet — and the heads are the Time sheet's to draw, in the step after this one. // HOST-03 (2026-12-18): re-said again — the Time sheet draws the four heads and sets and clears an event from its row; the header's HOST-03 sentence and HOST_HEADS' note say so, and the two pins below read them
  const notes = flat(comments(RULES).replace(/^\s*\/?\*+\/?/gm, ''));
  assert.match(notes, /HOST-02 \(Alex, 2026-12-18\): a route reads these rules now\. The hosted-events route \(src\/app\/api\/operations\/hosted-events\/route\.ts\) sets an event and clears one by them/);
  assert.match(notes, /keep an event with its row, each refusal in the words below\. Until HOST-02 no route read them: HOST-01 was the storage and the rules alone\. HOST-03 \(Alex, 2026-12-18\): the Time sheet draws the four heads and sets and clears an event from its row \(ledger\.ts and ledgerWrites\.ts\); no page drew them until then\./); // HOST-03 (2026-12-18): the header says what is drawn now — `…in the words below\. No page draws them yet\.` until then
  assert.deepEqual([count(notes, 'the Time sheet draws them, since HOST-03'), count(notes, 'the Time sheet draws them (HOST-03, 2026-12-18: ledger.ts spreads them into its heads, after WHY; HOST-02 drew none)'), count(notes, 'in the step after this one')], [1, 1, 0], 'the header and HOST_HEADS’ note, each re-said'); // HOST-03 (2026-12-18): the step after HOST-02 is this one — the header says 'since HOST-03' and HOST_HEADS' note names where they are drawn; count(notes, 'the Time sheet draws them, in the step after this one') === 2 until then
  assert.doesNotMatch(notes, /HOST-02 draws them|No route reads them/, 'the two sentences HOST-01 wrote, re-said');
  assert.match(notes, /hostAddressOf/);
});

// ── THE ROUTE, RUN — its own code over hand-made rows ─────────────────────────

type Row = Record<string, unknown>;
type EventRow = Row & { guests: Row[] };
interface Answer {
  readonly status: number;
  readonly body: Row;
  /** What the route's failure answer was handed — its raw error, kept here so a test can say it. */
  readonly thrown?: unknown;
}
interface World {
  /** What the verified cookie says: an email, or none. */
  email: string | null;
  users: Row[];
  routines: Row[];
  steps: Row[];
  entities: Row[];
  events: EventRow[];
  /** A second create that meets the table's unique index. */
  race: boolean;
  /** Every call the route made, in order. */
  calls: string[];
  /** Every `where` it handed Prisma, by call. */
  wheres: { readonly call: string; readonly where: Row }[];
  audits: Row[];
}
interface Args {
  readonly where: Row;
  readonly data: Row;
  readonly include?: Row;
}
const PERSONAL = 'made-up-book-personal';
const BUSINESS = 'made-up-book-business';
const OTHERS_BOOK = 'made-up-book-of-another';
const RULE = 'FREQ=DAILY;BYHOUR=18;BYMINUTE=0;BYSECOND=0';
const routineRow = (over: Row = {}): Row => ({ id: ROUTINE_ID, user_id: HOST_ID, name: NAME, timezone: 'UTC', schedule_rrule: RULE, start_date: new Date('2019-01-01T00:00:00.000Z'), end_date: null, removed_days: [], is_active: true, role: 'none', entity_id: PERSONAL, ...over });
const lineRow = (over: Row = {}): Row => ({ id: LINE_ID, routine_id: ROUTINE_ID, is_active: true, ...over });
const eventRow = (over: Row = {}): EventRow => ({ id: EVENT_ID, user_id: HOST_ID, routine_id: ROUTINE_ID, step_id: null, occurrence_at: AT, mode: 'open', spots: null, rsvp_by: null, invite: null, guests: [], ...over }) as EventRow;
const guestRow = (n: number, status: GuestStatus, over: Row = {}): Row => ({ id: `made-up-guest-row-${n}`, event_id: EVENT_ID, user_id: `made-up-guest-${n}`, status, note: null, decided_at: null, created_at: new Date('2031-04-02T08:00:00.000Z'), updated_at: new Date('2031-04-03T08:00:00.000Z'), ...over });
const worldOf = (over: Partial<World> = {}): World => ({
  email: HOST_EMAIL,
  users: [{ id: HOST_ID, email: HOST_EMAIL }, { id: OTHER_ID, email: 'other-02@made-up.example' }],
  routines: [routineRow()],
  steps: [],
  entities: [{ id: PERSONAL, userId: HOST_ID, entity_type: 'personal' }, { id: BUSINESS, userId: HOST_ID, entity_type: 'sole_prop' }, { id: OTHERS_BOOK, userId: OTHER_ID, entity_type: 'personal' }],
  events: [],
  race: false,
  calls: [],
  wheres: [],
  audits: [],
  ...over,
});

/** The route's two handlers, built from its own code — every module it imports handed in, and no other. */
function routeOver(world: World): { readonly POST: (request: unknown) => Promise<Answer>; readonly DELETE: (request: unknown) => Promise<Answer> } {
  const same = (a: unknown, b: unknown): boolean => (a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b);
  /** A row holds a `where` when every column it names is the row's — a `where` that names fewer columns finds more rows, as the database would. */
  const holds = (row: Row, where: Row): boolean => Object.entries(where).every(([k, v]) => same(row[k], v));
  const note = (call: string, where: Row): void => {
    world.calls.push(call);
    world.wheres.push({ call, where });
  };
  const eventsOf = (store: { events: EventRow[] }) => ({
    findFirst: async ({ where, include }: Args): Promise<EventRow | null> => {
      note('events.findFirst', where);
      assert.deepEqual(include, { guests: true }, 'the event is read with its guests');
      return store.events.find((e) => holds(e, where)) ?? null;
    },
    update: async ({ where, data }: Args): Promise<EventRow> => {
      note('events.update', where);
      const held = store.events.find((e) => holds(e, where)) ?? assert.fail('the row the route updates is there');
      return Object.assign(held, data);
    },
    create: async ({ data }: Args): Promise<EventRow> => {
      world.calls.push('events.create');
      if (world.race) throw new Prisma.PrismaClientKnownRequestError('a made-up unique violation', { code: 'P2002', clientVersion: 'made-up' });
      const made = { id: NEW_EVENT_ID, ...data, guests: [] } as EventRow;
      store.events.push(made);
      return made;
    },
    delete: async ({ where }: Args): Promise<EventRow> => {
      note('events.delete', where);
      const at = store.events.findIndex((e) => holds(e, where));
      assert.ok(at >= 0, 'the row the route deletes is there');
      return store.events.splice(at, 1)[0];
    },
  });
  const prisma = {
    users: {
      findFirst: async ({ where }: Args): Promise<Row | null> => {
        world.calls.push('users.findFirst');
        const email = where.email as string; // LOOKUP-EXACT-01 (2026-12-24): the stand-in finds the row whose email IS the address handed in (read as { equals, mode } and matched in any case until then)
        assert.equal(typeof email, 'string');
        return world.users.find((u) => u.email === email) ?? null;
      },
    },
    operations_routine_steps: {
      findFirst: async ({ where }: Args): Promise<Row | null> => {
        note('steps.findFirst', where);
        const step = world.steps.find((s) => s.id === where.id);
        const routine = step === undefined ? undefined : world.routines.find((r) => r.id === step.routine_id && holds(r, (where.routine ?? {}) as Row));
        return step === undefined || routine === undefined ? null : { ...step, routine };
      },
    },
    operations_routines: {
      findFirst: async ({ where }: Args): Promise<Row | null> => {
        note('routines.findFirst', where);
        const routine = world.routines.find((r) => holds(r, where));
        return routine === undefined ? null : { ...routine, steps: world.steps.filter((s) => s.routine_id === routine.id && s.is_active === true).slice(0, 1).map((s) => ({ id: s.id })) };
      },
    },
    entities: {
      findFirst: async ({ where }: Args): Promise<Row | null> => {
        note('entities.findFirst', where);
        return world.entities.find((e) => holds(e, where)) ?? null;
      },
    },
    /** One transaction: what it writes stands only when it returns — a throw leaves every row as it was. */
    $transaction: async (run: (tx: unknown) => Promise<unknown>): Promise<unknown> => {
      world.calls.push('begin');
      const staged = { events: world.events.map((e) => ({ ...e, guests: e.guests.map((g) => ({ ...g })) })) };
      const out = await run({ operations_hosted_events: eventsOf(staged) });
      world.events = staged.events;
      world.calls.push('commit');
      return out;
    },
  };
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: Row, init?: { status?: number }): Answer => ({ status: init?.status ?? 200, body }) } };
      case '@prisma/client': return { Prisma };
      case '@/lib/http/failClosedResponse': return { failClosedResponse: (label: string, message: string, error: unknown): Answer => ({ status: 500, body: { error: message, label }, thrown: error }) };
      case '@/lib/prisma': return { prisma };
      case '@/lib/cookie-auth': return { getVerifiedEmail: async (): Promise<string | null> => { world.calls.push('getVerifiedEmail'); return world.email; } };
      case '@/lib/audit/writeAuditLog': return { writeAuditLog: async (entry: Row): Promise<void> => { world.calls.push('audit'); world.audits.push(entry); } };
      case '@/lib/operations/hostedEvents': return hostedRules;
      case '@/lib/operations/ledger': return { BOOK_WORDS };
      case '@/lib/operations/parseUuid': return { isValidUuid };
      case '@/lib/operations/routineCompletion': return { lockRoutine: async (_tx: unknown, routineId: string, userId: string): Promise<void> => { world.calls.push(`lock ${routineId} for ${userId}`); } };
      case '@/lib/operations/routineDay': return routineDayRules;
      case '@/lib/operations/stopRecord': return stopRecord;
      case '@/lib/operations/stopRole': return stopRole;
      case '@/lib/time': return timeRules;
      default: throw new Error(`host02: the route imports ${name} — not one of the fourteen it is handed`);
    }
  };
  const js = ts.transpileModule(code(ROUTE), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  assert.deepEqual(Object.keys(exported).filter((k) => k !== '__esModule').sort(), ['DELETE', 'POST'], 'the route exports its two handlers and nothing else');
  return exported as { POST: (request: unknown) => Promise<Answer>; DELETE: (request: unknown) => Promise<Answer> };
}
/** Every query the route made named the caller: user_id on the event, the plan by its owner, the book by its user. */
function allByTheCaller(world: World): void {
  for (const { call, where } of world.wheres) {
    if (call.startsWith('events.') || call === 'routines.findFirst') assert.equal(where.user_id, HOST_ID, `${call} names the caller: ${JSON.stringify(where)}`);
    else if (call === 'steps.findFirst') assert.deepEqual(where.routine, { user_id: HOST_ID }, `${call} reads the line by its routine’s owner`);
    else if (call === 'entities.findFirst') assert.equal(where.userId, HOST_ID, `${call} names the caller`);
    else assert.fail(`a query the run does not know: ${call}`);
  }
}
const NOT_JSON = Symbol('a body that is not JSON');
async function post(world: World, body: unknown): Promise<Answer> {
  const answer = await routeOver(world).POST({ json: async (): Promise<unknown> => { world.calls.push('body'); if (body === NOT_JSON) throw new SyntaxError('made-up: not JSON'); return body; } });
  allByTheCaller(world);
  return answer;
}
async function clear(world: World, query: Record<string, string>): Promise<Answer> {
  const answer = await routeOver(world).DELETE({ nextUrl: { searchParams: new URLSearchParams(query) } });
  allByTheCaller(world);
  return answer;
}
const answerOf = (a: Answer): { status: number; body: Row } => {
  assert.equal(a.thrown, undefined, `the route threw: ${a.thrown instanceof Error ? a.thrown.message : String(a.thrown)}`);
  return { status: a.status, body: a.body };
};
const GATE = ['getVerifiedEmail', 'users.findFirst'];
const LOCK = `lock ${ROUTINE_ID} for ${HOST_ID}`;
const NOT_FOUND = { status: 404, body: { error: 'Not found' } };
/** The made-up routine's event, as the route answers it. */
const answered = (over: Partial<HostedEventRow> = {}): HostedEventRow => ({ id: NEW_EVENT_ID, kind: 'routine', target_id: ROUTINE_ID, occurrence_at: AT.toISOString(), mode: 'open', spots: null, rsvp_by: null, invite: null, ...over });

// ── H5 · THE POST ─────────────────────────────────────────────────────────────

/** The route's imports, in its order — fourteen, and no fetch among them. */
const ROUTE_IMPORTS = ['next/server', '@prisma/client', '@/lib/http/failClosedResponse', '@/lib/prisma', '@/lib/cookie-auth', '@/lib/audit/writeAuditLog', '@/lib/operations/hostedEvents', '@/lib/operations/ledger', '@/lib/operations/parseUuid', '@/lib/operations/routineCompletion', '@/lib/operations/routineDay', '@/lib/operations/stopRecord', '@/lib/operations/stopRole', '@/lib/time'];
const GATE_LINES = [
  'const userEmail = await getVerifiedEmail();',
  "if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });",
  "const user = await prisma.users.findFirst({ where: { email: userEmail } });", // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
  "if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });",
];
const HELD_READ = 'const held = await tx.operations_hosted_events.findFirst({ where: { user_id: user.id, routine_id: plan.routine_id, step_id: plan.step_id, occurrence_at: address.instant }, include: { guests: true } });';
const queriesOf = (handler: string): string[] => [...handler.matchAll(/\b(?:prisma|tx)\.\w+\.\w+\(/g)].map((m) => m[0]);

test('H5 the POST, by content and in order: the gate before any read; the address; the UUID; the plan by its owner; the three plan refusals; the role; the book by id and userId, its type against BOOK_WORDS’ keys; routineDay; the lock; the held event by user_id; hostInput with the held; hostChangeOf; the write; P2002; the audit after the commit; the three answers', () => {
  const route = code(ROUTE);
  assert.deepEqual([...route.matchAll(/^export (?:async )?(?:function|const) (\w+)/gm)].map((m) => m[1]), ['POST', 'DELETE'], 'two handlers, nothing else exported');
  assert.deepEqual([...route.matchAll(/from '([^']+)';/g)].map((m) => m[1]), ROUTE_IMPORTS, 'its imports');
  assert.doesNotMatch(route, /\bfetch\(|process\.env|\$queryRaw|\$executeRaw/, 'no fetch, no paid call, no raw SQL');
  assert.match(route, /\nconst PERSONAL_BOOK: keyof typeof BOOK_WORDS = 'personal';\n/, 'the one book whose rows are hosted — typed against BOOK_WORDS’ own keys');
  assert.equal(BOOK_WORDS.personal, 'Personal');
  const handler = flat(functionBody(route, 'POST') ?? assert.fail('POST is exported'));
  inOrder(handler, [
    // (a) the caller first
    ...GATE_LINES,
    // (b) the body
    'raw = await request.json();',
    "return NextResponse.json({ error: 'Validation', field: 'kind', message: BODY_NOT_JSON_WORDS }, { status: 400 });",
    'const now = new Date();',
    // (c) the address, (d) the UUID
    'const address = hostAddressOf(raw);',
    "if (!address.ok) return NextResponse.json({ error: 'Validation', field: address.field, message: address.message }, { status: 400 });",
    "if (!isValidUuid(address.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
    // (e) the plan by its owner, and its three refusals
    "if (address.kind === 'routine_line') {",
    'const step = await prisma.operations_routine_steps.findFirst({ where: { id: address.id, routine: { user_id: user.id } },',
    "if (!step) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
    "if (!step.is_active) return NextResponse.json({ error: 'Validation', field: 'id', message: ARCHIVED_LINE_WORDS }, { status: 400 });",
    'const r = await prisma.operations_routines.findFirst({ where: { id: address.id, user_id: user.id },',
    "if (!r) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
    "if (r.steps.length > 0) return NextResponse.json({ error: 'Validation', field: 'id', message: HOST_LINES_WORDS }, { status: 400 });",
    "if (!routine.is_active) return NextResponse.json({ error: 'Validation', field: 'id', message: INACTIVE_ROUTINE_WORDS }, { status: 400 });",
    // (f) the role
    'if (!isStopRole(routine.role)) throw new Error(`hosted-events POST: routine ${routine.id} carries role ${JSON.stringify(routine.role)} — not one of the six`);',
    "if (!isStop(routine.role)) return NextResponse.json({ error: 'Validation', field: 'id', message: HOST_ALL_DAY_WORDS }, { status: 400 });",
    // (g) the book
    'const book = await prisma.entities.findFirst({ where: { id: routine.entity_id, userId: user.id }, select: { entity_type: true } });',
    "if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
    "if (book.entity_type !== PERSONAL_BOOK) return NextResponse.json({ error: 'Validation', field: 'id', message: hostPersonalWords(BOOK_WORDS.personal) }, { status: 400 });",
    // (h) the instant is the routine's stop on its day
    'const instant = address.instant.toISOString();',
    'localDay = instantToZoned(address.instant, routine.timezone).date;',
    "return NextResponse.json({ error: 'Validation', field: 'instant', message: refusedWords('timezone not recognised', `${JSON.stringify(routine.timezone)}: ${messageOf(error)}`) }, { status: 400 });",
    'const that = routineDay(routine, localDay, now);',
    "if (that.kind === 'refused') return NextResponse.json({ error: 'Validation', field: 'instant', message: refusedWords(that.reason, that.detail) }, { status: 400 });",
    "if (that.kind === 'none') return NextResponse.json({ error: 'Validation', field: 'instant', message: noStopWords(instant, localDay, null) }, { status: 400 });",
    'if (that.expectedAt.getTime() !== address.instant.getTime()) {',
    "return NextResponse.json({ error: 'Validation', field: 'instant', message: noStopWords(instant, localDay, that.expectedAt.toISOString()) }, { status: 400 });",
    // (i) one transaction: the lock, the held event, the one rule, the change, the write
    'const plan = planOf(address.kind, address.id);',
    'written = await prisma.$transaction(async (tx) => {',
    'await lockRoutine(tx, routine.id, user.id);',
    HELD_READ,
    'const heldEvent = held === null ? null : hostedEventOf(held);',
    'const read = hostInput(raw, now, heldEvent);',
    'if (!read.ok) throw new HostRefused(400, read.field, read.message);',
    'const change = hostChangeOf(heldEvent, held === null ? [] : held.guests.map(hostedGuestOf), v);',
    'if (!change.ok) throw new HostRefused(409, change.field, change.words);',
    'const before = held === null ? null : hostedEventRowOf(held);',
    'if (before !== null && !change.changed) return { same: before };',
    'const data = { mode: v.mode, spots: v.spots, rsvp_by: v.rsvpBy, invite: v.invite };',
    '? await tx.operations_hosted_events.update({ where: { id: held.id, user_id: user.id }, data })',
    ': await tx.operations_hosted_events.create({ data: { user_id: user.id, routine_id: plan.routine_id, step_id: plan.step_id, occurrence_at: address.instant, ...data } }));',
    'return { before, after }; });',
    "if (error instanceof HostRefused) return NextResponse.json({ error: error.status === 409 ? 'Conflict' : 'Validation', field: error.field, message: error.words }, { status: error.status });",
    "if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {",
    "return NextResponse.json({ error: 'Conflict', message: HOST_RACE_WORDS(instant) }, { status: 409 });",
    'throw error;',
    // (j) the same values again — nothing written, nothing audited
    "if ('same' in written) return NextResponse.json({ event: written.same, changed: false });",
    // (k) audited after the commit
    'await writeAuditLog({',
    "actor: { user_id: user.id, email: userEmail, type: 'human_user' },",
    "action: { type: 'operations_hosted_event_set', description: `${before === null ? 'Set' : 'Changed'} a hosted event: ${routine.name}, ${after.kind} ${after.target_id} at ${after.occurrence_at} — ${HOST_WORDS[after.mode]}` },",
    "target: { table: 'operations_hosted_events', id: after.id },",
    'payload: { before, after },',
    'return NextResponse.json({ event: after, changed: true }, { status: before === null ? 201 : 200 });',
    "return failClosedResponse('Hosted event POST', 'Failed to save the hosted event', error);",
  ], 'the POST');
  // The gate before any read: nothing of the request, and no row, is read before the caller is known.
  const known = handler.indexOf(GATE_LINES[3]);
  assert.ok(handler.indexOf('getVerifiedEmail()') < handler.indexOf('prisma.') && handler.indexOf('prisma.') === handler.indexOf('prisma.users.findFirst('), 'the first read is the caller’s own row, after the cookie');
  assert.ok(handler.indexOf('request.') > known, 'the request is read after the caller is known');
  assert.ok(handler.indexOf('prisma.operations_') > known && handler.indexOf('tx.') > known, 'every other read after the caller is known');
  // Every query, and no other: each names the caller (the where's of each are in the order above).
  assert.deepEqual(queriesOf(handler), ['prisma.users.findFirst(', 'prisma.operations_routine_steps.findFirst(', 'prisma.operations_routines.findFirst(', 'prisma.entities.findFirst(', 'tx.operations_hosted_events.findFirst(', 'tx.operations_hosted_events.update(', 'tx.operations_hosted_events.create(']);
  assert.equal(count(handler, 'user.id'), 8, 'the two plan reads, the book, the lock, the held read, the update, the create and the audit’s actor');
  assert.equal(count(handler, 'entity_id: true'), 2, 'the routine’s entity_id is read beside what the stops POST selects — by both plan reads');
  // The audit after the commit: one call, outside the transaction and after it.
  const tx = handler.slice(handler.indexOf('written = await prisma.$transaction(async (tx) => {'), handler.indexOf('return { before, after }; });'));
  assert.doesNotMatch(tx, /writeAuditLog|NextResponse/, 'the transaction audits nothing and answers nothing');
  assert.equal(count(handler, 'writeAuditLog('), 1, 'one audit');
  assert.ok(handler.indexOf('writeAuditLog(') > handler.indexOf("if ('same' in written)"), 'after the commit, and never for the same values again');
  // The header says every check, in order, and whose rows these are.
  const header = flat(comments(ROUTE).slice(0, comments(ROUTE).indexOf('*/')).replace(/^\s*\/?\*+/gm, ''));
  inOrder(header, ['POST { kind, id, instant, mode, spots?, rsvp_by?, invite? } — each check, in this order:', '(a) THE CALLER FIRST', '(b) the body', '(c) the address', '(d) an id that is no UUID', '(e) the plan is the caller\'s', '(f) the role', '(g) the book', '(h) the instant is THE stop', '(i) ONE transaction', '(j) 201 { event, changed: true }', '(k) audited AFTER the commit', 'DELETE ?kind=&id=&instant=', '(a) the caller first, as above.', '(b) the address', '(c) an id that is no UUID', '(d) the plan is the caller\'s', 'NOTHING ELSE of the plan is asked', '(e) ONE transaction', '(f) 200 { cleared: true, event }'], 'the header');
  assert.match(header, /The caller's own rows only: the verified cookie, then the user, then every query by the caller — user_id on the event, the plan by its owner\. Not public\. No fetch, no paid call\.$/);
});

test('H5 the POST, RUN over hand-made rows: nothing read before the caller is known; each refusal with its status, field and words; another user’s plan and a missing one the same 404; only a Personal row hosted; a new event 201, the same again 200 and nothing written, a change 200; a change refused 409; a race 409; audited after the commit', async () => {
  // (a) No verified email: 401, and nothing else was read — not the body, not a row.
  const anonymous = worldOf({ email: null });
  assert.deepEqual(answerOf(await post(anonymous, bodyOf())), { status: 401, body: { error: 'Unauthorized' } });
  assert.deepEqual(anonymous.calls, ['getVerifiedEmail']);
  const stranger = worldOf({ email: 'nobody-02@made-up.example' });
  assert.deepEqual(answerOf(await post(stranger, bodyOf())), { status: 404, body: { error: 'User not found' } });
  assert.deepEqual(stranger.calls, GATE);
  // (b) The body is not JSON. (c) The address refused. (d) An id that is no UUID — nothing reaches a plan's table.
  for (const [body, answer] of [
    [NOT_JSON, { status: 400, body: { error: 'Validation', field: 'kind', message: BODY_NOT_JSON_WORDS } }],
    [bodyOf({ kind: 'project_task' }), { status: 400, body: { error: 'Validation', field: 'kind', message: HOST_KIND_WORDS } }],
    [bodyOf({ id: '' }), { status: 400, body: { error: 'Validation', field: 'id', message: HOST_ID_WORDS } }],
    [bodyOf({ instant: 'soon' }), { status: 400, body: { error: 'Validation', field: 'instant', message: 'instant "soon" is not an ISO instant' } }],
    [bodyOf({ id: 'not-a-uuid' }), NOT_FOUND],
  ] as const) {
    const world = worldOf();
    assert.deepEqual(answerOf(await post(world, body)), answer);
    assert.deepEqual(world.calls, [...GATE, 'body']);
  }
  // (e) The plan is the caller's: another user's and a missing one get the same 404 — a routine, and a line.
  const others = worldOf({ routines: [routineRow({ user_id: OTHER_ID })], steps: [lineRow()] });
  const missing = worldOf();
  assert.deepEqual(answerOf(await post(others, bodyOf())), NOT_FOUND);
  assert.deepEqual(answerOf(await post(missing, bodyOf({ id: NOWHERE_ID }))), NOT_FOUND);
  assert.deepEqual(others.calls, [...GATE, 'body', 'routines.findFirst']);
  assert.deepEqual(others.wheres, [{ call: 'routines.findFirst', where: { id: ROUTINE_ID, user_id: HOST_ID } }]);
  const othersLine = worldOf({ routines: [routineRow({ user_id: OTHER_ID })], steps: [lineRow()] });
  assert.deepEqual(answerOf(await post(othersLine, bodyOf({ kind: 'routine_line', id: LINE_ID }))), NOT_FOUND);
  assert.deepEqual(othersLine.wheres, [{ call: 'steps.findFirst', where: { id: LINE_ID, routine: { user_id: HOST_ID } } }]);
  assert.deepEqual(answerOf(await post(worldOf(), bodyOf({ kind: 'routine_line', id: LINE_ID }))), NOT_FOUND, 'a line that is not there');
  // Then, each a 400 naming id: an archived line · a routine addressed while it has an active line · an inactive routine.
  const refusedId = (message: string): { status: number; body: Row } => ({ status: 400, body: { error: 'Validation', field: 'id', message } });
  assert.deepEqual(answerOf(await post(worldOf({ steps: [lineRow({ is_active: false })] }), bodyOf({ kind: 'routine_line', id: LINE_ID }))), refusedId(ARCHIVED_LINE_WORDS));
  assert.deepEqual(answerOf(await post(worldOf({ steps: [lineRow()] }), bodyOf())), refusedId(HOST_LINES_WORDS));
  assert.deepEqual(answerOf(await post(worldOf({ routines: [routineRow({ is_active: false })] }), bodyOf())), refusedId(INACTIVE_ROUTINE_WORDS));
  assert.deepEqual(answerOf(await post(worldOf({ routines: [routineRow({ is_active: false })], steps: [lineRow()] }), bodyOf({ kind: 'routine_line', id: LINE_ID }))), refusedId(INACTIVE_ROUTINE_WORDS), 'a line of an inactive routine');
  // (f) The role: one outside the six is the database's error, thrown; an all-day routine hosts nothing.
  const impossible = await post(worldOf({ routines: [routineRow({ role: 'captain' })] }), bodyOf());
  assert.equal(impossible.status, 500);
  assert.equal((impossible.thrown as Error).message, `hosted-events POST: routine ${ROUTINE_ID} carries role "captain" — not one of the six`);
  assert.deepEqual(impossible.body, { error: 'Failed to save the hosted event', label: 'Hosted event POST' }, 'the raw error stays on the server');
  assert.deepEqual(answerOf(await post(worldOf({ routines: [routineRow({ role: 'all_day' })] }), bodyOf())), refusedId(HOST_ALL_DAY_WORDS));
  // (g) The book: read by its id AND the caller — another user's is the same 404; any book but a Personal one is refused by name.
  const borrowed = worldOf({ routines: [routineRow({ entity_id: OTHERS_BOOK })] });
  assert.deepEqual(answerOf(await post(borrowed, bodyOf())), NOT_FOUND);
  assert.deepEqual(borrowed.wheres[borrowed.wheres.length - 1], { call: 'entities.findFirst', where: { id: OTHERS_BOOK, userId: HOST_ID } });
  const business = worldOf({ routines: [routineRow({ entity_id: BUSINESS })] });
  assert.deepEqual(answerOf(await post(business, bodyOf())), refusedId('only a Personal row is hosted'));
  assert.ok(!business.calls.includes('begin') && business.events.length === 0, 'a Business row is not hosted — nothing opened, nothing written');
  // (h) The instant is THE stop of the routine on its day.
  const refusedInstant = (message: string): { status: number; body: Row } => ({ status: 400, body: { error: 'Validation', field: 'instant', message } });
  const hourLate = '2031-05-06T19:00:00.000Z';
  assert.deepEqual(answerOf(await post(worldOf(), bodyOf({ instant: hourLate }))), refusedInstant(noStopWords(hourLate, '2031-05-06', AT.toISOString())));
  assert.deepEqual(answerOf(await post(worldOf({ routines: [routineRow({ end_date: new Date('2031-05-05T00:00:00.000Z') })] }), bodyOf())), refusedInstant(noStopWords(AT.toISOString(), '2031-05-06', null)), 'a day past the routine’s end');
  const unread = answerOf(await post(worldOf({ routines: [routineRow({ timezone: 'Not/AZone' })] }), bodyOf()));
  assert.equal(unread.status, 400);
  assert.match(String(unread.body.message), /^the routine's day cannot be read — timezone not recognised: "Not\/AZone": /);
  // (i) The one rule, inside the transaction: refused → 400 with its field, nothing written.
  const badMode = worldOf();
  assert.deepEqual(answerOf(await post(badMode, bodyOf({ mode: 'party' }))), { status: 400, body: { error: 'Validation', field: 'mode', message: HOST_MODE_WORDS } });
  assert.deepEqual(badMode.calls, [...GATE, 'body', 'routines.findFirst', 'entities.findFirst', 'begin', LOCK, 'events.findFirst'], 'the routine’s row is held before the event is read; the refusal commits nothing');
  assert.deepEqual([badMode.events, badMode.audits], [[], []]);

  // (j) A new event: 201 — written for the caller at the plan's two columns and the instant; (k) audited after the commit.
  const fresh = worldOf();
  assert.deepEqual(answerOf(await post(fresh, bodyOf({ mode: 'rsvp', spots: 6, rsvp_by: CUTOFF.toISOString(), invite: `  ${INVITE} ` }))), { status: 201, body: { event: answered({ mode: 'rsvp', spots: 6, rsvp_by: CUTOFF.toISOString(), invite: INVITE }), changed: true } });
  assert.deepEqual(fresh.calls, [...GATE, 'body', 'routines.findFirst', 'entities.findFirst', 'begin', LOCK, 'events.findFirst', 'events.create', 'commit', 'audit']);
  assert.deepEqual(fresh.events, [{ id: NEW_EVENT_ID, user_id: HOST_ID, routine_id: ROUTINE_ID, step_id: null, occurrence_at: AT, mode: 'rsvp', spots: 6, rsvp_by: CUTOFF, invite: INVITE, guests: [] }]);
  assert.deepEqual(fresh.wheres[fresh.wheres.length - 1], { call: 'events.findFirst', where: { user_id: HOST_ID, routine_id: ROUTINE_ID, step_id: null, occurrence_at: AT } });
  assert.deepEqual(fresh.audits, [{
    actor: { user_id: HOST_ID, email: HOST_EMAIL, type: 'human_user' },
    action: { type: 'operations_hosted_event_set', description: `Set a hosted event: ${NAME}, routine ${ROUTINE_ID} at 2031-05-06T18:00:00.000Z — RSVP` },
    target: { table: EVENTS, id: NEW_EVENT_ID },
    payload: { before: null, after: answered({ mode: 'rsvp', spots: 6, rsvp_by: CUTOFF.toISOString(), invite: INVITE }) },
  }]);
  // A line's event: the line's column, and the lock on the line's routine.
  const onLine = worldOf({ steps: [lineRow()] });
  assert.deepEqual(answerOf(await post(onLine, bodyOf({ kind: 'routine_line', id: LINE_ID }))), { status: 201, body: { event: answered({ kind: 'routine_line', target_id: LINE_ID }), changed: true } });
  assert.deepEqual(onLine.events.map((e) => [e.user_id, e.routine_id, e.step_id]), [[HOST_ID, null, LINE_ID]]);
  assert.ok(onLine.calls.includes(LOCK));
  // A routine whose only line is archived is addressed itself.
  assert.equal((await post(worldOf({ steps: [lineRow({ is_active: false })] }), bodyOf())).status, 201);

  // The same values again: 200, changed false — nothing written, nothing audited.
  const again = worldOf({ events: [eventRow({ invite: INVITE })] });
  assert.deepEqual(answerOf(await post(again, bodyOf({ invite: INVITE }))), { status: 200, body: { event: answered({ id: EVENT_ID, invite: INVITE }), changed: false } });
  assert.deepEqual(again.calls.slice(-4), ['begin', LOCK, 'events.findFirst', 'commit']);
  assert.deepEqual(again.audits, []);
  // A change: 200 — the held row updated by its id and the caller; before → after.
  const changed = worldOf({ events: [eventRow({ invite: INVITE })] });
  assert.deepEqual(answerOf(await post(changed, bodyOf({ invite: 'Another made-up line' }))), { status: 200, body: { event: answered({ id: EVENT_ID, invite: 'Another made-up line' }), changed: true } });
  assert.deepEqual(changed.calls.slice(-6), ['begin', LOCK, 'events.findFirst', 'events.update', 'commit', 'audit']);
  assert.deepEqual(changed.wheres[changed.wheres.length - 1], { call: 'events.update', where: { id: EVENT_ID, user_id: HOST_ID } });
  assert.deepEqual(changed.events.map((e) => [e.id, e.invite]), [[EVENT_ID, 'Another made-up line']]);
  assert.deepEqual(changed.audits.map((a) => [(a.action as Row).description, a.payload]), [[`Changed a hosted event: ${NAME}, routine ${ROUTINE_ID} at 2031-05-06T18:00:00.000Z — Open`, { before: answered({ id: EVENT_ID, invite: INVITE }), after: answered({ id: EVENT_ID, invite: 'Another made-up line' }) }]]);

  // A change refused: 409 with its field — a mode is not changed over a guest who stands on the event; spots do not go below those going.
  const standing = worldOf({ events: [eventRow({ guests: [guestRow(1, 'in'), guestRow(2, 'out')] })] });
  assert.deepEqual(answerOf(await post(standing, bodyOf({ mode: 'apply' }))), { status: 409, body: { error: 'Conflict', field: 'mode', message: '1 guest stands on this event — it stays Open while they do' } });
  assert.deepEqual([standing.events[0].mode, standing.audits, standing.calls.includes('commit')], ['open', [], false], 'nothing written, nothing audited');
  const going = worldOf({ events: [eventRow({ mode: 'rsvp', spots: 5, guests: [guestRow(1, 'in'), guestRow(2, 'accepted', { decided_at: new Date('2031-04-04T08:00:00.000Z') }), guestRow(3, 'applied')] })] });
  assert.deepEqual(answerOf(await post(going, bodyOf({ mode: 'rsvp', spots: 1 }))), { status: 409, body: { error: 'Conflict', field: 'spots', message: 'spots cannot go below the 2 going' } });
  assert.equal(going.events[0].spots, 5);
  assert.equal((await post(going, bodyOf({ mode: 'rsvp', spots: 2 }))).status, 200, 'at those going');
  // The held event's own cutoff, though it has passed, is kept — another passed one is refused.
  const closed = worldOf({ events: [eventRow({ mode: 'rsvp', rsvp_by: PASSED })] });
  assert.deepEqual(answerOf(await post(closed, bodyOf({ mode: 'rsvp', rsvp_by: PASSED.toISOString(), invite: INVITE }))), { status: 200, body: { event: answered({ id: EVENT_ID, mode: 'rsvp', rsvp_by: PASSED.toISOString(), invite: INVITE }), changed: true } });
  assert.deepEqual(answerOf(await post(closed, bodyOf({ mode: 'rsvp', rsvp_by: OTHER_PASSED.toISOString() }))), { status: 400, body: { error: 'Validation', field: 'rsvp_by', message: cutoffPassedWords(OTHER_PASSED) } });
  assert.deepEqual(answerOf(await post(worldOf(), bodyOf({ mode: 'rsvp', rsvp_by: PASSED.toISOString() }))), { status: 400, body: { error: 'Validation', field: 'rsvp_by', message: cutoffPassedWords(PASSED) } }, 'with no held event a passed cutoff is refused');
  // Two creates that race meet the table's unique index: 409, in words — nothing audited.
  const raced = worldOf({ race: true });
  assert.deepEqual(answerOf(await post(raced, bodyOf())), { status: 409, body: { error: 'Conflict', message: 'an event at 2031-05-06T18:00:00.000Z was written moments ago — read the sheet again' } });
  assert.deepEqual([raced.events, raced.audits], [[], []]);
});

// ── H6 · THE DELETE ───────────────────────────────────────────────────────────

test('H6 the DELETE, by content and in order: the gate; the query’s address; the plan by its owner and nothing else of it; the lock; the event by user_id; 404 with none; the delete by id; the audit with the guests that went', () => {
  const handler = flat(functionBody(code(ROUTE), 'DELETE') ?? assert.fail('DELETE is exported'));
  inOrder(handler, [
    // (a) the caller first
    ...GATE_LINES,
    // (b) the address, in the query; (c) the UUID
    'const q = request.nextUrl.searchParams;',
    "const address = hostAddressOf({ kind: q.get('kind'), id: q.get('id'), instant: q.get('instant') });",
    "if (!address.ok) return NextResponse.json({ error: 'Validation', field: address.field, message: address.message }, { status: 400 });",
    "if (!isValidUuid(address.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
    // (d) the plan by its owner — its routine's id and name, and nothing else
    "if (address.kind === 'routine_line') {",
    'const step = await prisma.operations_routine_steps.findFirst({ where: { id: address.id, routine: { user_id: user.id } }, select: { routine: { select: { id: true, name: true } } } });',
    "if (!step) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
    'const r = await prisma.operations_routines.findFirst({ where: { id: address.id, user_id: user.id }, select: { id: true, name: true } });',
    "if (!r) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
    // (e) one transaction: the lock, the event by the caller, none → null, else deleted by its id
    'const plan = planOf(address.kind, address.id);',
    'const cleared = await prisma.$transaction(async (tx) => {',
    'await lockRoutine(tx, routine.id, user.id);',
    HELD_READ,
    'if (held === null) return null;',
    'const event = hostedEventRowOf(held);',
    'await tx.operations_hosted_events.delete({ where: { id: held.id, user_id: user.id } });',
    'return { event, guests: held.guests.map(guestRowOf) }; });',
    "if (cleared === null) return NextResponse.json({ error: 'Not found', message: NO_EVENT_WORDS }, { status: 404 });",
    // (f) audited after the commit, with the guests that went
    'await writeAuditLog({',
    "actor: { user_id: user.id, email: userEmail, type: 'human_user' },",
    "action: { type: 'operations_hosted_event_cleared', description: `Cleared a hosted event: ${routine.name}, ${event.kind} ${event.target_id} at ${event.occurrence_at} — was ${HOST_WORDS[event.mode]}, with ${guests.length} guest ${guests.length === 1 ? 'row' : 'rows'}` },",
    "target: { table: 'operations_hosted_events', id: event.id },",
    'payload: { before: event, after: null, metadata: { guests } },',
    'return NextResponse.json({ cleared: true, event });',
    "return failClosedResponse('Hosted event DELETE', 'Failed to clear the hosted event', error);",
  ], 'the DELETE');
  const known = handler.indexOf(GATE_LINES[3]);
  assert.ok(handler.indexOf('prisma.') === handler.indexOf('prisma.users.findFirst(') && handler.indexOf('request.') > known && handler.indexOf('prisma.operations_') > known && handler.indexOf('tx.') > known, 'nothing is read before the caller is known');
  assert.deepEqual(queriesOf(handler), ['prisma.users.findFirst(', 'prisma.operations_routine_steps.findFirst(', 'prisma.operations_routines.findFirst(', 'tx.operations_hosted_events.findFirst(', 'tx.operations_hosted_events.delete(']);
  // Nothing else of the plan is asked: not whether it is active, its role, its book or its day — and no clock is read.
  assert.doesNotMatch(handler, /is_active|\.role\b|isStop|entit|routineDay|instantToZoned|new Date|hostInput|hostChangeOf|request\.json/, 'an event is cleared from a plan that has gone inactive, and after its time');
  assert.equal(count(handler, 'writeAuditLog('), 1);
  const tx = handler.slice(handler.indexOf('const cleared = await prisma.$transaction(async (tx) => {'), handler.indexOf('return { event, guests: held.guests.map(guestRowOf) }; });'));
  assert.doesNotMatch(tx, /writeAuditLog|NextResponse/, 'the transaction audits nothing and answers nothing');
  // The guests' rows the audit keeps: every column, each instant as ISO text.
  assert.match(flat(code(ROUTE)), /const guestRowOf = \(g: \{ id: string; event_id: string; user_id: string; status: string; note: string \| null; decided_at: Date \| null; created_at: Date; updated_at: Date \}\) => \(\{ id: g\.id, event_id: g\.event_id, user_id: g\.user_id, status: g\.status, note: g\.note, decided_at: g\.decided_at === null \? null : g\.decided_at\.toISOString\(\), created_at: g\.created_at\.toISOString\(\), updated_at: g\.updated_at\.toISOString\(\), \}\);/);
});

test('H6 the DELETE, RUN over hand-made rows: nothing read before the caller is known; the address from the query; another user’s plan and a missing one the same 404; no event → 404 in words; an event cleared with its guests, audited after the commit with the rows that went; nothing else of the plan asked', async () => {
  const query = (over: Record<string, string> = {}): Record<string, string> => ({ kind: 'routine', id: ROUTINE_ID, instant: AT.toISOString(), ...over });
  // (a) The caller first.
  const anonymous = worldOf({ email: null, events: [eventRow()] });
  assert.deepEqual(answerOf(await clear(anonymous, query())), { status: 401, body: { error: 'Unauthorized' } });
  assert.deepEqual([anonymous.calls, anonymous.events.length], [['getVerifiedEmail'], 1]);
  const stranger = worldOf({ email: 'nobody-02@made-up.example', events: [eventRow()] });
  assert.deepEqual(answerOf(await clear(stranger, query())), { status: 404, body: { error: 'User not found' } });
  assert.deepEqual(stranger.calls, GATE);
  // (b) The address, from the query's three. (c) An id that is no UUID.
  for (const [asked, answer] of [
    [{ id: ROUTINE_ID, instant: AT.toISOString() }, { status: 400, body: { error: 'Validation', field: 'kind', message: HOST_KIND_WORDS } }],
    [{ kind: 'routine', instant: AT.toISOString() }, { status: 400, body: { error: 'Validation', field: 'id', message: HOST_ID_WORDS } }],
    [{ kind: 'routine', id: ROUTINE_ID }, { status: 400, body: { error: 'Validation', field: 'instant', message: 'instant null is not an ISO instant' } }],
    [query({ instant: 'soon' }), { status: 400, body: { error: 'Validation', field: 'instant', message: 'instant "soon" is not an ISO instant' } }],
    [query({ id: 'not-a-uuid' }), NOT_FOUND],
  ] as const) {
    const world = worldOf({ events: [eventRow()] });
    assert.deepEqual(answerOf(await clear(world, asked)), answer);
    assert.deepEqual([world.calls, world.events.length], [GATE, 1]);
  }
  // (d) The plan is the caller's — another user's and a missing one get the same 404, and nothing is cleared.
  const others = worldOf({ routines: [routineRow({ user_id: OTHER_ID })], steps: [lineRow()], events: [eventRow({ user_id: OTHER_ID })] });
  assert.deepEqual(answerOf(await clear(others, query())), NOT_FOUND);
  assert.deepEqual(answerOf(await clear(others, query({ kind: 'routine_line', id: LINE_ID }))), NOT_FOUND);
  assert.deepEqual(answerOf(await clear(worldOf(), query({ id: NOWHERE_ID }))), NOT_FOUND);
  assert.deepEqual([others.events.length, others.calls.includes('begin')], [1, false]);
  // (e) No event at the address: 404, in words — nothing deleted, nothing audited.
  const none = worldOf({ events: [eventRow({ occurrence_at: new Date('2031-05-07T18:00:00.000Z') })] });
  assert.deepEqual(answerOf(await clear(none, query())), { status: 404, body: { error: 'Not found', message: 'no hosted event at this address' } });
  assert.deepEqual(none.calls, [...GATE, 'routines.findFirst', 'begin', LOCK, 'events.findFirst', 'commit']);
  assert.deepEqual([none.events.length, none.audits], [1, []]);
  // An event cleared: 200 — deleted by its id and the caller, the routine's row held first; (f) audited after the commit with the guests' rows that went.
  const hosted = worldOf({ events: [eventRow({ mode: 'rsvp', spots: 3, rsvp_by: CUTOFF, invite: INVITE, guests: [guestRow(1, 'in'), guestRow(2, 'accepted', { note: 'A made-up note', decided_at: new Date('2031-04-04T08:00:00.000Z') })] }), eventRow({ id: NOWHERE_ID, occurrence_at: new Date('2031-05-07T18:00:00.000Z') })] });
  const was = answered({ id: EVENT_ID, mode: 'rsvp', spots: 3, rsvp_by: CUTOFF.toISOString(), invite: INVITE });
  assert.deepEqual(answerOf(await clear(hosted, query())), { status: 200, body: { cleared: true, event: was } });
  assert.deepEqual(hosted.calls, [...GATE, 'routines.findFirst', 'begin', LOCK, 'events.findFirst', 'events.delete', 'commit', 'audit']);
  assert.deepEqual(hosted.wheres.slice(-2), [{ call: 'events.findFirst', where: { user_id: HOST_ID, routine_id: ROUTINE_ID, step_id: null, occurrence_at: AT } }, { call: 'events.delete', where: { id: EVENT_ID, user_id: HOST_ID } }]);
  assert.deepEqual(hosted.events.map((e) => e.id), [NOWHERE_ID], 'the one event at the address, and no other');
  assert.deepEqual(hosted.audits, [{
    actor: { user_id: HOST_ID, email: HOST_EMAIL, type: 'human_user' },
    action: { type: 'operations_hosted_event_cleared', description: `Cleared a hosted event: ${NAME}, routine ${ROUTINE_ID} at 2031-05-06T18:00:00.000Z — was RSVP, with 2 guest rows` },
    target: { table: EVENTS, id: EVENT_ID },
    payload: { before: was, after: null, metadata: { guests: [
      { id: 'made-up-guest-row-1', event_id: EVENT_ID, user_id: 'made-up-guest-1', status: 'in', note: null, decided_at: null, created_at: '2031-04-02T08:00:00.000Z', updated_at: '2031-04-03T08:00:00.000Z' },
      { id: 'made-up-guest-row-2', event_id: EVENT_ID, user_id: 'made-up-guest-2', status: 'accepted', note: 'A made-up note', decided_at: '2031-04-04T08:00:00.000Z', created_at: '2031-04-02T08:00:00.000Z', updated_at: '2031-04-03T08:00:00.000Z' },
    ] } },
  }]);
  // Nothing else of the plan is asked: a line's event on a routine gone inactive, all day now, in a Business book, its time long passed — cleared.
  const gone = worldOf({ routines: [routineRow({ is_active: false, role: 'all_day', entity_id: BUSINESS })], steps: [lineRow({ is_active: false })], events: [eventRow({ routine_id: null, step_id: LINE_ID, occurrence_at: PASSED, guests: [guestRow(1, 'out')] })] });
  assert.deepEqual(answerOf(await clear(gone, query({ kind: 'routine_line', id: LINE_ID, instant: PASSED.toISOString() }))), { status: 200, body: { cleared: true, event: answered({ id: EVENT_ID, kind: 'routine_line', target_id: LINE_ID, occurrence_at: PASSED.toISOString() }) } });
  assert.deepEqual(gone.calls, [...GATE, 'steps.findFirst', 'begin', LOCK, 'events.findFirst', 'events.delete', 'commit', 'audit']);
  assert.equal((gone.audits[0].action as Row).description, `Cleared a hosted event: ${NAME}, routine_line ${LINE_ID} at ${PASSED.toISOString()} — was Open, with 1 guest row`);
  assert.deepEqual(gone.events, []);
});

// ── H7 · IT FOLLOWS ITS ROW ───────────────────────────────────────────────────

test('H7 it follows its row: rekeyedWords and RekeyCounts with the fifth table (RUN); the rekey block reads, proves and moves hosted events, the cutoff proved before a write; the lines that did not move (:159, :188, :945; 1,007)', () => {
  // RUN — the words and the counts.
  const counts: RekeyCounts = { days: 3, completions: 3, stop_records: 2, plan_vendors: 1, plan_links: 4, hosted_events: 2, not_on_old_clock: 1 };
  assert.equal(rekeyedWords(NAME, '17:30', '18:00', 'UTC', 'UTC', counts), `Moved the history of routine "${NAME}" with its time: 17:30 UTC → 18:00 UTC — 2 stop records, 3 completions, 1 plan vendors, 4 plan links, 2 hosted events on 3 days; 1 not on the old clock, left`);
  assert.equal(rekeyedWords(NAME, '17:30', '18:00', 'UTC', 'UTC', { ...counts, days: 1, completions: 0, stop_records: 0, plan_vendors: 0, plan_links: 0, hosted_events: 1, not_on_old_clock: 0 }), `Moved the history of routine "${NAME}" with its time: 17:30 UTC → 18:00 UTC — 0 stop records, 0 completions, 0 plan vendors, 0 plan links, 1 hosted events on 1 days`);
  assert.deepEqual(Object.keys(REKEY_TABLE_WORDS), ['completions', 'stop_records', 'plan_vendors', 'plan_links', 'hosted_events'], 'five tables — hosted events the fifth');
  assert.equal(REKEY_TABLE_WORDS.hosted_events, 'hosted event');
  assert.equal(occupiedWords('hosted_events', AT, 'UTC'), "cannot move the routine's history: a hosted event already sits at 2031-05-06 18:00 UTC — clear one of the two first");
  const rekey = code(REKEY);
  assert.deepEqual([.../export interface RekeyCounts \{([\s\S]*?)\n\}/.exec(rekey)?.[1].matchAll(/readonly (\w+): number;/g) ?? []].map((m) => m[1]), ['days', 'completions', 'stop_records', 'plan_vendors', 'plan_links', 'hosted_events', 'not_on_old_clock'], 'RekeyCounts: hosted_events after plan_links');
  const rekeyNotes = flat(comments(REKEY).replace(/^\s*\/?\*+\/?/gm, ''));
  assert.match(rekeyNotes, /Five tables are keyed to a routine's occurrence instants: .* and — HOST-02 \(Alex, 2026-12-18\), the fifth; four until then — its hosted events \(operations_hosted_events\.occurrence_at\)\./);
  assert.doesNotMatch(rekeyNotes, /Four tables are keyed/);

  // The rekey block of the routines PATCH — each addition on a line that stands.
  const lines = codeLinesOf(PATCH);
  const HOSTED_READ = 'const hosted = await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr }, select: { id: true, routine_id: true, step_id: true, occurrence_at: true, rsvp_by: true } });';
  const HOSTED_TAKEN = 'const takenHosted = new Set((await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: targets } }, select: { routine_id: true, step_id: true, occurrence_at: true } })).map((h) => planKey(h, h.occurrence_at)));';
  const HOSTED_PROOF = "for (const h of hosted) { const to = toOf.get(h.occurrence_at.getTime()); if (to && takenHosted.has(planKey(h, to))) throw new RekeyRefused(409, occupiedWords('hosted_events', to, nextTz)); if (to && h.rsvp_by !== null && h.rsvp_by.getTime() > to.getTime()) throw new RekeyRefused(409, `cannot move the routine's history: ${movedBeforeCutoffWords(h.rsvp_by, to)}`); }";
  const HOSTED_MOVE = 'for (const h of hosted) { const to = toOf.get(h.occurrence_at.getTime()); if (to) { await tx.operations_hosted_events.update({ where: { id: h.id, user_id: user.id }, data: { occurrence_at: to } }); counts.hosted_events += 1; } }';
  // Read beside its links (:825) — the caller's, by planOr; its instants among `instants` (:830).
  assert.equal(lines[824], `const links = await tx.planned_item_links.findMany({ where: { user_id: user.id, target_instant: { not: null }, OR: linkOr }, select: { id: true, target_instant: true, journal_entry_id: true, target_kind: true, target_id: true, share_cents: true } }); ${HOSTED_READ}`, ':825');
  assert.equal(lines[825], 'const instants = [', ':826');
  assert.equal(lines[829], '...links.map((l) => l.target_instant as Date), ...hosted.map((h) => h.occurrence_at),', ':830');
  assert.equal(lines[830], '];', ':831');
  // Proved inside the proof (:837–:846), BEFORE any write: a target another hosted event of the plan holds, and a cutoff that would fall after the new instant.
  assert.equal(lines[836], 'if (targets.length > 0) {', ':837 — the proof opens');
  assert.ok(lines[844].endsWith(`${HOSTED_TAKEN} ${HOSTED_PROOF}`), ':845 — the hosted events’ proof, after the links’');
  assert.ok(lines[844].startsWith('const shareKey = (l: { journal_entry_id: string; target_kind: string; target_id: string }, at: Date) =>'), ':845 — on the links’ line');
  assert.equal(lines[845], '}', ':846 — the proof closes');
  assert.equal(lines[846], 'const counts = { completions: 0, stop_records: 0, plan_vendors: 0, plan_links: 0, hosted_events: 0 };', ':847');
  // Moved beside the links (:853): each on the old clock, by its id and the caller, counted — one not on the old clock has no `to` and stays.
  assert.equal(lines[852], `for (const l of links) { const to = toOf.get((l.target_instant as Date).getTime()); if (to) { await tx.planned_item_links.update({ where: { id: l.id }, data: { target_instant: to } }); counts.plan_links += 1; } } ${HOSTED_MOVE}`, ':853');
  assert.equal(lines[853], 'const row = await tx.operations_routines.update({ where: { id }, data }); await keepHostedRows(tx, user.id, id, hostHeld);', ':854'); // HOST-03b (2026-12-18): the keep joined the routine's update on :854 — each upcoming hosted event that was on a row is still on one before the transaction returns; the update alone until then
  assert.equal(lines[854], 'return { routine: row, counts: { days: plan.moves.length, ...counts, not_on_old_clock: plan.notOnOldClock.length } satisfies RekeyCounts, moved };', ':855 — the counts, the fifth among them');
  // The order, in the transaction: read → the plan → both proofs → the first write.
  const block = flat(code(PATCH)).slice(flat(code(PATCH)).indexOf('const outcome = await prisma.$transaction(async (tx) => {'));
  const tx = block.slice(0, block.indexOf('}, { timeout: 60000 });'));
  inOrder(tx, ['await lockRoutine(tx, id, user.id);', HOSTED_READ, '...hosted.map((h) => h.occurrence_at),', 'const plan = dateMoved ? rekeyOneOffDate(before, after, instants) : rekeyPlan(before, after, instants, now);', HOSTED_TAKEN, "occupiedWords('hosted_events', to, nextTz)", 'movedBeforeCutoffWords(h.rsvp_by, to)', 'counts.completions = await moveCompletions(', HOSTED_MOVE, 'const row = await tx.operations_routines.update('], 'the rekey');
  const firstWrite = /moveCompletions\(|tx\.\w+\.(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\(/.exec(tx)?.index ?? assert.fail('the rekey writes');
  assert.equal(firstWrite, tx.indexOf('moveCompletions('), 'the completions are the first write');
  assert.ok(tx.indexOf('movedBeforeCutoffWords(') < firstWrite && tx.indexOf("occupiedWords('hosted_events'") < firstWrite, 'both proved before any write');
  assert.equal(count(tx, 'tx.operations_hosted_events.'), 3, 'the read, the proof’s read, the move');
  // The P2002 answer stands for its index too (:864–:866).
  assert.equal(lines[863], "if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {", ':864');
  assert.match(lines[864], /^return NextResponse\.json\(\{ error: 'Conflict', field: dateMoved \? 'start_date' : 'start_time', message: "cannot move the routine's history: a row already sits at a target instant \(written while this edit ran\) — try again" \}, \{ status: 409 \}\);$/, ':865');
  assert.equal(lines[865], '}', ':866');
  // The words' import (:100) and the header's fifth table (:42).
  assert.ok(lines[99].includes("import { hostedBookWords, hostedDayWords, movedBeforeCutoffWords } from '@/lib/operations/hostedEvents';") && lines[99].includes("import { BOOK_WORDS, bookWordOf } from '@/lib/operations/ledger';"), ':100');
  const whole_ = linesOf(PATCH);
  assert.equal(whole_[41], ' * single-occurrence plan vendors, plan links, hosted events (HOST-02, 2026-12-18: the fifth table) — move with it, day by day, old', ':42');
  // The lines that did not move.
  assert.equal(whole_.length, 1007, 'the route keeps its 1,007 lines');
  assert.equal(whole_[158], '      },', ':159');
  assert.equal(whole_[187], 'export async function PATCH(', ':188');
  assert.equal(whole_[944], 'export async function DELETE(', ':945');
});

// ── H8 · A HOSTED DAY STAYS ───────────────────────────────────────────────────

test('H8 a hosted day stays: the remove’s and the split’s `held` and refusals, before any write; the book move’s, before the move is planned; the dated move’s count; the words, RUN', () => {
  // RUN — the words, each built on the column heads.
  assert.deepEqual([...HOST_HEADS], ['Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text']); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hostedDayWords(1), 'this day hosts an event — clear Access Type there first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hostedDayWords(2), '2 of these days host an event — clear Access Type there first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hostedDayWords(11), '11 of these days host an event — clear Access Type there first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hostedBookWords(BOOK_WORDS.personal), 'this plan hosts an event — only a Personal row is hosted; clear Access Type on its row first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(movedBeforeCutoffWords(CUTOFF, new Date('2031-05-05T06:00:00.000Z')), "a hosted event's RSVP Deadline (2031-05-05T12:00:00.000Z) would fall after its new start (2031-05-05T06:00:00.000Z) — change it first"); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  const rules = code(RULES);
  assert.equal(count(rules, '${HOST_HEADS[0]}'), 6, 'HOST, read from the heads — typed once'); // HOST-03b (2026-12-18): six — the three sentences of a kept row read the head four times more (hostedRowLostWords, twice); 2 until then
  assert.equal(count(rules, '${HOST_HEADS[2]}'), 1, 'RSVP BY, read from the heads');
  assert.equal(HOST_WORDS.rsvp, 'RSVP');

  const lines = codeLinesOf(PATCH);
  const route = flat(code(PATCH));
  const HELD_INSTANTS = '...(await tx.planned_item_links.findMany({ where: { user_id: user.id, target_instant: { not: null }, OR: linkOr }, select: { target_instant: true } })).map((l) => l.target_instant as Date), ...(await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr }, select: { occurrence_at: true } })).map((h) => h.occurrence_at),';
  const WRITE = /tx\.\w+\.(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\(|(?:remove|carry|move)Completions\(/;
  // THE REMOVE (:224–:234): the hosted events' instants join `held`; a hosted event at a removed instant refuses the whole removal, after the linked refusal — nothing deleted.
  const REMOVE_REFUSAL = 'const hosted = await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: [...removal.instants] } }, select: { occurrence_at: true } }); if (hosted.length > 0) throw new RemoveRefused(409, hostedDayWords(linkedDaysOf(hosted.map((h) => h.occurrence_at), plan.timezone)));';
  assert.equal(lines[223], 'const held = [', ':224');
  assert.equal(lines[227], HELD_INSTANTS, ':228');
  assert.equal(lines[228], '];', ':229');
  assert.equal(lines[229], 'const removal = removeDays(plan, ask, held);', ':230');
  assert.equal(lines[233], `if (linked.length > 0) throw new RemoveRefused(409, DAY_LINKED_WORDS(linkedDaysOf(linked.map((l) => l.target_instant as Date), plan.timezone))); ${REMOVE_REFUSAL}`, ':234');
  const remove = route.slice(route.indexOf('const remove = () => prisma.$transaction(async (tx) => {'), route.indexOf('let removed: Awaited<ReturnType<typeof remove>>;'));
  assert.ok(remove.includes(REMOVE_REFUSAL) && remove.indexOf(REMOVE_REFUSAL) < (WRITE.exec(remove)?.index ?? -1), 'refused before the remove’s first write');
  assert.equal(count(remove, 'tx.operations_hosted_events.'), 2, 'the remove reads them twice and writes none');
  // THE SPLIT (:302–:317): the same two — its `held`, and a hosted event at a moved instant refuses the split, naming split.
  const SPLIT_REFUSAL = "const hosted = await tx.operations_hosted_events.findMany({ where: { user_id: user.id, OR: planOr, occurrence_at: { in: [...parted.instants] } }, select: { occurrence_at: true } }); if (hosted.length > 0) throw new SplitRefused(409, 'split', hostedDayWords(linkedDaysOf(hosted.map((h) => h.occurrence_at), plan.timezone)));";
  assert.equal(lines[301], 'const held = [', ':302');
  assert.equal(lines[305], HELD_INSTANTS, ':306');
  assert.equal(lines[316], `if (linked.length > 0) throw new SplitRefused(409, 'split', DAY_LINKED_WORDS(linkedDaysOf(linked.map((l) => l.target_instant as Date), plan.timezone))); ${SPLIT_REFUSAL}`, ':317');
  const split = route.slice(route.indexOf('const split = () => prisma.$transaction(async (tx) => {'), route.indexOf('let carried: Awaited<ReturnType<typeof split>>;'));
  assert.ok(split.includes(SPLIT_REFUSAL) && split.indexOf(SPLIT_REFUSAL) < (WRITE.exec(split)?.index ?? -1), 'refused before the split’s first write');
  assert.equal(count(split, 'tx.operations_hosted_events.'), 2, 'the split reads them twice and writes none');
  // THE BOOK MOVE (:425): a plan that holds a hosted event — the routine's or any line's — keeps its book, refused before bookMove is asked.
  const BOOK_REFUSAL = "if ((await tx.operations_hosted_events.count({ where: { user_id: user.id, OR: [{ routine_id: id }, ...(lineIds.length > 0 ? [{ step_id: { in: lineIds } }] : [])] } })) > 0) throw new MoveRefused(409, 'entity_id', hostedBookWords(BOOK_WORDS.personal));";
  assert.equal(lines[424], `const linked = await tx.planned_item_links.count({ where: routineLinksWhere(user.id, id, lineIds) }); ${BOOK_REFUSAL}`, ':425');
  assert.match(lines[436], /\bbookMove\(/, ':437 — the move is planned after it');
  assert.ok(route.indexOf(BOOK_REFUSAL) > 0 && route.indexOf(BOOK_REFUSAL) < route.indexOf('bookMove('), 'refused before bookMove is asked');
  assert.equal(count(route, 'tx.operations_hosted_events.'), 8, 'the remove’s two, the split’s two, the book move’s one, the rekey’s three');
  assert.equal(count(route, 'operations_hosted_events'), 8, 'and every one of them inside a transaction');

  // THE DATED MOVE: proveNoHistory counts the plan's hosted events with the other four tables' rows — on :88, the file keeping its lines.
  assert.equal(linesOf(MOVE).length, 355, 'the dated move keeps its lines');
  const move = codeLinesOf(MOVE);
  assert.equal(move[79], 'async function proveNoHistory(tx: Tx, userId: string, routine: RoutineRow): Promise<void> {', ':80');
  assert.equal(move[83], 'const held =', ':84');
  assert.equal(move[87], '(await tx.planned_item_links.count({ where: { user_id: userId, target_instant: { not: null }, OR: linkOr } })) + (await tx.operations_hosted_events.count({ where: { user_id: userId, OR: planOr } }));', ':88');
  assert.equal(move[88], "if (held > 0) throw new MoveRefused(409, 'routines', hasHistoryWords(routine.name));", ':89 — refused in the words that stood');
  assert.deepEqual([...move.slice(83, 88).join(' ').matchAll(/await tx\.(\w+)\.count\(\{ where: \{ (\w+): /g)].map((m) => [m[1], m[2]]), [['operations_routine_completions', 'routine_id'], ['operations_stop_records', 'user_id'], ['planned_item_vendors', 'user_id'], ['planned_item_links', 'user_id'], [EVENTS, 'user_id']], 'five tables counted, the caller’s rows of each');
  assert.equal(count(code(MOVE), EVENTS), 1, 'the dated move counts them and writes none');
  const moveNotes = comments(MOVE).split('\n');
  assert.match(moveNotes[23], /a hosted event — HOST-02, 2026-12-18 — a record,$/, ':24 — the header’s sentence names them');
  assert.match(moveNotes[78], /HOST-02 \(2026-12-18\): its hosted events are counted with the other four tables' rows — a routine that hosts one is refused in the same words\. \*\/$/, ':79');
});

// ── H9 · THE WRITERS ──────────────────────────────────────────────────────────

test('H9 the writers, a census of src: operations_hosted_events is created, updated and deleted by the new route, and updated by the routines PATCH’s rekey — by no other file; operations_event_guests is written by the guests’ route alone, a guest’s own row by its one-per-guest key (HOST-05b, 2026-12-19; by none until then)', () => {
  const files = filesUnder('src').filter((f) => !/\.test\.tsx?$/.test(f));
  assert.ok(files.length > 1000 && files.includes(ROUTE) && files.includes(PATCH) && files.includes(RULES), 'the census reads src');
  const WRITE = /\b(operations_hosted_events|operations_event_guests)\s*\.\s*(create\w*|update\w*|upsert|delete\w*)\s*\(/g;
  const writers: [string, string[]][] = [];
  const raw: string[] = [];
  const nested: string[] = [];
  for (const file of files) {
    const src = code(file);
    const writes = [...src.matchAll(WRITE)].map((m) => `${m[1]}.${m[2]}`);
    if (writes.length > 0) writers.push([file, writes]);
    // No raw SQL names either table, and no write reaches a guest through its event's relation.
    if (/\b(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM|TRUNCATE(?:\s+TABLE)?)\s+"?(?:operations_hosted_events|operations_event_guests)\b/i.test(src)) raw.push(file);
    if (src.includes(EVENTS) && /\bguests:\s*\{\s*(?:create\w*|update\w*|upsert|delete\w*|connect\w*|disconnect|set)\b/.test(src)) nested.push(file);
  }
  assert.deepEqual(writers, [['src/app/api/operations/hosted-events/guests/route.ts', [`${GUESTS}.upsert`]], // HOST-05b (2026-12-19): the guests’ route upserts a guest’s own row — the first writer of the guests’ table, first in src’s order; `[` alone until then
    [ROUTE, [`${EVENTS}.update`, `${EVENTS}.create`, `${EVENTS}.delete`]],
    [PATCH, [`${EVENTS}.update`]],
  ], 'the guests’ route upserts a guest’s own row; the new route creates, updates and deletes an event; the routines PATCH updates one — and no other file writes either table'); // HOST-05b (2026-12-19): the guests’ route first — the words opened at `the new route` until then
  assert.deepEqual([raw, nested], [[], []], 'no raw SQL and no nested write');
  // The routines PATCH's one write is the rekey's move (:853).
  assert.deepEqual(codeLinesOf(PATCH).flatMap((l, i) => (l.includes(`${EVENTS}.update(`) ? [i + 1] : [])), [853]);
  // Each of the three writes that updates or deletes names the row by its id AND the caller.
  assert.equal(count(flat(code(ROUTE)), 'where: { id: held.id, user_id: user.id }'), 2, 'the route’s update and its delete');
  assert.equal(count(flat(code(PATCH)), 'tx.operations_hosted_events.update({ where: { id: h.id, user_id: user.id }, data: { occurrence_at: to } })'), 1, 'the rekey’s move');
  // A guest's row goes with its event by the foreign key alone — the route reads the guests (include, twice) and writes none.
  assert.equal(count(flat(code(ROUTE)), 'include: { guests: true }'), 2, 'the POST and the DELETE read the event with its guests');
  assert.equal(count(code(ROUTE), 'guests: {'), 0, 'no write through the relation');
});

// ── H10 · NOTHING DRAWN ───────────────────────────────────────────────────────

test('H10 nothing drawn (re-said by HOST-03, 2026-12-18, for what is drawn now — ledgerWrites.ts names the route, ledgerAnswer.ts the events’ table, liveStops.ts still neither; HOST-04, 2026-12-18: a trip page draws a row’s event — liveStops.ts imports the hosting rules, and still names no route and no table) (HOST-05c, 2026-12-20: and the join button names the guests’ route — the one component that does, beside the writers’ file — and liveJoinAct.ts says its path in its header): no file under src/components and no page under src/app names the route or either table; under src/app/api the events’ table is named by the new route, the routines PATCH and the dated move alone (HOST-05b, 2026-12-19: and the guests’ route, the one route that names the guests’ table; neither until then); ledger.ts, ledgerAnswer.ts and liveStops.ts name neither; no list of paths names the route', () => { // EVENTGUESTS-01 (2026-12-24): under src/components the card's people and the opened event's guests name their own routes too, whose paths hold the route's; three routes stand under it that name no table; and eventPeople.ts says where a picture is handed
  const names = (file: string, what: string): boolean => whole(file).includes(what);
  const components = filesUnder('src/components');
  const app = filesUnder('src/app');
  const pages = app.filter((f) => !f.startsWith('src/app/api/'));
  const api = app.filter((f) => f.startsWith('src/app/api/'));
  assert.ok(components.length > 100 && pages.length > 50 && api.length > 100, 'the census reads the components, the pages and the routes');
  for (const what of [ROUTE_PATH, EVENTS, GUESTS]) {
    assert.deepEqual(components.filter((f) => names(f, what)), what === ROUTE_PATH ? ['src/components/hub/TimeGuests.tsx', 'src/components/trip/LiveJoinButton.tsx', 'src/components/trip/LivePeople.tsx', 'src/components/workbench/operations/ledger/ledgerWrites.ts'] : [], `no component names ${what} — but the one writers’ file, the route, the join button, the guests’ route, and the two that ask who is there, their own`); // EVENTGUESTS-01 (2026-12-24): the opened event's guests ask the answers' route and the card's people the people's, whose paths hold the route's; the join button and the writers' file until then // HOST-03 (2026-12-18): the Time sheet's one writers' file names the route (setHostedEvent, clearHostedEvent); no component names either table — [] for all three until then · HOST-05c (2026-12-20): the join button asks the guests' route, whose path holds the route's — the writers' file alone until then
    assert.deepEqual(pages.filter((f) => names(f, what)), [], `no page names ${what}`);
  }
  // Under src/app/api: the events' table by four files, the guests' by one — the guests' route (HOST-05b, 2026-12-19: three and none until then).
  assert.deepEqual(api.filter((f) => names(f, EVENTS)), ['src/app/api/operations/hosted-events/guests/route.ts', ROUTE, PATCH, MOVE], 'the guests’ route, the new route, the routines PATCH and the dated move alone'); // HOST-05b (2026-12-19): the guests’ route reads an event and writes a guest’s own row — `[ROUTE, PATCH, MOVE]` until then
  assert.deepEqual(api.filter((f) => names(f, GUESTS)), ['src/app/api/operations/hosted-events/guests/route.ts'], 'the guests’ route alone names the guests’ table'); // HOST-05b (2026-12-19): `[]` — no route named it — until then
  // The sheet, its answers and the live stops name neither table and no route of theirs. // HOST-03 (2026-12-18): re-said — the sheet's rules (ledger.ts) import the hosting rules and name no route and no table; its answer (ledgerAnswer.ts) reads the events' table by the caller's user_id and names no route and no guests; the live stops name none of the four
  for (const [file, named] of [['src/lib/operations/ledger.ts', ['hostedEvents']], ['src/lib/operations/ledgerAnswer.ts', [EVENTS, 'hostedEvents']], ['src/lib/liveStops.ts', ['hostedEvents']]] as const) { // HOST-04 (2026-12-18): the live stops name the hosting rules, their import (the clock part of an event's state) — and still no route and no table; ['src/lib/liveStops.ts', []] until then // HOST-03 (2026-12-18): each file with what it names now — none named any of the four until then
    assert.deepEqual([ROUTE_PATH, EVENTS, GUESTS, 'hostedEvents'].filter((what) => names(file, what)), [...named], `${file} names ${named.join(' and ')} — and nothing else of hosting`); // HOST-04 (2026-12-18): each of the three names something now, so the words say what — `${named.length === 0 ? 'none of the four' : named.join(' and ')}` until then // HOST-03 (2026-12-18): `assert.ok(!names(file, what))` for each of the four until then
  }
  // The route is its folder's one file, and its path is said by itself, the audit-log route's note and the rules' header alone — no list of
  // paths names it. // HOST-05b (2026-12-19): its folder holds the guests' route's folder beside it, and the guests' route says its own path, which holds the route's — five files, below; // HOST-03 (2026-12-18): and, since HOST-03, by the Time sheet's one writers' file (ledgerWrites.ts), which calls it — four files, below · HOST-05c (2026-12-20): and the join button, which asks the guests' route, and liveJoinAct.ts, whose header says it — seven files, below
  assert.deepEqual(readdirSync(resolve(process.cwd(), 'src/app/api/operations/hosted-events')), ['answers', 'guests', 'people', 'route.ts']); // EVENTGUESTS-01 (2026-12-24): the answers' route's folder and the people's — `['guests', 'route.ts']` until then // HOST-05b (2026-12-19): the guests' route's folder beside the route — `['route.ts']` until then
  const src = filesUnder('src').filter((f) => !/\.test\.tsx?$/.test(f));
  assert.deepEqual(src.filter((f) => names(f, ROUTE_PATH)), [AUDIT_LOG, 'src/app/api/operations/hosted-events/answers/route.ts', 'src/app/api/operations/hosted-events/guests/route.ts', 'src/app/api/operations/hosted-events/people/picture/route.ts', 'src/app/api/operations/hosted-events/people/route.ts', ROUTE, 'src/components/hub/TimeGuests.tsx', 'src/components/trip/LiveJoinButton.tsx', 'src/components/trip/LivePeople.tsx', 'src/components/workbench/operations/ledger/ledgerWrites.ts', 'src/lib/liveJoinAct.ts', 'src/lib/operations/eventPeople.ts', RULES], 'thirteen files say the route’s path'); // EVENTGUESTS-01 (2026-12-24): thirteen — the three routes of who is there, the two components that ask them, and eventPeople.ts, which says where a picture is handed; seven, `'seven files'`, until then // HOST-05b (2026-12-19): five — the guests' route says its own path, which holds the route's; four, `'four files'`, until then // HOST-03 (2026-12-18): four — the Time sheet's writers call the route; [AUDIT_LOG, ROUTE, RULES], 'three files', until then · HOST-05c (2026-12-20): seven — the join button asks the guests' route, and liveJoinAct.ts says its path in its header; five, `'five files'`, until then
  assert.ok(src.includes('src/middleware.ts') && !names('src/middleware.ts', ROUTE_PATH), 'the middleware names no path of it');
  assert.equal(count(code(AUDIT_LOG), ROUTE_PATH), 0, 'the audit-log route says it in a note, not in code');
  assert.equal(count(code(RULES), ROUTE_PATH), 0, 'the rules say it in their header, not in code');
});
