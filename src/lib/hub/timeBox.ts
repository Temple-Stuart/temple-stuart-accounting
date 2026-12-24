/**
 * CAL-EDIT (2026-12-07) — A TIME ROW'S BOX ON THE CALENDAR: ITS RULES. Pure: no React, no request.
 *
 * A Time tile's panel (src/components/hub/TimeRowBox.tsx) writes into the row of the time sheet it stands for, by the sheet's own rules.
 * EVENTBOX-01 (Alex, 2026-12-23): THE BOX WEARS THE TIME TABLE'S TITLES AND HOLDS THE RECORD WHOLE. Its parts are columns of the sheet, in
 * the order it draws them (TIME_BOX_PARTS), each labelled by its column's head word (headWordOf): Attendance Status (went or skipped),
 * Purpose (WHY), Reflection (the record's NOTES), Rating (its STARS — five stars, TIME_STARS, each titled by timeStarWords, pressed by
 * starsAfter), Description (its WHAT, read and never typed here) and Actual Cost (its ACTUAL, in dollars). Until EVENTBOX-01 it wrote
 * WENT, WHY, HOW IT WENT and WHAT I GOT DONE, the last two under labels of its own, and WHY's box and WHAT I GOT DONE's each held a hint.
 *   · THE BOX OPENS AS THE SHEET'S OWN CELLS OPEN (timeBoxOpen): each text is its cell's box text (ledger.ts boxTextOf — WENT's blank is no
 *     pick), Description is the cell as the sheet prints it (ledger.ts cellWordsOf — "—" for none), and each part's refusal is its cell's
 *     own, known before any typing (ledger.ts cellOpens — the record's by WENT, WHY's by WHY).
 *   · WHAT SAVE WRITES (timeBoxWrites): a part has changed only when it is open (its refusal null) and its pick differs, or its text — read as
 *     the record's rule reads NOTES (ledger.ts recordInput: trimmed, its spaces one) — differs from what it opened with. The record changed with
 *     no pick is refused here, before anything is sent. The record is the sheet's own draft for the row (ledger.ts rowDraftOf — the held
 *     record's minutes, note and WHAT; with none held, the blank draft with the row's planned items as its note) holding the pick, the notes,
 *     the rating and the actual cost as typed. The draft never names WHAT: the record is written whole, and a save never wipes a description.
 *     WHY is the text as typed. Each is read by its own rule when it is saved (cellSaves.ts saveTimeBox).
 * Every word is here, once, or the sheet's (headWordOf, WENT_WORD, SKIPPED_WORD, RATING_WORDS). EVENTRSVP-01 (2026-12-24): the box holds the row's hosted event too — its four as the sheet's own box holds them, as ONE text, the pick; its rules stand at the end of this file.
 */
import { RATING_WORDS, SKIPPED_WORD } from '@/lib/operations/stopRecord';
import { WENT_WORD, boxTextOf, cellOpens, cellWordsOf, headWordOf, hostClears, hostPickOf, hostPickSet, hostPickText, rowDraftOf, type HostColumn, type HostPick, type LedgerColumn, type LedgerEditing, type LedgerRecording, type LedgerSheetRow, type RecordDraft, type RecordWent } from '@/lib/operations/ledger';

/** The box's parts, in the order it draws them — each a column of the sheet, labelled by its head word (headWordOf). EVENTBOX-01 (2026-12-23): the box's own two labels and two hints stood here until then. */
export const TIME_BOX_PARTS = ['went', 'why', 'notes', 'stars', 'what', 'actual'] as const satisfies readonly LedgerColumn[];
/** The rating's five stars, one to five — the record's own range (ledger.ts recordInput). */
export const TIME_STARS = [1, 2, 3, 4, 5] as const;
export type TimeStar = (typeof TIME_STARS)[number];
/** A star's words, its title — its number, then the sheet's own rubric for it (stopRecord.ts RATING_WORDS), as the record form's rubric says it. */
export const timeStarWords = (star: TimeStar): string => `${star} — ${RATING_WORDS[star]}`;
/** The rating once a star is pressed: the star's number as text — or none ('') when it is the one already held (trimmed). A record may hold no rating. */
export const starsAfter = (stars: string, pressed: TimeStar): string => (stars.trim() === String(pressed) ? '' : String(pressed));
/** Save, and what it says once the row is written. */
export const TIME_SAVE_WORDS = 'Save';
export const TIME_SAVED_WORDS = 'Saved';
/** The record typed with no pick — said before anything is sent. */
export const TIME_PICK_WORDS = `Pick ${WENT_WORD} or ${SKIPPED_WORD} first`;
/** A refusal met once the record was written: its words, and that the rest was saved. */
export const timeRestSavedWords = (words: string): string => `${words} — the rest was saved`;
/** The open tile's row, no longer in the time sheet's answer. */
export const TIME_ROW_GONE_WORDS = "This row is not in the time sheet's answer any more — close this and open it again";

