/**
 * GET /api/hub/operations-routines?from=YYYY-MM-DD&to=YYYY-MM-DD
 *
 * Expands every active routine's RRULE into individual occurrences inside
 * the given window. Used by the Hub calendar (PR-Ops-5.6) to render
 * recurring time-block routines as discrete dated entries — one tile per
 * occurrence — alongside the existing Operations one-time blocks and
 * other Hub sources.
 *
 * Auth mirrors /api/operations/routines/today: getVerifiedEmail + user
 * lookup; scoped to user.id; rrule expansion via shipped helpers; routine
 * start_date/end_date bounds applied per the same idiom as /today
 * (compare in the routine's local timezone). On-the-fly only — no
 * materialized routine_occurrences table.
 *
 * Performance guards (REQUIRED per PR-Ops-5.6 spec):
 *   - Window length capped at MAX_WINDOW_DAYS (92, ~one quarter). Reject
 *     larger windows with 400 — no silent narrowing.
 *   - Total occurrences across all routines capped at MAX_OCCURRENCES
 *     (500). When the cap is hit, response includes truncated: true so
 *     the caller can surface a warning (no silent drop — North Star).
 *
 * Routines with NO time component in their RRULE shouldn't exist
 * (compileFormToRRule always writes BYHOUR/BYMINUTE) but if a hand-
 * authored "custom" rrule omits BYHOUR, the occurrence still carries
 * a default time; the client renders the resulting HH:MM as-is.
 *
 * CAL-02 (Alex, 2026-10-27): THE ACCOUNT RIDES WITH THE ROUTINE. After the
 * window is built, the returned routines' books and their charts are read ONCE
 * (two queries for the whole answer — never per routine, never on the client)
 * and every routine and every line gains `account` and `account_state` by the
 * one rule (src/lib/hub/tileAccount.ts annotateWindow): the chart's name beside
 * the code, 'missing' when the chart lists no row, 'none' without a code. Every
 * field that was in the answer is still in it, as it was; coa_code stays for
 * every reader that has it.
 */

import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { classifyCadence, expandBetween, scheduleAnchor } from '@/lib/operations/rruleHelpers';
import type { CadenceGroup } from '@/components/workbench/operations/routines/types';
import { annotateWindow, type TileBook } from '@/lib/hub/tileAccount';
import type { WorkChart } from '@/lib/operations/work';

