/**
 * LOOKUP-EXACT-01 (Alex, 2026-12-24) — AN ACCOUNT IS FOUND BY ITS EMAIL BY EQUALITY.
 *
 * One lookup everywhere: where: { email: <the address, lower-cased> }. The stored address is lower-case and the database holds
 * it there (the CHECK users_email_lower_case, beside the unique index users_email_key). Prisma writes a case-insensitive equals
 * as a pattern match, not an equality.
 *
 * This file pins its own step alone — the law's clause on its line and its three edited lines, the migration by name, the eight
 * booking pins, the four comments — and RUNS the rest: the clause's own code over the tree and over made-up files, the helpers
 * that hand an address lower-cased, the provider sign-in and the login over stand-ins written here. Every file is read through
 * src/lib/sourceText.ts; no other test file is imported; every address is made up.
 */
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import type { PrismaClient } from '@prisma/client';
import { code, comments, functionBody, rejoin } from '../sourceText';
import { BOOKING_FLOW_FILES, bookingFlowSha256 } from '../travelBookingFlow';
import { parseRegistration, SIGNUP_LANDING } from '../auth/registration';
import * as verification from '../auth/verification';
import { resendOutcome, signupOutcome, LOGIN_FAILED, type SignupDeps } from '../auth/verification';
import { githubVouchOf, googleVouchOf } from '../auth/providerEmail';
import { buildAuthOptions, type AuthOptionDeps } from '../auth/nextAuthOptions';
import { signCookie } from '../cookie-auth';

process.env.JWT_SECRET ??= 'lookupExact01-test-secret';

const ROOT = process.cwd();
const LAW = 'scripts/assert-tool-registry.ts';
const FLOW = 'src/lib/travelBookingFlow.ts';
const MIGRATION_DIR = 'prisma/migrations/20261224160000_lookup_exact_01_users_email_lower_case';
const MIGRATION = `${MIGRATION_DIR}/migration.sql`;
const COOKIE_AUTH = 'src/lib/cookie-auth.ts';
const REQUIRE_ADMIN = 'src/lib/require-admin.ts';
const LOGIN = 'src/app/api/auth/login/route.ts';
const SIGNUP = 'src/app/api/auth/signup/route.ts';
const RESEND = 'src/app/api/auth/verify/resend/route.ts';
const OPTIONS = 'src/lib/auth/nextAuthOptions.ts';

const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (src: string, part: string): number => src.split(part).length - 1;
const flat = (src: string): string => src.replace(/\s+/g, ' ');
const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');
/** The filter the lookup held until this step, typed in two parts so no line here holds it whole. */
const MODE = "mode: 'insensitive'";

// ── THE LAW ──────────────────────────────────────────────────────────────────────────────────────────────────

/** The clause's own code — :11244 of the law, its note stripped — compiled once. */
const clauseCode = (): string => code(LAW).split('\n')[11243];
type Files = readonly { file: string; src: string }[];
function runClause(files: Files): { violations: string[]; said: string[] } {
  const compiled = ts.transpileModule(clauseCode(), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const violations: string[] = [];
  const said: string[] = [];
  new Function('violations', 'srcFiles', 'console', compiled)(violations, files, { log: (words: string): void => { said.push(words); } });
  return { violations, said };
}
/** Every .ts / .tsx file under src that is no test, with its code — the list the build's law reads. */
function lawFiles(dir = 'src'): { file: string; src: string }[] {
  return readdirSync(resolve(ROOT, dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(ROOT, rel)).isDirectory()) return name === '__tests__' || name === 'node_modules' ? [] : lawFiles(rel);
    return /\.tsx?$/.test(name) ? [{ file: rel, src: code(rel) }] : [];
  });
}

