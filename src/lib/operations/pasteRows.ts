/**
 * pasteRows — ROWS PASTED FROM A SHEET: EVERY ROW READ, PLACED AND SHOWN. NOTHING IS WRITTEN (PASTE-01, Alex, 2026-11-25).
 *
 * "i gave you a spread sheet data i want to see, and im still seeing the old data" (2026-11-25) — and, the day before:
 * "Id love to make sure I can add in the spending details into the time tab, and can cut out the spread sheets."
 *
 * His spreadsheet has never been loaded into the app. This is the first of two steps: he pastes the sheet's rows on /time
 * (ledger/PasteRows.tsx) and sees each one twice on a line — as he typed it, and as the time sheet would hold it — with where
 * it lands, in words. The save is the next step; this one writes nothing.
 *
 * PURE: no fetch, no clock, no Prisma — the clock, the zone, the books, the time sheet's rows, the charts and the vendors are
 * handed in. Here, in order:
 *   1. THE COLUMNS — the sheet's own head words: the sixteen read (fourteen until VIA-01, eleven until COALEVELS-01), the five required, the two lists named and not read; the three read on a booking alone (SHEET-03).
 *   2. THE SPLIT — tab-separated text as a sheet copies it, quoted cells kept whole.
 *   3. THE PASTE, READ — its header, each row's number, each row cell by cell: the first cell that cannot be read is named.
 *   4. THE KINDS — a row's Entity, Category and Type; each kind is given one pick, by him.
 *   5. THE BOOKS AND THEIR PLANS — a book by its word; a book's plans from the time sheet's own rows.
 *   6. WHERE A ROW LANDS — one placement a row, decided in one order, nothing guessed and nothing written over.
 *   7. THE ROW SHOWN — YOUR SHEET, ON THE TIME SHEET, LANDS, a tone; and the one line of counts.
 * Every word the leaf prints is typed here, once. The only words of his sheet in this file are its column head words.
 *
 * PASTE-02 (Alex, 2026-11-27) — THE SAVE EXISTS NOW (its rule is src/lib/operations/pasteSave.ts; this file is still the read
 * and the placing), so a placement is exactly what the save does, and says no more than it does:
 *   · a row ON A STOP THAT STANDS writes only what the stop lacks — its vendor for the day, its record. What stands is kept,
 *     and is said only where the row says something else: a record that says what the row says is quiet (it was said on every
 *     such row until then — the same rows pasted after a save would have read as a warning a row);
 *   · that row's record is the record form's own body (ledger.ts recordInput), carried on the placement;
 *   · a NEW ONE-OFF is "+ expense"'s own (ledger.ts expenseInput): the placement carries that rule's values, and the stop's
 *     minutes — End Time less Start Time;
 *   · a stop of the row's own name already on the time sheet TAKES the row (it was refused until then);
 *   · the counts say how many one-offs are new; the picks that still stand after a read are worked here (standingPicks); and
 *     the vendor directory's answer is read here (vendorsOf).
 * Until then this file's title said nothing is written, and it was true. The file is still pure.
 *
 * PASTE-02b (Alex, 2026-11-27): a new one-off's routine is named for its day and time (ledger.ts oneOffRoutineName), so one Type on
 * many days is as many one-offs. Two rows of ONE paste that would be the same new one-off — one name, day and Start Time — are told
 * apart here first: the second is refused on Type, before anything is written.
 *
 * COALEVELS-01 (Alex, 2026-11-27) — THE PASTE READS THREE MORE COLUMNS, AND CODES THE ROWS. It carries TIMESHEET-04c, which was written
 * and never run on its own:
 *   · NOTES, INSTAGRAM TAG and LOCATION are read. The Notes ride the row's record. The tag is its vendor's — set once, never written
 *     over, and asked last, once the row is placed. The Location is a new one-off's own; a stop that stands keeps what its plan says;
 *   · the Items of a row that makes NO record are the stop's PLANNED ITEMS — written with the stop's vendor for that day, and no longer
 *     dropped with a sentence;
 *   · a kind's pick STARTS on the one account of its book's chart that carries its Category's name (namedPicksOf), and a save first
 *     gives the chart a sub-account for every new one-off's Type that has none under that account (chartAddsOf) — a stop's name is its sub-account's.
 * The file is still pure, and the paste still never writes over what stands.
 *
 * PASTE-03 (Alex, 2026-11-28) — THE PASTE TAKES THE SHEET AS IT IS. A row's Budget (USD) may be blank: a new one-off is placed with no budget
 * (its line names its account and no amount — planMoney.ts, the pair bends for a line); a Budget (USD) of 0 is refused by name. A row's Start
 * Time may be blank: it is a CHARGE ON ITS DATE — an all-day one-off at the day's start in the zone, with no record: what it has no box for (its
 * Total (USD), its Notes, an End Time) is said, not written; the vendor, the tag and the planned items are placed as for a timed row with no record.
 * The all-day stop of its own name already on the sheet takes the row (onCharge). Two rows that would be one new charge are refused on Type.
 *
 * SHEET-03 (Alex, 2026-11-29) — THE PASTE PLACES BOOKINGS. A row whose Days is more than 1 is a booking — a stay, a flight, a rental — placed as a
 * NEW ONE-OFF by "+ expense"'s own rule (it was set aside, BOOKING_WORDS, until then): its END DATE is its End Date (blank — its Start Date), its
 * COVERS its Covers From and Covers To, its BUDGET its Total (USD) — its price. Those three cells are read on a booking alone (PASTE_BOOKING_HEADS),
 * each refused by name on its own cell, and so are its Days (the nights its two days cover), a blank Total (USD) and a Budget (USD) typed. Its kind
 * is picked as any row's — a kind picked as a plan refuses a booking. A booking already on the sheet lands on it as any row does; its COVERS and its
 * price are not written over, and are said when the row's differ.
 *
 * ROWPLACE-01 (Alex, 2026-11-30) — EVERY ROW KEEPS ITS OWN PLACE; THE PASTE WRITES NO TRIP. Each row keeps its Trip Name as typed (PasteTyped.trip — the
 * paste's distinct trips, Paste.trips, until then). A row's place is its Trip Name read by tripName.ts readTripName, its three parts (stay.ts placeParts)
 * by the row's own place rule (ledger.ts rowPlaceInput) — tripPlaceOf. A new one-off's draft gets the three parts; a stop that stands keeps its own, and
 * a row that says another is said, LAST (placeStandsWords). A Trip Name not read, or a place refused, is said on the row, and the row placed with no place.
 *
 * VIA-01 (Alex, 2026-11-30) — BOOKED VIA: WHO WAS PAID, BESIDE THE BUSINESS. Two columns more are read when the sheet has them, never required — a sheet
 * without them pastes exactly as before: Booked Via, read as the Vendor is, and Booked Via Instagram Tag, read as the Instagram Tag is. Refused on their own
 * cells in the sheet's own words: a Booked Via on a row with no Vendor, a Booked Via that is the Vendor (the directory's name rule), and a Booked Via
 * Instagram Tag with no Booked Via. The booked via rides its vendor's ONE write (the plan-vendors POST takes both) — a new one-off's, and a stop's that
 * plans no vendor for the day; where the stop's vendor stands nothing of it is written, and the row's is said unless it is the one that stands
 * (viaNotWrittenWords). A booked via new to the book is added once a save, beside the new vendors (pasteSave.ts); its tag is set as the vendor's is — on
 * a vendor that carries none, one tag a vendor a paste, whichever cell gives it. LANDS names it (YOUR SHEET has no column for it).
 *
 * PLANWHY-01 (Alex, 2026-12-04) — WHY: WHY THE PLACE WAS PICKED. One column more is read when the sheet has it, never required — a sheet without it pastes
 * exactly as before: Why, one line, read by the plan-vendors route's own rule (planVendor.ts readPlanWhy). It is about the row's place: a Why on a row with
 * no Vendor is refused on its own cell, by name. In this file `why` is a refusal's reason, so the pasted cell is `whyPicked`. It sits on the stop's vendor
 * row: a new one-off's vendor write carries it, and so does a standing stop's that plans no vendor for the day. His answer in the session ("fill empty
 * WHYs"): where the stop's own vendor stands, is the row's Vendor and holds no why, the why is written on it — that vendor named again only to carry it,
 * as planned items are (whyOnStop). What stands is kept: the same why is quiet, another is said; so is a vendor that is not the row's, one planned every
 * time, and a charge's (a stop that takes no record hands this rule no vendor row). LANDS says a why a row sets (YOUR SHEET has no column for it).
 */
import { deriveAccountString } from '@/lib/accountString';
import { centsFromDecimalString, isIsoDay } from '@/lib/budget/days';
import { BLANK, formatCents } from '@/lib/budget/format';
import { minutesOf } from '@/lib/calendar/day';
import { renderCode } from '@/lib/coa/scheme';
import { SUB_CODES_USED_UP_WORDS, nextSubCode, subAccountNameKey } from '@/lib/coa/subAccounts';
import {
  BOOK_WORDS, PLANNED_WORD, VIA_NEEDS_VENDOR_WORDS, VIA_TAG_NEEDS_VIA_WORDS, WENT_WORD, WHY_NEEDS_VENDOR_WORDS, bookWordOf, budgetCellWords, cellWordsOf, expenseInput, headWordOf, lengthMinutesOf, oneOffRoutineName, recordInput, rowPlaceInput, spanDays,
  type BookWord, type ExpenseField, type ExpenseValues, type LedgerColumn, type LedgerCovers, type LedgerPlanRow, type LedgerRecording, type LedgerRecordingTaken, type LedgerSheetRow, type RecordField, type RecordInputResult,
} from '@/lib/operations/ledger';
import { LOCATION_WORDS, readLocationClass, type LocationClass } from '@/lib/operations/locationClass';
import { placeKey, placeParts, type PlaceParts } from '@/lib/operations/stay'; // ROWPLACE-01 (2026-11-30): a row's place, read from its Trip Name
import { readTripName } from '@/lib/operations/tripName';
import { VIA_IS_VENDOR_WORDS, instagramTagKey, instagramTagWords, readInstagramTag, readPlanWhy, readVendorName, vendorNameKey } from '@/lib/operations/planVendor';
import { ALL_DAY_CLOCK, clockWords } from '@/lib/operations/rruleHelpers';
import { CENTS_MAX, DONE_AT_SKEW_MS, NOTES_MAX, NOTE_MAX, NOT_RECORDED_WORDS, WHAT_MAX, holdsControl } from '@/lib/operations/stopRecord';
import { ROLE_SHORT_WORDS } from '@/lib/operations/stopRole';
import { csvMoney } from '@/lib/table/csv';
import { zonedToInstant } from '@/lib/time';

// ── 1 · THE COLUMNS ─────────────────────────────────────────────────────────

/** The sheet's columns this rule reads, by their own head words, in the order a row's cells are read. PLANWHY-01 (2026-12-04): seventeen — Why after Booked Via Instagram Tag, read when the sheet has it and never required (PASTE_REQUIRED_HEADS); sixteen until then. VIA-01 (2026-11-30): sixteen — Booked Via and Booked Via Instagram Tag after Instagram Tag, read when the sheet has them and never required (PASTE_REQUIRED_HEADS); fourteen until then. COALEVELS-01 (2026-11-27): fourteen — Location before Category, Notes after Items, Instagram Tag after Vendor; eleven until then. */
export const PASTE_READ_HEADS = ['Start Date', 'Start Time', 'End Time', 'Location', 'Category', 'Entity', 'Type', 'Items', 'Notes', 'What', 'Vendor', 'Instagram Tag', 'Booked Via', 'Booked Via Instagram Tag', 'Why', 'Total (USD)', 'Budget (USD)', 'Days'] as const; // RECWHAT-01 (2026-12-05): eighteen — What after Notes, read when the sheet has it and never required (PASTE_REQUIRED_HEADS); seventeen until then
export type PasteHead = (typeof PASTE_READ_HEADS)[number] | (typeof PASTE_BOOKING_HEADS)[number]; // SHEET-03 (2026-11-29): and a booking's three — a refusal names its cell
/** The head words a paste must carry — without them the first row is not the sheet's header row. */
export const PASTE_REQUIRED_HEADS: readonly PasteHead[] = ['Start Date', 'Category', 'Entity', 'Type', 'Vendor'];
/** The sheet's columns the app has no column for yet — named, and not read. COALEVELS-01 (2026-11-27): two — the Instagram Tag, the Location and the Notes are read now; five until then. */
export const PASTE_NO_COLUMN_HEADS = ['Currency', 'Total'] as const;
/** The sheet's columns the app works out itself, or that are a booking's — named, and not read. SHEET-03 (2026-11-29): two — End Date, Covers From and Covers To are read on a booking (PASTE_BOOKING_HEADS); five until then. SHEET-01 (2026-11-28): five — the Trip Name is read now (PASTE_TRIP_HEAD); six until then. */
export const PASTE_WORKED_OUT_HEADS = ['Daily Cost (USD)', 'Under/Over'] as const;
/** SHEET-03 (Alex, 2026-11-29): a BOOKING's own three columns — read on a row whose Days is more than 1 alone (readRow), each a day in the paste's own words for one; not read on any other row. */
export const PASTE_BOOKING_HEADS = ['End Date', 'Covers From', 'Covers To'] as const;
/** SHEET-01 (Alex, 2026-11-28): THE TRIP NAME — a KNOWN head: never "not one of the sheet's columns". ROWPLACE-01 (Alex, 2026-11-30): each row's cell is kept as typed (PasteTyped.trip) and is the row's place (tripPlaceOf) — read as the paste's trips (Paste.trips), and no row's cell read from it, until then. */
export const PASTE_TRIP_HEAD = 'Trip Name';

/** A cell as it is read: trimmed, its runs of spaces (a tab and a line break among them) each one space. */
const clean = (cell: string): string => cell.trim().replace(/\s+/g, ' ');
/** Two words are one when, cleaned, they are equal ignoring case — the vendor names' own rule (planVendor.ts vendorNameKey), for head words, books and kinds. */
const keyOf = (text: string): string => clean(text).toLowerCase();

/** The lines over the table: which of the pasted columns were not read, and why — and (SHEET-03) which are read on a booking alone. A line is said only when it names a column. */
export const noColumnWords = (heads: readonly string[]): string => `no column for these yet — not read: ${heads.join(', ')}`;
export const workedOutWords = (heads: readonly string[]): string => `worked out by the app, or a booking's — not read: ${heads.join(', ')}`;
export const unknownHeadWords = (heads: readonly string[]): string => `not one of the sheet's columns — not read: ${heads.join(', ')}`;
export const bookingHeadsWords = (heads: readonly string[]): string => `read on a booking alone (Days more than 1): ${heads.join(', ')}`; // SHEET-03 (Alex, 2026-11-29): said on its own line

// ── 2 · THE SPLIT ───────────────────────────────────────────────────────────

export const UNCLOSED_QUOTE_WORDS = 'a quoted cell is never closed — copy the rows from the sheet again';

export type PasteSplit = { readonly ok: true; readonly rows: readonly (readonly string[])[] } | { readonly ok: false; readonly words: string };

/**
 * Tab-separated text as a sheet copies it → its rows of cells. A row ends at a line break (CRLF, CR or LF), a cell at a tab.
 * A cell that OPENS with a double quote runs to its closing quote — tabs and line breaks kept, a doubled quote one quote; what
 * follows the closing quote, up to the next tab or line break, is kept after it. A quote inside an unquoted cell is itself. An
 * unclosed quote refuses the whole paste: nothing after it can be told apart.
 */
export function splitPaste(text: string): PasteSplit {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let i = 0;
  const endCell = (): void => { row.push(cell); cell = ''; };
  const endRow = (): void => { endCell(); rows.push(row); row = []; };
  while (i < text.length) {
    const ch = text[i];
    if (ch === '"' && cell === '') {
      // A quoted cell: to its closing quote.
      i += 1;
      let closed = false;
      while (i < text.length) {
        if (text[i] === '"') {
          if (text[i + 1] === '"') { cell += '"'; i += 2; continue; }
          closed = true;
          i += 1;
          break;
        }
        cell += text[i];
        i += 1;
      }
      if (!closed) return { ok: false, words: UNCLOSED_QUOTE_WORDS };
      // Whatever stands between the closing quote and the cell's end is kept as typed.
      while (i < text.length && text[i] !== '\t' && text[i] !== '\n' && text[i] !== '\r') { cell += text[i]; i += 1; }
      continue;
    }
    if (ch === '\t') { endCell(); i += 1; continue; }
    if (ch === '\r') { endRow(); i += text[i + 1] === '\n' ? 2 : 1; continue; }
    if (ch === '\n') { endRow(); i += 1; continue; }
    cell += ch;
    i += 1;
  }
  endRow();
  return { ok: true, rows };
}

// ── 3 · THE PASTE, READ ─────────────────────────────────────────────────────

