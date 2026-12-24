/**
 * editedRow — AN EDIT OF A ONE-TIME ROW OF THE TIME SHEET, box by box, by the sheet's own rules (EVENTEDIT-01, Alex, 2026-12-24).
 *
 * The calendar's form, opened on a one-time row (src/components/hub/TimeRowForm.tsx with its `edit`), holds that row in its boxes; what
 * the form typed is written through the time sheet's own leaf of an edit (ledger/rowEdit.ts editRow), one cell at a time, each cell
 * saved as the sheet saves it when typed in. This file is that edit's rule, pure: no React, no component, no request, no clock. It
 * imports isIsoDay, shiftDay, the sheet's rules (./ledger) and — EVENTEDIT-02 (2026-12-24) — splitRoutineName (./splitDays), and nothing else.
 *   · rowEditBoxesOf — the row's own text for each box, by the rule a cell opens by (boxTextOf).
 *   · rowEditOrder — the boxes typed in, in the order they are read, on the row as it stands.
 *   · nextRowEdit — the next step: done, the next box to save with its text, or the box the run stops at, in the sheet's own words.
 *   · rowEditFound — the one-off found again in a sheet's answer, by its routine and its line.
 *   · rowEditEndFollows — what START DATE, START TIME and END TIME carry with them in the form before anything is saved.
 * ONLY A BOX TYPED IN IS WRITTEN; a box nobody typed in is never sent, whatever a save before it made of the row.
 *   · EVENTEDIT-02 (Alex, 2026-12-24) — A DAY OF A REPEATING PLAN IS EDITED TOO, by the sheet's own question: which days a change reaches (dayCellAsk) —
 *     this day only, or this day and every day after. rowEditAsk is what the whole edit asks, once, before anything is sent: the answers every box
 *     that asks offers. nextRowEdit is handed the reach answered, and a box that asks is saved by the very write its own answer holds. A BOX OF THE
 *     WHOLE PLAN'S — one the sheet refuses on such a day and takes on a one-off; and VENDOR, kept for every day — goes on this day only, the day made
 *     one-time first; on every day after, or beside FREQUENCY, it stops the run with nothing sent. rowEditSplitFound finds the row in the routine a
 *     split made, by the name the split gives it. And on every row: ENTITY is left where its BOOK is not the row's own, whatever its CATEGORY; ITEMS
 *     typed in beside VENDOR are read right after it.
 */
import { isIsoDay } from '@/lib/budget/days';
import { shiftDay } from '@/lib/budget/reportView';
import {
  ONE_TIME_WORDS, RECURRING_WORDS, REPEATING_ROW_WORDS, boxTextOf, cellOpens, dayCellAsk, entityPickValue, isRecordCell, itemsWritesRecord, lengthEndOf, lengthMinutesOf, planCellWrite, spanDays,
  type DayAnswer, type DayCellAsk, type LedgerEditing, type LedgerEditingPlan, type LedgerRecording, type LedgerSheetRow, type PlanCellWrite, type TypedColumn,
} from './ledger';
import { splitRoutineName } from './splitDays';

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

/** EVENTEDIT-02 (2026-12-24): how far a change on a day of a repeating plan reaches — the sheet's two answers: this day only; this day and every day after. */
export type RowEditReach = 'day' | 'after';
/** EVENTEDIT-02: what an edit asks before anything is sent — the sheet's question, and the answers to it, each with the sheet's words. */
export interface RowEditAsk {
  readonly question: string;
  readonly answers: readonly { readonly reach: RowEditReach; readonly words: string }[];
}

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
 * THE ORDER the boxes typed in are read in, on the row as it stands — the order handed, with three rules. RECURRENCE is left out on a one-off: it is
 * never saved alone. Where RECURRENCE or FREQUENCY was typed in, FREQUENCY comes last: it makes a one-off a plan, so every other box lands on the
 * one-off first. END DATE and END TIME are one fact, the row's length — each one's write reads the other from the row as it stands — so where
 * either was typed in, both are read, side by side where the first stood: END DATE first (a later day takes any clock); END TIME first where
 * the END DATE typed, trimmed, is the row's own START DATE or blank, or END TIME is typed blank (on its START DATE the clock decides the length,
 * and a blank END TIME clears it). EVENTEDIT-02 (2026-12-24): on a day of a repeating plan RECURRENCE keeps its place — there it is a cell that asks
 * (until then no such day was edited). And on every row, where VENDOR and ITEMS were both typed in, ITEMS come right after VENDOR: they sit with it, and
 * a VENDOR cleared takes them with it — ITEMS read before it would be said saved, and be gone.
 */
