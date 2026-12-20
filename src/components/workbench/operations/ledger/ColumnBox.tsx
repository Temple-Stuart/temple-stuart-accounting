/**
 * ColumnBox — THE ONE BOX OF A COLUMN of the time sheet (EDIT-01, Alex, 2026-11-28: "built like an excel table. Filterable, Editable, so I can
 * clean my data !!!").
 *
 * Lifted from the "+ expense" blank row (ExpenseForm.tsx ExpenseRow — its boxes, as SHEET-01 drew them): the blank row draws it under every
 * column he types, and a cell of the sheet draws it when it opens (LedgerSection.tsx) — one renderer, one set of words, one data attribute per
 * column. Each box is labelled by its column's own word (ledger.ts EXPENSE_FIELD_WORDS, ROW_TRIP_FIELD_WORDS; WENT — the sheet's alone, the
 * blank row draws none — by its head word) and carries data-ledger-expense-box with its field's name, as the blank row's boxes always did.
 * CATEGORY is the book's chart (routines/CoaSelect.tsx) inside a group that carries the box's word — CoaSelect takes no label of its own, nor
 * an open cell's keys or its leaving, so the group carries those too. ENTITY is the books, each by its sheet word — EDIT-04 (2026-11-29): on a
 * row whose CATEGORY holds a code, each other book's accounts under it (EntityAccountSelect.tsx), the CATEGORY picked there. VENDOR is ONE typed box over
 * the book's vendors (a datalist, its id the caller's) — VIA-01 (2026-11-30): and so is BOOKED VIA, its tag a box as INSTAGRAM TAG's. WENT is a choice: went · skipped · none. HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE are ONE box — 'hosting', HostBox.tsx — an open cell's alone: the blank row hosts nothing.
 *
 * The value is the caller's text, handed back whole on every change; the box reads nothing, writes nothing and stores nothing — SHEET-03 (2026-11-29): no
 * request is its own; CATEGORY hands CoaSelect the sheet's writer for its "+ add an account" (ledgerWrites.ts addExpenseAccount). An open cell
 * hands it its keys (Enter, Tab, Esc), its leaving and its focus; the blank row hands none — it draws exactly what it drew.
 */

'use client';

import { useEffect, useRef, type KeyboardEvent } from 'react';
import { BOOK_WORDS, CELL_WENT_NONE_WORDS, COVERS_BOX_WORDS, EXPENSE_FIELD_WORDS, coversPickOf, coversPickText, LOCATION_CLASSES, LOCATION_WORDS, NO_LOCATION_WORDS, ONE_TIME_WORDS, RECURRING_WORDS, ROW_TRIP_FIELD_WORDS, WENT_WORD, headWordOf, type HostColumn } from '@/lib/operations/ledger';
import { SKIPPED_WORD } from '@/lib/operations/stopRecord';
import type { PasteVendor } from '@/lib/operations/pasteRows';
import type { Entity } from '../EntitySelector';
import CoaSelect from '../routines/CoaSelect';
import EntityAccountSelect from './EntityAccountSelect';
import FrequencyBox from './FrequencyBox';
import HostBox from './HostBox';
import { addExpenseAccount } from './ledgerWrites';

/** A box in a cell: it takes the cell's width. */
const box = 'w-full min-w-[3.5rem] px-1 py-0.5 border border-border rounded text-xs bg-white';
const clockBox = `${box} font-mono tabular-nums`;

/** The columns that have a box — every column he types, and the blank row's DATE, ENTITY and the trip's three. */
export type BoxColumn = 'date' | 'start' | 'endDate' | 'end' | 'city' | 'region' | 'country' | 'location' | 'recurring' | 'frequency' | 'accountName' | 'book' | 'subAccountName' | 'description' | 'vendor' | 'instagramTag' | 'bookedVia' | 'bookedViaTag' | 'why' | 'went' | 'stars' | 'budget' | 'coversFrom' | 'coversTo' | 'covers' | 'actual' | 'notes' | 'what' | 'hosting'; // HOST-03 (2026-12-18): 'hosting' — the ONE box of a hosted event's four columns, as 'covers' is the box of two · RECWHAT-01 (2026-12-05): WHAT's box after NOTES', the same box · SHEET-02 (2026-11-29): LOGGED MIN's box left with its column; PART 2: END DATE's box after START TIME's; PART 3: RECURRING's and FREQUENCY's after LOCATION's

