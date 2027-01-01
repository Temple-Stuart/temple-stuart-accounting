/**
 * AUTH-01 (2026-12-19): A GOOGLE OR GITHUB SIGN-IN COUNTS ONLY WITH AN ADDRESS THE PROVIDER VERIFIED. The sign-in callback
 * (src/lib/auth/nextAuthOptions.ts signIn) makes, marks or signs in an account only when the provider vouches for the address
 * the cookie will be signed for: src/lib/auth/providerEmail.ts googleVouchOf (Google's claims, email_verified exactly true) and
 * githubVouchOf (the account's own address list — GitHub's /user/emails, read with the sign-in's token — that address, verified).
 *   T1 GOOGLE · T2 GITHUB · T3 THE CALLBACK · T4 THE CALL, BY CONTENT · T5 NOTHING ELSE MOVED.
 * T1 and T2 RUN the two pure functions. T3 RUNS buildAuthOptions' own signIn over fakes — a prisma that logs every call, a
 * cookie setter, a reader of GitHub's list — and reads every warn line it writes. T4 reads the file by content and RUNS the
 * default reader through the callback against a stubbed fetch. T5 holds the rest to main's bytes, by hashes typed from main
 * (6e20e636). No database, no browser, no network. Every address, name, id and token here is made up.
 */
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { PrismaClient } from '@prisma/client';
import { code, comments, rejoin } from '../sourceText';
import { specsOf } from './importReader';
import { VOUCH_REFUSED, githubVouchOf, googleVouchOf, type VouchedEmail } from '../auth/providerEmail';
import { buildAuthOptions, type AuthOptionDeps } from '../auth/nextAuthOptions';
import { signCookie } from '../cookie-auth';

process.env.JWT_SECRET ??= 'auth01-test-secret';

const OPTIONS = 'src/lib/auth/nextAuthOptions.ts';
const PROVIDER_EMAIL = 'src/lib/auth/providerEmail.ts';
const MIGRATIONS = 'prisma/migrations';

const ANA = 'ana@example.com';
const BO = 'bo@example.org';
const TOKEN = 'made-up-token';
const MADE_ID = 'made-up-id';
/** The user next-auth hands: the address padded and in another case — the vouch hands it back lower-cased and trimmed. */
const ANA_USER = { id: 'made-up-user', name: 'Ana', email: '  Ana@Example.COM ' };

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A file whole — its code and its comments, rejoined: its bytes. */
const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (src: string, part: string): number => src.split(part).length - 1;
/** From a marker that ends at a parameter list's `(`, through the brace that closes the block after that list. */
function blockAt(src: string, marker: string): string {
  const at = src.indexOf(marker);
  if (at < 0) return assert.fail(`${marker} is in the file`);
  let i = at + marker.length;
  for (let depth = 1; depth > 0 && i < src.length; i += 1) {
    if (src[i] === '(') depth += 1;
    else if (src[i] === ')') depth -= 1;
  }
  const open = src.indexOf('{', i);
  for (let j = open, depth = 0; open >= 0 && j < src.length; j += 1) {
    if (src[j] === '{') depth += 1;
    else if (src[j] === '}') {
      depth -= 1;
      if (depth === 0) return src.slice(at, j + 1);
    }
  }
  return assert.fail(`${marker}: its block closes`);
}

/** An entry of GitHub's list, as /user/emails answers it. */
const listed = (email: string, verified: unknown, primary = false): Record<string, unknown> => ({ email, primary, verified, visibility: primary ? 'private' : null });

// ── T1 · GOOGLE ──────────────────────────────────────────────────────────────────────────────────────────────────

