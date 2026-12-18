/**
 * hostedEvents — A HOSTED EVENT AND ITS GUESTS: THE RULES, PURE (HOST-01, Alex, 2026-12-18).
 *
 * A row of the Time sheet happens at an occurrence. Its owner — the host — may open ONE occurrence of it to guests, in
 * one of four modes:
 *   idea    a thought put to the others, not yet a plan — whoever likes it says they are in; no spots, no time to answer by.
 *   open    it is on — any number may come, and nobody answers by a time.
 *   rsvp    the host needs a count — spots, an instant to answer by, or both.
 *   apply   a guest asks and the host answers each one — spots and an instant to answer by are the host's to set, or not.
 * A guest stands in one of five places on an event: in · applied · accepted · declined · out.
 *
 * Here: the words (the modes', the states', the four column heads HOST-02 draws, every refusal); what a route accepts
 * for an event (hostInput — the one rule); the state an event is in at an instant (hostedStateOf); what a guest may do
 * (guestMoveOf); what the host may answer (hostDecisionOf); and what anyone may be shown (hostedPublicOf — counts, and
 * nothing of a guest). The storage is the migration's (prisma/migrations/20261218120000_host_01_hosted_events): every
 * list and every number here is one of its CHECKs or its columns, and host01.test.ts holds the two together.
 *
 * PURE: no Prisma, no fetch, no clock, no environment — every instant is an argument. The address (kind, id, instant)
 * is the stop record's own: STOP_KINDS, instantOf and holdsControl are stopRecord.ts's, read here and never retyped. A
 * route turns the address into its two plan columns with stopRecord.ts planOf, as the stops route does — not this file.
 * No route reads these rules yet and no page draws them: HOST-01 is the storage and the rules alone.
 */
import { STOP_KINDS, holdsControl, instantOf } from './stopRecord';

// ── THE WORDS OF AN EVENT ───────────────────────────────────────────────────

/** The address's two kinds — the stop record's own list (STOP_KINDS), derived and never retyped. */
export type HostKind = (typeof STOP_KINDS)[number];

/** The four modes, in the order a host is offered them — the mode column's CHECK (operations_hosted_events_mode_known). */
export const HOST_MODES = ['idea', 'open', 'rsvp', 'apply'] as const;
export type HostMode = (typeof HOST_MODES)[number];
/** A mode as it is said. */
export const HOST_WORDS: Readonly<Record<HostMode, string>> = { idea: 'Idea', open: 'Open', rsvp: 'RSVP', apply: 'Apply' };
/** The four columns HOST-02 draws — typed once, here. */
export const HOST_HEADS = ['HOST', 'SPOTS', 'RSVP BY', 'INVITE'] as const;

/** Where a guest stands on an event — the status column's CHECK (operations_event_guests_status_known). */
export const GUEST_STATUSES = ['in', 'applied', 'accepted', 'declined', 'out'] as const;
export type GuestStatus = (typeof GUEST_STATUSES)[number];

/** The most spots an event may say — the spots column (operations_hosted_events.spots, an INTEGER) and its CHECK (operations_hosted_events_spots_1_to_500: 1 to 500, or NULL). */
export const SPOTS_MAX = 500;
/** The longest invite — the invite column (operations_hosted_events.invite, VARCHAR(500)) and its CHECK (operations_hosted_events_invite_not_blank: never blank; NULL is none). */
export const INVITE_MAX = 500;
/** The longest note a guest applies with — the note column (operations_event_guests.note, VARCHAR(280)) and its CHECK (operations_event_guests_note_not_blank: never blank; NULL is none). */
export const GUEST_NOTE_MAX = 280;

// ── THE SHAPES THE RULES READ ───────────────────────────────────────────────

/** An event as the rules read it: its mode, its occurrence's instant, and what the host set. */
export interface HostedEvent {
  readonly mode: HostMode;
  /** The occurrence's instant (the occurrence_at column) — never a day. */
  readonly instant: Date;
  /** How many may come; null: no number said. */
  readonly spots: number | null;
  /** The instant to answer by; null: none. */
  readonly rsvpBy: Date | null;
  /** The host's invite, one line; null: none. */
  readonly invite: string | null;
}

/** A guest's row as the rules read it. */
export interface HostedGuest {
  readonly userId: string;
  readonly status: GuestStatus;
  /** The note they applied with; null: none. */
  readonly note: string | null;
}

const countOf = (guests: readonly HostedGuest[], statuses: readonly GuestStatus[]): number => guests.filter((g) => statuses.includes(g.status)).length;