export const NOTHING_PASTED_WORDS = 'nothing was pasted';
export const NO_ROW_WORDS = 'the header row was read, and no row under it';
export const headTwiceWords = (head: PasteHead | typeof PASTE_TRIP_HEAD): string => `the header row has "${head}" twice`; // SHEET-01 (2026-11-28): and the Trip Name, read now
export const headsMissingWords = (heads: readonly PasteHead[]): string => `the first row must be the sheet's header row — it has no ${heads.map((head) => `"${head}"`).join(', ')}`;

/** A cell's refusals, each said after its head word. */
export const blankCellWords = (head: PasteHead): string => `${head} is blank`;
export const dayTypedWords = (typed: string): string => `${JSON.stringify(typed)} is not a day (M/D/YY)`;
export const clockTypedWords = (typed: string): string => `${JSON.stringify(typed)} is not a time (10:00 AM)`;
export const ITEMS_CONTROL_WORDS = 'Items holds a control character';
export const ITEMS_LONG_WORDS = `Items is at most ${NOTE_MAX} characters on a row`;
/** COALEVELS-01 (2026-11-27): the Notes are read as the Items are — the record's own bound (stopRecord.ts NOTES_MAX). */
export const NOTES_CELL_CONTROL_WORDS = 'Notes holds a control character';
export const NOTES_CELL_LONG_WORDS = `Notes is at most ${NOTES_MAX} characters on a row`;
/** RECWHAT-01 (Alex, 2026-12-05): the What is read as the Notes are, after them — the record's own bound (stopRecord.ts WHAT_MAX). */
export const WHAT_CELL_CONTROL_WORDS = 'What holds a control character';
export const WHAT_CELL_LONG_WORDS = `What is at most ${WHAT_MAX} characters on a row`;
export const amountTypedWords = (typed: string): string => `${JSON.stringify(typed)} is not an amount in dollars ($12.50)`;
export const AMOUNT_MOST_WORDS = `an amount is at most ${CENTS_MAX} cents`;
export const daysTypedWords = (typed: string): string => `${JSON.stringify(typed)} is not a number of days`;
/** SHEET-03 (Alex, 2026-11-29): a booking's own refusals, each on its own cell — its Days the nights its Covers From and Covers To cover; its price its Total (USD); its Budget (USD) blank. */
export const bookingDaysWords = (days: number, nights: number): string => `Days ${days} is not Covers To less Covers From (${nights})`;
export const BOOKING_PRICE_WORDS = "a booking's price is its Total (USD) — blank here";
export const BOOKING_BUDGET_WORDS = "a booking's budget is its price, its Total (USD) — leave Budget (USD) blank";

/** A row's cells as he typed them — cleaned, '' for a blank one. What YOUR SHEET prints. COALEVELS-01 (2026-11-27): the Location, the tag (it keeps its @) and the notes among them. */
export interface PasteTyped {
  readonly date: string;
  readonly start: string;
  readonly end: string;
  readonly entity: string;
  readonly location: string;
  readonly category: string;
  readonly type: string;
  readonly vendor: string;
  readonly tag: string;
  /** VIA-01 (Alex, 2026-11-30): the Booked Via and its tag as typed — '' for a blank cell, or a paste with no such column. YOUR SHEET has no cell for them: LANDS names the booked via a row sets. */
  readonly via: string;
  readonly viaTag: string;
  /** PLANWHY-01 (Alex, 2026-12-04): the Why as typed — '' for a blank cell, or a paste with no such column. Named whyPicked: `why` is a refusal's reason in this file. YOUR SHEET has no cell for it: LANDS says a why a row sets. */
  readonly whyPicked: string;
  readonly items: string;
  readonly notes: string;
  /** RECWHAT-01 (Alex, 2026-12-05): the What as typed — '' for a blank cell, or a paste with no such column. YOUR SHEET has no cell for it (it stays eleven). */
  readonly what: string;
  readonly total: string;
  /** ROWPLACE-01 (Alex, 2026-11-30): the row's Trip Name as typed — '' for a blank cell, or a paste with no such column. The row's place is read from it (tripPlaceOf). */
  readonly trip: string;
}

/** SHEET-03 (Alex, 2026-11-29): A BOOKING's own cells, read on it alone — its End Date ('YYYY-MM-DD', or null: its Start Date) and the days it covers. */
export interface PasteBooking {
  readonly endDate: string | null;
  readonly covers: LedgerCovers;
}

/** A row's cells as they are read. A blank cell is null — never 0, never ''. */
export interface PasteCells {
  /** 'YYYY-MM-DD'. */
  readonly day: string;
  /** 'HH:MM', or none. */
  readonly start: string | null;
  readonly end: string | null;
  /** COALEVELS-01 (2026-11-27): the stop's Location as the one rule reads the cell (locationClass.ts readLocationClass), or none. */
  readonly location: LocationClass | null;
  readonly category: string;
  readonly entity: string;
  readonly type: string;
  readonly items: string | null;
  /** COALEVELS-01 (2026-11-27): the row's notes — its record's, when it makes one. */
  readonly notes: string | null;
  /** RECWHAT-01 (Alex, 2026-12-05): the row's what — what got done there — its record's, when it makes one, beside its notes. */
  readonly what: string | null;
  /** The name as the directory would keep it (planVendor.ts readVendorName), or none. */
  readonly vendor: string | null;
  /** COALEVELS-01 (2026-11-27): the vendor's Instagram tag as the directory would keep it — no @ (planVendor.ts readInstagramTag) — or none. */
  readonly tag: string | null;
  /** VIA-01 (Alex, 2026-11-30): the Booked Via as the directory would keep it (planVendor.ts readVendorName) — never on a row with no Vendor, never the Vendor's own name — or none; and its tag as the Instagram Tag is read — never with no Booked Via — or none. */
  readonly via: string | null;
  readonly viaTag: string | null;
  /** PLANWHY-01 (Alex, 2026-12-04): the Why as the plan-vendors route would keep it (planVendor.ts readPlanWhy) — one line, never on a row with no Vendor — or none. */
  readonly whyPicked: string | null;
  readonly totalCents: number | null;
  readonly budgetCents: number | null;
  readonly days: number | null;
  /** SHEET-03 (2026-11-29): a booking's own cells — its Days more than 1; null on any other row. */
  readonly booking: PasteBooking | null;
}

/**
 * A row of the paste, read. `number` is its line in the paste, the header being row 1. `read`: every cell read — a stop, or
 * a booking when its Days is more than 1. `blank`: a date with nothing on it — read, and placed nowhere. `refused`: the FIRST
 * cell that could not be read, by its head word.
 */
export type PasteRow =
  | { readonly kind: 'read'; readonly number: number; readonly typed: PasteTyped; readonly cells: PasteCells }
  | { readonly kind: 'blank'; readonly number: number; readonly typed: PasteTyped; readonly day: string }
  | { readonly kind: 'refused'; readonly number: number; readonly typed: PasteTyped; readonly head: PasteHead; readonly why: string };

export interface Paste {
  readonly rows: readonly PasteRow[];
  /** The pasted columns that were not read — the sheet's own head words for the two known lists, the cell as typed for any other. */
  readonly noColumn: readonly string[];
  readonly workedOut: readonly string[];
  readonly unknown: readonly string[];
  // ROWPLACE-01 (2026-11-30): `trips` stood here — the distinct Trip Name cells, the paste's trips; each row keeps its own now (PasteTyped.trip).
  /** SHEET-03 (Alex, 2026-11-29): a booking's own columns the header carries, by their head words — read on a booking alone. */
  readonly booking: readonly string[];
}

export type PasteRead = { readonly ok: true; readonly value: Paste } | { readonly ok: false; readonly words: string };

/** One cell, read: its value, or why it cannot be read. */
export type PasteCell<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly why: string };
const took = <T>(value: T): PasteCell<T> => ({ ok: true, value });
const not = <T>(why: string): PasteCell<T> => ({ ok: false, why });

const DAY_TYPED_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/;
const two = (n: number): string => String(n).padStart(2, '0');

/** Start Date: M/D/YY or M/D/YYYY and a real day — a two-digit year is 20YY — as 'YYYY-MM-DD'. */
export function readDayCell(typed: string): PasteCell<string> {
  return dayCellOf('Start Date', typed);
}
/** A day cell under its head word — SHEET-03 (2026-11-29): Start Date's rule, for a booking's three day cells too (End Date, Covers From, Covers To). */
function dayCellOf(head: PasteHead, typed: string): PasteCell<string> {
  const text = clean(typed);
  if (text === '') return not(blankCellWords(head));
  const m = DAY_TYPED_RE.exec(text);
  if (m === null) return not(dayTypedWords(text));
  const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const day = `${String(year).padStart(4, '0')}-${two(Number(m[1]))}-${two(Number(m[2]))}`;
  return isIsoDay(day) ? took(day) : not(dayTypedWords(text));
}

const CLOCK_12_RE = /^(\d{1,2}):(\d{2}) (AM|PM)$/i;
const CLOCK_24_RE = /^(\d{1,2}):(\d{2})$/;

/** Start Time, End Time: blank → none; 'H:MM AM' or 'H:MM PM' (1 to 12), or 'HH:MM' (0 to 23), as 'HH:MM'. */
export function readClockCell(typed: string): PasteCell<string | null> {
  const text = clean(typed);
  if (text === '') return took(null);
  const twelve = CLOCK_12_RE.exec(text);
  if (twelve !== null) {
    const hour = Number(twelve[1]);
    const minute = Number(twelve[2]);
    if (hour < 1 || hour > 12 || minute > 59) return not(clockTypedWords(text));
    const pm = twelve[3].toUpperCase() === 'PM';
    return took(`${two((hour % 12) + (pm ? 12 : 0))}:${two(minute)}`);
  }
  const whole = CLOCK_24_RE.exec(text);
  if (whole !== null) {
    const hour = Number(whole[1]);
    const minute = Number(whole[2]);
    if (hour > 23 || minute > 59) return not(clockTypedWords(text));
    return took(`${two(hour)}:${two(minute)}`);
  }
  return not(clockTypedWords(text));
}

const AMOUNT_TYPED_RE = /^\$?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/;

/** Total (USD), Budget (USD): blank → none; an optional $, digits with optional thousands commas, at most two decimals → cents, exactly. */
export function readAmountCell(typed: string): PasteCell<number | null> {
  const text = clean(typed);
  if (text === '') return took(null);
  const m = AMOUNT_TYPED_RE.exec(text);
  if (m === null) return not(amountTypedWords(text));
  const read = centsFromDecimalString(`${m[1].replace(/,/g, '')}${m[2] === undefined ? '' : `.${m[2]}`}`);
  // What the pattern above lets through has at most two decimals, so the one thing the cents rule can still refuse is an
  // amount past the safe range of cents — which is past the column's range too.
  if (!read.ok || read.cents > CENTS_MAX) return not(AMOUNT_MOST_WORDS);
  return took(read.cents);
}

/** Days: blank → none; a whole number, 1 or more. */
export function readDaysCell(typed: string): PasteCell<number | null> {
  const text = clean(typed);
  if (text === '') return took(null);
  if (!/^\d+$/.test(text)) return not(daysTypedWords(text));
  const days = Number(text);
  return Number.isSafeInteger(days) && days >= 1 ? took(days) : not(daysTypedWords(text));
}

/** One row's cells, read in the heads' order: the first that cannot be read is named and the row is placed nowhere. ROWPLACE-01 (2026-11-30): its Trip Name, cleaned, kept as typed. */
function readRow(number: number, cellOf: (head: PasteHead) => string, trip: string): PasteRow {
  const typed: PasteTyped = {
    date: clean(cellOf('Start Date')), start: clean(cellOf('Start Time')), end: clean(cellOf('End Time')), entity: clean(cellOf('Entity')), location: clean(cellOf('Location')),
    category: clean(cellOf('Category')), type: clean(cellOf('Type')), vendor: clean(cellOf('Vendor')), tag: clean(cellOf('Instagram Tag')), via: clean(cellOf('Booked Via')), viaTag: clean(cellOf('Booked Via Instagram Tag')), whyPicked: clean(cellOf('Why')), items: clean(cellOf('Items')), notes: clean(cellOf('Notes')), what: clean(cellOf('What')), total: clean(cellOf('Total (USD)')), trip: clean(trip),
  };
  const refused = (head: PasteHead, why: string): PasteRow => ({ kind: 'refused', number, typed, head, why });
  const day = readDayCell(typed.date);
  if (!day.ok) return refused('Start Date', day.why);
  // A date with nothing on it: a day, and no Category, Type, Vendor or Entity. Read — and placed nowhere; not a refusal.
  if (typed.category === '' && typed.type === '' && typed.vendor === '' && typed.entity === '') return { kind: 'blank', number, typed, day: day.value };
  const start = readClockCell(typed.start);
  if (!start.ok) return refused('Start Time', start.why);
  const end = readClockCell(typed.end);
  if (!end.ok) return refused('End Time', end.why);
  // COALEVELS-01 (2026-11-27): the Location, by its one rule — its key or its word in either case; a blank cell is none; a word that is neither refuses the row in that rule's words.
  const location = readLocationClass(typed.location);
  if (!location.ok) return refused('Location', location.words);
  if (typed.category === '') return refused('Category', blankCellWords('Category'));
  if (typed.entity === '') return refused('Entity', blankCellWords('Entity'));
  if (typed.type === '') return refused('Type', blankCellWords('Type'));
  if (holdsControl(typed.items)) return refused('Items', ITEMS_CONTROL_WORDS);
  if (typed.items.length > NOTE_MAX) return refused('Items', ITEMS_LONG_WORDS);
  // COALEVELS-01 (2026-11-27): the Notes, read as the Items are, after them.
  if (holdsControl(typed.notes)) return refused('Notes', NOTES_CELL_CONTROL_WORDS);
  if (typed.notes.length > NOTES_MAX) return refused('Notes', NOTES_CELL_LONG_WORDS);
  // RECWHAT-01 (2026-12-05): the What, read as the Notes are, after them.
  if (holdsControl(typed.what)) return refused('What', WHAT_CELL_CONTROL_WORDS);
  if (typed.what.length > WHAT_MAX) return refused('What', WHAT_CELL_LONG_WORDS);
  let vendor: string | null = null;
  if (typed.vendor !== '') {
    const name = readVendorName(typed.vendor);
    if (!name.ok) return refused('Vendor', name.message);
    vendor = name.name;
  }
  // COALEVELS-01 (2026-11-27): the tag, by the directory's own rule, after the vendor is read — a blank cell is none; what is no tag refuses the row in that rule's own message.
  const tag = readInstagramTag(typed.tag);
  if (!tag.ok) return refused('Instagram Tag', tag.message);
  // VIA-01 (Alex, 2026-11-30): THE BOOKED VIA, read as the Vendor is — a blank cell, or a sheet with no such column, is none. It needs the row's Vendor and is never that
  // Vendor (the directory's own name rule); its tag is read as the Instagram Tag is, and needs a Booked Via. Each refused on its own cell, in the sheet's own words.
  let via: string | null = null;
  if (typed.via !== '') {
    const name = readVendorName(typed.via);
    if (!name.ok) return refused('Booked Via', name.message);
    if (vendor === null) return refused('Booked Via', VIA_NEEDS_VENDOR_WORDS);
    if (vendorNameKey(name.name) === vendorNameKey(vendor)) return refused('Booked Via', VIA_IS_VENDOR_WORDS);
    via = name.name;
  }
  const viaTag = readInstagramTag(typed.viaTag);
  if (!viaTag.ok) return refused('Booked Via Instagram Tag', viaTag.message);
  if (viaTag.tag !== null && via === null) return refused('Booked Via Instagram Tag', VIA_TAG_NEEDS_VIA_WORDS);
  // PLANWHY-01 (Alex, 2026-12-04): THE WHY — why the place was picked: one line, read by the plan-vendors route's own rule (planVendor.ts readPlanWhy), refused in that rule's
  // words — a blank cell, or a sheet with no such column, is none. It is about the row's place: a Why on a row with no Vendor is refused on its own cell, as a Booked Via is.
  let whyPicked: string | null = null;
  if (typed.whyPicked !== '') {
    const read = readPlanWhy(typed.whyPicked);
    if (!read.ok) return refused('Why', read.message);
    if (vendor === null) return refused('Why', WHY_NEEDS_VENDOR_WORDS);
    if (typeof read.said !== 'string') throw new Error(`pasteRows: row ${number} holds a Why that is not blank, and it read as none — readPlanWhy keeps a text that says something`);
    whyPicked = read.said;
  }
  const total = readAmountCell(typed.total);
  if (!total.ok) return refused('Total (USD)', total.why);
  const budget = readAmountCell(cellOf('Budget (USD)'));
  if (!budget.ok) return refused('Budget (USD)', budget.why);
  const days = readDaysCell(cellOf('Days'));
  if (!days.ok) return refused('Days', days.why);
  // SHEET-03 (Alex, 2026-11-29): A BOOKING — its Days more than 1 — reads three cells more, on itself alone: its End Date (blank — its Start Date), its Covers From
  // and its Covers To, each a day in the paste's own words for one; its Days is the nights they cover (the sheet's DAYS, ledger.ts coversDaysOf); its price is
  // its Total (USD), so that cell holds one and its Budget (USD) stays blank. Each refusal names its own cell.
  let booking: PasteBooking | null = null;
  if (isBooking(days.value)) {
    let endDate: string | null = null;
    if (clean(cellOf('End Date')) !== '') {
      const endDay = dayCellOf('End Date', cellOf('End Date'));
      if (!endDay.ok) return refused('End Date', endDay.why);
      endDate = endDay.value;
    }
    const from = dayCellOf('Covers From', cellOf('Covers From'));
    if (!from.ok) return refused('Covers From', from.why);
    const to = dayCellOf('Covers To', cellOf('Covers To'));
    if (!to.ok) return refused('Covers To', to.why);
    const nights = spanDays(from.value, to.value) - 1;
    if (days.value !== nights) return refused('Days', bookingDaysWords(days.value, nights));
    if (total.value === null) return refused('Total (USD)', BOOKING_PRICE_WORDS);
    if (budget.value !== null) return refused('Budget (USD)', BOOKING_BUDGET_WORDS);
    booking = { endDate, covers: { from: from.value, to: to.value } };
  }
  return {
    kind: 'read', number, typed,
    cells: {
      day: day.value, start: start.value, end: end.value, location: location.value, category: typed.category, entity: typed.entity, type: typed.type,
      items: typed.items === '' ? null : typed.items, notes: typed.notes === '' ? null : typed.notes, what: typed.what === '' ? null : typed.what, vendor, tag: tag.tag, via, viaTag: viaTag.tag, whyPicked, totalCents: total.value, budgetCents: budget.value, days: days.value, booking,
    },
  };
}

