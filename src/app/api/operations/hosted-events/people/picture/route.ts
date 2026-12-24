/**
 * /api/operations/hosted-events/people/picture — A GUEST'S PICTURE, THROUGH THIS APP (EVENTGUESTS-01, Alex, 2026-12-24).
 *
 * The address a picture is kept at — Google's or GitHub's, with that account's own path in it — never leaves the server: this route fetches
 * the picture itself and hands its bytes.
 *
 * GET ?guest=<the guest row's id>, for anyone signed in — each check in this order:
 *   (a) THE CALLER FIRST: no verified email → 401 { error: 'Unauthorized' }.
 *   (b) their user row, by email, by equality → none: 404 { error: 'User not found' }.
 *   (c) PICTURE_LIMIT pictures per caller (rateLimit, keyed by the caller's id), counted before the guest is read: over it → 429
 *       { error: 'Too many requests', message } with Retry-After.
 *   (d) the id an id (parseUuid.ts isValidUuid), and the picture the caller's to see (eventPeopleRead.ts guestPictureOf: the event's host; or
 *       anyone, while that guest is going, the event is ahead and a trip page hands it) → else ONE 404 { error: 'Not found' }; never a 403.
 *   (e) ONE fetch, of an address on one of PICTURE_HOSTS (eventPeople.ts pictureSourceOf): no redirect followed, no cookie sent, nothing
 *       kept, ended after PICTURE_WAIT_MS. Not OK, a type that is not one of PICTURE_TYPES, more than PICTURE_MAX_BYTES, or never reached →
 *       502 { error: 'No picture' }: the reason on the server's log, and NEVER the address.
 *   (f) 200, the bytes with their own type, never to be read as another — kept a day by the caller's own browser and by no shared cache.
 *   (g) anything else → failClosedResponse: the raw error stays on the server.
 * Not public: src/middleware.ts turns a signed-out request away before this route. It writes nothing but the limit's count. No paid call.
 */

import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { rateLimit, RateLimitError } from '@/lib/rateLimit';
import { PICTURE_LIMIT, PICTURE_LIMIT_WORDS, PICTURE_MAX_BYTES, PICTURE_TYPES, PICTURE_WAIT_MS } from '@/lib/operations/eventPeople';
import { guestPictureOf } from '@/lib/operations/eventPeopleRead';
import { isValidUuid } from '@/lib/operations/parseUuid';

/** A picture's bytes and their type — or why there is none, in words that never hold the address. */
type Fetched = { readonly bytes: Uint8Array<ArrayBuffer>; readonly type: string } | { readonly why: string };

/** The bytes of a body — or null once there are more than PICTURE_MAX_BYTES: the read stops there. */
async function bytesOf(body: ReadableStream<Uint8Array>): Promise<Uint8Array<ArrayBuffer> | null> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.byteLength;
    if (size > PICTURE_MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(read.value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, at);
    at += chunk.byteLength;
  }
  return bytes;
}

/** The ONE fetch of a picture. An error is said by its kind alone: its own words can hold the address. */
async function fetched(source: string): Promise<Fetched> {
  try {
    const res = await fetch(source, { redirect: 'error', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(PICTURE_WAIT_MS) });
    if (!res.ok || res.body === null) return { why: `its host answered ${res.status}` };
    const type = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    if (!PICTURE_TYPES.includes(type)) return { why: `its type is not one of ${PICTURE_TYPES.join(', ')}` };
    const bytes = await bytesOf(res.body);
    return bytes === null ? { why: `it is more than ${PICTURE_MAX_BYTES} bytes` } : { bytes, type };
  } catch (error) {
    return { why: `it was never reached, or not to its end (${error instanceof Error ? error.name : typeof error})` };
  }
}

export async function GET(request: NextRequest) {
  try {
    // (a) The caller first. (b) Their user row.
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // (c) The limit, counted before the guest is read.
    try {
      await rateLimit(`event-picture:${user.id}`, PICTURE_LIMIT);
    } catch (error) {
      if (error instanceof RateLimitError) return NextResponse.json({ error: 'Too many requests', message: PICTURE_LIMIT_WORDS }, { status: 429, headers: { 'Retry-After': String(error.retryAfterSeconds) } });
      throw error;
    }

    // (d) A picture the caller may see — every other no is one 404.
    const guestId = request.nextUrl.searchParams.get('guest');
    const source = isValidUuid(guestId) ? await guestPictureOf(guestId, user.id, new Date()) : null;
    if (source === null) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // (e) The one fetch.
    const picture = await fetched(source);
    if ('why' in picture) {
      console.error(`Hosted event picture GET: no picture for guest row ${guestId} — ${picture.why}`);
      return NextResponse.json({ error: 'No picture' }, { status: 502 });
    }

    // (f) Its bytes, with their own type.
    return new NextResponse(picture.bytes, { headers: { 'Content-Type': picture.type, 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' } });
  } catch (error) {
    return failClosedResponse('Hosted event picture GET', 'Failed to read the picture', error);
  }
}
