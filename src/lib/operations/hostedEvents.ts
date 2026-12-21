/**
 * hostedEvents — A HOSTED EVENT AND ITS GUESTS: THE RULES, PURE (HOST-01, Alex, 2026-12-18; HOST-02, the same day: what
 * a route asks of them).
 *
 * A row of the Time sheet happens at an occurrence. Its owner — the host — may open ONE occurrence of it to guests, in
 * one of four modes:
 *   idea    a thought put to the others, not yet a plan — whoever likes it says they are in; no spots, no time to answer by.
 *   open    it is on — any number may come, and nobody answers by a time.
 *   rsvp    the host needs a count — spots, an instant to answer by, or both.
 *   apply   a guest asks and the host answers each one — spots and an instant to answer by are the host's to set, or not.
 * A guest stands in one of five places on an event: in · applied · accepted · declined · out.
 *
 * Here: the words (the modes', the states', the four column heads — the Time sheet draws them, since HOST-03 — and
 * every refusal); an address alone (hostAddressOf); what a route accepts for an event (hostInput — the one
 * rule, reading its address through hostAddressOf); what a change to a held event may be (hostChangeOf); a row as the
 * database holds it, read (hostedEventRowOf, hostedEventOf, hostedGuestOf — an impossible row is thrown by name); the
 * refusal a route throws inside its transaction (HostRefused) and the words a route refuses in; the state an event is
 * in at an instant (hostedStateOf); what a guest may do (guestMoveOf); what the host may answer (hostDecisionOf); and
 * what anyone may be shown (hostedPublicOf — counts, and nothing of a guest). The storage is the migration's
 * (prisma/migrations/20261218120000_host_01_hosted_events): every list and every number here is one of its CHECKs or
 * its columns, and host01.test.ts holds the two together.
 *
 * PURE: no Prisma, no fetch, no clock, no environment — every instant is an argument. The address (kind, id, instant)
 * is the stop record's own: STOP_KINDS, instantOf and holdsControl are stopRecord.ts's, read here and never retyped. A
 * route turns the address into its two plan columns with stopRecord.ts planOf, as the stops route does — not this file.
 * HOST-02 (Alex, 2026-12-18): a route reads these rules now. The hosted-events route
 * (src/app/api/operations/hosted-events/route.ts) sets an event and clears one by them, and the routines PATCH and the
 * dated move (src/app/api/operations/routines/[id]/route.ts, routines/move/route.ts) keep an event with its row, each
 * refusal in the words below. Until HOST-02 no route read them: HOST-01 was the storage and the rules alone.
 * HOST-03 (Alex, 2026-12-18): the Time sheet draws the four heads and sets and clears an event from its row (ledger.ts
 * and ledgerWrites.ts); no page drew them until then. This file stays PURE and still imports nothing but stopRecord.ts's
 * three names (and, since SHEETWORDS-01, 2026-12-21, ledgerColumns.ts's HOST_HEADS — a leaf that imports nothing) — ledger.ts imports this file, never the other way.
 */
import { STOP_KINDS, holdsControl, instantOf } from './stopRecord'; import { HOST_HEADS } from './ledgerColumns'; // SHEETWORDS-01 (2026-12-21): and the four heads from the leaf that imports nothing — on this line, so the file keeps its length

// ── THE WORDS OF AN EVENT ───────────────────────────────────────────────────

/** The address's two kinds — the stop record's own list (STOP_KINDS), derived and never retyped. */
export type HostKind = (typeof STOP_KINDS)[number];

/** The four modes, in the order a host is offered them — the mode column's CHECK (operations_hosted_events_mode_known). */
export const HOST_MODES = ['idea', 'open', 'rsvp', 'apply'] as const;
export type HostMode = (typeof HOST_MODES)[number];
/** A mode as it is said. */
export const HOST_WORDS: Readonly<Record<HostMode, string>> = { idea: 'Idea', open: 'Open', rsvp: 'RSVP', apply: 'Apply' };
/** The four column heads — the Time sheet draws them (HOST-03, 2026-12-18: ledger.ts spreads them into its heads, after WHY; HOST-02 drew none). SHEETWORDS-01 (2026-12-21): Access Type · Capacity · RSVP Deadline · Invitation Text, typed once in ledgerColumns.ts and re-exported here; HOST · SPOTS · RSVP BY · INVITE, typed here, until then. */
export { HOST_HEADS };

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

