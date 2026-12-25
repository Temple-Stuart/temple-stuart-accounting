/**
 * eventPeopleRead — THE ONE READ OF WHO IS AT AN EVENT (EVENTGUESTS-01, Alex, 2026-12-24).
 *
 * The only file under src that reads another account's name and picture for someone else. It answers three questions, one for each of the
 * three routes that ask it, and EACH ANSWER IS DECIDED BEFORE ANYTHING OF AN ACCOUNT IS READ:
 *
 *   eventFaceOf      who is going, for anyone signed in — while a trip page hands the event (guestMoves.ts eventHandedOf over the pages' own
 *                    kept read, the one question it is asked) and the event is ahead (hostedEvents.ts hostedTimeOf); else null. The words are
 *                    the page's own rule over the count read now (liveJoinWords.ts liveJoinGoingWords); the people, the first PEOPLE_SHOWN
 *                    going in the order they answered; and how many more. Only the accounts of those drawn are read.
 *   eventAnswersOf   everyone who answered an event, for its host: the event found by its id AND its host, else null — past or ahead, on a
 *                    page or not. In hostListOf's order.
 *   guestPictureOf   where a guest's picture is fetched from (eventPeople.ts pictureSourceOf): for the event's host; or for anyone signed in
 *                    while that guest is going, the event is ahead and a trip page hands it. Null for any other, for no such guest, and for a
 *                    guest with no picture.
 *
 * WHAT IT READS OF AN ACCOUNT: two queries whatever their number — users by the guests' ids (id, name, email), then next-auth's User by those
 * emails (email, image), the one place a Google or GitHub sign-in's picture is held. Each guest is matched to its account by id and to its
 * picture by email, never by place. What is handed on is eventPeople.ts personOf's, which has no place for an email or an account's id:
 * the email leaves this file in nothing.
 *
 * It WRITES NOTHING and fetches nothing. Nothing is caught: a guest whose account is not there, and a status outside the five
 * (hostedEvents.ts hostedGuestOf), are the database's errors, thrown naming the guest's row and nothing of the account.
 */
import type { Prisma } from '@prisma/client';
import { liveJoinGoingWords } from '@/lib/liveJoinWords';
import { loadLiveStops } from '@/lib/liveStopsLoad';
import { prisma } from '@/lib/prisma';
import { PEOPLE_SHOWN, hostListOf, isGoing, personOf, pictureSourceOf, type EventAccount, type EventFace, type EventGuest } from './eventPeople';
import { eventHandedOf } from './guestMoves';
import { fullOf, hostedEventOf, hostedGuestOf, hostedTimeOf, spotsLeftOf, type HostedEventDbRow, type HostedGuest, type HostedGuestDbRow } from './hostedEvents';

// ── THE ROWS ────────────────────────────────────────────────────────────────

/** The columns the rules read of an event, and of a guest. */
const EVENT = { id: true, routine_id: true, step_id: true, occurrence_at: true, mode: true, spots: true, rsvp_by: true, invite: true } satisfies Prisma.operations_hosted_eventsSelect;
const GUEST = { id: true, user_id: true, status: true, note: true } satisfies Prisma.operations_event_guestsSelect;
/** An event with its guests, in the order they answered. */
const WITH_GUESTS = { ...EVENT, guests: { select: GUEST, orderBy: [{ created_at: 'asc' }, { id: 'asc' }] } } satisfies Prisma.operations_hosted_eventsSelect;

/** A guest as this file holds one: its row's id, with the row as the rules read it — its status proven. */
type Guest = HostedGuest & { readonly id: string };
const guestOf = (row: HostedGuestDbRow): Guest => ({ id: row.id, ...hostedGuestOf(row) });

// ── FOR ANYONE BUT THE HOST ─────────────────────────────────────────────────

/** Is the event still ahead at `now`. */
const isAhead = (event: HostedEventDbRow, now: Date): boolean => hostedTimeOf(hostedEventOf(event), now) !== 'past';
/** Does a trip page hand the event: the one question asked of the pages' kept read, up to a minute old, and nothing of a row answered. */
const isOnAPage = async (eventId: string): Promise<boolean> => eventHandedOf((await loadLiveStops()).stops, eventId);

// ── THE ACCOUNTS ────────────────────────────────────────────────────────────

/**
 * The guests' accounts, read in two queries whatever their number, and asked for by the guest: its account by id, that account's picture by
 * email. An account that never signed in through Google or GitHub holds no picture. An account that is not there is thrown.
 */
async function accountsOf(guests: readonly Guest[]): Promise<(guest: Guest) => EventAccount> {
  const users = await prisma.users.findMany({ where: { id: { in: guests.map((guest) => guest.userId) } }, select: { id: true, name: true, email: true } });
  const signIns = await prisma.user.findMany({ where: { email: { in: users.map((user) => user.email) } }, select: { email: true, image: true } });
  const userOf = new Map(users.map((user) => [user.id, user]));
  const imageOf = new Map(signIns.map((signIn) => [signIn.email, signIn.image]));
  return (guest) => {
    const user = userOf.get(guest.userId);
    if (user === undefined) throw new Error(`eventPeopleRead: guest row ${guest.id} names an account that is not there — its foreign key holds one`);
    return { name: user.name, email: user.email, image: imageOf.get(user.email) ?? null };
  };
}

// ── THE THREE ANSWERS ───────────────────────────────────────────────────────

/** Who is going to an event, for anyone signed in. Null: no trip page hands it, it already began, or it is not there. */
export async function eventFaceOf(eventId: string, now: Date): Promise<EventFace | null> {
  if (!(await isOnAPage(eventId))) return null;
  const event = await prisma.operations_hosted_events.findFirst({ where: { id: eventId }, select: WITH_GUESTS });
  if (event === null || !isAhead(event, now)) return null;
  const going = event.guests.map(guestOf).filter(isGoing);
  const { spots } = event;
  const words = liveJoinGoingWords({ spots, going: going.length, spotsLeft: spotsLeftOf(spots, going.length), full: fullOf(spots, going.length) });
  const drawn = going.slice(0, PEOPLE_SHOWN);
  const accountOf = await accountsOf(drawn);
  return { words, people: drawn.map((guest) => personOf(guest.id, accountOf(guest))), more: going.length - drawn.length };
}

/** Everyone who answered an event of the caller's own, and how each stands. Null: no such event of theirs. */
export async function eventAnswersOf(eventId: string, hostId: string): Promise<EventGuest[] | null> {
  const event = await prisma.operations_hosted_events.findFirst({ where: { id: eventId, user_id: hostId }, select: WITH_GUESTS });
  if (event === null) return null;
  const answered = hostListOf(event.guests.map(guestOf));
  const accountOf = await accountsOf(answered);
  return answered.map((guest) => ({ ...personOf(guest.id, accountOf(guest)), status: guest.status }));
}

/** Where a guest's picture is fetched from, for this caller. Null: not theirs to see, no such guest, or no picture. */
export async function guestPictureOf(guestId: string, callerId: string, now: Date): Promise<string | null> {
  const row = await prisma.operations_event_guests.findUnique({ where: { id: guestId }, select: { ...GUEST, event: { select: { ...EVENT, user_id: true } } } });
  if (row === null) return null;
  const guest = guestOf(row);
  const { event } = row;
  if (event.user_id !== callerId && !(isGoing(guest) && isAhead(event, now) && (await isOnAPage(event.id)))) return null;
  const accountOf = await accountsOf([guest]);
  return pictureSourceOf(accountOf(guest).image);
}
