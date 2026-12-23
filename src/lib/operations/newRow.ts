/**
 * newRow — A NEW ROW OF THE TIME SHEET, by the sheet's own rule (ADDEVENT-01, Alex, 2026-12-23).
 *
 * The calendar's form of a new Time row (src/components/hub/TimeRowForm.tsx) adds a row of the time sheet. What it reads before any
 * write, and what it writes, are the sheet's blank row's own — "+ expense", ledger/ExpenseForm.tsx, its Save — said once more here,
 * pure, so the calendar's form takes them without the blank row's state and the blank row is not touched. The two change together or
 * not at all: a test (addEvent01.test.ts A7) reads this file and ExpenseForm.tsx and fails when their writes, the steps they say or
 * the steps that can fail differ.
 *
 *   · readNewRow — the blank row's two steps before its first write: VENDOR, then BOOKED VIA, each picked as its `pick` picks it; then
 *     expenseInput over the draft with the two picks, the zone and the clock handed in. Nothing is written; a refusal is handed on as it is.
 *   · runNewRow — the blank row's chain, statement for statement, its seven writers handed in. A failure stops at its step and is said
 *     with the writer's words; every step after it is not tried. Nothing is retried, nothing is rolled back.
 *   · rowBooksOf — the caller's books in an answer of the entities route, each read whole, or said in words — never taken as none.
 *
 * No request, no React, no clock read: the writers and the clock are handed in.
 */
import {
  TAG_SAME_WORDS, TAG_STANDS_WORDS, VENDORS_LOADING_WORDS, expenseInput, headWordOf, oneOffBody, recordBody, vendorBody, withNotTried,
  type ExpenseDraft, type ExpenseField, type ExpenseOutcome, type ExpenseValues,
} from '@/lib/operations/ledger';
import { pastedVendorOf, type PasteVendor } from '@/lib/operations/pasteRows';
import { instagramTagKey } from '@/lib/operations/planVendor';

/** VENDOR and BOOKED VIA as typed — each its box's text; blank is none. */
export interface NewRowTyped {
  readonly vendor: string;
  readonly via: string;
}

/** The vendors as read: still reading, read, or not readable — said in the read's own words, never taken as none (the shape of the sheet's CellVendors). */
export type NewRowVendors = { readonly kind: 'reading' } | { readonly kind: 'read'; readonly vendors: readonly PasteVendor[] } | { readonly kind: 'failed'; readonly words: string };

/** What the rule read: refused — the field and the sentence the rule refused it in, nothing written — or the value, with the tag each picked vendor already carries (null for none). */
export type NewRowRead =
  | { readonly ok: false; readonly field: ExpenseField; readonly message: string }
  | { readonly ok: true; readonly value: ExpenseValues; readonly carries: string | null; readonly viaCarries: string | null };
/** A read the rule took — what the writes run on. */
export type NewRowReady = Extract<NewRowRead, { readonly ok: true }>;

/** A writer's answer — ok with its value, or the route's own words — as the sheet's writers answer. */
type WriterAnswer<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly words: string };

/** The seven writers of the chain, handed in by their names — each takes what the blank row hands it, and answers as ledgerWrites.ts and stopWrites.ts answer. */
export interface NewRowWriters {
  readonly createOneOff: (body: ReturnType<typeof oneOffBody>) => Promise<WriterAnswer<{ readonly routineId: string }>>;
  readonly readOneOffLine: (routineId: string) => Promise<WriterAnswer<{ readonly lineId: string }>>;
  readonly setLineMinutes: (lineId: string, minutes: number) => Promise<WriterAnswer<null>>;
  readonly addVendor: (entityId: string, name: string) => Promise<WriterAnswer<{ readonly vendorId: string }>>;
  readonly setVendor: (body: ReturnType<typeof vendorBody>) => Promise<WriterAnswer<{ readonly outcome: string }>>;
  readonly setVendorTag: (vendorId: string, tag: string) => Promise<WriterAnswer<null>>;
  readonly setStopRecord: (body: ReturnType<typeof recordBody>) => Promise<{ readonly ok: true } | { readonly ok: false; readonly message: string }>;
}

/** What a run did: saved, every step said; or not — the failed step with its words, every step after it not tried. */
export interface NewRowRun {
  readonly saved: boolean;
  readonly outcome: readonly ExpenseOutcome[];
}

