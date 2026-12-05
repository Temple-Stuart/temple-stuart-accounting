/**
 * pasteSave — THE SAVE: THE PASTED ROWS GO ONTO THE TIME SHEET, THROUGH THE WRITERS THAT EXIST (PASTE-02, Alex, 2026-11-27).
 *
 * "i gave you a spread sheet data i want to see, and im still seeing the old data" (2026-11-25).
 *
 * PASTE-01 reads the rows of his sheet on /time and shows where each lands (pasteRows.ts), and writes nothing. This is the write's
 * rule: one button over the preview (ledger/PasteRows.tsx), through the routes "+ expense" and a row's own forms already write to,
 * and the line route's PATCH — no new route, no migration, no column.
 *
 * PURE: no fetch, no clock, no Prisma — the writers are handed in. Here, in order:
 *   1. THE WRITES — the placed rows that have something to write, in the paste's order (pasteWritesOf).
 *   2. A ROW'S STEPS — on a stop that stands: the vendor added to the book (a new name), the vendor on the stop, the record. A new
 *      one-off: the stop, its line read back, the stop's minutes, the vendor added, the vendor on the stop, the record.
 *   3. THE ONE RUNNER (runPaste) — a row at a time. A write a route refuses STOPS the save: that row says the step and the route's
 *      own words, and every row after it is not tried. Nothing is retried and nothing is undone.
 *   4. THE WORDS — the button, the names a save would add, each row's outcome, the run's line.
 * A new vendor is added ONCE a save, however many rows name it. The paste never writes over what stands: pasteRows.ts places a row
 * so that it writes only what its stop lacks, so what is in is never written twice — a save that stopped is finished by reading
 * the rows and saving again. Every word the save prints is typed here, once.
 *
 * COALEVELS-01 (Alex, 2026-11-27) — THE SAVE WRITES FOUR THINGS MORE (it carries TIMESHEET-04c, which was written and never run on
 * its own): the additions to the chart — a sub-account for a Type that has none under its account — FIRST, before any row, and a refusal
 * of one is said on its line and stops nothing (a stop's name is its Type either way); a row's planned items, WITH its vendor's
 * write; its vendor's Instagram tag, after the vendor and before the record; and a one-off's record carries the row's notes. Nine
 * steps, eight writers. Still pure, still one runner.
 *
 * SHEET-01 (Alex, 2026-11-28) — THE SAVE WROTE THE PASTE'S TRIPS, FIRST: before the sub-accounts and before any row, one call a trip
 * (the stays' one writer, stays/stayWrites.ts createStay, handed in as addStay) — until ROWPLACE-01 (Alex, 2026-11-30): THE PASTE WRITES NO
 * TRIP. A new one-off carries its row's own place in its create (ledger.ts oneOffBody — pasteRows.ts reads it from the row's Trip Name). The
 * step 'stay', the writer addStay, PasteTripWrite, the trips' outcomes and their words are gone. Nine steps, eight writers, as COALEVELS-01 left them.
 *
 * VIA-01 (Alex, 2026-11-30) — A ROW'S BOOKED VIA, WITH ITS VENDOR. A booked via new to the book is added after the vendor, once a save — a name a row
 * before it added, as a vendor or as a booked via, is where its id comes from (one list, DIM-1) — and is set in the vendor's ONE write (the plan-vendors
 * POST takes bookedViaId beside the vendor); its tag after the vendor's. Eleven steps ('viaDirectory', 'viaTag'), the same eight writers. The names a save
 * adds, and the button's counts, include the booked vias.
 *
 * PLANWHY-01 (Alex, 2026-12-04) — A ROW'S WHY, ON ITS STOP'S VENDOR ROW. The why rides the vendor's ONE write (the plan-vendors POST takes why beside the vendor): a new
 * one-off's body carries it (ledger.ts vendorBody), a stop's body carries it here. His answer in the session ("fill empty WHYs"): a stop's STANDING vendor is named to carry
 * the row's why as it is named to carry its planned items — ONE call, nothing of the vendor written. Twelve steps ('why', after 'items'), the same eight writers. The button
 * counts the stops given a why.
 */
