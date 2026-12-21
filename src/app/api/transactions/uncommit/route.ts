import { randomUUID } from 'crypto';
import { ValidationError } from '@/lib/errors/ValidationError';
import { NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { summarizeError, userFacingMessage } from '@/lib/http/failClosed';
import { prisma } from '@/lib/prisma';
import { reversePlaidTransaction } from '@/lib/journal-entry-service';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { PeriodClosedError } from '@/lib/period-close-guard';
import { TRANSACTION_IDS_WORDS, transactionIdsOf } from '@/lib/books/rowsInSlices';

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

    const { transactionIds } = await request.json();

    if (!Array.isArray(transactionIds) || transactionIds.length === 0) {
      return NextResponse.json({ error: 'No transaction IDs provided' }, { status: 400 });
    }

    // UNCOMMIT-SAFE-01 (2026-12-21): one request carries 1 to 25 distinct rows — the screen sends them in slices
    // (src/lib/books/rowsInSlices.ts); anything else is refused here, before the ownership read.
    if (transactionIdsOf(transactionIds) === null) {
      return NextResponse.json({ error: TRANSACTION_IDS_WORDS }, { status: 400 });
    }

    // SECURITY: Verify all transactions belong to this user
    const owned = await prisma.transactions.findMany({
      where: { id: { in: transactionIds }, accounts: { userId: user.id } },
      select: { id: true, transactionId: true },
    });

    if (owned.length !== transactionIds.length) {
      return NextResponse.json(
        { error: 'Some transactions do not belong to your account' },
        { status: 403 }
      );
    }

    const batchId = randomUUID();
    const results = [];
    const errors = [];

    for (const txn of owned) {
      try {
        // Find the original (non-reversed, non-reversal) journal entry for this transaction
        const originalEntry = await prisma.journal_entries.findFirst({
          where: {
            source_type: 'plaid_txn',
            source_id: txn.transactionId,
            is_reversal: false,
            reversed_by_entry_id: null,
          },
        });

        if (!originalEntry) {
          errors.push({
            txnId: txn.id,
            error: 'No committed journal entry found for this transaction',
          });
          continue;
        }

        const result = await reversePlaidTransaction(prisma, {
          userId: user.id,
          journalEntryId: originalEntry.id,
          transactionId: txn.transactionId,
          requestId: `${batchId}-${txn.transactionId}`,
          createdBy: userEmail,
        });

        results.push({
          txnId: txn.id,
          originalEntryId: result.originalId,
          reversalEntryId: result.reversalId,
          success: true,
        });
      } catch (error: unknown) {
        if (error instanceof PeriodClosedError) {
          return NextResponse.json({ error: error.message }, { status: 409 });
        }
        // HYG-02: a ValidationError's guidance reaches the body verbatim; a fault stays on the server.
        if (!(error instanceof ValidationError)) console.error('[Uncommit] transaction failed:', txn.id, summarizeError(error));
        errors.push({ txnId: txn.id, error: userFacingMessage(error, 'Uncommit failed') });
      }
    }

    return NextResponse.json({
      success: results.length > 0,
      uncommitted: results.length,
      errorCount: errors.length,
      results,
      errors,
      message: `Uncommitted ${results.length} transaction(s) with reversal entries created`,
    });
  } catch (error: unknown) {
    return failClosedResponse('Uncommit', 'Uncommit failed', error);
  }
}