/** What is typed in the box: WENT's pick (null — none), and the four texts — WHY, the record's NOTES, its STARS and its ACTUAL. Description is read, never typed (TimeBoxOpened's `what`). */
export interface TimeBox {
  readonly went: RecordWent | null;
  readonly why: string;
  readonly notes: string;
  readonly stars: string;
  readonly actual: string;
}
/** Each part's refusal as its cell opens — null where the part saves what is typed: the record's (Attendance Status, Reflection, Rating, Actual Cost) and WHY's. */
export interface TimeBoxRefusals {
  readonly recordRefusal: string | null;
  readonly whyRefusal: string | null;
}
/** The box as it opens, with its parts' refusals — and Description, the cell as the sheet prints it: read, never typed. */
export interface TimeBoxOpened extends TimeBoxRefusals {
  readonly box: TimeBox;
  readonly what: string;
}

/** WENT's box text as a pick: blank is none; else the sheet's own word. Any other text is the sheet's error, thrown by name. */
function pickOf(text: string): RecordWent | null {
  if (text === '') return null;
  if (text === WENT_WORD || text === SKIPPED_WORD) return text;
  throw new Error(`timeBox: ${headWordOf('went')} opened as ${JSON.stringify(text)} — the sheet's box holds ${WENT_WORD}, ${SKIPPED_WORD} or nothing`);
}