import { NOT_TRIED_WORDS, STEP_WORDS, oneOffBody, recordBody, vendorBody, type BookWord, type ExpenseValues, type LedgerAddress } from '@/lib/operations/ledger';
import type { PasteChartAdd, PastePlacement, PasteRecordBody, PasteRow, PasteShownRow, PastedTag, PastedVendor, PastedVia } from '@/lib/operations/pasteRows';
import { vendorNameKey } from '@/lib/operations/planVendor';

// ── 1 · THE WRITES ──────────────────────────────────────────────────────────

/** A book as a write names it: its id (the routes') and its word (the page's). */
export interface PasteWriteBook {
  readonly id: string;
  readonly word: BookWord;
}

/**
 * What ONE placed row writes. `stop`: a row on a stop that stands — the sheet row's own address, and the record's body or null.
 * `oneOff`: a new one-off — "+ expense"'s own values for it, its minutes or null, whether it is recorded went, and the notes of
 * that record — RECWHAT-01 (2026-12-05): and its what, beside them. Both carry the row's number in the paste, its day, its book, its vendor (none · the book's own · new to the book ·
 * standing), the tag it sets on its vendor or null, and the planned items it writes or null. VIA-01 (2026-11-30): and its booked via (none · the book's own ·
 * new to the book — set with its vendor) and the tag it sets on that, or null. PLANWHY-01 (2026-12-04): and the why it writes on its stop's vendor row (`whyPicked` — pasteRows.ts
 * names the pasted cell so), or null.
 */
export type PasteWrite =
  | { readonly kind: 'stop'; readonly row: number; readonly day: string; readonly book: PasteWriteBook; readonly vendor: PastedVendor; readonly via: PastedVia; readonly tag: PastedTag | null; readonly viaTag: PastedTag | null; readonly items: string | null; readonly whyPicked: string | null; readonly address: LedgerAddress; readonly record: PasteRecordBody | null }
  | { readonly kind: 'oneOff'; readonly row: number; readonly day: string; readonly book: PasteWriteBook; readonly vendor: PastedVendor; readonly via: PastedVia; readonly tag: PastedTag | null; readonly viaTag: PastedTag | null; readonly items: string | null; readonly whyPicked: string | null; readonly values: ExpenseValues; readonly minutes: number | null; readonly went: boolean; readonly notes: string | null; readonly what: string | null };

/**
 * THE WRITES of a paste: the placed rows that have something to write, in the paste's order. A row on a stop is one when it has a
 * vendor (the book's own, new, or the stop's standing one — named to carry planned items or a why, PLANWHY-01), a record's body, or a tag to set (VIA-01: its booked via's among them); every
 * new one-off is one. A row on a stop with none of the three — its vendor and its record already stand, or it holds none — is
 * not. The placements are placePaste's, row for row.
 */
export function pasteWritesOf(rows: readonly Pick<PasteRow, 'number'>[], placements: readonly PastePlacement[]): PasteWrite[] {
  if (placements.length !== rows.length) throw new Error(`pasteSave: ${placements.length} placements for ${rows.length} rows — one placement a row`);
  const writes: PasteWrite[] = [];
  placements.forEach((placement, i) => {
    const row = rows[i].number;
    if (placement.kind === 'plan') {
      if (placement.vendor.kind === 'none' && placement.record === null && placement.tag === null && placement.viaTag === null) return; // VIA-01 (2026-11-30): or its booked via's tag
      writes.push({ kind: 'stop', row, day: placement.stop.day, book: { id: placement.book.id, word: placement.book.word }, vendor: placement.vendor, via: placement.via, tag: placement.tag, viaTag: placement.viaTag, items: placement.items, whyPicked: placement.whyPicked, address: placement.stop.address, record: placement.record });
    } else if (placement.kind === 'oneOff') {
      writes.push({
        kind: 'oneOff', row, day: placement.values.day, book: { id: placement.book.id, word: placement.book.word }, vendor: placement.vendor, via: placement.via, tag: placement.tag, viaTag: placement.viaTag, items: placement.items, whyPicked: placement.whyPicked,
        values: placement.values, minutes: placement.minutes, went: placement.happened.kind === 'went', notes: placement.happened.kind === 'went' ? placement.happened.notes : null, what: placement.happened.kind === 'went' ? placement.happened.what : null,
      });
    }
  });
  return writes;
}

