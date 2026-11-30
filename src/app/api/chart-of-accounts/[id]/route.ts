import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { requireTabAccess } from '@/lib/auth-helpers';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { renameAccount, retireAccount, type ChartAccountRow } from '@/lib/coa/accounts';
import { prismaChartDb } from '@/lib/coa/prismaChartDb';
import { writeAuditLog } from '@/lib/audit/writeAuditLog';
import { RETIRE_PLANS_WORDS, moveRefusedWords, movePlansTarget, movedPlansWords, noPlansWords, plansNaming, plansWhere, readMoveBody } from '@/lib/coa/movePlans';
// TIDY-01 (Alex, 2026-11-30): the move is a writer of a plan's money (intake01's W9) — every row it moves is checked by the money rule against the account's book.
import { planMoney } from '@/lib/operations/planMoney';
import { loadPlanBook } from '@/lib/operations/loadPlanBook';

/**
 * /api/chart-of-accounts/[id]
 *
 * PUT   — rename (COA-01): { name?, code?, family? | accountType?, subType? }.
 *         A new code obeys the entity's scheme and its family's range and must
 *         be unique in the entity's chart (src/lib/coa/accounts.ts renameAccount).
 * PATCH — retire / restore: { archived: boolean }. The flag flips and NOTHING
 *         else — accounts are never deleted; balance and ledger history stay
 *         (ledger_entries.account is Restrict; no_ledger_updates refuses edits).
 *         A retired account leaves every categorization list (the GET routes
 *         filter it, assign-coa refuses it, the auto-categorizer skips it).
 *         TIDY-01 (Alex, 2026-11-29): a retire is refused (409) while any plan
 *         or line of the caller in the account's book names its code
 *         (movePlans.ts RETIRE_PLANS_WORDS); restore is unchanged.
 *       — move plans (TIDY-01): { movePlansTo: code }, ALONE (readMoveBody —
 *         { archived } alone, or this alone; anything else refused by name).
 *         The target — an ACTIVE account of the same book and family, not
 *         this one — is decided by the pure rule (movePlansTarget); then, in
 *         ONE transaction, every operations_routines and operations_routine_steps
 *         row of the caller in this book on this code is read (plansWhere),
 *         each checked by the money rule (planMoney — its own amount with the
 *         target account, against the account's book; Alex, 2026-11-30: the
 *         move is a writer of a plan's money, W9) — any refusal refuses the
 *         whole move by name, each refused row's name and the rule's words,
 *         nothing written — and its coa_code written to the rule's answer, by
 *         id, and nothing else; audited after the commit with every row's code
 *         before → after.
 *         Postings in Books are not moved — reclassify moves a balance.
 *
 * Same auth chain on both: verified email → user → tab:books → the account is
 * the user's (defensive 404).
 */

async function ownedAccount(userId: string, id: string): Promise<ChartAccountRow | null> {
  const r = await prisma.chart_of_accounts.findFirst({
    where: { id, userId },
    select: {
      id: true, userId: true, entity_id: true, entity_type: true, code: true, name: true,
      account_type: true, balance_type: true, sub_type: true, module: true, settled_balance: true, is_archived: true,
    },
  });
  return r ? { ...r, userId: r.userId ?? userId } : null;
}