test('L1 THE CLAUSE, ON ITS LINE: the law keeps its 11,254 lines; :11244 is the exact lookup clause, whole; its single quotes pair; its note names the CHECK and the unique index and says it is no lawGuard seat', () => {
  const lines = whole(LAW).split('\n');
  assert.equal(lines.length - 1, 11254, 'the law keeps its 11,254 lines');
  const line = lines[11243];
  assert.equal(sha256(line), 'be61557388461e7cbfcbbac9cb8c6a1973bb83d35c92a68c57ccedeb074a99ec', ':11244, whole, as this step typed it');
  assert.ok(line.startsWith('{ const before = violations.length; const exactFail = (words: string): void => { violations.push(`exact lookup law: ${words} (LOOKUP-EXACT-01)`); }; const PATTERN_FILTER_ON_EMAIL = '), 'it opens as a block of its own');
  assert.ok(line.endsWith('A block on the line that stood blank here, so the script keeps its lines; not a lawGuard seat — the map law stays the last seat.'), 'its note closes the line');
  assert.equal(count(line, "'") % 2, 0, 'its single quotes pair (the activity law blanks quoted spans over the law’s own code)');
  const note = comments(LAW).split('\n')[11243];
  assert.ok(note.includes('// ── THE EXACT LOOKUP (LOOKUP-EXACT-01, Alex, 2026-12-24): AN ACCOUNT IS FOUND BY ITS EMAIL BY EQUALITY ALONE.'));
  assert.ok(note.includes('the CHECK users_email_lower_case, beside the unique index users_email_key'));
  assert.ok(note.includes('not a lawGuard seat'));
  assert.equal(count(clauseCode(), 'lawGuard('), 0, 'and its code calls no lawGuard');
  // where it stands: under the front door law's block, above the second gate
  assert.ok(lines[11242].startsWith('}); { const before = violations.length; const FD = '), ':11243 is the front door law’s block');
  assert.ok(lines[11244].startsWith('// ── THE SECOND GATE'), ':11245 opens the second gate');
  assert.equal(lines[11249], 'if (violations.length > raised) {');
});

test('L2 THE CLAUSE’S OWN CODE, RUN OVER THE TREE: every .ts and .tsx under src, tests apart — no violation, and its one ✔ line', () => {
  const tree = lawFiles();
  assert.ok(tree.length > 500, 'the tree was read');
  const { violations, said } = runClause(tree);
  assert.deepEqual(violations, []);
  assert.equal(said.length, 1);
  assert.match(said[0], /^✔ The exact lookup law passed — no file under src, tests apart, filters an email by a pattern or matches one with LIKE, ILIKE or SIMILAR TO; [1-9][0-9]* lookups find a user by its email, each by equality \(LOOKUP-EXACT-01\)\.$/);
});

