/**
 * AUTH-02 (2026-12-20): SIGNING OUT OF A GOOGLE OR GITHUB SESSION CLEARS THE APP'S SIGNED COOKIE TOO. next-auth clears only its own
 * cookies on sign-out; the signed userEmail cookie goes with them. The options' sign-out event (src/lib/auth/nextAuthOptions.ts
 * events.signOut) calls clearSessionCookie — required, no default — which the nextauth route (src/app/api/auth/[...nextauth]/route.ts)
 * hands in beside setSessionCookie: a delete of userEmail from next/headers' cookies().
 *   T1 THE EVENT · T2 THROUGH NEXT-AUTH · T3 THE ROUTE, BY CONTENT · T4 NOTHING ELSE MOVED.
 * T1 RUNS the event and signIn over fakes. T2 drives next-auth's own core handler through a sign-out, as nextAuthCallback.test.ts
 * drives it through a sign-in: with a session cookie, and with none. T3 reads the route by content. T4 holds the rest to main's
 * bytes, by hashes typed from main (e2224f6). No database, no browser, no network. Every address, name, id and token here is made up.
 */
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import type { PrismaClient } from '@prisma/client';
import { code, comments, rejoin } from '../sourceText';
import { specsOf } from './importReader';
import { buildAuthOptions, type AuthOptionDeps } from '../auth/nextAuthOptions';

// This file's own process: next-auth names its cookies by the scheme of the app's URL (core/init.js :60), so the URL is fixed here.
const APP = 'https://app.example.test';
process.env.NEXTAUTH_URL = APP;
process.env.JWT_SECRET ??= 'auth02-test-secret';
process.env.GOOGLE_CLIENT_ID ??= 'made-up-google-client-id';
process.env.GOOGLE_CLIENT_SECRET ??= 'made-up-google-client-secret';
process.env.GITHUB_CLIENT_ID ??= 'Iv1.madeupclientid';
process.env.GITHUB_CLIENT_SECRET ??= 'made-up-github-client-secret';

const OPTIONS = 'src/lib/auth/nextAuthOptions.ts';
const ROUTE = 'src/app/api/auth/[...nextauth]/route.ts';
const THIS = 'src/lib/__tests__/auth02.test.ts';
const MIGRATIONS = 'prisma/migrations';

const ANA = 'ana@example.com';
const SESSION_TOKEN = 'made-up-session-token';
/** next-auth's session cookie over https (core/lib/cookie.js :18). */
const SESSION_COOKIE = '__Secure-next-auth.session-token';

const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A file whole — its code and its comments, rejoined: its bytes. */
const whole = (file: string): string => rejoin(code(file), comments(file));
const count = (src: string, part: string): number => src.split(part).length - 1;
/** Code as one line: every run of white space one space — the comments code() blanked go with it. */
const flat = (src: string): string => src.replace(/\s+/g, ' ');
/** Every file under a folder of the repo, by path, each level in name order. */
function everyFileUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(resolve(process.cwd(), dir)).sort()) {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) out.push(...everyFileUnder(rel));
    else out.push(rel);
  }
  return out;
}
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

// ── The options over fakes ───────────────────────────────────────────────────────────────────────────────────────

type Options = ReturnType<typeof buildAuthOptions>;
type SignOutMessage = Parameters<NonNullable<NonNullable<Options['events']>['signOut']>>[0];
type SignIn = (attempt: { user: Record<string, unknown>; account: Record<string, unknown> | null; profile?: unknown }) => Promise<boolean | string>;

/**
 * buildAuthOptions over fakes, each logging its call in one list: a prisma holding `tables`, every part of it touched logged once
 * the options are built; the two cookie hands; a reader of GitHub's list. `swap` hands in another dependency in place of a fake.
 */
