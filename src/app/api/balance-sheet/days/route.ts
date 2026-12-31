import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { readOwnAccountDayRows, type OwnAccountDayRow } from '@/lib/books/ownAccountDays';
import { balanceSheetOf } from '@/lib/books/statements';
import { spanInput } from '@/lib/operations/ledger';

/**
 * GET /api/balance-sheet/days?from=YYYY-MM-DD&through=YYYY-MM-DD — DASH-06 (2026-12-31): what each asset account and each
 * liability account of the caller's books MOVED BY on each day of a span, FROM THE BOOKS, in integer cents. Its one reader is
 * the top of /home (src/components/home/balanceSheetReads.ts readBalanceMoves), which carries the balance sheets' own first
 * column forward by it, day by day, to their second (src/lib/home/worthChart.ts), over the span the statements are read over.
 *
 * THE GATE FIRST, exactly as GET /api/balance-sheet holds it (src/app/api/balance-sheet/route.ts): no verified email → 401
 *   { error: 'Unauthorized' }; no user → 404 { error: 'User not found' } — before any other read. No tab gate, as that route has
 *   none: these are the moves of the very accounts it answers that same caller. No paid call, no network call; the path is not
 *   public (src/middleware.ts PUBLIC_PATHS does not name it). No write, no schema, no migration.
 * THE SPAN is GET /api/statement/months' own (src/app/api/statement/months/route.ts): from and through by the Time tab's rule
 *   (src/lib/operations/ledger.ts spanInput — real days, in order, at most LEDGER_SPAN_MAX_DAYS); a refused span answers 400
 *   { error: 'Validation', field, message } — the field the param's own name (from, through), the message spanInput's words.
 * THE BOOKS are the caller's books — entities where userId = the caller — their ids alone.
 * THE READ is one for all of them (src/lib/books/ownAccountDays.ts readOwnAccountDayRows: every live line on the books' OWN
 *   accounts dated inside the span, whatever book its entry is in, closing entries in, summed by day and account); a caller with
 *   no book is asked nothing, and holds no move.
 * EACH DAY OF EACH BOOK goes through the ONE statements function (src/lib/books/statements.ts balanceSheetOf), so a move is
 *   signed as the balance sheet signs its line: an asset's debits less its credits, a liability's credits less its debits;
 *   nothing made absolute, nothing rounded. Its equity, and what the function works of income, are not answered.
 * THE ANSWER: { from, through, moves: [{ day, book_id, code, side, cents }] } — by day, then book; side 'asset' or 'liability';
 *   a code is the chart's as saved; an account whose lines of a day come to nothing has no move that day.
 * A FAULT answers failClosedResponse — the raw error stays on the server.
 */

/** What one account moved by on one day, as the answer carries it. */
interface Move {
  readonly day: string;
  readonly book_id: string;
  readonly code: string;
  readonly side: 'asset' | 'liability';
  readonly cents: number;
}

/** The moves behind the rows: each day of each book, on its own, through the one statements function — its asset lines, then its liability lines, those that came to nothing left out. */
function movesOf(rows: readonly OwnAccountDayRow[]): Move[] {
  const days = new Map<string, OwnAccountDayRow[]>();
  for (const row of rows) {
    const key = `${row.day} ${row.bookId}`;
    const held = days.get(key);
    if (held === undefined) days.set(key, [row]);
    else held.push(row);
  }
  return [...days.values()].flatMap((held) => {
    const { day, bookId } = held[0];
    const sheet = balanceSheetOf(held);
    return ([['asset', sheet.assets], ['liability', sheet.liabilities]] as const).flatMap(([side, lines]) =>
      lines.filter((line) => line.amount !== 0).map((line): Move => ({ day, book_id: bookId, code: line.code, side, cents: line.amount })));
  });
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

    // The caller's books, then one read for all of them — none with no book.
    const books = await prisma.entities.findMany({ where: { userId: user.id }, select: { id: true } });
    const rows = books.length === 0 ? [] : await readOwnAccountDayRows(prisma, { userId: user.id, entityIds: books.map((book) => book.id), from, through });
    const moves = movesOf(rows);

    return NextResponse.json({ from, through, moves });
  } catch (error) {
    return failClosedResponse('Balance sheet days GET', 'Failed to load the balance sheet day by day', error);
  }
}
