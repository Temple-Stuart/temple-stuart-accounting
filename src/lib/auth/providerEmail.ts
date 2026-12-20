/**
 * AUTH-01 — a provider's address is accepted only when the provider says it verified it.
 *
 * The sign-in callback (src/lib/auth/nextAuthOptions.ts signIn) hands each function the address the sign-in
 * chose — the one the cookie will be signed for — and the provider's own word about it. Each vouches only
 * when that address is the provider's AND the provider says it is verified, and hands it back lower-cased
 * and trimmed:
 *   googleVouchOf — Google's claims hold the same address, with email_verified exactly true;
 *   githubVouchOf — the account's own address list (GitHub's /user/emails) holds the same address, with
 *                   verified exactly true. Another entry's verified address vouches for nothing.
 * AUTH-01c — a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before:
 *   githubLinkedVouchOf — the GitHub account's link (next-auth's Account row) is to the user signing in: the address
 *                   handed, lower-cased and trimmed; a link to another user is refused.
 * Every refusal names its why (VOUCH_REFUSED); no why holds an address. PURE: no imports, no I/O.
 */

export type VouchedEmail = { ok: true; email: string } | { ok: false; why: string };

/** Each refusal's why — the callback warns with it. None holds an address. */
export const VOUCH_REFUSED = Object.freeze({
  noAddress: 'the sign-in handed no address',
  provider: 'not a Google or GitHub sign-in',
  githubToken: 'a GitHub sign-in with no access token',
  googleClaims: 'the Google claims are not an object',
  googleAddress: 'the Google claims do not hold the address',
  googleUnverified: 'Google does not say it verified the address',
  githubList: 'the GitHub address list could not be read',
  githubAddress: 'the GitHub address list does not hold the address',
  githubUnverified: 'GitHub does not say it verified the address',
  githubOtherUser: 'a GitHub account linked to another user',
});

const refused = (why: string): VouchedEmail => ({ ok: false, why });

/** An address as compared and as handed back: trimmed, lower-cased. Only a non-empty string is one. */
function addressOf(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const address = value.trim().toLowerCase();
  return address === '' ? null : address;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Google: its claims (the profile) hold the chosen address, and email_verified is exactly true. */
export function googleVouchOf(chosen: unknown, profile: unknown): VouchedEmail {
  const address = addressOf(chosen);
  if (address === null) return refused(VOUCH_REFUSED.noAddress);
  if (!isRecord(profile)) return refused(VOUCH_REFUSED.googleClaims);
  if (addressOf(profile.email) !== address) return refused(VOUCH_REFUSED.googleAddress);
  if (profile.email_verified !== true) return refused(VOUCH_REFUSED.googleUnverified);
  return { ok: true, email: address };
}

/** GitHub: the account's own list holds the chosen address, and that entry's verified is exactly true. */
export function githubVouchOf(chosen: unknown, emails: unknown): VouchedEmail {
  const address = addressOf(chosen);
  if (address === null) return refused(VOUCH_REFUSED.noAddress);
  if (!Array.isArray(emails)) return refused(VOUCH_REFUSED.githubList);
  const entry = emails.find((item: unknown) => isRecord(item) && addressOf(item.email) === address);
  if (!isRecord(entry)) return refused(VOUCH_REFUSED.githubAddress);
  if (entry.verified !== true) return refused(VOUCH_REFUSED.githubUnverified);
  return { ok: true, email: address };
}

/**
 * AUTH-01c — a GitHub account already linked here signs in to its user; a GitHub account new here is checked as before
 * (githubVouchOf). `linkedTo` is the user id on the GitHub account's link: the user signing in → the chosen address, lower-cased
 * and trimmed; anything else → refused.
 */
export function githubLinkedVouchOf(chosen: unknown, linkedTo: unknown, userId: unknown): VouchedEmail {
  if (typeof linkedTo !== 'string' || linkedTo === '' || linkedTo !== userId) return refused(VOUCH_REFUSED.githubOtherUser);
  const address = addressOf(chosen);
  if (address === null) return refused(VOUCH_REFUSED.noAddress);
  return { ok: true, email: address };
}
