/**
 * ExpenseForm — "+ expense" on the task ledger (RETRO-01, Alex, 2026-10-16: the city ledger; LEDGER-02, Alex, 2026-10-19: renamed — it is a task ledger).
 *
 * "He also wants to add an expense straight from the ledger and have it land on
 * that day's card." A form: day, time, name, amount, COA, book, vendor
 * (optional — one of the book's, or a new name), actual, stars, note; the zone
 * is the viewer's browser zone, shown. Save runs the writes in order, each
 * through its existing route (ledgerWrites.ts; the record through the stops'
 * one writer): the one-off stop with its one line, the line read back, the
 * vendor added when a new name was given, the vendor on the line's occurrence
 * when one was given, the record. The rule and every body are
 * src/lib/operations/ledger.ts's (expenseInput, oneOffBody, vendorBody,
 * recordBody); every sentence is its words. A failure stops at its step: the
 * outcome lists every step — written, not written with the route's words,
 * not tried, or none given — never a silent retry, never a silent roll-back.
 * On success the caller is told the day (the ledger reads again; the card is
 * told through dayWritten.ts). The books are the provider's list (the entity
 * selector's choice is not read); the COA list is the book's (CoaSelect).
 * Nothing is stored in the browser.
 *
 * SHEET-01 (Alex, 2026-11-28) — "+ EXPENSE" IS THE SHEET'S BLANK ROW. "+ expense" (ExpenseOpen) opens a blank row at the TOP of the time
 * sheet's table — ExpenseRow, handed to the shared table as its `first` (LedgerSection.tsx) — and the next tap shuts it. The row is one
 * cell under every column of the sheet, drawn from LEDGER_COLUMNS: a box under every column he types (DATE, START, END, LOCATION,
 * CATEGORY, ENTITY, TYPE, ITEMS, VENDOR, INSTAGRAM TAG, STARS, LOGGED MIN, BUDGET, ACTUAL, NOTES); DAY and PLANNED MIN worked out as he
 * types; WENT, COA, VARIANCE, MATCH and UNDER / OVER the sheet's blank until the row is saved. CITY · REGION · COUNTRY are the draft's own
 * three boxes, empty to start (ROWPLACE-01, 2026-11-30): the row's own place, saved with the stop (ledger.ts oneOffBody) — they read the trip
 * covering DATE and wrote a trip first, from DATE to TRIP ENDS (SHEET-01, HANDOFF-01), until then; "+ expense" reads and writes no trip. VENDOR is ONE typed box over the book's vendors — the
 * directory's GET (week/weekReads.ts readJson), read by the paste's own rule (pasteRows.ts vendorsOf, with the tag each carries; one of
 * the book's by pastedVendorOf, else new) in place of the Budget's useDirectory. Under the row: save, cancel, the zone, the
 * refusal and what each write did, in EXPENSE_STEPS' order — the stop, its line, END's minutes, the vendor added, the vendor
 * set, the tag (only on a vendor that carries none), the record (now carrying NOTES and LOGGED MIN). Enter in a box saves; after a save
 * the row clears (the book and the three place boxes kept), stays open, and the vendors are read again. Every sentence is ledger.ts's or a rule file's.
 */

'use client';