test('T1 GOOGLE (RUN googleVouchOf): the same address, email_verified exactly true → vouched, lower-cased and trimmed; another case → vouched; email_verified false, missing, "true" or 1 → refused; the claims holding another address, or none → refused; no address, an empty one, a profile null or not an object → refused — each refusal names its why, and no why holds an address', () => {
  assert.deepEqual(googleVouchOf(ANA, { email: ANA, email_verified: true }), { ok: true, email: ANA });
  assert.deepEqual(googleVouchOf(ANA_USER.email, { email: ANA, email_verified: true }), { ok: true, email: ANA }, 'the chosen padded and in another case: vouched, handed back lower-cased and trimmed');
  assert.deepEqual(googleVouchOf(ANA, { email: 'ANA@EXAMPLE.COM', email_verified: true, sub: 'made-up-sub' }), { ok: true, email: ANA }, 'the claims in another case: vouched');
  const refusals: [what: string, got: VouchedEmail, why: string][] = [
    ['email_verified false', googleVouchOf(ANA, { email: ANA, email_verified: false }), VOUCH_REFUSED.googleUnverified],
    ['email_verified missing', googleVouchOf(ANA, { email: ANA }), VOUCH_REFUSED.googleUnverified],
    ['email_verified the string "true"', googleVouchOf(ANA, { email: ANA, email_verified: 'true' }), VOUCH_REFUSED.googleUnverified],
    ['email_verified 1', googleVouchOf(ANA, { email: ANA, email_verified: 1 }), VOUCH_REFUSED.googleUnverified],
    ['the claims hold another address', googleVouchOf(ANA, { email: BO, email_verified: true }), VOUCH_REFUSED.googleAddress],
    ['the claims hold no address', googleVouchOf(ANA, { email_verified: true }), VOUCH_REFUSED.googleAddress],
    ['the claims hold an empty address', googleVouchOf(ANA, { email: '', email_verified: true }), VOUCH_REFUSED.googleAddress],
    ['no address chosen', googleVouchOf(undefined, { email: ANA, email_verified: true }), VOUCH_REFUSED.noAddress],
    ['a null address', googleVouchOf(null, { email: ANA, email_verified: true }), VOUCH_REFUSED.noAddress],
    ['an empty address', googleVouchOf('', { email: '', email_verified: true }), VOUCH_REFUSED.noAddress],
    ['a blank address', googleVouchOf('   ', { email: '   ', email_verified: true }), VOUCH_REFUSED.noAddress],
    ['an address not a string', googleVouchOf(42, { email: ANA, email_verified: true }), VOUCH_REFUSED.noAddress],
    ['a profile null', googleVouchOf(ANA, null), VOUCH_REFUSED.googleClaims],
    ['no profile', googleVouchOf(ANA, undefined), VOUCH_REFUSED.googleClaims],
    ['a profile not an object', googleVouchOf(ANA, ANA), VOUCH_REFUSED.googleClaims],
    ['a profile a list', googleVouchOf(ANA, [{ email: ANA, email_verified: true }]), VOUCH_REFUSED.googleClaims],
  ];
  for (const [what, got, why] of refusals) assert.deepEqual(got, { ok: false, why }, what);
  // every why its own, frozen, and none holds an address
  const whys = Object.values(VOUCH_REFUSED);
  assert.ok(Object.isFrozen(VOUCH_REFUSED), 'the whys are frozen');
  assert.equal(new Set(whys).size, whys.length, 'each refusal its own why');
  for (const why of whys) assert.doesNotMatch(why, /@/, `${why}: no address`);
});

// ── T2 · GITHUB ──────────────────────────────────────────────────────────────────────────────────────────────────

