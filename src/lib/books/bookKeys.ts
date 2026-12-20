/**
 * BANKBOOK-01 (2026-12-20) — THE BOOKS A BANK ACCOUNT CAN BELONG TO.
 *
 * They are BOOK_WORDS (src/lib/operations/ledger.ts): its keys are the value accounts.entityType stores
 * (personal · sole_prop · trading — the books' own entity types), its words the label (Personal · Business ·
 * Trading). The book pickers and /api/accounts/update-entity read these; no list is typed anywhere else.
 *
 * THIS FILE IS PURE: no Prisma, no fetch, no React.
 */
import { BOOK_WORDS } from '@/lib/operations/ledger';

export type BookKey = keyof typeof BOOK_WORDS;
export const BOOK_KEYS = Object.keys(BOOK_WORDS) as readonly BookKey[];
export { BOOK_WORDS };

/** One of the keys, exactly — 'business', 'retirement' or anything else is not. */
export function isBookKey(value: unknown): value is BookKey {
  return typeof value === 'string' && (BOOK_KEYS as readonly string[]).includes(value);
}

/**
 * What a picker shows selected: the saved book when it is one of the keys, else '' — the picker's Unassigned
 * option. A saved value outside the keys (an account saved as 'business' before this step) is never mapped to a
 * book: a select never shows a book the account is not in.
 */
export function bookPickOf(saved: string | null | undefined): BookKey | '' {
  return isBookKey(saved) ? saved : '';
}