test('L3 THE CLAUSE, RUN OVER MADE-UP FILES: the equality and what is no email filter pass; a pattern on an email is refused by file name, a raw pattern match too; a tree with no users lookup by email proves nothing and says so', () => {
  const EQ = { file: 'src/made-up/equality.ts', src: 'const user = await prisma.users.findFirst({ where: { email: userEmail } });' };
  const beside = (src: string, file = 'src/made-up/case.ts'): Files => [EQ, { file, src }];
  const PASSED = /^✔ The exact lookup law passed — .*; (\d+) lookups find a user by its email, each by equality \(LOOKUP-EXACT-01\)\.$/;

  // ── says nothing of ──
  const silent: readonly [string, Files, number][] = [
    ['the equality alone', [EQ], 1],
    ['a findUnique by email, typed over lines', beside('const user = await prisma.users.findUnique({\n  where: {\n    email: address,\n  },\n});'), 2],
    ['a mode on a NAME, the email an equality beside it', beside(`const user = await prisma.users.findFirst({ where: { email: userEmail, name: { equals: name, ${MODE} } } });`), 2],
    ['a mode on a name after an email filter that holds none', beside(`const rows = await prisma.guests.findMany({ where: { email: { not: null }, name: { contains: q, ${MODE} } } });`), 1],
    ['an email among a list', beside('const rows = await prisma.guests.findMany({ where: { email: { in: [first, second] } } });'), 1],
    ['plain English in a page', beside('export default function Page() { return <p>Type your email, like name@example.com — we would like to email you.</p>; }', 'src/made-up/page.tsx'), 1],
  ];
  for (const [name, files, lookups] of silent) {
    const { violations, said } = runClause(files);
    assert.deepEqual(violations, [], name);
    assert.equal(said.length, 1, name);
    assert.equal(Number(PASSED.exec(said[0])?.[1]), lookups, `${name}: its ✔ line counts the lookups`);
  }

  // ── refuses, naming the made-up file ──
  const FILTERS = 'filters an email by a pattern (mode, contains, startsWith, endsWith or search) — an account is found by its email by equality alone: where: { email: <the address, lower-cased> }. Prisma writes a case-insensitive equals as a pattern match, not an equality';
  const MATCHES = 'matches an email with LIKE, ILIKE or SIMILAR TO — a pattern, never an equality';
  const said1 = (file: string, words: string): string => `exact lookup law: ${file} ${words} (LOOKUP-EXACT-01)`;
  const refused: readonly [string, string, string][] = [
    ['the lookup as it stood, on one line', `const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, ${MODE} } } });`, FILTERS],
    ['the lookup as it stood, its call over lines', `const user = await prisma.users.findFirst({\n  where: { email: { equals: userEmail, ${MODE} } },\n});`, FILTERS],
    ['the lookup as it stood, its filter over lines', `const user = await prisma.users.findFirst({\n  where: {\n    email: {\n      equals: userEmail,\n      ${MODE},\n    },\n  },\n});`, FILTERS],
    ['contains, on an email of another table', 'const rows = await prisma.guests.findMany({ where: { email: { contains: q } } });', FILTERS],
    ['startsWith', 'const rows = await prisma.users.findMany({ where: { email: { startsWith: q } } });', FILTERS],
    ['endsWith', 'const rows = await prisma.users.findMany({ where: { email: { endsWith: q } } });', FILTERS],
    ['a raw ILIKE', 'const rows = await prisma.$queryRaw`SELECT id FROM users WHERE email ILIKE ${q}`;', MATCHES],
    ['a raw LIKE, the column after it', 'const rows = await prisma.$queryRaw`SELECT id FROM users WHERE ${q} LIKE email`;', MATCHES],
    ['a raw ilike in lower case', 'const rows = await prisma.$queryRaw`select id from users where email ilike ${q}`;', MATCHES],
  ];
  for (const [name, src, words] of refused) {
    const { violations, said } = runClause(beside(src));
    assert.deepEqual(violations, [said1('src/made-up/case.ts', words)], name);
    assert.deepEqual(said, ['✖ The exact lookup law FAILED — 1 violation(s).'], name);
  }
  // a file holding both: two violations
  const both = runClause(beside(`const a = await prisma.users.findFirst({ where: { email: { equals: userEmail, ${MODE} } } });\nconst b = await prisma.$queryRaw\`SELECT id FROM users WHERE email ILIKE \${q}\`;`));
  assert.deepEqual(both.violations, [said1('src/made-up/case.ts', FILTERS), said1('src/made-up/case.ts', MATCHES)]);
  assert.deepEqual(both.said, ['✖ The exact lookup law FAILED — 2 violation(s).']);
  // two offending files: two violations, by file name in order — whatever order they were read in
  const two = runClause([
    { file: 'src/made-up/zebra.ts', src: 'const rows = await prisma.users.findMany({ where: { email: { contains: q } } });' },
    EQ,
    { file: 'src/made-up/apple.ts', src: 'const rows = await prisma.users.findMany({ where: { email: { startsWith: q } } });' },
  ]);
  assert.deepEqual(two.violations, [said1('src/made-up/apple.ts', FILTERS), said1('src/made-up/zebra.ts', FILTERS)]);
  assert.deepEqual(two.said, ['✖ The exact lookup law FAILED — 2 violation(s).']);
  // no users lookup by email at all: the scan proves nothing, and says so
  const none = runClause([{ file: 'src/made-up/nothing.ts', src: 'export const nothing = 1;' }]);
  assert.deepEqual(none.violations, ['exact lookup law: no users lookup by email was found under src — the clause reads them, and a scan that finds none proves nothing (LOOKUP-EXACT-01)']);
  assert.deepEqual(none.said, ['✖ The exact lookup law FAILED — 1 violation(s).']);
  // it leaves what stood before it alone, and counts its own
  for (const v of [...both.violations, ...two.violations, ...none.violations]) assert.ok(v.startsWith('exact lookup law: ') && v.endsWith('(LOOKUP-EXACT-01)'), v);
});

