/**
 * bankTie — A BANK ACCOUNT'S TIE TO THE BOOKS, the one tie (WORTH-01, Alex, 2026-12-20; moved out of
 * src/app/api/balance-sheet/route.ts, word for word, by STATEMENTS-02, Alex, 2026-12-20, so that both routes call it):
 *   · /api/balance-sheet — each bank account's tie, in its answer (the books met with the bank);
 *   · /api/statement    — the chart rows a depository bank account is tied to: a book's cash rows, for its cash flow.
 * Never a second copy: a route that needs a bank account's chart row asks it here.
 *
 * THE TIE: bankSideOf's book and code (bankSide.ts), then that book's chart row of that code, read as the reconciliation
 * reads it (readBookSide.ts) — { book_id, code, name, type } (the row's code, name and account type as saved) — or the
 * refusal's own words, { refused }: no code, no book of its type, or a code the book's chart does not hold
 * (reconciliation.ts noCoaRowWords).
 *
 * Not pure: it reads one chart row through the client it is handed, the caller's own (userId) — the routes keep their gates.
 * It writes nothing.
 */
import type { PrismaClient } from '@prisma/client';
import { bankSideOf, type BankSideAccount, type BankSideEntity } from '@/lib/books/bankSide';
import { noCoaRowWords } from '@/lib/books/reconciliation';

type Db = Pick<PrismaClient, 'chart_of_accounts'>;

/** A bank account's tie as the routes answer it: its book and that book's chart row — or the refusal's own words. */
export type BookTie =
  | { readonly book_id: string; readonly code: string; readonly name: string; readonly type: string }
  | { readonly refused: string };

/** A bank account's tie to the books: its book and that book's chart row of its code — or the refusal's own words. */
export async function tieOf(db: Db, userId: string, account: BankSideAccount, books: readonly BankSideEntity[]): Promise<BookTie> {
  const side = bankSideOf(account, books);
  if (!side.ok) return { refused: side.error };
  // readBookSide.ts :48, word for word — bankSideOf has refused an account with no book type before this line.
  const entityType = (account.entityType ?? '').trim();
  // The row, as the reconciliation reads it (readBookSide.ts): the caller's, in that book, of that code.
  const coa = await db.chart_of_accounts.findFirst({
    where: { userId, entity_id: side.entityId, code: side.accountCode },
    select: { code: true, name: true, account_type: true },
  });
  if (coa === null) return { refused: noCoaRowWords(side.accountCode, entityType) };
  return { book_id: side.entityId, code: coa.code, name: coa.name, type: coa.account_type };
}
