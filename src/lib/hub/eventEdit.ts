/**
 * eventEdit — the rules of the calendar's form as an edit, opened on a one-time row (EVENTEDIT-01, Alex, 2026-12-24).
 *
 * "Edit event" under a one-time Time tile's facts opens the calendar's form (src/components/hub/TimeRowForm.tsx) on that tile's row of the
 * time sheet, its boxes the row's own; Save changes writes the boxes typed in through the time sheet's own leaf of an edit (ledger/rowEdit.ts
 * editRow). This file holds what the form says and holds as an edit, pure (no React, no component, no request): the row the door opens on;
 * its words, each once; the form's boxes filled from a row and read back as the rule is handed them; a typing, with the end it carries; the
 * boxes typed in; and the form filled again after a run that stopped. The boxes and their fields are addEvent.ts's own, read from it — that
 * file is not touched. EVENTEDIT-02 (2026-12-24): it opens on a day of a repeating row too, and there Save changes asks which days first (editAskOf).
 */
import { ADD_EVENT_COLUMNS, ADD_EVENT_FIELD, type AddEventColumn } from './addEvent';
import type { TimeTileRow } from './mapTimeRows';
import { EMPTY_EXPENSE, headWordOf, type ExpenseDraft, type TypedColumn } from '@/lib/operations/ledger';
import { rowEditAsk, rowEditBoxesOf, rowEditEndFollows, type RowEditAsk, type RowEditAt } from '@/lib/operations/editedRow';

/** The row "Edit event" may open on, from what timeTileRowOf answers: a found row whose entry holds a plan — that very row and its two entries; else null (a tile of another layer, a gone row, a row with no plan). EVENTEDIT-02 (2026-12-24): a day of a repeating plan too — null until then, a one-off's row alone. */
export function timeEditOf(tile: TimeTileRow | undefined): RowEditAt | null {
  if (tile === undefined || !tile.found) return null;
  const editing = tile.editing;
  if (!editing.plan) return null;
  return { row: tile.row, recording: tile.recording, editing };
}

// The edit's words, each once.
export const EDIT_EVENT_OPEN_WORDS = 'Edit event';
export const EDIT_EVENT_TITLE = 'Edit event';
export const EDIT_EVENT_SAVE_WORDS = 'Save changes';
/** The zone the row's days and clocks are read in — its plan's own, not the browser's. */
export const editZoneWords = (zone: string): string => `times in ${zone} — the row's own zone`;
/** What a run threw, said where the form is — never left in the console. */
export const editEventThrownWords = (words: string): string => `Edit event stopped: ${words}`;
/** What stopped a run: the box by its head word, then the words — the words alone where no box is named. */
export const editStoppedWords = (column: TypedColumn | null, words: string): string => (column === null ? words : `${headWordOf(column)}: ${words}`);
/** The boxes a run saved before it stopped, by their head words, in the order saved. */
export const editSavedWords = (saved: readonly TypedColumn[]): string => `Saved before it stopped: ${saved.map((column) => headWordOf(column)).join(', ')}.`;
/** The box a run stopped at, where the form holds it — marked as a refused box is; else null. */
export function editStoppedColumnOf(column: TypedColumn | null): AddEventColumn | null {
  const held = ADD_EVENT_COLUMNS.find((c) => c === column);
  return held === undefined ? null : held;
}

/** The form as an edit holds it: the draft, and VENDOR, typed apart as on a new row. */
export interface EditDraft {
  readonly draft: ExpenseDraft;
  readonly vendor: string;
}
/** The seventeen boxes put in a form over a draft: each box's text in its field, VENDOR's apart. */
const heldOf = (over: ExpenseDraft, box: (column: AddEventColumn) => string): EditDraft => ({
  draft: ADD_EVENT_COLUMNS.reduce<ExpenseDraft>((d, column) => (column === 'vendor' ? d : { ...d, [ADD_EVENT_FIELD[column]]: box(column) }), over),
  vendor: box('vendor'),
});
/** The form opened on a row: every box the row's own text (rowEditBoxesOf over the seventeen), each in its field, VENDOR's apart, over EMPTY_EXPENSE. */
export function editDraftOf(at: RowEditAt): EditDraft {
  const own = rowEditBoxesOf(at, ADD_EVENT_COLUMNS);
  return heldOf(EMPTY_EXPENSE, (column) => own[column]);
}
/** The seventeen as the form holds them, by column — what the rule is handed as `typed`. */
export function editBoxesOf(held: EditDraft): Readonly<Record<AddEventColumn, string>> {
  return Object.fromEntries(ADD_EVENT_COLUMNS.map((column) => [column, column === 'vendor' ? held.vendor : held.draft[ADD_EVENT_FIELD[column]]])) as Record<AddEventColumn, string>;
}

/** EVENTEDIT-02 (2026-12-24): what Save changes asks before anything is sent — the rule's own reading (rowEditAsk) of the boxes the form holds and those typed in; null where nothing is asked. */
export const editAskOf = (at: RowEditAt, held: EditDraft, touched: readonly AddEventColumn[]): RowEditAsk | null => rowEditAsk(at, editBoxesOf(held), touched);

/** The three boxes whose typing carries the end with it. */
const CARRIES = ['date', 'start', 'end'] as const;
/** A box typed in an edit: its field holds the text; START DATE, START TIME and END TIME go through rowEditEndFollows, the four boxes read from the draft and written back. */
export function editTyped(draft: ExpenseDraft, field: keyof ExpenseDraft, text: string): ExpenseDraft {
  const column = CARRIES.find((c) => ADD_EVENT_FIELD[c] === field);
  if (column === undefined) return { ...draft, [field]: text };
  const after = rowEditEndFollows({ date: draft[ADD_EVENT_FIELD.date], start: draft[ADD_EVENT_FIELD.start], endDate: draft[ADD_EVENT_FIELD.endDate], end: draft[ADD_EVENT_FIELD.end] }, column, text);
  return { ...draft, [ADD_EVENT_FIELD.date]: after.date, [ADD_EVENT_FIELD.start]: after.start, [ADD_EVENT_FIELD.endDate]: after.endDate, [ADD_EVENT_FIELD.end]: after.end };
}

/** THE BOXES TYPED IN: those typed in before, and every box whose text differs between the form before a typing and after it — the box itself and any END box it carried — in the form's order. A box typed back to what it held stays typed in. */
export function editTouched(touched: readonly AddEventColumn[], before: EditDraft, after: EditDraft): readonly AddEventColumn[] {
  const was = editBoxesOf(before);
  const now = editBoxesOf(after);
  return ADD_EVENT_COLUMNS.filter((column) => touched.includes(column) || was[column] !== now[column]);
}

/** After a run that stopped: the boxes still typed in — typed in and not saved — stand as typed; every other box is filled again from the row as it now stands. The form so filled, and the boxes still typed in. */
export function editRefilled(held: EditDraft, touched: readonly AddEventColumn[], at: RowEditAt, saved: readonly TypedColumn[]): { readonly held: EditDraft; readonly touched: readonly AddEventColumn[] } {
  const still = touched.filter((column) => !saved.includes(column));
  const typed = editBoxesOf(held);
  const own = rowEditBoxesOf(at, ADD_EVENT_COLUMNS);
  return { held: heldOf(held.draft, (column) => (still.includes(column) ? typed[column] : own[column])), touched: still };
}