test('L4 THE THREE LINES: the gate’s lookup at :3411, in PV_GATE at :3600 and in the scoped-read skip at :3624 is the equality, each on its own line', () => {
  const codeLines = code(LAW).split('\n');
  const notes = comments(LAW).split('\n');
  assert.equal(codeLines[3410].trimEnd(), "  'const user = await prisma.users.findFirst({ where: { email: userEmail } });',");
  assert.ok(notes[3410].includes('// LOOKUP-EXACT-01 (2026-12-24): the gate finds its user by equality (') && notes[3410].trimEnd().endsWith('until then)'), ':3411 carries its note');
  assert.ok(codeLines[3599].startsWith('const PV_GATE = /^export async function (GET|POST|PATCH|DELETE)'), ':3600 is PV_GATE');
  assert.equal(count(codeLines[3599], 'where: \\{ email: userEmail \\}(?:, select: \\{ id: true \\},)? \\}\\);'), 1, ':3600 holds the equality');
  assert.equal(count(codeLines[3599], 'insensitive'), 0);
  assert.equal(codeLines[3623].trimEnd(), "      if (m[2] === 'users' && m[3] === 'findFirst' && /where: \\{ email: userEmail \\}/.test(call.replace(/\\s+/g, ' '))) continue;");
  assert.ok(notes[3623].includes('// LOOKUP-EXACT-01 (2026-12-24): the gate’s own lookup, an equality now'), ':3624 carries its note');
  assert.equal(count(code(LAW), 'insensitive'), 1, 'the law’s code names the old filter nowhere but in the new clause’s own words');
  assert.ok(clauseCode().includes('Prisma writes a case-insensitive equals as a pattern match, not an equality'));
});

// ── THE MIGRATION ────────────────────────────────────────────────────────────────────────────────────────────

test('M1 THE MIGRATION, BY NAME: the one file of its folder — two statements, in order: the stored addresses lower-cased where they are not, then the CHECK users_email_lower_case; nothing dropped, deleted, inserted or created', () => {
  assert.deepEqual(readdirSync(resolve(ROOT, MIGRATION_DIR)), ['migration.sql']);
  const statements = code(MIGRATION).split(';').map((s) => flat(s).trim()).filter((s) => s !== '');
  assert.deepEqual(statements, [
    'UPDATE "users" SET "email" = lower("email") WHERE "email" <> lower("email")',
    'ALTER TABLE "users" ADD CONSTRAINT "users_email_lower_case" CHECK ("email" = lower("email"))',
  ]);
  assert.doesNotMatch(code(MIGRATION), /\b(DROP|DELETE|INSERT|CREATE|TRUNCATE)\b|ALTER\s+TYPE/i);
  const said = flat(comments(MIGRATION).replace(/^-- ?/gm, ''));
  for (const sentence of [
    'LOOKUP-EXACT-01 (Alex, 2026-12-24) — AN ACCOUNT\'S EMAIL IS STORED IN ONE FORM: LOWER CASE.',
    'HELD HERE, NOT BY CONVENTION — the CHECK, by name: users_email_lower_case an account\'s email equals its own lower case.',
    'THE BACKFILL, SAID: STEP 1 rewrites the email of every account whose stored address holds a capital to its lower case — that column of those rows and nothing else.',
    'nothing is merged, dropped or guessed here.',
    'No other table, column, row, type or index is read or changed.',
    'AUTHORED, NOT APPLIED to any database.',
    'Once applied it is never edited or renamed.',
  ]) assert.ok(said.includes(sentence), sentence);
});

// ── THE BOOKING LOCK ─────────────────────────────────────────────────────────────────────────────────────────