/**
 * The paste, read. Rows with every cell blank are skipped; the first row left is the header, matched by the sheet's own head
 * words ignoring case and spacing. Refused whole, by name: an unclosed quote; nothing pasted; a read head word twice; a
 * required head missing; no row under the header. A row's number is its line in the paste, the header being row 1 — a blank
 * line under the header is skipped and still counted, so the numbers are the sheet's own.
 */
export function readPaste(text: string): PasteRead {
  const split = splitPaste(text);
  if (!split.ok) return { ok: false, words: split.words };
  const blank = (row: readonly string[]): boolean => row.every((cell) => clean(cell) === '');
  const headerAt = split.rows.findIndex((row) => !blank(row));
  if (headerAt < 0) return { ok: false, words: NOTHING_PASTED_WORDS };
  const header = split.rows[headerAt].map(keyOf);
  const at = new Map<PasteHead, number>();
  for (const head of [...PASTE_READ_HEADS, ...PASTE_BOOKING_HEADS]) { // SHEET-03 (2026-11-29): a booking's three columns found as the read ones are
    const found = header.flatMap((cell, i) => (cell === keyOf(head) ? [i] : []));
    if (found.length > 1) return { ok: false, words: headTwiceWords(head) };
    if (found.length === 1) at.set(head, found[0]);
  }
  // SHEET-01 (2026-11-28): the Trip Name's column, by its head word — ROWPLACE-01 (2026-11-30): each row's place (the paste's trips until then); twice is refused as a read head twice is.
  const tripAt = header.flatMap((cell, i) => (cell === keyOf(PASTE_TRIP_HEAD) ? [i] : []));
  if (tripAt.length > 1) return { ok: false, words: headTwiceWords(PASTE_TRIP_HEAD) };
  const missing = PASTE_REQUIRED_HEADS.filter((head) => !at.has(head));
  if (missing.length > 0) return { ok: false, words: headsMissingWords(missing) };
  // The columns not read, each named once: the sheet's own two lists by their head words, any other as it was typed.
  const read = new Set([...PASTE_READ_HEADS, ...PASTE_BOOKING_HEADS].map(keyOf)); // SHEET-03 (2026-11-29): a booking's three are read — never "not one of the sheet's columns"
  const named = (list: readonly string[]): string[] => list.filter((head) => header.includes(keyOf(head)));
  const known = new Set([...PASTE_NO_COLUMN_HEADS, ...PASTE_WORKED_OUT_HEADS, PASTE_TRIP_HEAD].map(keyOf));
  const unknown: string[] = [];
  for (const cell of split.rows[headerAt]) {
    const typed = clean(cell);
    if (typed === '' || read.has(keyOf(typed)) || known.has(keyOf(typed)) || unknown.some((seen) => keyOf(seen) === keyOf(typed))) continue;
    unknown.push(typed);
  }
  const rows: PasteRow[] = [];
  for (let i = headerAt + 1; i < split.rows.length; i += 1) {
    const cells = split.rows[i];
    if (blank(cells)) continue;
    const trip = tripAt.length === 1 && tripAt[0] < cells.length ? cells[tripAt[0]] : '';
    rows.push(readRow(i - headerAt + 1, (head) => {
      const column = at.get(head);
      // A read column the header does not carry is a blank cell on every row; a row shorter than the header ends in blank cells.
      return column === undefined || column >= cells.length ? '' : cells[column];
    }, trip));
  }
  if (rows.length === 0) return { ok: false, words: NO_ROW_WORDS };
  return { ok: true, value: { rows, noColumn: named(PASTE_NO_COLUMN_HEADS), workedOut: named(PASTE_WORKED_OUT_HEADS), unknown, booking: named(PASTE_BOOKING_HEADS) } }; // ROWPLACE-01 (2026-11-30): no `trips` — each row keeps its own Trip Name
}

/** The lines over the table for the columns not read — one for each list that names a column. SHEET-03 (2026-11-29): and, on its own line, a booking's three the header carries — read on a booking alone. */
export const notReadLines = (paste: Pick<Paste, 'noColumn' | 'workedOut' | 'unknown' | 'booking'>): string[] => [
  ...(paste.noColumn.length > 0 ? [noColumnWords(paste.noColumn)] : []),
  ...(paste.workedOut.length > 0 ? [workedOutWords(paste.workedOut)] : []),
  ...(paste.booking.length > 0 ? [bookingHeadsWords(paste.booking)] : []),
  ...(paste.unknown.length > 0 ? [unknownHeadWords(paste.unknown)] : []),
];

/** The days the paste's readable rows cover — its first and last — or null when no row was read. The time sheet is read for these. */
export function pasteSpanOf(paste: Pick<Paste, 'rows'>): { readonly from: string; readonly to: string } | null {
  const days = paste.rows.flatMap((row) => (row.kind === 'read' ? [row.cells.day] : row.kind === 'blank' ? [row.day] : [])).sort();
  return days.length === 0 ? null : { from: days[0], to: days[days.length - 1] };
}

// ── 4 · THE KINDS ───────────────────────────────────────────────────────────

/** Category › Type — how a kind prints. */
export const kindWords = (category: string, type: string): string => `${category} › ${type}`;

/** A kind of row: its Entity, Category and Type, compared ignoring case and spacing. */
export interface PasteKind {
  /** What a pick is kept under. */
  readonly key: string;
  /** As the first row of the kind typed them. COALEVELS-01 (2026-11-27): its Category too — the account a kind starts on is the one the chart names as it (namedPicksOf). */
  readonly entity: string;
  readonly category: string;
  /** Category › Type. */
  readonly words: string;
  /** Entity · Category › Type — the pick's label. */
  readonly label: string;
  /** How many rows of the paste are this kind's. */
  readonly rows: number;
}

/** A booking: its Days is more than 1 — read by its Days alone (readRow). SHEET-03 (2026-11-29): a one-off now — 'a booking, not a stop' until then. */
const isBooking = (days: number | null): days is number => days !== null && days > 1;
export const kindKeyOf = (cells: Pick<PasteCells, 'entity' | 'category' | 'type'>): string => JSON.stringify([keyOf(cells.entity), keyOf(cells.category), keyOf(cells.type)]);

/** The kinds of a paste: those of its rows that were read — not a blank date, not refused — in the paste's order, each with its count. SHEET-03 (2026-11-29): a booking's kind too — a booking is a one-off, its kind picked as any row's (its rows were skipped until then). */
export function pasteKindsOf(paste: Pick<Paste, 'rows'>): PasteKind[] {
  const kinds = new Map<string, PasteKind>();
  for (const row of paste.rows) {
    if (row.kind !== 'read') continue;
    const key = kindKeyOf(row.cells);
    const seen = kinds.get(key);
    const words = kindWords(row.cells.category, row.cells.type);
    kinds.set(key, seen === undefined ? { key, entity: row.cells.entity, category: row.cells.category, words, label: `${row.cells.entity} · ${words}`, rows: 1 } : { ...seen, rows: seen.rows + 1 });
  }
  return [...kinds.values()];
}

// ── 5 · THE BOOKS AND THEIR PLANS ───────────────────────────────────────────

/** One of the user's books, as the provider lists it. */
export interface PasteBook {
  readonly id: string;
  readonly name: string;
  readonly entityType: string;
}
/** A book the paste can name: one whose entity type has a word (ledger.ts BOOK_WORDS). */
export interface OfferedBook extends PasteBook {
  readonly word: BookWord;
}

/** The books offered: named by their WORD. A book whose type has no word is not offered. */
export const offeredBooksOf = (books: readonly PasteBook[]): OfferedBook[] =>
  books.filter((book) => Object.prototype.hasOwnProperty.call(BOOK_WORDS, book.entityType)).map((book) => ({ ...book, word: bookWordOf(book.entityType) }));

/** The book an Entity cell names: the one book whose word it is, ignoring case and spacing — or that there is none, or two. */
export type NamedBook = { readonly kind: 'one'; readonly book: OfferedBook } | { readonly kind: 'none' } | { readonly kind: 'two' };
export function bookNamed(entity: string, books: readonly PasteBook[]): NamedBook {
  const named = offeredBooksOf(books).filter((book) => keyOf(book.word) === keyOf(entity));
  return named.length === 1 ? { kind: 'one', book: named[0] } : named.length === 0 ? { kind: 'none' } : { kind: 'two' };
}

/** The entry of a sheet row in the answer's `recording` — the read refuses an answer that lacks one, so a row without it is the caller's error, thrown by name. */
function entryOf(row: LedgerSheetRow, recording: Readonly<Record<string, LedgerRecording>>): LedgerRecording {
  if (!Object.prototype.hasOwnProperty.call(recording, row.key)) throw new Error(`pasteRows: the time sheet's row ${JSON.stringify(row.key)} has no entry in recording`);
  return recording[row.key];
}

/** THE PLANS of a book: the names of the time sheet's rows of that book whose entry takes a record — each once, in the sheet's order. */
export function plansOf(word: BookWord, sheet: readonly LedgerSheetRow[], recording: Readonly<Record<string, LedgerRecording>>): string[] {
  const plans: string[] = [];
  for (const row of sheet) {
    if (row.book !== word || !entryOf(row, recording).takes || plans.includes(row.description)) continue;
    plans.push(row.description);
  }
  return plans;
}

/** An account of a book's chart, as the chart route lists it. COALEVELS-01 (2026-11-27): with its id — a sub-account names its account by it. */
export interface PasteAccount {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}
/** code — name: an account as the pick offers it. */
export const accountWords = (account: PasteAccount): string => `${account.code} — ${account.name}`;

export const CHART_NO_ACCOUNTS_WORDS = 'the chart came back without its accounts';
/** A book's chart, read from the chart route's answer: `{ accounts: [{ id, code, name }] }` — or that it is not one. Never an empty list for an answer that holds none. */
export function chartOf(answer: Readonly<Record<string, unknown>>): { readonly ok: true; readonly accounts: readonly PasteAccount[] } | { readonly ok: false; readonly words: string } {
  const listed = answer.accounts;
  if (!Array.isArray(listed)) return { ok: false, words: CHART_NO_ACCOUNTS_WORDS };
  const accounts: PasteAccount[] = [];
  for (const account of listed as readonly unknown[]) {
    if (typeof account !== 'object' || account === null) return { ok: false, words: CHART_NO_ACCOUNTS_WORDS };
    const { id, code, name } = account as { readonly id?: unknown; readonly code?: unknown; readonly name?: unknown };
    if (typeof id !== 'string' || typeof code !== 'string' || typeof name !== 'string') return { ok: false, words: CHART_NO_ACCOUNTS_WORDS };
    accounts.push({ id, code, name });
  }
  return { ok: true, accounts };
}

/** COALEVELS-01 (2026-11-27): a sub-account of a book's chart, as the sub-accounts route lists it — under its account, by that account's id. */
export interface PasteSubAccount {
  readonly accountId: string;
  readonly code: string;
  readonly name: string;
}
export const CHART_NO_SUB_ACCOUNTS_WORDS = 'the chart came back without its sub-accounts';
/** A book's sub-accounts, read from the sub-accounts route's answer: `{ subAccounts: [{ accountId, code, name }] }` — or that it is not one, as chartOf refuses. Never an empty list for an answer that holds none. */
export function subAccountsOf(answer: Readonly<Record<string, unknown>>): { readonly ok: true; readonly subAccounts: readonly PasteSubAccount[] } | { readonly ok: false; readonly words: string } {
  const listed = answer.subAccounts;
  if (!Array.isArray(listed)) return { ok: false, words: CHART_NO_SUB_ACCOUNTS_WORDS };
  const subAccounts: PasteSubAccount[] = [];
  for (const sub of listed as readonly unknown[]) {
    if (typeof sub !== 'object' || sub === null) return { ok: false, words: CHART_NO_SUB_ACCOUNTS_WORDS };
    const { accountId, code, name } = sub as { readonly accountId?: unknown; readonly code?: unknown; readonly name?: unknown };
    if (typeof accountId !== 'string' || typeof code !== 'string' || typeof name !== 'string') return { ok: false, words: CHART_NO_SUB_ACCOUNTS_WORDS };
    subAccounts.push({ accountId, code, name });
  }
  return { ok: true, subAccounts };
}
/** A read that failed, said with what it was for — never shown as an empty list. */
export const chartUnreadWords = (bookName: string, words: string): string => `the accounts of ${bookName} could not be read — ${words}`;
export const subAccountsUnreadWords = (bookName: string, words: string): string => `the sub-accounts of ${bookName} could not be read — ${words}`;
export const vendorsUnreadWords = (words: string): string => `the vendors could not be read — ${words}`;

/** One of the caller's vendors, as the directory lists it. COALEVELS-01 (2026-11-27): with the tag it carries — text, or null for none. */
export interface PasteVendor {
  readonly id: string;
  readonly vendor_name: string;
  readonly entity_id: string;
  readonly instagram_tag: string | null;
}

export const VENDORS_NO_LIST_WORDS = 'the list came back without its vendors';
/**
 * PASTE-02 (2026-11-27): the vendor directory's answer, read — `{ vendors: [{ id, vendor_name, entity_id, instagram_tag }] }` as the
 * caller's vendors, or that it is not one: an answer that holds no list, or an entry that lacks one of the four. Never an empty list
 * for an answer that holds none. (The leaf read the list through the Budget's hook until then.) COALEVELS-01 (2026-11-27): the tag is
 * read off each entry — text, or null; an entry without the key, or holding anything else there, is not the directory's answer.
 */
export function vendorsOf(answer: Readonly<Record<string, unknown>>): { readonly ok: true; readonly vendors: readonly PasteVendor[] } | { readonly ok: false; readonly words: string } {
  const listed = answer.vendors;
  if (!Array.isArray(listed)) return { ok: false, words: VENDORS_NO_LIST_WORDS };
  const vendors: PasteVendor[] = [];
  for (const vendor of listed as readonly unknown[]) {
    if (typeof vendor !== 'object' || vendor === null) return { ok: false, words: VENDORS_NO_LIST_WORDS };
    const { id, vendor_name, entity_id, instagram_tag } = vendor as { readonly id?: unknown; readonly vendor_name?: unknown; readonly entity_id?: unknown; readonly instagram_tag?: unknown };
    if (typeof id !== 'string' || typeof vendor_name !== 'string' || typeof entity_id !== 'string') return { ok: false, words: VENDORS_NO_LIST_WORDS };
    if (typeof instagram_tag !== 'string' && instagram_tag !== null) return { ok: false, words: VENDORS_NO_LIST_WORDS };
    vendors.push({ id, vendor_name, entity_id, instagram_tag });
  }
  return { ok: true, vendors };
}

// ── THE PICK ────────────────────────────────────────────────────────────────

/** Where he sends a kind: one of the book's plans, or a one-off under an account of the book. Nothing is picked for him. */
export type PastePick = { readonly kind: 'plan'; readonly plan: string } | { readonly kind: 'oneOff'; readonly code: string };