export function rowEditOrder(at: RowEditAt, typed: RowEditBoxes, columns: readonly TypedColumn[]): readonly TypedColumn[] {
  const order: TypedColumn[] = [];
  const itemsAfterVendor = columns.includes('vendor') && columns.includes('description');
  let endPair = false;
  for (const column of columns) {
    if (column === 'frequency' || (column === 'recurring' && at.editing.once)) continue;
    if (column === 'description' && itemsAfterVendor) continue;
    if (column === 'vendor' && itemsAfterVendor) { order.push('vendor', 'description'); continue; }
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

/** The next step of an edit: nothing left — done; the next box the sheet takes, with its text; EVENTEDIT-02 (2026-12-24): a box that asks which days, with the write its answer holds; or the box the run stops at, in the sheet's own words. */
export type RowEditStep =
  | { readonly kind: 'done' }
  | { readonly kind: 'save'; readonly column: TypedColumn; readonly text: string }
  | { readonly kind: 'answer'; readonly column: TypedColumn; readonly write: PlanCellWrite }
  | { readonly kind: 'refused'; readonly column: TypedColumn; readonly words: string };
/** A box left to save, with its text. */
interface BoxLeft {
  readonly column: TypedColumn;
  readonly text: string;
}
/** What a box asks on a day of a repeating plan: the sheet's question and its answers, each with its write. */
type BoxAsks = Extract<DayCellAsk, { readonly ok: true }>;
/** What the sheet says of a box left, before anything is sent: the words it is refused in, or null — the sheet takes it; what it asks, or null — nothing, as on every one-off; and, of a box of the whole plan's, the sheet's words for it on a day of the plan, else null. */
interface BoxRead extends BoxLeft {
  readonly refused: string | null;
  readonly asks: BoxAsks | null;
  readonly whole: string | null;
}

/**
 * EVENTEDIT-02 (2026-12-24): THE DAY THE CLOCKS LEAVE THE ROW ENDING ON, on a day of a repeating plan, once START TIME and END TIME are saved as typed.
 * START TIME's write keeps the row's length; END TIME's is read from the START TIME to the day that length reaches — on a plan with no line of its own,
 * within the day — as its cell reads it. With no START TIME or no END TIME left the row has no length, and ends on its own day.
 */
function clocksEndDay({ row, editing }: RowEditAt, typed: RowEditBoxes, columns: readonly TypedColumn[]): string {
  const own: RowEditClock = { date: row.day, start: boxTextOf(row, 'start', editing), endDate: row.endDay, end: boxTextOf(row, 'end', editing) };
  const started = columns.includes('start') ? rowEditEndFollows(own, 'start', boxOf(typed, 'start')) : own;
  const from = editing.lineId === null ? { ...started, endDate: row.day } : started;
  const ended = columns.includes('end') ? rowEditEndFollows(from, 'end', boxOf(typed, 'end')) : started;
  return ended.start.trim() === '' || ended.end.trim() === '' ? row.day : ended.endDate;
}

/**
 * THE BOXES LEFT TO SAVE, in the order, on the row as it stands. A box typed in is left while its text is not the row's own text for it — compared as
 * typed, as the sheet's box compares — and this run has not saved it. FREQUENCY is left where RECURRENCE is typed to recurring on a row whose own is
 * not: its text is FREQUENCY's box, whatever it holds. ENTITY's text is the book with the CATEGORY the form holds in it (entityPickValue, the CATEGORY
 * null when blank), as the sheet's ENTITY box hands it.
 *   EVENTEDIT-02 (2026-12-24): ENTITY is left where its BOOK is not the row's own — compared with its CATEGORY until then, so a book typed back to the
 * row's own was sent again, and the route refused it. FREQUENCY, RECURRENCE typed recurring: on a day of a repeating plan only where its box is not the
 * plan's own pick; and never on the one-off that this day only made — that answer made the day one-time. END DATE on a day of a repeating plan is left
 * where the clocks do not carry it: the day they leave the row ending on (clocksEndDay) is not the END DATE typed, a blank one its START DATE. Carried, it
 * is START TIME's and END TIME's to write, and is no box of its own; not carried, it is read before either is sent, so a run never stops at it after them.
 */
function boxesLeft(at: RowEditAt, typed: RowEditBoxes, columns: readonly TypedColumn[], saved: readonly TypedColumn[], reach: RowEditReach | null): readonly BoxLeft[] {
  const { row, editing } = at;
  const textOf = (column: TypedColumn): string => {
    if (column !== 'book') return boxOf(typed, column);
    const category = boxOf(typed, 'accountName');
    return entityPickValue(boxOf(typed, 'book'), category === '' ? null : category);
  };
  const isLeft = (column: TypedColumn): boolean => {
    if (saved.includes(column)) return false;
    if (column === 'book') return boxOf(typed, 'book') !== boxTextOf(row, 'book', editing);
    if (column === 'frequency') {
      if (boxOf(typed, 'recurring') !== RECURRING_WORDS) return false;
      return editing.once ? reach !== 'day' : textOf('frequency') !== boxTextOf(row, 'frequency', editing);
    }
    if (column === 'endDate' && !editing.once) {
      const day = textOf('endDate').trim();
      return (day === '' ? row.day : day) !== clocksEndDay(at, typed, columns);
    }
    return textOf(column) !== boxTextOf(row, column, editing);
  };
  return rowEditOrder(at, typed, columns).filter(isLeft).map((column) => ({ column, text: textOf(column) }));
}

/**
 * EVENTEDIT-02 (2026-12-24): A BOX OF THE WHOLE PLAN'S, on a day of a repeating plan — the sheet's words for it there; null for every other box, and on a
 * one-off. It is one the sheet refuses there before any typing and takes on a one-off (cellOpens read both ways, the row's entry as it stands and as a
 * one-off's); and VENDOR, where the plan keeps one for every day — its route takes no day's own beside it — in the words the sheet says of the ITEMS
 * kept on that vendor.
 */
function wholePlanWords({ row, recording, editing }: RowEditAt, column: TypedColumn): string | null {
  if (editing.once) return null;
  if (column === 'vendor') return editing.vendor !== null && editing.vendor.every ? REPEATING_ROW_WORDS(editing.routineName) : null;
  const { refusal } = cellOpens(column, row, recording, editing);
  return refusal !== null && cellOpens(column, row, recording, { ...editing, once: true }).refusal === null ? refusal : null;
}

/** EVENTEDIT-02 (2026-12-24): what RECURRENCE to one-time asks on a day of a repeating plan — this day only, the split with no change. */
function oneTimeAsks({ row, editing }: RowEditAt): BoxAsks {
  const asks = dayCellAsk(row, editing, 'recurring', ONE_TIME_WORDS);
  if (asks === null || !asks.ok) throw new Error(`editedRow: recurring to one-time asks nothing on ${row.day} of "${editing.routineName}" — a day of a repeating plan asks which days`);
  return asks;
}

/**
 * A BOX LEFT, READ, on the row as it stands, before anything is sent: its refusal before any typing (cellOpens); else, for a plan's cell, what its own rule
 * says of the text (planCellWrite). VENDOR's and the record's cells (isRecordCell; ITEMS where itemsWritesRecord) are read when they are saved.
 *   EVENTEDIT-02 (2026-12-24): on a day of a repeating plan a box of the whole plan's asks what RECURRENCE to one-time asks, once the one-off's own rule has
 * read its text (refused, its words, and it asks nothing; VENDOR's text is read when it is saved). Any other plan's cell asks what the sheet says of it
 * (dayCellAsk — read before planCellWrite, always: planCellWrite throws for a repeating plan's own cell), null on a one-off and where it asks nothing.
 */
function readBox(at: RowEditAt, { column, text }: BoxLeft): BoxRead {
  const { row, recording, editing } = at;
  const says = (refused: string | null, asks: BoxAsks | null = null, whole: string | null = null): BoxRead => ({ column, text, refused, asks, whole });
  const whole = wholePlanWords(at, column);
  if (whole !== null) {
    const read = column === 'vendor' ? null : planCellWrite(row, { ...editing, once: true }, column, text);
    return read !== null && !read.ok ? says(read.words, null, whole) : says(null, oneTimeAsks(at), whole);
  }
  const { refusal } = cellOpens(column, row, recording, editing);
  if (refusal !== null) return says(refusal);
  if (column === 'vendor' || isRecordCell(column, recording) || (column === 'description' && itemsWritesRecord(row, recording))) return says(null);
  const asks = dayCellAsk(row, editing, column, text);
  if (asks !== null) return asks.ok ? says(null, asks) : says(asks.words);
  const read = planCellWrite(row, editing, column, text);
  return says(read.ok ? null : read.words);
}

/**
 * EVENTEDIT-02 (2026-12-24): THE BOX NO OTHER BOX CAN OPEN, on a day of a repeating plan — the run stops at it before anything is sent, never after half of
 * the edit is saved; null where there is none. FREQUENCY where its own rule refuses its text, read first. Then the first box of the whole plan's, its text
 * read, where the answer is not this day only, in the sheet's words for it — and beside FREQUENCY whatever the answer, a refused text in its rule's words:
 * FREQUENCY reaches every day after alone, such a box this day alone. (Elsewhere one whose text is refused waits, as any box does.)
 */
function barredBy(boxes: readonly BoxRead[], reach: RowEditReach | null): Extract<RowEditStep, { readonly kind: 'refused' }> | null {
  const frequency = boxes.find((box) => box.column === 'frequency');
  if (frequency !== undefined && frequency.refused !== null) return { kind: 'refused', column: 'frequency', words: frequency.refused };
  for (const { column, refused, whole } of boxes) {
    if (whole === null) continue;
    if (frequency !== undefined) return { kind: 'refused', column, words: refused === null ? whole : refused };
    if (refused === null && reach !== 'day') return { kind: 'refused', column, words: whole };
  }
  return null;
}

/**
 * EVENTEDIT-02 (2026-12-24): WHAT AN EDIT ASKS, once, before anything is sent — the sheet's question, and the answers EVERY box that asks offers, in the
 * sheet's order, each with the sheet's words. Null on a one-off; where no box left asks; and where FREQUENCY is left and cannot go — its rule refuses its
 * text, or a box of the whole plan's is left beside it: the run then says why, with nothing sent (barredBy, read for this day only, is just those two).
 */
export function rowEditAsk(at: RowEditAt, typed: RowEditBoxes, columns: readonly TypedColumn[]): RowEditAsk | null {
  if (at.editing.once) return null;
  const boxes = boxesLeft(at, typed, columns, [], null).map((box) => readBox(at, box));
  if (barredBy(boxes, 'day') !== null) return null;
  const asks = boxes.flatMap((box) => (box.asks === null ? [] : [box.asks]));
  if (asks.length === 0) return null;
  const shared = asks[0].answers.filter(({ reach }) => asks.every((other) => other.answers.some((answer) => answer.reach === reach)));
  if (shared.length === 0) throw new Error(`editedRow: the boxes typed in on a day of the plan "${at.editing.routineName}" share no answer — none reaches them all`);
  return { question: asks[0].question, answers: shared.map(({ reach, words }) => ({ reach, words })) };
}

/** EVENTEDIT-02 (2026-12-24): a box's own answer of the reach handed — none handed, or one the box does not offer, is the caller's error, thrown by name: the edit asks first. */
function answerOf(at: RowEditAt, column: TypedColumn, asks: BoxAsks, reach: RowEditReach | null): DayAnswer {
  const answer = asks.answers.find((a) => a.reach === reach);
  if (answer === undefined) throw new Error(`editedRow: ${column} on a day of the plan "${at.editing.routineName}" asks which days, and ${reach === null ? 'no reach was handed' : `"${reach}" is not one of its answers`} — the edit asks first (rowEditAsk)`);
  return answer;
}

/**
 * THE NEXT STEP, on the row as it stands. Of the boxes left (boxesLeft), each as the sheet reads it (readBox), the step is the FIRST, in the order, that
 * the sheet takes; a box it refuses WAITS for a later box to open it, and only when no box left is taken does the run stop, at the first of them. While
 * any other box is left — taken or refused — FREQUENCY is not the step.
 *   EVENTEDIT-02 (2026-12-24): ON A DAY OF A REPEATING PLAN, `reach` the answer to what the edit asked (null — its default — where it asked nothing). A box
 * no other box can open stops the run first (barredBy). Then every box that asks is read for its answer of that reach — a box with none throws here, before
 * any is the step. FIRST, where a box of the whole plan's is left on this day only, the day is made one-time: RECURRENCE's own answer, its column
 * 'recurring'; every box left is then a one-off's own cell. Else the first box that asks, its answer deciding which routine the row stands in — refused by
 * the route, nothing else has been saved. Else the first the sheet takes, as on a one-off.
 */
export function nextRowEdit(at: RowEditAt, typed: RowEditBoxes, columns: readonly TypedColumn[], saved: readonly TypedColumn[], reach: RowEditReach | null = null): RowEditStep {
  const boxes = boxesLeft(at, typed, columns, saved, reach).map((box) => readBox(at, box));
  if (boxes.length === 0) return { kind: 'done' };
  if (!at.editing.once) {
    const barred = barredBy(boxes, reach);
    if (barred !== null) return barred;
  }
  const others = boxes.some((box) => box.column !== 'frequency');
  const waits = (box: BoxLeft): boolean => box.column === 'frequency' && others;
  const answers = boxes.flatMap((box) => (box.asks === null ? [] : [{ box, write: answerOf(at, box.column, box.asks, reach).write }]));
  const made = answers.find(({ box }) => box.whole !== null);
  if (made !== undefined) return { kind: 'answer', column: 'recurring', write: made.write };
  const answer = answers.find(({ box }) => !waits(box));
  if (answer !== undefined) return { kind: 'answer', column: answer.box.column, write: answer.write };
  const step = boxes.find((box) => box.refused === null && !waits(box));
  if (step !== undefined) return { kind: 'save', column: step.column, text: step.text };
  const stop = boxes[0];
  if (stop.refused === null) throw new Error(`editedRow: ${stop.column} is taken and is not the step — only FREQUENCY waits, and it is read last`);
  return { kind: 'refused', column: stop.column, words: stop.refused };
}

/** The row found again in a sheet's answer: the ONE row whose plan entry holds that routine and that line, with that entry; none, or more than one, is null — never the first of several. */
export function rowEditFound(sheet: readonly LedgerSheetRow[], editing: Readonly<Record<string, LedgerEditing>>, ids: RowEditIds): { readonly row: LedgerSheetRow; readonly editing: LedgerEditingPlan } | null {
  const found = sheet.flatMap((row) => {
    const entry = editing[row.key];
    return entry.plan && entry.routineId === ids.routineId && entry.lineId === ids.lineId ? [{ row, editing: entry }] : [];
  });
  return found.length === 1 ? found[0] : null;
}
/**
 * EVENTEDIT-02 (2026-12-24): THE ROW A SPLIT MADE, found in a sheet's answer for its day — `at` the row as it stood, `write` the split. Its routine is the one
 * the split names (splitRoutineName: the plan's name, the split's day and its reach), and the row in it is the copy of this row's line: the ONE row of that
 * routine whose TYPE is this row's — the TYPE the change gave, where the change is the line's TYPE; on a plan with no line of its own, the one row of that
 * routine. None, or more than one, is null — never the first of several.
 */
export function rowEditSplitFound(sheet: readonly LedgerSheetRow[], editing: Readonly<Record<string, LedgerEditing>>, at: RowEditAt, write: Extract<PlanCellWrite, { readonly to: 'split' }>): { readonly row: LedgerSheetRow; readonly editing: LedgerEditingPlan } | null {
  const routineName = splitRoutineName(at.editing.routineName, write);
  const { change } = write;
  const type = change !== null && change.to === 'line' && change.body.activity !== undefined ? change.body.activity : at.row.description;
  const found = sheet.flatMap((row) => {
    const entry = editing[row.key];
    return entry.plan && entry.routineName === routineName && (at.editing.lineId === null || row.description === type) ? [{ row, editing: entry }] : [];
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
