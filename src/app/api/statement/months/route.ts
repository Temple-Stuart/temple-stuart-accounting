import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { incomeStatementOf, type StatementLine } from '@/lib/books/statements';
import { readOwnAccountSpanRows } from '@/lib/books/statementsRead';
import { spanMonthsOf } from '@/lib/home/homeStatements';
import { spanInput } from '@/lib/operations/ledger';

/**
 * GET /api/statement/months?from=YYYY-MM-DD&through=YYYY-MM-DD — DASH-04 (2026-12-27): every book of the caller's over a span
 * of days, MONTH BY MONTH, FROM THE BOOKS, in integer cents — each book's revenue lines and expense lines of every calendar
 * month the span touches, from the book's OWN accounts: the lines GET /api/statement answers that same caller, cut by month.
 * Its one reader is /home's statements (src/components/home/statementReads.ts readStatementMonths), which asks it over the
 * very span it asks the statements over, and only when the Dates bar's dates touch two calendar months or more.
 *
 * THE GATE FIRST, exactly as GET /api/statement holds it (src/app/api/statement/route.ts): no verified email → 401
 *   { error: 'Unauthorized' }; no user → 404 { error: 'User not found' } — before any other read. No tab gate, as that route
 *   has none: the lines are the ones it answers already. No paid call, no network call; the path is not public
 *   (src/middleware.ts PUBLIC_PATHS does not name it). No write, no schema, no migration, no query text of its own.
 * THE SPAN is that route's own: from and through by the Time tab's rule (src/lib/operations/ledger.ts spanInput — real days,
 *   in order, at most LEDGER_SPAN_MAX_DAYS); a refused span answers 400 { error: 'Validation', field, message } — the field
 *   the param's own name (from, through), the message spanInput's words.
 * THE MONTHS are the span's calendar months, first to last, each cut to the span's own days
 *   (src/lib/home/homeStatements.ts spanMonthsOf): the first opens on from, the last closes on through.
 * THE BOOKS are the caller's books — entities where userId = the caller: id and name — by name, then id.
 * EACH MONTH OF EACH BOOK is the ONE statements function over the ONE statements read, as that route's span is:
 *   readOwnAccountSpanRows (src/lib/books/statementsRead.ts — every live line on the book's OWN chart rows dated inside the
 *   month's days, whatever book its entry is in, the closing entry out), then incomeStatementOf — its revenue and expense
 *   lines, signed; nothing made absolute, nothing rounded. One read a book a month: the books at once, a book's months in
 *   turn.
 * THE ANSWER: { from, through, books: [{ id, name, months: [{ month, revenue: [{ code, name, cents }], expenses: [{ code,
 *   name, cents }] }] }] } — every book with EVERY month of the span ('YYYY-MM'), one that holds no line with two empty
 *   lists. A code is the chart's as saved. No dollars, no float, no rounding.
 * A FAULT answers failClosedResponse — the raw error stays on the server.
 */

/** A statement's lines as the answer carries them: code, name, cents. */
const linesOf = (lines: readonly StatementLine[]) => lines.map((line) => ({ code: line.code, name: line.name, cents: line.amount }));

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

    // Its calendar months, each over its own days of the span.
    const months = spanMonthsOf(from, through);

    // The caller's books — by name, then id.
    const books = await prisma.entities.findMany({
      where: { userId: user.id },
      select: { id: true, name: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });

    // Every book at once, a book's months in turn: each month its own accounts over that month's days alone.
    const answered = await Promise.all(books.map(async (book) => {
      const held: { month: string; revenue: ReturnType<typeof linesOf>; expenses: ReturnType<typeof linesOf> }[] = [];
      for (const month of months) {
        const statement = incomeStatementOf(await readOwnAccountSpanRows(prisma, { userId: user.id, entityIds: [book.id], from: month.from, through: month.through }));
        held.push({ month: month.month, revenue: linesOf(statement.revenue), expenses: linesOf(statement.expenses) });
      }
      return { id: book.id, name: book.name, months: held };
    }));

    return NextResponse.json({ from, through, books: answered });
  } catch (error) {
    return failClosedResponse('Statement months GET', 'Failed to load the months', error);
  }
}