/** Who is coming: the guests who are in, and the applicants the host accepted. */
export const goingOf = (guests: readonly HostedGuest[]): number => countOf(guests, ['in', 'accepted']);
/** Who waits on the host's answer. */
export const appliedOf = (guests: readonly HostedGuest[]): number => countOf(guests, ['applied']);

/**
 * A guest's own row among an event's, or null with none. Two rows for one guest on one event is the database's error —
 * its unique index (operations_event_guests_one_per_guest) holds one — and is thrown by name, never read as the first.
 */
function ownRowOf(guests: readonly HostedGuest[], guestId: string): HostedGuest | null {
  const rows = guests.filter((g) => g.userId === guestId);
  if (rows.length > 1) throw new Error(`hostedEvents: guest ${guestId} holds ${rows.length} rows on one event — the unique index (operations_event_guests_one_per_guest) holds one`);
  return rows.length === 1 ? rows[0] : null;
}

// ── ONE LINE — the invite's reading and the note's, the same ─────────────────

/** absent and null both mean "not given". */
const given = (raw: unknown): boolean => raw !== undefined && raw !== null;

interface LineWords {
  readonly notText: string;
  readonly control: string;
  readonly long: (length: number) => string;
}

type LineRead = { readonly ok: true; readonly line: string | null } | { readonly ok: false; readonly words: string };

/**
 * One line as a row keeps it — stopInput's own reading of a note (stopRecord.ts): absent or null is none; a string,
 * trimmed, every run of whitespace one space, no control character (holdsControl), at most `max` characters — one that
 * is longer is REFUSED, never cut; '' is none. The invite and a guest's note are both read here, so neither can drift.
 */
function lineOf(raw: unknown, max: number, words: LineWords): LineRead {
  if (!given(raw)) return { ok: true, line: null };
  if (typeof raw !== 'string') return { ok: false, words: words.notText };
  const line = raw.trim().replace(/\s+/g, ' ');
  if (holdsControl(line)) return { ok: false, words: words.control };
  if (line.length > max) return { ok: false, words: words.long(line.length) };
  return { ok: true, line: line === '' ? null : line };
}

// ── THE INPUT RULE ──────────────────────────────────────────────────────────

/** What hostInput keeps: the address (kind, id, instant — a route turns kind and id into the plan columns with stopRecord.ts planOf) and the event at it. */
export interface HostedEventValues extends HostedEvent {
  readonly kind: HostKind;
  /** The line's id for a routine_line, the routine's for a routine. */
  readonly id: string;
}

export type HostField = 'kind' | 'id' | 'instant' | 'mode' | 'spots' | 'rsvp_by' | 'invite';

export type HostInputResult =
  | { readonly ok: true; readonly value: HostedEventValues }
  | { readonly ok: false; readonly field: HostField; readonly message: string };

/** hostInput's refusals, by name. */
export const HOST_BODY_WORDS = 'the body must be an object with kind, id, instant and mode';
export const HOST_KIND_WORDS = `kind must be one of ${STOP_KINDS.join(', ')}`;
export const HOST_ID_WORDS = "required (the line's id for a routine_line, the routine's for a routine)";
export const notInstantWords = (field: 'instant' | 'rsvp_by', raw: unknown): string => `${field} ${JSON.stringify(raw)} is not an ISO instant`;
export const startedWords = (instant: Date): string => `instant ${instant.toISOString()} is not after now — an event that has started is not opened`;
export const HOST_MODE_WORDS = `mode must be one of ${HOST_MODES.join(', ')}`;
export const spotsWords = (raw: unknown): string => `spots ${JSON.stringify(raw)} is not a whole number from 1 to ${SPOTS_MAX}`;
export const cutoffPassedWords = (rsvpBy: Date): string => `rsvp_by ${rsvpBy.toISOString()} is not after now`;
export const cutoffAfterStartWords = (rsvpBy: Date, instant: Date): string => `rsvp_by ${rsvpBy.toISOString()} is after the event's instant (${instant.toISOString()})`;
export const INVITE_NOT_TEXT_WORDS = 'invite must be a string';
export const INVITE_CONTROL_WORDS = 'control characters are not an invite';
export const inviteLongWords = (length: number): string => `invite is at most ${INVITE_MAX} characters (${length} given)`;
export const noSpotsWords = (mode: 'idea' | 'open'): string => `${HOST_WORDS[mode]} takes no spots`;
export const noCutoffWords = (mode: 'idea' | 'open'): string => `${HOST_WORDS[mode]} takes no rsvp_by`;
export const RSVP_NEEDS_WORDS = `${HOST_WORDS.rsvp} needs spots, an rsvp_by, or both`;

