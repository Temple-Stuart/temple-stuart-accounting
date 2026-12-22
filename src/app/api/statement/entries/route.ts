import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { requireTabAccess } from '@/lib/auth-helpers';
import { incomeStatementOf } from '@/lib/books/statements';
import { readRowSpanLines, type RowSpanLine } from '@/lib/books/statementsRead';
import { spanInput } from '@/lib/operations/ledger';

/**
 * GET /api/statement/entries?book=&code=&from=YYYY-MM-DD&through=YYYY-MM-DD — LINEDRILL-01 (Alex, 2026-12-22): the books'
 * entries behind ONE income statement line's Actual — every live line on one chart row of the caller's over a span of days,
 * each with its entry, FROM THE BOOKS, in integer cents. Its one reader is /home's income statement
 * (src/components/home/statementReads.ts readStatementEntries), which asks it once for each book behind a line it opens,
 * over the span /api/statement answered.
 *
 * THE GATE FIRST (LINEDRILL-01c, Alex, 2026-12-22) — the statements route's (src/app/api/statement/route.ts), THEN the
 *   Books tab's, as GET /api/journal-entries holds them: no verified email → 401 { error: 'Unauthorized' }; no user → 404
 *   { error: 'User not found' }; then requireTabAccess(user.id, 'tab:books') (src/lib/auth-helpers.ts), which reads only the
 *   caller's entitlements — a caller without the plan answers the gate's own 403, as the gate words it, before anything else
 *   is read. No paid call, and the path is not public (src/middleware.ts PUBLIC_PATHS does not name it). No write, no
 *   schema, no migration.
 * IN THIS ORDER, nothing read before its turn:
 *   THE SPAN — the Time tab's own rule (src/lib/operations/ledger.ts spanInput) over from and through, refused as
 *     /api/statement refuses it: 400 { error: 'Validation', field, message } — the field the param's own name.
 *   book AND code — each a text of 1 to 100 characters, as asked (never trimmed: a code is the chart's as saved) — else
 *     400 { error: 'Validation', field, message }.
 *   THE BOOK, read as the caller's (its id AND the caller's id); then THE CHART ROW, read as the caller's in that book (the
 *     caller's id AND the book AND the code). Either one missing answers 404 { error: 'Not found' } — the same answer for
 *     both, so a book or a code that is not the caller's is told from none.
 *   THE ROW'S TYPE, as statements.ts reads it (src/lib/books/statements.ts incomeStatementOf over a zero line of the row):
 *     revenue or expense — anything else answers 400 { error: 'Validation', field: 'code', message } in plain words.
 *   THE READ — readRowSpanLines (statementsRead.ts): every live line on the row dated from through `through`, the closing
 *     entry out, by the entry's day, then its created_at, then its id, then the line's own id (LINEDRILL-01b, 2026-12-22):
 *     exactly the lines the row's figure on the statement sums (readOwnAccountSpanRows).
 * THE ANSWER: { book, code, name, type, from, through, cents, entries: [{ id, day, description, cents }] } — book the book's
 *   id, code the chart's as saved, name the row's, type 'revenue' or 'expense' as statements.ts read it; each entry its
 *   entry's id, day ('YYYY-MM-DD') and description, and the line's cents SIGNED as the statement signs the row — by
 *   statements.ts's own function over that one line (incomeStatementOf), never a second copy of its rule; `cents` the
 *   entries' sum: the row's figure in /api/statement's answer over the same span. Integer cents; no dollars, no float, no
 *   rounding.
 * A FAULT answers failClosedResponse — the raw error stays on the server.
 */

/** The longest book or code this route reads. */
const TEXT_MAX = 100;

/** A param of 1 to TEXT_MAX characters, as asked — refused by name with the field, never trimmed, never defaulted. */
function textInput(value: string | null, field: 'book' | 'code'): { readonly ok: true; readonly text: string } | { readonly ok: false; readonly field: 'book' | 'code'; readonly message: string } {
  if (value === null) return { ok: false, field, message: `${field} is required` };
  if (value.length === 0) return { ok: false, field, message: `${field} is empty` };
  if (value.length > TEXT_MAX) return { ok: false, field, message: `${field} exceeds ${TEXT_MAX} characters` };
  return { ok: true, text: value };
}

