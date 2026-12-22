import { ValidationError } from '@/lib/errors/ValidationError';
import { renderCode } from './scheme';
import type { ChartAccountRow } from './accounts';

/**
 * COA-01 — reclassify: move a balance from one account to another by POSTING
 * A NEW JOURNAL ENTRY with a memo. Nothing old is edited: the prior entries,
 * lines and transactions stay exactly as posted (the no_ledger_updates trigger
 * would refuse an edit anyway — src/lib/journal-entry-service.ts's doctrine).
 * Used for Finnhub B-5130 → B-6250 once the fixed-cost family exists.
 *
 * planReclassification is pure and fails loud: same entity, same family (an
 * expense balance moves to an expense account — across families is a manual
 * entry, not a reclass), the target active, a memo, an amount within the
 * source balance. The entry it plans is balanced by construction — one debit
 * and one credit of the same amount — and the balance deltas follow the same
 * rule every writer uses (journal-entry-service.ts:50-53, manual/route.ts:98-100):
 * an entry of the account's own balance_type adds, the other subtracts.
 */

export interface ReclassInput {
  from: ChartAccountRow;
  to: ChartAccountRow;
  /** Cents to move; omitted → the whole balance. */
  amountCents?: bigint | number | string | null;
  memo: unknown;
  date: Date;
}

export interface ReclassLine {
  account_id: string;
  entry_type: 'D' | 'C';
  amount: bigint;
  /** What the line does to chart_of_accounts.settled_balance. */
  balanceDelta: bigint;
}

export interface ReclassPlan {
  amount: bigint;
  memo: string;
  date: Date;
  description: string;
  lines: [ReclassLine, ReclassLine];
  metadata: { reclass: { from_id: string; from_code: string; to_id: string; to_code: string; amount_cents: string; memo: string } };
}

function toCents(input: ReclassInput['amountCents'], whole: bigint): bigint {
  if (input === undefined || input === null || input === '') return whole;
  let n: bigint;
  try {
    n = typeof input === 'bigint' ? input : BigInt(typeof input === 'number' ? Math.round(input) : String(input).trim());
  } catch {
    throw new ValidationError(`amountCents "${String(input)}" is not a whole number of cents`, { field: 'amountCents' });
  }
  return n;
}

const other = (t: 'D' | 'C'): 'D' | 'C' => (t === 'D' ? 'C' : 'D');

export function planReclassification(input: ReclassInput): ReclassPlan {
  const { from, to } = input;
  const fromCode = renderCode(from.code, from.entity_type, from.sub_type);
  const toCode = renderCode(to.code, to.entity_type, to.sub_type);
  if (from.id === to.id) throw new ValidationError(`${fromCode} cannot be reclassified into itself`, { field: 'toCode' });
  if (from.entity_id !== to.entity_id) throw new ValidationError(`${fromCode} and ${toCode} are in different entities — a reclass stays inside one chart`, { field: 'toCode' });
  if (from.account_type !== to.account_type) {
    throw new ValidationError(
      `a reclass moves a balance within one family — ${fromCode} is ${from.account_type}, ${toCode} is ${to.account_type}; use a manual journal entry across families`,
      { field: 'toCode' },
    );
  }
  if (from.balance_type !== to.balance_type) {
    throw new ValidationError(`${fromCode} (${from.balance_type}) and ${toCode} (${to.balance_type}) carry different normal balances — not a reclass`, { field: 'toCode' });
  }
  if (to.is_archived) throw new ValidationError(`${toCode} is retired — restore it before moving a balance into it`, { field: 'toCode' });
  const memo = typeof input.memo === 'string' ? input.memo.trim().replace(/\s+/g, ' ') : '';
  if (!memo) throw new ValidationError('a memo is required — say why the balance moves', { field: 'memo' });
  if (!(input.date instanceof Date) || Number.isNaN(input.date.getTime())) throw new ValidationError('date is not a date', { field: 'date' });

  const balance = BigInt(from.settled_balance);
  if (balance === BigInt(0)) throw new ValidationError(`${fromCode} has a zero balance — nothing to move`, { field: 'fromCode' });
  const whole = balance < BigInt(0) ? -balance : balance;
  const amount = toCents(input.amountCents, whole);
  if (amount <= BigInt(0)) throw new ValidationError('amountCents must be more than zero', { field: 'amountCents' });
  if (amount > whole) throw new ValidationError(`amountCents ${amount} is more than ${fromCode}'s balance of ${whole} cents`, { field: 'amountCents' });

  const normal = from.balance_type as 'D' | 'C';
  // A positive balance sits on the account's normal side: take it OFF with the
  // other side and put it ON the target with the normal side. A negative
  // balance is the mirror image.
  const fromType: 'D' | 'C' = balance > BigInt(0) ? other(normal) : normal;
  const toType: 'D' | 'C' = other(fromType);
  const delta = (entryType: 'D' | 'C', balanceType: string) => (entryType === balanceType ? amount : -amount);
  const lines: [ReclassLine, ReclassLine] = [
    { account_id: from.id, entry_type: fromType, amount, balanceDelta: delta(fromType, from.balance_type) },
    { account_id: to.id, entry_type: toType, amount, balanceDelta: delta(toType, to.balance_type) },
  ];
  return {
    amount,
    memo,
    date: input.date,
    description: `Reclassify ${fromCode} → ${toCode}: ${memo}`,
    lines,
    metadata: { reclass: { from_id: from.id, from_code: from.code, to_id: to.id, to_code: to.code, amount_cents: amount.toString(), memo } },
  };
}