const INVITE_LINE: LineWords = { notText: INVITE_NOT_TEXT_WORDS, control: INVITE_CONTROL_WORDS, long: inviteLongWords };

const isKind = (v: unknown): v is HostKind => (STOP_KINDS as readonly unknown[]).includes(v);
const isMode = (v: unknown): v is HostMode => (HOST_MODES as readonly unknown[]).includes(v);
const refuse = (field: HostField, message: string): HostInputResult => ({ ok: false, field, message });

/**
 * The one rule for what an event is given. kind one of the stop record's two; id a string, not empty (the route answers
 * 404 for one that is no UUID or not the caller's); instant an ISO instant (instantOf) and AFTER now — an event that has
 * started is not opened; mode one of the four; spots a whole number 1 to SPOTS_MAX, or absent; rsvp_by an ISO instant
 * after now and not after the event's instant (at it is kept), or absent; invite one line (lineOf) of at most INVITE_MAX
 * characters, or absent. THEN BY MODE: an idea and an open event take no spots and no rsvp_by — one given is refused,
 * its field named; an rsvp event needs spots, an rsvp_by, or both — neither is refused, naming spots; an apply event
 * takes either, both or neither. The first bad field is named; nothing is filled in. Every rule by mode is one of the
 * migration's CHECKs (open_has_no_limit, rsvp_has_a_limit, rsvp_by_not_after_start), refused here first, in words.
 */
export function hostInput(body: unknown, now: Date): HostInputResult {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return refuse('kind', HOST_BODY_WORDS);
  const b = body as Record<string, unknown>;
  if (!isKind(b.kind)) return refuse('kind', HOST_KIND_WORDS);
  const kind = b.kind;
  if (typeof b.id !== 'string' || b.id === '') return refuse('id', HOST_ID_WORDS);
  const id = b.id;
  const instant = instantOf(b.instant);
  if (instant === null) return refuse('instant', notInstantWords('instant', b.instant));
  if (instant.getTime() <= now.getTime()) return refuse('instant', startedWords(instant));
  if (!isMode(b.mode)) return refuse('mode', HOST_MODE_WORDS);
  const mode = b.mode;

  let spots: number | null = null;
  if (given(b.spots)) {
    const s = b.spots;
    if (typeof s !== 'number' || !Number.isInteger(s) || s < 1 || s > SPOTS_MAX) return refuse('spots', spotsWords(s));
    spots = s;
  }

  let rsvpBy: Date | null = null;
  if (given(b.rsvp_by)) {
    rsvpBy = instantOf(b.rsvp_by);
    if (rsvpBy === null) return refuse('rsvp_by', notInstantWords('rsvp_by', b.rsvp_by));
    if (rsvpBy.getTime() <= now.getTime()) return refuse('rsvp_by', cutoffPassedWords(rsvpBy));
    if (rsvpBy.getTime() > instant.getTime()) return refuse('rsvp_by', cutoffAfterStartWords(rsvpBy, instant));
  }

  const invite = lineOf(b.invite, INVITE_MAX, INVITE_LINE);
  if (!invite.ok) return refuse('invite', invite.words);

  if (mode === 'idea' || mode === 'open') {
    if (spots !== null) return refuse('spots', noSpotsWords(mode));
    if (rsvpBy !== null) return refuse('rsvp_by', noCutoffWords(mode));
  }
  if (mode === 'rsvp' && spots === null && rsvpBy === null) return refuse('spots', RSVP_NEEDS_WORDS);

  return { ok: true, value: { kind, id, instant, mode, spots, rsvpBy, invite: invite.line } };
}

// ── THE STATE OF AN EVENT ───────────────────────────────────────────────────

/** The four states, in the order the rule tries them — the first that holds is the event's. */
export const HOSTED_STATES = ['past', 'closed', 'full', 'open'] as const;
export type HostedState = (typeof HOSTED_STATES)[number];
/** A state as it is said — and what a guest is told when the event is not open. */
export const STATE_WORDS: Readonly<Record<HostedState, string>> = { open: 'Open', full: 'Full', closed: 'RSVPs are closed', past: 'It already happened' };

/**
 * The state of an event at `now` — the first that holds: 'past' (now is at or after the event's instant) · 'closed' (it
 * has a time to answer by, and now is after it — at it, it is not closed yet) · 'full' (it has spots, and those going
 * are at least them) · 'open'.
 */
export function hostedStateOf(event: HostedEvent, guests: readonly HostedGuest[], now: Date): HostedState {
  if (now.getTime() >= event.instant.getTime()) return 'past';
  if (event.rsvpBy !== null && now.getTime() > event.rsvpBy.getTime()) return 'closed';
  if (event.spots !== null && goingOf(guests) >= event.spots) return 'full';
  return 'open';
}

