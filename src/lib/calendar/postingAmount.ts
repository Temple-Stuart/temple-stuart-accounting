/**
 * postingAmount — THE AMOUNT OF A POSTING, IN CENTS, OR NULL (LEDGER-03, Alex, 2026-10-19).
 *
 * The one rule two routes read a posting's amount by: the LINK-01 route (src/app/api/calendar/links/route.ts — the links'
 * and the candidates' amounts) and the ledger route (src/app/api/operations/ledger/route.ts — the MATCH column, LEDGER-03).
 * It lived inside the links route until LEDGER-03 needed it too; it moved here so there is ONE copy, not two. The candidate
 * list's nearest rule and its words live here too (LINKNEAR-01, 2026-12-08 — nearestPostings and its two words), and a link's amount: its share, else its posting's (SPLIT-01, 2026-12-08 — linkAmountCentsOf), and the whole a share is of (SPLIT-03 — linkShareOfCents). All three at the end.
 *
 * The amount is the DEBIT line's, as the books hold it: integer cents in
 * ledger_entries.amount (a bigint). A posting with no readable debit line is
 * NULL — reported by every reader, never summed as zero. EDGE-01 found the
 * opposite at src/app/api/trade-card-links/route.ts:80 and :255
 * (`sum + (p.realized_pl ?? 0)`), which counts an unknown as nothing; this
 * leaf is the answer to it. Pure: no Prisma, no fetch, no React — its one import is the one date module, pure too.
 */
import { dayWords } from '@/lib/experienceWords';

/** What the rule reads of a posting: its lines' type and amount — the select both routes make. */
export const POSTING_LINES_SELECT = { ledger_entries: { select: { entry_type: true, amount: true } } } as const;

export interface PostingLines {
  readonly ledger_entries: readonly { readonly entry_type: string; readonly amount: bigint }[];
}

/** The debit's amount in cents; NULL when there is no debit line or its amount is not a finite number. */
export function amountCentsOf(entry: PostingLines): number | null {
  const debit = entry.ledger_entries.find((l) => l.entry_type === 'D');
  if (!debit) return null;
  const n = Number(debit.amount);
  return Number.isFinite(n) ? n : null;
}

/**
 * LINK-LAW-01 (Alex, 2026-10-28, ruling C) — A REVERSED POSTING PAYS NOTHING.
 *
 * The books un-commit a posting by reversing it (journal-entry-service.ts reversePlaidTransaction, through POST
 * /api/transactions/uncommit): the original is marked status 'reversed' with reversed_by_entry_id, and a reversal entry
 * is written with is_reversal true (prisma/schema.prisma journal_entries). Neither half pays anything — the pair nets to
 * zero — so a link to either is no payment. The Books' own reads exclude both by the same two columns
 * (src/lib/budget/reportReads.ts, `is_reversal: false, reversed_by_entry_id: null`); this rule reads the third the
 * ruling names (status) too. The links POST refuses such a posting by name; every MATCH read excludes it and says how
 * many it excluded — never sums it. Pure, like the amount rule above.
 */

/** What the rule reads of a posting's reversal: the three columns. */
export const POSTING_STATE_SELECT = { status: true, is_reversal: true, reversed_by_entry_id: true } as const;

export interface PostingState {
  readonly status: string;
  readonly is_reversal: boolean;
  readonly reversed_by_entry_id: string | null;
}

/** The select every MATCH read makes of a linked posting: its lines (the amount) and its reversal state. */
export const LINKED_POSTING_SELECT = { ...POSTING_LINES_SELECT, ...POSTING_STATE_SELECT } as const;

export type LinkedPostingRow = PostingLines & PostingState;

/** A posting that is a reversal, or has been reversed — either way it pays nothing. */
export function isReversedPosting(entry: PostingState): boolean {
  return entry.is_reversal || entry.reversed_by_entry_id !== null || entry.status === 'reversed';
}

/** The same rule as a query: the postings that may pay (a candidate), and the ones that may not (counted). */
export const PAYING_POSTING_WHERE = { is_reversal: false, reversed_by_entry_id: null, status: { not: 'reversed' } } as const;
export const REVERSED_POSTING_WHERE = { OR: [{ is_reversal: true }, { reversed_by_entry_id: { not: null } }, { status: 'reversed' }] };

/** What a MATCH read says of the linked postings it left out (the ruling's words). */
export const reversedLinkedWords = (n: number): string =>
  `${n} linked posting${n === 1 ? ' was' : 's were'} reversed — MATCH leaves ${n === 1 ? 'it' : 'them'} out`;

