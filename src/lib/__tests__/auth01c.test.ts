/**
 * AUTH-01c (2026-12-20): A GITHUB ACCOUNT ALREADY LINKED HERE SIGNS IN TO ITS USER; A GITHUB ACCOUNT NEW HERE IS CHECKED AS BEFORE.
 * The sign-in callback (src/lib/auth/nextAuthOptions.ts signIn) first reads the GitHub account's link — next-auth's Account row, by
 * its unique key (provider, providerAccountId). Linked to the user signing in: the address handed, lower-cased and trimmed
 * (src/lib/auth/providerEmail.ts githubLinkedVouchOf); linked to another user: refused; no row: githubVouchOf, as before.
 *   L1 LINKED · L2 NEW HERE · L3 ANOTHER USER · L4 GOOGLE STAYS · L5 BY CONTENT.
 * L1–L4 RUN buildAuthOptions' own signIn over stand-ins — a prisma that logs every call, its Account table answering the link; the
 * cookie setter; a reader of GitHub's list — and read every warn line it writes and every URL it fetches. L5 reads signIn by
 * content. No database, no browser, no network. Every address, name, id and token here is made up.
 */
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import type { PrismaClient } from '@prisma/client';
import { code } from '../sourceText';
import { VOUCH_REFUSED, githubLinkedVouchOf } from '../auth/providerEmail';
import { buildAuthOptions, type AuthOptionDeps } from '../auth/nextAuthOptions';
import { signCookie } from '../cookie-auth';

process.env.JWT_SECRET ??= 'auth01c-test-secret';

const OPTIONS = 'src/lib/auth/nextAuthOptions.ts';

const ANA = 'ana@example.com';
const BO = 'bo@example.org';
const TOKEN = 'made-up-token';
const ACCOUNT_ID = '101';
const ANA_ID = 'made-up-user';
const BO_ID = 'made-up-other-user';
const MADE_ID = 'made-up-id';
/** The user signing in: its id, its name, and the address handed — in another case. */
const ANA_USER = { id: ANA_ID, name: 'Ana', email: 'Ana@Example.com' };

const count = (src: string, part: string): number => src.split(part).length - 1;
/** Code as one line: every run of white space one space. */
const flat = (src: string): string => src.replace(/\s+/g, ' ');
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

// ── The callback over stand-ins ──────────────────────────────────────────────────────────────────────────────────

type Row = { id: string; email: string; email_verified_at: Date | null };
type Link = { userId: string } | null;
type Attempt = { user: Record<string, unknown>; account: Record<string, unknown> | null; profile?: unknown };
type SignIn = (attempt: Attempt) => Promise<boolean | string>;
/** What one sign-in did: its answer or its throw, every call in order, each call's arguments, the cookies, GitHub's list asked, the warn lines, the URLs fetched. */
type Seen = { result: unknown; error: unknown; log: string[]; args: Record<string, unknown[]>; cookies: string[]; asked: string[]; warns: string[]; fetched: string[] };

const warned: string[] = [];
const fetchedUrls: string[] = [];
/** Each test sends console.warn and fetch here (restored when the test ends): every warn line kept; every fetch kept, and refused. */
function catchWarnsAndFetches(t: TestContext): void {
  t.mock.method(console, 'warn', (...words: unknown[]) => {
    warned.push(words.map(String).join(' '));
  });
  t.mock.method(globalThis, 'fetch', async (input: string | URL | Request) => {
    fetchedUrls.push(String(input));
    throw new Error('made-up: no network here');
  });
}

/** An entry of GitHub's list, as /user/emails answers it. */
const listed = (email: string, verified: unknown, primary = false): Record<string, unknown> => ({ email, primary, verified, visibility: primary ? 'private' : null });

/**
 * buildAuthOptions' own signIn, over stand-ins: a prisma that logs every call (and any other part of it touched) — its Account
 * table answering `link`, its users table `existing` — the cookie setter, and a reader of GitHub's list answering `list`.
 */
