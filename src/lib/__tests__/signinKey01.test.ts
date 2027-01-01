/**
 * SIGNIN-KEY-01 (2027-01-01) — THE SIGN-UP LINK IS SIGNED WITH A KEY OF ITS OWN, AND FOUR ROUTES LOOK THE USER UP.
 *
 *   K1  THE LINK'S KEY — src/lib/auth/prismaVerifyDb.ts verificationSecret: made from JWT_SECRET under a label of its own, as the guest
 *       links, the price quotes and the home page's requests have theirs. A link is checked under it alone; a cookie is read as it was.
 *   K2  THE FOUR ROUTES, RUN — the cookie, then the user (src/lib/auth-helpers.ts getCurrentUser), then the work. Where there is no
 *       user each answers its own 401, and nothing is done.
 *
 * The routes run over a table of one user, a Google that is never called and a database that holds no rows. No network. Every address,
 * key and secret here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { QUOTE_SEAL_DOMAIN, quoteKeyFrom } from '../activities/quoteSeal';
import { verificationSecret } from '../auth/prismaVerifyDb';
import { hashToken, mintToken, parseToken } from '../auth/verification';
import { requestSeal } from '../frontRequests';
import { code, functionBody } from '../sourceText';

const SECRET = 'signinKey01-made-up-secret';
process.env.JWT_SECRET = SECRET;
process.env.GOOGLE_PLACES_API_KEY = 'signinKey01-made-up-places-key';

// ── THE APP OVER ITS STAND-INS ───────────────────────────────────────────────

const KITE = { id: 'made-up-kite', email: 'kite@example.com' };
/** The cookie as the browser sends it; and what was done, in order. */
let cookie: string | null = null;
const done: string[] = [];

const req = createRequire(resolve(process.cwd(), 'package.json'));
/** Put where the loader keeps a module it has read, before the app is read. */
const standIn = (file: string, exports: object): void => {
  const name = req.resolve(file);
  assert.ok(req.cache[name] === undefined, `${file} has not been read yet`);
  req.cache[name] = { id: name, filename: name, loaded: true, exports } as unknown as NodeJS.Module;
};
standIn('next/headers', { cookies: async () => ({ get: (name: string) => (name === 'userEmail' && cookie !== null ? { name, value: cookie } : undefined) }) });
standIn('./src/lib/prisma.ts', { prisma: { users: { findFirst: async ({ where }: { where: { email: string } }) => { done.push(`the user ${where.email}`); return where.email === KITE.email ? KITE : null; } } } });
standIn('./src/lib/googlePlacesQuota.ts', {
  googleFetch: async () => { done.push('a call to Google'); return new Response('made-up-picture', { headers: { 'content-type': 'image/png' } }); },
  getGoogleUsage: async () => { done.push('the usage read'); return { yearMonth: '2027-01', callCount: 0, cap: 1, pct: 0 }; },
  GooglePlacesQuotaError: class extends Error {},
});
standIn('@prisma/client', { PrismaClient: class { readonly $queryRaw = async (): Promise<never[]> => { done.push('a query'); return []; }; } });
const { guestKey, signCookie, verifyCookie } = req('./src/lib/cookie-auth.ts') as typeof import('../cookie-auth');

// ── K1 · THE LINK'S KEY ──────────────────────────────────────────────────────

/** The labels in use: the sign-up link's, the guest links', the price quotes' and the home page's requests'. */
const LABELS = ['ts-email-link:v1', 'ts-guest:v1', QUOTE_SEAL_DOMAIN, 'front-request:'] as const;
const keyOf = (label: string): Buffer => createHmac('sha256', SECRET).update(label).digest();

test('K1 a link is read back under the key it was signed with, and gives the hash that is stored', () => {
  const { token, hash } = mintToken(verificationSecret());
  assert.equal(parseToken(token, verificationSecret()), hash);
  assert.equal(hash, hashToken(token.split('.')[0]));
});