export interface ColumnBoxProps {
  readonly column: BoxColumn;
  /** The box's text, as typed. */
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** CATEGORY: the book whose chart it lists ('' — none yet: no account to pick). */
  readonly entityId?: string;
  /** ENTITY: the books, each named by its sheet word. */
  readonly books?: readonly Entity[];
  /** ENTITY (EDIT-04, 2026-11-29): the row's CATEGORY code — an open cell hands it; with one, each other book's accounts are listed under it. The blank row hands none. */
  readonly code?: string;
  /** VENDOR: the book's vendors, listed under the box, and the list's id. */
  readonly vendors?: readonly PasteVendor[];
  readonly listId?: string;
  /** HOST-03 (2026-12-18): 'hosting' — the column that was clicked, one of the event's four: its field takes the focus. */
  readonly part?: HostColumn;
  /** An open cell's keys and its leaving, and its focus when it opens — the sheet's cell hands them; the blank row hands none. */
  readonly onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
  readonly onBlur?: () => void;
  readonly autoFocus?: boolean;
}

/** A book by its sheet word — "word — name" when two books share a type; its own name when its type has no word (SHEET-01's rule, from the blank row). */
const bookWordsOf = (books: readonly Entity[]) => (e: Entity): string => {
  const word = (BOOK_WORDS as Readonly<Record<string, string | undefined>>)[e.entity_type];
  if (word === undefined) return e.name;
  return books.filter((other) => other.entity_type === e.entity_type).length > 1 ? `${word} — ${e.name}` : word;
};