/**
 * The write port a reclass needs — ONE posting of the whole entry (HYG-04:
 * postJournal's `post` in production — the journal row, every line in one
 * statement, the balance moves, the id read back after commit). There is no
 * way to edit a prior row through it.
 */
export interface PostingDb {
  postEntry(input: {
    entry: {
      userId: string;
      entity_id: string;
      date: Date;
      description: string;
      source_type: 'reclass';
      status: 'posted';
      request_id: string;
      created_by: string | null;
      metadata: ReclassPlan['metadata'];
    };
    lines: Array<{ account_id: string; entry_type: 'D' | 'C'; amount: bigint; balanceDelta: bigint; created_by: string | null }>;
  }): Promise<{ id: string }>;
}

export interface PostingContext {
  userId: string;
  entityId: string;
  requestId: string;
  createdBy: string | null;
}

export async function postReclassification(db: PostingDb, ctx: PostingContext, plan: ReclassPlan): Promise<{ journalEntryId: string }> {
  const je = await db.postEntry({
    entry: {
      userId: ctx.userId,
      entity_id: ctx.entityId,
      date: plan.date,
      description: plan.description,
      source_type: 'reclass',
      status: 'posted',
      request_id: ctx.requestId,
      created_by: ctx.createdBy,
      metadata: plan.metadata,
    },
    lines: plan.lines.map((line) => ({ account_id: line.account_id, entry_type: line.entry_type, amount: line.amount, balanceDelta: line.balanceDelta, created_by: ctx.createdBy })),
  });
  return { journalEntryId: je.id };
}

/**
 * RECLASS-UNDO-01 (2026-12-22) — A MOVE CAN BE UNDONE, AND THE UNDO IS A POSTING TOO.
 *
 * Nothing old is edited here either. The undo posts the move's REVERSAL — every line of the move on its opposite
 * side, the same amount, each balance moved back by the rule the move itself used (the doctrine above, :16–:18: a
 * line of the account's own balance_type adds, the other subtracts) — and then MARKS the move reversed: its status
 * and its reversed_by_entry_id, the two columns the ledger lets a posted entry change
 * (prisma/migrations/20260227000100_protect_journal_entries). From then on the statements' read holds both out —
 * it keeps no reversal and no entry a reversal answers (src/lib/books/statementsRead.ts) — and each account's
 * balance stands where it stood before the move.
 *
 * planReclassUndo is pure and refuses by name. The words below are the undo's only words, typed once: the route
 * (src/app/api/chart-of-accounts/reclassify/undo/route.ts) answers its refusals in them, and an opened move on
 * Books → Journal entries (src/components/dashboard/JournalEntryEngine.tsx) asks in them.
 */
export const RECLASS_UNDO_WORDS = {
  /** Refused: the entry is not a move between accounts. */
  notAMove: 'Only a move between accounts can be undone here.',
  /** Refused: a reversal already answers this move. */
  alreadyUndone: 'This move was already undone.',
  /** Refused: the entry is itself a reversal. */
  aReversal: 'A reversal cannot be undone here.',
  /** What an opened move asks, under its lines. */
  ask: "Undo this move? Both entries leave every statement, and each account's balance goes back.",
  /** The button that posts the reversal. */
  undo: 'undo this move',
  /** The button that closes the entry and posts nothing. */
  keep: 'keep it',
} as const;

/** Where the undo is posted — the route's path, typed once. */
export const RECLASS_UNDO_ROUTE = '/api/chart-of-accounts/reclassify/undo';

/** The three columns that say whether an entry is a move that still counts — by the names the database and the wire both use. */
export interface UndoFacts {
  source_type: string | null;
  is_reversal: boolean;
  reversed_by_entry_id: string | null;
}

/** A move's source_type — the port's own literal (:121): the compiler refuses any other word here. */
const MOVE_SOURCE_TYPE: Parameters<PostingDb['postEntry']>[0]['entry']['source_type'] = 'reclass';

/**
 * Why an entry cannot be undone here — null when it is a move that still counts. ONE reading, the rule's and the
 * screen's. A reversal is answered first, in its own words (it is no move either); then any entry that is not a
 * move; then a move a reversal already answers. Each column is read for exactly what it must hold, so an entry is
 * never taken for a live move by a column it does not carry.
 */
export function reclassUndoRefusal(entry: UndoFacts): string | null {
  if (entry.is_reversal !== false) return RECLASS_UNDO_WORDS.aReversal;
  if (entry.source_type !== MOVE_SOURCE_TYPE) return RECLASS_UNDO_WORDS.notAMove;
  if (entry.reversed_by_entry_id !== null) return RECLASS_UNDO_WORDS.alreadyUndone;
  return null;
}

