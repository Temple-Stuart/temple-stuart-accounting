/**
 * stopRecord — THE RECORD AT A STOP, PURE (STOP-01, 2026-10-12).
 *
 * A stop is one line of a routine at one occurrence, or a routine with no
 * lines at one occurrence — the day card's row. Its record is what happened
 * there: done at an instant (or skipped, with the reason), what was actually
 * paid (USD cents, typed on the day — the Books post days later and never for
 * cash), a rating 1–5 against a fixed rubric, a note, the minutes. A task has
 * no record here: its own row holds its actual (operations_project_tasks
 * actual_cost_usd, actual_minutes, completed_at) — one fact, one home.
 *
 * Here: what the route accepts (stopInput — the one rule), a row as the routes
 * answer it (stopRecordRowOf), the address as its columns (planOf), whether a
 * second write changes anything (unchanged), and the words. No fetch, no clock,
 * no Prisma — the tests drive every rule.
 */

export const STOP_KINDS = ['routine_line', 'routine'] as const;
/** The Budget's own words for the two addresses a record can have (days.ts OccurrenceKind, less project_task). */
export type StopRecordKind = (typeof STOP_KINDS)[number];

export const STOP_OUTCOMES = ['done', 'skipped'] as const;
export type StopOutcome = (typeof STOP_OUTCOMES)[number];

/** The note column (VARCHAR(280)). */
export const NOTE_MAX = 280;
/** TIMESHEET-04b (Alex, 2026-11-27): the notes column (VARCHAR(2000) — prisma/schema.prisma operations_stop_records.notes, TIMESHEET-04a's migration). */
export const NOTES_MAX = 2000;
/** RECWHAT-01 (Alex, 2026-12-05): the what column (VARCHAR(2000) — prisma/schema.prisma operations_stop_records.what, 20261205120000_recwhat_01_record_what): what got done at the stop, in his own words — as long as the notes may be, since it is free text of the same kind, beside them. */
export const WHAT_MAX = 2000;
/** A stop's minutes fit in a day (the migration's CHECK). */
export const MINUTES_MAX = 1440;
/** The actual_cents column is an INTEGER. */
export const CENTS_MAX = 2_147_483_647;
/**
 * FORM-BOUNDS-01 (Alex, 2026-11-25): does the text hold a character a note may not — a C0 or C1 control, or a surrogate half with no
 * partner (not UTF-8 — the database would refuse it)? THE ONE TEST: this rule's own (stopInput, on the note trimmed and its spaces
 * collapsed) and the two forms' (ledger.ts expenseInput and recordInput), so a form refuses first exactly what this rule would.
 */
// eslint-disable-next-line no-control-regex
export const holdsControl = (text: string): boolean => /[\u0000-\u001f\u007f-\u009f]/.test(text) || /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(text);

/** A record as the routes answer it — instants as ISO text. */
export interface StopRecordRow {
  readonly id: string;
  readonly kind: StopRecordKind;
  /** The step's id for a routine_line, the routine's for a routine. */
  readonly target_id: string;
  readonly occurrence_at: string;
  readonly outcome: StopOutcome;
  readonly done_at: string | null;
  readonly actual_cents: number | null;
  readonly rating: number | null;
  readonly note: string | null;
  /** TIMESHEET-04b (2026-11-27): the stop's notes — up to NOTES_MAX characters, never blank (the column's CHECK); null with none. Beside the note, never in its place. */
  readonly notes: string | null;
  /** RECWHAT-01 (2026-12-05): what got done at the stop — up to WHAT_MAX characters, never blank (the column's CHECK); null with none. Beside the notes (how it went), never in their place. */
  readonly what: string | null;
  readonly actual_minutes: number | null;
}