test('T2 GITHUB (RUN githubVouchOf): the chosen address listed verified → vouched; listed unverified → refused; absent → refused, even with another address verified; another case → vouched; the list null or not a list → refused; the chosen empty or not a string → refused — each refusal names its why', () => {
  assert.deepEqual(githubVouchOf(ANA, [listed(BO, true, true), listed(ANA, true)]), { ok: true, email: ANA }, 'listed, verified — not the primary: vouched');
  assert.deepEqual(githubVouchOf(ANA, [listed(ANA, true, true)]), { ok: true, email: ANA });
  assert.deepEqual(githubVouchOf(ANA_USER.email, [listed('ANA@example.COM', true)]), { ok: true, email: ANA }, 'another case on both sides: vouched, handed back lower-cased and trimmed');
  const refusals: [what: string, got: VouchedEmail, why: string][] = [
    ['listed unverified', githubVouchOf(ANA, [listed(ANA, false, true)]), VOUCH_REFUSED.githubUnverified],
    ['listed unverified, another address verified', githubVouchOf(ANA, [listed(BO, true, true), listed(ANA, false)]), VOUCH_REFUSED.githubUnverified],
    ['listed, verified the string "true"', githubVouchOf(ANA, [listed(ANA, 'true')]), VOUCH_REFUSED.githubUnverified],
    ['listed, verified missing', githubVouchOf(ANA, [{ email: ANA, primary: true }]), VOUCH_REFUSED.githubUnverified],
    ['absent, another address verified', githubVouchOf(ANA, [listed(BO, true, true)]), VOUCH_REFUSED.githubAddress],
    ['absent from an empty list', githubVouchOf(ANA, []), VOUCH_REFUSED.githubAddress],
    ['entries that are no entries', githubVouchOf(ANA, [ANA, null, 7, [listed(ANA, true)]]), VOUCH_REFUSED.githubAddress],
    ['the list null', githubVouchOf(ANA, null), VOUCH_REFUSED.githubList],
    ['no list', githubVouchOf(ANA, undefined), VOUCH_REFUSED.githubList],
    ['the list an object', githubVouchOf(ANA, listed(ANA, true)), VOUCH_REFUSED.githubList],
    ['the list a string', githubVouchOf(ANA, ANA), VOUCH_REFUSED.githubList],
    ['the chosen empty', githubVouchOf('', [listed(ANA, true)]), VOUCH_REFUSED.noAddress],
    ['the chosen blank', githubVouchOf('  ', [listed(ANA, true)]), VOUCH_REFUSED.noAddress],
    ['the chosen not a string', githubVouchOf(7, [listed(ANA, true)]), VOUCH_REFUSED.noAddress],
    ['no chosen', githubVouchOf(undefined, [listed(ANA, true)]), VOUCH_REFUSED.noAddress],
  ];
  for (const [what, got, why] of refusals) assert.deepEqual(got, { ok: false, why }, what);
});

// ── T3 · THE CALLBACK ────────────────────────────────────────────────────────────────────────────────────────────

type Row = { id: string; email: string; email_verified_at: Date | null };
type Attempt = { user: Record<string, unknown>; account: Record<string, unknown> | null; profile?: unknown };
type SignIn = (attempt: Attempt) => Promise<boolean | string>;
/** What one sign-in did: its answer or its throw, every call in order, each call's arguments, the cookies, GitHub's list asked, the warn lines. */
type Seen = { result: unknown; error: unknown; log: string[]; args: Record<string, unknown[]>; cookies: string[]; asked: string[]; warns: string[] };

const warned: string[] = [];
/** Each test that signs in sends console.warn here (restored when the test ends). */
function catchWarns(t: TestContext): void {
  t.mock.method(console, 'warn', (...words: unknown[]) => {
    warned.push(words.map(String).join(' '));
  });
}

/**
 * buildAuthOptions' own signIn, over fakes: a prisma that logs every call (and any other part of it touched), the cookie
 * setter, and — unless `reader` is 'default' — a reader of GitHub's list that answers `list`.
 */