const PLAN_VALUE = 'plan:';
const ONE_OFF_VALUE = 'one-off:';
/** A pick as its select's value, and back. '' is no pick. A value that is neither is the caller's error, thrown by name. */
export const pickValueOf = (pick: PastePick | undefined): string => (pick === undefined ? '' : pick.kind === 'plan' ? `${PLAN_VALUE}${pick.plan}` : `${ONE_OFF_VALUE}${pick.code}`);
export function pickOfValue(value: string): PastePick | null {
  if (value === '') return null;
  if (value.startsWith(PLAN_VALUE)) return { kind: 'plan', plan: value.slice(PLAN_VALUE.length) };
  if (value.startsWith(ONE_OFF_VALUE)) return { kind: 'oneOff', code: value.slice(ONE_OFF_VALUE.length) };
  throw new Error(`pasteRows: ${JSON.stringify(value)} is not a pick — a plan, or a one-off under an account`);
}

/** What a kind's pick offers: its book's plans and its book's accounts — or nothing, when its Entity names no one book. */
export function pickOffersOf(kind: Pick<PasteKind, 'entity'>, context: Pick<PasteContext, 'books' | 'sheet' | 'recording' | 'charts'>): { readonly plans: readonly string[]; readonly accounts: readonly PasteAccount[] } | null {
  const named = bookNamed(kind.entity, context.books);
  if (named.kind !== 'one') return null;
  return { plans: plansOf(named.book.word, context.sheet, context.recording), accounts: chartFor(named.book, context.charts) };
}

/**
 * PASTE-02 (2026-11-27) — THE PICKS THAT STILL STAND. A pick is kept while the page is open, through a read and through closing
 * the box. After each read it is applied — and shown in its select — only while its kind is in the paste and what it names is
 * still offered (pickOffersOf): the plan among that book's plans, the account in that book's chart. A pick that no longer stands
 * is dropped here: never applied unseen.
 */
export function standingPicks(picks: Readonly<Record<string, PastePick>>, kinds: readonly Pick<PasteKind, 'key' | 'entity'>[], context: Pick<PasteContext, 'books' | 'sheet' | 'recording' | 'charts'>): Record<string, PastePick> {
  const standing: Record<string, PastePick> = {};
  for (const kind of kinds) {
    if (!Object.prototype.hasOwnProperty.call(picks, kind.key)) continue;
    const pick = picks[kind.key];
    const offers = pickOffersOf(kind, context);
    if (offers === null) continue;
    if (pick.kind === 'plan' ? offers.plans.includes(pick.plan) : offers.accounts.some((account) => account.code === pick.code)) standing[kind.key] = pick;
  }
  return standing;
}

/**
 * COALEVELS-01 (Alex, 2026-11-27) — A KIND STARTS ON THE ACCOUNT ITS CATEGORY NAMES. For each kind whose Entity names ONE book and
 * whose book's chart holds EXACTLY ONE account whose name is the kind's Category — compared as a sub-account's name is
 * (coa/subAccounts.ts subAccountNameKey) — a one-off under that account. No such account, or two: no pick. The leaf starts the picks
 * from these when a paste is read; a pick he makes replaces one.
 */
export function namedPicksOf(kinds: readonly Pick<PasteKind, 'key' | 'entity' | 'category'>[], context: Pick<PasteContext, 'books' | 'charts'>): Record<string, PastePick> {
  const named: Record<string, PastePick> = {};
  for (const kind of kinds) {
    const book = bookNamed(kind.entity, context.books);
    if (book.kind !== 'one') continue;
    const accounts = chartFor(book.book, context.charts).filter((account) => subAccountNameKey(account.name) === subAccountNameKey(kind.category));
    if (accounts.length === 1) named[kind.key] = { kind: 'oneOff', code: accounts[0].code };
  }
  return named;
}

/**
 * THE PICKS AS A READ STARTS THEM (COALEVELS-01): his own, every one kept — and, for each kind of the paste that has none still
 * standing (standingPicks), the one its Category names (namedPicksOf). A pick he makes afterwards replaces the one a read started.
 */
export function picksAtRead(picks: Readonly<Record<string, PastePick>>, kinds: readonly Pick<PasteKind, 'key' | 'entity' | 'category'>[], context: Pick<PasteContext, 'books' | 'sheet' | 'recording' | 'charts'>): Record<string, PastePick> {
  const standing = standingPicks(picks, kinds, context);
  const started: Record<string, PastePick> = { ...picks };
  for (const [key, pick] of Object.entries(namedPicksOf(kinds, context))) if (!Object.prototype.hasOwnProperty.call(standing, key)) started[key] = pick;
  return started;
}

// ── 6 · WHERE A ROW LANDS ───────────────────────────────────────────────────

/** What the page already holds, handed in: nothing here is read, and the clock and the zone are the caller's. */
export interface PasteContext {
  readonly books: readonly PasteBook[];
  /** The time sheet's rows for the days the paste covers, and each row's entry (ledgerReads.ts readLedger). */
  readonly sheet: readonly LedgerSheetRow[];
  readonly recording: Readonly<Record<string, LedgerRecording>>;
  /** Each offered book's chart, by the book's id. */
  readonly charts: Readonly<Record<string, readonly PasteAccount[]>>;
  /** COALEVELS-01 (2026-11-27): each offered book's sub-accounts, by the book's id — read beside its chart. */
  readonly subAccounts: Readonly<Record<string, readonly PasteSubAccount[]>>;
  readonly vendors: readonly PasteVendor[];
  /** The viewer's zone — a one-off's day and time are in it ("+ expense"'s own rule). */
  readonly zone: string;
  readonly now: Date;
}

/** A book's chart as it was read — a book whose chart was not read is the caller's error, thrown by name. */
function chartFor(book: OfferedBook, charts: PasteContext['charts']): readonly PasteAccount[] {
  if (!Object.prototype.hasOwnProperty.call(charts, book.id)) throw new Error(`pasteRows: the chart of the book ${JSON.stringify(book.name)} was not read`);
  return charts[book.id];
}
/** A book's sub-accounts as they were read — a book whose sub-accounts were not read is the caller's error, thrown by name. */
function subAccountsFor(book: OfferedBook, subAccounts: PasteContext['subAccounts']): readonly PasteSubAccount[] {
  if (!Object.prototype.hasOwnProperty.call(subAccounts, book.id)) throw new Error(`pasteRows: the sub-accounts of the book ${JSON.stringify(book.name)} were not read`);
  return subAccounts[book.id];
}

/** SHEET-03 (Alex, 2026-11-29): a booking is a one-off — a kind picked as a plan refuses it. (BOOKING_WORDS — 'a booking (its Days is more than 1) — bookings are not rows of the time sheet yet' — set every booking aside until then; retired.) */
export const BOOKING_PLAN_WORDS = 'a booking is a one-off — pick an account for its kind';
/** SHEET-03: a booking already on the sheet keeps its days and its price — each said where the row says another. */
export const bookingCoversStandWords = (standing: LedgerCovers | null): string => `Covers From, Covers To — not written: this stop already stands ${standing === null ? 'covering no days' : `covering ${standing.from} to ${standing.to}`} — the paste does not change the days a booking covers`;
export const bookingPriceStandsWords = (standing: number | null): string => `Total (USD) — not written as its price: this stop already stands ${standing === null ? 'with no budget' : `at ${formatCents(standing)}`} — the paste does not change a price`;
export const BLANK_DATE_WORDS = 'a date with nothing on it';
export const noBookWords = (typed: string, words: readonly string[]): string => `no book is called ${JSON.stringify(typed)} — the books here: ${words.join(', ')}`;
export const twoBooksWords = (typed: string): string => `two books are called ${JSON.stringify(typed)} — the paste cannot tell them apart`;
export const pickWaitingWords = (kind: string): string => `pick where ${kind} goes — a plan, or a one-off under an account`;
export const noStopWords = (plan: string): string => `the plan ${JSON.stringify(plan)} has no stop on this day`;
export const manyStopsWords = (plan: string): string => `the plan ${JSON.stringify(plan)} has more than one stop on this day — the paste cannot tell which`;
export const stopTakenWords = (row: number, plan: string): string => `row ${row} of the paste is already on this day's stop of ${JSON.stringify(plan)} — a second one needs its own Start Time and a one-off`;
export const noAccountWords = (code: string): string => `the book's chart has no account ${JSON.stringify(code)}`;
/** PASTE-03 (Alex, 2026-11-28): a row with NO Start Time is a charge on its date — 'a one-off needs a Start Time' (ONE_OFF_NO_START_WORDS) refused it until then. What a charge takes no box for, said; and the two rows that would be one new charge. */
export const CHARGE_TOTAL_WORDS = 'Total (USD) — not written: the row has no Start Time, so it is a charge on its date — and a charge on a date takes no record';
export const CHARGE_NOTES_WORDS = 'Notes — not written: the row has no Start Time, so it is a charge on its date — notes sit on a record';
/** RECWHAT-01 (Alex, 2026-12-05): a row's What is a record's, as its Notes are — where they are said and not written, it is said the same way, by its own head word. */
export const CHARGE_WHAT_WORDS = 'What — not written: the row has no Start Time, so it is a charge on its date — what got done sits on a record';
export const END_NO_START_WORDS = 'End Time — not written: the row has no Start Time';
export const ITEMS_CHARGE_STANDS_WORDS = 'Items — not written: this charge already stands with its vendor';
export const chargeTwiceWords = (row: number, name: string): string => `row ${row} of the paste is already a new charge named ${JSON.stringify(name)} on this day — a second one needs a Start Time`;
export const ONE_OFF_ZERO_BUDGET_WORDS = 'a Budget (USD) of 0 is not a budget — leave the cell blank for a stop with no budget, or type one above 0'; // PASTE-03 (2026-11-28): a row whose Budget (USD) is blank is placed, its budget none — 'a one-off needs a Budget (USD) above 0' (ONE_OFF_NO_BUDGET_WORDS) refused it until then
/** PASTE-02 (2026-11-27): one stop of the row's own name at its day and time takes the row; more than one cannot be told apart. ('already on the time sheet — …' refused the row until then.) */
export const manyNamedWords = (name: string): string => `more than one stop named ${JSON.stringify(name)} stands at this day and time — the paste cannot tell which`;
/** PASTE-02b (2026-11-27): a second row of the paste that would be the same new one-off — one name, day and Start Time. The routines hold one name a user, so only the first could be written. */
export const oneOffTwiceWords = (row: number, name: string): string => `row ${row} of the paste is already a new one-off named ${JSON.stringify(name)} at this day and Start Time — a second one needs its own Start Time`;

/** What is typed on a row and not written, each said by its head word. COALEVELS-01 (2026-11-27): a record that stands is said of the row's Notes too. RECWHAT-01 (2026-12-05): and of its What. */
export const RECORDED_NOT_WRITTEN_WORDS = 'Total (USD), Items, Notes, What — not written: this stop is already recorded — the paste does not write over a record';
export const vendorNotWrittenWords = (standing: string): string => `Vendor — not written: this stop already has the vendor ${JSON.stringify(standing)} — the paste does not change a vendor`;
export const TOTAL_AHEAD_WORDS = 'Total (USD) — not written: the stop is still ahead';
/** COALEVELS-01 (2026-11-27): the Notes are a record's — a row that makes none says so. */
export const NOTES_AHEAD_WORDS = 'Notes — not written: the stop is still ahead — notes sit on its record';
export const NOTES_NO_TOTAL_WORDS = 'Notes — not written: the row holds no Total (USD), so no record is made';
/** RECWHAT-01 (2026-12-05): the What, said as the Notes are. */
export const WHAT_AHEAD_WORDS = 'What — not written: the stop is still ahead — what got done sits on its record';
export const WHAT_NO_TOTAL_WORDS = 'What — not written: the row holds no Total (USD), so no record is made';
/**
 * COALEVELS-01 (2026-11-27): THE ITEMS OF A ROW THAT MAKES NO RECORD ARE THE STOP'S PLANNED ITEMS — on the stop's vendor for that day.
 * Where they cannot be written, why. ('Items — not written: the stop is still ahead…' and '…the row holds no Total (USD)…' until then:
 * the Items were dropped.)
 */
export const ITEMS_NO_VENDOR_WORDS = "Items — not written: this row makes no record, so its Items are planned items — and planned items sit with the stop's vendor for the day: the stop has none, and the row names none";
export const ITEMS_EVERY_TIME_WORDS = "Items — not written: this stop's vendor is planned every time — planned items for one day sit with a vendor for that day";
export const ITEMS_OTHER_VENDOR_WORDS = "Items — not written: they are planned with the row's Vendor, which is not written";
export const itemsStandWords = (standing: string): string => `Items — not written: this stop already plans ${JSON.stringify(standing)} — the paste does not change planned items`;
/** COALEVELS-01 (2026-11-27): THE TAG is its vendor's — set where the vendor carries none, and never written over. */
export const TAG_NO_VENDOR_WORDS = 'Instagram Tag — not written: the row names no Vendor';
export const TAG_VENDOR_NOT_ADDED_WORDS = 'Instagram Tag — not written: its Vendor is new to the book, and this row does not add it';
export const tagStandsWords = (vendor: string, standing: string): string => `Instagram Tag — not written: ${JSON.stringify(vendor)} already carries ${instagramTagWords(standing)} — the paste does not change a tag`;
export const tagTakenWords = (row: number, tag: string): string => `Instagram Tag — not written: row ${row} of the paste gives this vendor ${instagramTagWords(tag)}`;
/** VIA-01 (Alex, 2026-11-30): THE BOOKED VIA rides its vendor's one write — on a stop whose vendor stands it is not written, and said unless it is the one that stands; ITS TAG is the booked via's, set as the vendor's is, in its own cell's words. */
export const viaNotWrittenWords = (vendor: string, standing: string | null): string => `Booked Via — not written: this stop already has the vendor ${JSON.stringify(vendor)}, ${standing === null ? 'with no booked via' : `booked via ${JSON.stringify(standing)}`} — the paste does not change a vendor`;
export const VIA_TAG_VIA_NOT_ADDED_WORDS = 'Booked Via Instagram Tag — not written: its Booked Via is new to the book, and this row does not add it';
export const viaTagStandsWords = (via: string, standing: string): string => `Booked Via Instagram Tag — not written: ${JSON.stringify(via)} already carries ${instagramTagWords(standing)} — the paste does not change a tag`;
export const viaTagTakenWords = (row: number, tag: string): string => `Booked Via Instagram Tag — not written: row ${row} of the paste gives this vendor ${instagramTagWords(tag)}`;
/**
 * PLANWHY-01 (Alex, 2026-12-04 — his answer in the session: "fill empty WHYs"): THE WHY of a row sits on its stop's vendor row for that day. On a stop that stands it is written
 * only where that stop holds none, and never over one. Where it is not written, why — each in its own words.
 */
export const whyStandsWords = (standing: string): string => `Why — not written: this stop already says ${JSON.stringify(standing)} — the paste does not change a why`;
export const WHY_OTHER_VENDOR_WORDS = "Why — not written: it is about the row's Vendor, which is not written";
export const WHY_EVERY_TIME_WORDS = "Why — not written: this stop's vendor is planned every time — a why for one day sits with a vendor for that day";
export const WHY_CHARGE_STANDS_WORDS = "Why — not written: this charge already stands with its vendor — the paste writes a charge's why only with its vendor";
/** VIA-01 (2026-11-30): a tag's sentences, by the cell it is typed in — the Vendor's Instagram Tag (the three above) or the Booked Via's. */
interface TagWords {
  readonly notAdded: string;
  readonly stands: (vendor: string, standing: string) => string;
  readonly taken: (row: number, tag: string) => string;
}
const TAG_WORDS: TagWords = { notAdded: TAG_VENDOR_NOT_ADDED_WORDS, stands: tagStandsWords, taken: tagTakenWords };
const VIA_TAG_WORDS: TagWords = { notAdded: VIA_TAG_VIA_NOT_ADDED_WORDS, stands: viaTagStandsWords, taken: viaTagTakenWords };
/** COALEVELS-01 (2026-11-27): THE LOCATION of a stop that stands is its plan's — a row that says another is said. */
export const locationStandsWords = (standing: LocationClass | null): string => `Location — not written: this stop already stands as ${standing === null ? 'no Location' : LOCATION_WORDS[standing]} — the paste does not change a plan`;
/** ROWPLACE-01 (Alex, 2026-11-30): a row's Trip Name not read, or its place refused — said on the row, which is placed with no place. */
export const tripNotWrittenWords = (why: string): string => `${PASTE_TRIP_HEAD} — not written: ${why}`;
/** ROWPLACE-01: THE PLACE of a stop that stands is its own — a row that says another is said, as the Location's is (locationStandsWords' shape). */
export const placeStandsWords = (standing: PlaceParts | null): string => `${PASTE_TRIP_HEAD} — not written: this stop already stands at ${standing === null ? 'no place' : [standing.city, standing.region, standing.country].filter((part): part is string => part !== null).join(', ')} — the paste does not change a place`;
/** PASTE-02 (2026-11-27): the End Time of a one-off — a new one whose End Time is its Start Time has no minutes to write; one that already stands keeps its own end. */
export const END_IS_START_WORDS = 'End Time — not written: it is the Start Time';
export const END_STANDS_WORDS = 'End Time — not written: this stop already stands, with its own end';

