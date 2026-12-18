/**
 * /api/operations/hosted-events — a hosted event, set and cleared by its host (HOST-02, Alex, 2026-12-18).
 *
 * A row of the Time sheet happens at an occurrence, and its owner may open ONE occurrence of it to guests: a hosted
 * event (the storage: prisma/migrations/20261218120000_host_01_hosted_events). This route sets an event and clears one.
 * Every rule and every word it answers in is src/lib/operations/hostedEvents.ts; the Time sheet's four cells call it (ledgerWrites.ts) — HOST-03, 2026-12-18; no page called it until then.
 *
 * POST { kind, id, instant, mode, spots?, rsvp_by?, invite? } — each check, in this order:
 *   (a) THE CALLER FIRST: no verified email → 401 { error: 'Unauthorized' }; no user → 404 { error: 'User not found' }
 *       — before any other read.
 *   (b) the body: not JSON → 400 naming 'kind'.
 *   (c) the address (hostAddressOf — kind, id, instant): refused → 400 { error: 'Validation', field, message }.
 *   (d) an id that is no UUID → 404 { error: 'Not found' }.
 *   (e) the plan is the caller's — a line by its routine's user, a routine by its user; another user's plan and a
 *       missing one get the same 404. Then, each a 400 naming 'id': an archived line; a routine addressed while it has
 *       an active line (its lines are hosted, not it); an inactive routine.
 *   (f) the role: one outside the six is the database's error, thrown; an all-day routine → 400 naming 'id' — a charge
 *       on a date is not a stop.
 *   (g) the book: the routine's entity, read by its id AND the caller; none → the same 404; any book but a Personal
 *       one → 400 naming 'id'.
 *   (h) the instant is THE stop of that routine on its local day (routineDay — the stops POST's own question, in its
 *       words): else 400 naming 'instant'.
 *   (i) ONE transaction, the routine's row held first (lockRoutine): the caller's event at that plan and instant, with
 *       its guests; the body by the one rule (hostInput, the held event beside it) — refused → 400 with its field; the
 *       change by hostChangeOf (a mode is not changed over a guest who stands on the event; spots do not go below
 *       those going) — refused → 409 with its field; the same values again → nothing written; else the held row
 *       updated by its id, or a row created for the caller at the plan's two columns (stopRecord.ts planOf) and the
 *       instant. Two creates that race meet the table's unique index → 409 { error: 'Conflict', message }.
 *   (j) 201 { event, changed: true } (new) · 200 { event, changed: true } (changed) · 200 { event, changed: false }
 *       (the same values again — nothing written, nothing audited).
 *   (k) audited AFTER the commit, when something was written: operations_hosted_event_set, before → after.
 *
 * DELETE ?kind=&id=&instant= — the address in the query, as the plan-vendors DELETE reads its own:
 *   (a) the caller first, as above. (b) the address (hostAddressOf over the three). (c) an id that is no UUID → 404.
 *   (d) the plan is the caller's — else the same 404. NOTHING ELSE of the plan is asked: an event is cleared from a
 *       plan that has since gone inactive, and after its time has passed.
 *   (e) ONE transaction, the routine's row held: the caller's event at that address, with its guests — none → 404
 *       { error: 'Not found', message }; else deleted by its id (its guests go with it, by their foreign key).
 *   (f) 200 { cleared: true, event } — audited AFTER the commit: operations_hosted_event_cleared, the event before,
 *       and in its metadata the guests' rows that went with it.
 *
 * A failure answers failClosedResponse — the raw error stays on the server. The caller's own rows only: the verified
 * cookie, then the user, then every query by the caller — user_id on the event, the plan by its owner. Not public. No
 * fetch, no paid call.
 */

import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import {
  HOST_ALL_DAY_WORDS, HOST_LINES_WORDS, HOST_RACE_WORDS, HOST_WORDS, HostRefused, NO_EVENT_WORDS, hostAddressOf, hostChangeOf, hostInput, hostPersonalWords, hostedEventOf, hostedEventRowOf, hostedGuestOf,
  type HostedEventRow,
} from '@/lib/operations/hostedEvents';
import { BOOK_WORDS } from '@/lib/operations/ledger';
import { isValidUuid } from '@/lib/operations/parseUuid';
import { lockRoutine } from '@/lib/operations/routineCompletion';
import { routineDay } from '@/lib/operations/routineDay';
import { ARCHIVED_LINE_WORDS, BODY_NOT_JSON_WORDS, INACTIVE_ROUTINE_WORDS, noStopWords, planOf, refusedWords } from '@/lib/operations/stopRecord';
import { isStop, isStopRole } from '@/lib/operations/stopRole';
import { instantToZoned } from '@/lib/time';

