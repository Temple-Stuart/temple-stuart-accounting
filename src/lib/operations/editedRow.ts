/**
 * editedRow — AN EDIT OF A ONE-TIME ROW OF THE TIME SHEET, box by box, by the sheet's own rules (EVENTEDIT-01, Alex, 2026-12-24).
 *
 * The calendar's form, opened on a one-time row (src/components/hub/TimeRowForm.tsx with its `edit`), holds that row in its boxes; what
 * the form typed is written through the time sheet's own leaf of an edit (ledger/rowEdit.ts editRow), one cell at a time, each cell
 * saved as the sheet saves it when typed in. This file is that edit's rule, pure: no React, no component, no request, no clock. It
 * imports isIsoDay, shiftDay and the sheet's rules (./ledger) and nothing else.
 *   · rowEditBoxesOf — the row's own text for each box, by the rule a cell opens by (boxTextOf).
 *   · rowEditOrder — the boxes typed in, in the order they are read, on the row as it stands.
 *   · nextRowEdit — the next step: done, the next box to save with its text, or the box the run stops at, in the sheet's own words.
 *   · rowEditFound — the one-off found again in a sheet's answer, by its routine and its line.
 *   · rowEditEndFollows — what START DATE, START TIME and END TIME carry with them in the form before anything is saved.
 * ONLY A BOX TYPED IN IS WRITTEN; a box nobody typed in is never sent, whatever a save before it made of the row.
 */
import { isIsoDay } from '@/lib/budget/days';
import { shiftDay } from '@/lib/budget/reportView';
import {
  RECURRING_WORDS, boxTextOf, cellOpens, entityPickValue, isRecordCell, itemsWritesRecord, lengthEndOf, lengthMinutesOf, planCellWrite, spanDays,
  type LedgerEditing, type LedgerEditingPlan, type LedgerRecording, type LedgerSheetRow, type TypedColumn,
} from './ledger';

/** The row an edit is at, as the sheet's answer holds it: the row, its entry in `recording`, and its entry in `editing` — its plan's. */
export interface RowEditAt {
  readonly row: LedgerSheetRow;
  readonly recording: LedgerRecording;
  readonly editing: LedgerEditingPlan;
}
/** What finds the row again: its routine and its line — null on a routine with no line of its own. */
export interface RowEditIds {
  readonly routineId: string;
  readonly lineId: string | null;
}
export const rowEditIdsOf = (editing: LedgerEditingPlan): RowEditIds => ({ routineId: editing.routineId, lineId: editing.lineId });

/** The text each box of the form holds, by the sheet's column key. */
export type RowEditBoxes = Readonly<Partial<Record<TypedColumn, string>>>;
/** The row's own text for each box — the text its cell's box opens with (boxTextOf): a row fills the form by the rule its cells open by. */
export function rowEditBoxesOf<C extends TypedColumn>(at: RowEditAt, columns: readonly C[]): Readonly<Record<C, string>> {
  return Object.fromEntries(columns.map((column) => [column, boxTextOf(at.row, column, at.editing)])) as Record<C, string>;
}

/** A box the edit holds; one it does not hold is the caller's error, thrown by name. */
const boxOf = (typed: RowEditBoxes, column: TypedColumn): string => {
  const text = typed[column];
  if (text === undefined) throw new Error(`editedRow: the edit holds no box for ${column}`);
  return text;
};

/**
 * THE ORDER the boxes typed in are read in, on the row as it stands — the order handed, with three rules. RECURRENCE is left out: it is never
 * saved alone. Where RECURRENCE or FREQUENCY was typed in, FREQUENCY comes last: it makes a one-off a plan, so every other box lands on the
 * one-off first. END DATE and END TIME are one fact, the row's length — each one's write reads the other from the row as it stands — so where
 * either was typed in, both are read, side by side where the first stood: END DATE first (a later day takes any clock); END TIME first where
 * the END DATE typed, trimmed, is the row's own START DATE or blank, or END TIME is typed blank (on its START DATE the clock decides the length,
 * and a blank END TIME clears it).
 */