/**
 * THE VENDOR of a placed row: none; the book's own, by the directory's own name rule; or new to the book. COALEVELS-01 (2026-11-27): or
 * STANDING — the vendor a stop already has for the day, named again only to carry the row's planned items: nothing of the vendor is written.
 */
export type PastedVendor =
  | { readonly kind: 'none' }
  | { readonly kind: 'own'; readonly id: string; readonly name: string }
  | { readonly kind: 'new'; readonly name: string }
  | { readonly kind: 'standing'; readonly id: string; readonly name: string };

/** VIA-01 (Alex, 2026-11-30): THE BOOKED VIA of a placed row — a name read on the row, as its vendor's is (pastedVendorOf's three: none, the book's own, new to the book), written with that vendor in its one write or not at all. */
export type PastedVia = ReturnType<typeof pastedVendorOf>;

/** COALEVELS-01 (2026-11-27): THE TAG a placed row sets — the handle as the directory keeps it, and the vendor it is set on: the book's own by its id, or null for the vendor THIS row adds (the add answers its id). */
export interface PastedTag {
  readonly vendorId: string | null;
  readonly tag: string;
}

/** WHAT HAPPENED at a placed row's stop that has no record: recorded went with this row's amount, items and notes · planned, still ahead · no record is made. */
export type PastedOutcome =
  | { readonly kind: 'went'; readonly cents: number; readonly items: string | null; readonly notes: string | null; readonly what: string | null }
  | { readonly kind: 'planned' }
  | { readonly kind: 'not recorded' };
/** …or, on a stop that stands, the stop's own record stands. A new one-off is a new stop: it has no record to stand. */
export type PastedHappened = PastedOutcome | { readonly kind: 'recorded' };

/**
 * PASTE-02 (2026-11-27): the stops POST's body as the record form's rule reads it (ledger.ts recordInput) — typed from that rule's
 * result: neither this file nor pasteSave.ts reads the one writer's file.
 */
export type PasteRecordBody = Extract<RecordInputResult, { readonly ok: true }>['body'];

/** Where a row lands — one placement a row. COALEVELS-01 (2026-11-27): a placed row says the tag it sets and the planned items it writes — each or null — and a new one-off its Location. VIA-01 (2026-11-30): and its booked via (none on a stop whose vendor stands) and the tag it sets on it, or null. PLANWHY-01 (2026-12-04): and the why it writes on its stop's vendor row (`whyPicked`), or null. */
export type PastePlacement =
  | { readonly kind: 'refused'; readonly head: PasteHead; readonly why: string }
  | { readonly kind: 'blank' }
  | { readonly kind: 'pick'; readonly words: string }
  | {
    /** ON A STOP THAT STANDS. `standing` false: the day's stop of the plan picked, `plan` that plan's name. `standing` true (PASTE-02): a kind picked a one-off whose stop — its own name, at its day and Start Time — already stood on the time sheet; `plan` is that stop's name. */
    readonly kind: 'plan'; readonly book: OfferedBook; readonly plan: string; readonly standing: boolean;
    readonly stop: LedgerSheetRow; readonly instant: string; readonly vendor: PastedVendor; readonly via: PastedVia; readonly tag: PastedTag | null; readonly viaTag: PastedTag | null; readonly items: string | null; readonly whyPicked: string | null; readonly happened: PastedHappened;
    /** PASTE-02: the record the save sends when this row is recorded went — the record form's own body, done at the stop's planned instant; null when no record is written. */
    readonly record: PasteRecordBody | null;
    readonly notWritten: readonly string[];
  }
  | {
    /** A NEW ONE-OFF. */
    readonly kind: 'oneOff'; readonly book: OfferedBook; readonly account: PasteAccount;
    /** PASTE-02: what "+ expense"'s own rule read for this stop (ledger.ts expenseInput) — the bodies the save sends are built from it. */
    readonly values: ExpenseValues;
    /** The new stop's own facts: its Start Time ('HH:MM' — or null: no Start Time, a charge on its date, PASTE-03); its End Time, when its minutes are written (PASTE-02), and those minutes; its name and its instant, the values' own; its Budget (USD) — above 0, or null: a stop with no budget (PASTE-03, 2026-11-28) — a booking's, its price: its Total (USD) (SHEET-03, 2026-11-29); its Location, the values' own (COALEVELS-01). */
    readonly start: string | null; readonly end: string | null; readonly minutes: number | null; readonly name: string; readonly budgetCents: number | null; readonly location: LocationClass | null;
    readonly instant: string; readonly vendor: PastedVendor; readonly via: PastedVia; readonly tag: PastedTag | null; readonly viaTag: PastedTag | null; readonly items: string | null; readonly whyPicked: string | null; readonly happened: PastedOutcome; readonly notWritten: readonly string[];
  };

/** The vendor of a placed row: none typed → none; the book's own when the names are one (vendorNameKey) → that vendor; else new. Another book's vendor of the same name is not this book's. */
export function pastedVendorOf(name: string | null, book: Pick<OfferedBook, 'id'>, vendors: readonly PasteVendor[]): Exclude<PastedVendor, { readonly kind: 'standing' }> { // VIA-01 (2026-11-30): its three kinds — never standing, the stop's own
  if (name === null) return { kind: 'none' };
  const own = vendors.find((vendor) => vendor.entity_id === book.id && vendorNameKey(vendor.vendor_name) === vendorNameKey(name));
  return own === undefined ? { kind: 'new', name } : { kind: 'own', id: own.id, name: own.vendor_name };
}

/**
 * What happened at a stop that has no record, against the clock handed in: later than it plus DONE_AT_SKEW_MS — the stops
 * rule's own test for a done time — the stop is PLANNED, and the row's Total (USD) and its Notes, if typed, are each said as not
 * written. Else, with a Total (USD), it is RECORDED WENT — its Items and its Notes are the record's. Else NOT RECORDED, and its
 * Notes, if typed, are said. Never a guess. COALEVELS-01 (2026-11-27): it says nothing of the Items of a row that makes no record
 * — they are the stop's planned items, placed below. SHEET-03 (2026-11-29): `priced` — the row is a new booking, its Total (USD) written as its price (its BUDGET):
 * a stop still ahead does not say it as not written.
 */
function happenedAt(instant: string, cells: PasteCells, now: Date, priced: boolean): { readonly happened: PastedOutcome; readonly notWritten: readonly string[] } {
  const at = Date.parse(instant);
  if (!Number.isFinite(at)) throw new Error(`pasteRows: ${JSON.stringify(instant)} is no instant — a stop's time is ISO text`);
  if (at > now.getTime() + DONE_AT_SKEW_MS) {
    return { happened: { kind: 'planned' }, notWritten: [...(cells.totalCents === null || priced ? [] : [TOTAL_AHEAD_WORDS]), ...(cells.notes === null ? [] : [NOTES_AHEAD_WORDS]), ...(cells.what === null ? [] : [WHAT_AHEAD_WORDS])] };
  }
  if (cells.totalCents !== null) return { happened: { kind: 'went', cents: cells.totalCents, items: cells.items, notes: cells.notes, what: cells.what }, notWritten: [] };
  return { happened: { kind: 'not recorded' }, notWritten: [...(cells.notes === null ? [] : [NOTES_NO_TOTAL_WORDS]), ...(cells.what === null ? [] : [WHAT_NO_TOTAL_WORDS])] };
}

/**
 * PASTE-03 (Alex, 2026-11-28): WHAT HAPPENED AT A CHARGE ON A DATE — a row with no Start Time (rulings 2.3, 2.4). Planned while its instant is
 * ahead of the clock by the stops rule's own test (DONE_AT_SKEW_MS), else not recorded — NEVER went: a charge takes no record (the stops route
 * refuses one on an all-day line). Its Total (USD) and its Notes, if typed, are each said — SHEET-03 (2026-11-29): but a new booking's Total (USD), `priced`: it is
 * written, as its price.
 */
function chargeHappened(instant: string, cells: PasteCells, now: Date, priced: boolean): { readonly happened: PastedOutcome; readonly notWritten: readonly string[] } {
  const at = Date.parse(instant);
  if (!Number.isFinite(at)) throw new Error(`pasteRows: ${JSON.stringify(instant)} is no instant — a charge's day is ISO text`);
  const said = [...(cells.totalCents === null || priced ? [] : [CHARGE_TOTAL_WORDS]), ...(cells.notes === null ? [] : [CHARGE_NOTES_WORDS]), ...(cells.what === null ? [] : [CHARGE_WHAT_WORDS])];
  return { happened: at > now.getTime() + DONE_AT_SKEW_MS ? { kind: 'planned' } : { kind: 'not recorded' }, notWritten: said };
}

/** ROWPLACE-01 (Alex, 2026-11-30): a row's place — read, or none: a blank Trip Name, said nothing; a name not read, or a place refused, said (tripNotWrittenWords). */
export interface TripPlace {
  readonly place: string | null;
  readonly said: readonly string[];
}
/**
 * ROWPLACE-01 (Alex, 2026-11-30): A ROW'S PLACE IS ITS TRIP NAME — read by tripName.ts readTripName (its place by the one place rule, and its dates, which
 * are not kept), its three parts (stay.ts placeParts) by the row's own place rule (ledger.ts rowPlaceInput). A blank Trip Name is no place, and nothing
 * is said. A name not read, or a place that rule refuses, is said on the row — in the reader's words — and the row is placed with no place.
 */
export function tripPlaceOf(typed: string): TripPlace {
  if (typed === '') return { place: null, said: [] };
  const read = readTripName(typed);
  if (!read.ok) return { place: null, said: [tripNotWrittenWords(read.why)] };
  const parts = placeParts(read.place);
  const row = rowPlaceInput({ city: parts.city, region: parts.region ?? '', country: parts.country ?? '' });
  if (row.kind === 'refused') return { place: null, said: [tripNotWrittenWords(row.message)] };
  if (row.kind === 'none') throw new Error(`pasteRows: the Trip Name ${JSON.stringify(typed)} reads the place ${JSON.stringify(read.place)}, and its parts read none`);
  return { place: row.place, said: [] };
}
/** ROWPLACE-01: a place's part as compared — stay.ts placeKey; none only beside none. */
const partKey = (part: string | null): string | null => (part === null ? null : placeKey(part));
/** ROWPLACE-01: two places are one when every part is (partKey); a stop with no place is not the row's place. */
const samePlace = (row: PlaceParts, stop: PlaceParts | null): boolean => stop !== null && partKey(row.city) === partKey(stop.city) && partKey(row.region) === partKey(stop.region) && partKey(row.country) === partKey(stop.country);

/** The record form's boxes the paste fills, each under the sheet column it is filled from. It fills no stars and no minutes. COALEVELS-01 (2026-11-27): the NOTES box is filled from the Notes column — the paste filled none until it read one. */
const RECORD_HEADS: Readonly<Record<Exclude<RecordField, 'stars' | 'minutes'>, PasteHead>> = { went: 'Start Date', actual: 'Total (USD)', note: 'Items', notes: 'Notes', what: 'What' }; // RECWHAT-01 (2026-12-05) (2/2): the WHAT box under the What column — filled from the row's cell, as NOTES' is; under no column in (1/2)
/** "+ expense"'s boxes the paste fills, each under the sheet column it is filled from. It fills no stars. COALEVELS-01 (2026-11-27): the LOCATION box is filled from the Location column. */
const EXPENSE_HEADS: Readonly<Record<Exclude<ExpenseField, 'stars' | 'endDate' | 'recurring' | 'frequency' | 'coversFrom' | 'coversTo' | 'city' | 'region' | 'country'>, PasteHead>> = { // RECWHAT-01 (2026-12-05) (2/2): WHAT's box under the What column, as NOTES' is — handed blank, as NOTES' is; under no column in (1/2) · ROWPLACE-01 (2026-11-30): CITY · REGION · COUNTRY under no column — the row's place is read from its Trip Name first (tripPlaceOf)
  day: 'Start Date', time: 'Start Time', name: 'Type', amount: 'Budget (USD)', coa: 'Category', book: 'Entity', location: 'Location', vendor: 'Vendor', actual: 'Total (USD)', note: 'Items',
  end: 'End Time', tag: 'Instagram Tag', via: 'Booked Via', viaTag: 'Booked Via Instagram Tag', why: 'Why', notes: 'Notes', what: 'What', // PLANWHY-01 (2026-12-04): WHY's box under the Why column — the paste fills it from the row's cell · VIA-01 (2026-11-30): the booked via's two boxes, each under its own column — the paste hands its tag blank (set LAST, as the vendor's) · SHEET-01 (2026-11-28): the rule's three new boxes the paste could fill, each under its own column — it hands them blank; LOGGED MIN it never fills, as STARS
};
/** A refusal of the record form's rule, in its own words, under the column its box was filled from. A box the paste never fills is this file's error, thrown by name. */
function refusedByRecord(field: RecordField, message: string): PastePlacement {
  if (field === 'stars' || field === 'minutes') throw new Error(`pasteRows: the record's rule refused ${field}, which the paste never fills — ${message}`); // RECWHAT-01 (2026-12-05) (2/2): WHAT is filled now — under the What column (RECORD_HEADS); named here in (1/2)
  return { kind: 'refused', head: RECORD_HEADS[field], why: message };
}
/** SHEET-03 (Alex, 2026-11-29): a booking's boxes the paste fills from its own cells — its BUDGET from its Total (USD), its END DATE and its COVERS from its three. */
const BOOKING_EXPENSE_HEADS: Readonly<Record<'amount' | 'endDate' | 'coversFrom' | 'coversTo', PasteHead>> = { amount: 'Total (USD)', endDate: 'End Date', coversFrom: 'Covers From', coversTo: 'Covers To' };
/** A refusal of "+ expense"'s rule, in the form's own words, under the column its box was filled from — a booking's own four under its own cells (SHEET-03). */
function refusedByExpense(field: ExpenseField, message: string, booking: boolean): PastePlacement {
  if (booking && (field === 'amount' || field === 'endDate' || field === 'coversFrom' || field === 'coversTo')) return { kind: 'refused', head: BOOKING_EXPENSE_HEADS[field], why: message };
  if (field === 'city' || field === 'region' || field === 'country') throw new Error(`pasteRows: "+ expense"'s rule refused ${field} of a place the row's own place rule had read (tripPlaceOf) — ${message}`); // ROWPLACE-01 (2026-11-30)
  if (field === 'stars' || field === 'endDate' || field === 'recurring' || field === 'frequency' || field === 'coversFrom' || field === 'coversTo') throw new Error(`pasteRows: "+ expense"'s rule refused ${field}, which the paste never fills — ${message}`); // RECWHAT-01 (2026-12-05) (2/2): WHAT is under the What column now (EXPENSE_HEADS); named here in (1/2) · SHEET-01 (2026-11-28): LOGGED MIN too — SHEET-02 (2026-11-29): it left the rule with its column; END DATE (PART 2), handed blank; RECURRING one-time and FREQUENCY blank (PART 3)
  return { kind: 'refused', head: EXPENSE_HEADS[field], why: message };
}

const DAY_MINUTES = 24 * 60;
/** A row's clock ('HH:MM', as readClockCell reads one) as minutes past midnight (calendar/day.ts minutesOf); a text that is no clock is this file's error, thrown by name. */
const clockMinutes = (clock: string): number => {
  const minutes = minutesOf(clock);
  if (minutes === null) throw new Error(`pasteRows: ${JSON.stringify(clock)} is not a clock — a row's time is HH:MM`);
  return minutes;
};

/**
 * WHERE EVERY ROW LANDS — one placement a row, in the paste's order, decided in this order and nothing guessed:
 *   a. its unread cell → refused, that cell named;       b. a date with nothing on it → blank;
 *   c. (SHEET-03: a booking is placed as any row);        d. no book, or two, carry its Entity's word → refused on Entity;
 *   e. no pick for its kind → waiting for a pick;         f. picked on a plan → that plan's one stop of the day;
 *   g. picked a one-off → the stop of its own name already standing at its day and Start Time (PASTE-02), else a new stop
 *      at its day and Start Time in the viewer's zone, read by "+ expense"'s own rule;
 *   h. the vendor;                                        i. what happened;
 *   j. the planned items (COALEVELS-01);                  k. LAST, once the row is placed: its vendor's tag, then its booked via's (VIA-01), then its Location, then its place (ROWPLACE-01).
 * The paste never writes over what stands: a stop that already has a record keeps it, a stop whose planned vendor is another
 * name keeps it, a vendor's tag and a stop's planned items and Location are kept — each said only where the row says something
 * else (PASTE-02). A stop an earlier row of the paste already holds is not taken twice.
 *
 * A row's not-written sentences stand in this order: the Items', what happenedAt says (or, on a recorded stop, the record's),
 * the vendor's, the booked via's (VIA-01), the why's (PLANWHY-01), the End Time's, a standing booking's days and price (SHEET-03), the tag's, the booked via's tag's, the Location's, and the place's (ROWPLACE-01, 2026-11-30: its Trip Name
 * not read, or a stop that stands at another place).
 */
