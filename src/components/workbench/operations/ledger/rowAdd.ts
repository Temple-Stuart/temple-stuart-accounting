/**
 * rowAdd — A NEW ROW OF THE TIME SHEET, through the sheet's own writers (ADDEVENT-01, Alex, 2026-12-23).
 *
 * The leaf the calendar's form of a new Time row (src/components/hub/TimeRowForm.tsx) writes through. The rule is the sheet's blank
 * row's, said pure in src/lib/operations/newRow.ts; this leaf binds it to the writers "+ expense" takes — ledgerWrites.ts's six and the
 * stops' one writer of a record — in the steps' order, and reads what the form lists: the caller's books (the entities route, read whole
 * by newRow.ts rowBooksOf) and the vendors, by the sheet's own read for a VENDOR box (cellSaves.ts readCellVendors).
 *
 * addRow is THE ONE WRITE: the rule over the boxes as handed — refused, nothing is sent — then the chain, once. It catches nothing:
 * what the chain throws is said by the form. This file calls no fetch; the one route it names is the books'.
 */
import { addVendor, createOneOff, readOneOffLine, setLineMinutes, setVendor, setVendorTag } from './ledgerWrites';
import { setStopRecord } from '../stops/stopWrites';
import { readJson } from '../week/weekReads';
import { readCellVendors } from './cellSaves';
import { booksUnreadWords, readNewRow, rowBooksOf, runNewRow, type NewRowBook, type NewRowTyped, type NewRowVendors, type NewRowWriters } from '@/lib/operations/newRow';
import type { ExpenseDraft, ExpenseField, ExpenseOutcome } from '@/lib/operations/ledger';

/** The seven writers of the chain, by their names, in the steps' order — the ones "+ expense" takes. */
const WRITERS: NewRowWriters = { createOneOff, readOneOffLine, setLineMinutes, addVendor, setVendor, setVendorTag, setStopRecord };

/** What addRow did: refused by the rule — the field and its sentence, nothing sent — or ran: the row's day, saved or not, every step said. */
export type RowAdd =
  | { readonly kind: 'refused'; readonly field: ExpenseField; readonly message: string }
  | { readonly kind: 'ran'; readonly day: string; readonly saved: boolean; readonly outcome: readonly ExpenseOutcome[] };

/** THE ONE WRITE — the rule over the five as handed; refused, nothing is sent; else the chain once, through the sheet's writers. */
export async function addRow(draft: ExpenseDraft, typed: NewRowTyped, vendors: NewRowVendors, zone: string, now: Date): Promise<RowAdd> {
  const read = readNewRow(draft, typed, vendors, zone, now);
  if (!read.ok) return { kind: 'refused', field: read.field, message: read.message };
  const run = await runNewRow(read, WRITERS);
  return { kind: 'ran', day: read.value.day, saved: run.saved, outcome: run.outcome };
}

/** The caller's books as read: still reading, read, or not readable — said in the read's own words, never taken as none. */
export type RowBooks = { readonly kind: 'reading' } | { readonly kind: 'read'; readonly books: readonly NewRowBook[] } | { readonly kind: 'failed'; readonly words: string };

/** The books ENTITY lists — the entities route, each book read whole by the rule; a read that failed is said with what it was for. */
export async function readRowBooks(): Promise<RowBooks> {
  const listed = await readJson('/api/entities');
  if (!listed.ok) return { kind: 'failed', words: booksUnreadWords(listed.words) };
  const read = rowBooksOf(listed.value);
  return read.ok ? { kind: 'read', books: read.books } : { kind: 'failed', words: read.words };
}

/** The vendors VENDOR lists — the sheet's own read for a VENDOR box, its answer as it is. */
export function readRowVendors(): Promise<NewRowVendors> {
  return readCellVendors();
}