/** A sub-account a save adds to the chart: its account's id, that account as it renders, its code and its name. */
export interface PasteAdd {
  readonly accountId: string;
  readonly rendered: string;
  readonly code: string;
  readonly name: string;
}
/** THE ADDITIONS a save writes: those pasteRows.ts chartAddsOf listed that took a code — one with none (no ten is left) is said where it is listed, and not written. */
export const pasteAddsOf = (listed: readonly PasteChartAdd[]): PasteAdd[] =>
  listed.flatMap((add) => (add.code === null ? [] : [{ accountId: add.accountId, rendered: add.rendered, code: add.code, name: add.name }]));

// ── 2 · A ROW'S STEPS ───────────────────────────────────────────────────────

/** The save's steps, in the order they run — the chart's additions first, before any row; then a row's, each only when the row has it. COALEVELS-01 (2026-11-27): nine — 'sub-account' at the head, 'items' and 'tag' after 'vendor'; six until then. SHEET-01 (2026-11-28): ten — 'stay' at the head. ROWPLACE-01 (2026-11-30): nine — 'stay' gone with the trips. */
export const PASTE_STEPS = ['sub-account', 'stop', 'line', 'minutes', 'directory', 'viaDirectory', 'vendor', 'items', 'why', 'tag', 'viaTag', 'record'] as const; // PLANWHY-01 (2026-12-04): twelve — 'why' after 'items': a row's why, written with its vendor's write or on its stop's standing vendor · VIA-01 (2026-11-30): eleven — the booked via added to the book after the vendor, its tag after the vendor's; nine until then
export type PasteStep = (typeof PASTE_STEPS)[number];
/** Their words are "+ expense"'s own (ledger.ts STEP_WORDS), and three more (ROWPLACE-01, 2026-11-30: 'the trip', the fourth, left with its step). */
export const PASTE_STEP_WORDS: Readonly<Record<PasteStep, string>> = { ...STEP_WORDS, 'sub-account': 'the sub-account', minutes: "the stop's minutes", items: 'the planned items', why: 'the why', tag: "the vendor's Instagram tag" }; // PLANWHY-01 (2026-12-04): and 'the why'

/** A writer's answer: what came back, or the route's own words. */
export type PasteAnswer<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly words: string };

/**
 * THE WRITERS, handed in — the eight the leaf hands: ledger/ledgerWrites.ts's seven and the stops' one writer (stops/stopWrites.ts
 * setStopRecord). This file reads none: their shapes are typed here. (Six until COALEVELS-01; the stays' writer, addStay, joined them at SHEET-01 and left at ROWPLACE-01.)
 */
export interface PasteWriters {
  /** The one-off stop with its one line; the new routine's id. */
  readonly createOneOff: (body: ReturnType<typeof oneOffBody>) => Promise<PasteAnswer<{ readonly routineId: string }>>;
  /** The line the create wrote, read back. */
  readonly readOneOffLine: (routineId: string) => Promise<PasteAnswer<{ readonly lineId: string }>>;
  /** The line's minutes. */
  readonly setLineMinutes: (lineId: string, minutes: number) => Promise<PasteAnswer<unknown>>;
  /** A new vendor in the book; its id. */
  readonly addVendor: (entityId: string, name: string) => Promise<PasteAnswer<{ readonly vendorId: string }>>;
  /** The vendor on the stop — a line's occurrence, or a routine's own — and, when the row writes any, its planned items with it. VIA-01 (2026-11-30): and its booked via, in the same write (absent: kept). PLANWHY-01 (2026-12-04): and its why, in the same write (absent: kept). */
  readonly setVendor: (body: { readonly kind: LedgerAddress['kind']; readonly id: string; readonly instant: string; readonly vendorId: string; readonly items?: string; readonly bookedViaId?: string; readonly why?: string }) => Promise<PasteAnswer<unknown>>;
  /** A vendor's Instagram tag. */
  readonly setVendorTag: (vendorId: string, tag: string) => Promise<PasteAnswer<unknown>>;
  /** A sub-account under an account of the chart. */
  readonly addSubAccount: (accountId: string, name: string, code: string) => Promise<PasteAnswer<unknown>>;
  /** The stop's record. It throws when the request never reached the route. */
  readonly setRecord: (body: PasteRecordBody) => Promise<{ readonly ok: true } | { readonly ok: false; readonly message: string }>;
}

