import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { bankSideOf, type BankSideAccount, type BankSideEntity } from '@/lib/books/bankSide';
import { noCoaRowWords } from '@/lib/books/reconciliation';
import { balanceSheetOf, type StatementLine } from '@/lib/books/statements';
import { readOwnAccountRows } from '@/lib/books/statementsRead';
import { isIsoDay } from '@/lib/budget/days';

/**
 * GET /api/balance-sheet?day=YYYY-MM-DD (one to three times) — WORTH-01 (Alex, 2026-12-20): the caller's balance sheets,
 * FROM THE BOOKS — each of the caller's books through each day asked — and the caller's bank accounts, each with the
 * balance its sync saved and its tie to the books. Its one reader is /home's balance sheets and checks
 * (src/components/home/balanceSheetReads.ts readBalanceSheets).
 *
 * THE GATE FIRST, exactly as /api/statement holds it (src/app/api/statement/route.ts): no verified email → 401
 *   { error: 'Unauthorized' }; no user → 404 { error: 'User not found' } — before any read. No tab gate and no paid call:
 *   no Plaid call — a bank's figure is the balance its sync already saved. The path is not public (src/middleware.ts
 *   PUBLIC_PATHS does not name it).
 * THE DAYS: ?day= given one to three times, each a real day (budget/days.ts isIsoDay), each once — anything else answers
 *   400 { error: 'Validation', field: 'day', message }. They are answered in the order asked.
 * THE BOOKS are the caller's books — entities where userId = the caller: id, name, entity_type — by name, then id.
 * THE FIGURES: for each day and each book, the ONE statements function over the ONE statements read: readOwnAccountRows
 *   (statementsRead.ts — every live line on the book's OWN chart rows through the day, whatever book its entry is in,
 *   closing entries in), then balanceSheetOf (statements.ts — asset debits − credits, liability and equity credits −
 *   debits, signed; nothing made absolute, nothing rounded).
 * THE BANK: the caller's bank accounts — the Banking tab's own list (src/app/api/accounts/route.ts: the caller's links
 *   not retired, each with its accounts), the links by when they were made, each one's accounts by name — each with its
 *   name, mask, type, the currency it states (isoCurrencyCode as saved, null when none), its saved balance in whole
 *   cents (currentBalance × 100, rounded once to the cent; null stays null, never 0) and its tie: bankSideOf's book and
 *   code (bankSide.ts), then that book's chart row of that code, read as the reconciliation reads it (readBookSide.ts) —
 *   { book_id, code, name, type } (the row's code, name and account type as saved) — or the refusal's own words,
 *   { refused }: no code, no book of its type, or a code the book's chart does not hold (reconciliation.ts noCoaRowWords).
 * THE ANSWER: { days: [{ day, books: [{ id, name, type, assets, liabilities, equity: [{ code, name, cents }],
 *   total_assets_cents, total_liabilities_cents, total_equity_cents, difference_cents }] }], bank: [{ name, mask, type,
 *   currency, saved_cents, tie }] } — total_equity_cents is the equity accounts and the earnings no closing entry has
 *   moved yet (statements.ts totalEquity); difference_cents is assets − liabilities − that.
 * A FAULT answers failClosedResponse — the raw error stays on the server.
 */

/** The most days one read answers. */
const MOST_DAYS = 3;

/** The days asked — one to three, each a real day, each once — or the words that refuse them. */
function daysOf(asked: readonly string[]): { readonly ok: true; readonly days: readonly string[] } | { readonly ok: false; readonly message: string } {
  if (asked.length === 0) return { ok: false, message: `day is required — one to ${MOST_DAYS} days, each YYYY-MM-DD` };
  if (asked.length > MOST_DAYS) return { ok: false, message: `day is given ${asked.length} times — one to ${MOST_DAYS} days` };
  for (const [i, day] of asked.entries()) {
    if (!isIsoDay(day)) return { ok: false, message: `day ${JSON.stringify(day)} is not a day (YYYY-MM-DD)` };
    if (asked.indexOf(day) !== i) return { ok: false, message: `day ${day} is given more than once` };
  }
  return { ok: true, days: asked };
}

