/**
 * BOOKS-01 (Alex, 2026-11-11 12:08: "get bookkeeping full proof") — THE QUERIES under the statements
 * (src/lib/books/statements.ts), and their SIX READS (LINEDRILL-01, Alex, 2026-12-22 — five until then; STATEMENTS-02, Alex, 2026-12-20 — three until then, under ONE query
 * text; WORTH-01, Alex, 2026-12-20 — two until then; INCOME-01, Alex, 2026-12-18 — one until then):
 *     readStatements          a YEAR's                                   (/api/statements, /api/cpa-export)
 *     readPeriodRows          a SPAN's, by the ENTRY's book              (/api/income)
 *     readOwnAccountRows      a BOOK's OWN ACCOUNTS through a day        (/api/balance-sheet)
 *     readOwnAccountSpanRows  a BOOK's OWN ACCOUNTS over a span          (/api/statement — its profit and loss and its equity)
 *     readCashFlowLines       the LINES OF THE ENTRIES THAT TOUCHED CASH, by month and chart row (/api/statement — its cash flow) · readRowSpanLines  ONE CHART ROW's LINES over a span, each with its entry (/api/statement/entries)
 * THREE query texts (TWO until LINEDRILL-01, 2026-12-22): summedRows, under the first four — no route sums a statement's rows any other way — and the cash flow's
 * own, under the fifth (its rows are a month's and a chart row's, with the row's book and normal balance: a cash flow is
 * read by what each entry that touched cash moved it for, which no account's sum says); and the one row's lines', under the sixth — lines, not sums.
 * summedRows: rows of summed debits and credits from ledger_entries × journal_entries × chart_of_accounts, grouped by
 * ACCOUNT only — never by month, never by entry-book — under the standing filters (the cash flow's text and the one row's lines' hold them too,
 * word for word):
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
 * One row set for a book's own accounts over a span (STATEMENTS-02): from <= je.date <= through, on the chart rows of the
 * books asked for (coa.entity_id IN …), the closing entry out — the rows a book's profit and loss and its equity lines are
 * built from, on the same lines as its balance sheet.
 * The cash flow's lines (STATEMENTS-02): every line of the live entries dated from through `through` that hold a line on
 * one of the cash rows asked for, summed by month ('YYYY-MM' of je.date) and by chart row — the cash rows' own lines
 * among them. One chart row's lines over a span (LINEDRILL-01, 2026-12-22): each live line on the row asked for (le.account_id), dated from through `through`, the closing entry out — the lines that row's figure on a statement sums, listed, never summed.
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

/** The words a read of a book's own accounts over a span that was asked with no book throws with (STATEMENTS-02). */
export const NO_SPAN_BOOK_ASKED_WORDS = 'statements: the accounts of a book over a span were asked for with no book';

/**
 * A BOOK'S OWN ACCOUNTS, OVER A SPAN (STATEMENTS-02, Alex, 2026-12-20). The summed rows of every chart row whose book — the
 * ACCOUNT's own book, coa.entity_id — is one of `entityIds`, over every live line on it dated `from` through `through`,
 * whatever book the line's entry is in, with the closing entry left out, as the span's read leaves it out: the rows a book's
 * profit and loss (statements.ts incomeStatementOf) and its equity lines are built from — the same lines its balance sheet
 * stands on (readOwnAccountRows). The standing filters word for word; the same ONE query text (summedRows) — no second
 * query, no join of its own. `from` and `through` are days the route has checked. `entityIds` are books of the caller's the
 * route read under its gate: one at least, each a string — else thrown by name, never read as "every book" or as none. It
 * writes nothing.
 */
export async function readOwnAccountSpanRows(db: Db, input: { readonly userId: string; readonly entityIds: readonly string[]; readonly from: string; readonly through: string }): Promise<StatementRow[]> {
  const { userId, entityIds, from, through } = input;
  if (entityIds.length === 0) throw new Error(NO_SPAN_BOOK_ASKED_WORDS);
  for (const id of entityIds) {
    if (typeof id !== 'string') throw new Error(`statements: the accounts of a book over a span were asked for with a book id that is not a string — ${JSON.stringify(id)}`);
  }

  const rows = await summedRows(db, Prisma.join([
    // The standing filters, word for word — the caller's entries, live ones only (not a reversal, not reversed).
    Prisma.sql`je."userId" = ${userId}`,
    Prisma.sql`je.is_reversal = false`,
    Prisma.sql`je.reversed_by_entry_id IS NULL`,
    // The books asked for, by the ACCOUNT's own book — never the entry's.
    Prisma.sql`coa.entity_id IN (${Prisma.join(entityIds)})`,
    // The span, both ends in — and a closing entry left out, by name.
    Prisma.sql`je.date >= ${from}::date`,
    Prisma.sql`je.date <= ${through}::date`,
    Prisma.sql`je.source_type <> 'year_end_close'`,
  ], ' AND '));
  return rows.map(statementRowOf);
}

