/**
 * Server-side RRULE expansion + form↔RRULE compilation.
 *
 * Routines store schedule_rrule as RFC 5545 strings. Per-routine timezone
 * is required because RRULE expansion is timezone-sensitive (DST, BYHOUR
 * semantics differ by zone). The rrule npm package handles standard RFC
 * 5545 semantics; we wrap it with timezone-aware helpers and a structured
 * form compiler so users never type RRULE strings directly.
 *
 * All exported functions are pure — no DB, no side effects. Used by:
 *   - Inngest cron (routine evaluator) for backward expansion
 *   - API routes for forward window expansion (next N occurrences)
 *   - Form validation for round-trip safety (form → RRULE → form)
 */

import { RRule, RRuleSet, rrulestr, Frequency } from 'rrule';
import { ValidationError } from '@/lib/errors/ValidationError';
import { instantToZoned, keptFormatter } from '@/lib/time';
import type { CadenceGroup, CadenceMode, DaysChoice, RoutineForm, WeekDay } from '@/components/workbench/operations/routines/types';
import { isStop, type StopRole } from '@/lib/operations/stopRole';
import { CADENCE_GROUP_LABELS, DEFAULT_ROUTINE_FORM, WEEKDAYS, WEEKDAY_LABELS, WEEKDAY_ORDER, WEEKEND } from '@/components/workbench/operations/routines/types';

/**
 * ONEOFF-01 — A ONE-OFF IS A ROUTINE THAT HAPPENS ONCE.
 *
 * Cadence 'once' compiles to FREQ=DAILY;COUNT=1. A COUNT counts from DTSTART,
 * and every expansion here used to anchor DTSTART at a fixed 1971 instant — so
 * a COUNT=1 rule expanded to ONE occurrence in 1971 and nothing in any window a
 * reader ever asks for. The audit proved that on the library itself.
 *
 * THE ONE MECHANISM: an expansion is anchored on the ROUTINE'S OWN start_date
 * when it has one (scheduleAnchor), and on the fixed anchor when it has none.
 * Every call site passes it — the create and update routes, the completion
 * route, the upcoming and today routes, the calendar's window route and the
 * evaluator — so a one-off is one occurrence on its date to all of them, with
 * no second expansion path and no reader-side bound logic. A rule that names
 * its own components (BYDAY, BYMONTHDAY, BYHOUR — everything the builder
 * writes) expands identically on and after its start date under either anchor;
 * the audit's probe holds daily, weekly BYDAY and monthly BYMONTHDAY equal.
 */
export const ONCE_RRULE = /(^|;)COUNT=1(;|$)/;

/** Is this rule a one-off — a single occurrence, counted from its anchor? */
export function isOnceRRule(rruleString: string): boolean {
  return ONCE_RRULE.test(rruleString);
}

/**
 * SHEET-02 (Alex, 2026-11-29 — "a one-off's end keeps its span"): a one-off's end_date once its start date is `start` — `start` plus the days its
 * stored end stood after its stored start (its stored end_date − its stored start_date). ONE function: the time sheet's START DATE (ledger.ts
 * planCellWrite) and Expenses' edit form (RoutineEditForm.tsx, its PATCH body) both send what it says, so a one-off that ends on a later day keeps
 * that span wherever it is saved. A one-off whose stored end is its start — or that stores none: an empty end_date is its start day, the routes'
 * own rule — ends on `start`, as before. A stored rule that is no one-off holds no one-off's span: a plan made a one-off ends on its day (ONEOFF-01,
 * as the form sent it until now). `start` is 'YYYY-MM-DD'; a stored day a @db.Date's JSON, a Date or 'YYYY-MM-DD'. A `start` or a stored day that
 * is no day, a stored one-off with no start date (the database's CHECK refuses one), or a stored end before its start (the routes' order rule
 * refuses one) is thrown by name.
 */
export function oneOffEndKeepsSpan(start: string, stored: { readonly rrule: string; readonly startDate: string | Date | null; readonly endDate: string | Date | null }): string {
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  if (!DAY.test(start)) throw new Error(`rruleHelpers: a one-off's start ${JSON.stringify(start)} is not a 'YYYY-MM-DD' day`);
  if (!isOnceRRule(stored.rrule)) return start;
  const dayOf = (d: string | Date | null, which: string): string | null => {
    if (d === null) return null;
    const day = d instanceof Date ? d.toISOString().slice(0, 10) : d.slice(0, 10);
    if (!DAY.test(day)) throw new Error(`rruleHelpers: a stored one-off's ${which} ${JSON.stringify(d)} is not a day`);
    return day;
  };
  const from = dayOf(stored.startDate, 'start_date');
  if (from === null) throw new Error('rruleHelpers: a stored one-off holds its start date — the database refuses one without it');
  const to = dayOf(stored.endDate, 'end_date');
  if (to === null) return start;
  if (to < from) throw new Error(`rruleHelpers: a stored one-off ends ${to}, before its start ${from} — the routes refuse that order`);
  const dayMs = (day: string): number => Date.parse(`${day}T00:00:00.000Z`);
  return new Date(dayMs(start) + (dayMs(to) - dayMs(from))).toISOString().slice(0, 10);
}

const FLOATING_ANCHOR = new Date(Date.UTC(1971, 0, 1, 0, 0, 0));

/**
 * The DTSTART every expansion of a routine is built on: its start_date at UTC
 * midnight (the @db.Date column stores that instant), or undefined when it has
 * none — in which case rruleFromString keeps the fixed anchor. A one-off MUST
 * have one; the migration's CHECK refuses a COUNT=1 row without a start_date.
 */
export function scheduleAnchor(startDate: Date | string | null | undefined): Date | undefined {
  if (startDate == null || startDate === '') return undefined;
  const d = typeof startDate === 'string'
    ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(startDate) ? `${startDate}T00:00:00.000Z` : startDate)
    : startDate;
  if (Number.isNaN(d.getTime())) throw new ValidationError('start_date is not a date', { field: 'start_date' });
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0));
}