/** The eight booking-flow files whose one lookup line this step changed, each with the hash its pin held until then. */
const REPINNED: readonly (readonly [file: string, was: string])[] = [
  ['src/app/api/travel/activities/options/route.ts', '5185fd21d8a1dd2df49e1dc2e393d4a4fc1073031077d10465a0ac02ea171aef'],
  ['src/app/api/travel/liteapi/book/route.ts', '0a613de8812682e4e87d8b6cb38d1a7bc42159ab0aca1c82751f508dbf98af82'],
  ['src/app/api/travel/liteapi/flights/book/route.ts', '9c25672fa9d2120d6ff4895416c3c2aef3281e53a550e96189bbce7b7a2bad23'],
  ['src/app/api/travel/liteapi/flights/prebook/route.ts', '4dd7994bc43cbc305e3c23717d881774289b47145d70f43d3ef12796f53e0b7a'],
  ['src/app/api/reservations/[id]/cancel/route.ts', 'bec175908237033d64af8221935b92a3ad37ddc02689b233c3b745f9c32d85ad'],
  ['src/app/api/reservations/[id]/route.ts', '3cbde7c39417faad1df8d5e8981705b3ea4d4a43ffb75b4da2557fbf97da64fd'],
  ['src/app/api/reservations/unattached/route.ts', '44b5f0738beab3381fd656e31ce7b7a9082f02e679e1ae9ff6d1b1538f969634'],
  ['src/app/api/trips/[id]/reservations/route.ts', '8330e076bcee9acfbf0ccb02dfd58fe311dd1f7c8093bdd8d2d567e37c978c77'],
];
const REPIN_NOTE = "  // LOOKUP-EXACT-01 (2026-12-24): re-pinned — the caller's account is found by equality (where: { email: userEmail }): that one line, and nothing else in the file. No search, prebook, book, pay or cancel call changed.";

test('B1 THE BOOKING LOCK: each of the eight files is pinned at its own hash as it stands, its pin directly under this step’s two dated lines — the second naming the hash it held; each holds the equality once and the old filter nowhere', () => {
  const flow = whole(FLOW).split('\n');
  assert.equal(flow.length - 1, 630, 'the lock’s file: its 614 lines and this step’s sixteen');
  assert.equal(count(whole(FLOW), 'LOOKUP-EXACT-01'), 8);
  for (const [file, was] of REPINNED) {
    const pins = BOOKING_FLOW_FILES.filter((p) => p.file === file);
    assert.equal(pins.length, 1, `${file}: pinned once`);
    const now = bookingFlowSha256(whole(file));
    assert.equal(pins[0].sha256, now, `${file}: its pin is its own hash as it stands`);
    assert.notEqual(now, was, `${file}: re-pinned`);
    const at = flow.indexOf(`  { file: '${file}', sha256: '${now}' },`);
    assert.ok(at >= 2, `${file}: its pin stands on a line of the lock`);
    assert.equal(flow[at - 2], REPIN_NOTE, `${file}: the dated line above its pin`);
    assert.match(flow[at - 1], /^  \/\/ Was [0-9a-f]{64} at main [0-9a-f]{8}\.$/, `${file}: and the line naming what it held`);
    assert.ok(flow[at - 1].startsWith(`  // Was ${was} at main `), `${file}: the hash it held`);
    assert.equal(count(code(file), 'where: { email: userEmail }'), 1, `${file}: the equality, once`);
    assert.equal(count(whole(file), 'insensitive'), 0, `${file}: the old filter nowhere`);
  }
});

// ── THE FOUR COMMENTS ────────────────────────────────────────────────────────────────────────────────────────

test('C1 THE FOUR COMMENTS: each says the lookup as it is — by equality — at its own line', () => {
  const at = (file: string, line: number): string => whole(file).split('\n')[line - 1];
  assert.equal(at('src/app/api/transactions/route.ts', 14), '    // LOOKUP-EXACT-01 (2026-12-24): the user, by equality on the lower-cased address the cookie was signed for');
  assert.equal(at('src/app/api/auth/me/route.ts', 18), '    // LOOKUP-EXACT-01 (2026-12-24): by equality on the lower-cased address — as the login finds it');
  assert.equal(at(OPTIONS, 107), "        // LOOKUP-EXACT-01 (2026-12-24): the user whose address IS this one — by equality; the provider's address is lower-cased (providerEmail.ts), as every stored one is");
  const guests = at('src/app/api/operations/hosted-events/guests/route.ts', 18);
  assert.ok(guests.startsWith(' *   (b) their user row, by email, by equality (LOOKUP-EXACT-01, 2026-12-24), as the hosting route reads it → none: 404 { error: \'User not found\' }.'), guests);
  for (const file of ['src/app/api/transactions/route.ts', 'src/app/api/auth/me/route.ts', OPTIONS, 'src/app/api/operations/hosted-events/guests/route.ts']) assert.doesNotMatch(comments(file), /case-insensitive/i, file);
});

// ── THE ADDRESS IS HANDED LOWER-CASED ────────────────────────────────────────────────────────────────────────

