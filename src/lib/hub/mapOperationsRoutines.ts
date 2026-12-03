/**
 * Map the /api/hub/operations-routines response → CalendarGrid events.
 *
 * Emits one CalendarEvent per (routine, occurrence) pair so each
 * occurrence renders as its own tile on the Hub calendar.
 *
 * Display strategy (PR-Ops-5.8):
 *
 *   TIMED routines (routine.start_time present; CAL-END: or a one-line routine's line clock):
 *     - startTime / endTime (a routine with no line, or several — CAL-END below) are extracted DIRECTLY from routine.start_time /
 *       routine.end_time via .slice(11, 16), mirroring the routines-page
 *       convention (DailyPlanRoutineRow.tsx:65-79 / RoutineRow.tsx:211-222).
 *       TASKS-ONE-02 (2026-10-14): DailyPlanRoutineRow.tsx is deleted with the
 *       Daily plan; RoutineRow.tsx (:236-237 today) still reads it this way.
 *       These are the user's intent-window — the literal HH:MM they typed —
 *       so the Hub and the routines page now agree on what time a routine is.
 *     - The rrule's BYHOUR/BYMINUTE is cron metadata for miss-evaluation, NOT
 *       a display source. PR-Ops-5.6 incorrectly extracted display time from
 *       the occurrence ISO via browser-local getHours(), causing the Hub to
 *       disagree with the routines page (e.g., gym intent 07:00–09:00 rendered
 *       at 02:00 on the Hub for some viewer-timezone × routine-timezone combos).
 *     - CAL-END (Alex, 2026-12-03): A ROUTINE WITH ONE ACTIVE LINE IS DRAWN AS THAT LINE'S ROW ON THE TIME
 *       SHEET. START: the line's own clock (supersession.ts clockOf), else routine.start_time as above;
 *       neither → all-day, as below. END: the line's minutes by the one rule (supersession.ts
 *       plannedMinutesOf), through the sheet's own END function (ledger.ts lengthEndOf) on the occurrence's
 *       day — its end clock the tile's endTime, the day it reaches the tile's endDate when that is a later
 *       day. No minutes → no endTime: the grid draws its "no end time" marker, and routine.end_time is not
 *       read. The mapper states the END; the extent stays the grid's. A routine with no line, or several,
 *       keeps its intent-window above.
 *
 *   TIME-LESS routines (routine.start_time is null — cadence-only):
 *     - Emitted WITHOUT startTime, which CalendarGrid interprets as an all-day
 *       event (CalendarGrid.tsx:125 skips timed-block builder for events
 *       without startTime; :350 collects them into the all-day row at the
 *       top of the calendar, same mechanism as the existing AT&T / Food /
 *       Coffee sources).
 *     - This is a DELIBERATE, Alex-approved design choice per PR-Ops-5.8:
 *       a routine with no intent-window start is not a timed event; placing
 *       it in the hourly grid would assert a time it doesn't have. All-day
 *       placement is the honest representation.
 *     - Cost/expense semantics for these come LATER with the cost-fields
 *       schema migration; this PR is display placement only.
 *
 * startDate is always converted from the occurrence ISO to YYYY-MM-DD IN THE
 * ROUTINE'S TIMEZONE (via Intl.DateTimeFormat), not the viewer's browser
 * timezone, so the tile lands on the correct calendar day regardless of
 * where the Hub is being viewed. Mirrors the server's own formatLocalDate
 * helper at /api/hub/operations-routines/route.ts:45-55.
 *
 * CAL-02 (Alex, 2026-10-27): the tile carries its ACCOUNT — the window route's
 * server-side read (`account`, `account_state` per routine and per line) decided
 * for the tile by tileAccount.ts tileAccountOf: a stepless routine's own; the one
 * account every coded line shares; 'several' when the lines carry more than one
 * code; 'none' when nothing is coded; 'missing' when the chart lists no row.
 * coaCode on the event is unchanged for its existing readers.
 */

import type { CalendarEvent } from '@/components/shared/CalendarGrid';
import { routinePlanned, type RoutineLineInput } from '@/lib/operations/routineLines';
import { tileAccountOf, type AccountState, type TileAccount } from '@/lib/hub/tileAccount';
import { clockOf, plannedMinutesOf } from '@/lib/operations/supersession';
import { lengthEndOf } from '@/lib/operations/ledger';

