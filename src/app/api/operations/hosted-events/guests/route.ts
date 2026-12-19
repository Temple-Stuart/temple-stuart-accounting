/**
 * /api/operations/hosted-events/guests — A GUEST'S OWN ANSWER TO AN EVENT A TRIP PAGE HANDS (HOST-05b, Alex, 2026-12-19).
 *
 * A signed-in person joins a hosted event, applies to it or leaves it, and reads their own answer back. The event is one a
 * trip page hands (src/lib/liveStopsLoad.ts loadLiveStops — the page's own kept read) and no other: a malformed id, an event
 * no trip page hands and an event cleared meanwhile all answer the same 404, never a 403. The caller writes their own guest
 * row alone (operations_event_guests, by its one-per-guest key) — never another's row, never the event. Every rule of a move
 * is src/lib/operations/hostedEvents.ts guestMoveOf; what this route asks besides is src/lib/operations/guestMoves.ts.
 *
 * WHO: any signed-in caller — the verified cookie, then their user row. No verified email is asked of the row: every way to
 * the signed cookie passes a verified email already — the password login refuses an account that never verified
 * (src/lib/auth/verification.ts loginDecision), the email link sets users.email_verified_at in the transaction that spends
 * it (src/lib/auth/prismaVerifyDb.ts), and a Google or GitHub sign-in sets it before its cookie
 * (src/lib/auth/nextAuthOptions.ts) — so a check on the row would refuse no one.
 *
 * GET ?event=<id> — the caller's own answer, each check in this order:
 *   (a) THE CALLER FIRST: no verified email → 401 { error: 'Unauthorized' }.
 *   (b) their user row, by email, case-insensitive, as the hosting route reads it → none: 404 { error: 'User not found' }.
 *   (c) the id an id (parseUuid.ts isValidUuid) → else 404 { error: 'Not found' }.
 *   (d) a trip page hands the event (guestMoves.ts eventHandedOf over the kept read's stops) → else the same 404.
 *   (e) the event's owner, and the caller's own guest row alone — by the one-per-guest key, the caller's id — its status
 *       proven (hostedEvents.ts hostedGuestOf); the event gone meanwhile → the same 404.
 *   (f) 200 { hosting, status } — whether the caller hosts the event, and the caller's own status, or null with no row.
 *       Nothing of another guest.
 *
 * POST { event, move, note? } — a move, each check in this order:
 *   (a), (b) the caller, as GET.
 *   (c) thirty moves per caller per hour (rateLimit, keyed by the caller's id — guestMoves.ts GUEST_MOVE_LIMIT), counted
 *       before the body is read: over it → 429 { error: 'Too many requests', message } with Retry-After.
 *   (d) the body: not JSON → 400 naming 'body'.
 *   (e) the body read (guestMoves.ts guestBodyOf): not an object → 400 naming 'body'; its event no id → the same 404; its
 *       move not one of the three → 400 naming 'move'.
 *   (f) a trip page hands the event (eventHandedOf) → else the same 404.
 *   (g) ONE transaction: the event's owner and plan read; the event's routine — its routine_id, or its line's routine —
 *       held for its owner first (routineCompletion.ts lockRoutine, the lock the hosting route takes), so a guest's move and
 *       the host's change never cross; the event re-read with its guests (gone meanwhile → the same 404); the move decided
 *       by the one rule (guestMoveOf — the host is no guest of their own event) → refused: 409 { error: 'Conflict', field:
 *       'move', message }; then the caller's own row upserted by the one-per-guest key — the event's id and the caller's —
 *       with guestWriteOf. Two first moves that race meet that key → 409.
 *   (h) audited AFTER the commit: operations_event_guest_set, the caller's row before (or none) → after.
 *   (i) 200 { status, event } — the caller's new status, and the event as hostedPublicOf says it, its counts fresh.
 *   (j) anything else → failClosedResponse: the raw error stays on the server.
 *
 * DECIDED (HOST-05b):
 *   · A guest's move clears decided_at: a host's answer stands for the application it answered.
 *   · The kept read is up to a minute old (liveStopsLoad.ts LIVE_STOPS_SECONDS): it decides only whether a trip page hands the
 *     event. Every rule of the move reads the event and its guests fresh, under the lock; the trip page's own counts catch up
 *     within the minute.
 *   · POST answers { status, event }; GET answers { hosting, status }.
 *   · The host is no guest of their own event: guestMoveOf refuses it, 409.
 * Not public: src/middleware.ts turns a signed-out request away before this route. No fetch, no paid call.
 */

import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { rateLimit, RateLimitError } from '@/lib/rateLimit';
import { loadLiveStops } from '@/lib/liveStopsLoad';
import { guestMoveOf, hostedEventOf, hostedEventRowOf, hostedGuestOf, hostedPublicOf, type GuestStatus, type HostedPublic } from '@/lib/operations/hostedEvents';
import { GUEST_MOVE_LIMIT, GUEST_MOVE_LIMIT_WORDS, GUEST_RACE_WORDS, GuestRefused, eventHandedOf, guestBodyOf, guestWriteOf } from '@/lib/operations/guestMoves';
import { isValidUuid } from '@/lib/operations/parseUuid';
import { lockRoutine } from '@/lib/operations/routineCompletion';
import { BODY_NOT_JSON_WORDS } from '@/lib/operations/stopRecord';

