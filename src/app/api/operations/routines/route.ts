/**
 * /api/operations/routines
 *
 * GET — list user's routines, optionally filtered by ?entity_id and ?is_active.
 *       No audit (read-only). Sorted by next_due_at ASC NULLS LAST then name.
 *
 * POST — create a routine. Validates structured form fields, compiles to RRULE
 *        via compileFormToRRule, stores. Computes initial next_due_at via
 *        expandForward. Audits operations_routine_created.
 *
 *        Server-side note: schedule_rrule is computed from the form, never
 *        accepted as a string from the client. This guarantees every routine
 *        in the DB has a parseable, validated RRULE.
 *
 *        ONEOFF-01 — a one-off is a routine that happens once, authored here
 *        like everything else. Cadence 'once' compiles to FREQ=DAILY;COUNT=1,
 *        anchored on the routine's start_date (rruleHelpers.ts scheduleAnchor),
 *        so it expands to exactly one occurrence through the same expansion as
 *        every other cadence. Its end is its day — or a later one (SHEET-02).
 *        The routine may be created WITH its lines (LINES-01 steps — activity,
 *        amount, account each) and WITH its place (location + a coordinate
 *        pair, found through GEO-01's one-press lookup, now on Tasks), all in
 *        one transaction. Nothing is defaulted: a blank amount is null, half a
 *        coordinate pair is refused, and a one-off with no date is refused.
 *
 *        ROUTINE-02a (Alex, 2026-10-18): the zone is one of Intl's own names
 *        (rruleHelpers.ts TIME_ZONES), matched without case and stored in the
 *        list's spelling — anything else is refused by name. The first
 *        next_due_at is bounded by the end_date, so a routine created already
 *        past its end has none.
 *
 *        ROUTINE-02b (Alex, 2026-10-18): ONE TIME. The start time is required
 *        and IS the routine's clock — the compile derives BYHOUR/BYMINUTE from
 *        it and refuses a byhour/byminute or a custom rule that disagrees, by
 *        name. The end time is the window, required with the start time — but
 *        for a one-off, whose window is its day (ONEOFF-01) and whose ledger
 *        "+ expense" names one time.
 *
 *        ALLDAY-01 (Alex, 2026-10-19): AN ALL-DAY ROUTINE HAS A DATE, NOT A
 *        CLOCK. When the role is all_day (a subscription, a membership, a bill —
 *        a charge on a date) no time is asked: the role is read first, the rule
 *        the PATCH shares (rruleHelpers.ts allDayTimeInput) refuses a start or
 *        end time sent for it by name, the compile derives the rule's clock as
 *        ALL_DAY_CLOCK (00:00 in the routine's zone) and the window is stored
 *        null. Every other role keeps ROUTINE-02b's rule.
 */

import { NextRequest, NextResponse } from 'next/server';
import { roleInput } from '@/lib/operations/stopRole';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { COVERS_BOTH_WORDS, COVERS_ONE_OFF_WORDS, COVERS_ORDER_WORDS, EMPTY_WINDOW_WORDS, END_TIME_REQUIRED_WORDS, START_TIME_REQUIRED_WORDS, allDayTimeInput, canonicalZone, compileFormToRRule, expandForward, isOnceRRule, scheduleAnchor, zoneNotListedWords } from '@/lib/operations/rruleHelpers';
import { parseLinesInput, parsePlaceInput } from '@/lib/operations/routineInput'; import { readLocationClass } from '@/lib/operations/locationClass'; import { readPlace } from '@/lib/operations/stay'; // COALEVELS-01 (2026-11-27): the Location's rule — imported on this line so no line the registry cites above it moves · ROWPLACE-01 (2026-11-30): and the one place rule, on it too
import { carriesPlanMoney, planMoney, type PlanBook, type PlanMoney } from '@/lib/operations/planMoney';
import { loadPlanBook } from '@/lib/operations/loadPlanBook';
import type { RoutineForm } from '@/components/workbench/operations/routines/types';
import { parseTimeOrNull } from '@/lib/operations/parseTime';

/**
 * Parse an optional YYYY-MM-DD date-bound value. Empty/null/undefined → null
 * (unset). Returns a 400 NextResponse in `error` on malformed input.
 */
