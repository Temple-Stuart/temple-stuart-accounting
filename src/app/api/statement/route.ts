import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { tieOf } from '@/lib/books/bankTie';
import { balanceSheetOf, incomeStatementOf, type StatementLine } from '@/lib/books/statements';
import { readCashFlowLines, readOwnAccountSpanRows, type CashFlowLineRow } from '@/lib/books/statementsRead';
import { PERSONAL_FLOW_KEY, TRADING_CASH_CODE, TRADING_FLOW_KEY } from '@/lib/home/homeStatements';
import { spanInput } from '@/lib/operations/ledger';

/**
 * GET /api/statement?from=YYYY-MM-DD&through=YYYY-MM-DD — STATEMENTS-02 (Alex, 2026-12-20): EVERY book of the caller's over
 * a span of days, FROM THE BOOKS, in integer cents — each book's profit and loss and its equity lines, from the book's OWN
 * accounts (the lines its balance sheet stands on), and the cash flows: one per Business book, one for every Personal book,
 * and — DASH-07, 2027-01-01 — one for every Trading book.
 * Its one reader is /home's statements (src/components/home/statementReads.ts readStatements), which asks it from the one
 * Dates bar's first day through the balance sheets' second day. Until STATEMENTS-02 it answered ONE kind of book's income
 * statement (?book=&from=&to=), by the ENTRY's book (readPeriodRows) — STATEMENTS-01, Alex, 2026-12-20.
 *
 * THE GATE FIRST, exactly as /api/income holds it (src/app/api/income/route.ts): no verified email → 401
 *   { error: 'Unauthorized' }; no user → 404 { error: 'User not found' } — before any read. No tab gate, no paid call — no
 *   Plaid call: a bank account's tie is read from the books — and the path is not public (src/middleware.ts PUBLIC_PATHS
 *   does not name it). No write, no schema, no migration.
 * THE SPAN is the Time tab's own rule (src/lib/operations/ledger.ts spanInput — real days, in order, at most
 *   LEDGER_SPAN_MAX_DAYS) over from and through; a refused span answers 400 { error: 'Validation', field, message } — the
 *   field the param's own name (from, through), the message spanInput's words.
 * THE BOOKS are the caller's books — entities where userId = the caller: id, name, entity_type — by name, then id.
 * EACH BOOK'S FIGURES are the ONE statements functions over ONE statements read: readOwnAccountSpanRows (statementsRead.ts —
 *   every live line on the book's OWN chart rows dated from through `through`, whatever book its entry is in, the closing
 *   entry out), then incomeStatementOf (its revenue and expense lines, signed; nothing made absolute, nothing rounded) and
 *   balanceSheetOf's equity lines over the same rows (credits − debits, signed), each with its normal balance: the
 *   balance_type of the book's chart row of that code, as stored — the leaf read D and C and refused anything else by name
 *   for One truth's ties until TRUTHOFF-01 (2026-12-21); since, the reader checks these equity lines whole
 *   (src/components/home/statementReads.ts) and no statement works them.
 * THE CASH ROWS: the chart rows a depository bank account (accounts.type 'depository') is tied to, by the one tie
 *   (src/lib/books/bankTie.ts tieOf — the balance sheets' own), over the Banking tab's own list (the caller's links not
 *   retired, each with its accounts, as /api/balance-sheet reads it). A tie the books refuse is no cash row, and neither is
 *   a tie to a row that is not an asset — the balance sheets' One truth named both until TRUTHOFF-01 (2026-12-21); nothing
 *   on /home names them since.
 * A TRADING BOOK'S CASH ROWS (DASH-07, 2027-01-01) are those a bank account is tied to in it, then its own Trading Cash
 *   account: its chart row of the code TRADING_CASH_CODE, when that row is an asset — a closed trade is posted there, and a
 *   bank account need not be tied to it. Each row once.
 * THE CASH FLOWS: one per Business book (its cash rows), one for every Personal book (theirs, together), and one for every
 *   Trading book (theirs, together — DASH-07, 2027-01-01; none until then). Each: its cash rows (book, code, name), and
 *   for each month that holds a line ('YYYY-MM'), the cash rows'
 *   own debits and credits and every other line of the entries that touched them, summed by chart row (book, code, name,
 *   account type, normal balance, debits, credits) — readCashFlowLines (statementsRead.ts), one query a cash flow. With no
 *   cash row, no line is read and the cash flow holds no month.
 * THE ANSWER: { from, through, books: [{ id, name, type, revenue: [{ code, name, cents }], expenses: [{ code, name, cents }],
 *   equity: [{ code, name, normal, cents }], unclassified: [code] }], cash_flows: [{ key, rows: [{ book_id, code, name }],
 *   months: [{ month, cash_debits_cents, cash_credits_cents, lines: [{ book_id, code, name, type, normal, debits_cents,
 *   credits_cents }] }] }] } — key a Business book's id, PERSONAL_FLOW_KEY or TRADING_FLOW_KEY (homeStatements.ts — its
 *   reader's leaf). A code is the chart's as saved. No dollars, no float, no rounding.
 * A FAULT answers failClosedResponse — the raw error stays on the server.
 */

/** A statement's lines as the answer carries them: code, name, cents. */
const linesOf = (lines: readonly StatementLine[]) => lines.map((line) => ({ code: line.code, name: line.name, cents: line.amount }));

/** A cash row: the chart row's id (its lines are read by it), its book, its code and its name. */
interface CashRow {
  readonly id: string;
  readonly book_id: string;
  readonly code: string;
  readonly name: string;
}

