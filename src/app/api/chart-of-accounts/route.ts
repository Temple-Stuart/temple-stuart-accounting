import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { requireEntitySetup } from '@/lib/ensure-bookkeeping';
import { requireTabAccess } from '@/lib/auth-helpers';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { addAccount, type ChartAccountRow } from '@/lib/coa/accounts';
import { prismaChartDb } from '@/lib/coa/prismaChartDb';
import { renderCode } from '@/lib/coa/scheme';
import { FROM_SECTION_WORDS, NOT_JSON_WORDS, justTakenWords, nextCode, notSectionWords, sectionsFor, unreadableCodeWords } from '@/lib/coa/sections';
import { readChartCode, toReportEntity } from '@/lib/budget/reportInputs';

/**
 * /api/chart-of-accounts
 *
 * GET  — the user's accounts (optionally one entity); active only unless
 *        include_archived=true, so every categorization list that reads this
 *        route hides retired accounts by default (COA-01).
 * POST — add an account (ADD-01, Alex, 2026-11-30): { entityId, section,
 *        name, subType? }. The section is one of the book's (src/lib/coa/
 *        sections.ts sectionsFor); the account takes its family and the
 *        number nextCode gives over every code the book holds, retired ones
 *        too, each read by THE ONE READER of a saved chart code
 *        (reportInputs.ts readChartCode). A body naming code, family or
 *        accountType, a section the book does not have, a body that is not
 *        JSON, a saved code that cannot be read, a section with no number
 *        left, and an insert that collides on the chart's unique key (another
 *        add took the number between the read and the write) are refused by
 *        name, nothing written. The account is added through addAccount, its
 *        rules unchanged — every refusal there is a ValidationError answered
 *        verbatim at its status; faults are the fixed failClosed line.
 *        COA-01's { entityId, code, name, family, subType? } until then.
 *
 * Gate order on both: verified email → user → tab:books → the entity is the
 * user's (defensive 404).
 */

/** ADD-01: the insert refused by the chart's unique key (userId, entity_id, code) — Prisma's P2002 naming its columns; any other error is not this one. */
function isChartCodeTaken(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') return false;
  const target = error.meta?.target;
  const text = Array.isArray(target) ? target.join(',') : typeof target === 'string' ? target : '';
  return text.includes('entity_id') && text.includes('code');
}