const countOf = (guests: readonly Pick<HostedGuest, 'status'>[], statuses: readonly GuestStatus[]): number => guests.filter((g) => statuses.includes(g.status)).length; // HOST-05a (2026-12-19): any rows that hold a status — a guest's row as the rules read it, or its status alone as the sheet's one events read selects it (hostedCountsOf, below); a guest's row until then. Every answer is what it was

/** Who is coming: the guests who are in, and the applicants the host accepted. */
export const goingOf = (guests: readonly Pick<HostedGuest, 'status'>[]): number => countOf(guests, ['in', 'accepted']); // HOST-05a (2026-12-19): any rows that hold a status, as countOf takes them — its answer is what it was
/** Who waits on the host's answer. */
export const appliedOf = (guests: readonly Pick<HostedGuest, 'status'>[]): number => countOf(guests, ['applied']); /** HOST-05a (2026-12-19): AN EVENT'S GUESTS COUNTED, and the two rules a count is read by — joined on this line, so no line below moves. appliedOf took a guest's row until then, as goingOf and countOf did. An event's guests are counted by their status ALONE: going (in and accepted — goingOf) and applied (appliedOf); a guest who declined or left counts in neither, and nothing else of a guest is read. hostedCountsOf proves each status by isStatus — one outside the five is the database's error, thrown naming the event and the status, never read as out — then counts them; the sheet's one events read asks it, once a row (src/lib/operations/ledgerAnswer.ts). HostedEventCounted is an event as a route answers it, with its two counts. Then ONE rule each, asked by hostedStateOf, hostedPublicOf and a row's event on its trip page (src/lib/liveStops.ts) alike: spotsLeftOf — none with no spots, else the spots less those going, never below 0; fullOf — spots set, and those going at least them. */ export interface HostedCounts { readonly going: number; readonly applied: number } export type HostedEventCounted = HostedEventRow & HostedCounts; export function hostedCountsOf(eventId: string, rows: readonly { readonly status: string }[]): HostedCounts { const proven = rows.map((row): Pick<HostedGuest, 'status'> => { if (!isStatus(row.status)) throw new Error(`hostedEvents: event ${eventId} holds a guest row with status ${JSON.stringify(row.status)} — not one of ${GUEST_STATUSES.join(', ')}`); return { status: row.status }; }); return { going: goingOf(proven), applied: appliedOf(proven) }; } export const spotsLeftOf = (spots: number | null, going: number): number | null => (spots === null ? null : Math.max(0, spots - going)); export const fullOf = (spots: number | null, going: number): boolean => spots !== null && going >= spots;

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

/** A refusal: the first bad field, named, and its words. */
export interface HostRefusal {
  readonly ok: false;
  readonly field: HostField;
  readonly message: string;
}

export type HostInputResult = { readonly ok: true; readonly value: HostedEventValues } | HostRefusal;

/** An address read: the plan's kind and id, and the occurrence's instant. */
export type HostAddressResult = { readonly ok: true; readonly kind: HostKind; readonly id: string; readonly instant: Date } | HostRefusal;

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
const refuse = (field: HostField, message: string): HostRefusal => ({ ok: false, field, message });

/**
 * HOST-02 (Alex, 2026-12-18): THE ADDRESS ALONE — the one reading of it, hostInput's own first four checks in their
 * order and their words: the body an object; kind one of the stop record's two; id a string that is not empty (a route
 * answers 404 for one that is no UUID or not the caller's); instant an ISO instant (instantOf). It does NOT ask whether
 * the instant is after now — a clear reads an address that may have passed; hostInput asks that, of an event being set.
 */