export interface StopRecordDbRow {
  readonly id: string;
  readonly routine_id: string | null;
  readonly step_id: string | null;
  readonly occurrence_at: Date;
  readonly outcome: string;
  readonly done_at: Date | null;
  readonly actual_cents: number | null;
  readonly rating: number | null;
  readonly note: string | null;
  readonly notes: string | null;
  readonly what: string | null;
  readonly actual_minutes: number | null;
}

const isOutcome = (v: unknown): v is StopOutcome => (STOP_OUTCOMES as readonly unknown[]).includes(v);
const isKind = (v: unknown): v is StopRecordKind => (STOP_KINDS as readonly unknown[]).includes(v);

/** A row as the routes answer it. A row that breaks the migration's CHECKs is the database's error, never read as something else. */
export function stopRecordRowOf(row: StopRecordDbRow): StopRecordRow {
  if ((row.routine_id === null) === (row.step_id === null)) throw new Error(`stopRecord: row ${row.id} names ${row.routine_id === null ? 'no plan' : 'two plans'} — the migration's CHECK holds exactly one`);
  if (!isOutcome(row.outcome)) throw new Error(`stopRecord: row ${row.id} has outcome ${JSON.stringify(row.outcome)} — not done or skipped`);
  return {
    id: row.id,
    kind: row.step_id !== null ? 'routine_line' : 'routine',
    target_id: row.step_id !== null ? row.step_id : (row.routine_id as string),
    occurrence_at: row.occurrence_at.toISOString(),
    outcome: row.outcome,
    done_at: row.done_at === null ? null : row.done_at.toISOString(),
    actual_cents: row.actual_cents,
    rating: row.rating,
    note: row.note,
    notes: row.notes,
    what: row.what,
    actual_minutes: row.actual_minutes,
  };
}

/** The address as its two plan columns. */
export const planOf = (kind: StopRecordKind, id: string): { readonly routine_id: string | null; readonly step_id: string | null } =>
  (kind === 'routine_line' ? { routine_id: null, step_id: id } : { routine_id: id, step_id: null });

/** The card's key for a record — the same words the day card gives its stops (dayCard.ts: `line:<step>:<instant>` · `routine:<routine>:<instant>`). */
export const recordKey = (r: Pick<StopRecordRow, 'kind' | 'target_id' | 'occurrence_at'>): string =>
  `${r.kind === 'routine_line' ? 'line' : 'routine'}:${r.target_id}:${r.occurrence_at}`;

const HOUR_MS = 3_600_000;
/**
 * The instants that can fall on a local day D in ANY zone: zones run from
 * UTC−12 to UTC+14, so D begins no earlier than D−1 10:00Z (UTC+14) and ends no
 * later than D+1 12:00Z (UTC−12). A pre-filter for the GET; the route then
 * places each record by its own routine's zone (instantToZoned), exactly.
 */
export function recordWindow(day: string): { readonly gte: Date; readonly lt: Date } {
  const midnight = Date.parse(`${day}T00:00:00.000Z`);
  if (!Number.isFinite(midnight)) throw new Error(`stopRecord: ${JSON.stringify(day)} is not a day`);
  return { gte: new Date(midnight - 14 * HOUR_MS), lt: new Date(midnight + 36 * HOUR_MS) };
}

/**
 * SUPERSEDE-01b (Alex, 2026-11-08, ruling D): recordWindow's rule widened to the local days [rangeFrom, rangeTo] — from
 * the first day's gte to the last day's lt — written ONCE here; both budget routes read the range's stop records by it
 * (the model then places each record by its own key, exactly). A range that runs backwards is the caller's error.
 */
export function recordsWindowOf(rangeFrom: string, rangeTo: string): { readonly gte: Date; readonly lt: Date } {
  const from = recordWindow(rangeFrom);
  const to = recordWindow(rangeTo);
  if (from.gte.getTime() > to.gte.getTime()) throw new Error(`stopRecord: rangeFrom ${rangeFrom} is after rangeTo ${rangeTo}`);
  return { gte: from.gte, lt: to.lt };
}

// ── THE INPUT RULE ──────────────────────────────────────────────────────────