/**
 * ROUTINE-02a (Alex, 2026-10-18) — END DATES HONOURED EVERYWHERE.
 *
 * A routine's end_date (@db.Date — the instant of UTC midnight on the day) is
 * the LAST LOCAL DAY an occurrence may fall on, in the routine's own zone. Both
 * expansions below take it as their last argument and drop every shifted
 * occurrence whose local day in the zone (lib/time.ts instantToZoned — the
 * Budget's own test, days.ts:427-429 — SHEET-03, 2026-11-29: was :425-427; SUPERSEDE-01c, 2026-11-08: was :408-410) is after it; a caller that passes nothing
 * gets every occurrence, as before. The evaluator, the create and update routes,
 * the completion's next-due and the month tables pass it, so a routine whose end
 * has passed expands to nothing: never a miss, next_due_at null.
 */
export function endDayOf(endDate: Date | string | null | undefined): string | null {
  if (endDate == null || endDate === '') return null;
  const d = typeof endDate === 'string'
    ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(endDate) ? `${endDate}T00:00:00.000Z` : endDate)
    : endDate;
  if (Number.isNaN(d.getTime())) throw new ValidationError('end_date is not a date', { field: 'end_date' });
  return d.toISOString().slice(0, 10);
}

/** The occurrences on or before the end day in the zone — every one of them when there is no end. */
export function throughEnd(occurrences: Date[], timezone: string, endDate: Date | string | null | undefined): Date[] {
  const last = endDayOf(endDate);
  if (last === null) return occurrences;
  return occurrences.filter((d) => instantToZoned(d, timezone).date <= last);
}

/**
 * ROW-01 (Alex, 2026-11-29) — A PLAN CAN SKIP A DAY. A routine's removed_days (@db.Date[] — each the instant of UTC midnight on the
 * day, as start_date and end_date are; a 'YYYY-MM-DD' where a reader holds its days as text; an ISO string where a row crossed as
 * JSON) are the LOCAL DAYS in its own zone it does not happen on. Both expansions below take them as a REQUIRED argument — no caller
 * may leave them out — and drop every occurrence whose local day in the zone is listed: lib/time.ts instantToZoned, throughEnd's own
 * reading of a day and the budget's (days.ts gives each line its day so; the time sheet prints that day in DATE). A value that is
 * no day is thrown by name, never skipped.
 */
export function removedDayOf(day: Date | string): string {
  const d = typeof day === 'string' ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(day) ? `${day}T00:00:00.000Z` : day) : day;
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) throw new ValidationError(`removed_days holds ${JSON.stringify(day)} — not a day`, { field: 'removed_days' });
  return d.toISOString().slice(0, 10);
}

/** The occurrences whose local day in the zone is no removed day — every one of them when none is removed. */
export function withoutRemoved(occurrences: Date[], timezone: string, removedDays: readonly (Date | string)[]): Date[] {
  const removed = new Set(removedDays.map(removedDayOf));
  if (removed.size === 0) return occurrences;
  return occurrences.filter((d) => !removed.has(instantToZoned(d, timezone).date));
}

/** A routine's end as the list shows it: ended when its end day is before today in its own zone. */
export type RoutineEnd =
  /** Not ended; `reason` names a zone Intl could not read (the row is shown, with the reason), else null. */
  | { readonly ended: false; readonly reason: string | null }
  | { readonly ended: true; readonly day: string };

/**
 * ROUTINE-02a — THE ARCHIVE'S TEST. A routine has ended when its end_date is
 * before today in its OWN zone. A zone Intl cannot read is answered by name and
 * the routine counts as current — shown with the reason, never hidden and never
 * judged by another zone.
 */
export function endedBy(endDate: Date | string | null | undefined, timezone: string, now: Date): RoutineEnd {
  const day = endDayOf(endDate);
  if (day === null) return { ended: false, reason: null };
  let today: string;
  try {
    today = instantToZoned(now, timezone).date;
  } catch (error) {
    return { ended: false, reason: zoneUnreadWords(timezone, error instanceof Error ? error.message : String(error)) };
  }
  return day < today ? { ended: true, day } : { ended: false, reason: null };
}

/**
 * ROUTINE-02a — THE ZONE LIST. A routine's zone is one of Intl's own names
 * (Intl.supportedValuesOf('timeZone'); the server's list is the one of record),
 * matched without regard to case and stored in the list's spelling. Nothing
 * else: 'UTC' is not in the list, nor an alias such as 'US/Pacific' — each is
 * refused by name with "pick one from the list", never remapped in silence. A
 * stored name that differs from the list's only by case ('asia/bangkok') names
 * the same zone to Intl, so every instant is unchanged; it is shown as the list
 * spells it and stored that way on its next edit.
 */
export const TIME_ZONES: readonly string[] = Intl.supportedValuesOf('timeZone');
const ZONE_BY_LOWER: ReadonlyMap<string, string> = new Map(TIME_ZONES.map((z) => [z.toLowerCase(), z]));

/** The list's spelling of a zone name, matched without case; null when the name is not in the list. */
export function canonicalZone(name: unknown): string | null {
  if (typeof name !== 'string') return null;
  return ZONE_BY_LOWER.get(name.trim().toLowerCase()) ?? null;
}

/** The list by region — the part before the first "/" — in the list's own order. */
export function zonesByRegion(zones: readonly string[] = TIME_ZONES): readonly { readonly region: string; readonly zones: readonly string[] }[] {
  const groups: { region: string; zones: string[] }[] = [];
  for (const z of zones) {
    const region = z.includes('/') ? z.slice(0, z.indexOf('/')) : z;
    const g = groups.find((x) => x.region === region);
    if (g) g.zones.push(z);
    else groups.push({ region, zones: [z] });
  }
  return groups;
}