function serialize(updated: ChartAccountRow) {
  return {
    id: updated.id,
    code: updated.code,
    name: updated.name,
    accountType: updated.account_type,
    balanceType: updated.balance_type,
    subType: updated.sub_type,
    settledBalance: Number(updated.settled_balance),
    entity_id: updated.entity_id,
    entity_type: updated.entity_type,
    is_archived: updated.is_archived,
  };
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const { name, code, subType } = body ?? {};
    const family = body?.family ?? body?.accountType;

    const existing = await ownedAccount(user.id, id);
    if (!existing) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const updated = await renameAccount(prismaChartDb(prisma, user.id), {
      userId: user.id,
      entity: { id: existing.entity_id, entity_type: existing.entity_type },
      account: existing,
      name,
      code,
      family,
      subType,
    });

    return NextResponse.json({ success: true, account: serialize(updated) });
  } catch (error) {
    return failClosedResponse('COA update', 'Failed to update account', error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    // TIDY-01 (Alex, 2026-11-29): { archived } alone, as it always was, or { movePlansTo } alone — read by the one rule (movePlans.ts readMoveBody).
    const read = readMoveBody(body);
    if (!read.ok) {
      return NextResponse.json({ error: read.words, ...(read.field === null ? {} : { field: read.field }) }, { status: 400 });
    }

    const existing = await ownedAccount(user.id, id);
    if (!existing) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    // TIDY-01 (Alex, 2026-11-29): MOVE PLANS — the target decided by the pure rule over this book's active accounts; then ONE transaction reads every
    // routine and line of the caller in this book on this code and writes each one's coa_code to the target's, by id and the caller (SEC-02); audited after the commit.
    if (read.body.kind === 'move') {
      const active = await prisma.chart_of_accounts.findMany({
        where: { userId: user.id, entity_id: existing.entity_id, is_archived: false },
        select: { id: true, code: true, name: true, account_type: true },
      });
      const picked = movePlansTarget(existing, read.body.code, active);
      if (!picked.ok) {
        return NextResponse.json({ error: picked.words, field: 'movePlansTo' }, { status: 400 });
      }
      const target = picked.target;
      // TIDY-01 (Alex, 2026-11-30): the account's book — every moved row's money is checked against it (W9); an entity that is not the caller's → 404.
      const book = await loadPlanBook(prisma, user.id, existing.entity_id);
      if (!book) {
        return NextResponse.json({ error: 'Account not found' }, { status: 404 });
      }
      const where = plansWhere(user.id, existing);
      const fields = { amount: 'budget_amount', account: 'coa_code' } as const;
      const valueOf = (checked: ReturnType<typeof planMoney>) => {
        if ('error' in checked) throw new Error(`chart PATCH: a row the money rule refused reached the write — ${checked.error.message}`);
        return checked.value;
      };
      const moved = await prisma.$transaction(async (tx) => {
        const routines = await tx.operations_routines.findMany({ where, select: { id: true, name: true, budget_amount: true, coa_code: true } });
        const lines = await tx.operations_routine_steps.findMany({ where, select: { id: true, routine_id: true, activity: true, budget_amount: true, coa_code: true } });
        // Every row through the money rule BEFORE any write — its own amount with the target account; any refusal refuses the whole move, by name.
        const routineMoney = routines.map((r) => ({ row: r, checked: planMoney({ amount: r.budget_amount === null ? null : r.budget_amount.toString(), account: target.code }, book, 'routine', fields) }));
        const lineMoney = lines.map((l) => ({ row: l, checked: planMoney({ amount: l.budget_amount === null ? null : l.budget_amount.toString(), account: target.code }, book, 'line', fields) }));
        const refused = [
          ...routineMoney.flatMap((m) => ('error' in m.checked ? [{ name: m.row.name, words: m.checked.error.message }] : [])),
          ...lineMoney.flatMap((m) => ('error' in m.checked ? [{ name: m.row.activity, words: m.checked.error.message }] : [])),
        ];
        if (refused.length > 0) return { ok: false as const, refused };
        const routineRows: { readonly id: string; readonly before: string | null; readonly after: string | null }[] = [];
        for (const { row: r, checked } of routineMoney) {
          const money = valueOf(checked);
          const after = await tx.operations_routines.update({ where: { id: r.id, user_id: user.id }, data: { coa_code: money.coaCode }, select: { id: true, coa_code: true } });
          routineRows.push({ id: r.id, before: r.coa_code, after: after.coa_code });
        }
        const lineRows: { readonly id: string; readonly routine_id: string; readonly before: string | null; readonly after: string | null }[] = [];
        for (const { row: l, checked } of lineMoney) {
          const money = valueOf(checked);
          const after = await tx.operations_routine_steps.update({ where: { id: l.id, user_id: user.id }, data: { coa_code: money.coaCode }, select: { id: true, coa_code: true } });
          lineRows.push({ id: l.id, routine_id: l.routine_id, before: l.coa_code, after: after.coa_code });
        }
        return { ok: true as const, routines: routineRows, lines: lineRows };
      });
      if (!moved.ok) {
        return NextResponse.json({ error: moveRefusedWords(moved.refused), field: 'movePlansTo' }, { status: 400 });
      }
      const plans = plansNaming(moved.routines, moved.lines);
      if (plans === 0) {
        return NextResponse.json({ success: true, moved: { plans: 0, lines: 0 }, words: noPlansWords(existing.code) });
      }
      const words = movedPlansWords(plans, existing, target);
      await writeAuditLog({
        actor: { user_id: user.id, email: userEmail, type: 'human_user' },
        action: { type: 'operations_routine_updated', description: words },
        target: { table: 'chart_of_accounts', id: existing.id },
        payload: {
          before: { coa_code: existing.code },
          after: { coa_code: target.code },
          metadata: { account: { id: existing.id, code: existing.code, name: existing.name }, target: { id: target.id, code: target.code, name: target.name }, routines: moved.routines, lines: moved.lines },
        },
      });
      return NextResponse.json({ success: true, moved: { plans, lines: moved.lines.length }, words });
    }

    // TIDY-01 (Alex, 2026-11-29): a RETIRE waits for the plans — refused while any routine or line of the caller in this book names the code (the move's
    // own filter); retireAccount and restore are unchanged.
    if (read.body.archived && !existing.is_archived) {
      const where = plansWhere(user.id, existing);
      const [routines, lines] = await Promise.all([
        prisma.operations_routines.findMany({ where, select: { id: true } }),
        prisma.operations_routine_steps.findMany({ where, select: { routine_id: true } }),
      ]);
      const naming = plansNaming(routines, lines);
      if (naming > 0) {
        return NextResponse.json({ error: RETIRE_PLANS_WORDS(naming, existing.code, existing.name) }, { status: 409 });
      }
    }

    const updated = await retireAccount(prismaChartDb(prisma, user.id), existing, read.body.archived);

    return NextResponse.json({
      success: true,
      account: { id: updated.id, code: updated.code, is_archived: updated.is_archived },
    });
  } catch (error) {
    return failClosedResponse('COA archive', 'Failed to update archive state', error);
  }
}