test('K1 the link and the cookie are two things, and each is read by its own reader alone', () => {
  const { token } = mintToken(verificationSecret());
  const [random, signature] = token.split('.');
  const inHex = Buffer.from(signature, 'base64url').toString('hex');
  assert.equal(inHex.length, 64);
  assert.deepEqual([verifyCookie(token), verifyCookie(`${random}.${inHex}`)], [null, null]);
});

test('K1 a sign-in cookie is signed and read as it was', () => {
  const value = signCookie(KITE.email);
  assert.equal(value, `${KITE.email}.${createHmac('sha256', SECRET).update(KITE.email).digest('hex')}`);
  assert.equal(verifyCookie(value), KITE.email);
});

test('K1 a link is checked under its own key alone: one signed under JWT_SECRET itself, or under another label, is refused', () => {
  for (const key of [SECRET, ...LABELS.slice(1).map((label) => keyOf(label).toString('hex'))]) assert.equal(parseToken(mintToken(key).token, verificationSecret()), null);
});

test('K1 four labels and four keys: each is the one its own file signs with, and none is another’s', () => {
  const [link, guest, quote, request] = LABELS.map(keyOf);
  assert.equal(verificationSecret(), link.toString('hex'));
  assert.deepEqual(guestKey(), guest);
  assert.deepEqual(quoteKeyFrom(SECRET), quote);
  assert.equal(requestSeal('made-up-request'), createHmac('sha256', request).update('made-up-request').digest('hex'));
  assert.equal(new Set<string>(LABELS).size, 4);
  assert.equal(new Set([link, guest, quote, request].map((key) => key.toString('hex'))).size, 4);
});

test('K1 without JWT_SECRET there is no key: it throws, in the words it threw in', () => {
  const noKey = { name: 'Error', message: 'JWT_SECRET environment variable is required to sign verification links' };
  try {
    delete process.env.JWT_SECRET;
    assert.throws(() => verificationSecret(), noKey);
    process.env.JWT_SECRET = '';
    assert.throws(() => verificationSecret(), noKey);
  } finally {
    process.env.JWT_SECRET = SECRET;
  }
});

// ── K2 · THE FOUR ROUTES, RUN ────────────────────────────────────────────────

/** Each route by its address, the word of its 401, and what it does for a user. */
const ROUTES = [
  { api: 'places/photo', word: 'Unauthorized', work: ['a call to Google'] },
  { api: 'places/usage', word: 'Unauthorized', work: ['the usage read'] },
  { api: 'workbench/corpus-context', word: 'unauthorized', work: Array.from({ length: 5 }, () => 'a query') },
  { api: 'workbench/recent-chunks', word: 'unauthorized', work: ['a query'] },
] as const;

for (const { api, word, work } of ROUTES) {
  test(`K2 /api/${api}: the user is looked up before anything else, and where there is none it answers its 401 and does nothing`, async () => {
    const file = `src/app/api/${api}/route.ts`;
    const { GET } = req(`./${file}`) as { readonly GET: (request: NextRequest) => Promise<Response> };
    const asked = async (value: string | null): Promise<Response> => {
      cookie = value;
      done.length = 0;
      return GET(new NextRequest(`https://app.example.test/api/${api}?ref=made-up-picture`));
    };
    const refused = async (value: string | null, looked: string[]): Promise<void> => {
      const answer = await asked(value);
      assert.deepEqual([answer.status, await answer.json(), done], [401, { error: word }, looked]);
    };
    await refused(null, []);
    await refused(`${KITE.email}.not-signed`, []);
    await refused(signCookie('nobody@example.com'), ['the user nobody@example.com']);
    assert.equal((await asked(signCookie(KITE.email))).status, 200);
    assert.deepEqual(done, [`the user ${KITE.email}`, ...work]);

    const text = code(file);
    assert.ok(!text.includes('getVerifiedEmail'), `${file} holds no getVerifiedEmail`);
    assert.match(functionBody(text, 'GET') ?? '', new RegExp(`^export async function GET\\([^)]*\\) \\{\\s*const user = await getCurrentUser\\(\\);\\s*if \\(!user\\) \\{\\s*return NextResponse\\.json\\(\\{ error: '${word}' \\}, \\{ status: 401 \\}\\);\\s*\\}`));
  });
}