/** The route's refusal, by name. */
export const zoneNotListedWords = (name: unknown): string => `timezone ${JSON.stringify(name)} is not one of Intl's zone names — pick one from the list`;
/** The list's words for a stored name that is not in it. */
export const unlistedZoneWords = (name: string): string => `${name} — not in the list, pick one`;
/** The group the viewer's own zone sits in, first. */
export const VIEWER_ZONE_WORDS = "your browser's zone";
/** The list's reason for a zone Intl could not read — the routine stays in view with it. */
export const zoneUnreadWords = (name: string, detail: string): string => `zone ${JSON.stringify(name)} not recognised: ${detail} — pick one from the list`;

/**
 * ROUTINE-02b (Alex, 2026-10-18) — ONE TIME PER ROUTINE: THE START TIME IS THE CLOCK.
 *
 * "Why not just have it read off the start time… make it not optional, remove
 * the Hour section… and when I set it up, it updates everything." A routine's
 * clock — the BYHOUR/BYMINUTE every reader expands (routineDay.ts, the
 * evaluator, the month tables) — is DERIVED from its start time, here, by the
 * one compiler. The hour and minute boxes are gone from the builder; a body's
 * byhour/byminute, when still sent (the ledger's "+ expense" sends agreeing
 * ones), must agree with the start time, and a custom rule that names a
 * different BYHOUR/BYMINUTE is refused by name — one fact, a second writer
 * refused, never remapped in silence. A custom rule naming neither gets them
 * appended from the start time. The start time is REQUIRED: a routine with no
 * clock is not a routine.
 */
export interface Clock {
  readonly hour: number;
  readonly minute: number;
}