export async function GET(request: Request) {
  try {
    const userEmail = await getVerifiedEmail();

    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.users.findUnique({
      where: { email: userEmail }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    // TAB-SERVER-GATE: tab:books entitlement (bundle:all included; admin bypass inside).
    const tabGate = await requireTabAccess(user.id, 'tab:books');
    if (tabGate) return tabGate;

    // SELL-04: a user with no entity gets the declared setup line (412) — nothing is created here.
    const setup = await requireEntitySetup(user);
    if (setup) return setup;

    const { searchParams } = new URL(request.url);
    const entityId = searchParams.get('entity_id') || null;
    const includeArchived = searchParams.get('include_archived') === 'true';

    const accounts = await prisma.chart_of_accounts.findMany({
      where: {
        userId: user.id,
        ...(includeArchived ? {} : { is_archived: false }),
        ...(entityId && { entity_id: entityId })
      },
      orderBy: [
        { code: 'asc' }
      ]
    });

    // Convert ALL BigInt fields to numbers for JSON serialization
    const serializedAccounts = accounts.map(acc => ({
      id: acc.id,
      code: acc.code,
      name: acc.name,
      accountType: acc.account_type,
      balanceType: acc.balance_type,
      // DIM-2: the S segment of the derived dimensional string (client renders
      // via deriveAccountString — the string is a render, never stored).
      subType: acc.sub_type,
      settledBalance: Number(acc.settled_balance),
      pendingBalance: Number(acc.pending_balance),
      version: Number(acc.version),
      is_archived: acc.is_archived,
      entity_id: acc.entity_id,
      entity_type: acc.entity_type,
      createdAt: acc.created_at,
      updatedAt: acc.updated_at
    }));

    return NextResponse.json({ accounts: serializedAccounts });
  } catch (error) {
    return failClosedResponse('COA fetch', 'Failed to fetch chart of accounts', error);
  }
}

export async function POST(request: Request) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } }
    });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    // TAB-SERVER-GATE: tab:books entitlement (bundle:all included; admin bypass inside).
    const tabGate = await requireTabAccess(user.id, 'tab:books');
    if (tabGate) return tabGate;

    // SELL-04: a user with no entity gets the declared setup line (412) — nothing is created here.
    const setup = await requireEntitySetup(user);
    if (setup) return setup;

    // ADD-01 (Alex, 2026-11-30): a body that is not JSON is refused by name — `request.json().catch(() => ({}))` read it as {} until then.
    let body: unknown;
    try {
      body = await request.json();
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      return NextResponse.json({ error: NOT_JSON_WORDS }, { status: 400 });
    }
    // ADD-01: { entityId, section, name, subType? } — the number and the family come from the section, so a body naming either is refused.
    const named = (key: string): boolean => typeof body === 'object' && body !== null && Object.prototype.hasOwnProperty.call(body, key);
    const sent = (key: string): unknown => (named(key) ? (body as Record<string, unknown>)[key] : undefined);
    if (named('code') || named('family') || named('accountType')) {
      return NextResponse.json({ error: FROM_SECTION_WORDS }, { status: 400 });
    }
    const entityId = sent('entityId');

    if (typeof entityId !== 'string' || !entityId) {
      return NextResponse.json({ error: 'entityId is required', field: 'entityId' }, { status: 400 });
    }

    // Verify entity belongs to user — defensive 404.
    const entity = await prisma.entities.findFirst({
      where: { id: entityId, userId: user.id },
      select: { id: true, name: true, entity_type: true },
    });
    if (!entity) {
      return NextResponse.json({ error: 'Entity not found' }, { status: 404 });
    }

    // ADD-01: the section is one of this book's; the account takes its family and its number.
    const sections = sectionsFor(entity.entity_type);
    const sectionKey = sent('section');
    const section = sections.find((s) => s.key === sectionKey);
    if (section === undefined) {
      return NextResponse.json({ error: notSectionWords(typeof sectionKey === 'string' ? sectionKey : String(JSON.stringify(sectionKey)), sections) }, { status: 400 });
    }
    // Every code of the book, retired ones too, each read by the one reader of a saved chart code — one it cannot read refuses the add by name.
    const book = toReportEntity(entity);
    const saved = await prisma.chart_of_accounts.findMany({ where: { userId: user.id, entity_id: entity.id }, select: { code: true } });
    const held: string[] = [];
    for (const row of saved) {
      const read = readChartCode(row.code, book);
      if (!read.ok) return NextResponse.json({ error: unreadableCodeWords(row.code) }, { status: 409 });
      held.push(read.code);
    }
    const next = nextCode(section, held);
    if (!next.ok) return NextResponse.json({ error: next.words }, { status: 409 });

    let account: ChartAccountRow;
    try {
      account = await addAccount(prismaChartDb(prisma, user.id), {
        userId: user.id,
        entity: { id: entity.id, entity_type: entity.entity_type },
        code: next.code,
        name: sent('name'),
        family: section.family,
        subType: sent('subType'),
      });
    } catch (error) {
      // Another add took the number between the read and the write: the insert collided on the chart's unique key, and nothing is written.
      if (!isChartCodeTaken(error)) throw error;
      return NextResponse.json({ error: justTakenWords(renderCode(next.code, entity.entity_type)) }, { status: 409 });
    }

    return NextResponse.json({
      success: true,
      account: {
        id: account.id,
        code: account.code,
        name: account.name,
        accountType: account.account_type,
        balanceType: account.balance_type,
        subType: account.sub_type,
        entity_id: account.entity_id,
        entity_type: account.entity_type,
        settledBalance: 0,
        pendingBalance: 0,
        version: 0,
        is_archived: false,
      },
      section: section.label,
    });
  } catch (error) {
    return failClosedResponse('COA create', 'Failed to create account', error);
  }
}
