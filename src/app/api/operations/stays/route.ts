/**
 * /api/operations/stays — the caller's stays (STAY-01, 2026-10-12).
 *
 * GET  ?day=YYYY-MM-DD (optional) → { stays, covering }: every stay of the
 *      caller, first day first, each as { id, place, starts_on, ends_on } with
 *      both days 'YYYY-MM-DD'; and the one covering `day` (null when none, or
 *      when no day was asked). A day that is not a day is a 400 naming the field.
 * POST { place, starts_on, ends_on } → 201 { stay }: a new stay, read by the one
 *      rule (src/lib/operations/stay.ts stayInput — a 400 names the first bad
 *      field); a stay that meets another of the caller's is refused by name, 409,
 *      before any write; the migration's trigger (STAY_OVERLAP) is the backstop
 *      for a race, answered 409 too. Audited operations_stay_set after the write.
 *      HANDOFF-01 (Alex, 2026-11-30): { place, starts_on, ends_on, handOff: true } — the trip covering starts_on gives up
 *      that day in the SAME transaction as the new trip (stay.ts handOffOf): it ends the day before (starts_on its last day,
 *      and it started earlier), or — a one-day trip on starts_on — it becomes the new trip, its place and its last day,
 *      its id kept (so anything linked to it follows). The same place writes nothing and answers the covering trip; every
 *      other case is refused by name, 409, before any write; no trip covering starts_on is the create, as ever. handOff
 *      anything but true or absent is a 400 naming it; absent, the POST is exactly as before. Each trip write audited
 *      operations_stay_set ("Changed a stay: … (handed off)", "Set a stay: …").
 *
 * The caller's own rows only: the verified cookie, then the user, then every
 * query by user_id. Not public.
 */

import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { isIsoDay } from '@/lib/budget/days';
import { OVERLAP_TAG, RACE_WORDS, asDate, coveringStay, handOffInput, handOffOf, meeting, overlapWords, stayInput, stayRowOf, type StayRow } from '@/lib/operations/stay';

export async function GET(request: NextRequest) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const day = request.nextUrl.searchParams.get('day');
    if (day !== null && !isIsoDay(day)) {
      return NextResponse.json({ error: 'Validation', field: 'day', message: `day ${JSON.stringify(day)} is not a 'YYYY-MM-DD' day` }, { status: 400 });
    }

    const rows = await prisma.operations_stays.findMany({ where: { user_id: user.id }, orderBy: { starts_on: 'asc' } });
    const stays = rows.map(stayRowOf);
    return NextResponse.json({ stays, covering: day === null ? null : coveringStay(stays, day) });
  } catch (error) {
    return failClosedResponse('Stays GET', 'Failed to load the stays', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const body: unknown = await request.json(); // HANDOFF-01 (2026-11-30): kept — handOff is read beside the stay's three keys; `stayInput(await request.json())` until then
    const read = stayInput(body);
    if (!read.ok) return NextResponse.json({ error: 'Validation', field: read.field, message: read.message }, { status: 400 });
    const { place, startsOn, endsOn } = read.value;
    const asked = handOffInput(body);
    if (!asked.ok) return NextResponse.json({ error: 'Validation', field: 'handOff', message: asked.message }, { status: 400 });

    // Refused by name before any write; the trigger is the backstop for the race.
    const others = (await prisma.operations_stays.findMany({ where: { user_id: user.id } })).map(stayRowOf);

    // HANDOFF-01 (Alex, 2026-11-30): handOff — the trip covering starts_on gives up that day, in ONE transaction with the new trip (stay.ts
    // handOffOf): it ends the day before, or a one-day trip on the day becomes the new trip, its id kept. The same place writes nothing; every
    // other case is refused by name before any write. 'plain' — no trip covers the day — is the create below, as without handOff.
    if (asked.handOff) {
      const plan = handOffOf(others, place, startsOn, endsOn);
      if (plan.kind === 'refused') return NextResponse.json({ error: 'Conflict', message: plan.words }, { status: 409 });
      if (plan.kind === 'same') return NextResponse.json({ stay: plan.stay, handOff: 'same' });
      if (plan.kind === 'shorten' || plan.kind === 'replace') {
        let written: { readonly changed: StayRow; readonly created: StayRow | null };
        try {
          written = await prisma.$transaction(async (tx) => {
            if (plan.kind === 'shorten') {
              const changed = stayRowOf(await tx.operations_stays.update({ where: { id: plan.shorten.id, user_id: user.id }, data: { ends_on: asDate(plan.shorten.ends_on) } }));
              const created = stayRowOf(await tx.operations_stays.create({ data: { user_id: user.id, place: plan.create.place, starts_on: asDate(plan.create.starts_on), ends_on: asDate(plan.create.ends_on) } }));
              return { changed, created };
            }
            const changed = stayRowOf(await tx.operations_stays.update({ where: { id: plan.id, user_id: user.id }, data: { place: plan.to.place, ends_on: asDate(plan.to.ends_on) } }));
            return { changed, created: null };
          });
        } catch (error) {
          if (error instanceof Error && error.message.includes(OVERLAP_TAG)) {
            return NextResponse.json({ error: 'Conflict', message: RACE_WORDS(startsOn, endsOn) }, { status: 409 });
          }
          throw error;
        }
        // Each trip write audited as the stays routes audit: the trip that gave up its day, then the new one.
        await writeAuditLog({
          actor: { user_id: user.id, email: userEmail, type: 'human_user' },
          action: { type: 'operations_stay_set', description: `Changed a stay: ${written.changed.place}, ${written.changed.starts_on} to ${written.changed.ends_on} (handed off)` },
          target: { table: 'operations_stays', id: written.changed.id },
          payload: { before: plan.from, after: written.changed },
        });
        if (written.created !== null) {
          await writeAuditLog({
            actor: { user_id: user.id, email: userEmail, type: 'human_user' },
            action: { type: 'operations_stay_set', description: `Set a stay: ${written.created.place}, ${written.created.starts_on} to ${written.created.ends_on}` },
            target: { table: 'operations_stays', id: written.created.id },
            payload: { before: null, after: written.created },
          });
          return NextResponse.json({ stay: written.created, handOff: 'shorten', shortened: written.changed }, { status: 201 });
        }
        return NextResponse.json({ stay: written.changed, handOff: 'replace' });
      }
    }

    const met = meeting(others, { startsOn, endsOn });
    if (met.length > 0) return NextResponse.json({ error: 'Conflict', message: overlapWords({ startsOn, endsOn }, met[0]) }, { status: 409 });

    let created: StayRow;
    try {
      created = stayRowOf(await prisma.operations_stays.create({
        data: { user_id: user.id, place, starts_on: asDate(startsOn), ends_on: asDate(endsOn) },
      }));
    } catch (error) {
      if (error instanceof Error && error.message.includes(OVERLAP_TAG)) {
        return NextResponse.json({ error: 'Conflict', message: RACE_WORDS(startsOn, endsOn) }, { status: 409 });
      }
      throw error;
    }

    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'operations_stay_set', description: `Set a stay: ${place}, ${startsOn} to ${endsOn}` },
      target: { table: 'operations_stays', id: created.id },
      payload: { before: null, after: created },
    });

    return NextResponse.json({ stay: created }, { status: 201 });
  } catch (error) {
    return failClosedResponse('Stays POST', 'Failed to save the stay', error);
  }
}
