/**
 * /api/operations/hosted-events/answers — WHO ANSWERED AN EVENT, FOR ITS HOST ALONE (EVENTGUESTS-01, Alex, 2026-12-24).
 *
 * GET ?event=<id> — each check in this order:
 *   (a) THE CALLER FIRST: no verified email → 401 { error: 'Unauthorized' }.
 *   (b) their user row, by email, by equality → none: 404 { error: 'User not found' }.
 *   (c) the id an id (parseUuid.ts isValidUuid) and the event the caller's own, read by its id AND its host (eventPeopleRead.ts
 *       eventAnswersOf) → else ONE 404 { error: 'Not found' }: an event of another host's is an event that is not there; never a 403.
 *   (d) 200 { guests } — everyone who answered, past or ahead: of each what a card is handed of a person (eventPeople.ts EventPerson), and
 *       how they stand. Never an email, an account's id, a note, or the address a picture is kept at. Never kept by a cache.
 *   (e) anything else → failClosedResponse: the raw error stays on the server.
 * Not public: src/middleware.ts turns a signed-out request away before this route. It writes nothing. No fetch, no paid call.
 */

import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { eventAnswersOf } from '@/lib/operations/eventPeopleRead';
import { isValidUuid } from '@/lib/operations/parseUuid';

export async function GET(request: NextRequest) {
  try {
    // (a) The caller first. (b) Their user row.
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // (c) An event of the caller's own — every other no is one 404.
    const eventId = request.nextUrl.searchParams.get('event');
    const guests = isValidUuid(eventId) ? await eventAnswersOf(eventId, user.id) : null;
    if (guests === null) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // (d) Everyone who answered.
    return NextResponse.json({ guests }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return failClosedResponse('Hosted event answers GET', 'Failed to read who answered', error);
  }
}
