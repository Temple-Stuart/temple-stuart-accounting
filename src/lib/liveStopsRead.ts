/**
 * BLOG-LIVE-01 (Alex, 2026-12-04) — THE ONE READ of the live stops, as a function: the Time sheet's own two functions, unchanged
 * and unwidened, called the way the ledger GET calls them (src/app/api/operations/ledger/route.ts) — allSpanAsked, then
 * taskLedgerAnswerOf (src/lib/operations/ledgerAnswer.ts) — and the answer's sheet handed to the pure reader
 * (src/lib/liveStops.ts) beside the typed log (src/lib/wasHere.ts).
 *
 * No query is added and none is written by hand: every where in those two names the id handed in (ledgerAnswer.ts's header).
 * The database, the owner's id and the clock are PARAMETERS — nothing of a request reaches this file, and it imports nothing of
 * next. READ-ONLY: it writes nothing and calls no paid service. A span the sheet refuses is thrown by name, with its message. A
 * stay that could be given no id is logged once, here; the page draws none.
 */

import { allSpanAsked, taskLedgerAnswerOf } from './operations/ledgerAnswer';
import { utcDay } from './budget/reportInputs';
import { WAS_HERE } from './wasHere';
import { LiveStopsError, liveStopsOf, type LiveStopsAnswer } from './liveStops';
import { livePlaceLine } from './liveStopWords';

/** What the sheet's two functions take. */
type Db = Parameters<typeof taskLedgerAnswerOf>[0];

/** The live stops of one account's sheet, read now: today is now's UTC day. */
export async function readLiveStops(db: Db, ownerId: string, now: Date): Promise<LiveStopsAnswer> {
  const today = utcDay(now);
  const span = await allSpanAsked(db, ownerId, today);
  if (!span.ok) throw new LiveStopsError(`readLiveStops: the sheet's span was refused — ${span.message}`);
  const answer = await taskLedgerAnswerOf(db, ownerId, { from: span.from, to: span.to }, now);
  const read = liveStopsOf(answer.sheet, WAS_HERE, { today, readAt: now.toISOString() });
  for (const stay of read.refused) console.error(`live stops: the stay at ${livePlaceLine(stay.place)} from ${stay.from} has no page — ${stay.why}`);
  return read;
}