export interface StopRecordValues {
  readonly kind: StopRecordKind;
  readonly id: string;
  readonly instant: Date;
  readonly outcome: StopOutcome;
  readonly doneAt: Date | null;
  readonly actualCents: number | null;
  readonly rating: number | null;
  readonly note: string | null;
  /** TIMESHEET-04b (2026-11-27): the notes as the rule keeps them — one line, or null. */
  readonly notes: string | null;
  /** RECWHAT-01 (2026-12-05): what got done, as the rule keeps it — one line, or null. */
  readonly what: string | null;
  readonly actualMinutes: number | null;
}

export type StopField = 'kind' | 'id' | 'instant' | 'outcome' | 'done_at' | 'actual_cents' | 'rating' | 'note' | 'notes' | 'what' | 'actual_minutes';

export type StopInputResult =
  | { readonly ok: true; readonly value: StopRecordValues }
  | { readonly ok: false; readonly field: StopField; readonly message: string };

const refuse = (field: StopField, message: string): StopInputResult => ({ ok: false, field, message });

/**
 * An ISO 8601 instant with its offset stated — 'YYYY-MM-DDTHH:MM[:SS[.sss]]Z'
 * or '±HH:MM' — a four-digit year, and a real date (the round trip through the
 * Date must land on the same calendar fields). Date.parse alone would read a
 * zone-less 'YYYY-MM-DDTHH:MM' in the PROCESS's zone and accept 'Oct 11 2026'
 * and six-digit years; none of those is an instant the card wrote.
 */
const INSTANT_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:\d{2})$/;
export function instantOf(raw: unknown): Date | null {
  if (typeof raw !== 'string') return null;
  const m = INSTANT_RE.exec(raw);
  if (m === null || m[1] === '0000') return null; // there is no year 0 (Postgres refuses it)
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return null;
  const d = new Date(ms);
  // The calendar fields as written must survive the round trip (Feb 30 would roll to Mar 2; 25:00 is refused by Date.parse already).
  const offsetMin = m[8] === 'Z' ? 0 : (m[8].startsWith('-') ? -1 : 1) * (Number(m[8].slice(1, 3)) * 60 + Number(m[8].slice(4, 6)));
  const local = new Date(ms + offsetMin * 60_000);
  if (local.getUTCFullYear() !== Number(m[1]) || local.getUTCMonth() + 1 !== Number(m[2]) || local.getUTCDate() !== Number(m[3]) || local.getUTCHours() !== Number(m[4]) || local.getUTCMinutes() !== Number(m[5])) return null;
  return d;
}

/** A done-at may run ahead of the server's clock by this much (the browser's clock is the user's) — never further into the future. */
export const DONE_AT_SKEW_MS = 10 * 60_000;

/** absent and null both mean "not given". */
const given = (raw: unknown): boolean => raw !== undefined && raw !== null;

/**
 * The one rule for what a record is given. kind one of the two; id a string
 * (the route answers 404 for one that is no UUID or not the caller's); instant
 * an ISO instant; outcome done or skipped; done_at an instant when done and
 * absent when skipped; actual_cents a whole number 0 or more, or absent (never
 * 0 for "not typed"); rating 1–5 or absent; note one line, trimmed, spaces
 * collapsed, 1–280 characters, no control characters, or absent — and REQUIRED
 * when skipped; actual_minutes 0–1440 or absent. The first bad field is named;
 * nothing is filled in.
 * TIMESHEET-04b (Alex, 2026-11-27): notes — read after the note and before the minutes, as the note is read: absent or null is
 * none; a string, trimmed, every run of whitespace one space, no control characters (holdsControl), at most NOTES_MAX characters;
 * '' is none. Each refusal names the field 'notes'. NEVER REQUIRED, done or skipped: a skip's reason is still its note. A body
 * that names no notes writes none — a record is written whole.
 * RECWHAT-01 (Alex, 2026-12-05): what — what got done at the stop — read after the notes and before the minutes, exactly as the notes
 * are read: absent or null is none; a string, trimmed, every run of whitespace one space, no control characters (holdsControl), at most
 * WHAT_MAX characters; '' is none. Each refusal names the field 'what'. NEVER REQUIRED, done or skipped. A body that names no what
 * writes none — so every sender of a record says its what, and one that rewrites a held record sends the what it holds.
 */