export default function ColumnBox({ column, value, onChange, entityId, books, code, vendors, listId, part, onKeyDown, onBlur, autoFocus }: ColumnBoxProps) {
  // CATEGORY's select is CoaSelect's own: an open cell focuses it through its group.
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (column === 'accountName' && autoFocus === true) group.current?.querySelector('select')?.focus();
  }, [column, autoFocus]);
  const keys = { onKeyDown, onBlur, autoFocus };
  /** SHEET-03 (2026-11-29): CATEGORY's own Enter, once its new account is picked — the cell's Enter path saves it; the blank row's box holds no key. */
  const pressEnter = (): void => {
    if (group.current === null) throw new Error(`ColumnBox: ${headWordOf('accountName')}’s group is not drawn — no Enter to press`);
    group.current.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  };
  switch (column) {
    case 'date': return <input type="date" value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.day} className={box} data-ledger-expense-box="day" {...keys} />;
    case 'start': return <input type="text" inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value)} placeholder="HH:MM" maxLength={5} aria-label={EXPENSE_FIELD_WORDS.time} className={clockBox} data-ledger-expense-box="time" {...keys} />;
    case 'endDate': return <input type="date" value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.endDate} className={box} data-ledger-expense-box="endDate" {...keys} />;
    case 'end': return <input type="text" inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value)} placeholder="HH:MM" maxLength={5} aria-label={EXPENSE_FIELD_WORDS.end} className={clockBox} data-ledger-expense-box="end" {...keys} />;
    case 'city': return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} maxLength={80} aria-label={ROW_TRIP_FIELD_WORDS.city} className={box} data-ledger-expense-box="city" {...keys} />;
    case 'region': return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} maxLength={80} aria-label={ROW_TRIP_FIELD_WORDS.region} className={box} data-ledger-expense-box="region" {...keys} />;
    case 'country': return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} maxLength={80} aria-label={ROW_TRIP_FIELD_WORDS.country} className={box} data-ledger-expense-box="country" {...keys} />;
    case 'location': return <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.location} className={box} data-ledger-expense-box="location" {...keys}><option value="">{NO_LOCATION_WORDS}</option>{LOCATION_CLASSES.map((c) => <option key={c} value={c}>{LOCATION_WORDS[c]}</option>)}</select>;
    // SHEET-02 (2026-11-29) (PART 3): RECURRING — one-time first, as every row was; FREQUENCY — its own box (FrequencyBox), handed what every box is handed.
    case 'recurring': return <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.recurring} className={box} data-ledger-expense-box="recurring" {...keys}><option value={ONE_TIME_WORDS}>{ONE_TIME_WORDS}</option><option value={RECURRING_WORDS}>{RECURRING_WORDS}</option></select>;
    case 'frequency': return <FrequencyBox value={value} onChange={onChange} onKeyDown={onKeyDown} onBlur={onBlur} autoFocus={autoFocus} />;
    case 'accountName': {
      if (entityId === undefined) throw new Error(`ColumnBox: ${headWordOf('accountName')} lists a book’s chart — no book was handed in`);
      // SHEET-03 (Alex, 2026-11-29): and ADDS an account to it — "+ add an account" (CoaSelect's adds; the add is the sheet's writer, ledgerWrites.ts addExpenseAccount),
      // its form's sections and line by the book's type (coa/sections.ts — ADD-01, 2026-11-30; scheme.ts schemeHint until then), so the book is found among the books handed in; once added and picked, the box's own Enter: an
      // open cell saves by it (LedgerSection keyOf), the blank row's box has none — its draft holds the new CATEGORY. Its leaving is the group's: moving into the add
      // form is no leaving (FrequencyBox's idiom).
      const book = entityId === '' ? null : books === undefined ? undefined : books.find((b) => b.id === entityId);
      if (book === undefined) throw new Error(`ColumnBox: ${headWordOf('accountName')} adds to the book ${entityId}'s chart — it is not among the books handed in`);
      return <div ref={group} role="group" aria-label={EXPENSE_FIELD_WORDS.coa} data-ledger-expense-box="coa" onKeyDown={onKeyDown} onBlur={(e) => { if (onBlur !== undefined && !e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur(); }}><CoaSelect entityId={entityId} value={value} onChange={onChange} className={box} books={books} adds={book === null ? undefined : { add: addExpenseAccount, onAdded: pressEnter }} /></div>;
    }
    case 'book': {
      if (books === undefined || books.length === 0) throw new Error(`ColumnBox: ${headWordOf('book')} lists the books — none were handed in`);
      const bookWords = bookWordsOf(books);
      // EDIT-04 (2026-11-29): a row whose CATEGORY holds a code picks the CATEGORY in the new book; with no code, the books.
      if (code !== undefined && code !== '') return <EntityAccountSelect books={books} value={value} onChange={onChange} wordOf={bookWords} className={box} {...keys} />;
      return <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.book} className={box} data-ledger-expense-box="book" {...keys}>{books.map((e) => <option key={e.id} value={e.id}>{bookWords(e)}</option>)}</select>;
    }
    case 'subAccountName': return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} maxLength={200} aria-label={EXPENSE_FIELD_WORDS.name} className={box} data-ledger-expense-box="name" {...keys} />;
    case 'description': return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} maxLength={280} aria-label={EXPENSE_FIELD_WORDS.note} className={box} data-ledger-expense-box="note" {...keys} />;
    case 'vendor': {
      if (vendors === undefined || listId === undefined) throw new Error(`ColumnBox: ${headWordOf('vendor')} lists the book’s vendors — none were handed in`);
      return (
        <>
          <input type="text" list={listId} value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.vendor} className={box} data-ledger-expense-box="vendor" {...keys} />
          <datalist id={listId} data-ledger-expense-vendors>{vendors.map((v) => <option key={v.id} value={v.vendor_name} />)}</datalist>
        </>
      );
    }
    case 'instagramTag': return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} maxLength={31} aria-label={EXPENSE_FIELD_WORDS.tag} className={box} data-ledger-expense-box="tag" {...keys} />;
    // VIA-01 (Alex, 2026-11-30): BOOKED VIA is ONE typed box over the book's vendors, as VENDOR is; its tag a box as INSTAGRAM TAG is.
    case 'bookedVia': {
      if (vendors === undefined || listId === undefined) throw new Error(`ColumnBox: ${headWordOf('bookedVia')} lists the book’s vendors — none were handed in`);
      return (
        <>
          <input type="text" list={listId} value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.via} className={box} data-ledger-expense-box="via" {...keys} />
          <datalist id={listId} data-ledger-expense-vendors>{vendors.map((v) => <option key={v.id} value={v.vendor_name} />)}</datalist>
        </>
      );
    }
    case 'bookedViaTag': return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} maxLength={31} aria-label={EXPENSE_FIELD_WORDS.viaTag} className={box} data-ledger-expense-box="viaTag" {...keys} />;
    // PLANWHY-01 (2026-12-04): WHY — one line; its rule (planVendor.ts readPlanWhy) counts the characters and refuses by name, so the box cuts nothing. The note stands on its own
    // line: after a self-closing tag the source reader (sourceText.ts) reads a line's next slash as a pattern's end, and would keep a trailing note as code.
    case 'why': return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.why} className={box} data-ledger-expense-box="why" {...keys} />;
    case 'went': return <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={headWordOf('went')} className={box} data-ledger-expense-box="went" {...keys}><option value={WENT_WORD}>{WENT_WORD}</option><option value={SKIPPED_WORD}>{SKIPPED_WORD}</option><option value="">{CELL_WENT_NONE_WORDS}</option></select>;
    case 'stars': return <input type="text" inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value)} maxLength={1} aria-label={EXPENSE_FIELD_WORDS.stars} className={box} data-ledger-expense-box="stars" {...keys} />;
    case 'budget': return <input type="text" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.amount} className={clockBox} data-ledger-expense-box="amount" {...keys} />;
    // SHEET-03 (Alex, 2026-11-29): a booking's days — the blank row's two boxes; an open cell's ONE box holding both (COVERS — a group in FrequencyBox's idiom: its one
    // value read and written by ledger.ts coversPickOf / coversPickText, its leaving the whole group's — moving from one day to the other is no leaving).
    case 'coversFrom': return <input type="date" value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.coversFrom} className={box} data-ledger-expense-box="coversFrom" {...keys} />;
    case 'coversTo': return <input type="date" value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.coversTo} className={box} data-ledger-expense-box="coversTo" {...keys} />;
    case 'covers': {
      const pick = coversPickOf(value);
      if (pick === null) throw new Error(`ColumnBox: COVERS holds ${JSON.stringify(value)} — no text its box writes`);
      const put = (from: string, to: string): void => onChange(coversPickText({ from, to }));
      return (
        <span role="group" aria-label={COVERS_BOX_WORDS} data-ledger-expense-box="covers" onKeyDown={onKeyDown} onBlur={(e) => { if (onBlur !== undefined && !e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur(); }}>
          <input type="date" value={pick.from} onChange={(e) => put(e.target.value, pick.to)} aria-label={EXPENSE_FIELD_WORDS.coversFrom} className={box} data-ledger-covers-from autoFocus={autoFocus} />
          <input type="date" value={pick.to} onChange={(e) => put(pick.from, e.target.value)} aria-label={EXPENSE_FIELD_WORDS.coversTo} className={box} data-ledger-covers-to />
        </span>
      );
    }
    // HOST-03 (Alex, 2026-12-18): a row's hosted event — ONE box for its four columns (HostBox: the pick as one text, read and written by ledger.ts hostPickOf / hostPickText,
    // its leaving the whole group's); `part` is the column clicked. A value that is no pick is the caller's error, thrown by name there — as COVERS throws above.
    case 'hosting': {
      if (part === undefined) throw new Error('ColumnBox: a hosted event’s box opens from one of its four columns — none was handed in');
      return <HostBox value={value} onChange={onChange} onKeyDown={onKeyDown} onBlur={onBlur} autoFocus={autoFocus} at={part} />;
    }
    case 'actual': return <input type="text" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.actual} className={clockBox} data-ledger-expense-box="actual" {...keys} />;
    case 'notes': return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.notes} className={box} data-ledger-expense-box="notes" {...keys} />;
    case 'what': return <input type="text" value={value} onChange={(e) => onChange(e.target.value)} aria-label={EXPENSE_FIELD_WORDS.what} className={box} data-ledger-expense-box="what" {...keys} />;
    default: { const none: never = column; throw new Error(`ColumnBox: no box for the column ${String(none)}`); }
  }
}