function parseDateOrNull(
  v: unknown,
  field: string
): { value: Date | null; error: NextResponse | null } {
  if (v === null || v === undefined || v === '') return { value: null, error: null };
  if (typeof v !== 'string') {
    return {
      value: null,
      error: NextResponse.json(
        { error: 'Validation', field, message: 'must be string YYYY-MM-DD or null' },
        { status: 400 }
      ),
    };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    return {
      value: null,
      error: NextResponse.json(
        { error: 'Validation', field, message: 'must match YYYY-MM-DD' },
        { status: 400 }
      ),
    };
  }
  const d = new Date(`${v}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) {
    return {
      value: null,
      error: NextResponse.json(
        { error: 'Validation', field, message: 'invalid date' },
        { status: 400 }
      ),
    };
  }
  return { value: d, error: null };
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
    const entityId = sp.get('entity_id');
    const isActiveParam = sp.get('is_active');

    const where: Prisma.operations_routinesWhereInput = { user_id: user.id };
    if (entityId) where.entity_id = entityId;
    if (isActiveParam === 'true') where.is_active = true;
    if (isActiveParam === 'false') where.is_active = false;

    const routines = await prisma.operations_routines.findMany({
      where,
      orderBy: [
        { next_due_at: { sort: 'asc', nulls: 'last' } },
        { name: 'asc' },
      ],
      include: {
        steps: {
          // OPS-CE-1: only active steps; archived (soft-deleted) steps stay in
          // the DB (with their scene-row + takes) but are hidden from the list.
          where: { is_active: true },
          orderBy: { step_order: 'asc' },
          include: { content_scene: true },
        },
        content_scene_group: true,
      },
    });

    return NextResponse.json({ routines });
  } catch (error) {
    return failClosedResponse('Routines GET', 'Failed to load routines', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
    });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const body = (await request.json()) as Partial<RoutineForm>;

    const requireString = (v: unknown, field: string, max?: number): string | NextResponse => {
      if (typeof v !== 'string' || v.trim().length === 0) {
        return NextResponse.json(
          { error: 'Validation', field, message: `${field} is required` },
          { status: 400 }
        );
      }
      const trimmed = v.trim();
      if (max && trimmed.length > max) {
        return NextResponse.json(
          { error: 'Validation', field, message: `${field} exceeds ${max} characters` },
          { status: 400 }
        );
      }
      return trimmed;
    };

    const name = requireString(body.name, 'name', 200);
    if (name instanceof NextResponse) return name;

    if (typeof body.entity_id !== 'string' || body.entity_id.trim().length === 0) {
      return NextResponse.json(
        { error: 'Validation', field: 'entity_id', message: 'required' },
        { status: 400 }
      );
    }
    const entityId = body.entity_id.trim();

    // Verify entity belongs to user. Note: entities table uses camelCase
    // userId column (not user_id) — codebase convention precedent set by
    // src/app/api/operations/projects/route.ts.
    const entity = await prisma.entities.findFirst({
      where: { id: entityId, userId: user.id },
    });
    if (!entity) {
      return NextResponse.json(
        { error: 'Validation', field: 'entity_id', message: 'entity not found or not owned by user' },
        { status: 404 }
      );
    }

    // ROUTINE-02a: one of Intl's zone names, matched without case, stored as the list spells it; else refused by name.
    const timezone = canonicalZone(body.timezone);
    if (timezone === null) {
      return NextResponse.json(
        { error: 'Validation', field: 'timezone', message: zoneNotListedWords(body.timezone) },
        { status: 400 }
      );
    }

    const startResult = parseDateOrNull(body.start_date, 'start_date');
    if (startResult.error) return startResult.error;
    const endResult = parseDateOrNull(body.end_date, 'end_date');
    if (endResult.error) return endResult.error;

    if (startResult.value && endResult.value && startResult.value > endResult.value) {
      return NextResponse.json(
        { error: 'Validation', field: 'end_date', message: 'end_date must be on or after start_date' },
        { status: 400 }
      );
    }
    // SHEET-03 (Alex, 2026-11-29 — HARD GATE 2): a booking's days — covers_from and covers_to, each a day or null as end_date is read; both or neither;
    // covers_to after covers_from (operations_routines_covers_check); a one-off's alone, refused below once the cadence is compiled.
    const coversFromResult = parseDateOrNull(body.covers_from, 'covers_from');
    if (coversFromResult.error) return coversFromResult.error;
    const coversToResult = parseDateOrNull(body.covers_to, 'covers_to');
    if (coversToResult.error) return coversToResult.error;
    if ((coversFromResult.value === null) !== (coversToResult.value === null)) {
      return NextResponse.json({ error: 'Validation', field: coversFromResult.value === null ? 'covers_from' : 'covers_to', message: COVERS_BOTH_WORDS }, { status: 400 });
    }
    if (coversFromResult.value && coversToResult.value && coversToResult.value <= coversFromResult.value) {
      return NextResponse.json({ error: 'Validation', field: 'covers_to', message: COVERS_ORDER_WORDS }, { status: 400 });
    }

    // ROLE-01: what kind of stop this routine is — absent → 'none'; anything else by name.
    // ALLDAY-01: read before the times — the role decides whether a time is asked at all.
    const role = roleInput(body.role);
    if (!role.ok) return NextResponse.json({ error: 'Validation', field: role.field, message: role.message }, { status: 400 });

    // ALLDAY-01 (Alex, 2026-10-19): an all-day routine sends no time — its clock is ALL_DAY_CLOCK and its
    // window null (rruleHelpers.ts allDayTimeInput, the one rule the PATCH shares); a time sent for it is
    // refused by name. A timed routine's start time is its clock (ROUTINE-02b), read below as before.
    const allDay = allDayTimeInput(role.role, body);
    if (!allDay.ok) return NextResponse.json({ error: 'Validation', field: allDay.field, message: allDay.message }, { status: 400 });

    const startTimeResult = allDay.allDay ? { value: null, error: null } : parseTimeOrNull(body.start_time, 'start_time');
    if (startTimeResult.error) return startTimeResult.error;
    // ROUTINE-02b: the start time is the routine's time — required. ALLDAY-01: not of an all-day routine, which has none.
    if (!allDay.allDay && startTimeResult.value === null) {
      return NextResponse.json({ error: 'Validation', field: 'start_time', message: START_TIME_REQUIRED_WORDS }, { status: 400 });
    }
    const endTimeResult = allDay.allDay ? { value: null, error: null } : parseTimeOrNull(body.end_time, 'end_time');
    if (endTimeResult.error) return endTimeResult.error;

    // MOVE-01 (Alex, 2026-10-19): the window may cross midnight — an end before the
    // start ends the next day. Only an EMPTY window is refused. The pair is read as a
    // length since WORK-03b (2026-10-26): a stepless routine's planned minutes are
    // end − start, an end before the start ending the next day (supersession.ts
    // plannedMinutesOf — SUPERSEDE-01a, 2026-11-07 — the day card's stop, the work block, the ledger's PLANNED
    // MIN); the hub grid still draws such a window as its flagged marker (extent.ts).
    // COCKPIT-PERF-01 (2026-10-27): "nothing reads the pair as a duration" stood here.
    if (
      startTimeResult.value &&
      endTimeResult.value &&
      startTimeResult.value.getTime() === endTimeResult.value.getTime()
    ) {
      return NextResponse.json(
        { error: 'Validation', field: 'end_time', message: EMPTY_WINDOW_WORDS },
        { status: 400 }
      );
    }

    let schedule_rrule: string;
    try {
      // ALLDAY-01: the compile sees ALL_DAY_CLOCK's words as an all-day routine's start time — the clock it derives.
      schedule_rrule = compileFormToRRule(allDay.allDay ? ({ ...body, start_time: allDay.start_time } as RoutineForm) : (body as RoutineForm));
    } catch (e) {
      return NextResponse.json(
        {
          error: 'Validation',
          field: 'schedule_rrule',
          message: e instanceof Error ? e.message : 'invalid cadence configuration',
        },
        { status: 400 }
      );
    }

    // ONEOFF-01: a one-off is one occurrence on its date. The compile already refused a once without a start_date. SHEET-02 (Alex, 2026-11-29 — HARD GATE 1):
    // it may end on a later day — a flight that lands the next day, a stay for a month; its one occurrence is still its start, and its
    // window runs to end_date at end_time. An empty end date is still its start day; an end before its start is refused above (the order rule).
    const once = isOnceRRule(schedule_rrule);
    // SHEET-03 (2026-11-29): a booking's days are a one-off's.
    if (!once && coversFromResult.value !== null) {
      return NextResponse.json({ error: 'Validation', field: 'covers_from', message: COVERS_ONE_OFF_WORDS }, { status: 400 });
    }
    // ROUTINE-02b: the end time is the window, required with the start time — a one-off's window is its day.
    // ALLDAY-01: an all-day routine has no window.
    if (!once && !allDay.allDay && endTimeResult.value === null) {
      return NextResponse.json({ error: 'Validation', field: 'end_time', message: END_TIME_REQUIRED_WORDS }, { status: 400 });
    }
    let endDate = endResult.value;
    if (once) {
      if (!startResult.value) {
        return NextResponse.json(
          { error: 'Validation', field: 'start_date', message: 'a one-off needs its date' },
          { status: 400 }
        );
      }
      // SHEET-02 (2026-11-29): a later end stands as sent — "a one-off ends on the day it happens — leave end_date empty or equal to start_date" was refused here until then.
      endDate = endResult.value ?? startResult.value;
    }

    // ONEOFF-01: the routine's place. Location text saves on its own; the
    // coordinate pair is all-or-nothing and in range (routineInput.ts).
    const place = parsePlaceInput({ location: body.location, latitude: body.latitude, longitude: body.longitude });
    if ('error' in place) {
      return NextResponse.json({ error: 'Validation', ...place.error }, { status: 400 });
    }

    // COALEVELS-01 (Alex, 2026-11-27): the stop's Location — travel, homebase, or not said (null). Not the place above, which
    // is the venue. A word that is neither is refused in the rule's own words (locationClass.ts readLocationClass).
    const locationClass = readLocationClass(body.location_class);
    if (!locationClass.ok) {
      return NextResponse.json({ error: 'Validation', field: 'location_class', message: locationClass.words }, { status: 400 });
    }
    // ROWPLACE-01 (Alex, 2026-11-30): the row's CITY · REGION · COUNTRY — one string, as a stay's place is written — read by the one place rule
    // (stay.ts readPlace): absent, null or blank → none; its control characters and its length refused in a stay's own words. NOT `place` above —
    // ONEOFF-01's venue (location text and coordinates) — nor the Location: this one is named rowPlace so the two never read alike.
    const rowPlace = readPlace(body.place);
    if (!rowPlace.ok) {
      return NextResponse.json({ error: 'Validation', field: 'place', message: rowPlace.message }, { status: 400 });
    }

    // ONEOFF-01: the lines the routine is created with — each an activity with
    // its own amount and account, validated by the one leaf the step writers use.
    const lines = parseLinesInput(body.lines);
    if ('error' in lines) {
      return NextResponse.json({ error: 'Validation', ...lines.error }, { status: 400 });
    }
    if (once && lines.value.length === 0) {
      return NextResponse.json(
        { error: 'Validation', field: 'lines', message: 'a one-off is made of lines — give it at least one, the thing itself, with or without an amount' },
        { status: 400 }
      );
    }

    const failThreshold = parseInt(body.fail_threshold_minutes ?? '0', 10);
    if (!Number.isInteger(failThreshold) || failThreshold < 0) {
      return NextResponse.json(
        { error: 'Validation', field: 'fail_threshold_minutes', message: 'must be a non-negative integer' },
        { status: 400 }
      );
    }

    const description = typeof body.description === 'string' && body.description.trim().length > 0
      ? body.description.trim()
      : null;
    const idealTimeLabel = typeof body.ideal_time_label === 'string' && body.ideal_time_label.trim().length > 0
      ? body.ideal_time_label.trim()
      : null;
    // INTAKE-01: the routine's money and every line's, by the one rule (planMoney.ts),
    // against the routine's book — read once, and only when any of them carries money.
    // Absent/empty → null (no budget, never 0); a refusal is a 400 naming the field.
    const routineSent = { amount: body.budget_amount, account: body.coa_code };
    const lineSent = lines.value.map((l) => ({ amount: l.budget_amount, account: l.coa_code }));
    let book: PlanBook | null = null;
    if (carriesPlanMoney(routineSent) || lineSent.some(carriesPlanMoney)) {
      book = await loadPlanBook(prisma, user.id, entityId);
      if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const routineMoney = planMoney(routineSent, book, 'routine', { amount: 'budget_amount', account: 'coa_code' });
    if ('error' in routineMoney) return NextResponse.json({ error: 'Validation', ...routineMoney.error }, { status: 400 });
    const lineMoney: PlanMoney[] = [];
    for (let i = 0; i < lineSent.length; i += 1) {
      const m = planMoney(lineSent[i], book, 'line', { amount: `lines[${i}].budget_amount`, account: `lines[${i}].coa_code` }); // PASTE-03 (2026-11-28): a LINE's own column — its account may stand with no amount ('routine' until then)
      if ('error' in m) return NextResponse.json({ error: 'Validation', ...m.error }, { status: 400 });
      lineMoney.push(m.value);
    }

    // Compute initial next_due_at. ONEOFF-01: anchored on the routine's
    // start_date, the one mechanism every expansion of it shares. ROUTINE-02a:
    // bounded by its end_date — none when nothing remains before the end.
    let nextDueAt: Date | null = null;
    try {
      const upcoming = expandForward(schedule_rrule, timezone, new Date(), 1, [], scheduleAnchor(startResult.value), endDate); // ROW-01 (2026-11-29): a new plan skips no day — its removed_days are none
      nextDueAt = upcoming[0] ?? null;
    } catch (e) {
      console.error('[Routines POST] next_due_at compute failed', e);
    }

    // Pre-emptive uniqueness check on (user_id, name).
    const existing = await prisma.operations_routines.findFirst({
      where: { user_id: user.id, name },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'Duplicate', field: 'name', message: 'a routine with this name already exists' },
        { status: 409 }
      );
    }

    // ONEOFF-01: the routine and its lines land together or not at all.
    const routine = await prisma.$transaction(async (tx) => {
      const created = await tx.operations_routines.create({
        data: {
          user_id: user.id,
          entity_id: entityId,
          name,
          description,
          schedule_rrule,
          timezone,
          ideal_time_label: idealTimeLabel,
          fail_threshold_minutes: failThreshold,
          role: role.role,
          start_date: startResult.value,
          end_date: endDate,
          covers_from: coversFromResult.value, covers_to: coversToResult.value, // SHEET-03 (2026-11-29): a booking's days, or none
          start_time: startTimeResult.value,
          end_time: endTimeResult.value,
          is_active: body.is_active !== false,
          next_due_at: nextDueAt,
          // HB-4a: nullable money fields — null when unset (no fake 0 / no default COA).
          // INTAKE-01: as the rule read them — the account is the chart row's code as saved.
          budget_amount: routineMoney.value.amount,
          coa_code: routineMoney.value.coaCode,
          // ONEOFF-01: the place, or nulls. Never 0,0.
          location: place.value.location,
          latitude: place.value.latitude,
          longitude: place.value.longitude,
          // COALEVELS-01: the stop's Location, or null — not said.
          location_class: locationClass.value,
          // ROWPLACE-01 (2026-11-30): the row's own CITY · REGION · COUNTRY, or null — none.
          place: rowPlace.place,
          created_by: userEmail,
        },
      });
      if (lines.value.length > 0) {
        await tx.operations_routine_steps.createMany({
          data: lines.value.map((l, i) => ({
            routine_id: created.id,
            user_id: user.id,
            entity_id: entityId,
            step_order: i,
            activity: l.activity,
            budget_amount: lineMoney[i].amount,
            coa_code: lineMoney[i].coaCode,
            items: l.items, // ITEMS-01 (Alex, 2026-12-01): the line's own ITEMS, read by parseLineInput (the planned-items rule) — or none
            created_by: userEmail,
          })),
        });
      }
      return created;
    });

    await writeAuditLog({
      actor: {
        user_id: user.id,
        email: userEmail,
        type: 'human_user',
      },
      action: {
        type: 'operations_routine_created',
        description: `Created routine "${name}"`,
      },
      target: {
        table: 'operations_routines',
        id: routine.id,
      },
      payload: {
        after: routine,
        metadata: {
          entity_id: entityId,
          schedule_rrule,
          timezone,
          // ONEOFF-01: what was authored with it.
          once,
          lines: lines.value.length,
          // ALLDAY-01: a charge on a date — no time asked, the clock derived.
          all_day: allDay.allDay,
        },
      },
    });

    return NextResponse.json({ routine, lines: lines.value.length, isCreate: true }, { status: 201 });
  } catch (error) {
    return failClosedResponse('Routines POST', 'Failed to create routine', error);
  }
}
