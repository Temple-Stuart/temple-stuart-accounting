import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { requireEntitySetup } from '@/lib/ensure-bookkeeping';
import { requireTabAccess } from '@/lib/auth-helpers';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { CLEAN_LIST_TEXT_WORDS, planCleanList, readCleanList, type CleanWorld, type WorldBook } from '@/lib/coa/cleanList';
import { readBookPlans } from '@/lib/coa/prismaChartItemDb';
import { BODY_NOT_JSON_WORDS } from '@/lib/operations/stopRecord';

/**
 * /api/chart-of-accounts/clean-list/preview — ONELIST-02 (Alex, 2026-12-22).
 *
 * POST { text } — the pasted clean list, PREVIEWED: every row's fate in words, the calls the Go will make for it, and the counts
 * (src/lib/coa/cleanList.ts readCleanList, then planCleanList). THIS ROUTE ONLY READS. It makes no row, changes none, removes none
 * and writes no audit row; what a Preview shows is made afterwards, in the browser, by the routes the app already has
 * (src/lib/coa/cleanListGo.ts), each behind its own gate.
 *
 * Gate order, the sub-accounts route's own: verified email → user → tab:books → entity setup. Then the body: not JSON → 400
 * (BODY_NOT_JSON_WORDS); `text` not a string → 400; longer than the cap → 413 { error: 'Payload Too Large', message }, before
 * anything is split; a header that cannot be read → 400 in the reader's words — all three answered before any table of the books
 * is read. Else 200 { plan }.
 *
 * What it reads, every read naming the caller and each table once per Preview — never once per row: the caller's books; their
 * accounts, subcategories and items, retired ones too; every journal entry with its lines; every bank row with its linked account;
 * the closed months; and each book's plans (readBookPlans — the plans tables once per book). No paid call.
 */

/** A @db.Date, or an instant, as its 'YYYY-MM-DD' day. */
const dayOf = (date: Date): string => date.toISOString().slice(0, 10);

/** Everything a Preview reads — the caller's alone. */
async function readWorld(userId: string): Promise<CleanWorld> {
  const entities = await prisma.entities.findMany({ where: { userId }, select: { id: true, name: true, entity_type: true } });
  const accounts = await prisma.chart_of_accounts.findMany({
    where: { userId, entity: { userId } },
    select: { id: true, entity_id: true, code: true, name: true, is_archived: true },
  });
  const subs = await prisma.chart_of_sub_accounts.findMany({
    where: { userId, account: { userId, entity: { userId } } },
    select: { id: true, account_id: true, code: true, name: true, is_archived: true },
  });
  // An item is read by its user AND its subcategory among the caller's own, as the items route reads one.
  const items = await prisma.chart_of_items.findMany({
    where: { userId, sub_account_id: { in: subs.map((sub) => sub.id) } },
    select: { id: true, sub_account_id: true, code: true, name: true, is_archived: true },
  });
  const entries = await prisma.journal_entries.findMany({
    where: { userId },
    select: {
      id: true, date: true, source_type: true, source_id: true, is_reversal: true, reversed_by_entry_id: true, created_at: true,
      ledger_entries: { select: { account_id: true, entry_type: true, amount: true } },
    },
  });
  // A bank row is the caller's through its account (commit-to-ledger :200–:201).
  const bankRows = await prisma.transactions.findMany({
    where: { accounts: { userId } },
    select: {
      id: true, transactionId: true, date: true, subAccount: true, review_status: true,
      accounts: { select: { name: true, accountCode: true, entityType: true } },
    },
  });
  const closed = await prisma.closing_periods.findMany({ where: { userId, status: 'closed' }, select: { entity_id: true, year: true, month: true } });
  const books: WorldBook[] = [];
  for (const entity of entities) {
    books.push({ id: entity.id, name: entity.name, entityType: entity.entity_type, plans: await readBookPlans(prisma, userId, { id: entity.id, entityType: entity.entity_type }, true) });
  }
  return {
    books,
    accounts: accounts.map((a) => ({ id: a.id, bookId: a.entity_id, code: a.code, name: a.name, retired: a.is_archived })),
    subs: subs.map((s) => ({ id: s.id, accountId: s.account_id, code: s.code, name: s.name, retired: s.is_archived })),
    items: items.map((i) => ({ id: i.id, subId: i.sub_account_id, code: i.code, name: i.name, retired: i.is_archived })),
    entries: entries.map((e) => ({
      id: e.id,
      day: dayOf(e.date),
      source: e.source_type,
      sourceId: e.source_id,
      isReversal: e.is_reversal,
      reversedById: e.reversed_by_entry_id,
      createdAt: e.created_at.toISOString(),
      lines: e.ledger_entries.map((l) => ({ accountId: l.account_id, type: l.entry_type, cents: l.amount })),
    })),
    bankRows: bankRows.map((row) => ({
      id: row.id,
      transactionId: row.transactionId,
      day: dayOf(row.date),
      // The month a commit of this row is checked in — the charge's date as the period guard reads one (period-close-guard.ts assertPeriodOpen).
      period: { year: row.date.getFullYear(), month: row.date.getMonth() + 1 },
      status: row.review_status,
      subAccount: row.subAccount,
      bank: { name: row.accounts.name, accountCode: row.accounts.accountCode, entityType: row.accounts.entityType },
    })),
    closed: closed.map((month) => ({ bookId: month.entity_id, year: month.year, month: month.month })),
  };
}

export async function POST(request: Request) {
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
    // TAB-SERVER-GATE: tab:books entitlement (bundle:all included; admin bypass inside).
    const tabGate = await requireTabAccess(user.id, 'tab:books');
    if (tabGate) return tabGate;

    // SELL-04: a user with no entity gets the declared setup line (412).
    const setup = await requireEntitySetup(user);
    if (setup) return setup;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: BODY_NOT_JSON_WORDS }, { status: 400 });
    }
    const text: unknown = typeof body === 'object' && body !== null ? (body as { text?: unknown }).text : undefined;
    if (typeof text !== 'string') {
      return NextResponse.json({ error: CLEAN_LIST_TEXT_WORDS, field: 'text' }, { status: 400 });
    }

    // The text alone, first: too long, or a header that cannot be read, is answered before any table of the books is read.
    const list = readCleanList(text);
    if (!list.ok) {
      return list.status === 413
        ? NextResponse.json({ error: 'Payload Too Large', message: list.words }, { status: 413 })
        : NextResponse.json({ error: list.words, field: 'text' }, { status: 400 });
    }

    return NextResponse.json({ plan: planCleanList(list, await readWorld(user.id)) });
  } catch (error) {
    return failClosedResponse('COA clean list preview', 'Failed to preview the clean list', error);
  }
}
