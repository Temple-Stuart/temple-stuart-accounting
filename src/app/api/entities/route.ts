import { NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { requireTabAccess } from '@/lib/auth-helpers';
import { createEntity, entityNameOf, renameEntity } from '@/lib/entities/setup';
import { prismaEntityDb } from '@/lib/entities/prismaEntityDb';

/** BOOKNAME-01 (2026-12-20): a PATCH body that is not JSON — refused by name, never read as an empty body. */
const INVALID_JSON = Symbol('invalid json');
/** BOOKNAME-01 (2026-12-20): the words of a PATCH with no id to name its book. */
const RENAME_ID_WORDS = 'id is required — the id of the entity to rename';

export async function GET() {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
    });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const entities = await prisma.entities.findMany({
      where: { userId: user.id },
      select: { id: true, name: true, entity_type: true, is_default: true },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({ entities });
  } catch (error) {
    return failClosedResponse('Entities API', 'Entities read failed', error);
  }
}

/**
 * POST /api/entities { name, entity_type } — SELL-04: THE entity creator, the
 * first-run step's one call. User-scoped by construction (the row carries the
 * authed user's id; the port is handed it); the kind must be one the routes
 * read (personal | sole_prop — src/lib/entities/kinds.ts); the name is unique
 * for the user (409). The entity, its starter chart and its Schedule C
 * mappings land in ONE transaction; the user's first entity becomes their
 * default and sets bookkeeping_initialized (what the old silent path set).
 * Gate: verified email → user → tab:books (Books' write surfaces' gate).
 */
export async function POST(request: Request) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
      select: { id: true },
    });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    // TAB-SERVER-GATE: tab:books entitlement (bundle:all included; admin bypass inside).
    const tabGate = await requireTabAccess(user.id, 'tab:books');
    if (tabGate) return tabGate;

    const body = await request.json().catch(() => ({}));
    const taxYear = new Date().getFullYear();
    const created = await prisma.$transaction((tx) => createEntity(prismaEntityDb(tx, user.id), { userId: user.id, body, taxYear }));

    return NextResponse.json(
      {
        success: true,
        entity: { id: created.entity.id, name: created.entity.name, entity_type: created.entity.entity_type, is_default: created.entity.is_default },
        chart: created.chart,
        isFirst: created.isFirst,
        taxYear,
      },
      { status: 201 },
    );
  } catch (error) {
    return failClosedResponse('Entity setup', 'Failed to create the entity', error);
  }
}

/**
 * PATCH /api/entities { id, name } — BOOKNAME-01 (2026-12-20): a book's name,
 * changed. A write of the caller's own row: no money, no paid call, no schema,
 * no migration. POST's gate, in its order — verified email → 401; the users
 * row → 404; tab:books → its answer — all before any read of a book. Then the
 * id (a non-empty string, else 400 by field 'id'); the name by the one name
 * rule (setup.ts entityNameOf — 400 by field 'name', in creation's words);
 * the caller's book read where { id, userId } (none — not theirs, or not there
 * — a defensive 404, nothing written); a name another of the caller's books
 * holds in any case → 409 in createEntity's words, a name differing from the
 * book's own only in case saved (setup.ts renameEntity); then the name
 * written alone, where { id, userId } (prismaEntityDb.ts rename).
 */
export async function PATCH(request: Request) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
      select: { id: true },
    });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    // TAB-SERVER-GATE: tab:books entitlement (bundle:all included; admin bypass inside) — POST's own.
    const tabGate = await requireTabAccess(user.id, 'tab:books');
    if (tabGate) return tabGate;

    const json: unknown = await request.json().catch(() => INVALID_JSON);
    if (json === INVALID_JSON) return NextResponse.json({ error: 'Validation', field: 'body', message: 'Invalid JSON body' }, { status: 400 });
    // The id — a non-empty string, else refused by field: a body that is no object holds none.
    const body = typeof json === 'object' && json !== null ? (json as { readonly id?: unknown; readonly name?: unknown }) : null;
    if (body === null || typeof body.id !== 'string' || body.id === '') {
      return NextResponse.json({ error: 'Validation', field: 'id', message: RENAME_ID_WORDS }, { status: 400 });
    }
    const id: string = body.id;
    // The name, by the one name rule — creation's.
    const name = entityNameOf(body.name);

    // The caller's book, where { id, userId } — none is a defensive 404, and nothing is written.
    const db = prismaEntityDb(prisma, user.id);
    const book = await db.findOwn(user.id, id);
    if (!book) {
      return NextResponse.json({ error: 'Entity not found' }, { status: 404 });
    }
    // Another of the caller's books holding the name in any case → 409; then the name alone.
    const renamed = await renameEntity(db, { userId: user.id, book, name });

    return NextResponse.json({ entity: { id: renamed.id, name: renamed.name, entity_type: renamed.entity_type, is_default: renamed.is_default } });
  } catch (error) {
    return failClosedResponse('Entity rename', 'Failed to rename the entity', error);
  }
}
