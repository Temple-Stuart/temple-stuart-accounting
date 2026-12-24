import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import GitHubProvider from 'next-auth/providers/github';
import { PrismaAdapter } from '@auth/prisma-adapter';
import type { PrismaClient } from '@prisma/client';
import { signCookie } from '@/lib/cookie-auth';
import { VOUCH_REFUSED, githubLinkedVouchOf, githubVouchOf, googleVouchOf, type VouchedEmail } from '@/lib/auth/providerEmail';

/**
 * ENV-01 — THE configured NextAuth options, as one function the route and the
 * tests share. The route (src/app/api/auth/[...nextauth]/route.ts) passes the
 * real PrismaClient and next/headers' cookie jar; the callback test
 * (src/lib/__tests__/nextAuthCallback.test.ts) passes fakes and drives
 * next-auth's own core handler with these options to build the GitHub and
 * Google authorize URLs — so the redirect_uri host next-auth derives from
 * NEXTAUTH_URL (utils/detect-origin.js, 4.24.15) is asserted against the app's
 * host on every `npm test`, the way it was not the night the bare-domain value
 * broke sign-in.
 *
 * Providers read their client ids at CALL time (process.env literals — the env
 * law's grep sees them). The session secret is JWT_SECRET (SECRET-01).
 *
 * AUTH-01 — a provider's address is accepted only when the provider says it
 * verified it. signIn asks FIRST, for the address the cookie will be signed for
 * (src/lib/auth/providerEmail.ts): Google — its claims hold that address with
 * email_verified true; GitHub — the account's own address list (GitHub's
 * /user/emails, read with the sign-in's own token) holds it, verified. Anything
 * else is refused: a warn line names why (never the address), signIn returns
 * false, and no row is made or changed and no cookie is set.
 *
 * AUTH-01c — a GitHub account already linked here signs in to its user; a
 * GitHub account new here is checked as before. signIn first reads the GitHub
 * account's link — next-auth's Account row, by its unique key (provider,
 * providerAccountId): linked to the user signing in, the address handed is
 * taken (githubLinkedVouchOf); linked to another user, refused; no row, the
 * check above.
 *
 * AUTH-02 — next-auth clears only its own cookies on sign-out; the signed
 * userEmail cookie goes with them. events.signOut calls clearSessionCookie,
 * which the route hands in beside setSessionCookie; it has no default.
 */
export interface AuthOptionDeps {
  prisma: PrismaClient;
  /** Sets the HMAC-signed userEmail cookie the API routes read — the route hands in next/headers' cookies(). */
  setSessionCookie: (value: string) => Promise<void>;
  /** AUTH-02: deletes the signed userEmail cookie on sign-out — the route hands in a delete from next/headers' cookies(). Required: no default. */
  clearSessionCookie: () => Promise<void>;
  newId?: () => string;
  /** AUTH-01: the GitHub account's own address list, read with the sign-in's token — readGithubEmails unless handed in. */
  githubEmails?: (accessToken: string) => Promise<unknown>;
}

function generateId() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

/** AUTH-01: GET GitHub's /user/emails with the sign-in's own token. A non-OK answer hands null, which githubVouchOf refuses. */
async function readGithubEmails(accessToken: string): Promise<unknown> {
  const res = await fetch('https://api.github.com/user/emails', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'TempleStuart/1.0',
    },
  });
  if (!res.ok) return null;
  return res.json();
}

export function buildAuthOptions({ prisma, setSessionCookie, clearSessionCookie, newId = generateId, githubEmails = readGithubEmails }: AuthOptionDeps): NextAuthOptions {
  return {
    adapter: PrismaAdapter(prisma),
    providers: [
      GoogleProvider({
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      }),
      GitHubProvider({
        clientId: process.env.GITHUB_CLIENT_ID!,
        clientSecret: process.env.GITHUB_CLIENT_SECRET!,
        issuer: 'https://github.com/login/oauth',
      }),
    ],
    callbacks: {
      async signIn({ user, account, profile }) {
        // AUTH-01: the provider vouches FIRST for the address the cookie will be signed for.
        // AUTH-01c: a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before.
        const provider = account?.provider;
        const token = account?.access_token;
        const linked = account?.provider === 'github'
          ? await prisma.account.findUnique({
            where: { provider_providerAccountId: { provider: 'github', providerAccountId: account.providerAccountId } },
            select: { userId: true },
          })
          : null;
        const vouch: VouchedEmail =
          provider === 'google' ? googleVouchOf(user.email, profile)
          : provider !== 'github' ? { ok: false, why: VOUCH_REFUSED.provider }
          : linked !== null ? githubLinkedVouchOf(user.email, linked.userId, user.id)
          : typeof token !== 'string' || token === '' ? { ok: false, why: VOUCH_REFUSED.githubToken }
          : githubVouchOf(user.email, await githubEmails(token));
        if (!vouch.ok) {
          console.warn(`[SignIn] refused: ${vouch.why}`);
          return false;
        }
        const normalizedEmail = vouch.email;
        // LOOKUP-EXACT-01 (2026-12-24): the user whose address IS this one — by equality; the provider's address is lower-cased (providerEmail.ts), as every stored one is
        const existingUser = await prisma.users.findFirst({
          where: { email: normalizedEmail },
        });
        if (!existingUser) {
          // Create user in our users table — SELL-03b: the provider verified
          // the address, so the account is verified at creation.
          await prisma.users.create({
            data: {
              id: newId(),
              email: normalizedEmail,
              name: user.name || normalizedEmail.split('@')[0],
              password: '',
              updatedAt: new Date(),
              email_verified_at: new Date(),
            },
          });
        } else if (!existingUser.email_verified_at) {
          // SELL-03b: an email-signup that never used its link, now signing in
          // through a provider that verified the same address — verified.
          await prisma.users.update({ where: { id: existingUser.id }, data: { email_verified_at: new Date() } });
        }

        // Set the userEmail cookie for API routes
        await setSessionCookie(signCookie(normalizedEmail));
        return true;
      },
    },
    events: {
      // AUTH-02: next-auth clears only its own cookies on sign-out; the signed userEmail cookie goes with them.
      async signOut() {
        await clearSessionCookie();
      },
    },
    pages: {
      signIn: '/',
    },
    // LAUNCH-01 SECRET-01: ONE session secret — the same JWT_SECRET middleware's
    // getToken and src/app/page.tsx's decode verify this token with. NEXTAUTH_SECRET
    // is retired — the boot guard (src/instrumentation.ts) refuses to start with it set.
    secret: process.env.JWT_SECRET,
  };
}
