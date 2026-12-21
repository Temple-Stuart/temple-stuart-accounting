import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { requireEntitySetup } from '@/lib/ensure-bookkeeping';
import { requireTabAccess } from '@/lib/auth-helpers';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { isValidUuid } from '@/lib/operations/parseUuid';
import { BODY_NOT_JSON_WORDS } from '@/lib/operations/stopRecord';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { ARCHIVED_IS_BOOLEAN_WORDS, accountLevelWords, addItem, itemOfWords, levelAuditWords, plansUsing, retiredAboveOf, setLevelArchived, subLevelWords } from '@/lib/coa/chartItems';
import { prismaChartItemDb, readBookPlans } from '@/lib/coa/prismaChartItemDb';

/**
 * /api/chart-of-accounts/items — ONELIST-01 (Alex, 2026-12-22).
 *
 * An ITEM / SERVICE is a two-digit code and a name under ONE sub-account (the SUBCATEGORY): the chart's fourth level (the one
 * rule: src/lib/coa/chartItems.ts). This file is the table's one writer (prisma/schema.prisma chart_of_items).
 *
 * GET  ?entity_id=&include_archived= — the caller's items: the caller's subcategories of the book read first (their account's
 *        entity the caller's), then the items WHERE the caller AND their subcategory among those; active ones under active
 *        subcategories of active accounts unless include_archived=true. Answered { items: [{ id, subAccountId, code, name,
 *        is_archived }] }, by subcategory (its account's code, then its own) and then code.
 * POST { subAccountId, name } — add one under a subcategory of the caller's: no subAccountId → 400, as the sub-accounts POST answers
 *        no accountId; then read as the caller's — its own row AND its account's entity; missing, another user's, or an id that is
 *        no uuid (asked of no table) answer alike — the defensive 404. The rule's
 *        refusals are ValidationErrors answered verbatim at their status. No code is taken: the rule gives the next. Answered 201
 *        { success: true, item }.
 * PATCH { id, archived } — retire or restore one: the item read as the caller's, then its subcategory as the caller's, else the
 *        defensive 404; archived true or false, else 400; the one rule of both lower levels (setLevelArchived): a retire refused
 *        while plans and one-offs on the time sheet use the item, a restore refused while its subcategory or its account is
 *        retired, the same again writes nothing. The write sets is_archived alone, by its id and the caller; then ONE audit row
 *        (system_other: "retired" or "restored", the item's four-part code and name; is_archived before and after). Answered
 *        { item }.
 *
 * Not JSON → 400 in BODY_NOT_JSON_WORDS. Gate order on all three, the sub-accounts route's own: verified email → user → tab:books →
 * entity setup. Faults are the fixed failClosed line. No paid call.
 */

const ITEM_SELECT = { id: true, sub_account_id: true, code: true, name: true, is_archived: true } as const;
/** A subcategory as the items rule reads it: its own row, its account, its book's entity type. */
const PARENT_SELECT = { id: true, code: true, name: true, is_archived: true, account: { select: { code: true, name: true, is_archived: true, entity_id: true, entity: { select: { entity_type: true } } } } } as const;

/** An item as the route answers it — GET's each, POST's and PATCH's one. */
function itemAnswerOf(i: { id: string; sub_account_id: string; code: string; name: string; is_archived: boolean }) {
  return { id: i.id, subAccountId: i.sub_account_id, code: i.code, name: i.name, is_archived: i.is_archived };
}

/** A subcategory as read → as the rule takes it. */
function parentOf(s: { id: string; code: string; name: string; is_archived: boolean; account: { code: string; name: string; is_archived: boolean; entity: { entity_type: string } } }) {
  return { id: s.id, code: s.code, name: s.name, is_archived: s.is_archived, account: { code: s.account.code, name: s.account.name, is_archived: s.account.is_archived }, entityType: s.account.entity.entity_type };
}

/** The body: JSON, an object — else the not-JSON refusal (an answer), or an empty one. */
async function bodyOf(request: Request): Promise<{ ok: true; sent: Record<string, unknown> } | { ok: false }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false };
  }
  return { ok: true, sent: typeof body === 'object' && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : {} };
}

