/**
 * BOOKS-01 (Alex, 2026-11-11 12:08: "get bookkeeping full proof") — THE ONE QUERY under the statements
 * (src/lib/books/statements.ts), and its THREE READS (WORTH-01, Alex, 2026-12-20 — two until then; INCOME-01, Alex,
 * 2026-12-18 — one until then): a YEAR's — readStatements (/api/statements, /api/cpa-export) — a SPAN's — readPeriodRows
 * (/api/income) — and a BOOK's OWN ACCOUNTS through a day — readOwnAccountRows (/api/balance-sheet). No route sums a
 * statement's rows any other way.
 * Rows of summed debits and credits from ledger_entries × journal_entries × chart_of_accounts, grouped by ACCOUNT
 * only — never by month, never by entry-book — under the standing filters:
 *     je."userId" = the user · je.is_reversal = false · je.reversed_by_entry_id IS NULL ·
 *     je.entity_id = the book, when one is asked for (the ENTRY's book — see statements.ts, WHY IT BALANCES).
 * Two row sets for a year:
 *     toDate   — je.date <= Dec 31.
 *     inPeriod — Jan 1 <= je.date <= Dec 31 AND je.source_type <> 'year_end_close'. A closing entry is dated Dec 31
 *                of the year it closes (src/app/api/year-end-close/route.ts) and would zero that year's income
 *                statement; the budget report leaves it out the same way (src/lib/budget/reportReads.ts readActuals).
 *                It STAYS in toDate — that is how a closed year's earnings reach equity.
 * One row set for a span: from <= je.date <= to in the books asked for (je.entity_id IN …), the closing entry out.
 * One row set for a book's own accounts (WORTH-01): je.date <= the day, on the chart rows of the books asked for — the
 * ACCOUNT's book (coa.entity_id IN …), not the entry's — closing entries in.
 * A day is a 'YYYY-MM-DD' string cast to date (journal_entries.date is @db.Date; no server-zone arithmetic).
 * Not pure: it reads through Prisma. Every read is the caller's own — je."userId", and the book by id AND userId.
 * The routes keep their gates and their own book-belongs-to-the-user checks; the year's read asks for the book's name
 * again by the same two columns, and a book it cannot find is a fault, by name — never an empty statement.
 */
import { Prisma, type PrismaClient } from '@prisma/client';
import type { StatementRow } from './statements';

type Db = Pick<PrismaClient, '$queryRaw' | 'entities'>;

/** What a statement covers: the year, the last day its balance sheet runs through, and the book (null and null: all books). */
export interface StatementScope {
  readonly year: number;
  /** 'YYYY-12-31' */
  readonly through: string;
  readonly entityId: string | null;
  readonly entityName: string | null;
}

export interface StatementsRead {
  readonly scope: StatementScope;
  /** Every live entry through the year's last day — closing entries in. */
  readonly toDate: StatementRow[];
  /** The year's live entries — closing entries out. */
  readonly inPeriod: StatementRow[];
}

interface SummedRow {
  code: string;
  name: string;
  type: string;
  debits: string;
  credits: string;
}

/** The words a book that is not the caller's throws with. */
export const BOOK_NOT_FOUND_WORDS = 'statements: the book asked for is not one of the caller\'s books';

/** One account per row: its summed debits and credits over the entries the WHERE keeps. */
function summedRows(db: Db, where: Prisma.Sql): Promise<SummedRow[]> {
  return db.$queryRaw<SummedRow[]>`
    SELECT
      coa.code,
      coa.name,
      coa.account_type AS type,
      COALESCE(SUM(CASE WHEN le.entry_type = 'D' THEN le.amount ELSE 0 END), 0)::text AS debits,
      COALESCE(SUM(CASE WHEN le.entry_type = 'C' THEN le.amount ELSE 0 END), 0)::text AS credits
    FROM ledger_entries le
    JOIN journal_entries je ON le.journal_entry_id = je.id
    JOIN chart_of_accounts coa ON le.account_id = coa.id
    WHERE ${where}
    GROUP BY coa.id, coa.code, coa.name, coa.account_type
    ORDER BY coa.code ASC, coa.name ASC
  `;
}

/** The sums arrive as text (bigint cents); each is read as a number and checked whole by the statements' own rule. */
const statementRowOf = (r: SummedRow): StatementRow => ({ code: r.code, name: r.name, type: r.type, debits: Number(r.debits), credits: Number(r.credits) });

/**
 * THE READ. `year` is a whole year the route has checked (2000–2100); `entityId` null is all books.
 * Answers the scope and the two row sets the statements are built from.
 */
