/**
 * WORKLOG-01c (Alex, 2026-12-22) — THE ADDRESS of an account's GitHub hookup: the one rule of the hookup the browser reads.
 *
 * An account's Payload URL is the site's origin, then /api/webhooks/github/, then its hookup's key — with no doubled slash.
 * Every other rule of the hookup is src/lib/worklog/github.ts, which re-exports this one: the routes and the tests read the
 * address there. The panel under "connect GitHub" (src/components/worklog/WorkLogTable.tsx) draws it in the browser, over
 * window.location.origin, and reads it HERE: github.ts compares signatures through the house's constantTimeEqual, which
 * imports node:crypto, and a browser bundle cannot read node:crypto (Next's web build stops on "Reading from node:crypto is
 * not handled by plugins") — so the address stands in this leaf of its own, importing nothing (Alex's ruling, 2026-12-22).
 */

/** The path every hookup's address shares, before its key. */
export const GITHUB_HOOK_PATH = '/api/webhooks/github/';

/** An account's Payload URL: the origin, its trailing slashes dropped, then the path and the key — never a doubled slash. */
export function githubAddressOf(origin: string, key: string): string {
  return `${origin.replace(/\/+$/, '')}${GITHUB_HOOK_PATH}${key}`;
}
