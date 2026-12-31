/**
 * ownAccountDays — THE ACCOUNTS OF A BOOK, DAY BY DAY (DASH-06, 2026-12-31): what each account of a book moved by on each day of
 * a span, summed from the books. Its one caller is GET /api/balance-sheet/days (src/app/api/balance-sheet/days/route.ts), after
 * that route's gate; what it answers is drawn by the chart of /home (src/lib/home/worthChart.ts).
 *
 * A BALANCE SHEET'S OWN LINES, CUT BY DAY. readOwnAccountRows (statementsRead.ts) sums every live line on a book's own accounts
 * through one day. This read sums the same lines a day at a time, from a span's first day through its last — so the balance sheet
 * of the day before the span, with each day's sums added to it, is the balance sheet of the span's last day, account by account.
 * The chart holds that tie, or is refused by name (worthChart.ts worthDaysOf). The filters are that read's, word for word: the
 * caller's entries, live ones only (not a reversal, not reversed), on the accounts of the books asked for — by the ACCOUNT's own
 * book, whatever book its entry is in — and closing entries stay in. What is added is the span's first day: both ends are in.
 *
 * ONE QUERY, ITS OWN TEXT, IN A FILE OF ITS OWN: how many queries statementsRead.ts holds is counted by the tests of the steps
 * that wrote them, and does not change. One row for each account on each day it moved — a day with no line of it has no row — in
 * the order day, book, code, name. A day is the entry's date in words of its own ('YYYY-MM-DD'; the column holds no clock, so no
 * zone can move it). The sums arrive as text and are read as numbers; one that is not whole cents is refused where it is read, by
 * statements.ts. It writes nothing.
 */
import { Prisma, type PrismaClient } from '@prisma/client';
import type { StatementRow } from './statements';

type Db = Pick<PrismaClient, '$queryRaw'>;

/** One account on one day: that day's summed debits and credits, the day ('YYYY-MM-DD'), and the account's own book. */
export interface OwnAccountDayRow extends StatementRow {
  readonly day: string;
  readonly bookId: string;
}

interface DaySummedRow {
  day: string;
  book_id: string;
  code: string;
  name: string;
  type: string;
  debits: string;
  credits: string;
}

/** The words a read that was asked with no book throws with. */
export const NO_DAYS_BOOK_ASKED_WORDS = 'statements: the accounts of a book day by day were asked for with no book';

/**
 * THE READ. `userId` is the caller; `entityIds` are books of the caller's the route read under its gate — one at least, each a
 * string, else thrown by name before anything is read: never taken as every book, nor as none. `from` and `through` are days the
 * route has checked, in order.
 */
export async function readOwnAccountDayRows(db: Db, input: { readonly userId: string; readonly entityIds: readonly string[]; readonly from: string; readonly through: string }): Promise<OwnAccountDayRow[]> {
  const { userId, entityIds, from, through } = input;
  if (entityIds.length === 0) throw new Error(NO_DAYS_BOOK_ASKED_WORDS);
  for (const id of entityIds) {
    if (typeof id !== 'string') throw new Error(`statements: the accounts of a book day by day were asked for with a book id that is not a string — ${JSON.stringify(id)}`);
  }

  const where = Prisma.join([
    // The standing filters, word for word — the caller's entries, live ones only (not a reversal, not reversed).
    Prisma.sql`je."userId" = ${userId}`,
    Prisma.sql`je.is_reversal = false`,
    Prisma.sql`je.reversed_by_entry_id IS NULL`,
    // The books asked for, by the ACCOUNT's own book — never the entry's.
    Prisma.sql`coa.entity_id IN (${Prisma.join(entityIds)})`,
    // The span, both ends in — closing entries stay in.
    Prisma.sql`je.date >= ${from}::date`,
    Prisma.sql`je.date <= ${through}::date`,
  ], ' AND ');
  const rows = await db.$queryRaw<DaySummedRow[]>`
    SELECT
      to_char(je.date, 'YYYY-MM-DD') AS day,
      coa.entity_id AS book_id,
      coa.code,
      coa.name,
      coa.account_type AS type,
      COALESCE(SUM(CASE WHEN le.entry_type = 'D' THEN le.amount ELSE 0 END), 0)::text AS debits,
      COALESCE(SUM(CASE WHEN le.entry_type = 'C' THEN le.amount ELSE 0 END), 0)::text AS credits
    FROM ledger_entries le
    JOIN journal_entries je ON le.journal_entry_id = je.id
    JOIN chart_of_accounts coa ON le.account_id = coa.id
    WHERE ${where}
    GROUP BY je.date, coa.id, coa.entity_id, coa.code, coa.name, coa.account_type
    ORDER BY je.date ASC, coa.entity_id ASC, coa.code ASC, coa.name ASC
  `;
  return rows.map((r) => ({ day: r.day, bookId: r.book_id, code: r.code, name: r.name, type: r.type, debits: Number(r.debits), credits: Number(r.credits) }));
}