export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url);
    const entityId = searchParams.get('entity_id') || null;
    const includeArchived = searchParams.get('include_archived') === 'true';

    // The caller's subcategories of the book first — their account's book the caller's; active ones under active accounts unless asked.
    const subs = await prisma.chart_of_sub_accounts.findMany({
      where: {
        userId: user.id,
        account: {
          userId: user.id,
          entity: { userId: user.id },
          ...(entityId && { entity_id: entityId }),
          ...(includeArchived ? {} : { is_archived: false }),
        },
        ...(includeArchived ? {} : { is_archived: false }),
      },
      select: { id: true },
      orderBy: [{ account: { code: 'asc' } }, { code: 'asc' }],
    });
    // Then the caller's items under those subcategories alone.
    const items = await prisma.chart_of_items.findMany({
      where: {
        userId: user.id,
        sub_account_id: { in: subs.map((s) => s.id) },
        ...(includeArchived ? {} : { is_archived: false }),
      },
      select: ITEM_SELECT,
    });
    const rank = new Map(subs.map((s, i) => [s.id, i]));
    const rankOf = (subAccountId: string): number => {
      const at = rank.get(subAccountId);
      if (at === undefined) throw new Error(`items GET: an item of sub-account ${subAccountId} came back, which was not asked`);
      return at;
    };
    const placed = [...items].sort((a, b) => rankOf(a.sub_account_id) - rankOf(b.sub_account_id) || (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));

    return NextResponse.json({ items: placed.map(itemAnswerOf) });
  } catch (error) {
    return failClosedResponse('COA items fetch', 'Failed to fetch the items', error);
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

    const read = await bodyOf(request);
    if (!read.ok) {
      return NextResponse.json({ error: BODY_NOT_JSON_WORDS }, { status: 400 });
    }
    const subAccountId = read.sent.subAccountId;
    if (typeof subAccountId !== 'string' || !subAccountId) {
      return NextResponse.json({ error: 'subAccountId is required', field: 'subAccountId' }, { status: 400 });
    }

    // The subcategory is read as the caller's — its own row AND its account's entity. Missing, another user's, or an id that is
    // no uuid (no query is made for it) answer alike — defensive 404.
    const sub = !isValidUuid(subAccountId) ? null : await prisma.chart_of_sub_accounts.findFirst({
      where: { id: subAccountId, userId: user.id, account: { userId: user.id, entity: { userId: user.id } } },
      select: PARENT_SELECT,
    });
    if (!sub) {
      return NextResponse.json({ error: 'Sub-account not found' }, { status: 404 });
    }

    const item = await addItem(prismaChartItemDb(prisma), {
      userId: user.id,
      parent: parentOf(sub),
      name: read.sent.name,
      createdBy: userEmail,
    });

    return NextResponse.json({ success: true, item: itemAnswerOf(item) }, { status: 201 });
  } catch (error) {
    return failClosedResponse('COA item create', 'Failed to add the item', error);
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

    const read = await bodyOf(request);
    if (!read.ok) {
      return NextResponse.json({ error: BODY_NOT_JSON_WORDS }, { status: 400 });
    }
    const id = read.sent.id;
    if (typeof id !== 'string' || !isValidUuid(id)) {
      return NextResponse.json({ error: 'id is required', field: 'id' }, { status: 400 });
    }
    const archived = read.sent.archived;
    if (typeof archived !== 'boolean') {
      return NextResponse.json({ error: ARCHIVED_IS_BOOLEAN_WORDS, field: 'archived' }, { status: 400 });
    }

    // The item is read as the caller's, then its subcategory as the caller's — its own row AND its account's entity. Missing and
    // another user's answer alike — defensive 404.
    const item = await prisma.chart_of_items.findFirst({ where: { id, userId: user.id }, select: ITEM_SELECT });
    const sub = item === null ? null : await prisma.chart_of_sub_accounts.findFirst({
      where: { id: item.sub_account_id, userId: user.id, account: { userId: user.id, entity: { userId: user.id } } },
      select: PARENT_SELECT,
    });
    if (!item || !sub) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const parent = parentOf(sub);
    const words = itemOfWords(parent, item);
    const above = [{ is_archived: parent.is_archived, words: subLevelWords(parent) }, { is_archived: parent.account.is_archived, words: accountLevelWords(parent.entityType, parent.account) }];
    const done = await setLevelArchived(item, archived, { own: words, retiredAbove: retiredAboveOf(above) }, {
      plansUsing: async () => plansUsing(await readBookPlans(prisma, user.id, { id: sub.account.entity_id, entityType: parent.entityType }, true), { accountCode: parent.account.code, subName: parent.name, itemName: item.name }),
      write: (to) => prisma.chart_of_items.update({ where: { id: item.id, userId: user.id }, data: { is_archived: to }, select: ITEM_SELECT }),
    });
    if (done.written) {
      await writeAuditLog({
        actor: { user_id: user.id, email: userEmail, type: 'human_user' },
        action: { type: 'system_other', description: levelAuditWords(archived, words) },
        target: { table: 'chart_of_items', id: item.id },
        payload: { before: { is_archived: item.is_archived }, after: { is_archived: done.row.is_archived } },
      });
    }

    return NextResponse.json({ item: itemAnswerOf(done.row) });
  } catch (error) {
    return failClosedResponse('COA item retire', 'Failed to retire or restore the item', error);
  }
}