/** A cash flow's months, from its read: each month's cash-row debits and credits, and every other line, in the read's order. */
function monthsOf(lines: readonly CashFlowLineRow[], rows: readonly CashRow[]) {
  const months: { month: string; cash_debits_cents: number; cash_credits_cents: number; lines: { book_id: string; code: string; name: string; type: string; normal: string; debits_cents: number; credits_cents: number }[] }[] = [];
  for (const line of lines) {
    let month = months.find((m) => m.month === line.month);
    if (month === undefined) {
      month = { month: line.month, cash_debits_cents: 0, cash_credits_cents: 0, lines: [] };
      months.push(month);
    }
    if (rows.some((row) => row.id === line.rowId)) {
      month.cash_debits_cents += line.debits;
      month.cash_credits_cents += line.credits;
    } else {
      month.lines.push({ book_id: line.bookId, code: line.code, name: line.name, type: line.type, normal: line.normal, debits_cents: line.debits, credits_cents: line.credits });
    }
  }
  return months;
}

export async function GET(request: NextRequest) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // The span, by the Time tab's rule — its second day is this route's through.
    const span = spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('through'));
    if (!span.ok) return NextResponse.json({ error: 'Validation', field: span.field === 'from' ? 'from' : 'through', message: span.message }, { status: 400 });
    const { from, to: through } = span;

    // The caller's books — by name, then id.
    const books = await prisma.entities.findMany({
      where: { userId: user.id },
      select: { id: true, name: true, entity_type: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });

    // The caller's chart rows in those books: each row's id (a cash row's lines are read by it), its normal balance, and — DASH-07 (2027-01-01) — its name and its type, for a Trading book's cash row no bank account names.
    const chart = books.length === 0 ? [] : await prisma.chart_of_accounts.findMany({
      where: { userId: user.id, entity_id: { in: books.map((book) => book.id) } },
      select: { id: true, entity_id: true, code: true, name: true, account_type: true, balance_type: true },
    });
    const rowOf = (bookId: string, code: string) => {
      const row = chart.find((r) => r.entity_id === bookId && r.code === code);
      if (row === undefined) throw new Error(`statement: book ${bookId} holds no chart row of the code ${JSON.stringify(code)} its own lines are on`);
      return row;
    };

    // Each book: its own accounts over the span — its profit and loss, and its equity lines with their normal balance.
    const answered = await Promise.all(books.map(async (book) => {
      const rows = await readOwnAccountSpanRows(prisma, { userId: user.id, entityIds: [book.id], from, through });
      const statement = incomeStatementOf(rows);
      return {
        id: book.id,
        name: book.name,
        type: book.entity_type,
        revenue: linesOf(statement.revenue),
        expenses: linesOf(statement.expenses),
        equity: balanceSheetOf(rows).equity.map((line) => ({ code: line.code, name: line.name, normal: rowOf(book.id, line.code).balance_type, cents: line.amount })),
        unclassified: statement.unclassified.map((account) => account.code),
      };
    }));

    // The caller's bank accounts — the Banking tab's own list — and each depository account's tie: the cash rows.
    const items = await prisma.plaid_items.findMany({
      where: { userId: user.id, retired_at: null },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { accounts: { orderBy: [{ name: 'asc' }, { id: 'asc' }], select: { name: true, type: true, accountCode: true, entityType: true } } },
    });
    const cashRows: CashRow[] = [];
    for (const account of items.flatMap((item) => item.accounts)) {
      if (account.type !== 'depository') continue;
      const tie = await tieOf(prisma, user.id, account, books);
      // A tie the books refuse, or one to a row that is not an asset, is no cash row — One truth named it until TRUTHOFF-01 (2026-12-21); nothing on /home names it since.
      if ('refused' in tie || tie.type.trim().toLowerCase() !== 'asset') continue;
      const row = rowOf(tie.book_id, tie.code);
      if (!cashRows.some((cash) => cash.id === row.id)) cashRows.push({ id: row.id, book_id: tie.book_id, code: tie.code, name: tie.name });
    }

    // The cash flows: each Business book's, then every Personal book's together, then every Trading book's (DASH-07, 2027-01-01) — one read each, none with no cash row.
    const flowOf = async (key: string, rows: readonly CashRow[]) => ({
      key,
      rows: rows.map((row) => ({ book_id: row.book_id, code: row.code, name: row.name })),
      months: rows.length === 0 ? [] : monthsOf(await readCashFlowLines(prisma, { userId: user.id, cashRowIds: rows.map((row) => row.id), from, through }), rows),
    });
    const personalIds = books.filter((book) => book.entity_type === 'personal').map((book) => book.id);
    const tradingIds = books.filter((book) => book.entity_type === 'trading').map((book) => book.id);
    // A Trading book's cash: what a bank account is tied to, then its own Trading Cash account — each row once.
    const tradingRows = cashRows.filter((row) => tradingIds.includes(row.book_id));
    for (const row of tradingIds.flatMap((id) => chart.filter((r) => r.entity_id === id && r.code === TRADING_CASH_CODE && r.account_type.trim().toLowerCase() === 'asset'))) {
      if (!tradingRows.some((cash) => cash.id === row.id)) tradingRows.push({ id: row.id, book_id: row.entity_id, code: row.code, name: row.name });
    }
    const cashFlows = await Promise.all([
      ...books.filter((book) => book.entity_type === 'sole_prop').map((book) => flowOf(book.id, cashRows.filter((row) => row.book_id === book.id))),
      flowOf(PERSONAL_FLOW_KEY, cashRows.filter((row) => personalIds.includes(row.book_id))),
      flowOf(TRADING_FLOW_KEY, tradingRows),
    ]);

    return NextResponse.json({ from, through, books: answered, cash_flows: cashFlows });
  } catch (error) {
    return failClosedResponse('Statement GET', 'Failed to load the statement', error);
  }
}
