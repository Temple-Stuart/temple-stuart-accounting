/**
 * /api/operations/routines/[id]/upcoming
 *
 * GET — return the next N occurrences of this routine, expanded server-side.
 *       ?count=5 (default 5, max 30). Returns ISO strings in the routine's
 *       timezone-shifted UTC instants.
 *
 *       Used by Section E for forward-looking display. UI never expands
 *       RRULE itself — server is the single source of truth.
 */

import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { expandForward, scheduleAnchor } from '@/lib/operations/rruleHelpers';

/**
 * Format a Date as YYYY-MM-DD in a specific timezone. Used to compare an
 * expanded occurrence's local date against the routine's DATE-typed bounds.
 */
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { id } = await params;
    const routine = await prisma.operations_routines.findFirst({
      where: { id, user_id: user.id },
    });
    if (!routine) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const sp = request.nextUrl.searchParams;
    const countParam = sp.get('count');
    let count = countParam ? parseInt(countParam, 10) : 5;
    if (!Number.isInteger(count) || count < 1) count = 5;
    if (count > 30) count = 30;

    let upcoming: Date[] = [];
    try {
      upcoming = expandForward(routine.schedule_rrule, routine.timezone, new Date(), count, routine.removed_days, scheduleAnchor(routine.start_date)); // ROW-01 (2026-11-29): the plan's removed_days — none of them is upcoming
    } catch (e) {
      return failClosedResponse('Upcoming expand', 'Could not expand the schedule', e);
    }

    // Drop occurrences outside the routine's date bounds (when set).
    const filtered = upcoming.filter((d) => {
      const occDateStr = formatLocalDate(d, routine.timezone);
      if (routine.start_date) {
        const startStr = formatLocalDate(routine.start_date, 'UTC');
        if (occDateStr < startStr) return false;
      }
      if (routine.end_date) {
        const endStr = formatLocalDate(routine.end_date, 'UTC');
        if (occDateStr > endStr) return false;
      }
      return true;
    });

    return NextResponse.json({
      routine_id: routine.id,
      timezone: routine.timezone,
      occurrences: filtered.map((d) => d.toISOString()),
    });
  } catch (error) {
    return failClosedResponse('Upcoming GET', 'Failed to expand upcoming', error);
  }
}