export function placePaste(paste: Pick<Paste, 'rows'>, picks: Readonly<Record<string, PastePick>>, context: PasteContext): PastePlacement[] {
  const offered = offeredBooksOf(context.books);
  /** The stops rows of this paste already hold, by the sheet row's key → the paste row's number. */
  const held = new Map<string, number>();
  /** PASTE-02b: the new one-offs the rows of this paste already are, by the routine's name the save would send (ledger.ts oneOffRoutineName) → the paste row's number. The name alone, never the book: the routines hold one name a user, in any book. */
  const fresh = new Map<string, number>();
  /** COALEVELS-01: the vendors rows of this paste have already given a tag, by the book's id and the name as the directory compares names → the paste row's number and the tag. */
  const tagged = new Map<string, { readonly row: number; readonly tag: string }>();

  /**
   * THE PLANNED ITEMS of a row on a stop that stands and has no record (COALEVELS-01, ruling B.2): the Items of a row that MAKES NO
   * RECORD — its stop is still ahead, or the row holds no Total (USD) — are what is planned to be had there, and they sit on the
   * stop's vendor FOR THAT DAY. What is written, the vendor that carries it, and what is said instead. A row recorded went writes
   * none: its Items are its record's line.
   */
  const itemsOnStop = (stop: LedgerSheetRow, entry: LedgerRecordingTaken, cells: PasteCells, happened: PastedOutcome, vendor: PastedVendor, otherVendor: boolean): { readonly items: string | null; readonly vendor: PastedVendor; readonly said: readonly string[] } => {
    if (cells.items === null || happened.kind === 'went') return { items: null, vendor, said: [] };
    // The stop has no vendor planned: the row plans one — the book's own, or new — and the items are written WITH that vendor's write. A row that names none has no vendor to plan them with.
    if (stop.vendor === null) return vendor.kind === 'none' ? { items: null, vendor, said: [ITEMS_NO_VENDOR_WORDS] } : { items: cells.items, vendor, said: [] };
    // The stop has a vendor — read off the entry's own vendor slot, where the day card's vendor box reads it. A stop that prints a vendor and whose slot holds none is this rule's error.
    const slot = entry.vendor;
    if (slot.kind !== 'box' || slot.line.vendor === null) throw new Error(`pasteRows: the stop ${JSON.stringify(stop.key)} prints the vendor ${JSON.stringify(stop.vendor)}, and its entry's vendor slot holds none`);
    const standing = slot.line.vendor;
    if (standing.grain === 'every') return { items: null, vendor, said: [ITEMS_EVERY_TIME_WORDS] };
    if (otherVendor) return { items: null, vendor, said: [ITEMS_OTHER_VENDOR_WORDS] };
    // A stop with no record is a plan row of the sheet: it says its own planned items. One with a record on the sheet and none in its entry is the read's error.
    if (stop.id !== null) throw new Error(`pasteRows: the stop ${JSON.stringify(stop.key)} holds a record on the time sheet, and its entry holds none`);
    if (stop.plannedItems === null) return { items: cells.items, vendor: { kind: 'standing', id: standing.id, name: standing.name }, said: [] };
    return stop.plannedItems === cells.items ? { items: null, vendor, said: [] } : { items: null, vendor, said: [itemsStandWords(stop.plannedItems)] };
  };

  /**
   * THE TAG (COALEVELS-01, ruling B.3) — asked LAST, once the row is placed: a refused row gives none, and takes no vendor's turn.
   * The tag is its VENDOR's: the book's own by its id, or the vendor this row adds (null — the add answers its id). A tag that
   * stands is never written over, and a vendor is given one tag a paste: the same handle (planVendor.ts instagramTagKey) is quiet,
   * another is said. A row on a recorded stop sets its vendor's tag all the same — the tag is the vendor's, not the stop's.
   * VIA-01 (Alex, 2026-11-30): ONE rule for both of a row's tags — its Vendor's and its booked via's (viaTagOf, below) — each in its own cell's words
   * (TagWords). A vendor is given one tag a paste, whichever cell of whichever row gives it.
   */
  const tagOn = (number: number, name: string, typed: string, book: OfferedBook, named: PastedVendor, words: TagWords): { readonly tag: PastedTag | null; readonly said: readonly string[] } => {
    const own = context.vendors.find((listed) => listed.entity_id === book.id && vendorNameKey(listed.vendor_name) === vendorNameKey(name));
    if (own === undefined && named.kind !== 'new') return { tag: null, said: [words.notAdded] };
    if (own !== undefined && own.instagram_tag !== null) {
      return instagramTagKey(own.instagram_tag) === instagramTagKey(typed) ? { tag: null, said: [] } : { tag: null, said: [words.stands(own.vendor_name, own.instagram_tag)] };
    }
    const key = JSON.stringify([book.id, vendorNameKey(name)]);
    const earlier = tagged.get(key);
    if (earlier !== undefined) return instagramTagKey(earlier.tag) === instagramTagKey(typed) ? { tag: null, said: [] } : { tag: null, said: [words.taken(earlier.row, earlier.tag)] };
    tagged.set(key, { row: number, tag: typed });
    return { tag: { vendorId: own === undefined ? null : own.id, tag: typed }, said: [] };
  };
  const tagOf = (number: number, cells: PasteCells, book: OfferedBook, vendor: PastedVendor): { readonly tag: PastedTag | null; readonly said: readonly string[] } => {
    if (cells.tag === null) return { tag: null, said: [] };
    if (cells.vendor === null) return { tag: null, said: [TAG_NO_VENDOR_WORDS] };
    return tagOn(number, cells.vendor, cells.tag, book, vendor, TAG_WORDS);
  };
  /** VIA-01 (Alex, 2026-11-30): THE BOOKED VIA'S TAG — the tag's one rule, on the booked via: the book's own by its id, or the booked via this row adds. A tag with no booked via is refused on its read (readRow). */
  const viaTagOf = (number: number, cells: PasteCells, book: OfferedBook, via: PastedVia): { readonly tag: PastedTag | null; readonly said: readonly string[] } => {
    if (cells.viaTag === null) return { tag: null, said: [] };
    if (cells.via === null) throw new Error(`pasteRows: row ${number} holds a Booked Via Instagram Tag and no Booked Via — its read refuses that (VIA_TAG_NEEDS_VIA_WORDS)`);
    return tagOn(number, cells.via, cells.viaTag, book, via, VIA_TAG_WORDS);
  };

  /**
   * VIA-01 (Alex, 2026-11-30) — THE BOOKED VIA of a row on a stop that stands rides its vendor's ONE write (the plan-vendors POST takes both): it is written
   * where the row's vendor is — the stop plans no vendor for the day. Where the stop's vendor stands, nothing of it is written: the row's Booked Via is quiet
   * when it is the one that stands (the directory's name rule), and said otherwise.
   */
  const viaOnStop = (cells: PasteCells, book: OfferedBook, stop: LedgerSheetRow): { readonly via: PastedVia; readonly said: readonly string[] } => {
    if (cells.via === null) return { via: { kind: 'none' }, said: [] };
    if (stop.vendor === null) return { via: pastedVendorOf(cells.via, book, context.vendors), said: [] };
    const same = stop.bookedVia !== null && vendorNameKey(stop.bookedVia) === vendorNameKey(cells.via);
    return { via: { kind: 'none' }, said: same ? [] : [viaNotWrittenWords(stop.vendor, stop.bookedVia)] };
  };

  /**
   * PLANWHY-01 (Alex, 2026-12-04 — his answer in the session: "fill empty WHYs") — THE WHY of a row on a stop that stands sits on the stop's vendor row FOR THAT DAY, as its
   * planned items do. It is written where the stop holds none: WITH the row's vendor where the stop plans no vendor; on the stop's own vendor — named again only to carry it —
   * where that vendor is the row's and is planned for that day. What stands is kept: the same why is quiet, another is said. A vendor that is not the row's, one planned every
   * time, and a charge's are said, each in its own words — a charge takes no record, and its entry hands this rule no vendor row to write on (`entry` null).
   */
  const whyOnStop = (stop: LedgerSheetRow, entry: LedgerRecordingTaken | null, cells: PasteCells, vendor: PastedVendor, otherVendor: boolean): { readonly whyPicked: string | null; readonly vendor: PastedVendor; readonly said: readonly string[] } => {
    if (cells.whyPicked === null) return { whyPicked: null, vendor, said: [] };
    // The stop plans no vendor: the row plans one — a Why is read only beside a Vendor — and the why is written WITH that vendor's write.
    if (stop.vendor === null) {
      if (vendor.kind !== 'own' && vendor.kind !== 'new') throw new Error(`pasteRows: the row on the stop ${JSON.stringify(stop.key)} holds a Why and plans no vendor — its read refuses a Why with no Vendor (WHY_NEEDS_VENDOR_WORDS)`);
      return { whyPicked: cells.whyPicked, vendor, said: [] };
    }
    // The stop's vendor stands, and its why with it: the same is quiet, another is said.
    if (stop.why !== null) return { whyPicked: null, vendor, said: stop.why === cells.whyPicked ? [] : [whyStandsWords(stop.why)] };
    if (otherVendor) return { whyPicked: null, vendor, said: [WHY_OTHER_VENDOR_WORDS] };
    if (entry === null) return { whyPicked: null, vendor, said: [WHY_CHARGE_STANDS_WORDS] };
    // The stop's own vendor — read off the entry's vendor slot, where its planned items are (itemsOnStop). A stop that prints a vendor and whose slot holds none is this rule's error.
    const slot = entry.vendor;
    if (slot.kind !== 'box' || slot.line.vendor === null) throw new Error(`pasteRows: the stop ${JSON.stringify(stop.key)} prints the vendor ${JSON.stringify(stop.vendor)}, and its entry's vendor slot holds none`);
    const standing = slot.line.vendor;
    if (standing.grain === 'every') return { whyPicked: null, vendor, said: [WHY_EVERY_TIME_WORDS] };
    return { whyPicked: cells.whyPicked, vendor: { kind: 'standing', id: standing.id, name: standing.name }, said: [] };
  };

  /**
   * PASTE-03 (Alex, 2026-11-28) — A ROW ON A CHARGE THAT STANDS (ruling 2.4). A stop that takes no record refuses the row — every such stop but
   * this one: an ALL-DAY plan row of the sheet found by the row's own name (that book, that day, that name — place, below), a charge on its date.
   * It takes the row as a standing stop does, at its own instant, and never with a record. Of the row, only what the charge lacks is written: its
   * VENDOR when it plans none; its PLANNED ITEMS when it prints none and the row plans the vendor that carries them. What stands is kept, and is
   * said only where the row says something else.
   */
  const onCharge = (number: number, cells: PasteCells, book: OfferedBook, stop: LedgerPlanRow, plan: string): PastePlacement => {
    const earlier = held.get(stop.key);
    if (earlier !== undefined) return { kind: 'refused', head: 'Type', why: stopTakenWords(earlier, plan) };
    // Its vendor stands: the same name is nothing to write, another is said; none planned → the row's is set.
    const planned = stop.vendor;
    const otherVendor = planned !== null && cells.vendor !== null && vendorNameKey(planned) !== vendorNameKey(cells.vendor);
    const vendorSaid = planned !== null && otherVendor ? [vendorNotWrittenWords(planned)] : [];
    const vendor = planned === null ? pastedVendorOf(cells.vendor, book, context.vendors) : { kind: 'none' as const };
    // Its planned items: it prints some — the same are quiet, others are said; it prints none and plans no vendor — written with the row's vendor, or
    // said when the row names none; it prints none and its vendor stands — said: the row's other vendor is not written, or the charge stands with its own.
    let items: string | null = null;
    let itemsSaid: readonly string[] = [];
    if (cells.items !== null) {
      if (stop.plannedItems !== null) itemsSaid = stop.plannedItems === cells.items ? [] : [itemsStandWords(stop.plannedItems)];
      else if (planned === null) { if (vendor.kind === 'none') itemsSaid = [ITEMS_NO_VENDOR_WORDS]; else items = cells.items; }
      else itemsSaid = [otherVendor ? ITEMS_OTHER_VENDOR_WORDS : ITEMS_CHARGE_STANDS_WORDS];
    }
    // What happened, and the Total (USD) and Notes it says, are a charge's (chargeHappened); an End Time is said — the row has no Start Time. No record, ever.
    const instant = stop.address.instant;
    const { happened, notWritten } = chargeHappened(instant, cells, context.now, false); // SHEET-03 (2026-11-29): a charge that stands keeps its price — not priced
    held.set(stop.key, number);
    const via = viaOnStop(cells, book, stop); // VIA-01 (2026-11-30): the booked via rides the vendor's one write — said after the vendor's
    const why = whyOnStop(stop, null, cells, vendor, otherVendor); // PLANWHY-01 (2026-12-04): its why — with the row's vendor where the charge plans none; said where its vendor stands
    return { kind: 'plan', book, plan, standing: true, stop, instant, vendor: why.vendor, via: via.via, tag: null, viaTag: null, items, whyPicked: why.whyPicked, happened, record: null, notWritten: [...itemsSaid, ...notWritten, ...vendorSaid, ...via.said, ...why.said, ...(cells.end === null ? [] : [END_NO_START_WORDS])] };
  };

  /**
   * A ROW ON A STOP THAT STANDS (PASTE-02, ruling A.1) — ONE path for the day's stop of a plan and for a stop of the row's own
   * name already on the time sheet (`standing`). Of the row, only what the stop lacks is written: its VENDOR for this day when the
   * stop has none; its RECORD when the stop has none, the row holds a Total (USD) and its time has come; its PLANNED ITEMS when the
   * row makes no record and the stop plans none for the day (COALEVELS-01). What stands is never written over, and is said only
   * where the row says something else.
   */
  const onStop = (number: number, cells: PasteCells, book: OfferedBook, stop: LedgerSheetRow, plan: string, standing: boolean): PastePlacement => {
    const entry = entryOf(stop, context.recording);
    if (!entry.takes) return standing && stop.id === null && stop.allDay ? onCharge(number, cells, book, stop, plan) : { kind: 'refused', head: 'Type', why: entry.words }; // PASTE-03 (2026-11-28): a stop that takes no record refuses the row — but a charge on its date found by the row's own name takes it (onCharge)
    const earlier = held.get(stop.key);
    if (earlier !== undefined) return { kind: 'refused', head: 'Type', why: stopTakenWords(earlier, plan) };
    // The vendor: the stop's own planned vendor stands — another name is kept and said, the same name is nothing to write.
    const planned = stop.vendor;
    const otherVendor = planned !== null && cells.vendor !== null && vendorNameKey(planned) !== vendorNameKey(cells.vendor);
    const vendorSaid = planned !== null && otherVendor ? [vendorNotWrittenWords(planned)] : [];
    const vendor = planned === null ? pastedVendorOf(cells.vendor, book, context.vendors) : { kind: 'none' as const };
    // A stop of the row's own name keeps its own end: an End Time typed that is not its END cell is said. (A plan's stop is found by its day and its plan — the row's times are not read for it.)
    const endSaid = standing && cells.end !== null && cells.end !== cellWordsOf(stop, 'end') ? [END_STANDS_WORDS] : [];
    const via = viaOnStop(cells, book, stop); // VIA-01 (2026-11-30): the booked via rides the vendor's one write — said after the vendor's
    if (entry.held !== null) {
      // A record stands: kept. It is quiet when it says what the row says — done, the row's Total (USD) its amount, the row's Items its line, the row's Notes its notes (none equal to
      // none). In every other case where the row holds a Total (USD), Items or Notes, it is said. A skipped record is a record: kept, and said. A stop that has a record takes no
      // planned items.
      const same = entry.held.outcome === 'done' && entry.held.actual_cents === cells.totalCents && entry.held.note === cells.items && entry.held.notes === cells.notes && entry.held.what === cells.what; // RECWHAT-01 (2026-12-05): and the row's What its what — compared as the Notes are
      const recordSaid = !same && (cells.totalCents !== null || cells.items !== null || cells.notes !== null || cells.what !== null) ? [RECORDED_NOT_WRITTEN_WORDS] : []; // RECWHAT-01 (2026-12-05): a What typed is said too
      held.set(stop.key, number);
      const why = whyOnStop(stop, entry, cells, vendor, otherVendor); // PLANWHY-01 (2026-12-04): a recorded stop takes its why too — it is the plan's, as its vendor is
      return { kind: 'plan', book, plan, standing, stop, instant: entry.plannedAt, vendor: why.vendor, via: via.via, tag: null, viaTag: null, items: null, whyPicked: why.whyPicked, happened: { kind: 'recorded' }, record: null, notWritten: [...recordSaid, ...vendorSaid, ...via.said, ...why.said, ...endSaid] };
    }
    const { happened, notWritten } = happenedAt(entry.plannedAt, cells, context.now, false); // SHEET-03 (2026-11-29): a stop that stands keeps its price — not priced
    // THE RECORD'S BODY IS THE RECORD FORM'S (ruling A.2): read by the one rule for a row's record, its boxes filled from the row — went, the Total (USD) as dollars, the Items, the
    // Notes — at the sheet row's own address, with the entry's planned instant and the clock the rows are placed with. So it is done at the stop's planned instant, as the row's own
    // form saves a first went. A refusal of that rule refuses the row, in the rule's words, and the row holds no stop.
    let record: PasteRecordBody | null = null;
    if (happened.kind === 'went') {
      const read = recordInput({ went: WENT_WORD, actual: csvMoney(happened.cents), stars: '', minutes: '', note: happened.items === null ? '' : happened.items, notes: happened.notes === null ? '' : happened.notes, what: happened.what === null ? '' : happened.what }, stop.address, { plannedAt: entry.plannedAt, held: entry.held }, context.now);
      if (!read.ok) return refusedByRecord(read.field, read.message);
      record = read.body;
    }
    const plannedItems = itemsOnStop(stop, entry, cells, happened, vendor, otherVendor);
    held.set(stop.key, number);
    const why = whyOnStop(stop, entry, cells, plannedItems.vendor, otherVendor); // PLANWHY-01 (2026-12-04): its why, on the vendor row its planned items sit on
    return { kind: 'plan', book, plan, standing, stop, instant: entry.plannedAt, vendor: why.vendor, via: via.via, tag: null, viaTag: null, items: plannedItems.items, whyPicked: why.whyPicked, happened, record, notWritten: [...plannedItems.said, ...notWritten, ...vendorSaid, ...via.said, ...why.said, ...endSaid] };
  };

  /** WHERE ONE ROW LANDS — on its stop, or a new one-off — before its vendor's tag and its Location are asked. */
  const place = (row: PasteRow): PastePlacement => {
    if (row.kind === 'refused') return { kind: 'refused', head: row.head, why: row.why };
    if (row.kind === 'blank') return { kind: 'blank' };
    const cells = row.cells;
    const named = bookNamed(cells.entity, context.books);
    if (named.kind === 'none') return { kind: 'refused', head: 'Entity', why: noBookWords(cells.entity, [...new Set(offered.map((book) => book.word))]) };
    if (named.kind === 'two') return { kind: 'refused', head: 'Entity', why: twoBooksWords(cells.entity) };
    const book = named.book;
    const key = kindKeyOf(cells);
    if (!Object.prototype.hasOwnProperty.call(picks, key)) return { kind: 'pick', words: pickWaitingWords(kindWords(cells.category, cells.type)) };
    const pick = picks[key];

    if (pick.kind === 'plan') {
      if (cells.booking !== null) return { kind: 'refused', head: 'Category', why: BOOKING_PLAN_WORDS }; // SHEET-03 (2026-11-29): a booking is a one-off
      const stops = context.sheet.filter((stop) => stop.day === cells.day && stop.book === book.word && stop.description === pick.plan);
      if (stops.length === 0) return { kind: 'refused', head: 'Start Date', why: noStopWords(pick.plan) };
      if (stops.length > 1) return { kind: 'refused', head: 'Start Date', why: manyStopsWords(pick.plan) };
      return onStop(row.number, cells, book, stops[0], pick.plan, false);
    }

    const account = chartFor(book, context.charts).find((listed) => listed.code === pick.code);
    if (account === undefined) return { kind: 'refused', head: 'Category', why: noAccountWords(pick.code) };
    const start = cells.start;
    // PASTE-02 (ruling A.4) — A STOP OF THE ROW'S OWN NAME ALREADY ON THE TIME SHEET TAKES THE ROW: that book, that day, that Start Time and that name (the row's Type, exactly). One
    // such stop → the row lands on it, by the one path above, and needs no Budget (USD). More than one cannot be told apart. (The row was refused as 'already on the time sheet' until
    // then — so a one-off the save had written could never take its own row again.)
    const own = context.sheet.filter((stop) => stop.book === book.word && stop.day === cells.day && (start === null ? stop.id === null && stop.allDay : stop.time === start) && stop.description === cells.type); // PASTE-03 (Alex, 2026-11-28, ruling 2.3): with NO Start Time the stop of its own name is an ALL-DAY plan row — that book, that day, that name: a charge on its date, which takes the row (onStop → onCharge). 'a one-off needs a Start Time' refused the row until then
    if (own.length > 1) return { kind: 'refused', head: 'Type', why: manyNamedWords(cells.type) };
    if (own.length === 1) {
      // SHEET-03 (Alex, 2026-11-29): a booking already on the sheet lands on it as any row does; its COVERS and its price — the stop's BUDGET — are not written over, each said when the row's differ.
      const landed = onStop(row.number, cells, book, own[0], own[0].description, true);
      if (cells.booking === null || landed.kind !== 'plan') return landed;
      const standing = own[0];
      const coversSaid = standing.covers === null || standing.covers.from !== cells.booking.covers.from || standing.covers.to !== cells.booking.covers.to ? [bookingCoversStandWords(standing.covers)] : [];
      const priceSaid = standing.cents !== cells.totalCents ? [bookingPriceStandsWords(standing.cents)] : [];
      return { ...landed, notWritten: [...landed.notWritten, ...coversSaid, ...priceSaid] };
    }
    if (cells.budgetCents === 0) return { kind: 'refused', head: 'Budget (USD)', why: ONE_OFF_ZERO_BUDGET_WORDS }; // PASTE-03 (Alex, 2026-11-28): a blank Budget (USD) is placed, its budget none — its budgetCents null, the form's rule handed '' (a blank AMOUNT is a stop with no budget); a 0 is no budget typed, refused by name — never read as a blank, and never written

    // PASTE-02 (ruling A.3) — A NEW ONE-OFF IS "+ EXPENSE"'S: read by that form's ONE rule, its boxes filled from the row — its LOCATION among them (COALEVELS-01). The record's two
    // boxes are filled only when the row is recorded went — a stop still ahead, or a row with no Total (USD), has no record to make. A refusal of that rule refuses the row, in the
    // form's words.
    const instant = zonedToInstant(cells.day, start === null ? clockWords(ALL_DAY_CLOCK) : start, context.zone).toISOString(); // PASTE-03: a NEW CHARGE is at the day's start in the zone — ALL_DAY_CLOCK, the clock every all-day routine carries, in its own words
    const priced = cells.booking !== null; // SHEET-03 (2026-11-29): a booking's Total (USD) is its price — its BUDGET
    const { happened, notWritten } = start === null ? chargeHappened(instant, cells, context.now, priced) : happenedAt(instant, cells, context.now, priced); // …and what happened is a charge's — never went
    const vendor = pastedVendorOf(cells.vendor, book, context.vendors);
    const via = pastedVendorOf(cells.via, book, context.vendors); // VIA-01 (2026-11-30): the booked via — the book's own, or new — written with the vendor
    // SHEET-03 (Alex, 2026-11-29): A BOOKING through the same rule — its BUDGET its Total (USD), its END DATE its End Date (blank — its Start Date), its COVERS its two days.
    const priceCents = cells.booking === null ? cells.budgetCents : cells.totalCents;
    // ROWPLACE-01 (Alex, 2026-11-30): ITS PLACE — its Trip Name's, its three parts in the draft (none: three blanks); a name not read is said LAST, below.
    const tripPlace = tripPlaceOf(row.typed.trip);
    const parts = tripPlace.place === null ? null : placeParts(tripPlace.place);
    const read = expenseInput({
      day: cells.day, time: start === null ? '' : start, name: cells.type, amount: priceCents === null ? '' : csvMoney(priceCents), coa: account.code, book: book.id, location: cells.location === null ? '' : cells.location,
      vendorId: vendor.kind === 'own' ? vendor.id : '', vendorName: vendor.kind === 'new' ? vendor.name : '', viaId: via.kind === 'own' ? via.id : '', viaName: via.kind === 'new' ? via.name : '', // VIA-01 (2026-11-30): the booked via as the vendor
      actual: happened.kind === 'went' ? csvMoney(happened.cents) : '', stars: '', note: happened.kind === 'went' && happened.items !== null ? happened.items : '',
      end: '', tag: '', viaTag: '', why: cells.whyPicked === null ? '' : cells.whyPicked, notes: '', what: '', recurring: 'one-time', frequency: '', // RECWHAT-01 (2026-12-05) (2/2): WHAT blank, as NOTES — the row's what rides its record with its notes (pasteSave.ts runOneOff) · VIA-01 (2026-11-30): the booked via's tag is set LAST, as the vendor's (viaTagOf)
      city: parts === null ? '' : parts.city, region: parts === null || parts.region === null ? '' : parts.region, country: parts === null || parts.country === null ? '' : parts.country, // ROWPLACE-01 (2026-11-30): the row's place
      endDate: cells.booking === null || cells.booking.endDate === null ? '' : cells.booking.endDate, coversFrom: cells.booking === null ? '' : cells.booking.covers.from, coversTo: cells.booking === null ? '' : cells.booking.covers.to, // SHEET-03 (2026-11-29): a booking's END DATE and COVERS; blank on any other row · SHEET-01 (2026-11-28): the rule's four new boxes, blank — the paste writes the minutes, the tag and the notes by its own steps, as before. SHEET-02 (2026-11-29): LOGGED MIN's box left the rule with its column; END DATE blank — one day, as the paste reads today (PART 2); RECURRING one-time, FREQUENCY blank — as every pasted row was (PART 3)
    }, context.zone, context.now);
    if (!read.ok) return refusedByExpense(read.field, read.message, cells.booking !== null);
    const values = read.value;
    // The form's rule reads the stop's instant, and whether it is still ahead, by the same test this file placed the row with. The two disagreeing is this file's error, thrown by name.
    if (values.instant !== instant || values.ahead !== (happened.kind === 'planned')) {
      throw new Error(`pasteRows: row ${row.number} was placed at ${instant} (${happened.kind}) and "+ expense"'s rule reads ${values.instant} (${values.ahead ? 'still ahead' : 'not ahead'})`);
    }
    // PASTE-02b — TWO ROWS OF ONE PASTE THAT WOULD BE THE SAME NEW ONE-OFF. The routine the save would create is named for the row's name, its day and its Start Time, and the routines
    // hold one name a user: the second could never be written. It is refused here, on Type, before anything is — and only a row that is placed holds its name.
    const routine = oneOffRoutineName(values);
    const first = fresh.get(routine);
    if (first !== undefined) return { kind: 'refused', head: 'Type', why: values.allDay ? chargeTwiceWords(first, values.name) : oneOffTwiceWords(first, values.name) }; // PASTE-03 (2026-11-28): a charge's routine is named for its day alone — two rows of one name on one day with no Start Time would be one
    fresh.set(routine, row.number);
    // ITS MINUTES: End Time less Start Time; an End Time earlier than the Start Time ends the next day (23:00 to 01:00 is 120). No End Time → none. An End Time that IS the Start
    // Time → none, and said. The END cell shows the End Time only when its minutes are written.
    const span = cells.end === null || start === null ? null : cells.booking !== null ? lengthMinutesOf(values.day, start, values.endDate, cells.end) : (clockMinutes(cells.end) - clockMinutes(start) + DAY_MINUTES) % DAY_MINUTES; // PASTE-03: a charge has no minutes — its End Time is said (END_NO_START_WORDS) · SHEET-03 (2026-11-29): a booking's runs from its Start Date to its END DATE (ledger.ts lengthMinutesOf), so the sheet shows the End Date it holds
    const minutes = span === null || span === 0 ? null : span;
    // ITS PLANNED ITEMS (COALEVELS-01): the Items of a row that makes no record, written with the vendor the row plans; a row that names no vendor has none to plan them with. A row
    // recorded went writes none — its Items are its record's line.
    const plans = cells.items !== null && happened.kind !== 'went';
    return {
      kind: 'oneOff', book, account, values, start, end: minutes === null ? null : cells.end, minutes, name: values.name, budgetCents: priceCents, location: values.location, instant: values.instant, // SHEET-03 (2026-11-29): a booking's BUDGET is its price
      vendor, via, tag: null, viaTag: null, items: plans && vendor.kind !== 'none' ? cells.items : null, whyPicked: values.why, happened, // PLANWHY-01 (2026-12-04): the why the form's rule read — its vendor's one write carries it
      notWritten: [...(plans && vendor.kind === 'none' ? [ITEMS_NO_VENDOR_WORDS] : []), ...notWritten, ...(span === 0 ? [END_IS_START_WORDS] : []), ...(start === null && cells.end !== null ? [END_NO_START_WORDS] : [])],
    };
  };

  return paste.rows.map((row): PastePlacement => {
    const placed = place(row);
    if (placed.kind !== 'plan' && placed.kind !== 'oneOff') return placed;
    // LAST, once the row is placed: its vendor's tag — and, on a stop that stands, its Location: the stop keeps what its plan says, and a row that says another is said. A new
    // one-off carries its own. A placed row is a row that was read — one that was not is this file's error.
    if (row.kind !== 'read') throw new Error(`pasteRows: row ${row.number} is placed, and its cells were not read`);
    const tag = tagOf(row.number, row.cells, placed.book, placed.vendor);
    const viaTag = viaTagOf(row.number, row.cells, placed.book, placed.via); // VIA-01 (2026-11-30): the booked via's tag, after the vendor's — said after it
    // ROWPLACE-01 (2026-11-30): its place, LAST — a Trip Name not read said; on a stop that stands, another place said (placeStandsWords): the stop keeps its own.
    const tripPlace = tripPlaceOf(row.typed.trip);
    if (placed.kind === 'oneOff') return { ...placed, tag: tag.tag, viaTag: viaTag.tag, notWritten: [...placed.notWritten, ...tag.said, ...viaTag.said, ...tripPlace.said] };
    const locationSaid = row.cells.location !== null && row.cells.location !== placed.stop.location ? [locationStandsWords(placed.stop.location)] : [];
    const placeSaid = tripPlace.place !== null && !samePlace(placeParts(tripPlace.place), placed.stop.place) ? [placeStandsWords(placed.stop.place)] : [];
    return { ...placed, tag: tag.tag, viaTag: viaTag.tag, notWritten: [...placed.notWritten, ...tag.said, ...viaTag.said, ...locationSaid, ...tripPlace.said, ...placeSaid] };
  });
}

