/**
 * addEvent — the rules of the calendar's form of a new Time row (ADDEVENT-01, Alex, 2026-12-23).
 *
 * "+ Add event" on the calendar's toolbar opens the form (src/components/hub/TimeRowForm.tsx). What it adds is a row of the time sheet,
 * written through the sheet's own leaf (ledger/rowAdd.ts addRow) — never a calendar row. This file holds what the form says and how it
 * lays out its boxes, pure (no React, no request): its words, each once; its seventeen boxes by the sheet's column keys, their groups
 * and names read from the sheet's own (ledgerColumns.ts LEDGER_GROUPS — none typed here); the draft's field each box holds; the box a
 * refusal is marked on; the book the form opens on; a book's words in ENTITY's list, by the sheet's ENTITY box's own rule; and whether
 * a run wrote anything.
 */
import { LEDGER_GROUPS, type LedgerColumn } from '@/lib/operations/ledgerColumns';
import { BOOK_WORDS, type ExpenseDraft, type ExpenseField, type ExpenseOutcome } from '@/lib/operations/ledger';
import type { NewRowBook } from '@/lib/operations/newRow';

// The form's words, each once.
export const ADD_EVENT_OPEN_WORDS = '+ Add event';
export const ADD_EVENT_TITLE = 'Add event';
export const ADD_EVENT_SAVE_WORDS = 'Add event';
export const ADD_EVENT_CANCEL_WORDS = 'Cancel';
export const ADD_EVENT_CLOSE_WORDS = 'Close';
export const ADD_EVENT_NOT_ADDED_WORDS = 'Nothing was added. Fix what the lines say, then press Add event again.';
export const ADD_EVENT_PART_ADDED_WORDS = 'The event is on the time sheet, but a later step was not written. Do not add it again — finish it on its tile or on the time sheet.';
/** What a run threw, said where the form is — never left in the console. */
export const addEventThrownWords = (words: string): string => `Add event stopped: ${words}`;

/** The form's seventeen boxes, by the sheet's column key, in the sheet's order. */
export const ADD_EVENT_COLUMNS = ['date', 'start', 'endDate', 'end', 'recurring', 'frequency', 'country', 'region', 'city', 'location', 'book', 'accountName', 'subAccountName', 'description', 'vendor', 'instagramTag', 'budget'] as const satisfies readonly LedgerColumn[];
export type AddEventColumn = (typeof ADD_EVENT_COLUMNS)[number];
/** The four boxes that take two of a row's four places. */
export const ADD_EVENT_WIDE: readonly AddEventColumn[] = ['recurring', 'frequency', 'vendor', 'instagramTag'];

/** A group of the form: the sheet's name for the group, over the form's boxes of it — each under the sheet's own name for it. */
export interface AddEventGroup {
  readonly name: string;
  readonly boxes: readonly { readonly column: AddEventColumn; readonly name: string }[];
}
const isAddEventColumn = (key: LedgerColumn): key is AddEventColumn => (ADD_EVENT_COLUMNS as readonly LedgerColumn[]).includes(key);

/** The sheet's groups in the sheet's order, each holding the form's boxes of it in the sheet's order; a group that holds none is not listed. No group and no name is typed here. */
export function addEventGroups(): readonly AddEventGroup[] {
  const groups = LEDGER_GROUPS.map((group): AddEventGroup => {
    const columns: readonly { readonly key: LedgerColumn; readonly name: string }[] = group.columns;
    return { name: group.name, boxes: columns.flatMap((c) => (isAddEventColumn(c.key) ? [{ column: c.key, name: c.name }] : [])) };
  }).filter((group) => group.boxes.length > 0);
  const held = new Set(groups.flatMap((group) => group.boxes.map((b) => b.column)));
  const missing = ADD_EVENT_COLUMNS.filter((c) => !held.has(c));
  if (missing.length > 0) throw new Error(`addEvent: the sheet's groups hold ${held.size} of the form's ${ADD_EVENT_COLUMNS.length} boxes — ${missing.join(', ')} in none`);
  return groups;
}

/** The draft's field each box holds. VENDOR has none: it is typed apart, as on the blank row. */
export const ADD_EVENT_FIELD: Readonly<Record<Exclude<AddEventColumn, 'vendor'>, ExpenseField & keyof ExpenseDraft>> = {
  date: 'day', start: 'time', endDate: 'endDate', end: 'end', recurring: 'recurring', frequency: 'frequency', country: 'country', region: 'region', city: 'city', location: 'location',
  book: 'book', accountName: 'coa', subAccountName: 'name', description: 'note', instagramTag: 'tag', budget: 'amount',
};

/** The box a refusal is marked on: VENDOR for its own field; else the box whose field it is; null when the form asks no box of it. */
export function refusedColumnOf(field: ExpenseField): AddEventColumn | null {
  if (field === 'vendor') return 'vendor';
  const column = ADD_EVENT_COLUMNS.find((c) => c !== 'vendor' && ADD_EVENT_FIELD[c] === field);
  return column === undefined ? null : column;
}

/** The book the form opens on — the default book's id, else the first's, else '' (no book): the blank row's own choice, shown in its box. */
export function firstBookOf(books: readonly NewRowBook[]): string {
  const marked = books.find((b) => b.is_default);
  if (marked !== undefined) return marked.id;
  if (books.length > 0) return books[0].id;
  return '';
}

/** A book by its sheet word — "word — name" when two books share a type; its own name when its type has no word. The sheet's ENTITY box's own rule (ledger/ColumnBox.tsx): the three lines under this one and its close are that file's, character for character, and a test holds the two the same. */
export const bookWordsOf = (books: readonly NewRowBook[]) => (e: NewRowBook): string => {
  const word = (BOOK_WORDS as Readonly<Record<string, string | undefined>>)[e.entity_type];
  if (word === undefined) return e.name;
  return books.filter((other) => other.entity_type === e.entity_type).length > 1 ? `${word} — ${e.name}` : word;
};

/** A run that wrote any step: the row stands on the time sheet in part, and may not be added again. */
export const partAdded = (outcome: readonly ExpenseOutcome[]): boolean => outcome.some((o) => o.state === 'written');