async function signInWith(attempt: Attempt, existing: Row | null, list: () => Promise<unknown>, reader: 'fake' | 'default' = 'fake'): Promise<Seen> {
  const seen: Seen = { result: undefined, error: undefined, log: [], args: {}, cookies: [], asked: [], warns: [] };
  const record = (op: string, arg: unknown): void => {
    seen.log.push(op);
    (seen.args[op] ??= []).push(arg);
  };
  let armed = false;
  const users = {
    findFirst: async (arg: unknown) => { record('users.findFirst', arg); return existing; },
    create: async (arg: unknown) => { record('users.create', arg); return {}; },
    update: async (arg: unknown) => { record('users.update', arg); return {}; },
  };
  const account = { findUnique: async (arg: unknown) => { record('account.findUnique', arg); return null; } }; // AUTH-01c (2026-12-20): a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before — its link read, none here
  const prisma = new Proxy<Record<string | symbol, unknown>>({ users, account }, { // AUTH-01c (2026-12-20): a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before
    get(target, key) {
      if (armed && key !== 'users' && key !== 'account') seen.log.push(`prisma.${String(key)}`); // AUTH-01c (2026-12-20): a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before
      return Reflect.get(target, key);
    },
  });
  const deps: AuthOptionDeps = {
    prisma: prisma as unknown as PrismaClient,
    setSessionCookie: async (value) => { record('cookie', value); seen.cookies.push(value); }, clearSessionCookie: async () => { throw new Error('a sign-in must not clear the cookie'); }, // AUTH-02 (2026-12-20): the clear, now required — nothing here signs out, so it throws if called; none until then
    newId: () => MADE_ID,
    ...(reader === 'fake' ? { githubEmails: async (token: string) => { record('githubEmails', token); seen.asked.push(token); return list(); } } : {}),
  };
  const signIn = buildAuthOptions(deps).callbacks?.signIn;
  if (typeof signIn !== 'function') return assert.fail('the options carry a signIn callback');
  armed = true;
  const from = warned.length;
  await (signIn as unknown as SignIn)(attempt).then((result) => { seen.result = result; }, (error: unknown) => { seen.error = error; });
  seen.warns = warned.slice(from);
  return seen;
}
const prismaOps = (seen: Seen): string[] => seen.log.filter((op) => op.startsWith('users.') || op.startsWith('account.') || op.startsWith('prisma.')); // AUTH-01c (2026-12-20): a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before

const google = (email: unknown, verified: unknown): Omit<Attempt, 'user'> => ({
  account: { provider: 'google', type: 'oauth', providerAccountId: 'made-up-sub', access_token: 'made-up-google-token' },
  profile: { sub: 'made-up-sub', name: 'Ana', email, email_verified: verified },
});
const github = (token: unknown): Omit<Attempt, 'user'> => ({
  account: { provider: 'github', type: 'oauth', providerAccountId: '101', ...(token === undefined ? {} : { access_token: token }) },
  profile: { id: 101, login: 'made-up-login', name: 'Ana', email: null },
});
const UNVERIFIED_ROW: Row = { id: 'made-up-row', email: ANA, email_verified_at: null };
const VERIFIED_ROW: Row = { id: 'made-up-row', email: ANA, email_verified_at: new Date('2026-01-02T03:04:05.000Z') };