async function signInWith(attempt: Attempt, link: Link, list: unknown, existing: Row | null = null): Promise<Seen> {
  const seen: Seen = { result: undefined, error: undefined, log: [], args: {}, cookies: [], asked: [], warns: [], fetched: [] };
  const record = (op: string, arg: unknown): void => {
    seen.log.push(op);
    (seen.args[op] ??= []).push(arg);
  };
  let armed = false;
  const account = {
    findUnique: async (arg: unknown) => { record('account.findUnique', arg); return link; },
  };
  const users = {
    findFirst: async (arg: unknown) => { record('users.findFirst', arg); return existing; },
    create: async (arg: unknown) => { record('users.create', arg); return {}; },
    update: async (arg: unknown) => { record('users.update', arg); return {}; },
  };
  const prisma = new Proxy<Record<string | symbol, unknown>>({ account, users }, {
    get(target, key) {
      if (armed && key !== 'account' && key !== 'users') seen.log.push(`prisma.${String(key)}`);
      return Reflect.get(target, key);
    },
  });
  const deps: AuthOptionDeps = {
    prisma: prisma as unknown as PrismaClient,
    setSessionCookie: async (value) => { record('cookie', value); seen.cookies.push(value); },
    clearSessionCookie: async () => { throw new Error('a sign-in must not clear the cookie'); },
    newId: () => MADE_ID,
    githubEmails: async (token) => { record('githubEmails', token); seen.asked.push(token); return list; },
  };
  const signIn = buildAuthOptions(deps).callbacks?.signIn;
  if (typeof signIn !== 'function') return assert.fail('the options carry a signIn callback');
  armed = true;
  const [warnFrom, fetchFrom] = [warned.length, fetchedUrls.length];
  await (signIn as unknown as SignIn)(attempt).then((result) => { seen.result = result; }, (error: unknown) => { seen.error = error; });
  seen.warns = warned.slice(warnFrom);
  seen.fetched = fetchedUrls.slice(fetchFrom);
  return seen;
}

const github = (token: unknown): Omit<Attempt, 'user'> => ({
  account: { provider: 'github', type: 'oauth', providerAccountId: ACCOUNT_ID, ...(token === undefined ? {} : { access_token: token }) },
  profile: { id: 101, login: 'made-up-login', name: 'Ana', email: null },
});
const google = (email: unknown, verified: unknown): Omit<Attempt, 'user'> => ({
  account: { provider: 'google', type: 'oauth', providerAccountId: 'made-up-sub', access_token: 'made-up-google-token' },
  profile: { sub: 'made-up-sub', name: 'Ana', email, email_verified: verified },
});
/** The read of the GitHub account's link, as the callback asks it: by the Account's unique key, its user id alone. */
const LINK_READ = { where: { provider_providerAccountId: { provider: 'github', providerAccountId: ACCOUNT_ID } }, select: { userId: true } };
/** GitHub's list holding another address alone. */
const LIST_WITHOUT_ANA = [listed(BO, true, true)];
const VERIFIED_ROW: Row = { id: 'made-up-row', email: ANA, email_verified_at: new Date('2026-01-02T03:04:05.000Z') };
const LOOKED_UP = [{ where: { email: ANA } }]; // LOOKUP-EXACT-01 (2026-12-24): re-pointed — the user is found by equality on its address (a case-insensitive equals on it until then)

// ── L1 · LINKED ──────────────────────────────────────────────────────────────────────────────────────────────────