/** The caller's own row as the audit log keeps it: every column, each instant as ISO text — as the hosting route keeps a guest's. */
const guestRowOf = (g: { id: string; event_id: string; user_id: string; status: string; note: string | null; decided_at: Date | null; created_at: Date; updated_at: Date }) => ({
  id: g.id, event_id: g.event_id, user_id: g.user_id, status: g.status, note: g.note,
  decided_at: g.decided_at === null ? null : g.decided_at.toISOString(), created_at: g.created_at.toISOString(), updated_at: g.updated_at.toISOString(),
});
type GuestRow = ReturnType<typeof guestRowOf>;

export async function GET(request: NextRequest) {
  try {
    // (a) The caller first. (b) Their user row.
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // (c) The id an id. (d) A trip page hands the event.
    const eventId = request.nextUrl.searchParams.get('event');
    if (!isValidUuid(eventId)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (!eventHandedOf((await loadLiveStops()).stops, eventId)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // (e) The event's owner, and the caller's own row alone — by the one-per-guest key, the caller's id.
    const event = await prisma.operations_hosted_events.findFirst({ where: { id: eventId }, select: { user_id: true } });
    if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const own = await prisma.operations_event_guests.findUnique({ where: { event_id_user_id: { event_id: eventId, user_id: user.id } }, select: { id: true, user_id: true, status: true, note: true } });

    // (f) Whether the caller hosts it, and their own status — nothing of another guest.
    return NextResponse.json({ hosting: event.user_id === user.id, status: own === null ? null : hostedGuestOf(own).status });
  } catch (error) {
    return failClosedResponse('Hosted event guest GET', 'Failed to read your answer', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // (a) The caller first. (b) Their user row.
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // (c) Thirty moves per caller per hour, counted before the body is read.
    try {
      await rateLimit(`guest-move:${user.id}`, GUEST_MOVE_LIMIT);
    } catch (error) {
      if (error instanceof RateLimitError) return NextResponse.json({ error: 'Too many requests', message: GUEST_MOVE_LIMIT_WORDS }, { status: 429, headers: { 'Retry-After': String(error.retryAfterSeconds) } });
      throw error;
    }

    // (d) The body.
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return NextResponse.json({ error: 'Validation', field: 'body', message: BODY_NOT_JSON_WORDS }, { status: 400 });
    }

    // (e) The body, read — an event that is no id gets the same 404 as an event no page hands.
    const read = guestBodyOf(raw);
    if (!read.ok) return read.status === 404 ? NextResponse.json({ error: 'Not found' }, { status: 404 }) : NextResponse.json({ error: 'Validation', field: read.field, message: read.words }, { status: 400 });
    const { event: eventId, move, note } = read.body;

    // (f) A trip page hands the event.
    if (!eventHandedOf((await loadLiveStops()).stops, eventId)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const now = new Date();

    // (g) ONE transaction, the event's routine held for its owner first: the move decided over the event and its guests read fresh — then the caller's own row.
    let moved: { readonly before: GuestRow | null; readonly after: GuestRow; readonly status: GuestStatus; readonly event: HostedPublic } | null;
    try {
      moved = await prisma.$transaction(async (tx) => {
        const plan = await tx.operations_hosted_events.findFirst({ where: { id: eventId } });
        if (plan === null) return null;
        const owner = plan.user_id;
        const at = hostedEventRowOf(plan);
        let routineId: string;
        if (at.kind === 'routine_line') {
          const line = await tx.operations_routine_steps.findFirst({ where: { id: at.target_id }, select: { routine_id: true } });
          if (line === null) return null;
          routineId = line.routine_id;
        } else {
          routineId = at.target_id;
        }
        await lockRoutine(tx, routineId, owner);
        const held = await tx.operations_hosted_events.findFirst({ where: { id: eventId, user_id: owner }, include: { guests: true } });
        if (held === null) return null;
        const event = hostedEventOf(held);
        const result = guestMoveOf({ event, guests: held.guests.map(hostedGuestOf), hostId: owner, guestId: user.id, move, note, now });
        if (!result.ok) throw new GuestRefused(result.words);
        const own = held.guests.filter((g) => g.user_id === user.id);
        const before = own.length === 0 ? null : guestRowOf(own[0]);
        const write = guestWriteOf(result);
        const row = await tx.operations_event_guests.upsert({
          where: { event_id_user_id: { event_id: held.id, user_id: user.id } },
          create: { event_id: held.id, user_id: user.id, ...write },
          update: write,
        });
        const guests = [...held.guests.filter((g) => g.user_id !== user.id), row].map(hostedGuestOf);
        return { before, after: guestRowOf(row), status: hostedGuestOf(row).status, event: hostedPublicOf(event, guests, now) };
      });
    } catch (error) {
      if (error instanceof GuestRefused) return NextResponse.json({ error: 'Conflict', field: 'move', message: error.words }, { status: 409 });
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return NextResponse.json({ error: 'Conflict', field: 'move', message: GUEST_RACE_WORDS }, { status: 409 });
      }
      throw error;
    }
    if (moved === null) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const { before, after, status, event } = moved;

    // (h) Audited after the commit: the caller's row before (or none) → after.
    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'operations_event_guest_set', description: `A guest's ${move} on hosted event ${after.event_id}: ${before === null ? 'no answer' : before.status} → ${after.status}` },
      target: { table: 'operations_event_guests', id: after.id },
      payload: { before, after },
    });

    // (i) The caller's new status, and the event as anyone may be shown it, its counts fresh.
    return NextResponse.json({ status, event });
  } catch (error) {
    return failClosedResponse('Hosted event guest POST', 'Failed to save your answer', error);
  }
}