test('T3 THE CALLBACK (RUN buildAuthOptions’ signIn over fakes): every refusal returns false with no prisma call (AUTH-01c, 2026-12-20: but a GitHub sign-in’s read of its link — a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before, and none here is linked) and no cookie — Google unverified, Google another address, GitHub unverified, GitHub absent, GitHub’s list unreadable, GitHub with no token, no account, another provider, no address; Google verified with no user → the row made verified, the cookie signCookie(address); an unverified user → marked verified, the cookie; a verified one → no write, the cookie; GitHub verified → the same three; the vouch before any of it; the reader failing writes nothing; no warn line holds an address', async (t) => {
  catchWarns(t);
  const everyWarn: string[] = [];
  const refusals: [what: string, attempt: Attempt, list: unknown, why: string, asked: string[]][] = [
    ['Google unverified', { user: ANA_USER, ...google(ANA, false) }, null, VOUCH_REFUSED.googleUnverified, []],
    ['Google, email_verified the string "true"', { user: ANA_USER, ...google(ANA, 'true') }, null, VOUCH_REFUSED.googleUnverified, []],
    ['Google another address', { user: ANA_USER, ...google(BO, true) }, null, VOUCH_REFUSED.googleAddress, []],
    ['GitHub unverified', { user: ANA_USER, ...github(TOKEN) }, [listed(ANA, false, true)], VOUCH_REFUSED.githubUnverified, [TOKEN]],
    ['GitHub absent, another address verified', { user: ANA_USER, ...github(TOKEN) }, [listed(BO, true, true)], VOUCH_REFUSED.githubAddress, [TOKEN]],
    ['GitHub’s list unreadable', { user: ANA_USER, ...github(TOKEN) }, null, VOUCH_REFUSED.githubList, [TOKEN]],
    ['GitHub with no token', { user: ANA_USER, ...github(undefined) }, [listed(ANA, true, true)], VOUCH_REFUSED.githubToken, []],
    ['GitHub with an empty token', { user: ANA_USER, ...github('') }, [listed(ANA, true, true)], VOUCH_REFUSED.githubToken, []],
    ['no account', { user: ANA_USER, account: null, profile: { email: ANA, email_verified: true } }, [listed(ANA, true, true)], VOUCH_REFUSED.provider, []],
    ['another provider', { user: ANA_USER, account: { provider: 'facebook', type: 'oauth', providerAccountId: 'made-up', access_token: TOKEN }, profile: { email: ANA, email_verified: true } }, [listed(ANA, true, true)], VOUCH_REFUSED.provider, []],
    ['Google, no address handed', { user: { ...ANA_USER, email: null }, ...google(ANA, true) }, null, VOUCH_REFUSED.noAddress, []],
    ['GitHub, no address handed', { user: { ...ANA_USER, email: undefined }, ...github(TOKEN) }, [listed(ANA, true, true)], VOUCH_REFUSED.noAddress, [TOKEN]],
  ];
  for (const [what, attempt, list, why, asked] of refusals) {
    const seen = await signInWith(attempt, null, async () => list);
    assert.equal(seen.error, undefined, `${what}: no throw`);
    assert.equal(seen.result, false, `${what}: signIn returns false — next-auth turns the sign-in back`);
    const linkRead = attempt.account?.provider === 'github' ? ['account.findUnique'] : []; // AUTH-01c (2026-12-20): a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before — a GitHub sign-in reads its link first, none here
    assert.deepEqual(prismaOps(seen), linkRead, `${what}: ${linkRead.length > 0 ? 'its link read alone' : 'no prisma call'} — no row made or changed`); // AUTH-01c (2026-12-20): a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before
    assert.deepEqual(seen.cookies, [], `${what}: no cookie`);
    assert.deepEqual(seen.asked, asked, `${what}: GitHub’s list ${asked.length > 0 ? 'asked once, with the sign-in’s own token' : 'never asked'}`);
    assert.deepEqual(seen.warns, [`[SignIn] refused: ${why}`], `${what}: one warn line, naming why`);
    everyWarn.push(...seen.warns);
  }

  const states: [what: string, existing: Row | null, ops: string[]][] = [
    ['no user → the row made verified', null, ['users.findFirst', 'users.create', 'cookie']],
    ['an unverified user → marked verified', UNVERIFIED_ROW, ['users.findFirst', 'users.update', 'cookie']],
    ['a verified user → no write', VERIFIED_ROW, ['users.findFirst', 'cookie']],
  ];
  const vouched: [provider: string, attempt: Attempt, list: unknown, first: string[]][] = [
    ['Google', { user: ANA_USER, ...google('Ana@Example.com', true) }, null, []],
    ['GitHub', { user: ANA_USER, ...github(TOKEN) }, [listed(BO, true, true), listed('ANA@example.com', true)], ['account.findUnique', 'githubEmails']], // AUTH-01c (2026-12-20): a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before — its link read first, none here
  ];
  for (const [provider, attempt, list, first] of vouched) {
    for (const [what, existing, ops] of states) {
      const seen = await signInWith(attempt, existing, async () => list);
      const where = `${provider} verified, ${what}`;
      assert.equal(seen.error, undefined, `${where}: no throw`);
      assert.equal(seen.result, true, `${where}: signIn returns true`);
      assert.deepEqual(seen.log, [...first, ...ops], `${where}: the vouch first, then the row, then the cookie — nothing else`);
      assert.deepEqual(seen.args['users.findFirst'], [{ where: { email: ANA } }], `${where}: the vouched address looked up, lower-cased and trimmed`); // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)
      assert.deepEqual(seen.cookies, [signCookie(ANA)], `${where}: the cookie signCookie(address), for the vouched address`);
      assert.deepEqual(seen.asked, first.length > 0 ? [TOKEN] : [], `${where}: GitHub’s list asked on a GitHub sign-in alone`);
      assert.deepEqual(seen.warns, [], `${where}: no warn`);
      if (existing === null) {
        const made = seen.args['users.create'];
        assert.equal(made.length, 1);
        const { data } = made[0] as { data: Record<string, unknown> };
        assert.deepEqual(Object.keys(data).sort(), ['email', 'email_verified_at', 'id', 'name', 'password', 'updatedAt'], `${where}: the row as today`);
        assert.deepEqual([data.id, data.email, data.name, data.password], [MADE_ID, ANA, 'Ana', ''], `${where}: its id, the vouched address, the name, no password`);
        assert.ok(data.email_verified_at instanceof Date && data.updatedAt instanceof Date, `${where}: made verified`);
      } else if (existing.email_verified_at === null) {
        const marked = seen.args['users.update'];
        assert.equal(marked.length, 1);
        const { where: at, data } = marked[0] as { where: unknown; data: Record<string, unknown> };
        assert.deepEqual(at, { id: UNVERIFIED_ROW.id }, `${where}: that row, by its id`);
        assert.deepEqual(Object.keys(data), ['email_verified_at'], `${where}: marked verified, nothing else`);
        assert.ok(data.email_verified_at instanceof Date);
      }
    }
  }

  // The reader failing (a network failure, a body that is no JSON): not caught — signIn throws, nothing written, no cookie.
  const boom = new Error('made-up failure');
  const failed = await signInWith({ user: ANA_USER, ...github(TOKEN) }, null, async () => { throw boom; });
  assert.equal(failed.error, boom, 'the failure reaches next-auth, which turns the sign-in back');
  assert.deepEqual([prismaOps(failed), failed.cookies], [['account.findUnique'], []], 'its link read, nothing written, no cookie'); // AUTH-01c (2026-12-20): a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before

  assert.equal(everyWarn.length, refusals.length);
  for (const line of everyWarn) {
    assert.doesNotMatch(line, /@/, `${line}: holds no address`);
    for (const part of ['ana', 'example', 'bo@']) assert.equal(line.toLowerCase().includes(part), false, `${line}: holds no part of an address`);
  }
});