function optionsWith(log: string[], tables: Record<string, unknown> = {}, swap: Partial<AuthOptionDeps> = {}): Options {
  let armed = false;
  const prisma = new Proxy<Record<string | symbol, unknown>>(tables, {
    get(target, key) {
      if (armed) log.push(`prisma.${String(key)}`);
      return Reflect.get(target, key);
    },
  });
  const options = buildAuthOptions({
    prisma: prisma as unknown as PrismaClient,
    setSessionCookie: async () => { log.push('setSessionCookie'); },
    clearSessionCookie: async () => { log.push('clearSessionCookie'); },
    newId: () => 'made-up-id',
    githubEmails: async () => { log.push('githubEmails'); return [{ email: ANA, primary: true, verified: true, visibility: 'private' }]; },
    ...swap,
  });
  armed = true;
  return options;
}
/** The users table: a verified row for every address asked. */
const usersOf = (log: string[]): Record<string, (arg: unknown) => Promise<unknown>> => ({
  findFirst: async () => { log.push('users.findFirst'); return { id: 'made-up-row', email: ANA, email_verified_at: new Date('2026-01-02T03:04:05.000Z') }; },
  create: async () => { log.push('users.create'); return {}; },
  update: async () => { log.push('users.update'); return {}; },
});
/** The sessions table: delete answers the row it ends, as Prisma does. */
const sessionsOf = (log: string[]): Record<string, (arg: unknown) => Promise<unknown>> => ({
  delete: async (arg: unknown) => {
    log.push(`session.delete ${JSON.stringify(arg)}`);
    return { sessionToken: SESSION_TOKEN, userId: 'made-up-user', expires: new Date('2027-01-19T00:00:00.000Z') };
  },
});
const signOutOf = (options: Options): ((message: SignOutMessage) => Promise<void>) => {
  const signOut = options.events?.signOut;
  if (typeof signOut !== 'function') return assert.fail('the options carry a sign-out event');
  return async (message) => { await signOut(message); };
};
const signInOf = (options: Options): SignIn => {
  const signIn = options.callbacks?.signIn;
  if (typeof signIn !== 'function') return assert.fail('the options carry a signIn callback');
  return signIn as unknown as SignIn;
};
/** As next-auth's sign-out route hands the event its message: the database strategy's ended session, or the jwt strategy's token. */
const MESSAGES: readonly [what: string, message: SignOutMessage][] = [
  ['with a session (the database strategy’s, as signout.js :43–:45 hands it)', { session: { sessionToken: SESSION_TOKEN, userId: 'made-up-user', expires: new Date('2027-01-19T00:00:00.000Z') } } as unknown as SignOutMessage],
  ['with a token (the jwt strategy’s, as signout.js :33–:35 hands it)', { token: { sub: 'made-up-user', email: ANA, name: 'Ana' } } as unknown as SignOutMessage],
];

// ── T1 · THE EVENT ───────────────────────────────────────────────────────────────────────────────────────────────