/**
 * HOW A ROW CAME OUT. `written`: every step it had, in order. `failed`: the steps written before the refusal, the step a route
 * refused, and the route's own words. `not tried`: the save had stopped before it.
 */
export type PasteOutcome =
  | { readonly row: number; readonly state: 'written'; readonly steps: readonly PasteStep[] }
  | { readonly row: number; readonly state: 'failed'; readonly steps: readonly PasteStep[]; readonly step: PasteStep; readonly words: string }
  | { readonly row: number; readonly state: 'not tried' };

/** How an addition to the chart came out: written, or the route's own words. A refusal stops nothing — a stop's name is its Type either way. */
export type PasteAddOutcome = { readonly state: 'written' } | { readonly state: 'failed'; readonly words: string };

/** What the runner says as it goes: how each addition came out (they are written first — one outcome an addition, in their order); the rows' outcomes so far; and the row about to be written — its place among the writes, and its number in the paste — or null once, at the end. ROWPLACE-01 (2026-11-30): the trips' outcomes stood first until then. */
export interface PasteProgress {
  readonly adds: readonly PasteAddOutcome[];
  readonly outcomes: readonly PasteOutcome[];
  readonly at: { readonly i: number; readonly of: number; readonly row: number } | null;
}

// ── 3 · THE ONE RUNNER ──────────────────────────────────────────────────────

/** A new vendor, by its book and its name as the directory compares names (planVendor.ts vendorNameKey). */
const newVendorKey = (bookId: string, name: string): string => JSON.stringify([bookId, vendorNameKey(name)]);