// ── WHAT A GUEST MAY DO ─────────────────────────────────────────────────────

/** A guest's three moves — a route reads the move it is given against this list. */
export const GUEST_MOVES = ['join', 'apply', 'leave'] as const;
export type GuestMove = (typeof GUEST_MOVES)[number];

export interface GuestMoveInput {
  readonly event: HostedEvent;
  /** Every guest row of the event — the mover's own among them, when they have one. */
  readonly guests: readonly HostedGuest[];
  readonly hostId: string;
  readonly guestId: string;
  readonly move: GuestMove;
  /** Read by apply alone, as hostInput reads the invite; join and leave read none. */
  readonly note?: unknown;
  readonly now: Date;
}

export type GuestMoveResult =
  | { readonly ok: true; readonly status: GuestStatus; readonly note: string | null }
  | { readonly ok: false; readonly words: string };

/** guestMoveOf's refusals, by name (a state's refusal is that state's own words — STATE_WORDS). */
export const OWN_EVENT_WORDS = 'the host is not a guest of their own event';
export const JOIN_APPLY_WORDS = `${HOST_WORDS.apply} to this event — the host answers each guest`;
export const ALREADY_IN_WORDS = 'you are already in';
export const NOT_APPLY_WORDS = `only an ${HOST_WORDS.apply} event takes an application`;
export const ALREADY_APPLIED_WORDS = 'you have already applied';
export const ALREADY_ACCEPTED_WORDS = 'you are already accepted';
export const HOST_ANSWERED_WORDS = 'the host has answered';
export const NOT_IN_WORDS = 'you are not in';
export const NOTE_NOT_TEXT_WORDS = 'note must be a string';
export const NOTE_CONTROL_WORDS = 'control characters are not a note';
export const noteLongWords = (length: number): string => `note is at most ${GUEST_NOTE_MAX} characters (${length} given)`;

const NOTE_LINE: LineWords = { notText: NOTE_NOT_TEXT_WORDS, control: NOTE_CONTROL_WORDS, long: noteLongWords };

/**
 * What a guest's move makes of their row — the status and the note to write — or the words it is refused in. The host is
 * never a guest of their own event. Then, each in this order:
 *   join    an idea, an open or an rsvp event (an apply event refuses); a guest who is in already is refused; the event
 *           must be 'open' — otherwise that state's words; → 'in'.
 *   apply   an apply event alone; a guest who has applied or is accepted is refused, and one the host declined is
 *           refused (the host has answered); the event must be 'open' — otherwise that state's words; → 'applied', with
 *           the note read as hostInput reads the invite, at most GUEST_NOTE_MAX characters.
 *   leave   from 'in', 'applied' or 'accepted' — anyone else is not in — and never once the event is 'past'; → 'out'.
 * A guest who left ('out') may join or apply again. The note is apply's alone: join and leave read none and keep none
 * (null). decided_at is the route's: the instant of a host's answer, and NULL after any move here (the CHECK
 * operations_event_guests_decided_iff_decided). A move this rule does not know is the caller's error, thrown.
 */
export function guestMoveOf(input: GuestMoveInput): GuestMoveResult {
  const { event, guests, hostId, guestId, move, now } = input;
  if (guestId === hostId) return { ok: false, words: OWN_EVENT_WORDS };
  const own = ownRowOf(guests, guestId);
  const status = own === null ? null : own.status;
  const state = hostedStateOf(event, guests, now);

  if (move === 'join') {
    if (event.mode === 'apply') return { ok: false, words: JOIN_APPLY_WORDS };
    if (status === 'in') return { ok: false, words: ALREADY_IN_WORDS };
    if (state !== 'open') return { ok: false, words: STATE_WORDS[state] };
    return { ok: true, status: 'in', note: null };
  }
  if (move === 'apply') {
    if (event.mode !== 'apply') return { ok: false, words: NOT_APPLY_WORDS };
    if (status === 'applied') return { ok: false, words: ALREADY_APPLIED_WORDS };
    if (status === 'accepted') return { ok: false, words: ALREADY_ACCEPTED_WORDS };
    if (status === 'declined') return { ok: false, words: HOST_ANSWERED_WORDS };
    if (state !== 'open') return { ok: false, words: STATE_WORDS[state] };
    const note = lineOf(input.note, GUEST_NOTE_MAX, NOTE_LINE);
    if (!note.ok) return { ok: false, words: note.words };
    return { ok: true, status: 'applied', note: note.line };
  }
  if (move === 'leave') {
    if (status !== 'in' && status !== 'applied' && status !== 'accepted') return { ok: false, words: NOT_IN_WORDS };
    if (state === 'past') return { ok: false, words: STATE_WORDS.past };
    return { ok: true, status: 'out', note: null };
  }
  throw new Error(`hostedEvents: ${JSON.stringify(move)} is not a guest's move (${GUEST_MOVES.join(', ')})`);
}