export function hostAddressOf(body: unknown): HostAddressResult {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return refuse('kind', HOST_BODY_WORDS);
  const b = body as Record<string, unknown>;
  if (!isKind(b.kind)) return refuse('kind', HOST_KIND_WORDS);
  if (typeof b.id !== 'string' || b.id === '') return refuse('id', HOST_ID_WORDS);
  const instant = instantOf(b.instant);
  if (instant === null) return refuse('instant', notInstantWords('instant', b.instant));
  return { ok: true, kind: b.kind, id: b.id, instant };
}

/**
 * The one rule for what an event is given. The address first, through hostAddressOf — one reading: kind one of the stop
 * record's two; id a string, not empty (the route answers 404 for one that is no UUID or not the caller's); instant an
 * ISO instant (instantOf) — and then AFTER now: an event that has started is not opened; mode one of the four; spots a
 * whole number 1 to SPOTS_MAX, or absent; rsvp_by an ISO instant after now and not after the event's instant (at it is
 * kept), or absent; invite one line (lineOf) of at most INVITE_MAX characters, or absent. THEN BY MODE: an idea and an
 * open event take no spots and no rsvp_by — one given is refused, its field named; an rsvp event needs spots, an
 * rsvp_by, or both — neither is refused, naming spots; an apply event takes either, both or neither. The first bad
 * field is named; nothing is filled in. Every rule by mode is one of the migration's CHECKs (open_has_no_limit,
 * rsvp_has_a_limit, rsvp_by_not_after_start), refused here first, in words.
 *
 * HOST-02 (Alex, 2026-12-18): `held` is the event already held at that address — its rsvpBy is all that is read — and
 * null with none. ONE rule reads it: an rsvp_by that IS the held event's own (the same instant) is kept as it stands,
 * even when it has passed — it is not being set; any other rsvp_by must be after now, as before. A call that passes two
 * arguments reads exactly as it did.
 */