/** One row of the cash flow's read: a month's lines on one chart row, of the entries that touched cash — with the row's book and normal balance. */
export interface CashFlowLineRow {
  /** 'YYYY-MM' of the entries' day. */
  readonly month: string;
  /** chart_of_accounts.id — a cash row's own lines are told apart by it. */
  readonly rowId: string;
  /** The row's book — chart_of_accounts.entity_id. */
  readonly bookId: string;
  readonly code: string;
  readonly name: string;
  /** chart_of_accounts.account_type, as stored. */
  readonly type: string;
  /** chart_of_accounts.balance_type, as stored — the row's normal balance. */
  readonly normal: string;
  /** Integer cents. */
  readonly debits: number;
  /** Integer cents. */
  readonly credits: number;
}

interface CashFlowSummedRow {
  month: string;
  row_id: string;
  book_id: string;
  code: string;
  name: string;
  type: string;
  normal: string;
  debits: string;
  credits: string;
}

/** The words a cash flow's read that was asked with no cash row throws with (STATEMENTS-02). */
export const NO_CASH_ROW_ASKED_WORDS = 'statements: the lines of a cash flow were asked for with no cash row';

/**
 * THE CASH FLOW'S LINES (STATEMENTS-02, Alex, 2026-12-20). Every line of the caller's live entries dated `from` through
 * `through` that hold a line on one of `cashRowIds` (chart_of_accounts.id), summed by month — 'YYYY-MM' of the entry's day,
 * to_char on the date itself — and by chart row: each row with its book, code, name, account type and normal balance, its
 * debits and its credits. The cash rows' own lines are among them (told apart by rowId); every other line is what the entry
 * moved the cash for. ONE query, the cash flow's own text — the standing filters word for word, the span both ends in, each
 * day cast to date (no server-zone arithmetic). `from` and `through` are days the route has checked; `cashRowIds` are the
 * caller's chart rows the route read under its gate: one at least, each a string — else thrown by name. It writes nothing.
 */
export async function readCashFlowLines(db: Db, input: { readonly userId: string; readonly cashRowIds: readonly string[]; readonly from: string; readonly through: string }): Promise<CashFlowLineRow[]> {
  const { userId, cashRowIds, from, through } = input;
  if (cashRowIds.length === 0) throw new Error(NO_CASH_ROW_ASKED_WORDS);
  for (const id of cashRowIds) {
    if (typeof id !== 'string') throw new Error(`statements: the lines of a cash flow were asked for with a cash row id that is not a string — ${JSON.stringify(id)}`);
  }

  const where = Prisma.join([
    // The standing filters, word for word — the caller's entries, live ones only (not a reversal, not reversed).
    Prisma.sql`je."userId" = ${userId}`,
    Prisma.sql`je.is_reversal = false`,
    Prisma.sql`je.reversed_by_entry_id IS NULL`,
    // The span, both ends in.
    Prisma.sql`je.date >= ${from}::date`,
    Prisma.sql`je.date <= ${through}::date`,
    // The entries that touched cash: a line of theirs on one of the cash rows asked for.
    Prisma.sql`EXISTS (SELECT 1 FROM ledger_entries cash WHERE cash.journal_entry_id = je.id AND cash.account_id IN (${Prisma.join(cashRowIds.map((id) => Prisma.sql`${id}::uuid`))}))`,
  ], ' AND ');
  const rows = await db.$queryRaw<CashFlowSummedRow[]>`
    SELECT
      to_char(je.date, 'YYYY-MM') AS month,
      coa.id::text AS row_id,
      coa.entity_id AS book_id,
      coa.code,
      coa.name,
      coa.account_type AS type,
      coa.balance_type AS normal,
      COALESCE(SUM(CASE WHEN le.entry_type = 'D' THEN le.amount ELSE 0 END), 0)::text AS debits,
      COALESCE(SUM(CASE WHEN le.entry_type = 'C' THEN le.amount ELSE 0 END), 0)::text AS credits
    FROM ledger_entries le
    JOIN journal_entries je ON le.journal_entry_id = je.id
    JOIN chart_of_accounts coa ON le.account_id = coa.id
    WHERE ${where}
    GROUP BY to_char(je.date, 'YYYY-MM'), coa.id, coa.entity_id, coa.code, coa.name, coa.account_type, coa.balance_type
    ORDER BY month ASC, coa.code ASC, coa.name ASC
  `;
  return rows.map((r) => ({ month: r.month, rowId: r.row_id, bookId: r.book_id, code: r.code, name: r.name, type: r.type, normal: r.normal, debits: Number(r.debits), credits: Number(r.credits) }));
}