test('G1 THE ADDRESS IS HANDED LOWER-CASED: sign-up, resend and both providers hand it trimmed and lower-cased (run); the cookie’s reader, the login and the admin gate do (by content)', async () => {
  assert.equal(parseRegistration({ email: '  Kite@Made-Up.Example ', password: 'made-up-password', name: 'Kite' }).email, 'kite@made-up.example');
  assert.deepEqual(googleVouchOf('  Kite@Made-Up.Example ', { email: 'KITE@made-up.example', email_verified: true }), { ok: true, email: 'kite@made-up.example' });
  assert.deepEqual(githubVouchOf(' Kite@Made-Up.EXAMPLE  ', [{ email: 'kite@Made-Up.example', verified: true }]), { ok: true, email: 'kite@made-up.example' });

  const asked: unknown[] = [];
  const deps: SignupDeps = {
    findUserByEmail: async (email) => { asked.push(email); return { id: 'made-up-user', email: 'kite@made-up.example', name: 'Kite', email_verified_at: new Date('2026-01-02T03:04:05.000Z') }; },
    hashPassword: async () => 'made-up-hash',
    newId: () => assert.fail('a taken address makes no row'),
    createUser: async () => assert.fail('a taken address makes no row'),
    mintToken: () => assert.fail('a taken address mints no link'),
    storeToken: async () => assert.fail('a taken address stores no link'),
    verifyUrl: () => assert.fail('a taken address has no link'),
    sendMail: async () => ({ sent: true, id: 'made-up-mail' }),
  };
  assert.equal((await signupOutcome(deps, { email: '  Kite@Made-Up.Example ', password: 'made-up-password', name: 'Kite' })).path, 'taken');
  assert.equal((await resendOutcome(deps, { email: ' KITE@Made-Up.Example  ' })).path, 'verified');
  assert.deepEqual(asked, ['kite@made-up.example', 'kite@made-up.example'], 'each asked for the trimmed, lower-cased address');

  // by content
  const reader = functionBody(code(COOKIE_AUTH), 'getVerifiedEmail');
  assert.ok(reader !== null);
  assert.equal(count(code(COOKIE_AUTH), 'return email ? email.toLowerCase() : null;'), 1);
  assert.equal(count(reader!, 'return email ? email.toLowerCase() : null;'), 1, 'in getVerifiedEmail');
  assert.equal(count(reader!, 'return '), 2, 'its only other return is the missing cookie’s null');
  const login = code(LOGIN);
  assert.equal(count(login, 'email = email.toLowerCase().trim();'), 1);
  assert.ok(login.indexOf('email = email.toLowerCase().trim();') < login.indexOf('prisma.users.findFirst('), 'before its lookup');
  assert.equal(count(login, 'prisma.users.'), 1, 'its one lookup');
  const admin = functionBody(code(REQUIRE_ADMIN), 'requireAdmin');
  assert.ok(admin !== null);
  assert.equal(count(admin!, 'const userEmail = await getVerifiedEmail();'), 1);
  assert.equal(count(admin!, 'userEmail ='), 1, 'never re-assigned');
  assert.match(admin!, /return userEmail;\s*\}\s*$/, 'the admin gate returns getVerifiedEmail’s own value');
});

// ── THE DOORS, RUN ───────────────────────────────────────────────────────────────────────────────────────────

type Row = Record<string, unknown>;
type UsersWorld = { users: Row[]; log: string[]; asked: unknown[]; made: Row[]; updated: unknown[] };
/**
 * A stand-in users table: findFirst finds a row only where the row's email IS the where's email (===), and fails the test
 * where the where's email is no string.
 */
function usersOf(world: UsersWorld) {
  return {
    findFirst: async (args: { where: { email: unknown } }): Promise<Row | null> => {
      world.log.push('users.findFirst');
      world.asked.push(args);
      assert.equal(typeof args.where.email, 'string', 'the where’s email is a string — the address itself');
      return world.users.find((u) => u.email === args.where.email) ?? null;
    },
    create: async (args: { data: Row }): Promise<Row> => { world.log.push('users.create'); world.made.push(args.data); world.users.push(args.data); return args.data; },
    update: async (args: unknown): Promise<Row> => { world.log.push('users.update'); world.updated.push(args); return {}; },
  };
}
const KITE = 'kite@made-up.example';
const KITE_ROW = (): Row => ({ id: 'made-up-kite', email: KITE, name: 'Kite', email_verified_at: new Date('2026-01-02T03:04:05.000Z') });
const worldOf = (): UsersWorld => ({ users: [KITE_ROW()], log: [], asked: [], made: [], updated: [] });

