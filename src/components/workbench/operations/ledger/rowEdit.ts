/**
 * rowEdit — AN EDIT OF A ONE-TIME ROW OF THE TIME SHEET, through the sheet's own cell save (EVENTEDIT-01, Alex, 2026-12-24).
 *
 * The leaf the calendar's form writes through when it is opened on a row (src/components/hub/TimeRowForm.tsx with its `edit`), beside
 * rowAdd.ts, the leaf of a new row. The rule is src/lib/operations/editedRow.ts, pure; this leaf binds it to the sheet's own cell save
 * (cellSaves.ts saveCell — the one sorter of every cell's save) and to the sheet's own read (ledgerReads.ts readLedger).
 *
 * editRow is THE ONE WRITE OF AN EDIT, a chain, one box at a time: the rule's next step from the row as it stands; the cell saved through
 * the sheet's own save; then the sheet read again for the day the row is on, and the row found again by its routine and its line — the
 * next step stands on that row. Nothing is retried and nothing is rolled back: as on the sheet, a box saved stays saved, and every run
 * says which it saved. This file calls no fetch, names no route, reads no clock and catches nothing.
 *   EVENTEDIT-02 (Alex, 2026-12-24): ON A DAY OF A REPEATING PLAN too. The run is handed the reach the edit's question was answered with (the caller asks
 * it first — editedRow.ts rowEditAsk), and a box that asks is saved through the sheet's own answer save (cellSaves.ts saveDayCell — the save the Time tab
 * sends an answered day question through). Where that answer split the plan, the row stands in a routine of its own from then on, found by the name the
 * split gave it.
 */
import { saveCell, saveDayCell, type CellVendors } from './cellSaves';
import { readLedger } from './ledgerReads';
import { nextRowEdit, rowEditFound, rowEditIdsOf, rowEditLostWords, rowEditSplitFound, type RowEditAt, type RowEditBoxes, type RowEditReach } from '@/lib/operations/editedRow';
import type { TypedColumn } from '@/lib/operations/ledger';

/**
 * What a run did. SAVED: the row holds every box typed in — the boxes this run saved, in order, and the day the row now sits on. STOPPED: the
 * boxes saved before it stopped; the box it stopped at (null where the sheet could not be read again, or the row was not found in it); the
 * words; and the row as it now stands, for another press (null where it could not be read).
 */
export type RowEdit =
  | { readonly kind: 'saved'; readonly saved: readonly TypedColumn[]; readonly day: string }
  | { readonly kind: 'stopped'; readonly saved: readonly TypedColumn[]; readonly column: TypedColumn | null; readonly words: string; readonly at: RowEditAt | null };

/**
 * THE ONE WRITE OF AN EDIT. Done — saved, with that row's day. Refused — stopped at that box in the sheet's words, with that row. Else the cell
 * saved through the sheet's own save; not ok — stopped at that box in the save's words, with that row. Saved, the box joins `saved`; FREQUENCY
 * ends the run there, nothing read after it. Else the sheet is read again for the day the row is on — the day typed, trimmed, once START DATE
 * is the box just saved: a read that fails stops the run at no box, in the read's words, with no row; the row not found again stops it at no
 * box, in rowEditLostWords; found, that row with its two entries is the row the next step stands on.
 *   EVENTEDIT-02 (2026-12-24): `reach` — the answer to what the edit asked, null where it asked nothing — is handed to every step. A box that asks is
 * saved by the write its answer holds, through the sheet's answer save; refused, the run stops at that box in the save's words. Where that write is a
 * split, the row is found as the split's (rowEditSplitFound); and the routine and line it is found by from then on are the found row's.
 */
export async function editRow(opened: RowEditAt, typed: RowEditBoxes, columns: readonly TypedColumn[], vendors: CellVendors, now: Date, reach: RowEditReach | null = null): Promise<RowEdit> {
  let ids = rowEditIdsOf(opened.editing);
  const saved: TypedColumn[] = [];
  let at = opened;
  for (;;) {
    const step = nextRowEdit(at, typed, columns, saved, reach);
    if (step.kind === 'done') return { kind: 'saved', saved, day: at.row.day };
    if (step.kind === 'refused') return { kind: 'stopped', saved, column: step.column, words: step.words, at };
    const save = step.kind === 'answer' ? await saveDayCell(step.write) : await saveCell(at.row, at.recording, at.editing, step.column, step.text, vendors, now);
    if (!save.ok) return { kind: 'stopped', saved, column: step.column, words: save.words, at };
    saved.push(step.column);
    if (step.column === 'frequency') return { kind: 'saved', saved, day: at.row.day };
    const day = step.kind === 'save' && step.column === 'date' ? step.text.trim() : at.row.day;
    const read = await readLedger(day, day);
    if (!read.ok) return { kind: 'stopped', saved, column: null, words: read.words, at: null };
    const found = step.kind === 'answer' && step.write.to === 'split' ? rowEditSplitFound(read.value.sheet, read.value.editing, at, step.write) : rowEditFound(read.value.sheet, read.value.editing, ids);
    if (found === null) return { kind: 'stopped', saved, column: null, words: rowEditLostWords(day), at: null };
    ids = rowEditIdsOf(found.editing);
    at = { row: found.row, recording: read.value.recording[found.row.key], editing: found.editing };
  }
}