test('T1 THE EVENT (RUN over fakes): events.signOut, called as next-auth calls it on sign-out — with a session, and with a token — calls clearSessionCookie exactly once, and neither setSessionCookie nor any part of prisma; nothing else in events; a failing clear is not caught by the event; signIn never calls clearSessionCookie, refused or vouched', async (t) => {
  for (const [what, message] of MESSAGES) {
    const log: string[] = [];
    await signOutOf(optionsWith(log, { users: usersOf(log) }))(message);
    assert.deepEqual(log, ['clearSessionCookie'], `${what}: the clear, exactly once — no setSessionCookie, no prisma`);
  }
  assert.deepEqual(Object.keys(optionsWith([]).events ?? {}), ['signOut'], 'nothing else in events');
  // the event catches nothing: a failing clear reaches next-auth, which logs it (T2)
  const failing = optionsWith([], {}, { clearSessionCookie: async () => { throw new Error('made-up clear failure'); } });
  await assert.rejects(signOutOf(failing)(MESSAGES[0][1]), /made-up clear failure/, 'the event hands a failing clear on');

  // signIn: refused, and vouched by either provider — never the clear
  t.mock.method(console, 'warn', () => {});
  const user = { id: 'made-up-user', name: 'Ana', email: ANA };
  const attempts: readonly [what: string, attempt: Parameters<SignIn>[0], result: boolean][] = [
    ['Google, unverified: refused', { user, account: { provider: 'google', type: 'oauth', providerAccountId: 'made-up-sub' }, profile: { email: ANA, email_verified: false } }, false],
    ['a provider not Google or GitHub: refused', { user, account: { provider: 'made-up-provider', type: 'oauth', providerAccountId: 'made-up-id' }, profile: {} }, false],
    ['Google, verified: vouched', { user, account: { provider: 'google', type: 'oauth', providerAccountId: 'made-up-sub' }, profile: { email: ANA, email_verified: true } }, true],
    ['GitHub, listed verified: vouched', { user, account: { provider: 'github', type: 'oauth', providerAccountId: '101', access_token: 'made-up-token' }, profile: { id: 101, login: 'made-up-login', email: null } }, true],
  ];
  for (const [what, attempt, result] of attempts) {
    const log: string[] = [];
    assert.equal(await signInOf(optionsWith(log, { users: usersOf(log) }))(attempt), result, what);
    assert.equal(count(log.join('\n'), 'clearSessionCookie'), 0, `${what}: no clear`);
    assert.equal(count(log.join('\n'), 'setSessionCookie'), result ? 1 : 0, `${what}: ${result ? 'the cookie set once' : 'no cookie'}`);
  }
});

// ── T2 · THROUGH NEXT-AUTH ───────────────────────────────────────────────────────────────────────────────────────

// next-auth's core is not in its exports map — the route wrapper requires it by path, and so does this test, as
// nextAuthCallback.test.ts does (an absolute require bypasses the exports map).
const req = createRequire(resolve(process.cwd(), 'package.json'));
const { AuthHandler } = req(resolve(process.cwd(), 'node_modules/next-auth/core/index.js')) as {
  AuthHandler: (params: { req: Record<string, unknown>; options: unknown }) => Promise<{ status?: number; body?: unknown; redirect?: string; cookies?: Array<{ name: string; value: string; options?: { maxAge?: number } }> }>;
};
const { Issuer } = req('openid-client') as { Issuer: { discover: (uri: string) => Promise<unknown> } };
/** The request as the route wrapper hands it to the core: the app's host, https. */
const headers = { host: new URL(APP).host, 'x-forwarded-host': new URL(APP).host, 'x-forwarded-proto': 'https' };

/** A sign-out POSTed to next-auth's core: the csrf step first, then signout with its token and cookie — and the session cookie, or none. */
async function signOutThroughCore(options: Options, withSession: boolean): ReturnType<typeof AuthHandler> {
  const csrf = await AuthHandler({ req: { method: 'GET', action: 'csrf', headers, cookies: {}, query: {} }, options });
  const csrfToken = (csrf.body as { csrfToken?: string } | undefined)?.csrfToken;
  const cookie = csrf.cookies?.[0];
  if (!csrfToken || !cookie) return assert.fail('the csrf step returns a token and its cookie');
  const cookies: Record<string, string> = { [cookie.name]: cookie.value, ...(withSession ? { [SESSION_COOKIE]: SESSION_TOKEN } : {}) };
  return AuthHandler({ req: { method: 'POST', action: 'signout', headers, cookies, body: { csrfToken, callbackUrl: `${APP}/` }, query: {} }, options });
}
/** Every line next-auth's logger writes as an error, for the test that calls it (restored when the test ends). */
function catchErrors(t: TestContext): string[] {
  const lines: string[] = [];
  t.mock.method(console, 'error', (...words: unknown[]) => { lines.push(words.map(String).join(' ')); });
  return lines;
}
const ENDED = `session.delete ${JSON.stringify({ where: { sessionToken: SESSION_TOKEN } })}`;