export interface RoutineWindowEntry {
  routine_id: string;
  name: string;
  entity_id: string;
  timezone: string;
  start_time: string | null;  // "1970-01-01THH:MM:SS.000Z" or null (cadence-only)
  end_time: string | null;
  occurrences: string[];      // ISO instants from expandBetween
  coa_code: string | null;    // routine's COA (soft ref to chart_of_accounts.code) or null
  budget_amount: number | null; // per-occurrence budget, or null if the routine has no budget
  /**
   * LINES-01: the routine's active lines, each with its own amount and account.
   * The tile's money is routinePlanned() over these and the two fields above —
   * the sum of the lines when any carries an amount, else the routine-level
   * pair. Never both. Absent ⇒ a stepless routine, as before.
   * CAL-END (2026-12-03): and each its own clock and stored minutes (RoutineLineTimes) — a one-line routine's tile is drawn by them.
   */
  steps?: (RoutineLineInput & RoutineLineAccount & RoutineLineTimes)[] | null;
  /**
   * CAL-02 (Alex, 2026-10-27): the routine's own account, read on the server with
   * its book's chart — the chart's name beside the code; 'missing' (name null)
   * when the chart lists no row; 'none' (account null) without a code. Absent ⇒
   * an answer that was not read with its accounts (the tile then carries none).
   */
  account?: TileAccount | null;
  account_state?: AccountState;
  /**
   * ONEOFF-01: the routine's place, carried onto every occurrence tile so the
   * day view pins it and the drill panel prints Where and Pin — exactly as a
   * calendar_events row's are. Absent or null ⇒ no place, never 0,0.
   */
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  /**
   * ONEOFF-01: the cadence group the window route classified (rruleHelpers
   * classifyCadence). 'once' is one occurrence, so its tile wears no recurrence
   * glyph. Absent ⇒ recurring, as every tile was before.
   */
  cadence?: string | null;
}

/** CAL-02: each line's own account, read as the routine's is. */
export interface RoutineLineAccount {
  account?: TileAccount | null;
  account_state?: AccountState;
}

/**
 * CAL-END (Alex, 2026-12-03): each line's own clock and stored minutes, as the window route sends them — what the time sheet
 * draws a line's START and END from. Declared, not optional: the window answer always carries both.
 */
export interface RoutineLineTimes {
  time_of_day: string | null;      // "1970-01-01THH:MM:SS.000Z" or null — the line's own clock
  duration_minutes: number | null; // the line's stored minutes, a whole number, or null — no END
}

export interface RoutinesWindowResponse {
  routines: RoutineWindowEntry[];
  truncated: boolean;
}

/** The source every routine tile carries — CAL-03's palette tells a routine tile apart by it. */
export const ROUTINES_SOURCE = 'routines';
// ORPHAN-01 (2026-09-17): was '/operations/routines'. That page is a redirect to
// /calendar, so a routine click on /hub took TWO hops to reach the tool that owns
// it — and the hop pointed at a survivor of the deleted /operations room rather
// than at Calendar's registered home. One hop, to the owner.
const ROUTINES_HREF = '/calendar';

/**
 * Convert a UTC ISO instant to YYYY-MM-DD in the given IANA timezone.
 * Falls back to UTC date if the timezone is malformed (defensive — every
 * routine has a real timezone in practice, but Intl.DateTimeFormat can
 * throw on bogus zone strings).
 */
function formatDateInZone(iso: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toISOString().slice(0, 10);
  }
}

/**
 * CAL-END (Alex, 2026-12-03): a one-line routine's END on an occurrence's day, as the time sheet states it — the sheet's own END
 * function (ledger.ts lengthEndOf) over the day, the tile's START and the line's minutes: its end clock is the tile's endTime,
 * and the day it reaches the tile's endDate when that is a later day (none on the same day — the tile keeps the shape it had).
 * No minutes → no END: the grid draws its "no end time" marker. The routine's end_time is not read — a blank END on the sheet
 * is a blank END here.
 */
function lineEndOn(day: string, start: string, minutes: number | null): { readonly endTime: string | null; readonly endDate: string | null } {
  if (minutes === null) return { endTime: null, endDate: null };
  const { end, endDay } = lengthEndOf(day, start, minutes);
  return { endTime: end, endDate: endDay > day ? endDay : null };
}