/** A posted entry as the undo reads it: its own row, and its lines — each with its account's normal balance. */
export interface ReclassUndoEntry extends UndoFacts {
  id: string;
  entity_id: string;
  description: string;
  ledger_entries: ReadonlyArray<{
    account_id: string;
    /** 'D' or 'C' as stored; anything else is refused by name. */
    entry_type: string;
    /** Cents. */
    amount: bigint;
    account: { balance_type: string };
  }>;
}

export interface ReclassUndoPlan {
  /** The move this plan reverses. */
  moveId: string;
  /** The move's own book — its reversal is posted in it. */
  entityId: string;
  description: string;
  lines: ReclassLine[];
}

/** A stored side read as a side: 'D' or 'C', or a failure that names it — never taken for the other one. */
function sideOf(stored: string, what: string): 'D' | 'C' {
  if (stored === 'D' || stored === 'C') return stored;
  throw new Error(`${what} is ${JSON.stringify(stored)}, not D or C — the move cannot be mirrored`);
}

export function planReclassUndo(entry: ReclassUndoEntry): ReclassUndoPlan {
  const refusal = reclassUndoRefusal(entry);
  if (refusal !== null) throw new ValidationError(refusal, { status: 409 });
  return {
    moveId: entry.id,
    entityId: entry.entity_id,
    description: `REVERSAL: ${entry.description}`,
    lines: entry.ledger_entries.map((line) => {
      // The move's line, mirrored: the opposite side, the same amount — and the balance by the move's own rule.
      const side = other(sideOf(line.entry_type, `entry ${entry.id}: a line's side`));
      const normal = sideOf(line.account.balance_type, `entry ${entry.id}: account ${line.account_id}'s normal balance`);
      return { account_id: line.account_id, entry_type: side, amount: line.amount, balanceDelta: side === normal ? line.amount : -line.amount };
    }),
  };
}

/**
 * What an undo writes, inside its one transaction — three things and no more: the period-close guard, ONE posting
 * of the whole reversal (HYG-04: postJournal's `post` in production), and the move's mark. The mark is the only way
 * to change a prior row through this port, and it changes two columns of one entry.
 */
export interface UndoPostingTx {
  /** The period-close guard on the day the reversal is dated: a closed period throws, before anything is written. */
  assertPeriodOpen(entityId: string, date: Date): Promise<void>;
  postEntry(input: {
    entry: {
      userId: string;
      entity_id: string;
      date: Date;
      description: string;
      source_type: 'reversal';
      source_id: null;
      status: 'posted';
      is_reversal: true;
      reverses_entry_id: string;
      request_id: string;
      created_by: string | null;
    };
    lines: Array<{ account_id: string; entry_type: 'D' | 'C'; amount: bigint; balanceDelta: bigint; created_by: string | null }>;
  }): Promise<{ id: string }>;
  /**
   * The move marked reversed — status 'reversed', reversed_by_entry_id the reversal's id — and ONLY while no
   * reversal answers it yet. Answers how many entries it marked: 1, or 0 when another undo got there first.
   */
  markReversed(input: { moveId: string; reversalId: string }): Promise<number>;
}

/** The write port an undo needs: ONE transaction (postJournal's, in production) — what its body writes lands together, or none of it does. */
export interface UndoPostingDb {
  inOneTransaction<T>(body: (tx: UndoPostingTx) => Promise<T>): Promise<T>;
}

export interface UndoPostingContext {
  userId: string;
  requestId: string;
  createdBy: string | null;
  /** The day the reversal is dated — today, by the caller's clock, read once. */
  today: Date;
}

export async function postReclassUndo(db: UndoPostingDb, ctx: UndoPostingContext, plan: ReclassUndoPlan): Promise<{ reversalId: string }> {
  return db.inOneTransaction(async (tx) => {
    // Period close first — a reversal is dated today, and a closed period refuses before any write.
    await tx.assertPeriodOpen(plan.entityId, ctx.today);
    const reversal = await tx.postEntry({
      entry: {
        userId: ctx.userId,
        entity_id: plan.entityId,
        date: ctx.today,
        description: plan.description,
        source_type: 'reversal',
        source_id: null,
        status: 'posted',
        is_reversal: true,
        reverses_entry_id: plan.moveId,
        request_id: ctx.requestId,
        created_by: ctx.createdBy,
      },
      lines: plan.lines.map((line) => ({ account_id: line.account_id, entry_type: line.entry_type, amount: line.amount, balanceDelta: line.balanceDelta, created_by: ctx.createdBy })),
    });
    // The move leaves every statement with its reversal. A move another undo marked in the meantime is refused
    // HERE, inside the transaction — so this reversal and its balance moves go back with it.
    const marked = await tx.markReversed({ moveId: plan.moveId, reversalId: reversal.id });
    if (marked !== 1) throw new ValidationError(RECLASS_UNDO_WORDS.alreadyUndone, { status: 409 });
    return { reversalId: reversal.id };
  });
}