export function rowEditOrder(at: RowEditAt, typed: RowEditBoxes, columns: readonly TypedColumn[]): readonly TypedColumn[] {
  const order: TypedColumn[] = [];
  let endPair = false;
  for (const column of columns) {
    if (column === 'recurring' || column === 'frequency') continue;
    if (column !== 'endDate' && column !== 'end') { order.push(column); continue; }
    if (endPair) continue;
    endPair = true;
    const endDate = boxOf(typed, 'endDate').trim();
    const endFirst = endDate === at.row.day || endDate === '' || boxOf(typed, 'end').trim() === '';
    order.push(...(endFirst ? (['end', 'endDate'] as const) : (['endDate', 'end'] as const)));
  }
  if (columns.includes('recurring') || columns.includes('frequency')) order.push('frequency');
  return order;
}

/** The next step of an edit: nothing left — done; the next box the sheet takes, with its text; or the box the run stops at, in the sheet's own words. */
export type RowEditStep =
  | { readonly kind: 'done' }
  | { readonly kind: 'save'; readonly column: TypedColumn; readonly text: string }
  | { readonly kind: 'refused'; readonly column: TypedColumn; readonly words: string };
/** What the sheet says of a box left, before anything is sent: it takes it, or refuses it in words. */
type SheetSays = { readonly taken: true } | { readonly taken: false; readonly words: string };

/**
 * THE NEXT STEP, on the row as it stands. A box typed in is LEFT TO SAVE while its text is not the row's own text for it — compared as typed,
 * as the sheet's box compares — and this run has not saved it. ENTITY's text is the book with the CATEGORY the form holds in it (entityPickValue,
 * the CATEGORY null when blank), as the sheet's ENTITY box hands it. FREQUENCY is left where RECURRENCE is typed to recurring on a row whose own
 * is not: its text is FREQUENCY's box, whatever it holds. Of a box left the sheet says, before anything is sent: its refusal before any typing
 * (cellOpens); else, for a plan's cell, what its own rule says of the text (planCellWrite). VENDOR's and the record's cells (isRecordCell; ITEMS
 * where itemsWritesRecord) are read when they are saved. The step is the FIRST box left, in the order, that the sheet takes; a box it refuses
 * WAITS for a later box to open it, and only when no box left is taken does the run stop, at the first of them. While any other box is left —
 * taken or refused — FREQUENCY is not the step.
 */
export function nextRowEdit(at: RowEditAt, typed: RowEditBoxes, columns: readonly TypedColumn[], saved: readonly TypedColumn[]): RowEditStep {
  const textOf = (column: TypedColumn): string => {
    if (column !== 'book') return boxOf(typed, column);
    const category = boxOf(typed, 'accountName');
    return entityPickValue(boxOf(typed, 'book'), category === '' ? null : category);
  };
  const isLeft = (column: TypedColumn): boolean => {
    if (saved.includes(column)) return false;
    if (column === 'frequency') return boxOf(typed, 'recurring') === RECURRING_WORDS && boxTextOf(at.row, 'recurring', at.editing) !== RECURRING_WORDS;
    return textOf(column) !== boxTextOf(at.row, column, at.editing);
  };
  const sheetSays = (column: TypedColumn, text: string): SheetSays => {
    const opens = cellOpens(column, at.row, at.recording, at.editing);
    if (opens.refusal !== null) return { taken: false, words: opens.refusal };
    if (column === 'vendor' || isRecordCell(column, at.recording) || (column === 'description' && itemsWritesRecord(at.row, at.recording))) return { taken: true };
    const read = planCellWrite(at.row, at.editing, column, text);
    return read.ok ? { taken: true } : { taken: false, words: read.words };
  };
  const left = rowEditOrder(at, typed, columns).filter(isLeft);
  if (left.length === 0) return { kind: 'done' };
  const read = left.map((column) => { const text = textOf(column); return { column, text, says: sheetSays(column, text) }; });
  const others = left.some((column) => column !== 'frequency');
  const step = read.find((r) => r.says.taken && !(r.column === 'frequency' && others));
  if (step !== undefined) return { kind: 'save', column: step.column, text: step.text };
  const stop = read[0];
  if (stop.says.taken) throw new Error(`editedRow: ${stop.column} is taken and is not the step — only FREQUENCY waits, and it is read last`);
  return { kind: 'refused', column: stop.column, words: stop.says.words };
}