export function mapOperationsRoutines(response: RoutinesWindowResponse): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  for (const routine of response.routines) {
    // CAL-END (Alex, 2026-12-03): a routine with ONE active line (active as routinePlanned counts it — an explicit is_active
    // false is not) is drawn as that line's row on the time sheet; `line` is null with no line, or several.
    const active = (routine.steps ?? []).filter((s) => s.is_active !== false);
    const line = active.length === 1 ? active[0] : null;
    // Intent-window times — literal HH:MM the user typed, no tz math.
    // Matches DailyPlanRoutineRow.tsx:65-79 exactly (deleted TASKS-ONE-02, 2026-10-14 — the rule is unchanged).
    // CAL-END: a one-line routine's START is its line's own clock when it has one (supersession.ts clockOf).
    const startTime = line !== null && line.time_of_day !== null ? clockOf(line.time_of_day) : routine.start_time ? routine.start_time.slice(11, 16) : null;
    // CAL-END: and its line's minutes by the one rule (supersession.ts plannedMinutesOf) — null when the line states none.
    const lineMinutes = line === null ? null : plannedMinutesOf({ kind: 'line', duration_minutes: line.duration_minutes });
    // Carry the routine's COA + budget onto every occurrence tile so the detail panel can show
    // them (snake→camel, mirroring the lodging feed at HubCalendar.tsx:207,204). Real values
    // only — coaCode passes null truthfully; budgetAmount is number-or-absent (CalendarEvent's
    // budgetAmount is `number?`, so a null budget maps to undefined = "no budget", never 0).
    // LINES-01: ONE leaf decides the figure. A lined routine's COA is null here —
    // it has several, one per line, and a single chip would be a lie about it.
    const planned = routinePlanned({ budget_amount: routine.budget_amount, coa_code: routine.coa_code, steps: routine.steps ?? null });
    const coaCode = planned.coaCode;
    const budgetAmount = planned.amount ?? undefined;
    // ONEOFF-01: the place rides on every occurrence; a one-off is not recurring.
    const location = routine.location ?? null;
    const latitude = routine.latitude ?? null;
    const longitude = routine.longitude ?? null;
    const isRecurring = routine.cadence !== 'once';
    // CAL-02: the tile's account by the leaf grain — the lines' own codes, else the routine's own; none when the answer carried no read.
    const tileAccount = tileAccountOf(routine);
    const accountFields = tileAccount === null ? {} : { account: tileAccount.account, accountState: tileAccount.accountState };

    for (const occISO of routine.occurrences) {
      const startDate = formatDateInZone(occISO, routine.timezone);

      if (startTime) {
        // CAL-END: the tile's END — a one-line routine's its line's on this day (lineEndOn: none without minutes, never the
        // routine's end_time); a routine with no line, or several, its intent-window's end, as before.
        const { endTime, endDate } = line === null
          ? { endTime: routine.end_time ? routine.end_time.slice(11, 16) : null, endDate: null }
          : lineEndOn(startDate, startTime, lineMinutes);
        // Timed routine → hourly-grid block at the user's intent window.
        events.push({
          id: `routine:${routine.routine_id}:${occISO}`,
          source: ROUTINES_SOURCE,
          title: routine.name,
          startDate,
          ...(endDate === null ? {} : { endDate }),
          startTime,
          endTime: endTime ?? undefined,
          isRecurring,
          href: ROUTINES_HREF,
          coaCode,
          budgetAmount,
          location,
          latitude,
          longitude,
          ...accountFields,
        });
      } else {
        // Time-less routine → all-day event at the top of the calendar.
        // CalendarGrid uses the absence of startTime as the all-day signal
        // (CalendarGrid.tsx:371 — `dayEvts.filter(e => !e.startTime)`).
        // Deliberate per PR-Ops-5.8: a routine with no intent-window start
        // is not a timed event; rendering it in the hourly grid would assert
        // a time it doesn't have. Same visual treatment as the existing
        // AT&T / Food / Coffee all-day sources.
        events.push({
          id: `routine:${routine.routine_id}:${occISO}`,
          source: ROUTINES_SOURCE,
          title: routine.name,
          startDate,
          // startTime intentionally omitted → CalendarGrid renders all-day
          isRecurring,
          href: ROUTINES_HREF,
          coaCode,
          budgetAmount,
          location,
          latitude,
          longitude,
          ...accountFields,
        });
      }
    }
  }

  return events;
}