// ── 7 · THE ROW SHOWN ───────────────────────────────────────────────────────

/** The table's two group heads, and the last column's. */
export const YOUR_SHEET_WORDS = 'YOUR SHEET';
export const ON_TIME_SHEET_WORDS = 'ON THE TIME SHEET';
export const LANDS_WORDS = 'LANDS';

/** A column of the table: its head word, whether its cells are short (kept on one line), and whether it is money (set right). */
export interface PasteColumn {
  readonly head: string;
  readonly short: boolean;
  readonly money: boolean;
}
/** YOUR SHEET — the row as he typed it. COALEVELS-01 (2026-11-27): eleven — LOCATION first of the row's own facts, INSTAGRAM TAG after VENDOR, NOTES after ITEMS; eight until then. */
export const YOUR_SHEET_COLUMNS: readonly PasteColumn[] = [
  { head: 'ROW', short: true, money: false }, { head: 'DATE', short: true, money: false }, { head: 'TIME', short: true, money: false }, { head: 'ENTITY', short: true, money: false },
  { head: 'LOCATION', short: true, money: false }, { head: 'CATEGORY › TYPE', short: false, money: false }, { head: 'VENDOR', short: false, money: false }, { head: 'INSTAGRAM TAG', short: true, money: false },
  { head: 'ITEMS', short: false, money: false }, { head: 'NOTES', short: false, money: false }, { head: 'TOTAL (USD)', short: true, money: true },
];
/** ON THE TIME SHEET — the time sheet's own columns, by its own head words. */
export const ON_TIME_SHEET_KEYS = ['start', 'end', 'account', 'accountName', 'subAccountName', 'went', 'budget', 'actual'] as const satisfies readonly LedgerColumn[];
type SheetKey = (typeof ON_TIME_SHEET_KEYS)[number];
const LONG_KEYS: readonly SheetKey[] = ['accountName', 'subAccountName'];
const MONEY_KEYS: readonly SheetKey[] = ['budget', 'actual'];
export const ON_TIME_SHEET_COLUMNS: readonly PasteColumn[] = ON_TIME_SHEET_KEYS.map((key) => ({ head: headWordOf(key), short: !LONG_KEYS.includes(key), money: MONEY_KEYS.includes(key) }));