/** One row, written step by step. `added` holds the vendors this save has added — a name a row before it added is not added again. */
async function runWrite(write: PasteWrite, writers: PasteWriters, added: Map<string, string>): Promise<PasteOutcome> {
  const steps: PasteStep[] = [];
  const failed = (step: PasteStep, words: string): PasteOutcome => ({ row: write.row, state: 'failed', steps: [...steps], step, words });
  /** The vendor's id the vendor step ended on — what a tag on the vendor this row adds is set on. VIA-01 (2026-11-30): and the booked via's, for the tag on the booked via it adds. */
  let endedOn: string | null = null;
  let viaEndedOn: string | null = null;

  /** A name new to the book, by its id: added once a save, under its step — a row before this one that added it, as a vendor or as a booked via (VIA-01: one list), is where its id comes from. The id, or the failure. */
  const addedOnce = async (name: string, step: 'directory' | 'viaDirectory'): Promise<{ readonly ok: true; readonly id: string } | { readonly ok: false; readonly failed: PasteOutcome }> => {
    const key = newVendorKey(write.book.id, name);
    const earlier = added.get(key);
    if (earlier !== undefined) return { ok: true, id: earlier };
    const answer = await writers.addVendor(write.book.id, name);
    if (!answer.ok) return { ok: false, failed: failed(step, answer.words) };
    added.set(key, answer.value.vendorId);
    steps.push(step);
    return { ok: true, id: answer.value.vendorId };
  };

  /**
   * The vendor: added to the book when the name is new — once a save: a row before this one that added it is where its id comes from — then set on the stop, the row's planned items
   * WITH that write when it writes any (no `items` key otherwise): the step 'vendor' and, with items, the step 'items'. A STANDING vendor is ONE call — the stop's own vendor id and the
   * items: nothing of the vendor is written, so its step is 'items' alone and a refusal fails 'items'. The failure, or null.
   * VIA-01 (Alex, 2026-11-30): THE BOOKED VIA — the book's own, or added after the vendor (once a save, the step 'viaDirectory') — is set in that same one write, as bookedViaId;
   * none, no key. It rides its vendor's write: beside no vendor, or a standing one, it is this file's error, thrown by name.
   */
  const vendorOn = async (bodyOf: (vendorId: string, viaId: string | null) => Parameters<PasteWriters['setVendor']>[0]): Promise<PasteOutcome | null> => {
    if (write.vendor.kind === 'none' || write.vendor.kind === 'standing') {
      if (write.via.kind !== 'none') throw new Error(`pasteSave: row ${write.row} sets a booked via and writes ${write.vendor.kind === 'none' ? 'no vendor' : "its stop's standing vendor"} — a booked via rides its vendor's own write`);
      if (write.vendor.kind === 'none') {
        if (write.whyPicked !== null) throw new Error(`pasteSave: row ${write.row} sets a why and writes no vendor — a why rides its vendor's own write`); // PLANWHY-01 (2026-12-04)
        return null;
      }
    }
    let vendorId: string;
    if (write.vendor.kind === 'own' || write.vendor.kind === 'standing') {
      vendorId = write.vendor.id;
    } else {
      const made = await addedOnce(write.vendor.name, 'directory');
      if (!made.ok) return made.failed;
      vendorId = made.id;
    }
    let viaId: string | null = null;
    if (write.via.kind === 'own') {
      viaId = write.via.id;
    } else if (write.via.kind === 'new') {
      const made = await addedOnce(write.via.name, 'viaDirectory');
      if (!made.ok) return made.failed;
      viaId = made.id;
    }
    const body = bodyOf(vendorId, viaId);
    if (write.vendor.kind === 'standing') {
      // PLANWHY-01 (Alex, 2026-12-04): a standing vendor is named to carry the row's planned items, its why, or both — ONE call: the step 'items', the step 'why', or the two;
      // a refusal fails the first of them. The why is in the body (the stop's own, below).
      if (write.items === null && write.whyPicked === null) throw new Error(`pasteSave: row ${write.row} names its stop's standing vendor and writes no planned items and no why — a standing vendor is named only to carry them`);
      const set = await writers.setVendor(write.items === null ? body : { ...body, items: write.items });
      if (!set.ok) return failed(write.items === null ? 'why' : 'items', set.words);
      if (write.items !== null) steps.push('items');
      if (write.whyPicked !== null) steps.push('why');
    } else {
      const set = await writers.setVendor(write.items === null ? body : { ...body, items: write.items });
      if (!set.ok) return failed('vendor', set.words);
      steps.push('vendor');
      if (write.items !== null) steps.push('items');
      if (write.whyPicked !== null) steps.push('why'); // PLANWHY-01 (2026-12-04): the why rode that write — the body carries it (a stop's, below; a one-off's, ledger.ts vendorBody)
    }
    endedOn = vendorId;
    viaEndedOn = viaId;
    return null;
  };
  /** The tag, after the vendor and before the record: on the vendor it names — or, null, on the id the vendor step ended on (none there is this file's error). The failure, or null. VIA-01 (2026-11-30): the booked via's tag the same way, after it — on the booked via it names, or the one the vendor step ended on. */
  const tagOn = async (tag: PastedTag | null, ended: string | null, step: 'tag' | 'viaTag'): Promise<PasteOutcome | null> => {
    if (tag === null) return null;
    const vendorId = tag.vendorId !== null ? tag.vendorId : ended;
    if (vendorId === null) throw new Error(`pasteSave: row ${write.row} sets a tag on the ${step === 'tag' ? 'vendor' : 'booked via'} it adds, and its vendor step ended on no ${step === 'tag' ? 'vendor' : 'booked via'}`);
    const set = await writers.setVendorTag(vendorId, tag.tag);
    if (!set.ok) return failed(step, set.words);
    steps.push(step);
    return null;
  };
  /** The record, when the row has one. The stops' writer throws when the request never reached the route: that is this row's refusal, with the error's words. The failure, or null. */
  const recordOf = async (record: PasteRecordBody | null): Promise<PasteOutcome | null> => {
    if (record === null) return null;
    let answer: Awaited<ReturnType<PasteWriters['setRecord']>>;
    try {
      answer = await writers.setRecord(record);
    } catch (error) {
      return failed('record', error instanceof Error ? error.message : String(error));
    }
    if (!answer.ok) return failed('record', answer.message);
    steps.push('record');
    return null;
  };

  if (write.kind === 'stop') {
    // ON A STOP THAT STANDS: the vendor at the sheet row's own address — the address that row's own vendor box plans "this day" at — its tag, then the record form's own body.
    const address = write.address;
    const vendorFailed = await vendorOn((vendorId, viaId) => ({ kind: address.kind, id: address.id, instant: address.instant, vendorId, ...(viaId === null ? {} : { bookedViaId: viaId }), ...(write.whyPicked === null ? {} : { why: write.whyPicked }) })); // VIA-01 (2026-11-30): and its booked via · PLANWHY-01 (2026-12-04): and its why — the same one write
    if (vendorFailed !== null) return vendorFailed;
    const tagFailed = (await tagOn(write.tag, endedOn, 'tag')) ?? (await tagOn(write.viaTag, viaEndedOn, 'viaTag'));
    if (tagFailed !== null) return tagFailed;
    const recordFailed = await recordOf(write.record);
    if (recordFailed !== null) return recordFailed;
    return { row: write.row, state: 'written', steps };
  }

  // A NEW ONE-OFF: the stop, its line read back, the stop's minutes — then its vendor, its vendor's tag and its record on that line's one occurrence, the record only when it is recorded went.
  const values = write.values;
  // PLANWHY-01 (2026-12-04): a one-off's why is the one its vendor's body carries (vendorBody reads the values); a write that says another is this file's error, thrown by name.
  if (write.whyPicked !== values.why) throw new Error(`pasteSave: row ${write.row} writes a why its "+ expense" values do not hold — a one-off's why is the one its vendor's body carries`);
  const created = await writers.createOneOff(oneOffBody(values));
  if (!created.ok) return failed('stop', created.words);
  steps.push('stop');
  const line = await writers.readOneOffLine(created.value.routineId);
  if (!line.ok) return failed('line', line.words);
  steps.push('line');
  const lineId = line.value.lineId;
  if (write.minutes !== null) {
    const timed = await writers.setLineMinutes(lineId, write.minutes);
    if (!timed.ok) return failed('minutes', timed.words);
    steps.push('minutes');
  }
  const vendorFailed = await vendorOn((vendorId, viaId) => vendorBody(values, lineId, vendorId, viaId)); // VIA-01 (2026-11-30): and its booked via
  if (vendorFailed !== null) return vendorFailed;
  const tagFailed = (await tagOn(write.tag, endedOn, 'tag')) ?? (await tagOn(write.viaTag, viaEndedOn, 'viaTag'));
  if (tagFailed !== null) return tagFailed;
  // "+ expense"'s body holds no notes — it has no NOTES box; the row's own ride the record. RECWHAT-01 (2026-12-05): its what too, beside them — the draft hands WHAT blank, as NOTES.
  const recordFailed = await recordOf(write.went ? { ...recordBody(values, lineId), notes: write.notes, what: write.what } : null);
  if (recordFailed !== null) return recordFailed;
  return { row: write.row, state: 'written', steps };
}