test('L1 LINKED: the Account row for (github, the account id) belongs to user.id → true — the link read once, by its unique key; the address handed, lower-cased and trimmed ("Ana@Example.com" → "ana@example.com"), looked up, the row made or found, the cookie signed for it; GitHub’s list never read, nothing fetched — with a token or none; an empty, blank, null or missing address → false, the why VOUCH_REFUSED.noAddress, nothing after the link read; githubLinkedVouchOf run alone says the same', async (t) => {
  catchWarnsAndFetches(t);
  const states: [what: string, existing: Row | null, ops: string[]][] = [
    ['no user → the row made', null, ['account.findUnique', 'users.findFirst', 'users.create', 'cookie']],
    ['a verified user → found, no write', VERIFIED_ROW, ['account.findUnique', 'users.findFirst', 'cookie']],
  ];
  for (const [what, existing, ops] of states) {
    for (const token of [TOKEN, undefined]) {
      const where = `${what}, ${token === undefined ? 'no token' : 'a token'}`;
      const seen = await signInWith({ user: ANA_USER, ...github(token) }, { userId: ANA_ID }, LIST_WITHOUT_ANA, existing);
      assert.equal(seen.error, undefined, `${where}: no throw`);
      assert.equal(seen.result, true, `${where}: signIn returns true`);
      assert.deepEqual(seen.args['account.findUnique'], [LINK_READ], `${where}: the link read once, by (provider, providerAccountId), its user id alone`);
      assert.deepEqual(seen.log, ops, `${where}: the link, then the row, then the cookie — GitHub’s list never read`);
      assert.deepEqual(seen.asked, [], `${where}: GitHub’s list never read`);
      assert.deepEqual(seen.args['users.findFirst'], LOOKED_UP, `${where}: the address looked up, lower-cased and trimmed`);
      assert.deepEqual(seen.cookies, [signCookie(ANA)], `${where}: the cookie signed for "ana@example.com"`);
      assert.deepEqual([seen.warns, seen.fetched], [[], []], `${where}: no warn, nothing fetched`);
      if (existing === null) {
        const { data } = seen.args['users.create'][0] as { data: Record<string, unknown> };
        assert.deepEqual([data.id, data.email, data.name], [MADE_ID, ANA, 'Ana'], `${where}: the row made for the address, lower-cased`);
      }
    }
  }
  const noAddress: [what: string, email: unknown][] = [['empty', ''], ['blank', '   '], ['null', null], ['missing', undefined]];
  for (const [what, email] of noAddress) {
    const seen = await signInWith({ user: { ...ANA_USER, email }, ...github(TOKEN) }, { userId: ANA_ID }, [listed(ANA, true, true)]);
    assert.deepEqual([seen.error, seen.result], [undefined, false], `an address ${what}: signIn returns false`);
    assert.deepEqual(seen.log, ['account.findUnique'], `an address ${what}: the link read, nothing after — no list, no row, no cookie`);
    assert.deepEqual([seen.asked, seen.cookies, seen.fetched], [[], [], []], `an address ${what}: no list asked, no cookie, nothing fetched`);
    assert.deepEqual(seen.warns, [`[SignIn] refused: ${VOUCH_REFUSED.noAddress}`], `an address ${what}: one warn line, naming why`);
  }
  assert.deepEqual(githubLinkedVouchOf('  Ana@Example.COM ', ANA_ID, ANA_ID), { ok: true, email: ANA }, 'run alone: linked to the user, the address lower-cased and trimmed');
  assert.deepEqual(githubLinkedVouchOf('', ANA_ID, ANA_ID), { ok: false, why: VOUCH_REFUSED.noAddress }, 'run alone: no address, refused');
});

// ── L2 · NEW HERE ────────────────────────────────────────────────────────────────────────────────────────────────