export function stopInput(body: unknown, now: Date): StopInputResult {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return refuse('kind', 'the body must be an object with kind, id, instant and outcome');
  }
  const b = body as Record<string, unknown>;
  if (!isKind(b.kind)) return refuse('kind', `kind must be one of ${STOP_KINDS.join(', ')}`);
  if (typeof b.id !== 'string' || b.id === '') return refuse('id', "required (the line's id for a routine_line, the routine's for a routine)");
  const instant = instantOf(b.instant);
  if (instant === null) return refuse('instant', `instant ${JSON.stringify(b.instant)} is not an ISO instant`);
  if (!isOutcome(b.outcome)) return refuse('outcome', `outcome must be one of ${STOP_OUTCOMES.join(', ')}`);

  let doneAt: Date | null = null;
  if (b.outcome === 'done') {
    doneAt = instantOf(b.done_at);
    if (doneAt === null) return refuse('done_at', `done_at ${JSON.stringify(b.done_at)} is not an ISO instant — a done stop says when`);
    if (doneAt.getTime() > now.getTime() + DONE_AT_SKEW_MS) return refuse('done_at', `done_at ${doneAt.toISOString()} is in the future`);
  } else if (given(b.done_at)) {
    return refuse('done_at', 'a skipped stop has no done_at');
  }

  let actualCents: number | null = null;
  if (given(b.actual_cents)) {
    const c = b.actual_cents;
    if (typeof c !== 'number' || !Number.isInteger(c) || c < 0) return refuse('actual_cents', `actual_cents ${JSON.stringify(c)} is not a whole number of cents, 0 or more`);
    if (c > CENTS_MAX) return refuse('actual_cents', `actual_cents ${c} is past the column's range (${CENTS_MAX})`);
    actualCents = c;
  }

  let rating: number | null = null;
  if (given(b.rating)) {
    const r = b.rating;
    if (typeof r !== 'number' || !Number.isInteger(r) || r < 1 || r > 5) return refuse('rating', `rating ${JSON.stringify(r)} is not 1 to 5`);
    rating = r;
  }

  let note: string | null = null;
  if (given(b.note)) {
    if (typeof b.note !== 'string') return refuse('note', 'note must be a string');
    const n = b.note.trim().replace(/\s+/g, ' ');
    if (holdsControl(n)) return refuse('note', 'control characters are not a note');
    if (n.length > NOTE_MAX) return refuse('note', `note is at most ${NOTE_MAX} characters (${n.length} given)`);
    note = n === '' ? null : n;
  }
  if (b.outcome === 'skipped' && note === null) return refuse('note', SKIP_REASON_WORDS);

  let notes: string | null = null;
  if (given(b.notes)) {
    if (typeof b.notes !== 'string') return refuse('notes', 'notes must be a string');
    const n = b.notes.trim().replace(/\s+/g, ' ');
    if (holdsControl(n)) return refuse('notes', 'control characters are not notes');
    if (n.length > NOTES_MAX) return refuse('notes', `notes are at most ${NOTES_MAX} characters (${n.length} given)`);
    notes = n === '' ? null : n;
  }

  let what: string | null = null;
  if (given(b.what)) {
    if (typeof b.what !== 'string') return refuse('what', 'what must be a string');
    const w = b.what.trim().replace(/\s+/g, ' ');
    if (holdsControl(w)) return refuse('what', 'control characters are not a what');
    if (w.length > WHAT_MAX) return refuse('what', `what is at most ${WHAT_MAX} characters (${w.length} given)`);
    what = w === '' ? null : w;
  }

  let actualMinutes: number | null = null;
  if (given(b.actual_minutes)) {
    const m = b.actual_minutes;
    if (typeof m !== 'number' || !Number.isInteger(m) || m < 0 || m > MINUTES_MAX) return refuse('actual_minutes', `actual_minutes ${JSON.stringify(m)} is not 0 to ${MINUTES_MAX}`);
    actualMinutes = m;
  }

  return { ok: true, value: { kind: b.kind, id: b.id, instant, outcome: b.outcome, doneAt, actualCents, rating, note, notes, what, actualMinutes } };
}