/**
 * THE ONE RUNNER — the additions to the chart first, one call each (ROWPLACE-01, 2026-11-30: the trips before them until then), then the writes, a row at a time, in the paste's order. An
 * addition a route refuses is said on its line and STOPS NOTHING: the rows are still saved — a stop's name is its Type either way.
 * A row's write a route refuses STOPS the save: that row's outcome is failed — the steps written before it, the step, the route's
 * own words — and every row after it is not tried: nothing after the refusal is asked. Nothing is retried and nothing is undone.
 * `said` is told before each row (the additions' outcomes, the rows' outcomes so far, and that row's place) and once at the end.
 * One outcome a write, in the writes' order. The additions are handed in whole — none is a save that adds none.
 */
export async function runPaste(writes: readonly PasteWrite[], writers: PasteWriters, said: (progress: PasteProgress) => void, adds: readonly PasteAdd[]): Promise<PasteOutcome[]> {
  // ROWPLACE-01 (2026-11-30): the trips were written here, FIRST, one call each — the paste writes no trip now.
  const addOutcomes: PasteAddOutcome[] = [];
  for (const add of adds) {
    const answer = await writers.addSubAccount(add.accountId, add.name, add.code);
    addOutcomes.push(answer.ok ? { state: 'written' } : { state: 'failed', words: answer.words });
  }
  const outcomes: PasteOutcome[] = [];
  const added = new Map<string, string>();
  let stopped = false;
  for (let i = 0; i < writes.length; i += 1) {
    const write = writes[i];
    if (stopped) {
      outcomes.push({ row: write.row, state: 'not tried' });
      continue;
    }
    said({ adds: [...addOutcomes], outcomes: [...outcomes], at: { i: i + 1, of: writes.length, row: write.row } });
    const outcome = await runWrite(write, writers, added);
    outcomes.push(outcome);
    if (outcome.state === 'failed') stopped = true;
  }
  said({ adds: [...addOutcomes], outcomes: [...outcomes], at: null });
  return outcomes;
}