test('T2 THROUGH NEXT-AUTH (RUN next-auth’s core handler, as nextAuthCallback.test.ts drives it): a sign-out with a session cookie ends the session, then clears through the event — once — and next-auth still clears its own cookie and redirects; a sign-out with no session cookie never ends a session and never reaches the event; a clear that throws is logged by next-auth, never swallowed', async (t) => {
  const errors = catchErrors(t);
  // no network: a provider asked, or any fetch, is recorded and refused
  const asked: string[] = [];
  t.mock.method(Issuer, 'discover', async (uri: string) => { asked.push(uri); throw new Error('no provider is asked on sign-out'); });
  t.mock.method(globalThis, 'fetch', async (url: unknown) => { asked.push(String(url)); throw new Error('no fetch on sign-out'); });
  // with a session cookie: the database branch — the session ends, then the event clears
  const log: string[] = [];
  const res = await signOutThroughCore(optionsWith(log, { session: sessionsOf(log) }), true);
  assert.deepEqual(log, ['prisma.session', ENDED, 'clearSessionCookie'], 'the session ended first, then the clear — once, and no setSessionCookie');
  assert.equal(res.redirect, `${APP}/`, 'to the callback URL');
  const own = res.cookies?.find((cookie) => cookie.name === SESSION_COOKIE);
  assert.ok(own && own.value === '' && own.options?.maxAge === 0, 'next-auth clears its own session cookie, as it did');
  assert.deepEqual([...errors], [], 'no error logged');

  // with no session cookie: no session to end, no event
  const none: string[] = [];
  const bare = await signOutThroughCore(optionsWith(none, { session: sessionsOf(none) }), false);
  assert.deepEqual(none, [], 'no session ended, the event never reached');
  assert.equal(bare.redirect, `${APP}/`);
  assert.deepEqual([...errors], [], 'no error logged');

  // a clear that throws: next-auth logs it — the sign-out goes on
  const thrown: string[] = [];
  const failing = await signOutThroughCore(optionsWith(thrown, { session: sessionsOf(thrown) }, { clearSessionCookie: async () => { thrown.push('clearSessionCookie'); throw new Error('made-up clear failure'); } }), true);
  assert.deepEqual(thrown, ['prisma.session', ENDED, 'clearSessionCookie']);
  assert.equal(errors.length, 1, 'one error line');
  assert.ok(errors[0].startsWith('[next-auth][error][SIGN_OUT_EVENT_ERROR]') && errors[0].includes('made-up clear failure'), 'logged by next-auth as SIGN_OUT_EVENT_ERROR, with its cause');
  assert.equal(failing.redirect, `${APP}/`);
  assert.deepEqual(asked, [], 'no provider asked, no fetch — no network');
});

// ── T3 · THE ROUTE, BY CONTENT ───────────────────────────────────────────────────────────────────────────────────

/** The nextauth route as main held it, and its setSessionCookie — typed from main (e2224f6). */
const MAIN_ROUTE = 'f19e77fcfe95cd1cab05c69a0937b2ef4b23fc23c106dc66447c7af3f15dd825';
const MAIN_SET_COOKIE = '6ffca4dd8447d966cbd89499424ac6897a2ba69bf5c01de634a86da5dd2f5ea2';
/** The lines AUTH-02 adds to the route, beside setSessionCookie. */
const ROUTE_ADDED = [
  "    // AUTH-02: next-auth's sign-out event deletes the signed cookie from the same jar.",
  '    clearSessionCookie: async () => {',
  '      const cookieStore = await cookies();',
  "      cookieStore.delete('userEmail');",
  '    },',
  '',
].join('\n');