type Attempt = { user: Row; account: Row | null; profile?: unknown };
type SignIn = (attempt: Attempt) => Promise<boolean | string>;
/** buildAuthOptions' own signIn over the stand-in: a Google sign-in, or a GitHub one new here, vouched for `address`. */
async function signInAs(world: UsersWorld, provider: 'google' | 'github', address: string): Promise<{ result: unknown; cookies: string[] }> {
  const cookies: string[] = [];
  const prisma = { account: { findUnique: async (): Promise<null> => { world.log.push('account.findUnique'); return null; } }, users: usersOf(world) };
  const deps: AuthOptionDeps = {
    prisma: prisma as unknown as PrismaClient,
    setSessionCookie: async (value) => { cookies.push(value); },
    clearSessionCookie: async () => { throw new Error('a sign-in must not clear the cookie'); },
    newId: () => 'made-up-new-id',
    githubEmails: async () => [{ email: address, primary: true, verified: true, visibility: 'private' }],
  };
  const signIn = buildAuthOptions(deps).callbacks?.signIn;
  if (typeof signIn !== 'function') return assert.fail('the options carry a signIn callback');
  const attempt: Attempt = provider === 'google'
    ? { user: { id: 'made-up-provider-user', name: 'Made Up', email: address }, account: { provider: 'google', type: 'oauth', providerAccountId: 'made-up-sub', access_token: 'made-up-token' }, profile: { sub: 'made-up-sub', name: 'Made Up', email: address, email_verified: true } }
    : { user: { id: 'made-up-provider-user', name: 'Made Up', email: address }, account: { provider: 'github', type: 'oauth', providerAccountId: '101', access_token: 'made-up-token' }, profile: { id: 101, login: 'made-up-login', name: 'Made Up', email: null } };
  const result = await (signIn as unknown as SignIn)(attempt);
  return { result, cookies };
}

test('D1a THE GOOGLE AND GITHUB SIGN-IN, RUN: the account’s own address finds it; a different address is a different account', async () => {
  for (const provider of ['google', 'github'] as const) {
    // the account's own address
    const own = worldOf();
    const mine = await signInAs(own, provider, KITE);
    assert.deepEqual(own.asked, [{ where: { email: KITE } }], `${provider}: users.findFirst asked exactly for the address`);
    assert.deepEqual([mine.result, own.made, own.updated, mine.cookies], [true, [], [], [signCookie(KITE)]], `${provider}: the account found — no row made, the cookie signed for the address`);
    // a different address is a different account
    for (const other of ['k_te@made-up.example', 'k%te@made-up.example']) {
      const world = worldOf();
      const before = JSON.stringify(world.users[0]);
      const theirs = await signInAs(world, provider, other);
      assert.deepEqual(world.asked, [{ where: { email: other } }], `${provider} ${other}: a different address is a different account`);
      assert.equal(theirs.result, true);
      assert.equal(world.made.length, 1, `${provider} ${other}: a different address is a different account`);
      assert.deepEqual([world.made[0].id, world.made[0].email], ['made-up-new-id', other], `${provider} ${other}: a different address is a different account`);
      assert.deepEqual(world.updated, [], `${provider} ${other}: a different address is a different account`);
      assert.equal(JSON.stringify(world.users[0]), before, `${provider} ${other}: a different address is a different account`);
      assert.deepEqual(theirs.cookies, [signCookie(other)], `${provider} ${other}: a different address is a different account`);
    }
  }
});

