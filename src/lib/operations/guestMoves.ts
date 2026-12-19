/**
 * guestMoves — A GUEST'S MOVE, AS THE GUESTS' ROUTE ASKS IT (HOST-05b, Alex, 2026-12-19). PURE.
 *
 * A signed-in person joins, applies to or leaves a hosted event that a trip page hands. What a move makes of their row is the
 * hosting rules' own (hostedEvents.ts guestMoveOf); the route is the guests' route, in the hosting route's own folder. Here is
 * what that route asks besides, each by its name:
 *   GUEST_MOVE_LIMIT   how many moves one caller makes in an hour (rateLimit.ts), and the words a caller over it is told.
 *   guestBodyOf        the body, read: an object; its event an id — else the same 404 as an event no trip page hands; its move
 *                      one of the three; its note handed on untouched — guestMoveOf reads it, never this file.
 *   eventHandedOf      does a trip page hand this event: some stop's joins (liveStops.ts liveJoinsOf) hold a row whose event's
 *                      id it is. The route asks the kept read (liveStopsLoad.ts) this one question, and answers nothing of a row.
 *   guestWriteOf       what a move writes of the caller's own row: its status, its note — and decided_at none, for a host's
 *                      answer stands for the application it answered.
 *   GuestRefused       a move's refusal, thrown inside the route's transaction so nothing is written, and answered 409.
 *
 * PURE: no Prisma, no Next, no React, no clock — it imports the hosting rules, the id check and the live stops' reader alone.
 */
import { GUEST_MOVES, type GuestMove, type GuestMoveResult, type GuestStatus } from './hostedEvents';
import { isValidUuid } from './parseUuid';
import { liveJoinsOf, type LiveStop } from '../liveStops';

// ── HOW OFTEN ───────────────────────────────────────────────────────────────

/** Thirty moves per caller per hour — the route asks rateLimit for it, keyed by the caller's id, before the body is read. */
export const GUEST_MOVE_LIMIT = { limit: 30, windowSeconds: 3600 } as const;
/** What a caller over the limit is told — said from the limit itself, never retyped. */
export const GUEST_MOVE_LIMIT_WORDS = `at most ${GUEST_MOVE_LIMIT.limit} moves in ${GUEST_MOVE_LIMIT.windowSeconds / 60} minutes — try again later`;

// ── THE BODY ────────────────────────────────────────────────────────────────

/** A good body: the event's id, the move, and the note as given. */
export interface GuestBody {
  readonly event: string;
  readonly move: GuestMove;
  /** As given — absent, null, text or anything else: guestMoveOf reads it (apply alone), never this file. */
  readonly note: unknown;
}

/** The body, read: a good body; a 400 naming its field; or the 404 an event that is no one's gets. */
export type GuestBodyRead =
  | { readonly ok: true; readonly body: GuestBody }
  | { readonly ok: false; readonly status: 400; readonly field: 'body' | 'move'; readonly words: string }
  | { readonly ok: false; readonly status: 404 };

/** guestBodyOf's refusals, by name. */
export const GUEST_BODY_WORDS = 'the body must be an object — the event, the move and, to apply, a note';
export const GUEST_MOVE_WORDS = `move must be one of ${GUEST_MOVES.join(', ')}`;

const isMove = (v: unknown): v is GuestMove => (GUEST_MOVES as readonly unknown[]).includes(v);

/**
 * The body as the route reads it, in this order: an object — never an array, never null (else 400, field body); its event an
 * id (parseUuid.ts isValidUuid — else 404, the answer an event no trip page hands gets, so an id is never told apart from an
 * event); its move one of GUEST_MOVES (else 400, field move, the words naming the three); its note handed on untouched.
 */
export function guestBodyOf(raw: unknown): GuestBodyRead {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false, status: 400, field: 'body', words: GUEST_BODY_WORDS };
  const { event, move, note } = raw as { readonly event?: unknown; readonly move?: unknown; readonly note?: unknown };
  if (!isValidUuid(event)) return { ok: false, status: 404 };
  if (!isMove(move)) return { ok: false, status: 400, field: 'move', words: GUEST_MOVE_WORDS };
  return { ok: true, body: { event, move, note } };
}

// ── HANDED ──────────────────────────────────────────────────────────────────

/**
 * Does a trip page hand this event: some stop's joins — liveStops.ts liveJoinsOf, the rows whose event a trip page hands, read
 * as the page reads them — hold a row whose event's id is `eventId`. The stops are the kept read's (liveStopsLoad.ts
 * loadLiveStops), up to a minute old: this answers only whether a page hands the event. Every rule of a move reads it fresh.
 */
export function eventHandedOf(stops: readonly Pick<LiveStop, 'days' | 'costs'>[], eventId: string): boolean {
  return stops.some((stop) => liveJoinsOf(stop).some(({ item }) => item.row.host !== null && item.row.host.id === eventId));
}

// ── THE WRITE ───────────────────────────────────────────────────────────────

/** What a move writes of the caller's own row. */
export interface GuestWrite {
  readonly status: GuestStatus;
  readonly note: string | null;
  /** None after any move: a host's answer stands for the application it answered (the CHECK operations_event_guests_decided_iff_decided). */
  readonly decided_at: null;
}

/** The caller's own row as a move leaves it, from guestMoveOf's ok answer: its status, its note, and decided_at none. */
export function guestWriteOf(result: Extract<GuestMoveResult, { readonly ok: true }>): GuestWrite {
  return { status: result.status, note: result.note, decided_at: null };
}

// ── A REFUSAL ───────────────────────────────────────────────────────────────

/** A move's refusal — guestMoveOf's words — thrown inside the route's transaction so nothing is written, and answered 409 naming 'move'. */
export class GuestRefused extends Error {
  constructor(readonly words: string) {
    super(words);
    this.name = 'GuestRefused';
  }
}

/** Two first answers of one guest to one event that race meet the table's one-per-guest key (operations_event_guests_one_per_guest): 409, in these words. */
export const GUEST_RACE_WORDS = 'your answer to this event was written moments ago — read the event again';