test('T3 THE ROUTE, BY CONTENT: the nextauth route hands clearSessionCookie in beside setSessionCookie, and it deletes userEmail from next/headers’ cookies() and does nothing else; setSessionCookie is main’s, byte for byte; the route is main’s but those lines', () => {
  const src = code(ROUTE);
  assert.deepEqual(specsOf(src, ROUTE), ['next-auth', '@prisma/client', 'next/headers', '@/lib/auth/nextAuthOptions'], 'its imports: main’s — cookies() from next/headers, nothing added');
  assert.equal(count(src, "import { cookies } from 'next/headers';"), 1);
  const clear = blockAt(src, 'clearSessionCookie: async (');
  assert.equal(flat(clear), "clearSessionCookie: async () => { const cookieStore = await cookies(); cookieStore.delete('userEmail'); }", 'the jar from cookies(), and the delete of userEmail — nothing else');
  assert.equal(count(src, 'clearSessionCookie'), 1, 'handed in once');
  assert.equal(count(src, '.delete('), 1, 'one delete in the route');
  assert.equal(count(src, "'userEmail'"), 2, 'userEmail set once and deleted once');
  assert.ok(flat(src).includes("maxAge: 60 * 60 * 24 * 30, }); }, clearSessionCookie: async () => {"), 'beside setSessionCookie, in the same dependencies');
  // setSessionCookie, and the rest of the route: main's
  const all = whole(ROUTE);
  assert.equal(sha256(blockAt(all, 'setSessionCookie: async (')), MAIN_SET_COOKIE, 'setSessionCookie: main’s, byte for byte');
  assert.equal(count(all, ROUTE_ADDED), 1, 'AUTH-02’s lines, once');
  assert.equal(sha256(all.replace(ROUTE_ADDED, '')), MAIN_ROUTE, 'the route but AUTH-02’s lines: main’s, byte for byte');
});

// ── T4 · NOTHING ELSE MOVED ──────────────────────────────────────────────────────────────────────────────────────

/** Typed from main (e2224f6): each file whole, by its bytes' hash. */
const MAIN_WHOLE: Readonly<Record<string, string>> = {
  'src/app/api/auth/login/route.ts': 'f255add629b98185f3839a103500baad4f78bce0f7f2aa42b488ab16de34c510',
  'src/app/api/auth/verify/route.ts': '556d0be424e1fab86bdee8daf7dccaa428fe5fdd0074f868cf7b367b8e36459e',
  'src/app/api/auth/logout/route.ts': '38ee74f903fb95b24db744d1456419e48fb3f654588b956ffd6e1ebc7151d909',
  'src/middleware.ts': 'ff9605472791a196de79de6bf59f6f0ef60d9791db71cfd1080c380dc6a24a43',
  'src/lib/cookie-auth.ts': 'b8e6198f974656a3b85e6ebbf72e0d3de73dc245c4bd7c1bf4ff6591fbefae5c',
  'src/lib/auth/providerEmail.ts': 'add7f30dd1eded93642ba2aa334fb7da0e449a2fd186575b584c97b4afc4f554',
  'src/components/answers/AnswersClient.tsx': '6184d54bfe4e035e5af850165716ba8f0296037defcdbc9fe0dada6c93e29a2a',
  'src/components/ui/AppLayout.tsx': 'cb58186fdbb9ea1a50bcd769b9d9f2116bc9712c5bf11c252549536c47737fbf',
  'prisma/schema.prisma': '4766432686b1ddb342212daf5a175fcfc203f2927659345f431dc461d9d5d835',
};
/** nextAuthOptions.ts as AUTH-01 left it (main), and its signIn, whole. */
const MAIN_OPTIONS = '065f6a72e88230fce373387602c2e02bd2480fac4654bf1f8cd243e09f1e82b0';
const MAIN_SIGN_IN = '0f357a440f0387c366d55cbc1d23419f4b8974c88084bf58491a791b84999beb';
/** What AUTH-02 adds to nextAuthOptions.ts, each as [its text, what stood in its place]. */
const OPTIONS_ADDED: readonly [added: string, before: string][] = [
  [[
    ' *',
    ' * AUTH-02 — next-auth clears only its own cookies on sign-out; the signed',
    ' * userEmail cookie goes with them. events.signOut calls clearSessionCookie,',
    ' * which the route hands in beside setSessionCookie; it has no default.',
    '',
  ].join('\n'), ''],
  [[
    "  /** AUTH-02: deletes the signed userEmail cookie on sign-out — the route hands in a delete from next/headers' cookies(). Required: no default. */",
    '  clearSessionCookie: () => Promise<void>;',
    '',
  ].join('\n'), ''],
  ['{ prisma, setSessionCookie, clearSessionCookie, newId = generateId,', '{ prisma, setSessionCookie, newId = generateId,'],
  [[
    '    events: {',
    '      // AUTH-02: next-auth clears only its own cookies on sign-out; the signed userEmail cookie goes with them.',
    '      async signOut() {',
    '        await clearSessionCookie();',
    '      },',
    '    },',
    '',
  ].join('\n'), ''],
];
/** Every path under src, as main lists it (this file apart): how many, and one hash of the list. */
const MAIN_SRC_PATHS: readonly [number, string] = [1568, '9a4ce5f8f3c8d6246f239ba794a0a93b011ebcf05ec7077be2aa0013def6d6cd'];
/** The migrations' folder as main lists it. */
const MAIN_MIGRATIONS: readonly [number, string] = [158, '24788451d5bff4c7fabb92e77a76c72e27019810fafa6b5fe9a214d396e072fb'];