/** The entity type of a Personal book — typed against BOOK_WORDS' own keys, so the two cannot drift apart (as src/app/api/income/route.ts names it). */
const PERSONAL_BOOK: keyof typeof BOOK_WORDS = 'personal';

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** A guest's row as the audit log keeps it when its event is cleared: every column, each instant as ISO text. */
const guestRowOf = (g: { id: string; event_id: string; user_id: string; status: string; note: string | null; decided_at: Date | null; created_at: Date; updated_at: Date }) => ({
  id: g.id, event_id: g.event_id, user_id: g.user_id, status: g.status, note: g.note,
  decided_at: g.decided_at === null ? null : g.decided_at.toISOString(), created_at: g.created_at.toISOString(), updated_at: g.updated_at.toISOString(),
});

export async function POST(request: NextRequest) {
  try {
    // (a) The caller first.
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // (b) The body.
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return NextResponse.json({ error: 'Validation', field: 'kind', message: BODY_NOT_JSON_WORDS }, { status: 400 });
    }
    const now = new Date();

    // (c) The address. (d) Nothing reaches Prisma malformed.
    const address = hostAddressOf(raw);
    if (!address.ok) return NextResponse.json({ error: 'Validation', field: address.field, message: address.message }, { status: 400 });
    if (!isValidUuid(address.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // (e) The plan is the caller's — another user's and a missing one get the same 404.
    let routine: { id: string; name: string; timezone: string; schedule_rrule: string; start_date: Date | null; end_date: Date | null; removed_days: Date[]; is_active: boolean; role: string; entity_id: string };
    if (address.kind === 'routine_line') {
      const step = await prisma.operations_routine_steps.findFirst({
        where: { id: address.id, routine: { user_id: user.id } },
        select: { id: true, is_active: true, routine: { select: { id: true, name: true, timezone: true, schedule_rrule: true, start_date: true, end_date: true, removed_days: true, is_active: true, role: true, entity_id: true } } },
      });
      if (!step) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      if (!step.is_active) return NextResponse.json({ error: 'Validation', field: 'id', message: ARCHIVED_LINE_WORDS }, { status: 400 });
      routine = step.routine;
    } else {
      const r = await prisma.operations_routines.findFirst({
        where: { id: address.id, user_id: user.id },
        select: { id: true, name: true, timezone: true, schedule_rrule: true, start_date: true, end_date: true, removed_days: true, is_active: true, role: true, entity_id: true, steps: { where: { is_active: true }, select: { id: true }, take: 1 } },
      });
      if (!r) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      if (r.steps.length > 0) return NextResponse.json({ error: 'Validation', field: 'id', message: HOST_LINES_WORDS }, { status: 400 });
      routine = r;
    }
    if (!routine.is_active) return NextResponse.json({ error: 'Validation', field: 'id', message: INACTIVE_ROUTINE_WORDS }, { status: 400 });

    // (f) The role — an all-day routine is a charge on a date, not a stop.
    if (!isStopRole(routine.role)) throw new Error(`hosted-events POST: routine ${routine.id} carries role ${JSON.stringify(routine.role)} — not one of the six`);
    if (!isStop(routine.role)) return NextResponse.json({ error: 'Validation', field: 'id', message: HOST_ALL_DAY_WORDS }, { status: 400 });

    // (g) The book — the routine's entity, by its id AND the caller; a Personal one alone.
    const book = await prisma.entities.findFirst({ where: { id: routine.entity_id, userId: user.id }, select: { entity_type: true } });
    if (!book) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (book.entity_type !== PERSONAL_BOOK) return NextResponse.json({ error: 'Validation', field: 'id', message: hostPersonalWords(BOOK_WORDS.personal) }, { status: 400 });

    // (h) The instant is THE stop of that routine on its local day — the stops POST's own question, in its words.
    const instant = address.instant.toISOString();
    let localDay: string;
    try {
      localDay = instantToZoned(address.instant, routine.timezone).date;
    } catch (error) {
      return NextResponse.json({ error: 'Validation', field: 'instant', message: refusedWords('timezone not recognised', `${JSON.stringify(routine.timezone)}: ${messageOf(error)}`) }, { status: 400 });
    }
    const that = routineDay(routine, localDay, now);
    if (that.kind === 'refused') return NextResponse.json({ error: 'Validation', field: 'instant', message: refusedWords(that.reason, that.detail) }, { status: 400 });
    if (that.kind === 'none') return NextResponse.json({ error: 'Validation', field: 'instant', message: noStopWords(instant, localDay, null) }, { status: 400 });
    if (that.expectedAt.getTime() !== address.instant.getTime()) {
      return NextResponse.json({ error: 'Validation', field: 'instant', message: noStopWords(instant, localDay, that.expectedAt.toISOString()) }, { status: 400 });
    }

    // (i) ONE transaction, the routine's row held first: the held event, the one rule, the change — then the write.
    const plan = planOf(address.kind, address.id);
    let written: { readonly same: HostedEventRow } | { readonly before: HostedEventRow | null; readonly after: HostedEventRow };
    try {
      written = await prisma.$transaction(async (tx) => {
        await lockRoutine(tx, routine.id, user.id);
        const held = await tx.operations_hosted_events.findFirst({ where: { user_id: user.id, routine_id: plan.routine_id, step_id: plan.step_id, occurrence_at: address.instant }, include: { guests: true } });
        const heldEvent = held === null ? null : hostedEventOf(held);
        const read = hostInput(raw, now, heldEvent);
        if (!read.ok) throw new HostRefused(400, read.field, read.message);
        const v = read.value;
        const change = hostChangeOf(heldEvent, held === null ? [] : held.guests.map(hostedGuestOf), v);
        if (!change.ok) throw new HostRefused(409, change.field, change.words);
        const before = held === null ? null : hostedEventRowOf(held);
        if (before !== null && !change.changed) return { same: before };
        const data = { mode: v.mode, spots: v.spots, rsvp_by: v.rsvpBy, invite: v.invite };
        const after = hostedEventRowOf(held !== null
          ? await tx.operations_hosted_events.update({ where: { id: held.id, user_id: user.id }, data })
          : await tx.operations_hosted_events.create({ data: { user_id: user.id, routine_id: plan.routine_id, step_id: plan.step_id, occurrence_at: address.instant, ...data } }));
        return { before, after };
      });
    } catch (error) {
      if (error instanceof HostRefused) return NextResponse.json({ error: error.status === 409 ? 'Conflict' : 'Validation', field: error.field, message: error.words }, { status: error.status });
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return NextResponse.json({ error: 'Conflict', message: HOST_RACE_WORDS(instant) }, { status: 409 });
      }
      throw error;
    }

    // (j) The same values again: nothing written, nothing audited.
    if ('same' in written) return NextResponse.json({ event: written.same, changed: false });
    const { before, after } = written;

    // (k) Audited after the commit.
    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'operations_hosted_event_set', description: `${before === null ? 'Set' : 'Changed'} a hosted event: ${routine.name}, ${after.kind} ${after.target_id} at ${after.occurrence_at} — ${HOST_WORDS[after.mode]}` },
      target: { table: 'operations_hosted_events', id: after.id },
      payload: { before, after },
    });

    return NextResponse.json({ event: after, changed: true }, { status: before === null ? 201 : 200 });
  } catch (error) {
    return failClosedResponse('Hosted event POST', 'Failed to save the hosted event', error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // (a) The caller first.
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // (b) The address, in the query. (c) Nothing reaches Prisma malformed.
    const q = request.nextUrl.searchParams;
    const address = hostAddressOf({ kind: q.get('kind'), id: q.get('id'), instant: q.get('instant') });
    if (!address.ok) return NextResponse.json({ error: 'Validation', field: address.field, message: address.message }, { status: 400 });
    if (!isValidUuid(address.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // (d) The plan is the caller's — and nothing else of it is asked: an event is cleared from a plan that has gone inactive, and after its time.
    let routine: { id: string; name: string };
    if (address.kind === 'routine_line') {
      const step = await prisma.operations_routine_steps.findFirst({ where: { id: address.id, routine: { user_id: user.id } }, select: { routine: { select: { id: true, name: true } } } });
      if (!step) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      routine = step.routine;
    } else {
      const r = await prisma.operations_routines.findFirst({ where: { id: address.id, user_id: user.id }, select: { id: true, name: true } });
      if (!r) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      routine = r;
    }

    // (e) ONE transaction, the routine's row held: the caller's event at that address — gone with its guests, by their foreign key.
    const plan = planOf(address.kind, address.id);
    const cleared = await prisma.$transaction(async (tx) => {
      await lockRoutine(tx, routine.id, user.id);
      const held = await tx.operations_hosted_events.findFirst({ where: { user_id: user.id, routine_id: plan.routine_id, step_id: plan.step_id, occurrence_at: address.instant }, include: { guests: true } });
      if (held === null) return null;
      const event = hostedEventRowOf(held);
      await tx.operations_hosted_events.delete({ where: { id: held.id, user_id: user.id } });
      return { event, guests: held.guests.map(guestRowOf) };
    });
    if (cleared === null) return NextResponse.json({ error: 'Not found', message: NO_EVENT_WORDS }, { status: 404 });
    const { event, guests } = cleared;

    // (f) Audited after the commit: the event, and the guests' rows that went with it.
    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'operations_hosted_event_cleared', description: `Cleared a hosted event: ${routine.name}, ${event.kind} ${event.target_id} at ${event.occurrence_at} — was ${HOST_WORDS[event.mode]}, with ${guests.length} guest ${guests.length === 1 ? 'row' : 'rows'}` },
      target: { table: 'operations_hosted_events', id: event.id },
      payload: { before: event, after: null, metadata: { guests } },
    });

    return NextResponse.json({ cleared: true, event });
  } catch (error) {
    return failClosedResponse('Hosted event DELETE', 'Failed to clear the hosted event', error);
  }
}