/** A chart row of the caller's, as this route reads it. */
interface ChartRow {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  /** chart_of_accounts.account_type, as stored. */
  readonly account_type: string;
}

/** The row on an income statement over one line of debits and credits — statements.ts's own function, never a copy of its rule. */
const statementOfLine = (row: ChartRow, debits: number, credits: number) =>
  incomeStatementOf([{ code: row.code, name: row.name, type: row.account_type, debits, credits }]);

/** How statements.ts reads the row's type: a zero line lands among its revenue, among its expenses, or among neither. */
function typeOf(row: ChartRow): 'revenue' | 'expense' | null {
  const zero = statementOfLine(row, 0, 0);
  if (zero.revenue.length === 1) return 'revenue';
  if (zero.expenses.length === 1) return 'expense';
  return null;
}

/** A line's cents, signed as the statement signs its row: the statement over that one line, a debit or a credit. */
function centsOf(row: ChartRow, line: RowSpanLine): number {
  const one = statementOfLine(row, line.side === 'D' ? line.amount : 0, line.side === 'C' ? line.amount : 0);
  const lines = [...one.revenue, ...one.expenses];
  if (lines.length !== 1) throw new Error(`statement entries: entry ${line.id} on the chart row ${row.code} reads as ${lines.length} statement lines, not one`);
  return lines[0].amount;
}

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
    // TAB-SERVER-GATE: tab:books entitlement (bundle:all included; admin bypass inside).
    const tabGate = await requireTabAccess(user.id, 'tab:books');
    if (tabGate) return tabGate;

    // The span, by the Time tab's rule — its second day is this route's through, as /api/statement reads it.
    const params = request.nextUrl.searchParams;
    const span = spanInput(params.get('from'), params.get('through'));
    if (!span.ok) return NextResponse.json({ error: 'Validation', field: span.field === 'from' ? 'from' : 'through', message: span.message }, { status: 400 });
    const { from, to: through } = span;

    // The book and the code, each a text of 1 to 100 characters, as asked.
    const book = textInput(params.get('book'), 'book');
    if (!book.ok) return NextResponse.json({ error: 'Validation', field: book.field, message: book.message }, { status: 400 });
    const code = textInput(params.get('code'), 'code');
    if (!code.ok) return NextResponse.json({ error: 'Validation', field: code.field, message: code.message }, { status: 400 });

    // The book as the caller's, then the chart row as the caller's in that book — either missing, the one same Not found.
    const own = await prisma.entities.findFirst({ where: { id: book.text, userId: user.id }, select: { id: true } });
    if (own === null) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const row = await prisma.chart_of_accounts.findFirst({
      where: { userId: user.id, entity_id: own.id, code: code.text },
      select: { id: true, code: true, name: true, account_type: true },
    });
    if (row === null) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // The row's type as statements.ts reads it: only a revenue or an expense row is on an income statement.
    const type = typeOf(row);
    if (type === null) {
      return NextResponse.json({ error: 'Validation', field: 'code', message: `The account ${row.code} is not a revenue or an expense account, so no income statement line holds its entries.` }, { status: 400 });
    }

    // The row's lines over the span, each signed as the statement signs the row; their sum is the row's figure.
    const lines = await readRowSpanLines(prisma, { userId: user.id, rowId: row.id, from, through });
    const entries = lines.map((line) => ({ id: line.id, day: line.day, description: line.description, cents: centsOf(row, line) }));
    const cents = entries.reduce((sum, entry) => sum + entry.cents, 0);
    if (!Number.isSafeInteger(cents)) throw new Error(`statement entries: the lines of the chart row ${row.code} add to ${cents} — not an integer number of cents`);

    return NextResponse.json({ book: own.id, code: row.code, name: row.name, type, from, through, cents, entries });
  } catch (error) {
    return failClosedResponse('Statement entries GET', 'Failed to load the entries', error);
  }
}
