import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { requireEntitySetup } from '@/lib/ensure-bookkeeping';
import { requireTabAccess } from '@/lib/auth-helpers';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { renderCode } from '@/lib/coa/scheme';
import { addSubAccount } from '@/lib/coa/subAccounts';
import { prismaSubAccountDb } from '@/lib/coa/prismaSubAccountDb';
import { isValidUuid } from '@/lib/operations/parseUuid';
import { BODY_NOT_JSON_WORDS } from '@/lib/operations/stopRecord';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { whatsappAuditWords, whatsappLinkOf, whatsappMoveOf } from '@/lib/coa/whatsappLink';

/**
 * /api/chart-of-accounts/sub-accounts — COALEVELS-01 (Alex, 2026-11-27).
 *
 * A sub-account is a two-digit code and a name under ONE chart account: the account is the CATEGORY, the sub-account the TYPE
 * (the one rule: src/lib/coa/subAccounts.ts). This file is the table's one writer.
 *
 * GET  ?entity_id=&include_archived= — the caller's sub-accounts, ordered by their account's code and then their own; active
 *        ones under active accounts unless include_archived=true. Answered { subAccounts: [{ id, accountId, accountCode,
 *        entityId, code, name, is_archived, whatsappGroupLink }] } — STOPPAGE-01 (2026-12-21): and each one's WhatsApp group
 *        link, or null for none.
 * POST { accountId, name, code? } — add one under an account of the caller's. The name stands once under its account; the
 *        code is two digits, free under the account, or — not sent — the next ten (10, 20, …). Every refusal is a
 *        ValidationError answered verbatim at its status; faults are the fixed failClosed line. Answered 201
 *        { success: true, subAccount: { id, accountId, accountCode, code, name, is_archived } }.
 *
 * PATCH { id, whatsappGroupLink } — STOPPAGE-01 (Alex, 2026-12-21): a TYPE's WhatsApp group invite link, set, changed or
 *        removed (absent, null or empty: removed). The body not JSON, or an id that is no uuid → 400; the TYPE read as the
 *        caller's — its own row AND its account's entity — else the defensive 404; the link by the one rule
 *        (src/lib/coa/whatsappLink.ts whatsappLinkOf), its refusal 400 in its words. The write sets that one column, then ONE
 *        audit row (system_other: the TYPE's rendered code and set / changed / removed; the link before and after); the same
 *        link again writes nothing. Answered { subAccount } — the TYPE as GET answers it.
 *
 * Gate order on all three, /api/chart-of-accounts' own: verified email → user → tab:books → entity setup. The account is read
 * as the caller's — an account that is missing and one that is another user's answer alike (defensive 404). No paid call.
 */

