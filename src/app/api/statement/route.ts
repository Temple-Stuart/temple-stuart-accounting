import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { incomeStatementOf } from '@/lib/books/statements';
import { readPeriodRows } from '@/lib/books/statementsRead';
import { BOOK_WORDS, spanInput } from '@/lib/operations/ledger';

/**
 * GET /api/statement?book=&from=YYYY-MM-DD&to=YYYY-MM-DD — STATEMENTS-01 (Alex, 2026-12-20): the caller's income statement
 * of ONE kind of book over a span of days, FROM THE BOOKS, in integer cents. Its one reader is /home's statement card
 * (src/components/home/statementReads.ts readStatement), which asks it for the Business book over the one Dates bar's dates.
 *
 * THE GATE FIRST, exactly as /api/income holds it (src/app/api/income/route.ts): no verified email → 401
 *   { error: 'Unauthorized' }; no user → 404 { error: 'User not found' } — before any read. No tab gate, no paid call, and
 *   the path is not public (src/middleware.ts PUBLIC_PATHS does not name it).
 * THE SPAN is the Time tab's own rule (src/lib/operations/ledger.ts spanInput — real days, in order, at most
 *   LEDGER_SPAN_MAX_DAYS), so the card's two reads take and refuse the same spans in the same words; a refused span
 *   answers 400 { error: 'Validation', field, message }, as the ledger route and /api/income answer it.
 * THE BOOK is one of ledger.ts BOOK_WORDS' keys (personal, sole_prop, trading) — the entity type a book is stored with;
 *   anything else, or none, answers 400 { error: 'Validation', field: 'book', message }.
 * THE BOOKS are the caller's books of that type: entities where userId = the caller and entity_type = book. Ids only.
 *   No book of that type: no entry is read, and the answer is the statement of no entries — every list empty, every
 *   total 0. Not an error.
 * THE FIGURES are the ONE statements function over the ONE statements read: readPeriodRows (statementsRead.ts — the
 *   caller's live entries in those books over the span, by the ENTRY's book, the closing entry out), then
 *   incomeStatementOf (statements.ts — revenue is credits − debits, an expense debits − credits, signed; nothing made
 *   absolute, nothing rounded). Asset, liability and equity accounts are on no income statement: a draw is never a line.
 * THE ANSWER: { from, to, book, revenue: [{ code, name, cents }], expenses: [{ code, name, cents }], total_revenue_cents,
 *   total_expense_cents, unclassified: [code] } — the statement's lines in its own order, its two totals, and the codes of
 *   the accounts whose type the statements do not read. A code is the chart's as saved. No dollars, no float, no rounding.
 * A FAULT answers failClosedResponse — the raw error stays on the server.
 */

/** The book keys a caller may ask for — BOOK_WORDS' own, so the two cannot drift apart. */
const BOOK_KEYS = Object.keys(BOOK_WORDS) as readonly (keyof typeof BOOK_WORDS)[];
const isBookKey = (book: string | null): book is keyof typeof BOOK_WORDS => BOOK_KEYS.some((key) => key === book);

export async function GET(request: NextRequest) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.users.findFirst({ where: { email: { equals: userEmail, mode: 'insensitive' } } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const span = spanInput(request.nextUrl.searchParams.get('from'), request.nextUrl.searchParams.get('to'));
    if (!span.ok) return NextResponse.json({ error: 'Validation', field: span.field, message: span.message }, { status: 400 });
    const { from, to } = span;
    const book = request.nextUrl.searchParams.get('book');
    if (!isBookKey(book)) return NextResponse.json({ error: 'Validation', field: 'book', message: `book must be one of ${BOOK_KEYS.join(', ')}` }, { status: 400 });

    // The caller's books of that type — ids only. With none, no entry is read: the statement of no entries.
    const books = await prisma.entities.findMany({ where: { userId: user.id, entity_type: book }, select: { id: true } });
    const rows = books.length === 0 ? [] : await readPeriodRows(prisma, { userId: user.id, entityIds: books.map((entity) => entity.id), from, to });
    const statement = incomeStatementOf(rows);
    return NextResponse.json({
      from,
      to,
      book,
      revenue: statement.revenue.map((line) => ({ code: line.code, name: line.name, cents: line.amount })),
      expenses: statement.expenses.map((line) => ({ code: line.code, name: line.name, cents: line.amount })),
      total_revenue_cents: statement.totalRevenue,
      total_expense_cents: statement.totalExpenses,
      unclassified: statement.unclassified.map((account) => account.code),
    });
  } catch (error) {
    return failClosedResponse('Statement GET', 'Failed to load the statement', error);
  }
}
