import type { PrismaClient } from '@prisma/client';
import type { ChartItemDb, DatedBookPlans, NewChartItem } from './chartItems';

/**
 * ONELIST-01 (Alex, 2026-12-22) — the Prisma binding of the item port (chartItems.ts ChartItemDb), as prismaSubAccountDb.ts binds
 * the sub-account's. A route hands the client in; the rule never imports prisma. Every read names the caller: an item is read by
 * its user AND its sub-account, never by its sub-account alone.
 */

type Client = Pick<PrismaClient, 'chart_of_items'>;

const SELECT = { id: true, userId: true, sub_account_id: true, code: true, name: true, is_archived: true } as const;

export function prismaChartItemDb(client: Client): ChartItemDb {
  return {
    async listOfSubAccount(userId, subAccountId) {
      return client.chart_of_items.findMany({ where: { userId, sub_account_id: subAccountId }, select: SELECT, orderBy: { code: 'asc' } });
    },
    async insert(row: NewChartItem) {
      return client.chart_of_items.create({
        data: { userId: row.userId, sub_account_id: row.sub_account_id, code: row.code, name: row.name, created_by: row.created_by },
        select: SELECT,
      });
    },
  };
}

type PlansClient = Pick<PrismaClient, 'operations_routines' | 'operations_routine_steps' | 'planned_item_vendors'>;

/**
 * The plans of ONE book as the retire rule reads them (chartItems.ts plansUsing): the caller's routines in the book, every line of
 * those routines — the rule keeps the active ones — and, for an item, every vendor row of those routines and lines. Every read names
 * the caller (user_id); the lines and the vendor rows are read by the routines' own ids, so each one's plan is read with it.
 * ONELIST-02 (Alex, 2026-12-22): and each plan's first and last day (start_date, end_date) — the clean list splits an account's plans on a day by them (cleanList.ts).
 */
export async function readBookPlans(client: PlansClient, userId: string, book: { readonly id: string; readonly entityType: string }, withVendors: boolean): Promise<DatedBookPlans> {
  const routines = await client.operations_routines.findMany({ where: { user_id: userId, entity_id: book.id }, select: { id: true, name: true, coa_code: true, start_date: true, end_date: true } });
  const routineIds = routines.map((r) => r.id);
  const lines = await client.operations_routine_steps.findMany({
    where: { user_id: userId, routine_id: { in: routineIds } },
    select: { id: true, routine_id: true, activity: true, items: true, coa_code: true, is_active: true },
  });
  const vendors = !withVendors ? [] : await client.planned_item_vendors.findMany({
    where: { user_id: userId, OR: [{ routine_id: { in: routineIds } }, { step_id: { in: lines.map((l) => l.id) } }] },
    select: { routine_id: true, step_id: true, items: true },
  });
  return { entityType: book.entityType, routines, lines, vendors };
}