/** The box as the sheet's own cells open for the row — each text its cell's box text, Description its cell's words, each refusal its cell's own. Nothing else is read. */
export function timeBoxOpen(row: LedgerSheetRow, recording: LedgerRecording, editing: LedgerEditing): TimeBoxOpened {
  return {
    box: { went: pickOf(boxTextOf(row, 'went', editing)), why: boxTextOf(row, 'why', editing), notes: boxTextOf(row, 'notes', editing), stars: boxTextOf(row, 'stars', editing), actual: boxTextOf(row, 'actual', editing) },
    what: cellWordsOf(row, 'what'),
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
 * What Save writes, from the box as it opened and as it is typed. The record has changed only when it is open and its pick or one of its three
 * texts — the notes, the rating, the actual cost — differs; WHY only when it is open and its text differs. The record changed with no pick is
 * refused (TIME_PICK_WORDS). A record changed on a row that takes none is the caller's error, thrown by name — its refusal, handed in, was not
 * the sheet's. EVENTBOX-01 (2026-12-23): the draft takes the rating and the actual cost as typed and never names WHAT — it keeps the one the
 * record holds; until then the record's three texts were the notes and WHAT, typed here, and the draft took WHAT as typed.
 */
export function timeBoxWrites(row: LedgerSheetRow, recording: LedgerRecording, opened: TimeBox, typed: TimeBox, refusals: TimeBoxRefusals): TimeBoxWrites {
  const recordChanged = refusals.recordRefusal === null
    && (typed.went !== opened.went || readText(typed.notes) !== readText(opened.notes) || readText(typed.stars) !== readText(opened.stars) || readText(typed.actual) !== readText(opened.actual));
  const whyChanged = refusals.whyRefusal === null && readText(typed.why) !== readText(opened.why);
  if (!recordChanged) return { ok: true, record: null, why: whyChanged ? typed.why : null };
  if (typed.went === null) return { ok: false, words: TIME_PICK_WORDS };
  if (!recording.takes) throw new Error(`timeBox: the record of ${row.key} changed, and the row takes no record — its refusal was not the sheet's`);
  return { ok: true, record: { ...rowDraftOf(row, recording.held), went: typed.went, notes: typed.notes, stars: typed.stars, actual: typed.actual }, why: whyChanged ? typed.why : null };
}

// ── EVENTRSVP-01 (Alex, 2026-12-24): THE ROW'S HOSTED EVENT ──────────────────────────────────────────────────────────────────
//
// Beside its own parts, the box holds the row's hosted event: the sheet's four cells for it (ledger.ts HOST_COLUMNS), held as the sheet's own
// box holds them — ONE text, the pick (ledger.ts hostPickText, read back by hostPickOf). It opens as its cell opens (timeHostOpened); its
// fields are open by the sheet's rule for a mode, read from that rule and never retyped (timeHostOpen); and Save writes it only when it has
// changed as the rules read it when it is saved — a clear where the pick says none on a row that holds an event, else the text as typed, for
// the sheet's own rule to read (timeHostWrite; cellSaves.ts saveTimeBox, ledger.ts hostCellWrite). Nothing here names a mode or reads a clock.

/** The hosted event as its cell opens: the box's one text (ledger.ts boxTextOf for 'host' — the row's event as its pick, the blank pick with none) and the cell's own refusal (cellOpens for 'host'), null where it saves what is typed. */
export interface TimeHostOpened {
  readonly text: string;
  readonly refusal: string | null;
}
export function timeHostOpened(row: LedgerSheetRow, recording: LedgerRecording, editing: LedgerEditing): TimeHostOpened {
  return { text: boxTextOf(row, 'host', editing), refusal: cellOpens('host', row, recording, editing).refusal };
}

/** The box's one text as its pick (ledger.ts hostPickOf). A text the sheet's box does not write is this file's error, thrown by name with the text — it is never read as a pick. */
export function timeHostPick(text: string): HostPick {
  const pick = hostPickOf(text);
  if (pick === null) throw new Error(`timeBox: the hosted event's box holds ${JSON.stringify(text)} — no text the sheet's box writes`);
  return pick;
}

/** What each of the three fields the rule may empty holds when the rule is asked — a mark: a field the rule hands back empty is shut. */
const MARK = 'marked';
/**
 * Which of the four fields are open under a pick: the first (ledger.ts HOST_COLUMNS) always; each of the other three unless the sheet's rule
 * for the pick's mode empties it (ledger.ts hostPickSet). READ FROM THE RULE, never retyped: the rule is handed a pick of that mode whose three
 * fields each hold a mark, and a field it hands back empty is shut.
 */
export function timeHostOpen(pick: HostPick): Readonly<Record<HostColumn, boolean>> {
  const marked = hostPickSet({ mode: pick.mode, spots: MARK, rsvpBy: MARK, invite: MARK }, pick.mode);
  return { host: true, spots: marked.spots !== '', rsvpBy: marked.rsvpBy !== '', invite: marked.invite !== '' };
}

/** What Save writes of the event: a clear, or the text to set it by — as typed. */
export type TimeHostWrite = { readonly clear: true } | { readonly clear: false; readonly text: string };

/** A pick as the rules read it when it is saved — the spots' digits as their number (ledger.ts hostCellWrite), the invite trimmed with its spaces one (readText, as the hosting rule reads an invite), the mode and the cutoff as typed — as ONE text. */
const savedText = (pick: HostPick): string =>
  hostPickText({ mode: pick.mode, spots: /^\d+$/.test(pick.spots) ? String(Number(pick.spots)) : pick.spots, rsvpBy: pick.rsvpBy, invite: readText(pick.invite) });

/**
 * What Save writes of the row's hosted event, from its text as it opened and as it is typed: null where its cell's refusal is handed, or
 * where the two texts say the same event, as the rules read a pick when it is saved — the two compared that way (savedText: 04 is 4; a doubled
 * space or a broken line in the invite is no change; a space typed before the number is one, and the rule refuses it when it is saved). Else
 * a clear where the pick says none on a row that holds an event (ledger.ts hostClears); else the text AS TYPED, for the sheet's own rule to
 * read (ledger.ts hostCellWrite). A text that is no pick is this file's error, thrown by name (timeHostPick).
 */
export function timeHostWrite(row: LedgerSheetRow, opened: string, typed: string, refusal: string | null): TimeHostWrite | null {
  if (refusal !== null) return null;
  if (savedText(timeHostPick(typed)) === savedText(timeHostPick(opened))) return null;
  if (hostClears(row, typed)) return { clear: true };
  return { clear: false, text: typed };
}