/** The one-off found again in a sheet's answer: the ONE row whose plan entry holds that routine and that line, with that entry; none, or more than one, is null — never the first of several. */
export function rowEditFound(sheet: readonly LedgerSheetRow[], editing: Readonly<Record<string, LedgerEditing>>, ids: RowEditIds): { readonly row: LedgerSheetRow; readonly editing: LedgerEditingPlan } | null {
  const found = sheet.flatMap((row) => {
    const entry = editing[row.key];
    return entry.plan && entry.routineId === ids.routineId && entry.lineId === ids.lineId ? [{ row, editing: entry }] : [];
  });
  return found.length === 1 ? found[0] : null;
}
/** A row saved and then not found again in the sheet's answer for its day. */
export const rowEditLostWords = (day: string): string => `the row was saved, but it is not in the time sheet's answer for ${day} — close this and open it from the calendar`;

/** The four boxes of a row's day and length, as the form holds them. */
export interface RowEditClock {
  readonly date: string;
  readonly start: string;
  readonly endDate: string;
  readonly end: string;
}
/** This file's own pattern for a time box's value, HH:MM — tested before the sheet's arithmetic is handed a clock (it throws on anything else). */
const CLOCK = /^([01]\d|2[0-3]):([0-5]\d)$/;
/** The length the boxes hold: from START DATE at START TIME to END DATE at END TIME — a blank END DATE its START DATE — where the two are days in order and the two clocks read as HH:MM; else none. */
const lengthOf = (boxes: RowEditClock): number | null => {
  const endDay = boxes.endDate === '' ? boxes.date : boxes.endDate;
  if (!isIsoDay(boxes.date) || !isIsoDay(endDay) || endDay < boxes.date || !CLOCK.test(boxes.start) || !CLOCK.test(boxes.end)) return null;
  return lengthMinutesOf(boxes.date, boxes.start, endDay, boxes.end);
};
/** END DATE where the end reaches: a blank END DATE stays blank while the end is on the START DATE. */
const endDateAt = (boxes: RowEditClock, endDay: string): string => (boxes.endDate === '' && endDay === boxes.date ? '' : endDay);

/**
 * THE END FOLLOWS — what the four boxes hold after START DATE, START TIME or END TIME is typed, so the form shows what the sheet will hold before
 * anything is saved. START DATE: END DATE moves by the days START DATE moved, where the old day, the new day and END DATE are each a day; else it
 * stands. START TIME typed blank clears END TIME with it (a charge has no clock), END DATE standing; typed a clock where the boxes hold a length
 * above nothing, END TIME and END DATE are where that length reaches from it; else they stand. END TIME: where the boxes then hold a length above
 * nothing, END DATE is the day it reaches — its own day, but for an END TIME before its START TIME on that day, which ends the next day, as the
 * sheet reads it; else END DATE stands.
 */
export function rowEditEndFollows(boxes: RowEditClock, column: 'date' | 'start' | 'end', text: string): RowEditClock {
  switch (column) {
    case 'date': {
      if (!isIsoDay(boxes.date) || !isIsoDay(text) || !isIsoDay(boxes.endDate)) return { ...boxes, date: text };
      return { ...boxes, date: text, endDate: shiftDay(boxes.endDate, spanDays(boxes.date, text) - 1) };
    }
    case 'start': {
      if (text.trim() === '') return { ...boxes, start: text, end: '' };
      const length = lengthOf(boxes);
      if (!CLOCK.test(text) || length === null || length <= 0) return { ...boxes, start: text };
      const reach = lengthEndOf(boxes.date, text, length);
      return { ...boxes, start: text, end: reach.end, endDate: endDateAt(boxes, reach.endDay) };
    }
    case 'end': {
      const after: RowEditClock = { ...boxes, end: text };
      const length = lengthOf(after);
      if (length === null || length <= 0) return after;
      return { ...after, endDate: endDateAt(after, lengthEndOf(after.date, after.start, length).endDay) };
    }
    default: { const none: never = column; throw new Error(`editedRow: no box follows ${String(none)}`); }
  }
}
