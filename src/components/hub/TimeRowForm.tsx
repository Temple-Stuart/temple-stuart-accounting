'use client';

/**
 * TimeRowForm (ADDEVENT-01, Alex, 2026-12-23) — THE FORM OF A NEW TIME ROW, on /calendar. "+ Add event" on the grid's toolbar opens it, and
 * its Add event adds a row of the time sheet: its boxes are the sheet's own columns, in the sheet's groups, under the sheet's names
 * (src/lib/hub/addEvent.ts), and the row is written through the sheet's own leaf (ledger/rowAdd.ts addRow — the blank row's rule, then
 * the writers "+ expense" takes, in its order). It is not EVENT-01's form: that one wrote a calendar row of its own and is gone
 * (ONEOFF-01). This one writes no calendar row.
 *   · ON OPENING it reads the browser's zone once, and the caller's books and vendors once each (rowAdd.ts readRowBooks, readRowVendors);
 *     once the books are in, a draft that holds no book takes the default one (addEvent.ts firstBookOf), shown in its box.
 *   · ADD EVENT runs addRow once, the clock read when it is pressed. A refusal marks its box, and its words stand below the button;
 *     nothing is sent. Saved, the caller is told the row's day. A run that stopped is said step by step: when no step was written the form
 *     stays open for another try; when one was, the form shuts — every box and the button — its other button reads Close, and the caller
 *     is told once, so a second press adds nothing. Anything thrown is said where the form is.
 * It sends no request of its own and stores nothing in the browser: its state is React state. It wears the calendar's form look
 * (CorrectEventForm.tsx INPUT and LABEL) and the day card's (PUBLISH_BUTTON, SAID, STATE).
 */
import { useEffect, useState, type ReactNode } from 'react';
import CoaSelect from '@/components/workbench/operations/routines/CoaSelect';
import FrequencyBox from '@/components/workbench/operations/ledger/FrequencyBox';
import { addRow, readRowBooks, readRowVendors, type RowBooks } from '@/components/workbench/operations/ledger/rowAdd';
import { INPUT, LABEL } from '@/components/hub/CorrectEventForm';
import { PUBLISH_BUTTON, SAID, STATE } from '@/components/hub/CalendarDayStory';
import { SECTION_HEADER } from '@/lib/ds';
import {
  ADD_EVENT_CANCEL_WORDS, ADD_EVENT_CLOSE_WORDS, ADD_EVENT_FIELD, ADD_EVENT_NOT_ADDED_WORDS, ADD_EVENT_PART_ADDED_WORDS, ADD_EVENT_SAVE_WORDS, ADD_EVENT_TITLE, ADD_EVENT_WIDE,
  addEventGroups, addEventThrownWords, bookWordsOf, firstBookOf, partAdded, refusedColumnOf, type AddEventColumn,
} from '@/lib/hub/addEvent';
import {
  EMPTY_EXPENSE, LOCATION_CLASSES, LOCATION_WORDS, NO_BOOK_WORDS, NO_LOCATION_WORDS, ONE_TIME_WORDS, RECURRING_WORDS, outcomeWords, zoneWords,
  type ExpenseDraft, type ExpenseField, type ExpenseOutcome,
} from '@/lib/operations/ledger';
import type { NewRowVendors } from '@/lib/operations/newRow';

/** FREQUENCY's own box, dressed in the form's 11px mono: its selects, its inputs and its labels. */
const FREQUENCY_DRESS = '[&_select]:px-1.5 [&_select]:py-1 [&_select]:font-mono [&_select]:text-[11px] [&_input]:px-1.5 [&_input]:py-1 [&_input]:font-mono [&_input]:text-[11px] [&_label]:font-mono [&_label]:text-[11px] [&_label]:text-text-primary';
/** The list VENDOR types over — the draft's book's vendors. */
const VENDORS_LIST = 'time-form-vendors';

export interface TimeRowFormProps {
  /** Cancel — or Close, once a run wrote in part: the form shuts. */
  readonly onCancel: () => void;
  /** The row was added whole: the day it sits on. */
  readonly onAdded: (day: string) => void;
  /** A run wrote in part: told once — the form is shut after it. */
  readonly onPartAdded: () => void;
}