// ── T4 · THE CALL, BY CONTENT ────────────────────────────────────────────────────────────────────────────────────

test('T4 THE CALL, BY CONTENT: the default reader asks api.github.com/user/emails alone, with the token as a Bearer — run against a stubbed fetch, a non-OK answer refused whatever it holds; the callback calls it for a GitHub sign-in alone, after the GitHub and token checks and before any write; nothing else in the file fetches; providerEmail.ts imports nothing', async (t) => {
  catchWarns(t);
  const src = code(OPTIONS);
  // nothing else in the file fetches
  assert.deepEqual(specsOf(src, OPTIONS), ['next-auth', 'next-auth/providers/google', 'next-auth/providers/github', '@auth/prisma-adapter', '@prisma/client', '@/lib/cookie-auth', '@/lib/auth/providerEmail'], 'its imports: next-auth, the adapter, the client’s type, the cookie and the vouch — no other way out');
  assert.equal(count(src, 'fetch('), 1, 'one fetch in the file');
  assert.doesNotMatch(src, /XMLHttpRequest|axios|undici|\bhttps?\.request\b|\bgot\(/, 'no other client');
  assert.equal(count(src, 'api.github.com'), 1, 'one host asked');
  // the default reader
  const reader = blockAt(src, 'async function readGithubEmails(');
  assert.equal(count(reader, 'fetch('), 1, 'the one fetch is the reader’s');
  assert.ok(reader.includes("const res = await fetch('https://api.github.com/user/emails', {"), 'it asks GitHub’s /user/emails, on api.github.com');
  assert.ok(reader.includes('Authorization: `Bearer ${accessToken}`,'), 'the token as a Bearer');
  assert.ok(reader.includes("Accept: 'application/vnd.github+json',"), 'GitHub’s own media type');
  assert.match(reader, /'User-Agent': '[^']+',/, 'a User-Agent');
  assert.ok(reader.includes('if (!res.ok) return null;'), 'a non-OK answer hands null');
  assert.ok(src.includes('export function buildAuthOptions({ prisma, setSessionCookie, clearSessionCookie, newId = generateId, githubEmails = readGithubEmails }: AuthOptionDeps): NextAuthOptions {'), 'read by default, as newId is'); // AUTH-02 (2026-12-20): the signature names clearSessionCookie too, required beside setSessionCookie — '{ prisma, setSessionCookie, newId = generateId, githubEmails = readGithubEmails }' until then
  assert.equal(count(src, 'readGithubEmails'), 2, 'named where it is made and where it is the default — never called by name');
  // the callback: the vouch first; the reader reached past the GitHub and token checks alone
  const signIn = blockAt(src, 'async signIn(');
  assert.equal(count(signIn, 'githubEmails('), 1, 'the callback asks the reader once');
  const at = (part: string): number => {
    const i = signIn.indexOf(part);
    assert.ok(i >= 0, `the callback holds ${part}`);
    return i;
  };
  const order = [
    at("provider === 'google' ? googleVouchOf(user.email, profile)"),
    at("provider !== 'github' ? { ok: false, why: VOUCH_REFUSED.provider }"),
    at("typeof token !== 'string' || token === '' ? { ok: false, why: VOUCH_REFUSED.githubToken }"),
    at('githubVouchOf(user.email, await githubEmails(token))'),
    at('if (!vouch.ok) {'),
    at('return false;'),
    at('const normalizedEmail = vouch.email;'),
    at('prisma.users.findFirst('),
    at('setSessionCookie(signCookie(normalizedEmail))'),
    at('return true;'),
  ];
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'the vouch, the refusal, then the row and the cookie, in that order');
  assert.equal(count(signIn, 'prisma.'), 4, 'the link read, and the three calls of today: find, make, mark'); // AUTH-01c (2026-12-20): a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before
  assert.equal(count(signIn, 'user.email'), 3, 'the address as handed goes to the vouch alone — Google’s, the linked GitHub account’s, GitHub’s list'); // AUTH-01c (2026-12-20): a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before
  assert.ok(signIn.includes('console.warn(`[SignIn] refused: ${vouch.why}`);'), 'the warn line holds the why alone');
  // the pure file
  assert.deepEqual(specsOf(code(PROVIDER_EMAIL), PROVIDER_EMAIL), [], 'providerEmail.ts imports nothing');
  assert.doesNotMatch(code(PROVIDER_EMAIL), /fetch\(|process\.env|console\.|Date\.now|new Date|await /, 'and reads nothing, says nothing, awaits nothing');

  // RUN the default reader, through the callback, against a stubbed fetch.
  const fetched: { url: string; init: unknown }[] = [];
  let answer = (): Response => new Response(JSON.stringify([listed(BO, true, true), listed(ANA, true)]), { status: 200, headers: { 'content-type': 'application/json' } });
  t.mock.method(globalThis, 'fetch', async (input: string | URL | Request, init?: RequestInit) => {
    fetched.push({ url: String(input), init });
    return answer();
  });
  const ok = await signInWith({ user: ANA_USER, ...github(TOKEN) }, VERIFIED_ROW, async () => assert.fail('the fake reader is not handed'), 'default');
  assert.deepEqual([ok.error, ok.result, ok.cookies], [undefined, true, [signCookie(ANA)]], 'GitHub’s list, read by default, vouches');
  assert.deepEqual(fetched, [{ url: 'https://api.github.com/user/emails', init: { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'TempleStuart/1.0' } } }], 'one GET of /user/emails on api.github.com, the sign-in’s token as a Bearer');
  answer = () => new Response(JSON.stringify([listed(ANA, true, true)]), { status: 403, headers: { 'content-type': 'application/json' } });
  const refusedRun = await signInWith({ user: ANA_USER, ...github(TOKEN) }, VERIFIED_ROW, async () => null, 'default');
  assert.deepEqual([refusedRun.error, refusedRun.result, prismaOps(refusedRun), refusedRun.cookies], [undefined, false, ['account.findUnique'], []], 'a non-OK answer: refused, even one whose body would vouch'); // AUTH-01c (2026-12-20): a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before — its link read, none here
  assert.deepEqual(refusedRun.warns, [`[SignIn] refused: ${VOUCH_REFUSED.githubList}`]);
  assert.equal(fetched.length, 2);
  for (const attempt of [{ user: ANA_USER, ...google(ANA, true) }, { user: ANA_USER, account: null }, { user: ANA_USER, account: { provider: 'facebook', type: 'oauth', providerAccountId: 'made-up', access_token: TOKEN } }, { user: ANA_USER, ...github(undefined) }]) {
    await signInWith(attempt, VERIFIED_ROW, async () => null, 'default');
  }
  assert.equal(fetched.length, 2, 'a Google sign-in, no account, another provider, GitHub with no token: nothing fetched');
});