test('L2 NEW HERE: no Account row → AUTH-01’s check, as it stands — GitHub’s list read once, with the sign-in’s token: the list holds the address, verified → true, the cookie; does not hold it → false, the why VOUCH_REFUSED.githubAddress; holds it unverified → false, GitHub’s why; no token → false, the list never read; a refusal writes nothing and sets no cookie', async (t) => {
  catchWarnsAndFetches(t);
  const ok = await signInWith({ user: ANA_USER, ...github(TOKEN) }, null, [listed(BO, true, true), listed('ANA@example.com', true)]);
  assert.deepEqual([ok.error, ok.result], [undefined, true], 'listed, verified: signIn returns true');
  assert.deepEqual(ok.args['account.findUnique'], [LINK_READ], 'the link read once, by its unique key');
  assert.deepEqual(ok.log, ['account.findUnique', 'githubEmails', 'users.findFirst', 'users.create', 'cookie'], 'the link (none), the list, then the row and the cookie');
  assert.deepEqual([ok.asked, ok.args['users.findFirst'], ok.cookies], [[TOKEN], LOOKED_UP, [signCookie(ANA)]], 'the list asked with the sign-in’s token; the address looked up and signed, lower-cased');
  assert.deepEqual([ok.warns, ok.fetched], [[], []], 'no warn, nothing fetched');
  const refusals: [what: string, attempt: Attempt, list: unknown, said: string, asked: string[]][] = [
    ['the list does not hold the address', { user: ANA_USER, ...github(TOKEN) }, LIST_WITHOUT_ANA, VOUCH_REFUSED.githubAddress, [TOKEN]],
    ['the list holds it unverified', { user: ANA_USER, ...github(TOKEN) }, [listed(ANA, false, true)], VOUCH_REFUSED.githubUnverified, [TOKEN]],
    ['no token', { user: ANA_USER, ...github(undefined) }, [listed(ANA, true, true)], VOUCH_REFUSED.githubToken, []],
  ];
  for (const [what, attempt, list, said, asked] of refusals) {
    const seen = await signInWith(attempt, null, list);
    assert.deepEqual([seen.error, seen.result], [undefined, false], `${what}: signIn returns false`);
    assert.deepEqual(seen.log, ['account.findUnique', ...(asked.length > 0 ? ['githubEmails'] : [])], `${what}: the link (none)${asked.length > 0 ? ', the list' : ''} — no row made or changed`);
    assert.deepEqual([seen.asked, seen.cookies, seen.fetched], [asked, [], []], `${what}: the list ${asked.length > 0 ? 'asked once' : 'never asked'}, no cookie, nothing fetched`);
    assert.deepEqual(seen.warns, [`[SignIn] refused: ${said}`], `${what}: one warn line, naming why`);
  }
});

// ── L3 · ANOTHER USER ────────────────────────────────────────────────────────────────────────────────────────────

test('L3 ANOTHER USER: an Account row for (github, the account id) whose user id is not user.id → false — the why "a GitHub account linked to another user", one warn line holding no address; the link read once and nothing after: no list read, no row made or changed, no cookie — with a token or none, even with the address on GitHub’s list, verified; githubLinkedVouchOf run alone refuses a link to another id, to none or to an empty one; the words are VOUCH_REFUSED’s, frozen, each its own', async (t) => {
  catchWarnsAndFetches(t);
  for (const token of [TOKEN, undefined]) {
    const where = token === undefined ? 'no token' : 'a token';
    const seen = await signInWith({ user: ANA_USER, ...github(token) }, { userId: BO_ID }, [listed(ANA, true, true)]);
    assert.deepEqual([seen.error, seen.result], [undefined, false], `${where}: signIn returns false`);
    assert.deepEqual(seen.args['account.findUnique'], [LINK_READ], `${where}: the link read once, by its unique key`);
    assert.deepEqual(seen.log, ['account.findUnique'], `${where}: nothing after the link read — no list, no row, no cookie`);
    assert.deepEqual([seen.asked, seen.cookies, seen.fetched], [[], [], []], `${where}: no list asked, no cookie, nothing fetched`);
    assert.deepEqual(seen.warns, ['[SignIn] refused: a GitHub account linked to another user'], `${where}: one warn line, naming why`);
    for (const part of ['@', 'ana', 'example', BO_ID]) assert.equal(seen.warns[0].toLowerCase().includes(part), false, `${where}: the warn line holds no ${part}`);
  }
  const otherUser = { ok: false, why: VOUCH_REFUSED.githubOtherUser };
  assert.equal(VOUCH_REFUSED.githubOtherUser, 'a GitHub account linked to another user');
  assert.deepEqual(githubLinkedVouchOf(ANA, BO_ID, ANA_ID), otherUser, 'run alone: a link to another id');
  assert.deepEqual(githubLinkedVouchOf('', BO_ID, ANA_ID), otherUser, 'run alone: a link to another id, whatever the address');
  assert.deepEqual(githubLinkedVouchOf(ANA, undefined, undefined), otherUser, 'run alone: a link to no id');
  assert.deepEqual(githubLinkedVouchOf(ANA, '', ''), otherUser, 'run alone: a link to an empty id');
  const whys = Object.values(VOUCH_REFUSED);
  assert.ok(Object.isFrozen(VOUCH_REFUSED), 'the whys are frozen');
  assert.equal(new Set(whys).size, whys.length, 'each refusal its own why');
});