import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cellClass as cell } from '@/components/table/DataTable';
import { isIsoDay } from '@/lib/budget/days';
// HANDOFF-01 (2026-11-30): BLANK stood here for a covering trip's missing part; the place cells are boxes on every day now. The line keeps the file's line count, so ExpenseRow keeps the line the registry cites.
import {
  CANCEL_EXPENSE_WORDS, COVERS_SHARE_WORDS, EMPTY_EXPENSE, EXPENSE_WORDS, LEDGER_COLUMNS, NO_BOOK_WORDS, headWordOf,
  ROW_LATER_MARK, ROW_LATER_WORDS, SAVE_EXPENSE_WORDS, TAG_SAME_WORDS, TAG_STANDS_WORDS, VENDORS_LOADING_WORDS,
  dayLongWords, expenseInput, expenseLandedWords, oneOffBody, outcomeWords, recordBody, vendorBody, withGroupLine, withNotTried, zoneWords, // SHEETGROUPS-01 (2026-12-21): and a cell's class with its group's line
  type ExpenseDraft, type ExpenseField, type ExpenseOutcome, type LedgerColumn,
} from '@/lib/operations/ledger';
import { pastedVendorOf, vendorsOf, vendorsUnreadWords, type PasteVendor } from '@/lib/operations/pasteRows';
import { instagramTagKey } from '@/lib/operations/planVendor';
// ROWPLACE-01 (2026-11-30): the stays' loading words and row stood here — "+ expense" reads no trip. This line keeps the file's line count, so ExpenseRow keeps the line the registry cites.
// ROWPLACE-01 (2026-11-30): the day card's stays reader (day/dayReads.ts readStays) stood here — the trip covering DATE is read no more.
import { useOperationsEntity } from '../EntitySelector';
import ColumnBox from './ColumnBox'; // EDIT-01 (2026-11-28): the one box of a column — this row's boxes, and the sheet's open cell
import { setStopRecord } from '../stops/stopWrites';
// ROWPLACE-01 (2026-11-30): the stays' one writer (stays/stayWrites.ts createStay) stood here — "+ expense" writes no trip.
import { readJson } from '../week/weekReads';
import { addVendor, createOneOff, readOneOffLine, setLineMinutes, setVendor, setVendorTag } from './ledgerWrites';

const chip = 'px-2 py-0.5 border border-border rounded hover:bg-bg-row text-xs disabled:opacity-50';
/** The chip while the row is open — pressed: outlined in the brand's ink, no dark fill. Typed whole. */
const chipOn = 'px-2 py-0.5 border border-brand-purple text-brand-purple font-semibold rounded text-xs';
// EDIT-01 (Alex, 2026-11-28): the boxes' two classes stood here; they went with the boxes to ColumnBox.tsx — the one box of a column, which this
// row draws under every column he types and the sheet draws in a cell that opens. These three lines keep the file's line count, so ExpenseRow
// keeps the line the registry cites.
/** The blank row's light tint — both its rows. */
const ROW_TINT = 'bg-amber-50';

/** The vendors as read: still reading, read, or not readable — said in the read's own words, never taken as none. */
type VendorsRead = { readonly kind: 'reading' } | { readonly kind: 'read'; readonly vendors: readonly PasteVendor[] } | { readonly kind: 'failed'; readonly words: string };
// ROWPLACE-01 (2026-11-30): TripRead stood here — the trip covering DATE: no DATE yet, reading, read, or not readable. These two lines keep the file's
// line count, so ExpenseRow keeps the line the registry cites (ExpenseForm.tsx:78).