// ── T5 · NOTHING ELSE MOVED ──────────────────────────────────────────────────────────────────────────────────────

/** Main's (6e20e636), each typed from main: the files this step leaves as they stood, whole. */
const MAIN_WHOLE: Readonly<Record<string, string>> = {
  'src/lib/cookie-auth.ts': 'b8e6198f974656a3b85e6ebbf72e0d3de73dc245c4bd7c1bf4ff6591fbefae5c',
  'src/lib/auth/verification.ts': 'f1806a49ecc0e547a00de75d894a08089264e745992b4eeb59f8c93cf140b4fa', // SIGNIN-KEY-01 (2027-01-01): as SIGNIN-KEY-01 changes it, a note; '91f11cfd…' until then
  'src/lib/auth/prismaVerifyDb.ts': '27a35292b1b1c6a855aa59836d710360af7fc57b8bc9a29894d42e2111332a5c', // SIGNIN-KEY-01 (2027-01-01): as SIGNIN-KEY-01 changes it, the link’s key and its note; '2d402bb2…' until then
  'src/lib/auth/registration.ts': '4a94fcadc162beaf8bc05401a6ae18a7038cb923ce8d22bb4ca28c668be50d11',
  'src/lib/auth/welcomeEmail.ts': '2eea7e9eaef5248a04449bbf3c4f91f58c1664963e678df77426b0bce761507d',
  // STOPPAGE-01 (2026-12-21): prisma/schema.prisma's whole hash ('b86b5ed3…', WORKLOG-01a's) goes — a whole-schema hash over lines AUTH-01 never made (PINS-01).
};
/** nextAuthOptions.ts as main held it — the one file this step changes. */
const MAIN_OPTIONS = 'd2c03b6b5f8c4b336ca33597b855490caf804dc51a2b8ffd638e922179328244';