type LoginAnswer = { status: number; body: Row; cookies: unknown[][] };
type LoginWorld = UsersWorld & { signed: string[]; compared: [unknown, unknown][] };
const STORED_HASH = `$2a$12$${'m'.repeat(53)}`;
/** The login route, its code transpiled and run with every import handed in: the stand-in users table, and this file's own bcrypt, rate limit and cookie. */
function loginOf(world: LoginWorld): (request: unknown) => Promise<LoginAnswer> {
  class RateLimitError extends Error { retryAfterSeconds = 1; }
  const hand = (name: string): unknown => {
    switch (name) {
      case 'next/server': return { NextResponse: { json: (body: Row, init?: { status?: number }): LoginAnswer & { cookies: unknown } => { const cookies: unknown[][] = []; return Object.assign({ status: init?.status ?? 200, body }, { cookies: Object.assign(cookies, { set: (...args: unknown[]): void => { cookies.push(args); } }) }); } } };
      case 'bcryptjs': return { __esModule: true, default: { compare: async (password: unknown, hash: unknown): Promise<boolean> => { world.compared.push([password, hash]); return password === 'made-up-password' && hash === STORED_HASH; } } };
      case '@/lib/prisma': return { prisma: { users: usersOf(world) } };
      case '@/lib/cookie-auth': return { signCookie: (value: string): string => { world.signed.push(value); return `signed:${value}`; } };
      case '@/lib/rateLimit': return { rateLimit: async (): Promise<void> => { world.log.push('rateLimit'); }, RateLimitError };
      case '@/lib/auth/verification': return verification;
      case '@/lib/auth/registration': return { SIGNUP_LANDING };
      default: throw new Error(`lookupExact01: ${LOGIN} imports ${name} — not one of the seven it is handed`);
    }
  };
  const js = ts.transpileModule(code(LOGIN), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  const exported: Record<string, unknown> = {};
  new Function('require', 'exports', js)(hand, exported);
  return exported.POST as (request: unknown) => Promise<LoginAnswer>;
}
const posted = (body: unknown): unknown => ({ headers: { get: (): null => null }, json: async (): Promise<unknown> => body });
const loginWorld = (): LoginWorld => ({ users: [{ ...KITE_ROW(), password: STORED_HASH }], log: [], asked: [], made: [], updated: [], signed: [], compared: [] });

test('D1b LOGIN, RUN: an address typed padded and in capitals is asked for lower-cased and trimmed, by equality — 200; an email that is no string is the handler’s own fault answer with no users query; no email is its 401 with none', async (t: TestContext) => {
  t.mock.method(console, 'error', () => {});
  assert.equal(STORED_HASH.length, 60, 'a stored hash as the route reads one');
  const world = loginWorld();
  const ok = await loginOf(world)(posted({ email: ' Kite@Made-Up.Example ', password: 'made-up-password' }));
  assert.deepEqual(world.asked, [{ where: { email: KITE } }], 'users.findFirst asked exactly for the lower-cased, trimmed address');
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.body, { success: true, landing: SIGNUP_LANDING, user: { email: KITE, name: 'Kite' } });
  assert.deepEqual([world.compared, world.signed], [[['made-up-password', STORED_HASH]], [KITE]], 'the stored hash compared; the cookie signed for the stored address');
  assert.equal(ok.cookies.length, 1);

  for (const email of [{ contains: '' }, ['kite@made-up.example'], 7]) {
    const odd = loginWorld();
    const answer = await loginOf(odd)(posted({ email, password: 'made-up-password' }));
    assert.deepEqual([answer.status, answer.body], [500, { error: 'Failed to login' }], `${JSON.stringify(email)}: the handler’s fault answer, as it stands`);
    assert.deepEqual([odd.log, odd.asked, odd.signed], [['rateLimit'], [], []], `${JSON.stringify(email)}: no users query`);
  }
  for (const body of [{ password: 'made-up-password' }, { email: '', password: 'made-up-password' }]) {
    const none = loginWorld();
    const answer = await loginOf(none)(posted(body));
    assert.deepEqual([answer.status, answer.body], [401, { error: LOGIN_FAILED }]);
    assert.deepEqual([none.log, none.asked], [['rateLimit'], []], 'no email: no query');
  }
});

test('D1c SIGN-UP AND RESEND, BY CONTENT: each route’s port asks for the address itself', () => {
  for (const file of [SIGNUP, RESEND]) {
    const route = flat(code(file));
    assert.equal(count(route, 'prisma.users.findFirst({ where: { email: email }, select:'), 1, file);
    assert.equal(count(route, 'prisma.users.findFirst('), 1, `${file}: its one lookup`);
    assert.equal(count(route, 'insensitive'), 0, file);
  }
});