const MAX_WINDOW_DAYS = 92;
const MAX_OCCURRENCES = 500;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseDate(s: string | null): Date | null {
  if (!s || !DATE_RE.test(s)) return null;
  const d = new Date(`${s}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatLocalDate(d: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export async function GET(request: NextRequest) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const sp = request.nextUrl.searchParams;
    const from = parseDate(sp.get('from'));
    if (!from) {
      return NextResponse.json(
        { error: 'Validation', field: 'from', message: 'from is required (YYYY-MM-DD)' },
        { status: 400 }
      );
    }
    const to = parseDate(sp.get('to'));
    if (!to) {
      return NextResponse.json(
        { error: 'Validation', field: 'to', message: 'to is required (YYYY-MM-DD)' },
        { status: 400 }
      );
    }
    if (from.getTime() > to.getTime()) {
      return NextResponse.json(
        { error: 'Validation', field: 'to', message: 'to must be on or after from' },
        { status: 400 }
      );
    }
    const windowDays = Math.floor((to.getTime() - from.getTime()) / MS_PER_DAY) + 1;
    if (windowDays > MAX_WINDOW_DAYS) {
      return NextResponse.json(
        {
          error: 'Validation',
          field: 'to',
          message: `window must be <= ${MAX_WINDOW_DAYS} days (got ${windowDays})`,
        },
        { status: 400 }
      );
    }

    // Use end-of-day for `to` so the last day's occurrences are included.
    const windowEnd = new Date(to.getTime() + MS_PER_DAY - 1);

    const routines = await prisma.operations_routines.findMany({
      where: { user_id: user.id, is_active: true },
      orderBy: { name: 'asc' },
      // LINES-01: the active lines ride with the routine, so the mapper can hand
      // routinePlanned() what it needs and the drill panel can list them.
      include: { steps: { where: { is_active: true }, orderBy: { step_order: 'asc' } } },
    });

    type RoutineWindowEntry = {
      routine_id: string;
      name: string;
      entity_id: string;
      timezone: string;
      start_time: string | null;
      end_time: string | null;
      occurrences: string[];
      // HB-4a budget bridge: the routine's per-occurrence budget + its COA, carried through so a
      // routine tile's detail panel can show them (the row already holds both — full fetch above).
      // Real values only — null stays null (a routine with no budget/COA is truthfully empty).
      coa_code: string | null;
      budget_amount: number | null;
      // LINES-01: each active line with its own amount and account. The tile's
      // money is decided by routinePlanned() in the mapper, not here.
      // CAL-END (Alex, 2026-12-03): and its own clock and stored minutes — a routine with one line is drawn by its line's clock
      // and minutes, as the time sheet draws its row (the mapper, through the sheet's own END function, ledger.ts lengthEndOf).
      steps: { id: string; is_active: boolean; step_order: number; activity: string; time_of_day: string | null; duration_minutes: number | null; budget_amount: number | null; coa_code: string | null }[];
      // ONEOFF-01: the routine's place, so the occurrence pins on the day map;
      // and its cadence, so a one-off is not drawn with a recurrence glyph.
      location: string | null;
      latitude: number | null;
      longitude: number | null;
      cadence: CadenceGroup;
    };

    const out: RoutineWindowEntry[] = [];
    let totalOccurrences = 0;
    let truncated = false;

    for (const r of routines) {
      if (totalOccurrences >= MAX_OCCURRENCES) {
        truncated = true;
        break;
      }

      // Apply routine's own start_date/end_date bounds (mirroring
      // /api/operations/routines/today/route.ts:124-135). The bounds
      // columns are @db.Date — compare in the routine's local timezone
      // via formatLocalDate, not UTC, to avoid edge-of-day off-by-ones.
      const fromLocal = formatLocalDate(from, r.timezone);
      const toLocal = formatLocalDate(windowEnd, r.timezone);
      // PR-Routine-EndDate: the routine's calendar end date. Formatted in UTC because the
      // @db.Date column stores the intended date at UTC midnight (the same idiom the coarse
      // skip already used). Reused for BOTH the coarse skip and the per-occurrence clamp below.
      const endDateStr = r.end_date ? formatLocalDate(r.end_date, 'UTC') : null;
      if (r.start_date) {
        const startDateStr = formatLocalDate(r.start_date, 'UTC');
        if (startDateStr > toLocal) continue; // routine starts after window
      }
      if (endDateStr && endDateStr < fromLocal) continue; // routine ended before window

      let occurrences: Date[] = [];
      try {
        // ONEOFF-01: anchored on the routine's start_date — a one-off is one
        // occurrence on its date to this reader as to every other.
        occurrences = expandBetween(r.schedule_rrule, r.timezone, from, windowEnd, r.removed_days, scheduleAnchor(r.start_date)); // ROW-01 (2026-11-29): the days the plan does not happen — its removed_days, read with the row
      } catch (e) {
        // Skip malformed rrule rather than failing the whole request —
        // log so the gap is visible. Same idiom as /today endpoint.
        console.error(`[Hub Routines] RRULE expand failed for ${r.id}:`, e);
        continue;
      }

      // PR-Routine-EndDate: the RRULE carries no UNTIL, so expandBetween runs to windowEnd
      // regardless of the routine's end_date. Drop any occurrence whose LOCAL day (the day it
      // renders on — the SAME formatter the mapper uses to place the tile) is AFTER end_date.
      // Through end_date is inclusive (<=); a routine with no end_date keeps every occurrence.
      if (endDateStr) {
        occurrences = occurrences.filter(
          (occ) => formatLocalDate(occ, r.timezone) <= endDateStr
        );
      }

      // Cap per-routine if the global ceiling would be exceeded.
      const remaining = MAX_OCCURRENCES - totalOccurrences;
      const taken =
        occurrences.length > remaining ? occurrences.slice(0, remaining) : occurrences;
      if (occurrences.length > remaining) truncated = true;
      totalOccurrences += taken.length;

      if (taken.length === 0) continue;

      out.push({
        routine_id: r.id,
        name: r.name,
        entity_id: r.entity_id,
        timezone: r.timezone,
        start_time: r.start_time ? r.start_time.toISOString() : null,
        end_time: r.end_time ? r.end_time.toISOString() : null,
        occurrences: taken.map((d) => d.toISOString()),
        coa_code: r.coa_code,
        budget_amount: r.budget_amount != null ? Number(r.budget_amount) : null,
        steps: r.steps.map((st) => ({
          id: st.id,
          is_active: st.is_active,
          step_order: st.step_order,
          activity: st.activity,
          time_of_day: st.time_of_day ? st.time_of_day.toISOString() : null,
          duration_minutes: st.duration_minutes, // CAL-END (Alex, 2026-12-03): the line's stored minutes, a whole number or null as stored — what the sheet's END reads
          budget_amount: st.budget_amount != null ? Number(st.budget_amount) : null,
          coa_code: st.coa_code,
        })),
        location: r.location,
        latitude: r.latitude != null ? Number(r.latitude) : null,
        longitude: r.longitude != null ? Number(r.longitude) : null,
        cadence: classifyCadence(r.schedule_rrule),
      });
    }

    // CAL-02: the returned routines' books, then their charts — one read each for the
    // whole window, never per routine; the pure rule annotates every entry and line.
    const bookIds = [...new Set(out.map((e) => e.entity_id))];
    const books: TileBook[] = bookIds.length === 0 ? [] : await prisma.entities.findMany({
      where: { id: { in: bookIds }, userId: user.id },
      select: { id: true, entity_type: true },
    });
    const chartRows: { entity_id: string; code: string; name: string; account_type: string }[] = bookIds.length === 0 ? [] : await prisma.chart_of_accounts.findMany({
      where: { entity_id: { in: bookIds }, entity: { userId: user.id } },
      select: { entity_id: true, code: true, name: true, account_type: true },
    });
    const chartsByBook = new Map<string, WorkChart>();
    for (const row of chartRows) chartsByBook.set(row.entity_id, [...(chartsByBook.get(row.entity_id) ?? []), row]);

    return NextResponse.json({ routines: annotateWindow(out, books, chartsByBook), truncated });
  } catch (error) {
    return failClosedResponse('Hub Routines GET', 'Failed to load routines window', error);
  }
}