/** Every day a write reached — the day of each write whose row is not "not tried" — each once, in the paste's order. The time sheet and the day's card read these again. */
export function daysReached(writes: readonly PasteWrite[], outcomes: readonly PasteOutcome[]): string[] {
  if (outcomes.length !== writes.length) throw new Error(`pasteSave: ${outcomes.length} outcomes for ${writes.length} writes — one outcome a write`);
  const days: string[] = [];
  writes.forEach((write, i) => {
    if (outcomes[i].state !== 'not tried' && !days.includes(write.day)) days.push(write.day);
  });
  return days;
}

/**
 * Whether the table's rows are no longer what was on screen at the press: the rows placed again, after the time sheet is read again,
 * against the rows he was looking at — row for row, its number, both halves' cells, where it lands and its tone. When they differ,
 * nothing is written.
 */
export function shownChanged(before: readonly PasteShownRow[], after: readonly PasteShownRow[]): boolean {
  if (before.length !== after.length) return true;
  const sameCells = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((cell, i) => cell === b[i]);
  return before.some((row, i) => {
    const next = after[i];
    return row.number !== next.number || row.lands !== next.lands || row.tone !== next.tone || !sameCells(row.yours, next.yours) || !sameCells(row.sheet, next.sheet);
  });
}

// ── 4 · THE WORDS ───────────────────────────────────────────────────────────

