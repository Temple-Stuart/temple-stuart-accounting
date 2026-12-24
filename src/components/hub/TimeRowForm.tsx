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
 *   · EVENTEDIT-01 (2026-12-24) — OPENED ON A ROW (its `edit`: a one-time row of the time sheet, handed by the panel's Edit event), the form is
 *     that row's edit: every box starts as the row's own (src/lib/hub/eventEdit.ts editDraftOf), the title reads Edit event, the zone line is the
 *     row's own zone from the first draw, and the button reads Save changes, waiting on no browser zone. A typing keeps the boxes typed in
 *     (editTouched); START DATE, START TIME and END TIME carry the end with them (editTyped). SAVE CHANGES runs ledger/rowEdit.ts editRow once,
 *     the clock read when it is pressed: saved, the caller is told the day; stopped, the box it stopped at is marked and said with the boxes
 *     saved before it, the form filled again from the row as it now stands (editRefilled), the caller told of a part and the vendors read
 *     again; where no row came back, the form shuts and its other button reads Close.
 *   · EVENTEDIT-02 (2026-12-24) — OPENED ON A DAY OF A REPEATING ROW, Save changes asks which days before anything is sent (eventEdit.ts editAskOf):
 *     the time sheet's own question under the button, each answer it offers a button. An answer pressed takes the question away and runs the save with
 *     that reach; any typing takes it away, nothing sent. Where nothing typed in asks — and on a one-time row — the save runs at once, as it did.
 * It sends no request of its own and stores nothing in the browser: its state is React state. It wears the calendar's form look
 * (CorrectEventForm.tsx INPUT and LABEL) and the day card's (PUBLISH_BUTTON, SAID, STATE).
 */
import { useEffect, useState, type ReactNode } from 'react';
import CoaSelect from '@/components/workbench/operations/routines/CoaSelect';
import FrequencyBox from '@/components/workbench/operations/ledger/FrequencyBox';
import { addRow, readRowBooks, readRowVendors, type RowBooks } from '@/components/workbench/operations/ledger/rowAdd';
import { editRow, type RowEdit } from '@/components/workbench/operations/ledger/rowEdit';
import { INPUT, LABEL } from '@/components/hub/CorrectEventForm';
import { PUBLISH_BUTTON, SAID, STATE } from '@/components/hub/CalendarDayStory';
import { SECTION_HEADER } from '@/lib/ds';
import {
  ADD_EVENT_CANCEL_WORDS, ADD_EVENT_CLOSE_WORDS, ADD_EVENT_FIELD, ADD_EVENT_NOT_ADDED_WORDS, ADD_EVENT_PART_ADDED_WORDS, ADD_EVENT_SAVE_WORDS, ADD_EVENT_TITLE, ADD_EVENT_WIDE,
  addEventGroups, addEventThrownWords, bookWordsOf, firstBookOf, partAdded, refusedColumnOf, type AddEventColumn,
} from '@/lib/hub/addEvent';
import {
  EDIT_EVENT_SAVE_WORDS, EDIT_EVENT_TITLE, editAskOf, editBoxesOf, editDraftOf, editEventThrownWords, editRefilled, editSavedWords, editStoppedColumnOf, editStoppedWords, editTouched, editTyped, editZoneWords,
  type EditDraft,
} from '@/lib/hub/eventEdit';
import {
  EMPTY_EXPENSE, LOCATION_CLASSES, LOCATION_WORDS, NO_BOOK_WORDS, NO_LOCATION_WORDS, ONE_TIME_WORDS, RECURRING_WORDS, outcomeWords, zoneWords,
  type ExpenseDraft, type ExpenseField, type ExpenseOutcome,
} from '@/lib/operations/ledger';
import type { NewRowVendors } from '@/lib/operations/newRow';
import type { RowEditAsk, RowEditAt, RowEditReach } from '@/lib/operations/editedRow';

/** FREQUENCY's own box, dressed in the form's 11px mono: its selects, its inputs and its labels. */
const FREQUENCY_DRESS = '[&_select]:px-1.5 [&_select]:py-1 [&_select]:font-mono [&_select]:text-[11px] [&_input]:px-1.5 [&_input]:py-1 [&_input]:font-mono [&_input]:text-[11px] [&_label]:font-mono [&_label]:text-[11px] [&_label]:text-text-primary';
/** The list VENDOR types over — the draft's book's vendors. */
const VENDORS_LIST = 'time-form-vendors';
/** EVENTEDIT-02 (2026-12-24): an answer to the question of a day of a repeating row — the sheet's chip, as TimeRowBox.tsx draws its own answers, without its left margin. */
const ANSWER = 'rounded-full border border-border px-2 py-0.5 text-xs text-text-muted hover:bg-bg-row disabled:opacity-50';

export interface TimeRowFormProps {
  /** Cancel — or Close, once a run wrote in part: the form shuts. */
  readonly onCancel: () => void;
  /** The row was added whole: the day it sits on. */
  readonly onAdded: (day: string) => void;
  /** A run wrote in part: told once — the form is shut after it. */
  readonly onPartAdded: () => void;
  /** EVENTEDIT-01 (2026-12-24): the row the form is opened on — a one-time row of the time sheet, as the sheet's answer holds it (eventEdit.ts timeEditOf). Not handed, the form is the form of a new row, as it was. EVENTEDIT-02 (2026-12-24): a day of a repeating row too. */
  readonly edit?: RowEditAt;
}

export default function TimeRowForm({ onCancel, onAdded, onPartAdded, edit }: TimeRowFormProps) {
  const [zone, setZone] = useState<string | null>(null);
  const [books, setBooks] = useState<RowBooks>({ kind: 'reading' });
  const [vendors, setVendors] = useState<NewRowVendors>({ kind: 'reading' });
  const [draft, setDraft] = useState<ExpenseDraft>(edit === undefined ? EMPTY_EXPENSE : editDraftOf(edit).draft);
  const [vendorTyped, setVendorTyped] = useState(edit === undefined ? '' : editDraftOf(edit).vendor);
  // EVENTEDIT-01 (2026-12-24): an edit's three — the row as it stands, the boxes typed in, and what stopped the last run.
  const [at, setAt] = useState<RowEditAt | undefined>(edit);
  const [touched, setTouched] = useState<readonly AddEventColumn[]>([]);
  const [stopped, setStopped] = useState<Extract<RowEdit, { readonly kind: 'stopped' }> | null>(null);
  // EVENTEDIT-02 (2026-12-24): and what Save changes asked, until it is answered or a box is typed in.
  const [asking, setAsking] = useState<RowEditAsk | null>(null);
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

  /** SHUT: a run wrote in part — nothing more may be sent from this form; EVENTEDIT-01 (2026-12-24): or an edit's run stopped with no row to stand on. LOCKED: a run is out, or the form is shut. */
  const shut = (outcome !== null && partAdded(outcome)) || (stopped !== null && stopped.at === null);
  const locked = busy || shut;
  const refusedColumn = refusal !== null ? refusedColumnOf(refusal.field) : stopped === null ? null : editStoppedColumnOf(stopped.column); // EVENTEDIT-01 (2026-12-24): and the box an edit's run stopped at
  const bookVendors = vendors.kind === 'read' ? vendors.vendors.filter((v) => v.entity_id === draft.book) : [];

  /** Any edit clears the refusal and the thrown line — EVENTEDIT-02 (2026-12-24): and the question an edit asked — and the outcome, and what stopped an edit's run, unless the form is shut. */
  const cleared = (): void => { setRefusal(null); setThrown(null); setAsking(null); if (!shut) { setOutcome(null); setStopped(null); } };
  /** EVENTEDIT-01 (2026-12-24): a typing in an edit — the form after it, kept together with the boxes typed in (editTouched). */
  const typedIn = (after: EditDraft): void => { setTouched(editTouched(touched, { draft, vendor: vendorTyped }, after)); setDraft(after.draft); setVendorTyped(after.vendor); cleared(); };
  const set = (field: keyof ExpenseDraft) => (value: string): void => { if (at !== undefined) { typedIn({ draft: editTyped(draft, field, value), vendor: vendorTyped }); return; } setDraft((d) => ({ ...d, [field]: value })); cleared(); };
  /** RECURRENCE: anything but recurring clears FREQUENCY's pick in the same edit. */
  const setRecurring = (value: string): void => { if (at !== undefined) { typedIn({ draft: { ...draft, recurring: value, frequency: value === RECURRING_WORDS ? draft.frequency : '' }, vendor: vendorTyped }); return; } setDraft((d) => ({ ...d, recurring: value, frequency: value === RECURRING_WORDS ? d.frequency : '' })); cleared(); };
  const typeVendor = (value: string): void => { if (at !== undefined) { typedIn({ draft, vendor: value }); return; } setVendorTyped(value); cleared(); };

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

  /**
   * EVENTEDIT-01 (2026-12-24): SAVE CHANGES — the one write of an edit: editRow, once per press, with the clock read now, handed the seventeen
   * boxes as the form holds them and the boxes typed in. Saved, the caller is told the day. Stopped, the run is held and said; where it hands back
   * a row, the form takes that row and is filled again from it (editRefilled); where it saved any box, the caller is told of a part and the
   * vendors are read again — a vendor the run added is then one of the book's. Anything thrown is said where the form is, as Add event says it.
   * EVENTEDIT-02 (2026-12-24): `reach` is the answer to what the edit asked — null where it asked nothing — handed to editRow last.
   */
  const saveChanges = async (reach: RowEditReach | null): Promise<void> => {
    if (locked || at === undefined) return;
    setBusy(true);
    setThrown(null);
    setStopped(null);
    try {
      const edited = await editRow(at, editBoxesOf({ draft, vendor: vendorTyped }), touched, vendors, new Date(), reach);
      if (edited.kind === 'saved') { onAdded(edited.day); return; }
      setStopped(edited);
      if (edited.at !== null) {
        const refilled = editRefilled({ draft, vendor: vendorTyped }, touched, edited.at, edited.saved);
        setAt(edited.at);
        setDraft(refilled.held.draft);
        setVendorTyped(refilled.held.vendor);
        setTouched(refilled.touched);
      }
      if (edited.saved.length > 0) { onPartAdded(); setVendors(await readRowVendors()); }
    } catch (error) {
      setThrown(editEventThrownWords(error instanceof Error ? error.message : String(error)));
    } finally {
      setBusy(false);
    }
  };

  /**
   * EVENTEDIT-02 (2026-12-24): SAVE CHANGES, PRESSED — what the edit asks is read before anything is sent (editAskOf: the row as it stands, the form as
   * held, the boxes typed in). It asks nothing: the save, with no reach. Else nothing is sent — the thrown line and what stopped the last run are
   * cleared, and the question is held for its answer. What the rule throws is said where the form is, as a run's is.
   */
  const askThenSave = (): void => {
    if (locked || at === undefined) return;
    try {
      const asks = editAskOf(at, { draft, vendor: vendorTyped }, touched);
      if (asks === null) { void saveChanges(null); return; }
      setThrown(null);
      setStopped(null);
      setAsking(asks);
    } catch (error) {
      setThrown(editEventThrownWords(error instanceof Error ? error.message : String(error)));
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
    <div className="fixed inset-0 z-[70] flex overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={at === undefined ? ADD_EVENT_TITLE : EDIT_EVENT_TITLE} data-time-form-layer>
      <div className="m-auto w-full max-w-lg overflow-hidden rounded-lg border border-border bg-white shadow-sm" data-time-form>
        <div className={SECTION_HEADER}>
          <span>{at === undefined ? ADD_EVENT_TITLE : EDIT_EVENT_TITLE}</span>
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
            {at !== undefined ? <span className={STATE} data-time-form-zone>{editZoneWords(at.editing.zone)}</span> : zone !== null && <span className={STATE} data-time-form-zone>{zoneWords(zone)}</span>}
            <button type="button" onClick={() => { if (at === undefined) void add(); else askThenSave(); }} disabled={at === undefined ? locked || zone === null : locked} aria-busy={busy} className={`${PUBLISH_BUTTON} ml-auto`} data-time-form-submit>{at === undefined ? ADD_EVENT_SAVE_WORDS : EDIT_EVENT_SAVE_WORDS}</button>
          </div>
          {asking !== null && (
            <div role="alert" data-time-form-asks>
              <p className={SAID}>{asking.question}</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {asking.answers.map((answer) => (
                  <button key={answer.reach} type="button" onClick={() => { setAsking(null); void saveChanges(answer.reach); }} disabled={locked} className={ANSWER} data-time-form-reach={answer.reach}>{answer.words}</button>
                ))}
              </div>
            </div>
          )}
          {refusal !== null && <p className={SAID} role="alert" data-time-form-refused={refusal.field}>{refusal.message}</p>}
          {thrown !== null && <p className={SAID} role="alert" data-time-form-thrown>{thrown}</p>}
          {stopped !== null && (
            <div role="alert" data-time-form-stopped={stopped.column === null ? 'row' : stopped.column}>
              <p className={SAID}>{editStoppedWords(stopped.column, stopped.words)}</p>
              {stopped.saved.length > 0 && <p className={STATE} data-time-form-saved>{editSavedWords(stopped.saved)}</p>}
            </div>
          )}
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