export default function TimeRowForm({ onCancel, onAdded, onPartAdded }: TimeRowFormProps) {
  const [zone, setZone] = useState<string | null>(null);
  const [books, setBooks] = useState<RowBooks>({ kind: 'reading' });
  const [vendors, setVendors] = useState<NewRowVendors>({ kind: 'reading' });
  const [draft, setDraft] = useState<ExpenseDraft>(EMPTY_EXPENSE);
  const [vendorTyped, setVendorTyped] = useState('');
  const [refusal, setRefusal] = useState<{ readonly field: ExpenseField; readonly message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<readonly ExpenseOutcome[] | null>(null);
  const [thrown, setThrown] = useState<string | null>(null);

  // The browser's zone, read on mount only — the server render has no business guessing it.
  useEffect(() => { setZone(Intl.DateTimeFormat().resolvedOptions().timeZone); }, []);
  // The books and the vendors, each read once; an answer is kept only while the form is mounted.
  useEffect(() => {
    let live = true;
    void (async () => { const read = await readRowBooks(); if (live) setBooks(read); })();
    void (async () => { const read = await readRowVendors(); if (live) setVendors(read); })();
    return () => { live = false; };
  }, []);
  // The book: once the books are in, a draft that holds none takes the default one — shown in its box, never a hidden choice.
  useEffect(() => {
    if (books.kind !== 'read' || draft.book !== '') return;
    const first = firstBookOf(books.books);
    if (first !== '') setDraft((d) => (d.book === '' ? { ...d, book: first } : d));
  }, [books, draft.book]);

  /** SHUT: a run wrote in part — nothing more may be sent from this form. LOCKED: a run is out, or the form is shut. */
  const shut = outcome !== null && partAdded(outcome);
  const locked = busy || shut;
  const refusedColumn = refusal === null ? null : refusedColumnOf(refusal.field);
  const bookVendors = vendors.kind === 'read' ? vendors.vendors.filter((v) => v.entity_id === draft.book) : [];

  /** Any edit clears the refusal and the thrown line — and the outcome, unless the form is shut. */
  const cleared = (): void => { setRefusal(null); setThrown(null); if (!shut) setOutcome(null); };
  const set = (field: keyof ExpenseDraft) => (value: string): void => { setDraft((d) => ({ ...d, [field]: value })); cleared(); };
  /** RECURRENCE: anything but recurring clears FREQUENCY's pick in the same edit. */
  const setRecurring = (value: string): void => { setDraft((d) => ({ ...d, recurring: value, frequency: value === RECURRING_WORDS ? d.frequency : '' })); cleared(); };
  const typeVendor = (value: string): void => { setVendorTyped(value); cleared(); };

  /** ADD EVENT — the one write: addRow, once per press, with the clock read now. */
  const add = async (): Promise<void> => {
    if (locked || zone === null) return;
    setBusy(true);
    setRefusal(null);
    setThrown(null);
    setOutcome(null);
    try {
      const added = await addRow(draft, { vendor: vendorTyped, via: '' }, vendors, zone, new Date());
      if (added.kind === 'refused') { setRefusal({ field: added.field, message: added.message }); return; }
      if (added.saved) { onAdded(added.day); return; }
      setOutcome(added.outcome);
      if (partAdded(added.outcome)) onPartAdded();
    } catch (error) {
      setThrown(addEventThrownWords(error instanceof Error ? error.message : String(error)));
    } finally {
      setBusy(false);
    }
  };

  /** A box's class: the form's look, its edge red when the refusal is its own. */
  const boxClass = (column: AddEventColumn): string => (refusedColumn === column ? `${INPUT} border-status-danger` : INPUT);
  /** A box that takes nothing yet — FREQUENCY on a one-time row, ENTITY while the books are read. */
  const shutBox = (column: AddEventColumn, name: string): ReactNode => (
    <input id={`time-form-${column}`} type="text" className={`${boxClass(column)} opacity-40`} value="" readOnly disabled aria-label={name} data-time-form-box={column} />
  );

  const boxOf = (column: AddEventColumn, name: string): ReactNode => {
    const id = `time-form-${column}`;
    switch (column) {
      case 'date':
      case 'endDate':
        return <input id={id} type="date" className={boxClass(column)} value={draft[ADD_EVENT_FIELD[column]]} onChange={(e) => set(ADD_EVENT_FIELD[column])(e.target.value)} disabled={locked} data-time-form-box={column} />;
      case 'start':
      case 'end':
        return <input id={id} type="time" className={boxClass(column)} value={draft[ADD_EVENT_FIELD[column]]} onChange={(e) => set(ADD_EVENT_FIELD[column])(e.target.value)} disabled={locked} data-time-form-box={column} />;
      case 'recurring':
        return (
          <select id={id} className={boxClass(column)} value={draft.recurring} onChange={(e) => setRecurring(e.target.value)} disabled={locked} data-time-form-box={column}>
            <option value={ONE_TIME_WORDS}>{ONE_TIME_WORDS}</option>
            <option value={RECURRING_WORDS}>{RECURRING_WORDS}</option>
          </select>
        );
      case 'frequency':
        if (draft.recurring !== RECURRING_WORDS) return shutBox(column, name);
        return (
          <fieldset disabled={locked} className={refusedColumn === column ? `${FREQUENCY_DRESS} rounded border border-status-danger p-0.5` : FREQUENCY_DRESS} data-time-form-box={column}>
            <FrequencyBox value={draft.frequency} onChange={set('frequency')} />
          </fieldset>
        );
      case 'country':
      case 'region':
      case 'city':
      case 'subAccountName':
      case 'description':
      case 'instagramTag':
        return <input id={id} type="text" className={boxClass(column)} value={draft[ADD_EVENT_FIELD[column]]} onChange={(e) => set(ADD_EVENT_FIELD[column])(e.target.value)} disabled={locked} data-time-form-box={column} />;
      case 'budget':
        return <input id={id} type="text" inputMode="decimal" className={boxClass(column)} value={draft.amount} onChange={(e) => set('amount')(e.target.value)} disabled={locked} data-time-form-box={column} />;
      case 'location':
        return (
          <select id={id} className={boxClass(column)} value={draft.location} onChange={(e) => set('location')(e.target.value)} disabled={locked} data-time-form-box={column}>
            <option value="">{NO_LOCATION_WORDS}</option>
            {LOCATION_CLASSES.map((c) => <option key={c} value={c}>{LOCATION_WORDS[c]}</option>)}
          </select>
        );
      case 'book': {
        if (books.kind === 'reading') return shutBox(column, name);
        if (books.kind === 'failed') return <p className={SAID} role="alert" data-time-form-box={column} data-time-form-books-failed>{books.words}</p>;
        if (books.books.length === 0) return <p className={SAID} data-time-form-box={column} data-time-form-no-book>{NO_BOOK_WORDS}</p>;
        const bookWords = bookWordsOf(books.books);
        return (
          <select id={id} className={boxClass(column)} value={draft.book} onChange={(e) => set('book')(e.target.value)} disabled={locked} data-time-form-box={column}>
            {books.books.map((b) => <option key={b.id} value={b.id}>{bookWords(b)}</option>)}
          </select>
        );
      }
      case 'accountName':
        return (
          <div role="group" aria-label={name} data-time-form-box={column}>
            <CoaSelect entityId={draft.book} value={draft.coa} onChange={set('coa')} className={boxClass(column)} disabled={locked} books={books.kind === 'read' ? books.books : undefined} />
          </div>
        );
      case 'vendor':
        return (
          <>
            <input id={id} type="text" list={VENDORS_LIST} className={boxClass(column)} value={vendorTyped} onChange={(e) => typeVendor(e.target.value)} disabled={locked} data-time-form-box={column} />
            <datalist id={VENDORS_LIST} data-time-form-vendors>{bookVendors.map((v) => <option key={v.id} value={v.vendor_name} />)}</datalist>
            {vendors.kind === 'failed' && <p className={SAID} role="alert" data-time-form-vendors-failed>{vendors.words}</p>}
          </>
        );
      default: { const none: never = column; throw new Error(`TimeRowForm: no box for the column ${String(none)}`); }
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={ADD_EVENT_TITLE} data-time-form-layer>
      <div className="m-auto w-full max-w-lg overflow-hidden rounded-lg border border-border bg-white shadow-sm" data-time-form>
        <div className={SECTION_HEADER}>
          <span>{ADD_EVENT_TITLE}</span>
          <button type="button" onClick={onCancel} disabled={busy} className="rounded bg-bg-row px-2 py-0.5 text-[10px] font-semibold text-text-muted hover:bg-border disabled:opacity-50" data-time-form-cancel>
            {shut ? ADD_EVENT_CLOSE_WORDS : ADD_EVENT_CANCEL_WORDS}
          </button>
        </div>
        <div className="space-y-3 bg-white px-4 py-3">
          {addEventGroups().map((group) => (
            <div key={group.name} data-time-form-group={group.name}>
              <p className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-purple">{group.name}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {group.boxes.map((b) => (
                  <div key={b.column} className={ADD_EVENT_WIDE.includes(b.column) ? 'col-span-2' : undefined}>
                    <label className={LABEL} htmlFor={`time-form-${b.column}`}>{b.name}</label>
                    {boxOf(b.column, b.name)}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {zone !== null && <span className={STATE} data-time-form-zone>{zoneWords(zone)}</span>}
            <button type="button" onClick={() => { void add(); }} disabled={locked || zone === null} aria-busy={busy} className={`${PUBLISH_BUTTON} ml-auto`} data-time-form-submit>{ADD_EVENT_SAVE_WORDS}</button>
          </div>
          {refusal !== null && <p className={SAID} role="alert" data-time-form-refused={refusal.field}>{refusal.message}</p>}
          {thrown !== null && <p className={SAID} role="alert" data-time-form-thrown>{thrown}</p>}
          {outcome !== null && (
            <div role="alert" data-time-form-outcome={shut ? 'part' : 'none'}>
              <p className={SAID}>{shut ? ADD_EVENT_PART_ADDED_WORDS : ADD_EVENT_NOT_ADDED_WORDS}</p>
              <ul className="mt-1 space-y-0.5 font-mono text-[10px]">
                {outcome.map((o) => <li key={o.step} className={o.state === 'failed' ? 'text-status-danger' : 'text-text-muted'} data-time-form-step={o.step} data-time-form-state={o.state}>{outcomeWords(o)}</li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