const counted = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** The names a save would add, by book: the books in the paste's order; a book's names each once, as its first row spells it, in name order (the directory's own key, compared as text). VIA-01 (2026-11-30): a row's booked via new to the book among them, after its vendor — one list. */
export function newVendorsOf(writes: readonly PasteWrite[]): { readonly book: PasteWriteBook; readonly names: readonly string[] }[] {
  const books: { readonly book: PasteWriteBook; readonly names: string[] }[] = [];
  const seen = new Set<string>();
  for (const write of writes) {
    for (const named of [write.vendor, write.via]) {
      if (named.kind !== 'new') continue;
      const key = newVendorKey(write.book.id, named.name);
      if (seen.has(key)) continue;
      seen.add(key);
      const held = books.find((entry) => entry.book.id === write.book.id);
      if (held === undefined) books.push({ book: write.book, names: [named.name] });
      else held.names.push(named.name);
    }
  }
  const byName = (a: string, b: string): number => {
    const [left, right] = [vendorNameKey(a), vendorNameKey(b)];
    return left < right ? -1 : left > right ? 1 : 0;
  };
  return books.map((entry) => ({ book: entry.book, names: [...entry.names].sort(byName) }));
}

/** The names, a line a book: "new to Personal (2): Corner Cup · Pin Palace". */
export const newVendorLines = (writes: readonly PasteWrite[]): string[] => newVendorsOf(writes).map(({ book, names }) => `new to ${book.word} (${names.length}): ${names.join(' · ')}`);
export const VENDORS_STAY_WORDS = 'a vendor added to a book is never renamed or removed — read the names before you save';

/**
 * The button — what the save writes: its rows; the sub-accounts added to the chart (ROWPLACE-01, 2026-11-30: the trips added before them until then); the vendors added to a book (a new name once a book); the vendors set on a stop — the book's own and
 * the new: a standing one is not set; the tags set on a vendor; the stops given planned items; the records; the one-offs. VIA-01 (2026-11-30): a row's booked via
 * counts as a vendor added (when new), a vendor set on a stop, and its tag as a tag set on a vendor. PLANWHY-01 (2026-12-04): and the stops given a why, after the planned items.
 */
export function saveWords(writes: readonly PasteWrite[], adds: readonly PasteAdd[]): string {
  const added = newVendorsOf(writes).reduce((sum, entry) => sum + entry.names.length, 0);
  const set = writes.filter((write) => write.vendor.kind === 'own' || write.vendor.kind === 'new').length + writes.filter((write) => write.via.kind !== 'none').length; // VIA-01 (2026-11-30): a booked via is a vendor set on a stop
  const tags = writes.filter((write) => write.tag !== null).length + writes.filter((write) => write.viaTag !== null).length; // VIA-01 (2026-11-30): and the booked via's tag
  const items = writes.filter((write) => write.items !== null).length;
  const whys = writes.filter((write) => write.whyPicked !== null).length; // PLANWHY-01 (2026-12-04): the stops given a why — a new one-off's among them
  const records = writes.filter((write) => (write.kind === 'oneOff' ? write.went : write.record !== null)).length;
  const oneOffs = writes.filter((write) => write.kind === 'oneOff').length;
  return `save ${counted(writes.length, 'row', 'rows')} — ${counted(adds.length, 'sub-account added to the chart', 'sub-accounts added to the chart')} · ${counted(added, 'vendor added to a book', 'vendors added to a book')} · ${counted(set, 'vendor set on a stop', 'vendors set on a stop')} · ${counted(tags, 'tag set on a vendor', 'tags set on a vendor')} · ${counted(items, 'stop given planned items', 'stops given planned items')} · ${counted(whys, 'stop given a why', 'stops given a why')} · ${counted(records, 'record', 'records')} · ${counted(oneOffs, 'one-off', 'one-offs')}`;
}
/** No write at all. */
export const NOTHING_TO_SAVE_WORDS = 'nothing to save — no placed row has a vendor to plan, a tag to set, planned items to write, a why to set, a record to make or a one-off to add'; // PLANWHY-01 (2026-12-04): or a why to set
/** An addition's outcome, on its line: written, or not written and the route's own words. */
export const addOutcomeWords = (outcome: PasteAddOutcome): string => (outcome.state === 'written' ? `written: ${PASTE_STEP_WORDS['sub-account']}` : `not written: ${PASTE_STEP_WORDS['sub-account']} — ${outcome.words}`);
// ROWPLACE-01 (2026-11-30): tripOutcomeWords stood here — a trip's outcome, on its line; the paste writes no trip.

/** While it runs. */
export const CHECKING_WORDS = 'reading the time sheet again before anything is written…';
export const savingWords = (i: number, of: number, row: number): string => `saving ${i} of ${of} — row ${row}…`;
/** The time sheet read again is not the one the rows were placed against. */
export const CHANGED_WORDS = 'the time sheet changed since these rows were read — nothing was written; the rows are placed again below: look, then save';

/** A row's outcome, under where it lands: every step written; or the steps written and the one a route refused, in the route's own words; or not tried. */
export function pasteOutcomeWords(outcome: PasteOutcome): string {
  if (outcome.state === 'not tried') return NOT_TRIED_WORDS;
  const written = outcome.steps.length === 0 ? [] : [`written: ${outcome.steps.map((step) => PASTE_STEP_WORDS[step]).join(' · ')}`];
  if (outcome.state === 'failed') return [...written, `not written: ${PASTE_STEP_WORDS[outcome.step]} — ${outcome.words}`].join(' · ');
  if (written.length === 0) throw new Error(`pasteSave: row ${outcome.row} is written with no step — a write has at least one`);
  return written[0];
}

/** Whether the run stopped at a refusal. */
export const runStopped = (outcomes: readonly PasteOutcome[]): boolean => outcomes.some((outcome) => outcome.state === 'failed');
/** The run, one line: the rows saved — and, when it stopped, the row, the step and the route's own words, and the rows not tried. */
export function runWords(outcomes: readonly PasteOutcome[]): string {
  const saved = outcomes.filter((outcome) => outcome.state === 'written').length;
  const failed = outcomes.find((outcome): outcome is Extract<PasteOutcome, { readonly state: 'failed' }> => outcome.state === 'failed');
  if (failed === undefined) return `${saved} rows saved`;
  const notTried = outcomes.filter((outcome) => outcome.state === 'not tried').length;
  return `${saved} rows saved · stopped at row ${failed.row}: ${PASTE_STEP_WORDS[failed.step]} — ${failed.words} · ${notTried} rows not tried`;
}
/** After a run there is no save until the rows are read again. */
export const SPENT_WORDS = 'read the rows again before another save — what is in is never written twice';