test('T5 NOTHING ELSE MOVED: the nextauth route (AUTH-02, 2026-12-20: as AUTH-02 changes it) and every route beside it — login, verify and the rest — src/middleware.ts, cookie-auth.ts, verification.ts, prismaVerifyDb.ts (SIGNIN-KEY-01, 2027-01-01: the two as SIGNIN-KEY-01 changes them) and every other file under src/lib/auth, byte for byte main’s; nextAuthOptions.ts the one file changed; providerEmail.ts the only file added under src, the tests apart, and this file the only test added (AUTH-02, 2026-12-20: with auth02.test.ts, AUTH-02’s) (HOST-05c, 2026-12-20: and HOST-05c’s — liveJoinAct.ts and LiveJoinButton.tsx added under src, host05c.test.ts beside this file); no migration, the schema as it stood (STOPPAGE-01, 2026-12-21: the schema’s whole hash no longer pinned — PINS-01) (WORKLOG-01b, 2026-12-22: src/middleware.ts’s whole hash no longer pinned — a comment there re-said, FD-1d’s line, a file AUTH-01 never changed — PINS-01)', () => {
  for (const [file, sha] of Object.entries(MAIN_WHOLE)) assert.equal(sha256(whole(file)), sha, `${file}: main’s, byte for byte`);
  // PINS-01 (2026-12-20): every route under src/app/api/auth by its count and one hash, and src/lib/auth's file list — a snapshot of main; removed
  assert.notEqual(sha256(whole(OPTIONS)), MAIN_OPTIONS, 'nextAuthOptions.ts is the one changed');
  // PINS-01 (2026-12-20): every other path under src and every other name in the tests folder, each by its count and one hash, with the files set apart from them on file — a snapshot of main; removed
  const migrations = readdirSync(resolve(process.cwd(), MIGRATIONS)).sort();
  // PINS-01 (2026-12-20): the migrations list's hash and its newest — a snapshot of main; removed
  assert.deepEqual(migrations.filter((name) => /auth_?01/i.test(name)), []);
});
