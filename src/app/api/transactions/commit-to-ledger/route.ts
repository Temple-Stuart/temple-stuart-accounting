import { randomUUID } from 'crypto';
import { ValidationError } from '@/lib/errors/ValidationError';
import { NextRequest, NextResponse } from 'next/server';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import { summarizeError, userFacingMessage } from '@/lib/http/failClosed';
import { prisma } from '@/lib/prisma';
import { commitPlaidTransaction, type CommitLink } from '@/lib/journal-entry-service';
import { documentsForBatch } from '@/lib/posting/documentGate';
import { postingCurrencyRule } from '@/lib/books/functionalCurrency';
import { isPendingAtBank, pendingCommitRefusal } from '@/lib/books/bankPending';
import { bankSideOf } from '@/lib/books/bankSide';
import { TRANSACTION_IDS_WORDS, transactionIdsOf } from '@/lib/books/rowsInSlices';
import { humanActor, recordBookingEvent } from '@/lib/reservations/auditTrail';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { requireEntitySetup } from '@/lib/ensure-bookkeeping';
import { PeriodClosedError } from '@/lib/period-close-guard';
import { TAB_DESCRIPTORS } from '@/lib/tabDescriptors';

// DIM-3: the canonical module_key vocabulary = the pillar ids (the
// tabDescriptors leaf — one source, client-safe). Anything else → 400.
const MODULE_KEYS = new Set(Object.keys(TAB_DESCRIPTORS));

interface LinkInput {
  targetType?: unknown;
  targetId?: unknown;
  moduleKey?: unknown;
  percent?: unknown;
}

