import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { incomeStatementOf } from '@/lib/books/statements';
import { readPeriodRows } from '@/lib/books/statementsRead';
import { BOOK_WORDS, spanInput } from '@/lib/operations/ledger';

/**
 * GET /api/income?from=YYYY-MM-DD&to=YYYY-MM-DD — INCOME-01 (Alex, 2026-12-18): the caller's Personal income over a
 * span of days, FROM THE BOOKS, in integer cents. Its one reader is /home's compare cards
 * (src/components/home/incomeReads.ts readIncome): each card asks it over the same dates — both cards read the one Dates bar at the
 * top of Home (DATES-01, Alex, 2026-12-20; each card asked over its own dates until then).
 *
 * THE GATE FIRST, exactly as it stood (RUNWAY-1): no verified email → 401 { error: 'Unauthorized' }; no user → 404
 *   { error: 'User not found' } — before any read. The route holds NO tab gate today and gains none: said, not changed.
 * THE SPAN is the Time tab's own rule (src/lib/operations/ledger.ts spanInput — real days, in order, at most
 *   LEDGER_SPAN_MAX_DAYS), so a card's two reads take and refuse the same spans in the same words; a refused span
 *   answers 400 { error: 'Validation', field, message }, as the ledger route answers it.
 * THE BOOKS are the caller's Personal ones: entities where userId = the caller and entity_type = 'personal' — the key
 *   ledger.ts BOOK_WORDS draws the word "Personal" from, the word a compare card picks its rows by. Ids only.
 *   No Personal book: no read — lines [], total_cents 0, unclassified [].
 * THE FIGURES are the ONE statements function over the ONE statements read: readPeriodRows (statementsRead.ts — the
 *   caller's live entries in those books over the span, by the ENTRY's book, the closing entry out), then
 *   incomeStatementOf (statements.ts — revenue is credits − debits, signed; nothing made absolute, nothing rounded).
 * THE ANSWER: { from, to, lines: [{ code, name, cents }], total_cents, unclassified: [code] } — the statement's
 *   revenue lines in its own order, its total revenue, and the codes of the accounts whose type the statements do not
 *   read. No dollars, no float, no rounding, no month, no recent rows.
 * A FAULT answers failClosedResponse — the raw error stays on the server.
 *
 * Until INCOME-01 this route answered all-time sums of revenue CREDITS alone in float dollars, by code, month and
 * book, with twenty recent rows, to the Income page (src/app/income/page.tsx — a redirect to /home now).
 */

/** The entity type of a Personal book — typed against BOOK_WORDS' own keys, so the two cannot drift apart. */
const PERSONAL_BOOK: keyof typeof BOOK_WORDS = 'personal';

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

    // The caller's Personal books — ids only.
    const books = await prisma.entities.findMany({ where: { userId: user.id, entity_type: PERSONAL_BOOK }, select: { id: true } });
    if (books.length === 0) return NextResponse.json({ from, to, lines: [], total_cents: 0, unclassified: [] });

    const rows = await readPeriodRows(prisma, { userId: user.id, entityIds: books.map((book) => book.id), from, to });
    const statement = incomeStatementOf(rows);
    return NextResponse.json({
      from,
      to,
      lines: statement.revenue.map((line) => ({ code: line.code, name: line.name, cents: line.amount })),
      total_cents: statement.totalRevenue,
      unclassified: statement.unclassified.map((account) => account.code),
    });
  } catch (error) {
    return failClosedResponse('Income GET', 'Failed to load income', error);
  }
}
