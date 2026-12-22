import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { requireTabAccess } from '@/lib/auth-helpers';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { assertPeriodOpen, PeriodClosedError } from '@/lib/period-close-guard';
import { planReclassUndo, postReclassUndo, type UndoPostingTx } from '@/lib/coa/reclassify';
import { postJournal } from '@/lib/posting/postJournal';
import { BODY_NOT_JSON_WORDS } from '@/lib/operations/stopRecord';

/**
 * POST /api/chart-of-accounts/reclassify/undo — RECLASS-UNDO-01 (2026-12-22): a move between accounts, UNDONE by
 * POSTING ITS REVERSAL.
 *
 *   { journalEntryId }
 *
 * The rule is pure (src/lib/coa/reclassify.ts planReclassUndo): only a move that still counts — not a reversal, not
 * another kind of entry, not a move a reversal already answers; every line of the move on its opposite side, the
 * same amount, each balance back by the rule the move used. The posting is postReclassUndo's: ONE transaction —
 * postJournal's (HYG-04) — and inside it the period-close guard on today's date, the reversal through `post`
 * (source_type 'reversal', is_reversal true, reverses_entry_id the move's id, dated today), then the move marked
 * status 'reversed' with reversed_by_entry_id the reversal's id. No other row is edited. No audit row is written:
 * the move's own route writes none, and neither does the bank's reversal route.
 *
 * Gate, in the reclassify route's order: verified email → 401; the user → 404; tab:books. Then the body: not JSON →
 * 400; no journalEntryId → 400. Then the entry, read WHERE id AND userId = the caller — another user's entry
 * answers the same 404 an unknown id does (defensive). The rule's refusals → 409 in their own words; a closed
 * period → 409 in the guard's words. Answers { ok: true, reversalId }.
 */

/** What the rule reads of the entry: its own row, and each line with its account's normal balance. */
const MOVE_SELECT = {
  id: true, entity_id: true, description: true, source_type: true, is_reversal: true, reversed_by_entry_id: true,
  ledger_entries: { select: { account_id: true, entry_type: true, amount: true, account: { select: { balance_type: true } } } },
} as const;

export async function POST(request: Request) {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.users.findFirst({
      where: { email: { equals: userEmail, mode: 'insensitive' } },
    });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    // TAB-SERVER-GATE: tab:books entitlement (bundle:all included; admin bypass inside).
    const tabGate = await requireTabAccess(user.id, 'tab:books');
    if (tabGate) return tabGate;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: BODY_NOT_JSON_WORDS }, { status: 400 });
    }
    const journalEntryId: unknown = typeof body === 'object' && body !== null ? (body as { journalEntryId?: unknown }).journalEntryId : undefined;
    if (typeof journalEntryId !== 'string' || !journalEntryId) {
      return NextResponse.json({ error: 'journalEntryId is required', field: 'journalEntryId' }, { status: 400 });
    }

    // The entry, scoped to its owner: another user's entry is a 404, exactly as an unknown id is.
    const move = await prisma.journal_entries.findFirst({
      where: { id: journalEntryId, userId: user.id },
      select: MOVE_SELECT,
    });
    if (!move) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const plan = planReclassUndo(move);

    // HYG-04: ONE posting discipline — postJournal opens the one transaction (SET CONSTRAINTS ALL IMMEDIATE first,
    // the reversal's lines in one statement, its id read back after commit). The guard, the reversal and the move's
    // mark are that transaction's body; the mark names the caller, and takes only a move no reversal answers yet.
    const { reversalId } = await postReclassUndo(
      {
        inOneTransaction: async <T>(work: (tx: UndoPostingTx) => Promise<T>): Promise<T> => {
          const { result } = await postJournal(prisma, (tx, post) =>
            work({
              assertPeriodOpen: (entityId, date) => assertPeriodOpen(tx, user.id, entityId, date),
              postEntry: post,
              markReversed: async ({ moveId, reversalId: reversal }) => {
                const marked = await tx.journal_entries.updateMany({
                  where: { id: moveId, userId: user.id, reversed_by_entry_id: null },
                  data: { status: 'reversed', reversed_by_entry_id: reversal },
                });
                return marked.count;
              },
            }),
          );
          return result;
        },
      },
      { userId: user.id, requestId: randomUUID(), createdBy: userEmail, today: new Date() },
      plan,
    );

    return NextResponse.json({ ok: true, reversalId });
  } catch (error) {
    if (error instanceof PeriodClosedError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return failClosedResponse('COA reclassify undo', 'Failed to undo the move', error);
  }
}