/** A row's tone: placed · waiting for a pick · refused · quiet (a blank date — SHEET-03 (2026-11-29): a booking is placed now; quiet too until then). */
export type PasteTone = 'placed' | 'pick' | 'refused' | 'quiet';

/** A row of the table: the paste's row number, its two halves cell for cell, where it lands in words, and its tone. */
export interface PasteShownRow {
  readonly number: number;
  /** YOUR SHEET's eleven cells (COALEVELS-01: eight until then). */
  readonly yours: readonly string[];
  /** ON THE TIME SHEET's eight cells. */
  readonly sheet: readonly string[];
  readonly lands: string;
  readonly tone: PasteTone;
}

const typedCell = (typed: string): string => (typed === '' ? BLANK : typed);
/** YOUR SHEET: ROW, DATE, TIME (start, or start – end), ENTITY, LOCATION, CATEGORY › TYPE, VENDOR, INSTAGRAM TAG, ITEMS, NOTES, TOTAL (USD) — each as he typed it; a blank cell is the sheet's BLANK. */
function yourCells(row: PasteRow): string[] {
  const t = row.typed;
  const time = t.start === '' && t.end === '' ? BLANK : t.end === '' ? t.start : `${typedCell(t.start)} – ${t.end}`;
  const kind = t.category === '' && t.type === '' ? BLANK : kindWords(typedCell(t.category), typedCell(t.type));
  return [String(row.number), typedCell(t.date), time, typedCell(t.entity), typedCell(t.location), kind, typedCell(t.vendor), typedCell(t.tag), typedCell(t.items), typedCell(t.notes), typedCell(t.total)];
}

const NOWHERE_CELLS: readonly string[] = ON_TIME_SHEET_KEYS.map(() => BLANK);
/** WENT, for a stop that has no record — the time sheet's own three words. */
const OUTCOME_WORD: Readonly<Record<PastedOutcome['kind'], string>> = { went: WENT_WORD, planned: PLANNED_WORD, 'not recorded': NOT_RECORDED_WORDS };
/** SHEET-01 (Alex, 2026-11-28): A CHARGE — a new one-off with no Start Time, or the charge of the row's own name that stands (its stop all day, with no record). It takes no record: its WENT is the sheet's blank and it says CHARGE_HAPPENED_WORDS. */
export const isChargePlacement = (placement: PastePlacement): boolean => (placement.kind === 'oneOff' && placement.start === null) || (placement.kind === 'plan' && placement.standing && placement.stop.id === null && placement.stop.allDay);

/** ON THE TIME SHEET, for a placed row. A row placed nowhere: every cell blank. */
function sheetCells(placement: PastePlacement): readonly string[] {
  if (placement.kind === 'plan') {
    // The stop's own cells — but WENT reads went when this row is recorded and planned when its stop is still ahead (SHEET-01, 2026-11-28: never on a charge — its own cell, the sheet's blank), and ACTUAL reads this row's amount when it is recorded.
    const { stop, happened } = placement;
    return ON_TIME_SHEET_KEYS.map((key) => {
      if (key === 'went' && !isChargePlacement(placement) && (happened.kind === 'went' || happened.kind === 'planned')) return OUTCOME_WORD[happened.kind];
      if (key === 'actual' && happened.kind === 'went') return budgetCellWords(happened.cents);
      return cellWordsOf(stop, key);
    });
  }
  if (placement.kind === 'oneOff') {
    // A new stop: its own Start Time and End Time (PASTE-02: the End Time only when its minutes are written — `end` is null otherwise), the account's label and name, its Type, what happened, and its two amounts.
    const cell: Readonly<Record<SheetKey, string>> = {
      start: placement.start === null ? ROLE_SHORT_WORDS.all_day : placement.start, // PASTE-03 (2026-11-28): no Start Time — the START cell holds the all-day word, as the sheet prints an all-day line
      end: placement.end === null ? BLANK : placement.end,
      account: deriveAccountString({ entityType: placement.book.entityType, code: placement.account.code }),
      accountName: placement.account.name,
      subAccountName: placement.name,
      went: isChargePlacement(placement) ? BLANK : OUTCOME_WORD[placement.happened.kind], // SHEET-01 (2026-11-28): a charge's WENT is the sheet's blank, as the time sheet prints an all-day line (ledger.ts wentCellWords)
      budget: budgetCellWords(placement.budgetCents),
      actual: budgetCellWords(placement.happened.kind === 'went' ? placement.happened.cents : null),
    };
    return ON_TIME_SHEET_KEYS.map((key) => cell[key]);
  }
  return NOWHERE_CELLS;
}

/** LANDS — a placed row's parts, joined by ' · '. */
export const onPlanWords = (plan: string, start: string): string => `on ${JSON.stringify(plan)}, its ${start} stop`;
/** PASTE-02 (2026-11-27): a kind picked a one-off whose stop already stands. */
export const onStandingWords = (name: string, start: string): string => `on the stop ${JSON.stringify(name)} at ${start}, already on the time sheet`;
export const oneOffWords = (start: string, label: string, name: string): string => `a one-off at ${start}, under ${label} ${name}`;
/** PASTE-03 (2026-11-28): a new charge on its date — a row with no Start Time; and a row on the charge of its name that already stands. */
export const chargeWords = (label: string, name: string): string => `a new charge on its date, all day — no Start Time — under ${label} ${name}`;
export const onChargeWords = (name: string): string => `on the charge ${JSON.stringify(name)}, all day, already on the time sheet`;
export const vendorOwnWords = (book: string): string => `vendor: ${book}'s own`;
export const vendorNewWords = (book: string): string => `vendor: new to ${book}`;
export const recordedWentWords = (cents: number): string => `recorded: went, ${formatCents(cents)}`;
export const PLANNED_AHEAD_WORDS = 'planned: still ahead';
export const ALREADY_RECORDED_WORDS = 'already recorded';
export const NO_TOTAL_WORDS = 'not recorded: no Total (USD)';
/** SHEET-01 (Alex, 2026-11-28): what a CHARGE says happened, ahead or past, with a Total (USD) or none — NO_TOTAL_WORDS was false beside CHARGE_TOTAL_WORDS. The placement's `happened` stands. */
export const CHARGE_HAPPENED_WORDS = 'a charge on its date: no record';
/** COALEVELS-01 (2026-11-27): the tag a row sets on its vendor, and that it writes planned items. */
export const tagSetWords = (tag: string): string => `tag: ${instagramTagWords(tag)}`;
/** VIA-01 (Alex, 2026-11-30): the booked via a row sets with its vendor — named, as YOUR SHEET has no column for it — the book's own, or new to it; and the tag it sets on it. */
export const viaOwnWords = (via: string, book: string): string => `booked via ${JSON.stringify(via)}: ${book}'s own`;
export const viaNewWords = (via: string, book: string): string => `booked via ${JSON.stringify(via)}: new to ${book}`;
export const viaTagSetWords = (tag: string): string => `booked via's tag: ${instagramTagWords(tag)}`;
export const PLANNED_ITEMS_SET_WORDS = 'items: planned';
/** PLANWHY-01 (Alex, 2026-12-04): that a row writes a why on its stop's vendor row — said, as YOUR SHEET has no column for it. */
export const WHY_SET_WORDS = 'why: set';
/** A refusal: its head word, then why. */
export const cellRefusedWords = (head: PasteHead, why: string): string => `${head} — ${why}`;

/** The vendor a row plans: the book's own, or new. A STANDING vendor says nothing — nothing of the vendor is written. */
const vendorPart = (vendor: PastedVendor, book: OfferedBook): string[] => (vendor.kind === 'own' ? [vendorOwnWords(book.word)] : vendor.kind === 'new' ? [vendorNewWords(book.word)] : []);
const tagPart = (tag: PastedTag | null): string[] => (tag === null ? [] : [tagSetWords(tag.tag)]);
const viaPart = (via: PastedVia, book: OfferedBook): string[] => (via.kind === 'own' ? [viaOwnWords(via.name, book.word)] : via.kind === 'new' ? [viaNewWords(via.name, book.word)] : []); // VIA-01 (2026-11-30)
const viaTagPart = (tag: PastedTag | null): string[] => (tag === null ? [] : [viaTagSetWords(tag.tag)]);
const itemsPart = (items: string | null): string[] => (items === null ? [] : [PLANNED_ITEMS_SET_WORDS]);
const whyPart = (whyPicked: string | null): string[] => (whyPicked === null ? [] : [WHY_SET_WORDS]); // PLANWHY-01 (2026-12-04)
const happenedWords = (happened: PastedHappened): string => (happened.kind === 'went' ? recordedWentWords(happened.cents) : happened.kind === 'planned' ? PLANNED_AHEAD_WORDS : happened.kind === 'recorded' ? ALREADY_RECORDED_WORDS : NO_TOTAL_WORDS);

/** Where a row lands, in words: a placed row's parts — where, the vendor, its booked via (VIA-01), the tag it sets and its booked via's, what happened, that it writes planned items, that it writes a why (PLANWHY-01), each not-written sentence; a row placed nowhere, its reason. */
export function landsWords(placement: PastePlacement): string {
  switch (placement.kind) {
    case 'refused': return cellRefusedWords(placement.head, placement.why);
    case 'blank': return BLANK_DATE_WORDS;
    case 'pick': return placement.words;
    case 'plan': {
      const start = cellWordsOf(placement.stop, 'start');
      return [isChargePlacement(placement) ? onChargeWords(placement.plan) : placement.standing ? onStandingWords(placement.plan, start) : onPlanWords(placement.plan, start), ...vendorPart(placement.vendor, placement.book), ...viaPart(placement.via, placement.book), ...tagPart(placement.tag), ...viaTagPart(placement.viaTag), isChargePlacement(placement) ? CHARGE_HAPPENED_WORDS : happenedWords(placement.happened), ...itemsPart(placement.items), ...whyPart(placement.whyPicked), ...placement.notWritten].join(' · ');
    }
    case 'oneOff': {
      const label = deriveAccountString({ entityType: placement.book.entityType, code: placement.account.code });
      return [placement.start === null ? chargeWords(label, placement.account.name) : oneOffWords(placement.start, label, placement.account.name), ...vendorPart(placement.vendor, placement.book), ...viaPart(placement.via, placement.book), ...tagPart(placement.tag), ...viaTagPart(placement.viaTag), isChargePlacement(placement) ? CHARGE_HAPPENED_WORDS : happenedWords(placement.happened), ...itemsPart(placement.items), ...whyPart(placement.whyPicked), ...placement.notWritten].join(' · ');
    }
  }
}

export const toneOf = (placement: PastePlacement): PasteTone => (placement.kind === 'plan' || placement.kind === 'oneOff' ? 'placed' : placement.kind === 'pick' ? 'pick' : placement.kind === 'refused' ? 'refused' : 'quiet');

/** The table's rows — one a row of the paste, in its order. The placements are placePaste's, row for row. */
export function pasteShown(paste: Pick<Paste, 'rows'>, placements: readonly PastePlacement[]): PasteShownRow[] {
  if (placements.length !== paste.rows.length) throw new Error(`pasteRows: ${placements.length} placements for ${paste.rows.length} rows — one placement a row`);
  return paste.rows.map((row, i) => ({ number: row.number, yours: yourCells(row), sheet: sheetCells(placements[i]), lands: landsWords(placements[i]), tone: toneOf(placements[i]) }));
}

/**
 * The one line that counts the paste — every row once. PASTE-02 (2026-11-27): "on a plan" counts the rows on a plan's stop; a row of
 * a kind picked a one-off that landed on its own stop, already on the time sheet, is a one-off — so the one-offs are those and the
 * new ones, and the new ones (which the save would add) are said: '3 one-offs (2 new)', '1 one-off (1 new)'; with none, '0 one-offs'. SHEET-03 (2026-11-29):
 * a booking is a one-off, counted with them — the line's 'N bookings' (every booking set aside) is gone with the set-aside.
 */
export function countsWords(placements: readonly PastePlacement[]): string {
  const count = (kind: PastePlacement['kind']): number => placements.filter((placement) => placement.kind === kind).length;
  const said = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
  const standing = placements.filter((placement) => placement.kind === 'plan' && placement.standing).length;
  const fresh = count('oneOff');
  const oneOffs = standing + fresh;
  return [
    said(placements.length, 'row read', 'rows read'),
    `${count('plan') - standing} on a plan`,
    oneOffs === 0 ? '0 one-offs' : `${said(oneOffs, 'one-off', 'one-offs')} (${fresh} new)`,
    `${count('pick')} waiting for a pick`,
    `${count('refused')} that cannot be placed`,
    said(count('blank'), 'date with nothing on it', 'dates with nothing on them'),
  ].join(' · ');
}

// ── THE CHART'S ADDITIONS ───────────────────────────────────────────────────

/** COALEVELS-01 (2026-11-27): a sub-account a save adds — under its account (by id), that account as it renders, the code it takes (null: no code is left — ONELIST-01, 2026-12-22: no ten, then none from 01 to 99), and its name: the row's Type as typed, cleaned. */
export interface PasteChartAdd {
  readonly accountId: string;
  readonly rendered: string;
  readonly code: string | null;
  readonly name: string;
}

/**
 * COALEVELS-01 (Alex, 2026-11-27) — THE SUB-ACCOUNTS A SAVE ADDS. A stop's name IS its sub-account's (ledger.ts ledgerOf), so
 * for every placed NEW ONE-OFF, in the paste's order: its account — the pick's — and its Type. Where that account holds no
 * sub-account of that name (coa/subAccounts.ts subAccountNameKey) and none is listed yet for it, the Type is listed, with the
 * next code over the account's codes AND those listed before it for the account (nextSubCode; ONELIST-01, 2026-12-22: past 90, the lowest free from 01 to 99). None left: listed with
 * no code — said, and not written. A row placed on a stop that stands adds none: its stop's name is the plan's.
 */
export function chartAddsOf(placements: readonly PastePlacement[], context: Pick<PasteContext, 'subAccounts'>): PasteChartAdd[] {
  const adds: PasteChartAdd[] = [];
  for (const placement of placements) {
    if (placement.kind !== 'oneOff') continue;
    const { account, book, name } = placement;
    const key = subAccountNameKey(name);
    const heldOf = subAccountsFor(book, context.subAccounts).filter((sub) => sub.accountId === account.id);
    if (heldOf.some((sub) => subAccountNameKey(sub.name) === key)) continue;
    const listed = adds.filter((add) => add.accountId === account.id);
    if (listed.some((add) => subAccountNameKey(add.name) === key)) continue;
    const taken = [...heldOf.map((sub) => sub.code), ...listed.flatMap((add) => (add.code === null ? [] : [add.code]))];
    adds.push({ accountId: account.id, rendered: renderCode(account.code, book.entityType), code: nextSubCode(taken), name });
  }
  return adds;
}
/** The line over the additions, and an addition as its line says it: the account, then the code and the name — or, with no ten left, the name and why it is not written. */
export const PASTE_ADDS_WORDS = 'adds to the chart:';
export const chartAddWords = (add: PasteChartAdd): string => (add.code === null ? `${add.rendered} › ${add.name} — ${SUB_CODES_USED_UP_WORDS(add.rendered)}` : `${add.rendered} › ${add.code} ${add.name}`); // ONELIST-01 (2026-12-22): the used-up words name the account they are said of (subAccounts.ts) — the one code rule hands out the lowest free code past 90, so they are said only once every code from 01 to 99 is taken; on this line, so no line below moves

// ── THE LEAF'S OWN WORDS ────────────────────────────────────────────────────

export const PASTE_OPEN_WORDS = '+ paste rows from a sheet';
/** PASTE-02 (2026-11-27): '… nothing is written' until then — there was no save. */
export const PASTE_TITLE_WORDS = 'rows from your sheet — read and placed here; nothing is written until you save';
export const PASTE_HOW_WORDS = 'copy the rows in your sheet with its header row, and paste them here';
export const PASTE_READ_WORDS = 'read the rows';
export const PASTE_CLEAR_WORDS = 'clear';
export const PASTE_CLOSE_WORDS = 'close';
/** COALEVELS-01 (2026-11-27): the line over the picks says where a kind's pick starts (namedPicksOf) — 'where each kind of row goes — nothing is chosen for you' until then. */
export const PASTE_PICKS_WORDS = 'where each kind of row goes — a kind starts on the account your chart names as its Category; change any';
export const PASTE_NO_PICK_WORDS = '— pick —';
export const PASTE_ON_PLAN_WORDS = 'on your plan';
export const PASTE_ONE_OFF_WORDS = 'a one-off, under';