/** A statement's lines as the answer carries them: code, name, cents. */
const linesOf = (lines: readonly StatementLine[]) => lines.map((line) => ({ code: line.code, name: line.name, cents: line.amount }));

/**
 * A bank account's saved balance in whole cents: currentBalance (dollars, as its sync saved it) × 100, rounded once to the
 * cent. Null stays null — never 0. A figure that is no number, or past the cents a number holds, is a fault by name.
 */
function savedCentsOf(name: string, balance: number | null): number | null {
  if (balance === null) return null;
  const cents = Math.round(balance * 100);
  if (!Number.isSafeInteger(cents)) throw new Error(`balance sheet: the saved balance of the bank account "${name}" is not a figure in cents — ${String(balance)}`);
  return cents;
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

    const asked = daysOf(request.nextUrl.searchParams.getAll('day'));
    if (!asked.ok) return NextResponse.json({ error: 'Validation', field: 'day', message: asked.message }, { status: 400 });

    // The caller's books — by name, then id.
    const books = await prisma.entities.findMany({
      where: { userId: user.id },
      select: { id: true, name: true, entity_type: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });

    // Each day, each book: the book's own accounts through the day, then its balance sheet.
    const days = await Promise.all(asked.days.map(async (day) => ({
      day,
      books: await Promise.all(books.map(async (book) => {
        const sheet = balanceSheetOf(await readOwnAccountRows(prisma, { userId: user.id, entityIds: [book.id], through: day }));
        return {
          id: book.id,
          name: book.name,
          type: book.entity_type,
          assets: linesOf(sheet.assets),
          liabilities: linesOf(sheet.liabilities),
          equity: linesOf(sheet.equity),
          total_assets_cents: sheet.totalAssets,
          total_liabilities_cents: sheet.totalLiabilities,
          total_equity_cents: sheet.totalEquity,
          difference_cents: sheet.difference,
        };
      })),
    })));

    // The caller's bank accounts — the Banking tab's own list: the caller's links not retired, each with its accounts.
    const items = await prisma.plaid_items.findMany({
      where: { userId: user.id, retired_at: null },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: {
        accounts: {
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          select: { name: true, mask: true, type: true, currentBalance: true, isoCurrencyCode: true, accountCode: true, entityType: true },
        },
      },
    });
    const bank = await Promise.all(items.flatMap((item) => item.accounts).map(async (account) => ({
      name: account.name,
      mask: account.mask,
      type: account.type,
      currency: account.isoCurrencyCode,
      saved_cents: savedCentsOf(account.name, account.currentBalance),
      tie: await tieOf(user.id, account, books),
    })));

    return NextResponse.json({ days, bank });
  } catch (error) {
    return failClosedResponse('Balance sheet GET', 'Failed to load the balance sheets', error);
  }
}

/** A bank account's tie to the books: its book and that book's chart row of its code — or the refusal's own words. */
async function tieOf(userId: string, account: BankSideAccount, books: readonly BankSideEntity[]) {
  const side = bankSideOf(account, books);
  if (!side.ok) return { refused: side.error };
  // readBookSide.ts :48, word for word — bankSideOf has refused an account with no book type before this line.
  const entityType = (account.entityType ?? '').trim();
  // The row, as the reconciliation reads it (readBookSide.ts): the caller's, in that book, of that code.
  const coa = await prisma.chart_of_accounts.findFirst({
    where: { userId, entity_id: side.entityId, code: side.accountCode },
    select: { code: true, name: true, account_type: true },
  });
  if (coa === null) return { refused: noCoaRowWords(side.accountCode, entityType) };
  return { book_id: side.entityId, code: coa.code, name: coa.name, type: coa.account_type };
}