export async function readStatements(db: Db, input: { readonly userId: string; readonly entityId: string | null; readonly year: number }): Promise<StatementsRead> {
  const { userId, entityId, year } = input;
  if (!Number.isSafeInteger(year)) throw new Error(`statements: ${String(year)} is not a year`);
  const firstDay = `${year}-01-01`;
  const lastDay = `${year}-12-31`;

  let entityName: string | null = null;
  if (entityId !== null) {
    const book = await db.entities.findFirst({ where: { id: entityId, userId }, select: { name: true } });
    if (book === null) throw new Error(BOOK_NOT_FOUND_WORDS);
    entityName = book.name;
  }

  // The standing filters — the caller's entries, live ones only (not a reversal, not reversed), the entry's book when asked.
  const standing: Prisma.Sql[] = [
    Prisma.sql`je."userId" = ${userId}`,
    Prisma.sql`je.is_reversal = false`,
    Prisma.sql`je.reversed_by_entry_id IS NULL`,
  ];
  if (entityId !== null) standing.push(Prisma.sql`je.entity_id = ${entityId}`);

  const [toDate, inPeriod] = await Promise.all([
    // toDate: everything through the last day — closing entries stay in.
    summedRows(db, Prisma.join([...standing, Prisma.sql`je.date <= ${lastDay}::date`], ' AND ')),
    // inPeriod: the year's entries — a closing entry is left out, by name.
    summedRows(db, Prisma.join([
      ...standing,
      Prisma.sql`je.date >= ${firstDay}::date`,
      Prisma.sql`je.date <= ${lastDay}::date`,
      Prisma.sql`je.source_type <> 'year_end_close'`,
    ], ' AND ')),
  ]);

  return {
    scope: { year, through: lastDay, entityId, entityName },
    toDate: toDate.map(statementRowOf),
    inPeriod: inPeriod.map(statementRowOf),
  };
}

/** The words a span's read that was asked with no book throws with. */
export const NO_BOOK_ASKED_WORDS = 'statements: the rows of a span were asked for with no book';

/**
 * THE SPAN'S READ (INCOME-01, Alex, 2026-12-18). The summed rows of the caller's live entries dated `from` through
 * `to` in the books asked for — the ENTRY's book one of `entityIds` — with the closing entry out, as the year's
 * inPeriod leaves it out: the rows an income statement of that span is built from (statements.ts
 * incomeStatementOf). The same ONE query text (summedRows) — no second query, no join of its own.
 * `from` and `to` are days the route has checked. `entityIds` are books of the caller's the route read under its
 * gate: one at least, each a string — else thrown by name, never read as "every book" or as none. It writes nothing.
 */
export async function readPeriodRows(db: Db, input: { readonly userId: string; readonly entityIds: readonly string[]; readonly from: string; readonly to: string }): Promise<StatementRow[]> {
  const { userId, entityIds, from, to } = input;
  if (entityIds.length === 0) throw new Error(NO_BOOK_ASKED_WORDS);
  for (const id of entityIds) {
    if (typeof id !== 'string') throw new Error(`statements: the rows of a span were asked for with a book id that is not a string — ${JSON.stringify(id)}`);
  }

  const rows = await summedRows(db, Prisma.join([
    // The standing filters, said for this read — the caller's entries, live ones only (not a reversal, not reversed).
    Prisma.sql`je."userId" = ${userId}`,
    Prisma.sql`je.is_reversal = false`,
    Prisma.sql`je.reversed_by_entry_id IS NULL`,
    // The books asked for, by the ENTRY's book.
    Prisma.sql`je.entity_id IN (${Prisma.join(entityIds)})`,
    // The span, both ends in — and a closing entry left out, by name.
    Prisma.sql`je.date >= ${from}::date`,
    Prisma.sql`je.date <= ${to}::date`,
    Prisma.sql`je.source_type <> 'year_end_close'`,
  ], ' AND '));
  return rows.map(statementRowOf);
}

/** The words a read of a book's own accounts that was asked with no book throws with (WORTH-01). */
export const NO_OWN_BOOK_ASKED_WORDS = 'statements: the accounts of a book were asked for with no book';

/**
 * A BOOK'S OWN ACCOUNTS, THROUGH A DAY (WORTH-01, Alex, 2026-12-20). The summed rows of every chart row whose book — the
 * ACCOUNT's own book, coa.entity_id — is one of `entityIds`, over every live line on it dated through `through`, whatever
 * book the line's entry is in, closing entries in (as the year's toDate keeps them): each account's whole balance in the
 * ledger — the figure the reconciliation reads (readBookSide.ts, one chart row summed by its own lines) — so a book's
 * balance sheet (statements.ts balanceSheetOf) meets the bank. The standing filters word for word; the same ONE query text
 * (summedRows) — no second query, no join of its own. Over whole entries a book's own accounts need not balance: a line of
 * one book's entry on another book's account is on the account's book here (statements.ts, WHY IT BALANCES), and the
 * difference says so. `through` is a day the route has checked. `entityIds` are books of the caller's the route read under
 * its gate: one at least, each a string — else thrown by name, never read as "every book" or as none. It writes nothing.
 */
export async function readOwnAccountRows(db: Db, input: { readonly userId: string; readonly entityIds: readonly string[]; readonly through: string }): Promise<StatementRow[]> {
  const { userId, entityIds, through } = input;
  if (entityIds.length === 0) throw new Error(NO_OWN_BOOK_ASKED_WORDS);
  for (const id of entityIds) {
    if (typeof id !== 'string') throw new Error(`statements: the accounts of a book were asked for with a book id that is not a string — ${JSON.stringify(id)}`);
  }

  const rows = await summedRows(db, Prisma.join([
    // The standing filters, word for word — the caller's entries, live ones only (not a reversal, not reversed).
    Prisma.sql`je."userId" = ${userId}`,
    Prisma.sql`je.is_reversal = false`,
    Prisma.sql`je.reversed_by_entry_id IS NULL`,
    // The books asked for, by the ACCOUNT's own book — never the entry's.
    Prisma.sql`coa.entity_id IN (${Prisma.join(entityIds)})`,
    // Through the day — closing entries stay in.
    Prisma.sql`je.date <= ${through}::date`,
  ], ' AND '));
  return rows.map(statementRowOf);
}
