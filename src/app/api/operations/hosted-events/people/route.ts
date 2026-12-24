/**
 * /api/operations/hosted-events/people — WHO IS GOING TO AN EVENT A TRIP PAGE HANDS (EVENTGUESTS-01, Alex, 2026-12-24).
 *
 * GET ?event=<id>, for anyone signed in — each check in this order:
 *   (a) THE CALLER FIRST: no verified email → 401 { error: 'Unauthorized' }.
 *   (b) their user row, by email, by equality → none: 404 { error: 'User not found' }.
 *   (c) the id an id (parseUuid.ts isValidUuid), a trip page hands the event, and it is ahead (eventPeopleRead.ts eventFaceOf) → else ONE
 *       404 { error: 'Not found' }, whichever it was; never a 403.
 *   (d) 200 { words, people, more } — the going line, the people drawn and how many more. Of each: the guest row's id, a first name with a
 *       last initial, its letter, and this app's address for the picture or null (eventPeople.ts EventPerson). Nobody who only asked, was
 *       declined or left; never an email, an account's id, or the address a picture is kept at. Never kept by a cache.
 *   (e) anything else → failClosedResponse: the raw error stays on the server.
 * Not public: src/middleware.ts turns a signed-out request away before this route. It writes nothing. No fetch, no paid call.
 */

import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { eventFaceOf } from '@/lib/operations/eventPeopleRead';
import { isValidUuid } from '@/lib/operations/parseUuid';

export async function GET(request: NextRequest) {
  try {
    // (a) The caller first. (b) Their user row.
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // (c) An event a trip page hands, still ahead — every other no is one 404.
    const eventId = request.nextUrl.searchParams.get('event');
    const face = isValidUuid(eventId) ? await eventFaceOf(eventId, new Date()) : null;
    if (face === null) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // (d) Who is going.
    return NextResponse.json(face, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return failClosedResponse('Hosted event people GET', 'Failed to read who is going', error);
  }
}
