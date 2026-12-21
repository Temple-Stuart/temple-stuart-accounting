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
import { ARCHIVED_IS_BOOLEAN_WORDS, ARCHIVE_OR_LINK_WORDS, accountLevelWords, levelAuditWords, plansUsing, retiredAboveOf, setLevelArchived, subLevelWords } from '@/lib/coa/chartItems';
import { readBookPlans } from '@/lib/coa/prismaChartItemDb';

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
 * PATCH { id, archived } — ONELIST-01 (Alex, 2026-12-22): a body holding `archived` is a TYPE's retire or restore, its own path
 *        (archiveType, below): archived true or false, else 400; sent with whatsappGroupLink, 400 — one at a time. A body without
 *        `archived` reads exactly as before: the link path above is not changed, and a retire never reaches it.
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
    // ONELIST-01 (Alex, 2026-12-22): a body holding `archived` is a retire or a restore — its own path, below; it never reaches the link's.
    if (Object.prototype.hasOwnProperty.call(sent, 'archived')) return archiveType(sent, id, user, userEmail);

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

/**
 * ONELIST-01 (Alex, 2026-12-22): A TYPE'S RETIRE OR RESTORE — the PATCH's body holding `archived`, after the route's own gate and the
 * id. Sent with whatsappGroupLink → 400, one at a time; archived not true or false → 400. The TYPE read as the caller's — its own row
 * AND its account's entity — else the defensive 404, as the link's path reads it. Then the one rule of both lower levels
 * (src/lib/coa/chartItems.ts setLevelArchived): a retire refused while plans and one-offs on the time sheet use the TYPE — the
 * caller's plans in its account's book (readBookPlans, plansUsing), read only for a retire; a restore refused while its account is
 * retired; the same again writes nothing. The write sets is_archived alone, by its id and the caller; then ONE audit row
 * (system_other: "retired" or "restored", the TYPE's code and name; is_archived before and after). Answered { subAccount } — the
 * TYPE as GET answers it.
 */
async function archiveType(sent: Record<string, unknown>, id: string, user: { id: string }, userEmail: string) {
  try {
    if (Object.prototype.hasOwnProperty.call(sent, 'whatsappGroupLink')) {
      return NextResponse.json({ error: ARCHIVE_OR_LINK_WORDS }, { status: 400 });
    }
    const archived = sent.archived;
    if (typeof archived !== 'boolean') {
      return NextResponse.json({ error: ARCHIVED_IS_BOOLEAN_WORDS, field: 'archived' }, { status: 400 });
    }

    // The TYPE is read as the caller's — its own row AND its account's entity. Missing and another user's answer alike — defensive 404.
    const select = { id: true, account_id: true, code: true, name: true, is_archived: true, whatsapp_group_link: true, account: { select: { code: true, name: true, is_archived: true, entity_id: true, entity: { select: { entity_type: true } } } } } as const;
    const type = await prisma.chart_of_sub_accounts.findFirst({
      where: { id, userId: user.id, account: { entity: { userId: user.id } } },
      select,
    });
    if (!type) {
      return NextResponse.json({ error: 'Sub-account not found' }, { status: 404 });
    }

    const entityType = type.account.entity.entity_type;
    const words = subLevelWords({ code: type.code, name: type.name, account: type.account, entityType });
    const done = await setLevelArchived(type, archived, { own: words, retiredAbove: retiredAboveOf([{ is_archived: type.account.is_archived, words: accountLevelWords(entityType, type.account) }]) }, {
      plansUsing: async () => plansUsing(await readBookPlans(prisma, user.id, { id: type.account.entity_id, entityType }, false), { accountCode: type.account.code, subName: type.name, itemName: null }),
      write: (to) => prisma.chart_of_sub_accounts.update({ where: { id: type.id, userId: user.id }, data: { is_archived: to }, select }),
    });
    if (done.written) {
      await writeAuditLog({
        actor: { user_id: user.id, email: userEmail, type: 'human_user' },
        action: { type: 'system_other', description: levelAuditWords(archived, words) },
        target: { table: 'chart_of_sub_accounts', id: type.id },
        payload: { before: { is_archived: type.is_archived }, after: { is_archived: done.row.is_archived } },
      });
    }

    return NextResponse.json({ subAccount: typeAnswerOf(done.row) });
  } catch (error) {
    return failClosedResponse('COA sub-account retire', 'Failed to retire or restore the sub-account', error);
  }
}