// ── L4 · GOOGLE STAYS ────────────────────────────────────────────────────────────────────────────────────────────

test('L4 GOOGLE STAYS: Google’s claims holding the address with email_verified true → true, the row found, the cookie; email_verified false → false, Google’s why, nothing written — and a Google sign-in reads no link and no GitHub list', async (t) => {
  catchWarnsAndFetches(t);
  const ok = await signInWith({ user: ANA_USER, ...google(ANA, true) }, { userId: BO_ID }, LIST_WITHOUT_ANA, VERIFIED_ROW);
  assert.deepEqual([ok.error, ok.result, ok.cookies], [undefined, true, [signCookie(ANA)]], 'email_verified true: signIn returns true, the cookie');
  assert.deepEqual(ok.log, ['users.findFirst', 'cookie'], 'no link read, no list — the row found, the cookie');
  const no = await signInWith({ user: ANA_USER, ...google(ANA, false) }, { userId: ANA_ID }, [listed(ANA, true, true)], VERIFIED_ROW);
  assert.deepEqual([no.error, no.result, no.log, no.cookies], [undefined, false, [], []], 'email_verified false: signIn returns false — no link read, no list, no row, no cookie');
  assert.deepEqual(no.warns, [`[SignIn] refused: ${VOUCH_REFUSED.googleUnverified}`], 'one warn line, Google’s why');
  assert.deepEqual([ok.fetched, no.fetched, ok.asked, no.asked], [[], [], [], []], 'nothing fetched, GitHub’s list never asked');
});

// ── L5 · BY CONTENT ──────────────────────────────────────────────────────────────────────────────────────────────

test('L5 BY CONTENT: signIn reads the GitHub account’s link once — prisma.account.findUnique by the Account’s unique key (provider_providerAccountId: provider "github", account.providerAccountId), its user id alone, on a GitHub sign-in alone, before the vouch; the linked arm before the token check and GitHub’s list; its other calls the three of before — users.findFirst, users.create, users.update — and no other query', () => {
  const signIn = blockAt(code(OPTIONS), 'async signIn(');
  assert.deepEqual(signIn.match(/\bprisma\s*\.\s*[\w$]+(?:\s*\.\s*[\w$]+)*\s*\(/g), ['prisma.account.findUnique(', 'prisma.users.findFirst(', 'prisma.users.create(', 'prisma.users.update('], 'the link read once, then the three calls of before — no other query');
  assert.equal(count(signIn, 'prisma'), 4, 'prisma named four times in signIn, no more');
  assert.doesNotMatch(signIn, /\$queryRaw|\$executeRaw|\$transaction|\$runCommandRaw/, 'no raw query, no transaction');
  assert.ok(flat(signIn).includes("const linked = account?.provider === 'github' ? await prisma.account.findUnique({ where: { provider_providerAccountId: { provider: 'github', providerAccountId: account.providerAccountId } }, select: { userId: true }, }) : null;"), 'on a GitHub sign-in alone: by the unique key, its user id alone');
  const at = (part: string): number => {
    const i = signIn.indexOf(part);
    assert.ok(i >= 0, `signIn holds ${part}`);
    return i;
  };
  const order = [
    at('const linked = '),
    at('const vouch: VouchedEmail ='),
    at("provider === 'google' ? googleVouchOf(user.email, profile)"),
    at("provider !== 'github' ? { ok: false, why: VOUCH_REFUSED.provider }"),
    at('linked !== null ? githubLinkedVouchOf(user.email, linked.userId, user.id)'),
    at("typeof token !== 'string' || token === '' ? { ok: false, why: VOUCH_REFUSED.githubToken }"),
    at('githubVouchOf(user.email, await githubEmails(token))'),
    at('if (!vouch.ok) {'),
    at('prisma.users.findFirst('),
  ];
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'the link read, the vouch — Google’s, another provider refused, the linked arm, then the token and GitHub’s list — then the row');
  assert.equal(count(signIn, 'githubLinkedVouchOf('), 1, 'the linked arm once');
});