/** What the candidate list says of the reversed postings in its window it does not offer. */
export const reversedCandidatesWords = (n: number): string =>
  `${n} reversed posting${n === 1 ? '' : 's'} in this window ${n === 1 ? 'is' : 'are'} not offered — a reversed posting pays nothing`;

/** The links POST's refusal, naming the posting. */
export function reversedRefusalWords(entry: PostingState & { readonly id: string; readonly description: string; readonly date: Date }): string {
  const what = `${JSON.stringify(entry.description)} (${entry.date.toISOString().slice(0, 10)}, ${entry.id})`;
  return entry.is_reversal
    ? `${what} is a reversal entry — it pays nothing, so it cannot be linked`
    : `${what} has been reversed — it pays nothing, so it cannot be linked`;
}

/**
 * BILLPAY-01 (Alex, 2026-10-28, ruling B) — PAID FROM. Bill Pay's one links read selects a linked posting with its state
 * (LINK-LAW-01) and each of its lines' chart account: a bank posting is DR expense / CR bank (journal-entry-service.ts
 * commitPlaidTransaction), so the credit line's account is the account the bill was paid from. Wider than
 * POSTING_LINES_SELECT by the account alone; amountCentsOf reads it as before.
 */
export const BILL_POSTING_SELECT = {
  ledger_entries: { select: { entry_type: true, amount: true, account: { select: { code: true, name: true, entity_id: true } } } },
  ...POSTING_STATE_SELECT,
} as const;

/**
 * LINKNEAR-01 (2026-12-08) — THE CANDIDATE LIST'S NEAREST RULE. The links GET reads every offered posting in its window (its
 * id and date) and keeps the `limit` nearest `anchor` by whole days apart, before it and after it — the newest `limit`, which
 * it kept until now, could all sit weeks after the day. A tie in days apart keeps the earlier day first, then the id. The
 * kept come back in date order: the day, then the id. Nearness is the day alone — never an amount, never a score, nothing
 * chosen for the person. Pure.
 */
export function nearestPostings<T extends { id: string; date: Date }>(rows: readonly T[], anchor: Date, limit: number): T[] {
  const dayOf = (d: Date): number => Math.floor(d.getTime() / 86_400_000);
  const apart = (r: T): number => Math.abs(dayOf(r.date) - dayOf(anchor));
  const byDayThenId = (a: T, b: T): number => dayOf(a.date) - dayOf(b.date) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return [...rows].sort((a, b) => apart(a) - apart(b) || byDayThenId(a, b)).slice(0, limit).sort(byDayThenId);
}

/** What the candidate list says when its window held more than it shows (LINKNEAR-01) — the day by the one date module. */
export const nearestCandidatesWords = (shown: number, inWindow: number, near: string, days: number): string =>
  `The ${shown} nearest ${dayWords(near)}, of ${inWindow} within ${days} days.`;

/** The line the candidate list draws at the item's day, among its postings (LINKNEAR-01). */
export const candidateDayWords = (near: string): string => `${dayWords(near)} · this row’s day`;

/**
 * SPLIT-01 (2026-12-08) — A LINK'S AMOUNT. A link is the whole posting (share_cents NULL), as every link before SPLIT-01
 * was, or a share of it in cents on a Time row — the migration 20261208150000_split_01_link_shares holds whole or shares,
 * never both, and the shares never past the posting's one debit line. The share is the link's amount when it is set; else
 * the posting's, by the amount rule above — NULL when that cannot be read, reported by every reader, never summed as zero.
 * The one rule every MATCH read takes a link's amount by. Pure.
 */
export function linkAmountCentsOf(link: { readonly share_cents: bigint | null; readonly journal_entry: PostingLines }): number | null {
  return link.share_cents === null ? amountCentsOf(link.journal_entry) : Number(link.share_cents);
}

/**
 * SPLIT-03 (2026-12-08) — THE WHOLE A SHARE IS OF. A whole link (share_cents NULL) answers null; a share answers the whole of the
 * posting it is a share of, by the amount rule above (amountCentsOf) — the charge a Time row's MATCH says it is a split of. A share
 * whose posting's whole cannot be read is thrown by name: SPLIT-01's migration shares a posting with one debit line alone (its
 * trigger), and a posting's lines never change, so it cannot be. The one rule the links GET and every MATCH read take it by. Pure.
 */
export function linkShareOfCents(link: { readonly share_cents: bigint | null; readonly journal_entry: PostingLines }): number | null {
  if (link.share_cents === null) return null;
  const whole = amountCentsOf(link.journal_entry);
  if (whole === null) throw new Error(`linkShareOfCents: a share of ${link.share_cents} cents is of a posting whose whole cannot be read — SPLIT-01's migration shares a posting with one debit line alone`);
  return whole;
}