/** A TYPE as the route answers it — each of GET's, and PATCH's one (STOPPAGE-01, 2026-12-21: one form for both, with its link). */
function typeAnswerOf(s: { id: string; account_id: string; code: string; name: string; is_archived: boolean; whatsapp_group_link: string | null; account: { code: string; entity_id: string } }) {
  return {
    id: s.id,
    accountId: s.account_id,
    accountCode: s.account.code,
    entityId: s.account.entity_id,
    code: s.code,
    name: s.name,
    is_archived: s.is_archived,
    whatsappGroupLink: s.whatsapp_group_link,
  };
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

    const subAccounts = await prisma.chart_of_sub_accounts.findMany({
      where: {
        userId: user.id,
        account: {
          userId: user.id,
          ...(entityId && { entity_id: entityId }),
          ...(includeArchived ? {} : { is_archived: false }),
        },
        ...(includeArchived ? {} : { is_archived: false }),
      },
      select: { id: true, account_id: true, code: true, name: true, is_archived: true, whatsapp_group_link: true, account: { select: { code: true, entity_id: true } } },
      orderBy: [{ account: { code: 'asc' } }, { code: 'asc' }],
    });

    return NextResponse.json({
      subAccounts: subAccounts.map(typeAnswerOf),
    });
  } catch (error) {
    return failClosedResponse('COA sub-accounts fetch', 'Failed to fetch sub-accounts', error);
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

    const body = await request.json().catch(() => ({}));
    const { accountId, name, code } = body ?? {};

    if (typeof accountId !== 'string' || !accountId) {
      return NextResponse.json({ error: 'accountId is required', field: 'accountId' }, { status: 400 });
    }

    // The account is read as the caller's — its own row AND its entity. Missing, another user's, or an id that is no
    // account's id at all (not a UUID: no query is made for it) answer alike — defensive 404.
    const account = !isValidUuid(accountId) ? null : await prisma.chart_of_accounts.findFirst({
      where: { id: accountId, userId: user.id, entity: { userId: user.id } },
      select: { id: true, code: true, name: true, is_archived: true, entity: { select: { entity_type: true } } },
    });
    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const subAccount = await addSubAccount(prismaSubAccountDb(prisma), {
      userId: user.id,
      parent: { id: account.id, rendered: renderCode(account.code, account.entity.entity_type), name: account.name, is_archived: account.is_archived },
      name,
      code,
      createdBy: userEmail,
    });

    return NextResponse.json({
      success: true,
      subAccount: {
        id: subAccount.id,
        accountId: subAccount.account_id,
        accountCode: account.code,
        code: subAccount.code,
        name: subAccount.name,
        is_archived: subAccount.is_archived,
      },
    }, { status: 201 });
  } catch (error) {
    return failClosedResponse('COA sub-account create', 'Failed to create sub-account', error);
  }
}

export async function PATCH(request: Request) {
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

    // SELL-04: a user with no entity gets the declared setup line (412) — nothing is written here.
    const setup = await requireEntitySetup(user);
    if (setup) return setup;

    // STOPPAGE-01 (Alex, 2026-12-21): the body, JSON or refused in words; the TYPE by its id, a uuid or refused.
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: BODY_NOT_JSON_WORDS }, { status: 400 });
    }
    const sent: Record<string, unknown> = typeof body === 'object' && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
    const id = sent.id;
    if (typeof id !== 'string' || !isValidUuid(id)) {
      return NextResponse.json({ error: 'id is required', field: 'id' }, { status: 400 });
    }

    // The TYPE is read as the caller's — its own row AND its account's entity. Missing and another user's answer alike — defensive 404.
    const select = { id: true, account_id: true, code: true, name: true, is_archived: true, whatsapp_group_link: true, account: { select: { code: true, entity_id: true, entity: { select: { entity_type: true } } } } } as const;
    const type = await prisma.chart_of_sub_accounts.findFirst({
      where: { id, userId: user.id, account: { entity: { userId: user.id } } },
      select,
    });
    if (!type) {
      return NextResponse.json({ error: 'Sub-account not found' }, { status: 404 });
    }

    // The link by the one rule: removed, kept as typed (trimmed), or refused in its words.
    const read = whatsappLinkOf(sent.whatsappGroupLink);
    if (!read.ok) {
      return NextResponse.json({ error: read.message }, { status: 400 });
    }
    const move = whatsappMoveOf(type.whatsapp_group_link, read.link);
    if (move === null) {
      return NextResponse.json({ subAccount: typeAnswerOf(type) });
    }

    // The one column, by its id and the caller; then ONE audit row — system_other, no new enum value — the link before and after.
    const written = await prisma.chart_of_sub_accounts.update({
      where: { id: type.id, userId: user.id },
      data: { whatsapp_group_link: read.link },
      select,
    });
    await writeAuditLog({
      actor: { user_id: user.id, email: userEmail, type: 'human_user' },
      action: { type: 'system_other', description: whatsappAuditWords(renderCode(type.account.code, type.account.entity.entity_type, type.code), move) },
      target: { table: 'chart_of_sub_accounts', id: type.id },
      payload: { before: { whatsapp_group_link: type.whatsapp_group_link }, after: { whatsapp_group_link: written.whatsapp_group_link } },
    });

    return NextResponse.json({ subAccount: typeAnswerOf(written) });
  } catch (error) {
    return failClosedResponse('COA sub-account WhatsApp link', 'Failed to save the WhatsApp group link', error);
  }
}