export function hostInput(body: unknown, now: Date, held: Pick<HostedEvent, 'rsvpBy'> | null = null): HostInputResult {
  const address = hostAddressOf(body);
  if (!address.ok) return address;
  const { kind, id, instant } = address;
  const b = body as Record<string, unknown>;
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
    const kept = held !== null && held.rsvpBy !== null && held.rsvpBy.getTime() === rsvpBy.getTime();
    if (!kept && rsvpBy.getTime() <= now.getTime()) return refuse('rsvp_by', cutoffPassedWords(rsvpBy));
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

// ── A CHANGE TO A HELD EVENT (HOST-02, Alex, 2026-12-18) ─────────────────────

export type HostChangeResult =
  | { readonly ok: true; readonly changed: boolean }
  | { readonly ok: false; readonly field: 'mode' | 'spots'; readonly words: string };

/** The guests who stand on an event: in, applied or accepted — one the host declined and one who left do not. */
const standingOf = (guests: readonly HostedGuest[]): number => countOf(guests, ['in', 'applied', 'accepted']);

/** hostChangeOf's refusals, by name. */
export const modeHeldWords = (mode: HostMode, standing: number): string => `${standing} ${standing === 1 ? 'guest stands' : 'guests stand'} on this event — it stays ${HOST_WORDS[mode]} while they do`;
export const spotsBelowGoingWords = (going: number): string => `spots cannot go below the ${going} going`;

/** The same instant, or both none. */
const sameInstant = (a: Date | null, b: Date | null): boolean => (a === null || b === null ? a === b : a.getTime() === b.getTime());

/**
 * What setting `next` makes of the event `held` at the same address — its guests' rows beside it. held null: a new
 * event — changed. The same mode, spots, rsvpBy (the same instant, or both none) and invite: NOT changed — a route
 * writes nothing and audits nothing. Otherwise, in this order: the mode differs while a guest stands in, applied or
 * accepted — refused, naming mode: the guests came under the mode they were shown; spots are said and below those going
 * (goingOf) — refused, naming spots; else changed.
 */
export function hostChangeOf(held: HostedEvent | null, guests: readonly HostedGuest[], next: HostedEvent): HostChangeResult {
  if (held === null) return { ok: true, changed: true };
  if (held.mode === next.mode && held.spots === next.spots && sameInstant(held.rsvpBy, next.rsvpBy) && held.invite === next.invite) return { ok: true, changed: false };
  if (held.mode !== next.mode) {
    const standing = standingOf(guests);
    if (standing > 0) return { ok: false, field: 'mode', words: modeHeldWords(held.mode, standing) };
  }
  if (next.spots !== null) {
    const going = goingOf(guests);
    if (next.spots < going) return { ok: false, field: 'spots', words: spotsBelowGoingWords(going) };
  }
  return { ok: true, changed: true };
}

// ── A ROW, READ (HOST-02, Alex, 2026-12-18) ──────────────────────────────────

/** An event's row as the model holds it (operations_hosted_events) — the columns the rules and a route's answer read. */
export interface HostedEventDbRow {
  readonly id: string;
  readonly routine_id: string | null;
  readonly step_id: string | null;
  readonly occurrence_at: Date;
  readonly mode: string;
  readonly spots: number | null;
  readonly rsvp_by: Date | null;
  readonly invite: string | null;
}

/** An event as a route answers it: its address as kind and target_id, every instant as ISO text. */
export interface HostedEventRow {
  readonly id: string;
  readonly kind: HostKind;
  /** The line's id for a routine_line, the routine's for a routine. */
  readonly target_id: string;
  readonly occurrence_at: string;
  readonly mode: HostMode;
  readonly spots: number | null;
  readonly rsvp_by: string | null;
  readonly invite: string | null;
}

/** A guest's row as the model holds it (operations_event_guests) — the columns the rules read. */
export interface HostedGuestDbRow {
  readonly id: string;
  readonly user_id: string;
  readonly status: string;
  readonly note: string | null;
}

/** The stop record's two kinds, by their place in its list: a line's, then a routine's (host02.test.ts holds the order against a row of each). */
const [LINE_KIND, ROUTINE_KIND] = STOP_KINDS;

const isStatus = (v: unknown): v is GuestStatus => (GUEST_STATUSES as readonly unknown[]).includes(v);

/**
 * What a row names, proven: exactly one of its two plan columns, and one of the four modes. A row that names no plan or
 * two, or a mode outside the four, breaks the migration's CHECKs (operations_hosted_events_one_plan, _mode_known): the
 * database's error, thrown by name and never read as something else — as stopRecord.ts stopRecordRowOf throws.
 */
function provenRow(row: HostedEventDbRow): { readonly kind: HostKind; readonly targetId: string; readonly mode: HostMode } {
  if ((row.routine_id === null) === (row.step_id === null)) throw new Error(`hostedEvents: row ${row.id} names ${row.routine_id === null ? 'no plan' : 'two plans'} — the migration's CHECK holds exactly one`);
  if (!isMode(row.mode)) throw new Error(`hostedEvents: row ${row.id} has mode ${JSON.stringify(row.mode)} — not one of ${HOST_MODES.join(', ')}`);
  return row.step_id !== null ? { kind: LINE_KIND, targetId: row.step_id, mode: row.mode } : { kind: ROUTINE_KIND, targetId: row.routine_id as string, mode: row.mode };
}

/** A row as a route answers it. */
export function hostedEventRowOf(row: HostedEventDbRow): HostedEventRow {
  const { kind, targetId, mode } = provenRow(row);
  return { id: row.id, kind, target_id: targetId, occurrence_at: row.occurrence_at.toISOString(), mode, spots: row.spots, rsvp_by: row.rsvp_by === null ? null : row.rsvp_by.toISOString(), invite: row.invite };
}

/** A row as the rules read it — the HostedEvent hostInput's `held`, hostChangeOf and hostedStateOf are handed. */
export function hostedEventOf(row: HostedEventDbRow): HostedEvent {
  const { mode } = provenRow(row);
  return { mode, instant: row.occurrence_at, spots: row.spots, rsvpBy: row.rsvp_by, invite: row.invite };
}

/** A guest's row as the rules read it. A status outside the five breaks the migration's CHECK (operations_event_guests_status_known): the database's error, thrown by name. */
export function hostedGuestOf(row: HostedGuestDbRow): HostedGuest {
  if (!isStatus(row.status)) throw new Error(`hostedEvents: guest row ${row.id} has status ${JSON.stringify(row.status)} — not one of ${GUEST_STATUSES.join(', ')}`);
  return { userId: row.user_id, status: row.status, note: row.note };
}

// ── WHAT A ROUTE REFUSES IN (HOST-02, Alex, 2026-12-18) ──────────────────────

/** A refusal a route throws inside its transaction, so nothing is written: the answer's status, the field it names and its words. */
export class HostRefused extends Error {
  constructor(readonly status: 400 | 409, readonly field: HostField, readonly words: string) {
    super(words);
    this.name = 'HostRefused';
  }
}

/** The hosted-events route's refusals, by name. */
export const HOST_LINES_WORDS = 'the routine has lines — host a line, not the routine';
export const HOST_ALL_DAY_WORDS = 'the routine is all day — a charge on a date, not a stop: it hosts no event';
/** `book`: the word of the one book whose rows are hosted (ledger.ts BOOK_WORDS — a route's to hand in; this file imports no sheet). */
export const hostPersonalWords = (book: string): string => `only a ${book} row is hosted`;
/** `instant`: the address's instant, as ISO text. */
export const HOST_RACE_WORDS = (instant: string): string => `an event at ${instant} was written moments ago — read the sheet again`;
export const NO_EVENT_WORDS = 'no hosted event at this address';

/** A hosted event keeps its row — the routines PATCH's refusals, by name. `days`: the distinct days that host one. */
export const hostedDayWords = (days: number): string => `${days === 1 ? 'this day hosts' : `${days} of these days host`} an event — clear ${HOST_HEADS[0]} there first`;
export const hostedBookWords = (book: string): string => `this plan hosts an event — only a ${book} row is hosted; clear ${HOST_HEADS[0]} on its row first`;
/** Each instant is said as ISO text. */
export const movedBeforeCutoffWords = (rsvpBy: Date, to: Date): string => `a hosted event's ${HOST_HEADS[2]} (${rsvpBy.toISOString()}) would fall after its new start (${to.toISOString()}) — change it first`;

// ── AN UPCOMING EVENT KEEPS ITS ROW (HOST-03b, Alex, 2026-12-18) ─────────────

/** An upcoming hosted event that is on a row before a write: the event's id, and its local day on the plan before the write, 'YYYY-MM-DD'. */
export interface HeldHost {
  readonly id: string;
  readonly day: string;
}

/** A plan's rows as the Time sheet draws them: `on` — the sheet's loader reads the plan (it is there and on); `stop` — it is a stop, not a charge; `ids` — the events on a row. */
export interface HostRows {
  readonly on: boolean;
  readonly stop: boolean;
  readonly ids: ReadonlySet<string>;
}

/** What a kept-row refusal names: the plan turned off, the plan made a charge, or a row that would go. */
export type HostKeepField = 'is_active' | 'role' | 'hosted';

const upcomingCountWords = (n: number): string => (n === 1 ? 'an upcoming event' : `${n} upcoming events`);
const rowsOfWords = (n: number): string => (n === 1 ? 'its row' : 'their rows');

/** The refusals of a write that would leave an upcoming hosted event with no row, by name. `n`: the events that would lose their rows. */
export const upcomingHostedWords = (n: number): string => `this plan hosts ${upcomingCountWords(n)} — clear ${HOST_HEADS[0]} on ${rowsOfWords(n)} first`;
export const hostedChargeWords = (n: number): string => `this plan hosts ${upcomingCountWords(n)} — a charge hosts none; clear ${HOST_HEADS[0]} on ${rowsOfWords(n)} first`;
/** `day`: the earliest lost event's local day on the plan, 'YYYY-MM-DD'. */
export const hostedRowLostWords = (n: number, day: string): string => (n === 1
  ? `the hosted event on ${day} would lose its row — clear ${HOST_HEADS[0]} there first`
  : `${n} upcoming hosted events would lose their rows, the first on ${day} — clear ${HOST_HEADS[0]} there first`);
/** The dated move's refusal: the plan's name first and bare — as the move's own refusals say one (routineMove.ts hasHistoryWords) — a colon, then the rule's own sentence, unchanged. `name`: the plan's as it stood before the move. */
export const hostedPlanWords = (name: string, words: string): string => `${name}: ${words}`;

/**
 * THE ONE RULE, decided: a write leaves every upcoming event that was on a row, on a row. `held` — the events on a row before the
 * write; `after` — the plan's rows once it is written. Lost is every held event when the plan is not on or is no stop, else the held
 * events whose id is on no row. None lost → kept. Else the first that holds, in this order: the plan is not on → 'is_active'; it is no
 * stop → 'role'; else → 'hosted', naming the earliest lost day. The count said is the count lost.
 */
export function hostKeptOf(held: readonly HeldHost[], after: HostRows): { readonly ok: true } | { readonly ok: false; readonly field: HostKeepField; readonly words: string } {
  const lost = !after.on || !after.stop ? held : held.filter((h) => !after.ids.has(h.id));
  if (lost.length === 0) return { ok: true };
  if (!after.on) return { ok: false, field: 'is_active', words: upcomingHostedWords(lost.length) };
  if (!after.stop) return { ok: false, field: 'role', words: hostedChargeWords(lost.length) };
  const first = lost.reduce((earliest, h) => (h.day < earliest.day ? h : earliest));
  return { ok: false, field: 'hosted', words: hostedRowLostWords(lost.length, first.day) };
}

// ── THE STATE OF AN EVENT ───────────────────────────────────────────────────

/** The four states, in the order the rule tries them — the first that holds is the event's. */
export const HOSTED_STATES = ['past', 'closed', 'full', 'open'] as const;
export type HostedState = (typeof HOSTED_STATES)[number]; export const HOSTED_TIMES = ['past', 'closed', 'open'] as const; export type HostedTime = (typeof HOSTED_TIMES)[number]; // HOST-04 (2026-12-18): the clock part of a state — what an event is by the clock alone, in the order the rule tries them, with no guest read
/** A state as it is said — and what a guest is told when the event is not open. */
export const STATE_WORDS: Readonly<Record<HostedState, string>> = { open: 'Open', full: 'Full', closed: 'RSVPs are closed', past: 'It already happened' };
/** HOST-04 (2026-12-18): THE CLOCK OF AN EVENT at `now`, read from its instant and its time to answer by alone — the first that holds: 'past' (now is at or after the event's instant) · 'closed' (it has a time to answer by, and now is after it — at it, it is not closed yet) · 'open'. The state's first two tests, moved here word for word and set on the blank line that stood here, so the state below and a row's event on its trip page (src/lib/liveStops.ts) are asked of ONE rule. */ export function hostedTimeOf(event: Pick<HostedEvent, 'instant' | 'rsvpBy'>, now: Date): HostedTime { if (now.getTime() >= event.instant.getTime()) return 'past'; if (event.rsvpBy !== null && now.getTime() > event.rsvpBy.getTime()) return 'closed'; return 'open'; }
/**
 * The state of an event at `now` — the first that holds: 'past' (now is at or after the event's instant) · 'closed' (it
 * has a time to answer by, and now is after it — at it, it is not closed yet) · 'full' (it has spots, and those going
 * are at least them) · 'open'. HOST-04 (2026-12-18): the first two are the clock's, asked of hostedTimeOf — every answer is what it was.
 */
export function hostedStateOf(event: HostedEvent, guests: readonly HostedGuest[], now: Date): HostedState {
  const time = hostedTimeOf(event, now);
  if (time !== 'open') return time;
  if (fullOf(event.spots, goingOf(guests))) return 'full'; // HOST-05a (2026-12-19): full by its one rule (fullOf), asked here as a row's event on its trip page asks it — the spots and those going compared here, written out, until then; every answer is what it was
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
    spotsLeft: spotsLeftOf(event.spots, going), // HOST-05a (2026-12-19): by its one rule (spotsLeftOf), asked here as a row's event on its trip page asks it — the spots less those going, worked out here, until then; every answer is what it was
    rsvpBy: event.rsvpBy === null ? null : event.rsvpBy.toISOString(),
    going,
    applied: appliedOf(guests),
    invite: event.invite,
  };
}
