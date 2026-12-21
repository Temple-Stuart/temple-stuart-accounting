/**
 * CAL-EDIT (2026-12-07) — A TIME ROW'S BOX ON THE CALENDAR: ITS RULES. Pure: no React, no request.
 *
 * A Time tile's panel (src/components/hub/TimeRowBox.tsx) writes into the row of the time sheet it stands for, by the sheet's own rules:
 * WENT (went or skipped), WHY, HOW IT WENT (the record's NOTES) and WHAT I GOT DONE (its WHAT).
 *   · THE BOX OPENS AS THE SHEET'S OWN CELLS OPEN (timeBoxOpen): each text is its cell's box text (ledger.ts boxTextOf — WENT's blank is no
 *     pick), and each part's refusal is its cell's own, known before any typing (ledger.ts cellOpens — the record's by WENT, WHY's by WHY).
 *   · WHAT SAVE WRITES (timeBoxWrites): a part has changed only when it is open (its refusal null) and its pick differs, or its text — read as
 *     the record's rule reads NOTES (ledger.ts recordInput: trimmed, its spaces one) — differs from what it opened with. The record changed with
 *     no pick is refused here, before anything is sent. The record is the sheet's own draft for the row (ledger.ts rowDraftOf — the held
 *     record's ACTUAL, STARS, minutes and note; with none held, the blank draft with the row's planned items as its note) holding the pick and
 *     the two texts as typed; WHY is the text as typed. Each is read by its own rule when it is saved (cellSaves.ts saveTimeBox).
 * Every word is here, once, or the sheet's (headWordOf, WENT_WORD, SKIPPED_WORD).
 */
import { SKIPPED_WORD } from '@/lib/operations/stopRecord';
import { WENT_WORD, boxTextOf, headWordOf, cellOpens, rowDraftOf, type LedgerEditing, type LedgerRecording, type LedgerSheetRow, type RecordDraft, type RecordWent } from '@/lib/operations/ledger';

/** HOW IT WENT and WHAT I GOT DONE — the record's NOTES and WHAT, as the box asks them. WENT and WHY are labelled with the sheet's head words. */
export const TIME_NOTES_LABEL = 'How it went';
export const TIME_WHAT_LABEL = 'What I got done';
/** The hints in WHY's box and in WHAT I GOT DONE's. */
export const TIME_WHY_HINT = 'Why you picked it';
export const TIME_WHAT_HINT = 'What you got done there';
/** Save, and what it says once the row is written. */
export const TIME_SAVE_WORDS = 'Save';
export const TIME_SAVED_WORDS = 'Saved';
/** The record typed with no pick — said before anything is sent. */
export const TIME_PICK_WORDS = `Pick ${WENT_WORD} or ${SKIPPED_WORD} first`;
/** A refusal met once the record was written: its words, and that the rest was saved. */
export const timeRestSavedWords = (words: string): string => `${words} — the rest was saved`;
/** The open tile's row, no longer in the time sheet's answer. */
export const TIME_ROW_GONE_WORDS = "This row is not in the time sheet's answer any more — close this and open it again";

/** The box: WENT's pick (null — none), and the three texts. */
export interface TimeBox {
  readonly went: RecordWent | null;
  readonly why: string;
  readonly notes: string;
  readonly what: string;
}
/** Each part's refusal as its cell opens — null where the part saves what is typed: the record's (WENT, HOW IT WENT, WHAT I GOT DONE) and WHY's. */
export interface TimeBoxRefusals {
  readonly recordRefusal: string | null;
  readonly whyRefusal: string | null;
}
/** The box as it opens, with its parts' refusals. */
export interface TimeBoxOpened extends TimeBoxRefusals {
  readonly box: TimeBox;
}

/** WENT's box text as a pick: blank is none; else the sheet's own word. Any other text is the sheet's error, thrown by name. */
function pickOf(text: string): RecordWent | null {
  if (text === '') return null;
  if (text === WENT_WORD || text === SKIPPED_WORD) return text;
  throw new Error(`timeBox: ${headWordOf('went')} opened as ${JSON.stringify(text)} — the sheet's box holds ${WENT_WORD}, ${SKIPPED_WORD} or nothing`);
}

/** The box as the sheet's own cells open for the row — each text its cell's box text, each refusal its cell's own. Nothing else is read. */
export function timeBoxOpen(row: LedgerSheetRow, recording: LedgerRecording, editing: LedgerEditing): TimeBoxOpened {
  return {
    box: { went: pickOf(boxTextOf(row, 'went', editing)), why: boxTextOf(row, 'why', editing), notes: boxTextOf(row, 'notes', editing), what: boxTextOf(row, 'what', editing) },
    recordRefusal: cellOpens('went', row, recording, editing).refusal,
    whyRefusal: cellOpens('why', row, recording, editing).refusal,
  };
}

/** A text as the record's rule reads NOTES (ledger.ts recordInput): trimmed, its spaces one. */
const readText = (text: string): string => text.trim().replace(/\s+/g, ' ');

/** What Save writes: the record's draft and WHY's text, each null when unchanged — or the refusal said before anything is sent. */
export type TimeBoxWrites =
  | { readonly ok: true; readonly record: RecordDraft | null; readonly why: string | null }
  | { readonly ok: false; readonly words: string };

/**
 * What Save writes, from the box as it opened and as it is typed. The record has changed only when it is open and its pick or one of its two
 * texts differs; WHY only when it is open and its text differs. The record changed with no pick is refused (TIME_PICK_WORDS). A record
 * changed on a row that takes none is the caller's error, thrown by name — its refusal, handed in, was not the sheet's.
 */
export function timeBoxWrites(row: LedgerSheetRow, recording: LedgerRecording, opened: TimeBox, typed: TimeBox, refusals: TimeBoxRefusals): TimeBoxWrites {
  const recordChanged = refusals.recordRefusal === null
    && (typed.went !== opened.went || readText(typed.notes) !== readText(opened.notes) || readText(typed.what) !== readText(opened.what));
  const whyChanged = refusals.whyRefusal === null && readText(typed.why) !== readText(opened.why);
  if (!recordChanged) return { ok: true, record: null, why: whyChanged ? typed.why : null };
  if (typed.went === null) return { ok: false, words: TIME_PICK_WORDS };
  if (!recording.takes) throw new Error(`timeBox: the record of ${row.key} changed, and the row takes no record — its refusal was not the sheet's`);
  return { ok: true, record: { ...rowDraftOf(row, recording.held), went: typed.went, notes: typed.notes, what: typed.what }, why: whyChanged ? typed.why : null };
}