/** Would writing `v` over `row` change nothing? (The instant and the plan are the row's address — the same by construction.) TIMESHEET-04b (2026-11-27): the notes are compared too — a write whose notes alone differ is a change. RECWHAT-01 (2026-12-05): and the what — a write whose what alone differs is a change. */
export const unchanged = (row: StopRecordRow, v: StopRecordValues): boolean =>
  row.outcome === v.outcome
  && row.done_at === (v.doneAt === null ? null : v.doneAt.toISOString())
  && row.actual_cents === v.actualCents
  && row.rating === v.rating
  && row.note === v.note
  && row.notes === v.notes
  && row.what === v.what
  && row.actual_minutes === v.actualMinutes;

// ── WORDS ───────────────────────────────────────────────────────────────────

/**
 * The rubric — pinned, so a 4 on day 9 means what it meant on day 3. Alex asked
 * for stars ("how many star rating?"); a star with no criterion is noise to the
 * analyst reading it, so each star is a sentence.
 */
export const RATING_WORDS: Readonly<Record<1 | 2 | 3 | 4 | 5, string>> = {
  5: 'would plan it again at this price',
  4: 'again, but cheaper exists',
  3: 'fine',
  2: 'not again',
  1: 'should not have paid',
};

/** '★★★★☆' — a rating outside 1–5 is the database's error, never drawn. */
export function starsWords(rating: number): string {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error(`stopRecord: a rating is 1 to 5, not ${rating}`);
  return '★'.repeat(rating) + '☆'.repeat(5 - rating);
}

// CLEAN-02 (2026-10-14): the plate prints the stars alone (starsWords); ratingWords (the stars and the rubric's
// words) had no other reader and is gone — the rubric stays the picker's (StopForm.tsx RATING_WORDS).

export const DONE_WORD = 'done';
export const SKIPPED_WORD = 'skipped';
export const OPEN_WORD = 'open';
export const LATER_WORD = 'later';
/** The precedence label: a line with no record of its own carries its routine's completion — said so, never passed off as the line's. */
export const ROUTINE_DONE_WORDS = 'routine marked done';
export const ROUTINE_MISSED_WORDS = 'routine missed';
export const TASK_DONE_WORDS = 'task done';
export const TASK_OPEN_WORDS = 'task open';
export const NOT_RECORDED_WORDS = 'not recorded';

/** "done 12:41" */
export const doneWords = (time: string): string => `${DONE_WORD} ${time}`;
/** "skipped — closed" */
export const skippedWords = (note: string): string => `${SKIPPED_WORD} — ${note}`;
/** "11 min late" · "8 min early" · "on time" */
export const lateWords = (minutes: number): string => (minutes === 0 ? 'on time' : minutes > 0 ? `${minutes} min late` : `${-minutes} min early`);
/** "30 min" */
export const minutesWords = (minutes: number): string => `${minutes} min`;