// ── WHAT THE HOST MAY ANSWER ────────────────────────────────────────────────

/** The host's two answers to an application — a route reads the decision it is given against this list. */
export const HOST_DECISIONS = ['accept', 'decline'] as const;
export type HostDecision = (typeof HOST_DECISIONS)[number];

export interface HostDecisionInput {
  readonly event: HostedEvent;
  readonly guests: readonly HostedGuest[];
  /** The applicant the host answers. */
  readonly guestId: string;
  readonly decision: HostDecision;
  readonly now: Date;
}

export type HostDecisionResult =
  | { readonly ok: true; readonly status: GuestStatus }
  | { readonly ok: false; readonly words: string };

/** hostDecisionOf's refusals, by name. */
export const DECIDE_APPLY_ONLY_WORDS = `only an ${HOST_WORDS.apply} event has applications to answer`;
export const NO_APPLICATION_WORDS = 'this guest has not applied';
export const GUEST_ACCEPTED_WORDS = 'this guest is already accepted';
export const GUEST_DECLINED_WORDS = 'this guest is already declined';
export const SPOTS_TAKEN_WORDS = 'every spot is taken';

/**
 * What the host's answer makes of an applicant's row, or the words it is refused in — in this order: an apply event
 * alone; never once the event is 'past' (a time to answer by that has passed stops the guests, not the host); the guest
 * must be 'applied', 'accepted' or 'declined' — an answer may be changed; accept → 'accepted', refused when they already
 * are, or when spots are set and the accepted are at least them; decline → 'declined', refused when they already are.
 * Who the host is, is the route's to prove — this rule is asked only by them. A decision it does not know is thrown.
 */
export function hostDecisionOf(input: HostDecisionInput): HostDecisionResult {
  const { event, guests, guestId, decision, now } = input;
  if (event.mode !== 'apply') return { ok: false, words: DECIDE_APPLY_ONLY_WORDS };
  if (hostedStateOf(event, guests, now) === 'past') return { ok: false, words: STATE_WORDS.past };
  const own = ownRowOf(guests, guestId);
  const status = own === null ? null : own.status;
  if (status !== 'applied' && status !== 'accepted' && status !== 'declined') return { ok: false, words: NO_APPLICATION_WORDS };

  if (decision === 'accept') {
    if (status === 'accepted') return { ok: false, words: GUEST_ACCEPTED_WORDS };
    if (event.spots !== null && countOf(guests, ['accepted']) >= event.spots) return { ok: false, words: SPOTS_TAKEN_WORDS };
    return { ok: true, status: 'accepted' };
  }
  if (decision === 'decline') {
    if (status === 'declined') return { ok: false, words: GUEST_DECLINED_WORDS };
    return { ok: true, status: 'declined' };
  }
  throw new Error(`hostedEvents: ${JSON.stringify(decision)} is not a host's decision (${HOST_DECISIONS.join(', ')})`);
}

// ── WHAT ANYONE MAY BE SHOWN ────────────────────────────────────────────────

/** An event as anyone may be shown it — these eight and no other. Nothing of a guest: no id, no note, no status — counts alone. */
export interface HostedPublic {
  readonly mode: HostMode;
  readonly state: HostedState;
  readonly spots: number | null;
  /** The spots less those going, never below 0; null with no spots. */
  readonly spotsLeft: number | null;
  /** The instant to answer by, as ISO text; null with none. */
  readonly rsvpBy: string | null;
  readonly going: number;
  readonly applied: number;
  readonly invite: string | null;
}

/** The event's public face at `now`: what the host set, the state, and the two counts — built from the rules above, and from no guest's row beyond its status counted. */
export function hostedPublicOf(event: HostedEvent, guests: readonly HostedGuest[], now: Date): HostedPublic {
  const going = goingOf(guests);
  return {
    mode: event.mode,
    state: hostedStateOf(event, guests, now),
    spots: event.spots,
    spotsLeft: event.spots === null ? null : Math.max(0, event.spots - going),
    rsvpBy: event.rsvpBy === null ? null : event.rsvpBy.toISOString(),
    going,
    applied: appliedOf(guests),
    invite: event.invite,
  };
}