export async function POST(request: NextRequest) {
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

    // SELL-04: a user with no entity gets the declared setup line (412) — nothing is created here.
    const setup = await requireEntitySetup(user);
    if (setup) return setup;

    const body = await request.json();
    // DIM-3: vendorId + links are OPTIONAL — absent means the entries post
    // dimensionless (the legacy-epoch semantic). Present → validated FAIL-LOUD
    // below BEFORE any write; the same dimensions apply to every entry in the
    // batch (the batch is one coding decision).
    const { transactionIds, accountCode, entityId, subAccount, vendorId, links } = body;

    if (!transactionIds || !accountCode) {
      return NextResponse.json(
        { error: 'transactionIds and accountCode required' },
        { status: 400 }
      );
    }

    // UNCOMMIT-SAFE-01 (2026-12-21): one request carries 1 to 25 distinct rows — the screen sends them in slices
    // (src/lib/books/rowsInSlices.ts); anything else is refused here, before the ownership read.
    if (transactionIdsOf(transactionIds) === null) {
      return NextResponse.json({ error: TRANSACTION_IDS_WORDS }, { status: 400 });
    }

    // ─── DIM-3 validation chain — all of it BEFORE any write ─────────────────
    // Vendor: user-scoped ownership, defensive 404 (never confirms a foreign
    // vendor exists).
    if (vendorId !== undefined && vendorId !== null) {
      if (typeof vendorId !== 'string' || vendorId.length === 0) {
        return NextResponse.json({ error: 'vendorId must be a string' }, { status: 400 });
      }
      const vendor = await prisma.operations_vendor_directory.findFirst({
        where: { id: vendorId, user_id: user.id },
        select: { id: true },
      });
      if (!vendor) {
        return NextResponse.json({ error: 'Vendor not found' }, { status: 404 });
      }
    }

    // Links: each row → exactly-one owned target + a 2-decimal percent in
    // (0, 100]; the set → no duplicate targets + sum EXACTLY 100.00. Percents
    // are compared as INTEGER CENTIPERCENT (percent × 100, exact) — no float
    // tolerance games; 33.333 is rejected as >2 decimals, 33.33+33.33+33.34
    // sums to exactly 10000.
    let validatedLinks: CommitLink[] | undefined;
    if (links !== undefined && links !== null) {
      if (!Array.isArray(links) || links.length === 0) {
        return NextResponse.json(
          { error: 'links must be a non-empty array when provided' },
          { status: 400 }
        );
      }
      const out: CommitLink[] = [];
      const seenTargets = new Set<string>();
      let centiSum = 0;
      for (const raw of links as LinkInput[]) {
        const t = raw?.targetType;
        if (t !== 'project' && t !== 'routine' && t !== 'trip' && t !== 'module') {
          return NextResponse.json(
            { error: `allocation targetType must be project | routine | trip | module` },
            { status: 400 }
          );
        }
        const p = raw?.percent;
        if (typeof p !== 'number' || !Number.isFinite(p) || p <= 0 || p > 100) {
          return NextResponse.json(
            { error: 'each allocation percent must be a number in (0, 100]' },
            { status: 400 }
          );
        }
        const centi = Math.round(p * 100);
        if (Math.abs(p * 100 - centi) > 1e-9) {
          return NextResponse.json(
            { error: `allocation percent ${p} has more than 2 decimal places` },
            { status: 400 }
          );
        }
        centiSum += centi;

        if (t === 'module') {
          const key = raw?.moduleKey;
          if (typeof key !== 'string' || !MODULE_KEYS.has(key)) {
            return NextResponse.json(
              { error: `moduleKey must be one of: ${[...MODULE_KEYS].join(', ')}` },
              { status: 400 }
            );
          }
          const dupKey = `module:${key}`;
          if (seenTargets.has(dupKey)) {
            return NextResponse.json({ error: `duplicate allocation target ${dupKey}` }, { status: 400 });
          }
          seenTargets.add(dupKey);
          out.push({ module_key: key, percent: centi / 100 });
          continue;
        }

        const targetId = raw?.targetId;
        if (typeof targetId !== 'string' || targetId.length === 0) {
          return NextResponse.json(
            { error: `allocation targetId required for targetType ${t}` },
            { status: 400 }
          );
        }
        const dupKey = `${t}:${targetId}`;
        if (seenTargets.has(dupKey)) {
          return NextResponse.json({ error: `duplicate allocation target ${dupKey}` }, { status: 400 });
        }
        seenTargets.add(dupKey);

        // Ownership per target — user-scoped findFirst, defensive 404.
        if (t === 'project') {
          const row = await prisma.operations_projects.findFirst({
            where: { id: targetId, user_id: user.id }, select: { id: true },
          });
          if (!row) return NextResponse.json({ error: 'Project not found' }, { status: 404 });
          out.push({ project_id: targetId, percent: centi / 100 });
        } else if (t === 'routine') {
          const row = await prisma.operations_routines.findFirst({
            where: { id: targetId, user_id: user.id }, select: { id: true },
          });
          if (!row) return NextResponse.json({ error: 'Routine not found' }, { status: 404 });
          out.push({ routine_id: targetId, percent: centi / 100 });
        } else {
          const row = await prisma.trips.findFirst({
            where: { id: targetId, userId: user.id }, select: { id: true },
          });
          if (!row) return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
          out.push({ trip_id: targetId, percent: centi / 100 });
        }
      }
      if (centiSum !== 10000) {
        return NextResponse.json(
          { error: `Allocations must total exactly 100% — got ${(centiSum / 100).toFixed(2)}%` },
          { status: 400 }
        );
      }
      validatedLinks = out;
    }

    // Resolve entityId: use provided or fall back to user's default entity
    let resolvedEntityId = entityId;
    if (!resolvedEntityId) {
      const defaultEntity = await prisma.entities.findFirst({
        where: { userId: user.id, is_default: true },
      });
      if (!defaultEntity) {
        return NextResponse.json(
          { error: 'No entityId provided and no default entity found' },
          { status: 400 }
        );
      }
      resolvedEntityId = defaultEntity.id;
    }

    // SECURITY: Verify all transactions belong to this user
    const ownedTxns = await prisma.transactions.findMany({
      where: { id: { in: transactionIds }, accounts: { userId: user.id } },
      select: { id: true },
    });

    if (ownedTxns.length !== transactionIds.length) {
      return NextResponse.json(
        { error: 'Some transactions do not belong to your account' },
        { status: 403 }
      );
    }

    // ─── POST-01: THE DOCUMENT GATE — over EVERY transaction, BEFORE any posting ──
    // The user's booking links for the batch (userId-scoped; transactionId is the
    // bank row's own id, the same id this body names), decided by the pure gate
    // (src/lib/posting/documentGate.ts): a 'proposed' link anywhere → 409 by name
    // listing the transaction and link ids, NOTHING posted; exactly one 'accepted'
    // → that booking is the posting's document (the accept IS the authorization);
    // more than one 'accepted' → 409 by name; only 'rejected' or none → a posting
    // of no booking. The document never chooses the account: accountCode below is
    // the user's, and for a refund the writer derives it from the posted charge.
    const batchLinks = await prisma.transaction_reservation_links.findMany({
      where: { userId: user.id, transactionId: { in: transactionIds }, status: { in: ['proposed', 'accepted'] } },
      select: { id: true, transactionId: true, reservationId: true, moneyEventId: true, status: true },
    });
    const gate = documentsForBatch(transactionIds, batchLinks);
    if (!gate.ok) {
      return NextResponse.json(
        {
          error: gate.refusal.message,
          reason: gate.refusal.reason,
          transactionIds: gate.refusal.transactionIds,
          linkIds: gate.refusal.linkIds,
          committed: 0,
        },
        { status: 409 }
      );
    }

    const batchRequestId = randomUUID();
    const results = [];
    const errors = [];

    for (const txnId of transactionIds) {
      try {
        const plaidTxn = await prisma.transactions.findUnique({
          where: { id: txnId },
          include: { accounts: true },
        });

        if (!plaidTxn) {
          errors.push({ txnId, error: 'Transaction not found' });
          continue;
        }

        // PENDING-01 (Alex, 2026-11-11): A PENDING BANK ROW IS NEVER A POSTING'S SOURCE. A row the bank still
        // lists as pending is refused by name, per row, as soon as it is loaded and before anything else is
        // decided about it: the sync replaces a pending row with its posted copy, and a posting made from the
        // pending one is left pointing at a row that is gone. Nothing posts for this row; the batch's other
        // rows go on (the rule and the words: src/lib/books/bankPending.ts).
        if (isPendingAtBank(plaidTxn)) {
          errors.push({ txnId, error: pendingCommitRefusal(plaidTxn.name) });
          continue;
        }

        // Look up bank COA account dynamically from the linked Plaid account
        const linkedAccount = plaidTxn.accounts;

        // FX-01 (Alex, 2026-10-30, ruling F): THE PLAID RULE AT COMMIT. The account's stated currency
        // (accounts.isoCurrencyCode — as Plaid stated it, or NULL) must BE the books' functional
        // currency, and the row's own stated currency (transactions.iso_currency_code) must agree with
        // it — refused by name here, before anything posts; never converted
        // (src/lib/books/functionalCurrency.ts postingCurrencyRule).
        const currency = postingCurrencyRule(linkedAccount, { id: plaidTxn.id, iso_currency_code: plaidTxn.iso_currency_code });
        if (!currency.ok) {
          errors.push({ txnId, error: currency.error });
          continue;
        }

        const bankAccountCode = linkedAccount.accountCode;

        if (!bankAccountCode) {
          errors.push({
            txnId,
            error: `Linked account "${linkedAccount.name}" has no accountCode mapped. Set accountCode on the accounts table first.`,
          });
          continue;
        }

        // BANKBOOK-01 (2026-12-20): THE BANK'S BOOK IS THE BOOK bankSideOf RESOLVES (src/lib/books/bankSide.ts —
        // the one resolver the reconciliation and the balance sheets read). It may differ from resolvedEntityId,
        // the category's book (a personal bank account paying a business expense). When it resolves none, this
        // row is refused in the resolver's own words and nothing posts for it — never the category's book in its
        // place; the batch's other rows go on.
        const bankBooks = await prisma.entities.findMany({
          where: { userId: user.id },
          select: { id: true, entity_type: true },
        });
        const bankSide = bankSideOf(linkedAccount, bankBooks);
        if (!bankSide.ok) {
          errors.push({ txnId, error: bankSide.error });
          continue;
        }
        const bankEntityId = bankSide.entityId;

        // Per-transaction request_id: batch prefix + transaction ID
        // Enables individual idempotency checks while preserving batch traceability
        const requestId = `${batchRequestId}-${plaidTxn.transactionId}`;

        // POST-01: the gate decided every transaction in this batch; a row it did
        // not decide is a fault, never a posting of no booking by default.
        const document = gate.documents.get(txnId);
        if (document === undefined) throw new Error(`POST-01 the document gate decided nothing for transaction ${txnId}`);

        const journalEntry = await commitPlaidTransaction(prisma, {
          userId: user.id,
          entityId: resolvedEntityId,
          bankEntityId,
          transactionId: plaidTxn.transactionId,
          accountCode,
          bankAccountCode,
          date: new Date(plaidTxn.date),
          amount: plaidTxn.amount,
          description: plaidTxn.name,
          merchantName: plaidTxn.merchantName || undefined,
          requestId,
          createdBy: userEmail,
          // DIM-3: validated above — born WITH the entry, atomically.
          vendorId: typeof vendorId === 'string' ? vendorId : undefined,
          links: validatedLinks,
          // POST-01: the accepted link's booking, born WITH the entry; null = none.
          document: document === null ? undefined : document,
        });

        // AUDIT-01 (2026-09-26): a posting that documents a booking is a change to
        // that booking — reservation_posted through the ONE audit port, after the
        // writer returns, the entry its evidence (a retried commit returns the
        // same entry, so the same fact is one row). A failed audit write is named
        // by the port and never fails the posting.
        if (document !== null) {
          await recordBookingEvent({
            reservation: { id: document.reservationId, userId: user.id },
            kind: 'reservation_posted',
            actor: humanActor({ id: user.id, email: userEmail }),
            before: null,
            after: { entryId: journalEntry.id, transactionId: plaidTxn.id, moneyEventId: document.moneyEventId },
            evidence: { table: 'journal_entries', id: journalEntry.id },
          });
        }

        // Track whether the user overrode the auto-categorization prediction
        const wasOverridden = !!(
          plaidTxn.predicted_coa_code && plaidTxn.predicted_coa_code !== accountCode
        );

        // Update override metadata on the transaction
        await prisma.transactions.update({
          where: { id: txnId },
          data: {
            subAccount: subAccount || null,
            entity_id: resolvedEntityId,
            manually_overridden: wasOverridden,
            overridden_at: wasOverridden ? new Date() : null,
          },
        });

        // Merchant memory feedback loop
        if (plaidTxn.merchantName) {
          const merchantName = plaidTxn.merchantName;
          const categoryPrimary =
            (plaidTxn.personal_finance_category as Record<string, string>)?.primary || null;
          const categoryDetailed =
            (plaidTxn.personal_finance_category as Record<string, string>)?.detailed || null;

          // Penalize wrong prediction
          if (wasOverridden) {
            const wrongMapping = await prisma.merchant_coa_mappings.findUnique({
              where: {
                userId_merchant_name_plaid_category_primary: {
                  userId: user.id,
                  merchant_name: merchantName,
                  plaid_category_primary: categoryPrimary || '',
                },
              },
            });

            if (wrongMapping && wrongMapping.coa_code === plaidTxn.predicted_coa_code) {
              const newConfidence = Math.max(0, wrongMapping.confidence_score.toNumber() - 0.2);
              if (newConfidence < 0.3) {
                await prisma.merchant_coa_mappings.delete({
                  where: { id: wrongMapping.id },
                });
              } else {
                await prisma.merchant_coa_mappings.update({
                  where: { id: wrongMapping.id },
                  data: { confidence_score: newConfidence, last_used_at: new Date() },
                });
              }
            }
          }

          // Reinforce or create correct mapping
          const existing = await prisma.merchant_coa_mappings.findUnique({
            where: {
              userId_merchant_name_plaid_category_primary: {
                userId: user.id,
                merchant_name: merchantName,
                plaid_category_primary: categoryPrimary || '',
              },
            },
          });

          if (existing && existing.coa_code === accountCode) {
            await prisma.merchant_coa_mappings.update({
              where: { id: existing.id },
              data: {
                usage_count: { increment: 1 },
                confidence_score: Math.min(0.99, existing.confidence_score.toNumber() + 0.1),
                last_used_at: new Date(),
              },
            });
          } else if (!existing) {
            await prisma.merchant_coa_mappings.create({
              data: {
                id: randomUUID(),
                userId: user.id,
                entity_id: resolvedEntityId,
                merchant_name: merchantName,
                plaid_category_primary: categoryPrimary,
                plaid_category_detailed: categoryDetailed,
                coa_code: accountCode,
                sub_account: subAccount || null,
                confidence_score: wasOverridden ? 0.6 : 0.5,
              },
            });
          }
        }

        results.push({ txnId, journalEntryId: journalEntry.id, success: true, alreadyExisted: journalEntry.alreadyExisted || false });
      } catch (error: unknown) {
        if (error instanceof PeriodClosedError) {
          return NextResponse.json({ error: error.message }, { status: 409 });
        }

        const message = error instanceof Error ? error.message : 'Unknown error';

        // Handle duplicate commit (unique constraint on source_type + source_id)
        if (
          message.includes('Unique constraint') ||
          message.includes('unique constraint') ||
          message.includes('idx_unique_source_commit')
        ) {
          errors.push({ txnId, error: 'Transaction already committed' });
          continue;
        }

        // HYG-02: a ValidationError's guidance reaches the body verbatim; a fault stays on the server.
        if (!(error instanceof ValidationError)) console.error('[Commit] transaction failed:', txnId, summarizeError(error));
        errors.push({ txnId, error: userFacingMessage(error, 'Commit failed') });
      }
    }

    const status = errors.length > 0 && results.length === 0 ? 409 : 200;

    return NextResponse.json(
      {
        success: results.length > 0,
        committed: results.length,
        errorCount: errors.length,
        results,
        errors,
      },
      { status }
    );
  } catch (error: unknown) {
    return failClosedResponse('Commit API', 'Commit write failed', error);
  }
}