/** The route's refusals, by name. */
export const LINES_WORDS = 'the routine has lines — record each line, not the routine';
export const ARCHIVED_LINE_WORDS = 'the line is archived — it has no stop';
export const INACTIVE_ROUTINE_WORDS = 'the routine is inactive — it has no stop';
export const SKIP_REASON_WORDS = 'a skipped stop needs its reason (note)';
export const BODY_NOT_JSON_WORDS = 'the body is not JSON';
export const RACE_WORDS = (instant: string): string => `a record at ${instant} was written moments ago — read the day again`;
export const noStopWords = (instant: string, day: string, thatDays: string | null): string =>
  (thatDays === null ? `no stop at ${instant} — the routine has no stop on ${day}` : `no stop at ${instant} — on ${day} the routine's stop is at ${thatDays}`);
export const refusedWords = (reason: string, detail: string): string => `the routine's day cannot be read — ${reason}: ${detail}`;

/** The question before a clear (`what`: the record's status words) — the audit log keeps the record. */
export const clearStopQuestion = (what: string): string => `Clear this stop's record (${what})? The audit log keeps it; the card forgets it.`;
/** The form's own refusals, before any request. */
export const WHEN_WORDS = 'say when it was done (HH:MM)';
/**
 * PLAN-01 (2026-10-13): the record's time box says the zone it reads a typed
 * time in — "HH:MM" when the routine's zone is the browser's, "HH:MM
 * (America/Los_Angeles)" when it is not — so a time typed in Chiang Mai is never
 * silently read in a routine's other zone. The rule that reads it is unchanged.
 */
export const TIME_BOX_WORDS = 'HH:MM';
export const timeBoxWords = (routineZone: string, viewerZone: string): string => (routineZone === viewerZone ? TIME_BOX_WORDS : `${TIME_BOX_WORDS} (${routineZone})`);
export const amountWords = (typed: string): string => `${JSON.stringify(typed)} is not an amount (dollars, at most two decimals)`;
export const NEGATIVE_AMOUNT_WORDS = 'an amount is 0 or more';
export const minutesTypedWords = (typed: string): string => `${JSON.stringify(typed)} is not a number of minutes`;

// ── RETRO-01 (Alex, 2026-10-16): A STRANDED RECORD RE-ATTACHES TO ITS STOP ──
//
// A record is keyed to its occurrence instant. When a routine's time or start
// date changes, a record typed before matches no stop any more: the day card
// names it, the ledger shows its row with no COA, vendor or budget. The move
// (the stops/[id] PATCH): the record's occurrence_at becomes the instant of
// THAT plan's stop on the instant's own day — proven by routineDay, the stops
// POST's own check — refused by name when a record of the plan already sits
// there; the completion mirror moves in the same transaction; nothing else on
// the record changes. Here: what the PATCH is given, the plan words the stops
// GET hands beside each record, and the words. No fetch, no clock, no Prisma.

export type MoveInputResult =
  | { readonly ok: true; readonly instant: Date }
  | { readonly ok: false; readonly field: 'instant'; readonly message: string };

export const MOVE_BODY_WORDS = 'the body must be an object with instant';

/** The one rule for what a move is given: { instant } — an ISO instant (instantOf), nothing else read. */
export function moveInput(body: unknown): MoveInputResult {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return { ok: false, field: 'instant', message: MOVE_BODY_WORDS };
  const raw = (body as Record<string, unknown>).instant;
  const instant = instantOf(raw);
  if (instant === null) return { ok: false, field: 'instant', message: `instant ${JSON.stringify(raw)} is not an ISO instant` };
  return { ok: true, instant };
}

/** The plan's words the stops GET hands beside each record it lists: the routine's name and zone, the line's activity (null for a stepless routine). */
export interface StopRecordPlan {
  readonly routine_name: string;
  readonly activity: string | null;
  readonly timezone: string;
}

/** The target already holds a record of the same plan — refused by name, nothing written. */
export const recordThereWords = (instant: string): string => `a record of this stop already sits at ${instant} — clear one of the two first`;
/** The audit row's description. */
export const movedWords = (r: Pick<StopRecordRow, 'kind' | 'target_id'>, from: string, to: string): string => `Moved the record of a stop: ${r.kind} ${r.target_id} from ${from} to ${to}`;