/** THE READ — the blank row's own two steps before its first write. Nothing is written. */
export function readNewRow(draft: ExpenseDraft, typed: NewRowTyped, vendorsRead: NewRowVendors, zone: string, now: Date): NewRowRead {
  // (1) VENDOR, typed — one of the book's by the paste's own rule, else new; none typed, none. A name typed while the vendors are unread is refused on its own box, never guessed. BOOKED VIA, typed, the same way, after it.
  const pick = (text: string, field: 'vendor' | 'via'): { readonly ok: true; readonly id: string; readonly name: string; readonly carries: string | null } | { readonly ok: false; readonly field: ExpenseField; readonly message: string } => {
    const trimmed = text.trim();
    if (trimmed === '') return { ok: true, id: '', name: '', carries: null };
    if (vendorsRead.kind === 'reading') return { ok: false, field, message: VENDORS_LOADING_WORDS };
    if (vendorsRead.kind === 'failed') return { ok: false, field, message: vendorsRead.words };
    const picked = pastedVendorOf(trimmed, { id: draft.book }, vendorsRead.vendors);
    if (picked.kind === 'own') {
      const own = vendorsRead.vendors.find((v) => v.id === picked.id);
      if (own === undefined) throw new Error(`newRow: the vendor ${picked.id} the rule picked is not among the vendors read`);
      return { ok: true, id: own.id, name: '', carries: own.instagram_tag };
    }
    return { ok: true, id: '', name: picked.kind === 'new' ? picked.name : '', carries: null };
  };
  const pickedVendor = pick(typed.vendor, 'vendor');
  if (!pickedVendor.ok) return pickedVendor;
  const pickedVia = pick(typed.via, 'via');
  if (!pickedVia.ok) return pickedVia; const { id: vendorId, name: vendorName, carries } = pickedVendor; const { id: viaId, name: viaName, carries: viaCarries } = pickedVia;
  // (2) THE RULE — every box, the first bad one named; the clock is the one handed in.
  const read = expenseInput({ ...draft, vendorId, vendorName, viaId, viaName }, zone, now);
  if (!read.ok) return read;
  return { ok: true, value: read.value, carries, viaCarries };
}

/** THE WRITES — the blank row's chain, statement for statement: its writers taken by their names from those handed in, so each call reads as the blank row's does; a failure returns the run, said; the end returns it saved. */
export async function runNewRow(read: NewRowReady, writers: NewRowWriters): Promise<NewRowRun> {
  const { createOneOff, readOneOffLine, setLineMinutes, addVendor, setVendor, setVendorTag, setStopRecord } = writers; const { carries, viaCarries } = read;
  const v = read.value;
  const done: ExpenseOutcome[] = [];
  const failed = (step: ExpenseOutcome['step'], words: string): NewRowRun => { done.push({ step, state: 'failed', words }); return { saved: false, outcome: withNotTried(done) }; };
  // 1. The one-off stop, with its one line — its place among its fields; the line read back.
  const created = await createOneOff(oneOffBody(v));
  if (!created.ok) return failed('stop', created.words);
  done.push({ step: 'stop', state: 'written', words: '' });
  const line = await readOneOffLine(created.value.routineId);
  if (!line.ok) return failed('line', line.words);
  done.push({ step: 'line', state: 'written', words: '' });
  // 2. END's minutes, on the line; no END, not asked.
  if (v.minutes !== null) {
    const timed = await setLineMinutes(line.value.lineId, v.minutes);
    if (!timed.ok) return failed('minutes', timed.words);
    done.push({ step: 'minutes', state: 'written', words: '' });
  } else {
    done.push({ step: 'minutes', state: 'not asked', words: '' });
  }
  // 3. The vendor — added when a new name was typed, then set on the line's occurrence; none typed, none asked. Its one write carries the stop's planned items when the stop takes no record (vendorBody).
  let onStop: string | null = v.vendor.kind === 'existing' ? v.vendor.id : null;
  if (v.vendor.kind === 'new') {
    const added = await addVendor(v.bookId, v.vendor.name);
    if (!added.ok) return failed('directory', added.words);
    done.push({ step: 'directory', state: 'written', words: '' });
    onStop = added.value.vendorId;
  } else {
    done.push({ step: 'directory', state: 'not asked', words: '' });
  } let viaOnStop: string | null = v.via.kind === 'existing' ? v.via.id : null; if (v.via.kind === 'new') { const addedVia = await addVendor(v.bookId, v.via.name); if (!addedVia.ok) return failed('viaDirectory', addedVia.words); done.push({ step: 'viaDirectory', state: 'written', words: '' }); viaOnStop = addedVia.value.vendorId; } else { done.push({ step: 'viaDirectory', state: 'not asked', words: '' }); } // 3b. the booked via — a new name typed is added after the vendor, to the same book; none typed, none asked
  if (onStop !== null) {
    const setAnswer = await setVendor(vendorBody(v, line.value.lineId, onStop, viaOnStop)); // the one write carries the booked via with the vendor
    if (!setAnswer.ok) return failed('vendor', setAnswer.words);
    done.push({ step: 'vendor', state: 'written', words: '' });
  } else {
    if (v.items !== null) throw new Error(`newRow: planned ${headWordOf('description')} with no vendor on the stop — the rule refuses them before any write (ITEMS_PLANNED_NO_VENDOR_WORDS)`); if (viaOnStop !== null) throw new Error(`newRow: a ${headWordOf('bookedVia')} with no vendor on the stop — the rule refuses one before any write (VIA_NEEDS_VENDOR_WORDS)`); done.push({ step: 'vendor', state: 'not asked', words: '' });
  }
  // 4. The tag — only on a vendor that carries none; one that carries one STANDS, said in its own words; none typed, not asked.
  if (v.tag === null) {
    done.push({ step: 'tag', state: 'not asked', words: '' });
  } else if (onStop === null) {
    throw new Error(`newRow: a ${headWordOf('instagramTag')} with no vendor on the stop — the rule refuses one before any write (TAG_NEEDS_VENDOR_WORDS)`);
  } else if (carries !== null) {
    done.push({ step: 'tag', state: 'stands', words: instagramTagKey(carries) === instagramTagKey(v.tag) ? TAG_SAME_WORDS(v.tag) : TAG_STANDS_WORDS(carries) });
  } else {
    const tagged = await setVendorTag(onStop, v.tag);
    if (!tagged.ok) return failed('tag', tagged.words);
    done.push({ step: 'tag', state: 'written', words: '' });
  } if (v.viaTag === null) { done.push({ step: 'viaTag', state: 'not asked', words: '' }); } else if (viaOnStop === null) { throw new Error(`newRow: a ${headWordOf('bookedViaTag')} with no booked via on the stop — the rule refuses one before any write (VIA_TAG_NEEDS_VIA_WORDS)`); } else if (viaCarries !== null) { done.push({ step: 'viaTag', state: 'stands', words: instagramTagKey(viaCarries) === instagramTagKey(v.viaTag) ? TAG_SAME_WORDS(v.viaTag) : TAG_STANDS_WORDS(viaCarries) }); } else { const viaTagged = await setVendorTag(viaOnStop, v.viaTag); if (!viaTagged.ok) return failed('viaTag', viaTagged.words); done.push({ step: 'viaTag', state: 'written', words: '' }); } // 4b. the booked via's tag — only on a booked via that carries none; one that carries one STANDS; none typed, not asked
  // 5. The record, through the one writer — a charge on its date takes none, a stop ahead is planned, else the record with its NOTES.
  if (v.allDay) {
    done.push({ step: 'record', state: 'charge', words: '' });
  } else if (v.ahead) {
    done.push({ step: 'record', state: 'ahead', words: '' });
  } else {
    let record: Awaited<ReturnType<typeof setStopRecord>>;
    try {
      record = await setStopRecord(recordBody(v, line.value.lineId));
    } catch (error) {
      return failed('record', error instanceof Error ? error.message : String(error));
    }
    if (!record.ok) return failed('record', record.message);
    done.push({ step: 'record', state: 'written', words: '' });
  }
  return { saved: true, outcome: done };
}