/** One live line on one chart row, with its entry (LINEDRILL-01): what the row's figure on a statement sums, listed. */
export interface RowSpanLine {
  /** journal_entries.id — the entry the line is on. */
  readonly id: string;
  /** The entry's day, 'YYYY-MM-DD' — to_char on the date itself. */
  readonly day: string;
  /** journal_entries.description, as stored. */
  readonly description: string;
  /** ledger_entries.entry_type: D a debit, C a credit. */
  readonly side: 'D' | 'C';
  /** Integer cents — ledger_entries.amount. */
  readonly amount: number;
}

interface RowSpanLineRow {
  id: string;
  day: string;
  description: string;
  side: string;
  amount: string;
}

/**
 * ONE CHART ROW'S LINES OVER A SPAN (LINEDRILL-01, Alex, 2026-12-22). Every live line on the chart row `rowId`
 * (chart_of_accounts.id) dated `from` through `through`, each with its entry's id, day and description, the line's side and
 * its amount: the standing filters word for word and in readOwnAccountSpanRows's order — the caller by id, the row named by
 * its id where that read names the account's own book — the span both ends in, the closing entry left out, so these are
 * exactly the lines that row's figure on a statement sums (readOwnAccountSpanRows sums them by coa.id). Ordered by the
 * entry's day, then its created_at, then its id, then the line's own id (LINEDRILL-01b, 2026-12-22). ONE query, its own text — lines, never sums. `from` and `through` are days
 * the route has checked; `rowId` is the caller's chart row the route read under its gate — a string, else thrown by name.
 * A line whose side is neither D nor C is thrown by name, never read as either. It writes nothing.
 */
export async function readRowSpanLines(db: Db, input: { readonly userId: string; readonly rowId: string; readonly from: string; readonly through: string }): Promise<RowSpanLine[]> {
  const { userId, rowId, from, through } = input;
  if (typeof rowId !== 'string') throw new Error(`statements: the lines of a chart row were asked for with a row id that is not a string — ${JSON.stringify(rowId)}`);

  const where = Prisma.join([
    // The standing filters, word for word — the caller's entries, live ones only (not a reversal, not reversed).
    Prisma.sql`je."userId" = ${userId}`,
    Prisma.sql`je.is_reversal = false`,
    Prisma.sql`je.reversed_by_entry_id IS NULL`,
    // The one chart row asked for, by its id — where the span's read names the account's own book.
    Prisma.sql`le.account_id = ${rowId}::uuid`,
    // The span, both ends in — and a closing entry left out, by name.
    Prisma.sql`je.date >= ${from}::date`,
    Prisma.sql`je.date <= ${through}::date`,
    Prisma.sql`je.source_type <> 'year_end_close'`,
  ], ' AND ');
  const rows = await db.$queryRaw<RowSpanLineRow[]>`
    SELECT
      je.id,
      to_char(je.date, 'YYYY-MM-DD') AS day,
      je.description,
      le.entry_type AS side,
      le.amount::text AS amount
    FROM ledger_entries le
    JOIN journal_entries je ON le.journal_entry_id = je.id
    WHERE ${where}
    ORDER BY je.date ASC, je.created_at ASC, je.id ASC, le.id ASC
  `;
  return rows.map((r) => {
    if (r.side !== 'D' && r.side !== 'C') throw new Error(`statements: a line of entry ${r.id} on the chart row asked for is side ${JSON.stringify(r.side)} — neither D nor C`);
    return { id: r.id, day: r.day, description: r.description, side: r.side, amount: Number(r.amount) };
  });
}