test('T4 NOTHING ELSE MOVED: the login, verify and logout routes, src/middleware.ts, cookie-auth.ts, providerEmail.ts, AnswersClient.tsx and AppLayout.tsx byte for byte main’s, the schema as it stood; nextAuthOptions.ts AUTH-01’s but AUTH-02’s four additions, signIn’s body byte for byte AUTH-01’s; no file added under src but this test (HOST-05c, 2026-12-20: and HOST-05c’s three — liveJoinAct.ts, LiveJoinButton.tsx and host05c.test.ts); no migration', () => {
  for (const [file, sha] of Object.entries(MAIN_WHOLE)) assert.equal(sha256(whole(file)), sha, `${file}: main’s, byte for byte`);
  assert.equal(Object.keys(MAIN_WHOLE).length, 9);
  // the options: signIn AUTH-01's; the file AUTH-01's but the four additions
  const options = whole(OPTIONS);
  assert.equal(sha256(blockAt(options, 'async signIn(')), MAIN_SIGN_IN, 'signIn’s body: AUTH-01’s, byte for byte');
  let before = options;
  for (const [added, stood] of OPTIONS_ADDED) {
    assert.equal(count(before, added), 1, `once in the file: ${added.trim().split('\n')[0]}`);
    before = before.replace(added, stood);
  }
  assert.equal(sha256(before), MAIN_OPTIONS, 'nextAuthOptions.ts but AUTH-02’s four additions: AUTH-01’s, byte for byte');
  // no file added under src but this test — HOST-05c (2026-12-20): and HOST-05c's three, set apart below
  const src = everyFileUnder('src');
  assert.ok(src.includes(THIS), 'this file is on file');
  const HOST_05C = ['src/lib/liveJoinAct.ts', 'src/components/trip/LiveJoinButton.tsx', 'src/lib/__tests__/host05c.test.ts']; for (const added of HOST_05C) assert.ok(src.includes(added), `${added}: HOST-05c’s, on file`); const rest = src.filter((file) => file !== THIS && !HOST_05C.includes(file)); // HOST-05c (2026-12-20): liveJoinAct.ts, LiveJoinButton.tsx and host05c.test.ts, added by HOST-05c, set apart beside this file — this file alone until then; liveJoinWords.ts, LiveStopView.tsx and globals.css, which HOST-05c changes, keep their paths
  assert.deepEqual([rest.length, sha256(rest.join('\n'))], [...MAIN_SRC_PATHS], 'every other path under src: main’s — none added, none gone (HOST-05c, 2026-12-20: but HOST-05c’s three)');
  // no migration
  const migrations = readdirSync(resolve(process.cwd(), MIGRATIONS)).sort();
  assert.deepEqual([migrations.length, sha256(migrations.join('\n'))], [...MAIN_MIGRATIONS], 'the migrations’ folder: main’s');
  assert.deepEqual(migrations.filter((name) => /auth_?02/i.test(name)), []);
});