/** One of the caller's books, as the entities route answers it — its four fields. */
export interface NewRowBook {
  readonly id: string;
  readonly name: string;
  readonly entity_type: string;
  readonly is_default: boolean;
}

/** A books read that failed, said with what it was for — never shown as an empty list. */
export const booksUnreadWords = (words: string): string => `the books could not be read — ${words}`;
export const BOOKS_NO_LIST_WORDS = 'the answer holds no list of books';
export const BOOK_NOT_READ_WORDS = 'a book in the answer is not an id, a name, a type and a default';

/** THE BOOKS — an answer of the entities route, `{ entities: [{ id, name, entity_type, is_default }] }`, read as the caller's books, each read whole (an extra key dropped); or that it is not one, in words. An empty list is no books. */
export function rowBooksOf(answer: Readonly<Record<string, unknown>>): { readonly ok: true; readonly books: readonly NewRowBook[] } | { readonly ok: false; readonly words: string } {
  const listed = answer.entities;
  if (!Array.isArray(listed)) return { ok: false, words: booksUnreadWords(BOOKS_NO_LIST_WORDS) };
  const books: NewRowBook[] = [];
  for (const book of listed as readonly unknown[]) {
    if (typeof book !== 'object' || book === null) return { ok: false, words: booksUnreadWords(BOOK_NOT_READ_WORDS) };
    const { id, name, entity_type, is_default } = book as { readonly id?: unknown; readonly name?: unknown; readonly entity_type?: unknown; readonly is_default?: unknown };
    if (typeof id !== 'string' || typeof name !== 'string' || typeof entity_type !== 'string' || typeof is_default !== 'boolean') return { ok: false, words: booksUnreadWords(BOOK_NOT_READ_WORDS) };
    books.push({ id, name, entity_type, is_default });
  }
  return { ok: true, books };
}