/** "+ expense" — one tap opens the blank row at the top of the table, the next shuts it. */
export function ExpenseOpen({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return <button type="button" className={open ? chipOn : chip} onClick={onToggle} aria-pressed={open} data-ledger-expense-open>{EXPENSE_WORDS}</button>;
}

/** THE BLANK ROW and the row beneath it — mounted only while "+ expense" is open; the reads run then, not before. */
export default function ExpenseRow({ onWritten, close }: { onWritten: (day: string) => void; close: () => void }) {
  const { entities } = useOperationsEntity();
  const [zone, setZone] = useState<string | null>(null);
  const [draft, setDraft] = useState<ExpenseDraft>(EMPTY_EXPENSE);
  const [vendorTyped, setVendorTyped] = useState(''); const [viaTyped, setViaTyped] = useState(''); // VIA-01 (2026-11-30): and BOOKED VIA, typed as VENDOR is
  // ROWPLACE-01 (2026-11-30): the row's trip boxes stood here (RowTripDraft) — the three place boxes are the draft's own now.
  const [vendorsRead, setVendorsRead] = useState<VendorsRead>({ kind: 'reading' });
  // ROWPLACE-01 (2026-11-30): the trip read for DATE stood here.
  /** Bumped after a save: the vendors are read again (the trip covering DATE too, until ROWPLACE-01). */
  const [reads, setReads] = useState(0);
  const [refusal, setRefusal] = useState<{ readonly field: ExpenseField; readonly message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<readonly ExpenseOutcome[] | null>(null);
  const [landed, setLanded] = useState<string | null>(null);

  // The browser's zone, read on mount only — the server render has no business guessing it.
  useEffect(() => { setZone(Intl.DateTimeFormat().resolvedOptions().timeZone); }, []);
  // The book: the default one once the list is in, shown in its box — never a hidden choice.
  useEffect(() => {
    if (draft.book !== '' || entities.length === 0) return;
    const first = entities.find((e) => e.is_default) ?? entities[0];
    setDraft((d) => (d.book === '' ? { ...d, book: first.id } : d));
  }, [entities, draft.book]);
  // The vendors: the directory's GET, read by the paste's rule — each with the tag it carries. Read again after a save.
  useEffect(() => {
    let live = true;
    setVendorsRead({ kind: 'reading' });
    void (async () => {
      const listed = await readJson('/api/operations/vendor-directory');
      if (!live) return;
      if (!listed.ok) { setVendorsRead({ kind: 'failed', words: vendorsUnreadWords(listed.words) }); return; }
      const read = vendorsOf(listed.value);
      setVendorsRead(read.ok ? { kind: 'read', vendors: read.vendors } : { kind: 'failed', words: vendorsUnreadWords(read.words) });
    })();
    return () => { live = false; };
  }, [reads]);
  // ROWPLACE-01 (2026-11-30): the trip covering DATE was read here, and its place opened the three boxes — the boxes are the draft's, empty to start.

  const set = (field: keyof ExpenseDraft) => (value: string) => setDraft((d) => ({ ...d, [field]: value }));
  // ROWPLACE-01 (2026-11-30): setDay (DATE, with TRIP ENDS following it), setTripBox and the trip's plan for the line stood here — DATE is set as every box is.
  const vendors = vendorsRead.kind === 'read' ? vendorsRead.vendors.filter((v) => v.entity_id === draft.book) : [];
  // RECUR-02 (Alex, 2026-12-01): A RECURRING ROW WITHIN ITS COVERS SAYS ITS SHARE BEFORE ANY SAVE — the rule's own value, read as he types, the VENDOR typed
  // among the boxes as its name (the save reads it by the paste's rule; the share is the same either way). The line stands while the row reads with a share.
  const said = zone === null ? null : expenseInput({ ...draft, vendorName: vendorTyped, viaName: viaTyped }, zone, new Date());

  const save = async () => {
    if (busy || zone === null) return;
    const refuse = (field: ExpenseField, message: string) => setRefusal({ field, message });
    // ROWPLACE-01 (2026-11-30): THE TRIP was read first here — the row's trip planned, its refusal said, nothing written; the row's own place is three boxes the rule reads now (2).
    // (1) VENDOR, typed — one of the book's by the paste's own rule, else new; none typed, none. A name typed while the vendors are unread is refused, never guessed. VIA-01 (2026-11-30): BOOKED VIA, typed, the same way, after it.
    const pick = (text: string, field: 'vendor' | 'via'): { readonly id: string; readonly name: string; readonly carries: string | null } | null => {
      const typed = text.trim();
      if (typed === '') return { id: '', name: '', carries: null };
      if (vendorsRead.kind === 'reading') { refuse(field, VENDORS_LOADING_WORDS); return null; }
      if (vendorsRead.kind === 'failed') { refuse(field, vendorsRead.words); return null; }
      const picked = pastedVendorOf(typed, { id: draft.book }, vendorsRead.vendors);
      if (picked.kind === 'own') {
        const own = vendorsRead.vendors.find((v) => v.id === picked.id);
        if (own === undefined) throw new Error(`ExpenseForm: the vendor ${picked.id} the rule picked is not among the vendors read`);
        return { id: own.id, name: '', carries: own.instagram_tag };
      }
      return { id: '', name: picked.kind === 'new' ? picked.name : '', carries: null };
    };
    const pickedVendor = pick(vendorTyped, 'vendor');
    if (pickedVendor === null) return;
    const pickedVia = pick(viaTyped, 'via');
    if (pickedVia === null) return; const { id: vendorId, name: vendorName, carries } = pickedVendor; const { id: viaId, name: viaName, carries: viaCarries } = pickedVia;
    // (2) THE RULE — every box, the first bad one named; CITY · REGION · COUNTRY among them (ROWPLACE-01, rowPlaceInput).
    const read = expenseInput({ ...draft, vendorId, vendorName, viaId, viaName }, zone, new Date());
    if (!read.ok) { refuse(read.field, read.message); return; }
    setRefusal(null);
    setBusy(true);
    setOutcome(null);
    setLanded(null);
    const v = read.value;
    const done: ExpenseOutcome[] = [];
    const failed = (step: ExpenseOutcome['step'], words: string) => { done.push({ step, state: 'failed', words }); setOutcome(withNotTried(done)); };
    try {
      // ROWPLACE-01 (2026-11-30): 1. THE TRIP was written first here (stays/stayWrites.ts createStay), or a day handed off — the row's own place rides the stop's create now (oneOffBody).
      // 1. The one-off stop, with its one line — its place among its fields; the line read back.
      const created = await createOneOff(oneOffBody(v));
      if (!created.ok) { failed('stop', created.words); return; }
      done.push({ step: 'stop', state: 'written', words: '' });
      const line = await readOneOffLine(created.value.routineId);
      if (!line.ok) { failed('line', line.words); return; }
      done.push({ step: 'line', state: 'written', words: '' });
      // 2. END's minutes, on the line; no END, not asked.
      if (v.minutes !== null) {
        const timed = await setLineMinutes(line.value.lineId, v.minutes);
        if (!timed.ok) { failed('minutes', timed.words); return; }
        done.push({ step: 'minutes', state: 'written', words: '' });
      } else {
        done.push({ step: 'minutes', state: 'not asked', words: '' });
      }
      // 3. The vendor — added when a new name was typed, then set on the line's occurrence; none typed, none asked. SHEET-04 (2026-11-30): its one write carries the stop's planned items when the stop takes no record (vendorBody).
      let onStop: string | null = v.vendor.kind === 'existing' ? v.vendor.id : null;
      if (v.vendor.kind === 'new') {
        const added = await addVendor(v.bookId, v.vendor.name);
        if (!added.ok) { failed('directory', added.words); return; }
        done.push({ step: 'directory', state: 'written', words: '' });
        onStop = added.value.vendorId;
      } else {
        done.push({ step: 'directory', state: 'not asked', words: '' });
      } let viaOnStop: string | null = v.via.kind === 'existing' ? v.via.id : null; if (v.via.kind === 'new') { const addedVia = await addVendor(v.bookId, v.via.name); if (!addedVia.ok) { failed('viaDirectory', addedVia.words); return; } done.push({ step: 'viaDirectory', state: 'written', words: '' }); viaOnStop = addedVia.value.vendorId; } else { done.push({ step: 'viaDirectory', state: 'not asked', words: '' }); } // VIA-01 (2026-11-30): 3b. the booked via — added to the book after the vendor when a new name was typed; none typed, none asked
      if (onStop !== null) {
        const setAnswer = await setVendor(vendorBody(v, line.value.lineId, onStop, viaOnStop)); // VIA-01 (2026-11-30): the one write carries the booked via with the vendor
        if (!setAnswer.ok) { failed('vendor', setAnswer.words); return; }
        done.push({ step: 'vendor', state: 'written', words: '' });
      } else {
        if (v.items !== null) throw new Error(`ExpenseForm: planned ${headWordOf('description')} with no vendor on the stop — the rule refuses them before any write (ITEMS_PLANNED_NO_VENDOR_WORDS)`); if (viaOnStop !== null) throw new Error(`ExpenseForm: a ${headWordOf('bookedVia')} with no vendor on the stop — the rule refuses one before any write (VIA_NEEDS_VENDOR_WORDS)`); done.push({ step: 'vendor', state: 'not asked', words: '' });
      }
      // 4. The tag — only on a vendor that carries none; one that carries one STANDS, said in its own words; none typed, not asked.
      if (v.tag === null) {
        done.push({ step: 'tag', state: 'not asked', words: '' });
      } else if (onStop === null) {
        throw new Error(`ExpenseForm: a ${headWordOf('instagramTag')} with no vendor on the stop — the rule refuses one before any write (TAG_NEEDS_VENDOR_WORDS)`);
      } else if (carries !== null) {
        done.push({ step: 'tag', state: 'stands', words: instagramTagKey(carries) === instagramTagKey(v.tag) ? TAG_SAME_WORDS(v.tag) : TAG_STANDS_WORDS(carries) });
      } else {
        const tagged = await setVendorTag(onStop, v.tag);
        if (!tagged.ok) { failed('tag', tagged.words); return; }
        done.push({ step: 'tag', state: 'written', words: '' });
      } if (v.viaTag === null) { done.push({ step: 'viaTag', state: 'not asked', words: '' }); } else if (viaOnStop === null) { throw new Error(`ExpenseForm: a ${headWordOf('bookedViaTag')} with no booked via on the stop — the rule refuses one before any write (VIA_TAG_NEEDS_VIA_WORDS)`); } else if (viaCarries !== null) { done.push({ step: 'viaTag', state: 'stands', words: instagramTagKey(viaCarries) === instagramTagKey(v.viaTag) ? TAG_SAME_WORDS(v.viaTag) : TAG_STANDS_WORDS(viaCarries) }); } else { const viaTagged = await setVendorTag(viaOnStop, v.viaTag); if (!viaTagged.ok) { failed('viaTag', viaTagged.words); return; } done.push({ step: 'viaTag', state: 'written', words: '' }); } // VIA-01 (2026-11-30): 4b. the booked via's tag — only on a booked via that carries none; one that carries one STANDS; none typed, not asked
      // 5. The record, through the one writer — a charge on its date takes none, a stop ahead is planned, else the record with its NOTES and LOGGED MIN.
      if (v.allDay) {
        done.push({ step: 'record', state: 'charge', words: '' });
      } else if (v.ahead) {
        done.push({ step: 'record', state: 'ahead', words: '' });
      } else {
        let record: Awaited<ReturnType<typeof setStopRecord>>;
        try {
          record = await setStopRecord(recordBody(v, line.value.lineId));
        } catch (error) {
          failed('record', error instanceof Error ? error.message : String(error));
          return;
        }
        if (!record.ok) { failed('record', record.message); return; }
        done.push({ step: 'record', state: 'written', words: '' });
      }
      setOutcome(done);
      setLanded(v.day);
      // The row clears — the book and the three place boxes kept (ROWPLACE-01, 2026-11-30: the book alone until then) — and stays open for the next one; the vendors are read again.
      setDraft((d) => ({ ...EMPTY_EXPENSE, book: d.book, city: d.city, region: d.region, country: d.country }));
      setVendorTyped(''); setViaTyped('');
      setReads((n) => n + 1);
      onWritten(v.day);
    } finally {
      setBusy(false);
    }
  };

  /** Enter in a box saves. */
  const onKeyDown = (e: KeyboardEvent<HTMLTableRowElement>) => {
    if (e.key !== 'Enter') return;
    const target = e.target as HTMLElement;
    if (target.tagName !== 'INPUT' && target.tagName !== 'SELECT') return;
    e.preventDefault();
    void save();
  };

  /** What stands under one column of the sheet — a box he types, the rule's work as he types, or the sheet's blank until the row is saved (ROWPLACE-01, 2026-11-30: the covering trip's place too, until then). */
  const cellOf = (key: LedgerColumn): ReactNode => {
    switch (key) {
      case 'day': return isIsoDay(draft.day) ? dayLongWords(draft.day) : null;
      case 'date': return <ColumnBox column="date" value={draft.day} onChange={set('day')} />;
      case 'start': return <ColumnBox column="start" value={draft.time} onChange={set('time')} />;
      case 'endDate': return <ColumnBox column="endDate" value={draft.endDate} onChange={set('endDate')} />; // SHEET-02 (2026-11-29) (PART 2): its box — blank for its START DATE
      case 'end': return <ColumnBox column="end" value={draft.end} onChange={set('end')} />;
      // ROWPLACE-01 (Alex, 2026-11-30): CITY · REGION · COUNTRY are the draft's own three boxes — the row's own place, empty to start, kept after a save; the
      // trip covering DATE opened them holding its place, and its read's failure stood under CITY, until then (HANDOFF-01).
      case 'city': return <ColumnBox column="city" value={draft.city} onChange={set('city')} />;
      case 'region': return <ColumnBox column="region" value={draft.region} onChange={set('region')} />;
      case 'country': return <ColumnBox column="country" value={draft.country} onChange={set('country')} />;
      case 'location': return <ColumnBox column="location" value={draft.location} onChange={set('location')} />;
      case 'recurring': return <ColumnBox column="recurring" value={draft.recurring} onChange={set('recurring')} />; // SHEET-02 (2026-11-29) (PART 3): one-time first
      case 'frequency': return <ColumnBox column="frequency" value={draft.frequency} onChange={set('frequency')} />; // SHEET-02 (2026-11-29) (PART 3): its box — a recurring row's rule
      // CATEGORY is the book's chart, in a group that carries the box's word (ColumnBox).
      case 'accountName': return <ColumnBox column="accountName" value={draft.coa} onChange={set('coa')} entityId={draft.book} books={entities} />; // SHEET-03 (2026-11-29): and the books — a new account becomes the draft's CATEGORY
      case 'book': return entities.length === 0
        ? <span className="text-brand-amber" data-ledger-expense-no-book>{NO_BOOK_WORDS}</span>
        : <ColumnBox column="book" value={draft.book} onChange={set('book')} books={entities} />;
      case 'subAccountName': return <ColumnBox column="subAccountName" value={draft.name} onChange={set('name')} />;
      case 'description': return <ColumnBox column="description" value={draft.note} onChange={set('note')} />;
      case 'vendor': return <ColumnBox column="vendor" value={vendorTyped} onChange={setVendorTyped} vendors={vendors} listId="ledger-expense-vendors" />;
      case 'instagramTag': return <ColumnBox column="instagramTag" value={draft.tag} onChange={set('tag')} />; case 'bookedVia': return <ColumnBox column="bookedVia" value={viaTyped} onChange={setViaTyped} vendors={vendors} listId="ledger-expense-via-vendors" />; case 'bookedViaTag': return <ColumnBox column="bookedViaTag" value={draft.viaTag} onChange={set('viaTag')} />; case 'why': return <ColumnBox column="why" value={draft.why} onChange={set('why')} />; // PLANWHY-01 (2026-12-04): WHY's box after BOOKED VIA INSTAGRAM TAG's, on this line · VIA-01 (2026-11-30): BOOKED VIA over the book's vendors, as VENDOR; its tag as INSTAGRAM TAG
      case 'host': /* HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE stand on WENT's line, before it, each with WENT's mark and words — a new row hosts nothing until it is saved; WENT stood alone here until then. This note stands before the line's first closing tag: the source reader (sourceText.ts) pairs them, and a note after the fifth would be read as code */ return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>; case 'spots': return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>; case 'rsvpBy': return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>; case 'invite': return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>; case 'went': return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>;
      case 'stars': return <ColumnBox column="stars" value={draft.stars} onChange={set('stars')} />;
      // SHEET-02 (Alex, 2026-11-29): PLANNED MIN and LOGGED MIN stood here until they left the sheet; END DATE (after START TIME) has its box since PART 2, RECURRING and FREQUENCY (after LOCATION) theirs since PART 3.
      case 'account': return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>;
      case 'budget': return <ColumnBox column="budget" value={draft.amount} onChange={set('amount')} />;
      // SHEET-03 (Alex, 2026-11-29): a booking's days — two boxes after BUDGET; DAYS and DAILY COST are worked out once the row is saved.
      case 'coversFrom': return <ColumnBox column="coversFrom" value={draft.coversFrom} onChange={set('coversFrom')} />;
      case 'coversTo': return <ColumnBox column="coversTo" value={draft.coversTo} onChange={set('coversTo')} />;
      case 'days': return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>;
      case 'dailyCost': return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>;
      case 'actual': return <ColumnBox column="actual" value={draft.actual} onChange={set('actual')} />;
      case 'variance': return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>;
      case 'match': return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>;
      case 'underOver': return <span title={ROW_LATER_WORDS} data-ledger-expense-later>{ROW_LATER_MARK}</span>;
      case 'notes': return <ColumnBox column="notes" value={draft.notes} onChange={set('notes')} />;
      case 'what': return <ColumnBox column="what" value={draft.what} onChange={set('what')} />;
      default: { const none: never = key; throw new Error(`ExpenseForm: no cell for the column ${String(none)}`); }
    }
  };

  return (
    <>
      <tr className={`border-t border-border ${ROW_TINT}`} onKeyDown={onKeyDown} data-ledger-expense-form>
        {/* SHEETGROUPS-01 (Alex, 2026-12-21): the cells in LEDGER_COLUMNS' order, the groups' — the first of every group after the first carries its group's line (ledger.ts withGroupLine); every other cell's class as it was */}{LEDGER_COLUMNS.map((key) => <td key={key} className={withGroupLine(key, `${cell} align-middle`)} data-ledger-expense-cell={key}>{cellOf(key)}</td>)}
      </tr>
      <tr className={`border-t border-border ${ROW_TINT}`} data-ledger-expense-said>
        <td colSpan={LEDGER_COLUMNS.length} className={cell}>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button type="button" className={chip} disabled={busy || zone === null} aria-busy={busy} onClick={save} data-ledger-expense-save>{SAVE_EXPENSE_WORDS}</button>
            <button type="button" className={chip} disabled={busy} onClick={close} data-ledger-expense-cancel>{CANCEL_EXPENSE_WORDS}</button>
            {zone !== null && <span className="text-text-muted" data-ledger-expense-zone>{zoneWords(zone)}</span>}
            {said !== null && said.ok && said.value.share !== null && <span className="text-text-muted" data-ledger-expense-share>{COVERS_SHARE_WORDS(said.value)}</span>}
            {/* ROWPLACE-01 (2026-11-30): the trip's line stood here — what the row's trip would do, and TRIP ENDS's box; "+ expense" writes no trip. */}
            {refusal !== null && <span className="text-brand-red" data-ledger-expense-refused={refusal.field}>{refusal.message}</span>}
          </div>
          {outcome !== null && (
            <ul className="space-y-0.5 text-xs mt-1" data-ledger-expense-outcome>
              {outcome.map((o) => <li key={o.step} className={o.state === 'failed' ? 'text-brand-red' : o.state === 'written' ? 'text-brand-green' : 'text-text-muted'} data-ledger-expense-step={o.step} data-ledger-expense-state={o.state}>{outcomeWords(o)}</li>)}
            </ul>
          )}
          {landed !== null && <p className="text-xs text-text-muted" data-ledger-expense-landed>{expenseLandedWords(landed)}</p>}
        </td>
      </tr>
    </>
  );
}
