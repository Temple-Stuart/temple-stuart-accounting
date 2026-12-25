/**
 * eventPeople — WHAT ONE ACCOUNT IS HANDED OF ANOTHER AT AN EVENT (EVENTGUESTS-01, Alex, 2026-12-24). PURE.
 *
 * The card of an event on a trip page shows a signed-in visitor who is going; an event opened on the calendar shows its host who answered.
 * What of a guest is handed is said here, once: the shapes, the name as it is cut, the picture's address as this app hands it, and the
 * order and the words of a host's list. eventPeopleRead.ts, the one read, fills them. No shape handed has a place for an email, for an
 * account's id, or for the address a picture is kept at.
 *
 *   personNameOf      the name shown: a first word and a last initial — or GUEST_WORD.
 *   personOf          an EventPerson, from the guest row's id and what was read of the account.
 *   pictureSourceOf   where a held picture may be fetched from, or null. The server's alone: what it answers is never handed on.
 *   PICTURE_…         what the picture's route asks besides: its address, the kinds it hands, the most bytes, its wait, its limit an hour.
 *   isGoing           is this guest coming — goingOf's own count of the one.
 *   STANDING_WORDS    how a guest stands, as their host reads it; hostListOf, the order of that list.
 *
 * PURE: no Prisma, no Next, no React, no clock — goingOf and the type GuestStatus from the hosting rules, and nothing else.
 */
import { goingOf, type GuestStatus } from './hostedEvents';

// ── WHAT IS HANDED ──────────────────────────────────────────────────────────

/** All another person is ever handed of a guest. */
export interface EventPerson {
  /** The guest ROW's id — never an account's. */
  readonly id: string;
  readonly name: string;
  /** The shown name's first character, as a capital: what a bubble holds with no picture, or with one that does not load (Alex, 2026-12-24). */
  readonly letter: string;
  /** THIS app's own address for the picture; null: there is none to hand. */
  readonly picture: string | null;
}
/** A guest as their host is handed them: a person, and how they stand. */
export interface EventGuest extends EventPerson { readonly status: GuestStatus }
/** Who is going, as a card is handed it: the going line's words, those drawn, and how many are left. */
export interface EventFace {
  readonly words: string;
  readonly people: readonly EventPerson[];
  readonly more: number;
}

// ── A PERSON ────────────────────────────────────────────────────────────────

/** What is read of an account. The email is read to find the picture and to tell a name that is its front; it is in none of the shapes above. */
export interface EventAccount {
  readonly name: string;
  readonly email: string;
  readonly image: string | null;
}

/** The name shown for an account that gave none to show. */
export const GUEST_WORD = 'Guest';
/** A text's first character, as a capital — by the character, never half of one. */
const capitalOf = (text: string): string => [...text][0].toUpperCase();

/**
 * The name shown: the first word; then, when a later word starts with a letter of any script, the last such word's first character as a
 * capital and a full stop — "Maya Rivers" is "Maya R.". GUEST_WORD for a blank name; for a name that holds an "@"; and for a name that is
 * exactly the part of the account's email before the "@" — what a sign-in that gave no name is stored under (nextAuthOptions.ts) —
 * compared as written: Sam at sam@… is Sam.
 */
export function personNameOf({ name, email }: Pick<EventAccount, 'name' | 'email'>): string {
  const said = name.trim();
  if (said === '' || said.includes('@') || said === email.split('@')[0]) return GUEST_WORD;
  const [first, ...later] = said.split(/\s+/);
  const last = later.filter((word) => /^\p{L}/u.test(word)).at(-1);
  return last === undefined ? first : `${first} ${capitalOf(last)}.`;
}

// ── A PICTURE ───────────────────────────────────────────────────────────────

/** Where this app hands a guest's picture. */
export const PICTURE_ROUTE = '/api/operations/hosted-events/people/picture';
/** The hosts a picture may be fetched from: where Google and GitHub, the two sign-ins that give one, keep it. */
export const PICTURE_HOSTS: readonly string[] = ['lh3.googleusercontent.com', 'lh4.googleusercontent.com', 'lh5.googleusercontent.com', 'lh6.googleusercontent.com', 'avatars.githubusercontent.com'];
/** The kinds handed. Never image/svg+xml: a drawing in code can carry a script. */
export const PICTURE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
/** The most bytes handed. */
export const PICTURE_MAX_BYTES = 1_000_000;
/** How long the picture's host is waited for, in milliseconds. */
export const PICTURE_WAIT_MS = 5_000;
/** Three hundred pictures per caller per hour — the route asks rateLimit for it, keyed by the caller's id, before the guest is read. */
export const PICTURE_LIMIT = { limit: 300, windowSeconds: 3600 } as const;
/** What a caller over the limit is told — said from the limit itself, never retyped. */
export const PICTURE_LIMIT_WORDS = `at most ${PICTURE_LIMIT.limit} pictures in ${PICTURE_LIMIT.windowSeconds / 60} minutes — try again later`;

/** The address a held picture may be fetched from: https, exactly one of PICTURE_HOSTS, no port, no user, no password — as the URL's own parser reads it; else null. */
export function pictureSourceOf(image: string | null): string | null {
  if (image === null || !URL.canParse(image)) return null;
  const at = new URL(image);
  return at.protocol === 'https:' && PICTURE_HOSTS.includes(at.hostname) && at.port === '' && at.username === '' && at.password === '' ? at.href : null;
}

/** A person as they are handed: the guest row's id, the name shown and its letter, and this app's address for the picture when there is one to fetch. */
export function personOf(id: string, account: EventAccount): EventPerson {
  const name = personNameOf(account);
  return { id, name, letter: capitalOf(name), picture: pictureSourceOf(account.image) === null ? null : `${PICTURE_ROUTE}?guest=${encodeURIComponent(id)}` };
}

// ── WHO IS GOING, AND HOW EACH STANDS ───────────────────────────────────────

/** Is this guest coming: goingOf's own count, of the one. */
export const isGoing = (guest: { readonly status: GuestStatus }): boolean => goingOf([guest]) === 1;
/** How many people a card draws; the rest are counted. */
export const PEOPLE_SHOWN = 8;
/** How a guest stands, as their host reads it. */
export const STANDING_WORDS: Readonly<Record<GuestStatus, string>> = { in: 'in', accepted: 'in', applied: 'asked', declined: 'declined', out: 'out' };

/** A standing's place in a host's list: who waits on an answer, who is coming — in and accepted together — who was declined, who left. */
const HOST_ORDER: Readonly<Record<GuestStatus, number>> = { applied: 0, in: 1, accepted: 1, declined: 2, out: 3 };
/** A host's list, a new one: by HOST_ORDER, each standing's guests in the order handed. */
export const hostListOf = <T extends { readonly status: GuestStatus }>(guests: readonly T[]): T[] => [...guests].sort((a, b) => HOST_ORDER[a.status] - HOST_ORDER[b.status]);