/** 'HH:MM' → the clock it names; null for anything else (blank, absent, not a time). */
export function clockOfTime(time: unknown): Clock | null {
  if (typeof time !== 'string') return null;
  const m = /^(\d{2}):(\d{2})$/.exec(time.trim());
  if (!m) return null;
  const hour = Number(m[1]), minute = Number(m[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute };
}

/** The clock a rule names — its BYHOUR and BYMINUTE (a BYHOUR alone is minute 0, rrule's own default); null when it names no BYHOUR. */
export function clockOfRule(rrule: string): Clock | null {
  const hour = /(?:^|;)BYHOUR=(\d+)(?:;|$)/.exec(rrule)?.[1];
  if (hour === undefined) return null;
  const minute = /(?:^|;)BYMINUTE=(\d+)(?:;|$)/.exec(rrule)?.[1];
  return { hour: Number(hour), minute: minute === undefined ? 0 : Number(minute) };
}

/** The clock as 'HH:MM'. */
export const clockWords = (clock: Clock): string => `${String(clock.hour).padStart(2, '0')}:${String(clock.minute).padStart(2, '0')}`;

/** Two clocks the same? */
export const sameClock = (a: Clock | null, b: Clock | null): boolean => a !== null && b !== null && a.hour === b.hour && a.minute === b.minute;

/** The rule with this clock: its BYHOUR and BYMINUTE parts replaced, or appended when it names none. The other parts are untouched. */
export function withClock(rrule: string, clock: Clock): string {
  const hour = `BYHOUR=${clock.hour}`;
  const minute = `BYMINUTE=${clock.minute}`;
  let sawHour = false;
  let sawMinute = false;
  const parts = rrule.split(';').filter((p) => p !== '').map((p) => {
    if (/^BYHOUR=/.test(p)) { sawHour = true; return hour; }
    if (/^BYMINUTE=/.test(p)) { sawMinute = true; return minute; }
    return p;
  });
  if (!sawHour) parts.push(hour);
  if (!sawMinute) parts.push(minute);
  return parts.join(';');
}

export const START_TIME_REQUIRED_WORDS = "start time is required — it is the routine's time";
export const END_TIME_REQUIRED_WORDS = 'end time is required when a start time is set — the window';
/** MOVE-01 (Alex, 2026-10-19): the window may cross midnight — an end before the start ends the next day; only an end EQUAL to the start is refused (an empty window). */
export const EMPTY_WINDOW_WORDS = 'end_time equals start_time — the window is empty; an end before the start ends the next day';
/** SHEET-03 (Alex, 2026-11-29): a booking's days (covers_from, covers_to) — the routines routes' three refusals; the time sheet says the same rules in these words. */
export const COVERS_BOTH_WORDS = "covers_from and covers_to are a booking's days — send both, or neither";
export const COVERS_ORDER_WORDS = 'covers_to must be after covers_from — a booking covers at least one day';
export const COVERS_ONE_OFF_WORDS = "a booking's days are a one-off's — this plan repeats";
/** A second writer of the clock that disagrees with the start time — refused by name. */
export const clockDisagreeWords = (what: string, theirs: string, startTime: string): string =>
  `${what} ${theirs} disagree with the start time ${startTime} — the start time is the routine's time; send one or make them agree`;

// ── ALLDAY-01 (Alex, 2026-10-19): AN ALL-DAY ROUTINE HAS A DATE, NOT A CLOCK ──
// A subscription, a membership, a bill (role all_day — stopRole.ts) hits the
// account on a date and never touches the day's schedule. No time is asked
// for it: the routes derive its clock as ALL_DAY_CLOCK (midnight in the
// routine's zone) and store no window; a body that sends a time for it is
// refused by name. The rule is ONE pure function the create route and the
// PATCH share (allDayTimeInput); the forms blank the time through withRole.

/** The clock every all-day routine carries — 00:00 in its own zone. Derived, never asked. */
export const ALL_DAY_CLOCK: Clock = { hour: 0, minute: 0 };
export const ALL_DAY_NO_TIME_WORDS = 'an all-day routine has no time — it is a charge on a date, not a stop';

/** The forms' and the routes' "no time": absent, null or blank. */
const noTime = (v: unknown): boolean => v === null || v === undefined || (typeof v === 'string' && v.trim() === '');

export type AllDayTimeInput =
  /** An all-day routine: no time sent; the compile is given ALL_DAY_CLOCK's words as its start time. */
  | { readonly ok: true; readonly allDay: true; readonly start_time: string }
  /** A timed routine: the start time is its clock (ROUTINE-02b), read by the route as before. */
  | { readonly ok: true; readonly allDay: false }
  | { readonly ok: false; readonly field: 'start_time' | 'end_time'; readonly message: string };

/**
 * ALLDAY-01: the one rule for a role's time. An all-day routine sends no start
 * or end time and takes ALL_DAY_CLOCK; a time sent for it is refused by name.
 * Any other role is left to the start-time rule (ROUTINE-02b).
 */
export function allDayTimeInput(role: StopRole, body: { readonly start_time?: unknown; readonly end_time?: unknown }): AllDayTimeInput {
  if (isStop(role)) return { ok: true, allDay: false };
  if (!noTime(body.start_time)) return { ok: false, field: 'start_time', message: ALL_DAY_NO_TIME_WORDS };
  if (!noTime(body.end_time)) return { ok: false, field: 'end_time', message: ALL_DAY_NO_TIME_WORDS };
  return { ok: true, allDay: true, start_time: clockWords(ALL_DAY_CLOCK) };
}

/** The byhour/byminute a body still sends (strings) read as a clock, or null when neither is sent. Not a time → thrown by name. */
function sentClock(form: Pick<RoutineForm, 'byhour' | 'byminute'>): Clock | null {
  const sentHour = typeof form.byhour === 'string' && form.byhour.trim() !== '';
  const sentMinute = typeof form.byminute === 'string' && form.byminute.trim() !== '';
  if (!sentHour && !sentMinute) return null;
  return { hour: sentHour ? parseIntStrict(form.byhour, 0, 23) : 0, minute: sentMinute ? parseIntStrict(form.byminute, 0, 59) : 0 };
}

/** ROUTINE-02b: the clock the form's start time names — required; a byhour/byminute still sent must agree with it. */
function requireClock(form: Pick<RoutineForm, 'start_time' | 'byhour' | 'byminute'>): Clock {
  const clock = clockOfTime(form.start_time);
  if (clock === null) throw new ValidationError(START_TIME_REQUIRED_WORDS, { field: 'start_time' });
  const sent = sentClock(form);
  if (sent !== null && !sameClock(sent, clock)) {
    throw new ValidationError(clockDisagreeWords('byhour/byminute', clockWords(sent), form.start_time), { field: 'byhour' });
  }
  return clock;
}

/**
 * Compile a RoutineForm's structured fields into an RFC 5545 RRULE string.
 *
 * For 'custom' mode, the raw form.custom_rrule is returned as-is (after
 * basic validation that it parses), its clock checked against the start time
 * (ROUTINE-02b) and appended when it names none. For all other modes, the
 * function synthesizes an RRULE from the structured selections plus the clock
 * the start time names.
 */
export function compileFormToRRule(form: RoutineForm): string {
  if (form.cadence_mode === 'custom') {
    const trimmed = form.custom_rrule.trim();
    if (trimmed.length === 0) {
      throw new ValidationError('custom RRULE is required when cadence_mode=custom', { field: 'custom_rrule' });
    }
    // Validate it parses; rrulestr throws on malformed input.
    rrulestr(trimmed.startsWith('RRULE:') ? trimmed : `RRULE:${trimmed}`);
    const bare = trimmed.startsWith('RRULE:') ? trimmed.slice('RRULE:'.length) : trimmed;
    // ONEOFF-01: a hand-written COUNT=1 is a one-off too, and a one-off has its date.
    if (isOnceRRule(bare)) requireOnceDate(form);
    // ROUTINE-02b: the clock is the start time; the rule's own clock must be it, and a rule naming none gets it.
    const clock = requireClock(form);
    const ruleClock = clockOfRule(bare);
    if (ruleClock !== null && !sameClock(ruleClock, clock)) {
      throw new ValidationError(clockDisagreeWords("the raw rule's BYHOUR/BYMINUTE", clockWords(ruleClock), form.start_time), { field: 'custom_rrule' });
    }
    return ruleClock === null ? withClock(bare, clock) : bare;
  }

  const parts: string[] = [];

  if (form.cadence_mode === 'once') {
    // ONEOFF-01: one occurrence, counted from the routine's start_date (the
    // anchor). Without the date the count would run from 1971.
    requireOnceDate(form);
  }
  // ROUTINE-02b: the clock is the start time — required; byhour/byminute, when sent, must agree.
  const clock = requireClock(form);
  const byhour = clock.hour;
  const byminute = clock.minute;

  if (form.cadence_mode === 'once') {
    parts.push('FREQ=DAILY');
    parts.push('COUNT=1');
  } else if (form.cadence_mode === 'daily') {
    parts.push('FREQ=DAILY');
  } else if (form.cadence_mode === 'weekly') {
    if (form.weekly_byday.length === 0) {
      throw new ValidationError('weekly cadence requires at least one weekday selection', { field: 'weekdays' });
    }
    parts.push('FREQ=WEEKLY');
    parts.push(`BYDAY=${form.weekly_byday.join(',')}`);
  } else if (form.cadence_mode === 'monthly_day_of_month') {
    const dom = parseIntStrict(form.monthly_day_of_month, 1, 31);
    parts.push('FREQ=MONTHLY');
    parts.push(`BYMONTHDAY=${dom}`);
  } else if (form.cadence_mode === 'monthly_nth_weekday') {
    const nth = parseIntStrict(form.monthly_nth, -5, 5);
    if (nth === 0) throw new ValidationError('monthly_nth must be non-zero', { field: 'monthly_nth' });
    parts.push('FREQ=MONTHLY');
    parts.push(`BYDAY=${nth}${form.monthly_weekday}`);
  }

  parts.push(`BYHOUR=${byhour}`);
  parts.push(`BYMINUTE=${byminute}`);
  parts.push('BYSECOND=0');

  const rrule = parts.join(';');
  // Validate that what we synthesized is parseable.
  rrulestr(`RRULE:${rrule}`);
  return rrule;
}

/** ONEOFF-01: the one thing a one-off cannot be without. */
function requireOnceDate(form: Pick<RoutineForm, 'start_date'>): void {
  if (typeof form.start_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(form.start_date)) {
    throw new ValidationError('a one-off needs its date (start_date, YYYY-MM-DD) — the single occurrence is counted from it', { field: 'start_date' });
  }
}

/**
 * Classify an RRULE string into a cadence group for UI grouping.
 *
 * Heuristic — looks at FREQ + BYMONTH for quarterly detection:
 *   COUNT=1 (ONEOFF-01)                               → 'once'
 *   FREQ=DAILY                                        → 'daily'
 *   FREQ=WEEKLY                                       → 'weekly'
 *   FREQ=MONTHLY                                      → 'monthly'
 *   FREQ=YEARLY with BYMONTH=3,6,9,12 (quarterly)    → 'quarterly'
 *   FREQ=YEARLY                                       → 'yearly'
 *   anything else (including FREQ=HOURLY, MINUTELY)  → 'custom'
 */
export function classifyCadence(rruleString: string): CadenceGroup {
  let parsed: RRule;
  try {
    parsed = rruleFromString(rruleString);
  } catch {
    return 'custom';
  }

  // ONEOFF-01: one occurrence is its own group, whatever its FREQ.
  if (parsed.options.count === 1) return 'once';

  switch (parsed.options.freq) {
    case Frequency.DAILY:
      return 'daily';
    case Frequency.WEEKLY:
      return 'weekly';
    case Frequency.MONTHLY:
      return 'monthly';
    case Frequency.YEARLY: {
      const months = parsed.options.bymonth;
      if (months && months.length === 4 && months.every((m) => m % 3 === 0)) {
        return 'quarterly';
      }
      return 'yearly';
    }
    default:
      return 'custom';
  }
}

// ── FORM-01 (Alex, 2026-10-19): THE DAYS CONTROL AND THE LIST'S WORDS ─────────
//
// A routine is which days · what time · how much · which account. The form's
// DAYS control is one choice (types.ts DaysChoice); the edit form opens in the
// MATCHING choice (formOfRule): a stored rule opens structured when its PARTS
// equal the choice's compiled parts as a set — the same keys and values, order
// ignored (Alex, 2 yes amended) — else as Custom rule with the raw box, so a
// rule no choice reproduces is never silently rewritten. The list prints the
// cadence (classifyCadence's word), the days the rule falls on (daysWords),
// the window (timeWords), and sorts by the rule's clock (clockMinutesOf).

/** The rule's parts, KEY → value ('RRULE:' stripped, keys upper-cased, blanks dropped). */
export function ruleParts(rrule: string): Map<string, string> {
  const bare = rrule.trim().replace(/^RRULE:/i, '');
  const out = new Map<string, string>();
  for (const part of bare.split(';')) {
    if (part.trim() === '') continue;
    const eq = part.indexOf('=');
    if (eq === -1) { out.set(part.trim().toUpperCase(), ''); continue; }
    out.set(part.slice(0, eq).trim().toUpperCase(), part.slice(eq + 1).trim());
  }
  return out;
}

/** Two rules with the same parts as a set — the same keys and values, order ignored. */
export function samePartSet(a: string, b: string): boolean {
  const pa = ruleParts(a);
  const pb = ruleParts(b);
  if (pa.size !== pb.size) return false;
  for (const [k, v] of pa) if (pb.get(k) !== v) return false;
  return true;
}

/** The fields the days control and the rule share. */
export type RuleForm = Pick<RoutineForm, 'days' | 'cadence_mode' | 'weekly_byday' | 'monthly_day_of_month' | 'monthly_nth' | 'monthly_weekday' | 'custom_rrule'>;

const isWeekDay = (v: string): v is WeekDay => (WEEKDAY_ORDER as readonly string[]).includes(v);
const byOrder = (days: readonly WeekDay[]): WeekDay[] => [...days].sort((a, b) => WEEKDAY_ORDER.indexOf(a) - WEEKDAY_ORDER.indexOf(b));
const pad2 = (n: number): string => String(n).padStart(2, '0');

/** The form with this days choice — the wire fields follow it; a switch to Custom rule seeds the box with the rule the form compiles to, when it compiles. */
export function withDays(form: RoutineForm, days: DaysChoice): RoutineForm {
  switch (days) {
    case 'every_day': return { ...form, days, cadence_mode: 'daily' };
    case 'weekdays': return { ...form, days, cadence_mode: 'weekly', weekly_byday: [...WEEKDAYS] };
    case 'weekends': return { ...form, days, cadence_mode: 'weekly', weekly_byday: [...WEEKEND] };
    case 'pick_days': return { ...form, days, cadence_mode: 'weekly' };
    case 'once': return { ...form, days, cadence_mode: 'once' };
    case 'monthly': return { ...form, days, cadence_mode: form.cadence_mode === 'monthly_nth_weekday' ? 'monthly_nth_weekday' : 'monthly_day_of_month' };
    case 'custom': {
      if (form.custom_rrule.trim() !== '') return { ...form, days, cadence_mode: 'custom' };
      let seed = '';
      try { seed = form.cadence_mode === 'custom' ? '' : compileFormToRRule(form); } catch { seed = ''; }
      return { ...form, days, cadence_mode: 'custom', custom_rrule: seed };
    }
  }
}

/**
 * ALLDAY-01: the form with this role. An all-day routine asks no time: its
 * start and end are blanked, byhour/byminute carry ALL_DAY_CLOCK (so the
 * compile's agree-or-refuse rule holds), and a custom rule's own clock is
 * ALL_DAY_CLOCK too. A timed role leaves the time fields as they are — the
 * TIME row asks them.
 */
export function withRole(form: RoutineForm, role: StopRole): RoutineForm {
  if (isStop(role)) return { ...form, role };
  const custom = form.cadence_mode === 'custom' && form.custom_rrule.trim() !== '' ? { custom_rrule: withClock(form.custom_rrule.trim(), ALL_DAY_CLOCK) } : {};
  return { ...form, role, start_time: '', end_time: '', byhour: pad2(ALL_DAY_CLOCK.hour), byminute: pad2(ALL_DAY_CLOCK.minute), ...custom };
}

/**
 * The stored rule as the days control: the choice whose compiled parts equal
 * the rule's as a set, with its fields; else Custom rule with the raw box.
 * Pure: the rule's own clock is the start time the compile sees.
 */
export function formOfRule(rrule: string, startDate: string | Date | null): RuleForm {
  // The start date as the compiler reads it — a 'YYYY-MM-DD' day, whether handed a Date, a @db.Date's JSON or the day itself.
  const startDay = startDate instanceof Date ? startDate.toISOString().slice(0, 10) : startDate === null ? null : startDate.slice(0, 10);
  const custom: RuleForm = {
    days: 'custom', cadence_mode: 'custom',
    weekly_byday: [...DEFAULT_ROUTINE_FORM.weekly_byday], monthly_day_of_month: DEFAULT_ROUTINE_FORM.monthly_day_of_month,
    monthly_nth: DEFAULT_ROUTINE_FORM.monthly_nth, monthly_weekday: DEFAULT_ROUTINE_FORM.monthly_weekday, custom_rrule: rrule,
  };
  const clock = clockOfRule(rrule);
  if (clock === null) return custom;
  const parts = ruleParts(rrule);
  const freq = parts.get('FREQ');
  let candidate: RuleForm | null = null;
  const structured = (over: Partial<RuleForm>): RuleForm => ({ ...custom, custom_rrule: '', ...over });
  if (isOnceRRule(rrule)) {
    candidate = structured({ days: 'once', cadence_mode: 'once' });
  } else if (freq === 'DAILY') {
    candidate = structured({ days: 'every_day', cadence_mode: 'daily' });
  } else if (freq === 'WEEKLY' && parts.has('BYDAY')) {
    const listed = (parts.get('BYDAY') ?? '').split(',').map((d) => d.trim().toUpperCase());
    if (listed.length > 0 && listed.every(isWeekDay)) {
      const days = byOrder(listed as WeekDay[]);
      const set = days.join(',');
      const choice: DaysChoice = set === WEEKDAYS.join(',') ? 'weekdays' : set === WEEKEND.join(',') ? 'weekends' : 'pick_days';
      candidate = structured({ days: choice, cadence_mode: 'weekly', weekly_byday: days });
    }
  } else if (freq === 'MONTHLY' && parts.has('BYMONTHDAY')) {
    candidate = structured({ days: 'monthly', cadence_mode: 'monthly_day_of_month', monthly_day_of_month: parts.get('BYMONTHDAY') ?? '' });
  } else if (freq === 'MONTHLY' && parts.has('BYDAY')) {
    const m = /^(-?\d+)(MO|TU|WE|TH|FR|SA|SU)$/i.exec(parts.get('BYDAY') ?? '');
    if (m) candidate = structured({ days: 'monthly', cadence_mode: 'monthly_nth_weekday', monthly_nth: m[1], monthly_weekday: m[2].toUpperCase() as WeekDay });
  }
  if (candidate === null) return custom;
  let compiled: string;
  try {
    compiled = compileFormToRRule({ ...DEFAULT_ROUTINE_FORM, ...candidate, start_date: startDay ?? '', start_time: clockWords(clock), byhour: pad2(clock.hour), byminute: pad2(clock.minute) });
  } catch {
    return custom;
  }
  return samePartSet(compiled, rrule) ? candidate : custom;
}

export const MONTH_WORDS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; // SHEET-02 (2026-11-29) (PART 3): exported — FREQUENCY's box names a yearly rule's month in these words

/** "Oct 24, 2026" from a 'YYYY-MM-DD' day (or a @db.Date's JSON) — no locale, no zone. */
export function dayWords(day: string | Date | null | undefined): string {
  const iso = day instanceof Date ? day.toISOString() : (day ?? '');
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return '—';
  return `${MONTH_WORDS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

/** 1st, 2nd, 3rd, 4th … 11th, 12th, 13th … 21st, 22nd, 23rd, 31st. */
export function ordinalWords(n: number): string {
  const abs = Math.abs(n);
  const suffix = abs % 100 >= 11 && abs % 100 <= 13 ? 'th' : abs % 10 === 1 ? 'st' : abs % 10 === 2 ? 'nd' : abs % 10 === 3 ? 'rd' : 'th';
  return `${n}${suffix}`;
}

/** The nth of a monthly weekday: "1st", "2nd", "last", "2nd last". */
export const nthWords = (nth: number): string => (nth === -1 ? 'last' : nth < 0 ? `${ordinalWords(-nth)} last` : ordinalWords(nth));

export const DAYS_NONE_WORDS = '—';

/** THE DAYS COLUMN: the days the rule falls on — "Mon–Sun", "Mon–Fri", "Sat–Sun", "Mon, Wed, Fri", "15th" / "2nd Tue" / "last Fri", the date (once), "—" (custom). */
export function daysWords(rrule: string, startDate: string | Date | null | undefined): string {
  const f = formOfRule(rrule, startDate ?? null);
  switch (f.days) {
    case 'every_day': return 'Mon–Sun';
    case 'weekdays': return 'Mon–Fri';
    case 'weekends': return 'Sat–Sun';
    case 'pick_days': return f.weekly_byday.map((d) => WEEKDAY_LABELS[d]).join(', ');
    case 'once': return dayWords(startDate);
    case 'monthly': return f.cadence_mode === 'monthly_day_of_month' ? ordinalWords(Number(f.monthly_day_of_month)) : `${nthWords(Number(f.monthly_nth))} ${WEEKDAY_LABELS[f.monthly_weekday]}`;
    case 'custom': return DAYS_NONE_WORDS;
  }
}

/** THE CADENCE COLUMN: the classifier's word — daily · weekly · monthly · quarterly · yearly · once · custom. */
export const cadenceWords = (rrule: string): string => CADENCE_GROUP_LABELS[classifyCadence(rrule)].toLowerCase();

/** SHEET-02 (2026-11-29): an INTERVAL's unit, by the rule's FREQ — the four the classifier names. */
const INTERVAL_UNIT_WORDS: Readonly<Partial<Record<string, string>>> = { DAILY: 'days', WEEKLY: 'weeks', MONTHLY: 'months', YEARLY: 'years' };
/**
 * SHEET-02 (Alex, 2026-11-29): THE TIME SHEET'S FREQUENCY — how often a repeating rule happens, in this table's own words: the cadence
 * (cadenceWords) and the days (daysWords) joined " · " — "weekly · Mon, Wed, Fri", "monthly · 3rd Thu". Its INTERVAL is said when it is more
 * than 1 ("every 2 months" — the classifier alone calls every 2 months "monthly"), and the days are read as daysWords reads the same rule
 * without its INTERVAL ("every 2 months · 10th"); a yearly rule's one month and one day in this file's month words ("yearly · Sep 14").
 * daysWords — the Expenses table's DAYS column — says "—" for both, as it did. An INTERVAL that is no whole number of 1 or more is the rule's
 * error, thrown by name.
 */
export function frequencyWords(rrule: string, startDate: string | Date | null | undefined): string {
  const parts = ruleParts(rrule);
  const freq = parts.get('FREQ');
  const interval = parts.get('INTERVAL');
  if (interval !== undefined && !/^[1-9]\d*$/.test(interval)) throw new Error(`rruleHelpers: INTERVAL=${interval} in ${JSON.stringify(rrule)} is not a whole number of 1 or more`);
  const every = interval === undefined ? 1 : Number(interval);
  const unit = freq === undefined ? undefined : INTERVAL_UNIT_WORDS[freq];
  const cadence = every > 1 && unit !== undefined ? `every ${every} ${unit}` : cadenceWords(rrule);
  const plain = [...parts].filter(([key]) => key !== 'INTERVAL').map(([key, value]) => (value === '' ? key : `${key}=${value}`)).join(';');
  let days = daysWords(plain, startDate);
  if (days === DAYS_NONE_WORDS && freq === 'YEARLY') {
    const month = parts.get('BYMONTH');
    const day = parts.get('BYMONTHDAY');
    if (month !== undefined && day !== undefined && /^(?:[1-9]|1[0-2])$/.test(month) && /^(?:[1-9]|[12]\d|3[01])$/.test(day)) days = `${MONTH_WORDS[Number(month) - 1]} ${Number(day)}`;
  }
  return `${cadence} · ${days}`;
}

/** THE TIME COLUMN: the rule's clock and the stored end, "HH:MM – HH:MM"; the clock alone; "—" when the rule names none — or (ALLDAY-01) when the routine is all day: a charge on a date has no time. */
export function timeWords(r: { readonly schedule_rrule: string; readonly end_time: string | Date | null; readonly role?: StopRole }): string {
  if (r.role !== undefined && !isStop(r.role)) return DAYS_NONE_WORDS;
  const clock = clockOfRule(r.schedule_rrule);
  if (clock === null) return DAYS_NONE_WORDS;
  const end = r.end_time === null ? '' : r.end_time instanceof Date ? r.end_time.toISOString().slice(11, 16) : r.end_time.slice(11, 16);
  return end === '' ? clockWords(clock) : `${clockWords(clock)} – ${end}`;
}

/** THE SORT KEY: minutes from midnight of the rule's clock; null when it names none (sorted last). */
export function clockMinutesOf(rrule: string): number | null {
  const clock = clockOfRule(rrule);
  return clock === null ? null : clock.hour * 60 + clock.minute;
}

/** Clock order: by the rule's clock, a routine with none last, then name. */
export function byClockThenName<T extends { readonly name: string; readonly schedule_rrule: string }>(a: T, b: T): number {
  const ka = clockMinutesOf(a.schedule_rrule);
  const kb = clockMinutesOf(b.schedule_rrule);
  if (ka === null && kb !== null) return 1;
  if (kb === null && ka !== null) return -1;
  return (ka ?? 0) - (kb ?? 0) || a.name.localeCompare(b.name);
}

/** ALLDAY-01: the ALL DAY band's order — by the next date (next_due_at), a routine with none last, then name. */
export function byNextDateThenName<T extends { readonly name: string; readonly next_due_at: string | Date | null }>(a: T, b: T): number {
  const ka = a.next_due_at === null ? null : new Date(a.next_due_at).getTime();
  const kb = b.next_due_at === null ? null : new Date(b.next_due_at).getTime();
  if (ka === null && kb !== null) return 1;
  if (kb === null && ka !== null) return -1;
  return (ka ?? 0) - (kb ?? 0) || a.name.localeCompare(b.name);
}

/**
 * Parse an RRULE string with timezone context. The rrule package treats
 * the RRULE as floating local time unless DTSTART is supplied; we use a
 * synthetic DTSTART anchor to make BYHOUR/BYMINUTE deterministic.
 *
 * The fixed anchor date is intentionally distant in the past (epoch + 1 year)
 * so it never accidentally coincides with the current evaluation window.
 * ONEOFF-01: a routine WITH a start_date is anchored on it (scheduleAnchor) —
 * that is what makes COUNT=1 mean "once, on that date".
 */
export function rruleFromString(rruleString: string, anchor?: Date): RRule {
  // rrulestr can return either RRule or RRuleSet depending on input; for
  // single-RRULE strings we expect RRule.
  const parsed = rrulestr(`RRULE:${rruleString.replace(/^RRULE:/, '')}`, {
    dtstart: anchor ?? FLOATING_ANCHOR,
  });
  if (parsed instanceof RRuleSet) {
    throw new ValidationError('RRuleSet not supported; provide a single RRULE', { field: 'schedule_rrule' });
  }
  return parsed;
}

/**
 * Expand the next N occurrences of an RRULE starting from `after`,
 * interpreted in the given IANA timezone.
 *
 * The rrule package returns Date objects representing UTC instants. We
 * apply timezone offset adjustment so BYHOUR=8 in 'America/Los_Angeles'
 * yields 08:00 PT (15:00 or 16:00 UTC depending on DST), not 08:00 UTC.
 *
 * Implementation note: rrule's `tzid` option requires a specific
 * configuration. For now we compute UTC-anchored occurrences and
 * post-shift them by the routine's timezone offset at each occurrence's
 * date. This handles DST correctly because Intl.DateTimeFormat is
 * applied per-occurrence.
 */
export function expandForward(
  rruleString: string,
  timezone: string,
  after: Date,
  count: number,
  /** ROW-01 (2026-11-29): the routine's removed_days — REQUIRED; a listed day holds no occurrence, and the count is of the days it happens. */
  removedDays: readonly (Date | string)[],
  /** ONEOFF-01: the routine's start_date anchor (scheduleAnchor), or undefined. */
  anchor?: Date,
  /** ROUTINE-02a: the routine's end_date — nothing after its day in the zone (throughEnd); absent → no end. */
  endDate?: Date | string | null
): Date[] {
  const rule = rruleFromString(rruleString, anchor);
  const removed = new Set(removedDays.map(removedDayOf));
  // Get UTC-anchored occurrences then shift to timezone. ROW-01: one on a removed day is passed over, never counted — so the next
  // occurrence after a removed day is still found (rule.between's own take of `count` would count the removed one and stop short).
  const kept: Date[] = [];
  rule.between(after, addYears(after, 5), true, (d) => {
    if (kept.length >= count) return false;
    const at = shiftFloatingToZone(d, timezone);
    if (!removed.has(instantToZoned(at, timezone).date)) kept.push(at);
    return kept.length < count;
  });
  return throughEnd(kept, timezone, endDate);
}

/**
 * Expand all occurrences of an RRULE between `from` and `to` (inclusive),
 * interpreted in the given timezone. Used by the cron's backward
 * evaluation: "what occurrences should have happened between
 * last_evaluated_at and now()?"
 */
export function expandBetween(
  rruleString: string,
  timezone: string,
  from: Date,
  to: Date,
  /** ROW-01 (2026-11-29): the routine's removed_days — REQUIRED; a listed day holds no occurrence (withoutRemoved). */
  removedDays: readonly (Date | string)[],
  /** ONEOFF-01: the routine's start_date anchor (scheduleAnchor), or undefined. */
  anchor?: Date,
  /** ROUTINE-02a: the routine's end_date — nothing after its day in the zone (throughEnd); absent → no end. */
  endDate?: Date | string | null
): Date[] {
  const rule = rruleFromString(rruleString, anchor);
  const raw = rule.between(from, to, true);
  return throughEnd(withoutRemoved(raw.map((d) => shiftFloatingToZone(d, timezone)), timezone, removedDays), timezone, endDate);
}

/**
 * Shift a floating-time Date (interpreted as if it were in 'timezone')
 * to a true UTC instant.
 *
 * Example: rrule returns 2026-05-08T08:00:00.000Z for BYHOUR=8 (UTC).
 * If the routine's timezone is 'America/Los_Angeles', we want the
 * actual instant when LA wall-clock reads 08:00 — which is
 * 2026-05-08T15:00:00.000Z in May (PDT, UTC-7).
 *
 * We compute the offset by formatting the floating Date in the target
 * timezone and the actual UTC instant, then differencing.
 */
function shiftFloatingToZone(floatingDate: Date, timezone: string): Date {
  const utcMs = floatingDate.getTime();
  const offset = getTimezoneOffsetMs(floatingDate, timezone);
  return new Date(utcMs + offset);
}

/**
 * TYPING-01 (2026-12-02): getTimezoneOffsetMs's formatters, one a zone — each built on first use, with exactly the options it always had, and
 * kept (lib/time.ts keptFormatter). Intl.DateTimeFormat keeps no state between calls, and formatToParts reads each instant on its own, DST
 * included. A zone Intl refuses throws its RangeError from the build, on every call, and nothing is kept. The offset math stays this file's own.
 */
const OFFSET_FORMATTERS = new Map<string, Intl.DateTimeFormat>();

/**
 * Get the offset in milliseconds between UTC and the named timezone at
 * the given instant. Positive when the timezone is BEHIND UTC (e.g.,
 * America/Los_Angeles is UTC-8 standard or UTC-7 DST → offset is
 * +28800000 or +25200000 ms).
 */
function getTimezoneOffsetMs(instant: Date, timezone: string): number {
  const formatter = keptFormatter(OFFSET_FORMATTERS, timezone, () => new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })); // TYPING-01 (2026-12-02): built once a zone, then kept (keptFormatter)
  const parts = formatter.formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0');
  const tzAsUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour') === 24 ? 0 : get('hour'),
    get('minute'),
    get('second')
  );
  // PR-Ops-5.7: sign corrected. Prior implementation returned
  // `tzAsUtc - instant.getTime()` which had the opposite sign of what the
  // docstring above promises (negative for behind-UTC zones), causing
  // shiftFloatingToZone to shift every routine occurrence 2× the timezone
  // offset in the WRONG direction. Manifested as Alex's SLEEP routine
  // displaying "expected: 16:00 / missed" for a 00:00–06:00 window in
  // America/New_York. See audit-reports/pr-ops-5.7-phase-1.md.
  return instant.getTime() - tzAsUtc;
}

function addYears(d: Date, n: number): Date {
  const r = new Date(d);
  r.setUTCFullYear(r.getUTCFullYear() + n);
  return r;
}

function parseIntStrict(value: string, min: number, max: number): number {
  const n = parseInt(value, 10);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new ValidationError(`invalid integer: "${value}" must be between ${min} and ${max}`);
  }
  return n;
}
