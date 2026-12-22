'use client';

import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import EntrySourceCell, { CoverageLine } from '@/components/books/EntrySourceCell';
import { coverageOf, type DocumentMoneyEventFacts, type DocumentReservationFacts } from '@/lib/books/entrySource';
import { FUNCTIONAL_CURRENCY, FUNCTIONAL_CURRENCY_WORDS, FunctionalCurrencyError, centsOfTypedDollars, functionalMoneyWords, isWholeCents } from '@/lib/books/functionalCurrency';
import { notJsonWords } from '@/lib/books/rowsInSlices';
import { RECLASS_UNDO_ROUTE, RECLASS_UNDO_WORDS, reclassUndoRefusal, type UndoFacts } from '@/lib/coa/reclassify';
import { failedAnswerWords } from '@/components/dashboard/StatementScopeSelect';


// ─── Types ───────────────────────────────────────────────────────────────────

interface LedgerEntry {
  id: string;
  account_id: string;
  amount: number; // cents (BigInt serialized as number)
  entry_type: string; // 'D' or 'C'
  account: {
    code: string;
    name: string;
    account_type: string;
  };
}

interface JournalTxn {
  id: string;
  date: string;
  description: string | null;
  // DRILL-01 (2026-09-23): WHERE THE ENTRY CAME FROM. /api/journal-transactions has
  // put both on the wire since route.ts:46-47; this type simply never carried them,
  // so the books screen could not say where a number came from. `reverses_entry_id`
  // is the API's own field name — the two fields below it (reverses_journal_id,
  // reversed_by_transaction_id) are names the route does not send, a drift this
  // ruling reports and does not touch.
  source_type: string | null;
  source_id: string | null;
  reverses_entry_id: string | null;
  // RECLASS-UNDO-01 (2026-12-22): the reversal that answers this entry, by the route's own name
  // (/api/journal-transactions/route.ts:55) — what says a move was already undone.
  reversed_by_entry_id: string | null;
  // POST-01 (2026-09-26): THE DOCUMENT — the booking this posting is the charge (or
  // refund) of, as /api/journal-transactions puts it on the wire; null renders nothing.
  document_reservation_id: string | null;
  document_money_event_id: string | null;
  document_reservation: DocumentReservationFacts | null;
  document_money_event: DocumentMoneyEventFacts | null;
  is_reversal: boolean;
  reverses_journal_id: string | null;
  reversed_by_transaction_id: string | null;
  reversal_date: string | null;
  account_code: string | null;
  amount: number | null; // cents
  strategy: string | null;
  trade_num: string | null;
  created_at: string;
  posted_at: string | null;
  ledger_entries: LedgerEntry[];
}

interface CoaOption {
  id: string;
  code: string;
  name: string;
  accountType: string;
  balanceType: string;
  entity_type?: string | null;
}

interface JournalEntryEngineProps {
  journalTransactions: JournalTxn[];
  coaOptions: CoaOption[];
  onSave: (entry: any) => Promise<void>;
  onReload: () => void;
}

type SortField = 'date' | 'description' | 'type' | 'status' | 'debits' | 'credits';
type SortDir = 'asc' | 'desc';

type ColumnFilterValue =
  | { type: 'checkbox'; selected: string[] }
  | { type: 'dateRange'; from: string; to: string }
  | { type: 'amountRange'; min: string; max: string }
  | { type: 'search'; term: string };

type ColumnFilters = Partial<Record<SortField, ColumnFilterValue>>;

const COLUMN_FILTER_TYPE: Record<SortField, 'checkbox' | 'dateRange' | 'amountRange' | 'search'> = {
  date: 'dateRange',
  description: 'search',
  type: 'checkbox',
  status: 'checkbox',
  debits: 'amountRange',
  credits: 'amountRange',
};

interface JournalEntryLine {
  id?: string;
  accountCode: string;
  description: string;
  debit: string;
  credit: string;
}

const ENTRY_TYPES = [
  { value: 'adjusting', label: 'Adjusting Entry' },
  { value: 'reclassify', label: 'Reclassification' },
  { value: 'correction', label: 'Correction' },
  { value: 'accrual', label: 'Accrual' },
  { value: 'closing', label: 'Closing Entry' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const ROW_HEIGHT = 30;

function formatDate(d: string | null | undefined): string {
  if (!d) return '\u2014';
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return '\u2014';
  return `${String(dt.getMonth() + 1).padStart(2, '0')}/${String(dt.getDate()).padStart(2, '0')}/${dt.getFullYear()}`;
}

// FX-01 (2026-10-30, ruling B): every figure here is integer CENTS (journal-transactions puts
// ledger_entries.amount on the wire as a number of cents), written by the books' one formatter
// (src/lib/books/functionalCurrency.ts functionalMoneyWords). The two local dollars formatters are gone.

/** A typed side of a new line ('100', '12.50') as integer cents by string arithmetic; blank is no amount on that side; other text is not dollars → null. */
function typedSideCents(typed: string): bigint | null {
  if (typed.trim() === '') return BigInt(0);
  try { return centsOfTypedDollars(typed); } catch (e) { if (e instanceof FunctionalCurrencyError) return null; throw e; }
}

function getDerivedType(txn: JournalTxn): string {
  return txn.is_reversal ? 'Reversal' : 'Original';
}

// RECLASS-UNDO-01b (2026-12-22): REVERSED IS READ OFF THE NAME THE ROUTE SENDS. This read
// `reversed_by_transaction_id`, a name /api/journal-transactions never sends (route.ts:55 sends
// reversed_by_entry_id — the drift the note at the row type reports), so no entry ever read Reversed
// here. It reads the wire's own column now, as the General Ledger does (GeneralLedger.tsx:152) — the
// column the statements hold an entry out by (src/lib/books/statementsRead.ts:113).
export function getDerivedStatus(txn: { is_reversal: boolean; reversed_by_entry_id: string | null }): string {
  if (txn.is_reversal) return 'Reversal';
  if (txn.reversed_by_entry_id) return 'Reversed';
  return 'Active';
}

/** Integer cents — the debit side of an entry (FX-01: no division into dollars). */
function getDebits(txn: JournalTxn): number {
  return txn.ledger_entries.filter(e => e.entry_type === 'D').reduce((s, e) => s + e.amount, 0);
}

/** Integer cents — the credit side of an entry. */
function getCredits(txn: JournalTxn): number {
  return txn.ledger_entries.filter(e => e.entry_type === 'C').reduce((s, e) => s + e.amount, 0);
}

function truncateId(id: string): string {
  return id.length > 8 ? id.slice(0, 8) + '...' : id;
}

function getFieldValue(txn: JournalTxn, field: SortField): string {
  switch (field) {
    case 'date': return txn.date;
    case 'description': return txn.description || '';
    case 'type': return getDerivedType(txn);
    case 'status': return getDerivedStatus(txn);
    case 'debits': return String(getDebits(txn));
    case 'credits': return String(getCredits(txn));
  }
}

function getUniqueValues(txns: JournalTxn[], field: SortField): [string, number][] {
  const m = new Map<string, number>();
  txns.forEach(t => {
    const v = getFieldValue(t, field);
    if (v) m.set(v, (m.get(v) || 0) + 1);
  });
  return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0]));
}

function sortTxns(txns: JournalTxn[], field: SortField, dir: SortDir): JournalTxn[] {
  const sorted = [...txns];
  sorted.sort((a, b) => {
    let cmp = 0;
    switch (field) {
      case 'date': cmp = new Date(a.date).getTime() - new Date(b.date).getTime(); break;
      case 'description': cmp = (a.description || '').localeCompare(b.description || ''); break;
      case 'type': cmp = getDerivedType(a).localeCompare(getDerivedType(b)); break;
      case 'status': cmp = getDerivedStatus(a).localeCompare(getDerivedStatus(b)); break;
      case 'debits': cmp = getDebits(a) - getDebits(b); break;
      case 'credits': cmp = getCredits(a) - getCredits(b); break;
    }
    return dir === 'asc' ? cmp : -cmp;
  });
  return sorted;
}

function applyColumnFilters(txns: JournalTxn[], colFilters: ColumnFilters): JournalTxn[] {
  let result = txns;
  for (const [field, filter] of Object.entries(colFilters) as [SortField, ColumnFilterValue][]) {
    if (!filter) continue;
    switch (filter.type) {
      case 'checkbox':
        if (filter.selected.length > 0)
          result = result.filter(t => filter.selected.includes(getFieldValue(t, field)));
        break;
      case 'dateRange':
        if (filter.from) { const f = new Date(filter.from); result = result.filter(t => new Date(t.date) >= f); }
        if (filter.to) { const to = new Date(filter.to); to.setHours(23, 59, 59, 999); result = result.filter(t => new Date(t.date) <= to); }
        break;
      case 'amountRange': {
        // FX-01: the bounds are typed dollars, read as decimal strings into cents (the popover refuses a
        // bound that is not dollars before it is applied); the field values are integer cents.
        if (filter.min) { const min = centsOfTypedDollars(filter.min); result = result.filter(t => BigInt(getFieldValue(t, field)) >= min); }
        if (filter.max) { const max = centsOfTypedDollars(filter.max); result = result.filter(t => BigInt(getFieldValue(t, field)) <= max); }
        break;
      }
      case 'search':
        if (filter.term) { const lower = filter.term.toLowerCase(); result = result.filter(t => getFieldValue(t, field).toLowerCase().includes(lower)); }
        break;
    }
  }
  return result;
}

function columnFilterLabel(field: SortField): string {
  const labels: Record<SortField, string> = {
    date: 'Date',
    description: 'Description',
    type: 'Type',
    status: 'Status',
    debits: 'Debits',
    credits: 'Credits',
  };
  return labels[field];
}

function columnFilterSummary(filter: ColumnFilterValue): string {
  switch (filter.type) {
    case 'checkbox': return filter.selected.slice(0, 2).join(', ') + (filter.selected.length > 2 ? ` +${filter.selected.length - 2}` : '');
    case 'dateRange': return [filter.from, filter.to].filter(Boolean).join(' \u2013 ');
    case 'amountRange': return [filter.min, filter.max].filter(Boolean).map((v) => `${FUNCTIONAL_CURRENCY} ${v}`).join(' \u2013 ');
    case 'search': return `"${filter.term}"`;
  }
}

function countActiveColumnFilters(colFilters: ColumnFilters): number {
  return Object.values(colFilters).filter(f => {
    if (!f) return false;
    switch (f.type) {
      case 'checkbox': return f.selected.length > 0;
      case 'dateRange': return !!(f.from || f.to);
      case 'amountRange': return !!(f.min || f.max);
      case 'search': return f.term.length > 0;
    }
  }).length;
}

const emptyLine = (): JournalEntryLine => ({
  accountCode: '',
  description: '',
  debit: '',
  credit: '',
});

// ─── Column Filter Dropdown (portal) ─────────────────────────────────────────

function JournalColumnFilterDropdown({ field, filterType, allTransactions, currentFilter, onApply, onCancel, anchorEl,
  sortField, sortDir, onSortWithDir,
}: { field: SortField;
  filterType: 'checkbox' | 'dateRange' | 'amountRange' | 'search';
  allTransactions: JournalTxn[];
  currentFilter: ColumnFilterValue | undefined;
  onApply: (filter: ColumnFilterValue | undefined) => void;
  onCancel: () => void;
  anchorEl: HTMLElement | null;
  sortField: SortField;
  sortDir: SortDir;
  onSortWithDir: (field: SortField, dir: SortDir) => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const [localSearch, setLocalSearch] = useState('');
  const [localSelected, setLocalSelected] = useState<Set<string>>(() =>
    currentFilter?.type === 'checkbox' ? new Set(currentFilter.selected) : new Set()
  );
  const [localFrom, setLocalFrom] = useState(() => currentFilter?.type === 'dateRange' ? currentFilter.from : '');
  const [localTo, setLocalTo] = useState(() => currentFilter?.type === 'dateRange' ? currentFilter.to : '');
  const [localMin, setLocalMin] = useState(() => currentFilter?.type === 'amountRange' ? currentFilter.min : '');
  const [localMax, setLocalMax] = useState(() => currentFilter?.type === 'amountRange' ? currentFilter.max : '');
  const [boundWords, setBoundWords] = useState<string | null>(null);
  const [localTerm, setLocalTerm] = useState(() => currentFilter?.type === 'search' ? currentFilter.term : '');

  const uniqueValues = useMemo(() => filterType === 'checkbox' ? getUniqueValues(allTransactions, field) : [], [allTransactions, field, filterType]);
  const filteredValues = useMemo(() => {
    if (!localSearch) return uniqueValues;
    const lower = localSearch.toLowerCase();
    return uniqueValues.filter(([val]) => val.toLowerCase().includes(lower));
  }, [uniqueValues, localSearch]);

  const [pos, setPos] = useState({ top: 0, left: 0, alignRight: false });
  useEffect(() => {
    if (!anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const alignRight = rect.left > window.innerWidth * 0.6;
    setPos({ top: rect.bottom + 4, left: alignRight ? 0 : rect.left, alignRight });
  }, [anchorEl]);

  useEffect(() => { const t = setTimeout(() => searchRef.current?.focus(), 50); return () => clearTimeout(t); }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (panelRef.current && !panelRef.current.contains(e.target as Node)) onCancel(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onCancel]);

  const handleApply = () => {
    switch (filterType) {
      case 'checkbox': onApply(localSelected.size > 0 ? { type: 'checkbox', selected: Array.from(localSelected) } : undefined); break;
      case 'dateRange': onApply(localFrom || localTo ? { type: 'dateRange', from: localFrom, to: localTo } : undefined); break;
      case 'amountRange': {
        // FX-01: a bound that is not a dollars figure (digits, at most two decimals) is refused by name, not applied.
        const bad = [localMin, localMax].find((v) => v !== '' && !isWholeCents(Number(v)));
        if (bad !== undefined) { setBoundWords(`${JSON.stringify(bad)} is not a dollars figure (digits, at most two decimals)`); return; }
        setBoundWords(null);
        onApply(localMin || localMax ? { type: 'amountRange', min: localMin, max: localMax } : undefined); break;
      }
      case 'search': onApply(localTerm ? { type: 'search', term: localTerm } : undefined); break;
    }
  };

  const isNumeric = field === 'debits' || field === 'credits';
  const sortAscLabel = field === 'date' ? 'Sort Oldest First' : isNumeric ? 'Sort Low \u2192 High' : 'Sort A \u2192 Z';
  const sortDescLabel = field === 'date' ? 'Sort Newest First' : isNumeric ? 'Sort High \u2192 Low' : 'Sort Z \u2192 A';
  const isSortedAsc = sortField === field && sortDir === 'asc';
  const isSortedDesc = sortField === field && sortDir === 'desc';

  const panelStyle: React.CSSProperties = {
    top: pos.top,
    ...(pos.alignRight && anchorEl
      ? { right: window.innerWidth - anchorEl.getBoundingClientRect().right }
      : { left: pos.left }),
  };

  return createPortal(
    <div ref={panelRef} className="fixed bg-white border border-border rounded shadow-sm z-[100] w-64" style={panelStyle}>
      <div className="border-b border-border-light p-2 space-y-1">
        <button onClick={() => { onSortWithDir(field, 'asc'); onCancel(); }}
          className={`w-full text-left px-2 py-1.5 text-terminal-sm rounded hover:bg-bg-row flex items-center gap-2 ${isSortedAsc ? 'text-brand-purple font-semibold bg-brand-purple/5' : 'text-text-secondary'}`}>
          <span className="text-[10px]">{'\u25B2'}</span> {sortAscLabel}
        </button>
        <button onClick={() => { onSortWithDir(field, 'desc'); onCancel(); }}
          className={`w-full text-left px-2 py-1.5 text-terminal-sm rounded hover:bg-bg-row flex items-center gap-2 ${isSortedDesc ? 'text-brand-purple font-semibold bg-brand-purple/5' : 'text-text-secondary'}`}>
          <span className="text-[10px]">{'\u25BC'}</span> {sortDescLabel}
        </button>
      </div>

      <div className="p-2">
        {filterType === 'checkbox' && (
          <>
            {uniqueValues.length > 6 && (
              <input ref={searchRef} type="text" placeholder="Search..." value={localSearch}
                onChange={e => setLocalSearch(e.target.value)}
                className="w-full px-2 h-7 text-terminal-base font-mono border border-border rounded mb-2 outline-none focus:border-brand-purple" />
            )}
            <div className="flex items-center justify-between mb-1 px-1">
              <button onClick={() => setLocalSelected(new Set(filteredValues.map(([v]) => v)))} className="text-[10px] text-brand-purple hover:underline">Select All</button>
              <button onClick={() => setLocalSelected(new Set())} className="text-[10px] text-brand-red hover:underline">Clear All</button>
            </div>
            <div className="max-h-[300px] overflow-auto border rounded">
              {filteredValues.map(([val, count]) => (
                <label key={val} className="flex items-center gap-2 px-2 py-1.5 hover:bg-bg-row cursor-pointer text-terminal-sm">
                  <input type="checkbox" checked={localSelected.has(val)}
                    onChange={() => setLocalSelected(prev => { const next = new Set(prev); if (next.has(val)) next.delete(val); else next.add(val); return next; })}
                    className="w-3.5 h-3.5 rounded flex-shrink-0" />
                  <span className="truncate flex-1">{val}</span>
                  <span className="text-text-faint text-[10px] flex-shrink-0">({count})</span>
                </label>
              ))}
              {filteredValues.length === 0 && <div className="px-2 py-3 text-center text-text-faint text-terminal-sm">No values found</div>}
            </div>
          </>
        )}

        {filterType === 'dateRange' && (
          <div className="space-y-2">
            <div><label className="block text-[10px] text-text-muted mb-1">From</label>
              <input ref={searchRef} type="date" value={localFrom} onChange={e => setLocalFrom(e.target.value)} className="w-full px-2 h-7 text-terminal-base font-mono border border-border rounded outline-none focus:border-brand-purple" /></div>
            <div><label className="block text-[10px] text-text-muted mb-1">To</label>
              <input type="date" value={localTo} onChange={e => setLocalTo(e.target.value)} className="w-full px-2 h-7 text-terminal-base font-mono border border-border rounded outline-none focus:border-brand-purple" /></div>
          </div>
        )}

        {filterType === 'amountRange' && (
          <div className="space-y-2">
            <div><label className="block text-[10px] text-text-muted mb-1">Min</label>
              <input ref={searchRef} type="number" placeholder="0" value={localMin} onChange={e => setLocalMin(e.target.value)} className="w-full px-2 h-7 text-terminal-base font-mono border border-border rounded outline-none focus:border-brand-purple" /></div>
            <div><label className="block text-[10px] text-text-muted mb-1">Max</label>
              <input type="number" placeholder="999999" value={localMax} onChange={e => setLocalMax(e.target.value)} className="w-full px-2 h-7 text-terminal-base font-mono border border-border rounded outline-none focus:border-brand-purple" /></div>
            {boundWords && <p className="text-[10px] text-brand-red" data-amount-bound-words>{boundWords}</p>}
          </div>
        )}

        {filterType === 'search' && (
          <input ref={searchRef} type="text" placeholder="Search..." value={localTerm}
            onChange={e => setLocalTerm(e.target.value)}
            className="w-full px-2 h-7 text-terminal-base font-mono border border-border rounded outline-none focus:border-brand-purple" />
        )}
      </div>

      <div className="border-t border-border-light p-2 flex justify-between gap-2">
        <button onClick={() => onApply(undefined)} className="text-[10px] text-brand-red hover:underline">Clear</button>
        <div className="flex gap-2">
          <button onClick={onCancel} className="px-3 py-1 text-terminal-sm border rounded hover:bg-bg-row">Cancel</button>
          <button onClick={handleApply} className="px-3 py-1 text-terminal-sm bg-brand-purple text-white rounded hover:bg-brand-purple-hover">Apply</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Filterable Header ──────────────────────────────────────────────────────

function JournalFilterableHeader({ label, field, sortField, sortDir, onSort, filterType, allTransactions,
  columnFilter, onApplyColumnFilter, className,
}: { label: string;
  field: SortField;
  sortField: SortField;
  sortDir: SortDir;
  onSort: (f: SortField, dir?: SortDir) => void;
  filterType: 'checkbox' | 'dateRange' | 'amountRange' | 'search';
  allTransactions: JournalTxn[];
  columnFilter: ColumnFilterValue | undefined;
  onApplyColumnFilter: (field: SortField, value: ColumnFilterValue | undefined) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const isSortActive = sortField === field;
  const hasFilter = !!columnFilter;

  return (
    <th className={`py-1 px-2 text-terminal-xs uppercase tracking-widest font-mono font-semibold select-none ${className || ''}`}>
      <span className="flex items-center gap-0.5">
        <span className="cursor-pointer hover:underline truncate" onClick={() => onSort(field)}>
          {label}
          {isSortActive && <span className="text-[10px] ml-0.5">{sortDir === 'asc' ? '\u25B2' : '\u25BC'}</span>}
        </span>
        <button ref={btnRef} onClick={e => { e.stopPropagation(); setOpen(!open); }}
          className={`ml-auto w-4 h-4 flex items-center justify-center rounded text-[9px] flex-shrink-0 ${
            hasFilter ? 'text-amber-400 bg-amber-400/20' : 'text-white/40 hover:text-white/80 hover:bg-white/10'
          }`}>
          {'\u25BC'}
        </button>
      </span>
      {open && (
        <JournalColumnFilterDropdown
          field={field} filterType={filterType} allTransactions={allTransactions}
          currentFilter={columnFilter}
          onApply={(val) => { onApplyColumnFilter(field, val); setOpen(false); }}
          onCancel={() => setOpen(false)}
          anchorEl={btnRef.current}
          sortField={sortField} sortDir={sortDir}
          onSortWithDir={(f, d) => onSort(f, d)}
        />
      )}
    </th>
  );
}

// ─── The undo of a move (RECLASS-UNDO-01, 2026-12-22) ────────────────────────

/**
 * THE SEND: the move's id to the undo route. Null — the reversal is posted. Else the words to print: the route's
 * own refusal, the status it answered with when it gave no reason or no JSON, or what the request itself failed with.
 */
export async function sendReclassUndo(journalEntryId: string): Promise<string | null> {
  try {
    const res = await fetch(RECLASS_UNDO_ROUTE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ journalEntryId }) });
    if (res.ok) return null;
    let answer: unknown;
    try { answer = await res.json(); } catch { return notJsonWords(RECLASS_UNDO_ROUTE, res.status); }
    return failedAnswerWords(RECLASS_UNDO_ROUTE, res.status, answer);
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}

/**
 * What an opened entry says under its lines — ONLY on a move that still counts (the rule's own reading,
 * src/lib/coa/reclassify.ts reclassUndoRefusal): the question, then the two buttons in the panel's own classes —
 * its purple posting button and its bordered one. On any other entry it draws nothing. Stateless: drawn from what
 * it is handed; the words are the rule's file's, typed there once.
 */
export function ReclassUndoView({ entry, sending, refused, onUndo, onKeep }: {
  readonly entry: UndoFacts;
  /** The undo is on its way: both buttons stand down. */
  readonly sending: boolean;
  /** What the last undo was refused with; null when none was. */
  readonly refused: string | null;
  readonly onUndo: () => void;
  readonly onKeep: () => void;
}) {
  if (reclassUndoRefusal(entry) !== null) return null;
  return (
    <div className="mt-3" data-reclass-undo>
      <div className="text-sm">{RECLASS_UNDO_WORDS.ask}</div>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={onUndo} disabled={sending} className="px-4 py-2 bg-brand-purple text-white rounded text-sm font-medium disabled:opacity-50" data-reclass-undo-send>
          {RECLASS_UNDO_WORDS.undo}
        </button>
        <button type="button" onClick={onKeep} disabled={sending} className="px-4 py-2 border border-border rounded text-sm disabled:opacity-50" data-reclass-undo-keep>
          {RECLASS_UNDO_WORDS.keep}
        </button>
      </div>
      {refused !== null && (
        <div className="mt-2 text-sm" role="alert" data-reclass-undo-refused>
          <span className="text-brand-red">{refused}</span>
        </div>
      )}
    </div>
  );
}

/** One opened entry's undo line: it holds the send's state, so a refusal stays under the entry it is about. */
function ReclassUndo({ entry, onUndone, onKeep }: { readonly entry: UndoFacts & { readonly id: string }; readonly onUndone: () => void; readonly onKeep: () => void }) {
  const [sending, setSending] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const undo = (): void => {
    if (sending) return;
    setSending(true);
    setRefused(null);
    void sendReclassUndo(entry.id).then((words) => {
      setSending(false);
      if (words === null) onUndone();
      else setRefused(words);
    });
  };
  return <ReclassUndoView entry={entry} sending={sending} refused={refused} onUndo={undo} onKeep={onKeep} />;
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function JournalEntryEngine({ journalTransactions, coaOptions, onSave, onReload }: JournalEntryEngineProps & { }) {
  const parentRef = useRef<HTMLDivElement>(null);

  // State
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [columnFilters, setColumnFilters] = useState<ColumnFilters>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  // New entry form state
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newType, setNewType] = useState('adjusting');
  const [newMemo, setNewMemo] = useState('');
  const [newLines, setNewLines] = useState<JournalEntryLine[]>([emptyLine(), emptyLine()]);
  const [saving, setSaving] = useState(false);

  const txns = journalTransactions;

  // Group COA by type
  const coaGrouped = useMemo(() => {
    const g: Record<string, CoaOption[]> = {};
    coaOptions.forEach(o => {
      if (!g[o.accountType]) g[o.accountType] = [];
      g[o.accountType].push(o);
    });
    return g;
  }, [coaOptions]);

  // Stats
  const reversalCount = useMemo(() => txns.filter(t => t.is_reversal).length, [txns]);

  const handleSort = useCallback((field: SortField, forcedDir?: SortDir) => {
    if (forcedDir) { setSortField(field); setSortDir(forcedDir); return; }
    if (sortField === field) { setSortDir(d => d === 'asc' ? 'desc' : 'asc'); }
    else { setSortField(field); setSortDir(field === 'date' ? 'desc' : 'asc'); }
  }, [sortField]);

  const handleApplyColumnFilter = useCallback((field: SortField, value: ColumnFilterValue | undefined) => {
    setColumnFilters(prev => {
      const next = { ...prev };
      if (value) next[field] = value; else delete next[field];
      return next;
    });
  }, []);

  // Filter pipeline
  const filtered = useMemo(() => {
    let result = txns;
    // Keyword search
    if (search) {
      const lower = search.toLowerCase();
      result = result.filter(t =>
        (t.description || '').toLowerCase().includes(lower)
      );
    }
    // Column filters
    result = applyColumnFilters(result, columnFilters);
    // Sort
    result = sortTxns(result, sortField, sortDir);
    return result;
  }, [txns, search, columnFilters, sortField, sortDir]);

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 20,
  });

  const activeColFilterCount = countActiveColumnFilters(columnFilters);

  // DRILL-01: COVERAGE IS DECLARED over THE ROWS SHOWN — `filtered`, the same list
  // the virtualizer counts, so the line and the table can never disagree. Derived by
  // coverageOf(); nothing here is typed and nothing is imputed from silence.
  const coverage = useMemo(() => coverageOf(filtered.map((t) => ({
    source_type: t.source_type, source_id: t.source_id, reverses_entry_id: t.reverses_entry_id,
  }))), [filtered]);

  // ─── New Entry Form Logic ────────────────────────────────────────────────

  // FX-01: the typed sides read as decimal strings into integer cents; a side that is not dollars
  // leaves the entry unbalanced by name (typedSideCents → null) until it is corrected.
  const sideCents = newLines.map((l) => ({ debit: typedSideCents(l.debit), credit: typedSideCents(l.credit) }));
  const sidesReadable = sideCents.every((s) => s.debit !== null && s.credit !== null);
  const totalDebits = sideCents.reduce((sum, s) => sum + (s.debit ?? BigInt(0)), BigInt(0));
  const totalCredits = sideCents.reduce((sum, s) => sum + (s.credit ?? BigInt(0)), BigInt(0));
  const isBalanced = sidesReadable && totalDebits === totalCredits && totalDebits > BigInt(0);

  const updateLine = (index: number, field: keyof JournalEntryLine, value: string) => {
    const updated = [...newLines];
    updated[index] = { ...updated[index], [field]: value };
    setNewLines(updated);
  };

  const addLine = () => {
    setNewLines([...newLines, emptyLine()]);
  };

  const removeLine = (index: number) => {
    if (newLines.length > 2) {
      setNewLines(newLines.filter((_, i) => i !== index));
    }
  };

  const resetForm = () => {
    setNewDate(new Date().toISOString().split('T')[0]);
    setNewType('adjusting');
    setNewMemo('');
    setNewLines([emptyLine(), emptyLine()]);
  };

  const handleSave = async (status: 'draft' | 'posted') => {
    if (!isBalanced) return;

    const validLines = newLines.filter(l => l.accountCode && (l.debit || l.credit));
    if (validLines.length < 2) return;

    setSaving(true);
    await onSave({
      date: newDate,
      type: newType,
      memo: newMemo || null,
      status,
      lines: validLines,
    });
    resetForm();
    setShowForm(false);
    setSaving(false);
    onReload();
  };

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="bg-white overflow-hidden">
      {/* Actions */}
      <div className="px-3 py-2 border-b border-border flex items-center justify-between">
        <span className="text-terminal-sm text-text-muted font-mono">
          {txns.length} journal entries ({reversalCount} reversals)
          <CoverageLine line={coverage.line} />
        </span>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-3 py-1 bg-brand-purple text-white rounded text-terminal-sm font-medium hover:bg-brand-purple-hover transition-colors"
        >
          {showForm ? '\u2715 Cancel' : '+ New Entry'}
        </button>
      </div>

      {/* New Entry Form */}
      {showForm && (
        <div className="p-4 border-b bg-blue-50">
          <h4 className="font-semibold mb-3 text-sm">New Journal Entry</h4>

          {/* Entry Header */}
          <div className="flex flex-wrap gap-3 mb-4">
            <div>
              <label className="block text-terminal-sm text-text-muted mb-1">Date</label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="px-2 h-7 border border-border rounded text-terminal-base font-mono"
              />
            </div>
            <div>
              <label className="block text-terminal-sm text-text-muted mb-1">Type</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                className="px-2 h-7 border border-border rounded text-terminal-base font-mono"
              >
                {ENTRY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-terminal-sm text-text-muted mb-1">Memo</label>
              <input
                type="text"
                value={newMemo}
                onChange={(e) => setNewMemo(e.target.value)}
                placeholder="Description of this entry..."
                className="w-full px-2 h-7 border border-border rounded text-terminal-base font-mono"
              />
            </div>
          </div>

          {/* Entry Lines */}
          <table className="w-full text-sm mb-3">
            <thead className="bg-gray-50 text-text-secondary">
              <tr>
                <th className="py-1 px-2 text-left text-terminal-xs uppercase tracking-widest font-mono font-medium">Account</th>
                <th className="py-1 px-2 text-left text-terminal-xs uppercase tracking-widest font-mono font-medium">Description</th>
                <th className="py-1 px-2 text-right text-terminal-xs uppercase tracking-widest font-mono font-medium w-28">Debit</th>
                <th className="py-1 px-2 text-right text-terminal-xs uppercase tracking-widest font-mono font-medium w-28">Credit</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody>
              {newLines.map((line, idx) => (
                <tr key={idx} className="border-b border-border-light">
                  <td className="px-2 py-2">
                    <select
                      value={line.accountCode}
                      onChange={(e) => updateLine(idx, 'accountCode', e.target.value)}
                      className="w-full px-2 py-1 border rounded text-sm"
                    >
                      <option value="">Select account...</option>
                      {Object.entries(coaGrouped).map(([type, opts]) => (
                        <optgroup key={type} label={type}>
                          {opts.map(o => <option key={o.id} value={o.code}>{o.code} - {o.name}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="text"
                      value={line.description}
                      onChange={(e) => updateLine(idx, 'description', e.target.value)}
                      placeholder="Line description..."
                      className="w-full px-2 py-1 border rounded text-sm"
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={line.debit}
                      onChange={(e) => updateLine(idx, 'debit', e.target.value)}
                      placeholder="0.00"
                      className="w-full px-2 py-1 border rounded text-sm text-right"
                      disabled={!!line.credit}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={line.credit}
                      onChange={(e) => updateLine(idx, 'credit', e.target.value)}
                      placeholder="0.00"
                      className="w-full px-2 py-1 border rounded text-sm text-right"
                      disabled={!!line.debit}
                    />
                  </td>
                  <td className="px-1">
                    {newLines.length > 2 && (
                      <button onClick={() => removeLine(idx)} className="text-text-faint hover:text-brand-red">{'\u2715'}</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-bg-row font-semibold">
              <tr>
                <td className="px-2 py-2" colSpan={2}>
                  <button onClick={addLine} className="text-brand-purple text-sm hover:underline">+ Add Line</button>
                </td>
                <td className="px-2 py-2 text-right">{functionalMoneyWords(totalDebits)}</td>
                <td className="px-2 py-2 text-right">{functionalMoneyWords(totalCredits)}</td>
                <td className="px-1">
                  {isBalanced ? (
                    <span className="text-brand-green">{'\u2713'}</span>
                  ) : (
                    <span className="text-brand-red">{'\u2260'}</span>
                  )}
                </td>
              </tr>
            </tfoot>
          </table>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <div className="text-sm">
              {!sidesReadable && (
                <span className="text-brand-red">a side is not a dollars figure (digits, at most two decimals)</span>
              )}
              {sidesReadable && !isBalanced && totalDebits > BigInt(0) && (
                <span className="text-brand-red">
                  Out of balance by {functionalMoneyWords(totalDebits > totalCredits ? totalDebits - totalCredits : totalCredits - totalDebits)}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleSave('draft')}
                disabled={!isBalanced || saving}
                className="px-4 py-2 border border-border rounded text-sm disabled:opacity-50"
              >
                Save as Draft
              </button>
              <button
                onClick={() => handleSave('posted')}
                disabled={!isBalanced || saving}
                className="px-4 py-2 bg-brand-purple text-white rounded text-sm font-medium disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Post Entry'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search + filter pills */}
      <div className="bg-bg-row border-x border-border px-4 py-2 space-y-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search descriptions..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 px-2 h-7 text-terminal-base font-mono border border-border rounded outline-none focus:border-brand-purple focus:ring-1 focus:ring-brand-purple"
          />
          {(search || activeColFilterCount > 0) && (
            <button onClick={() => { setSearch(''); setColumnFilters({}); }}
              className="px-2 py-1.5 text-[10px] text-brand-red hover:text-brand-red">
              Clear All
            </button>
          )}
        </div>

        {/* Column filter pills */}
        {activeColFilterCount > 0 && (
          <div className="flex flex-wrap gap-1">
            {(Object.entries(columnFilters) as [SortField, ColumnFilterValue][]).map(([field, filter]) => {
              if (!filter) return null;
              const hasContent = filter.type === 'checkbox' ? filter.selected.length > 0
                : filter.type === 'dateRange' ? !!(filter.from || filter.to)
                : filter.type === 'amountRange' ? !!(filter.min || filter.max)
                : filter.term.length > 0;
              if (!hasContent) return null;
              return (
                <span key={field} className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] rounded-full">
                  <span className="font-semibold">{columnFilterLabel(field)}:</span>
                  <span className="truncate max-w-[120px]">{columnFilterSummary(filter)}</span>
                  <button onClick={() => handleApplyColumnFilter(field, undefined)} className="text-amber-500 hover:text-amber-700 ml-0.5">&times;</button>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Virtualized Table */}
      <div ref={parentRef} className="overflow-auto border border-border border-t-0" style={{ maxHeight: '600px' }}>
        <table className="w-full text-terminal-base border-collapse min-w-[1000px]">
          <thead className="bg-gray-50 text-text-secondary sticky top-0 z-10">
            <tr>
              <JournalFilterableHeader label="Date" field="date" sortField={sortField} sortDir={sortDir} onSort={handleSort}
                filterType="dateRange" allTransactions={txns} columnFilter={columnFilters.date} onApplyColumnFilter={handleApplyColumnFilter} className="w-24" />
              <JournalFilterableHeader label="Description" field="description" sortField={sortField} sortDir={sortDir} onSort={handleSort}
                filterType="search" allTransactions={txns} columnFilter={columnFilters.description} onApplyColumnFilter={handleApplyColumnFilter} className="min-w-[200px]" />
              <JournalFilterableHeader label="Type" field="type" sortField={sortField} sortDir={sortDir} onSort={handleSort}
                filterType="checkbox" allTransactions={txns} columnFilter={columnFilters.type} onApplyColumnFilter={handleApplyColumnFilter} className="w-24" />
              <JournalFilterableHeader label="Status" field="status" sortField={sortField} sortDir={sortDir} onSort={handleSort}
                filterType="checkbox" allTransactions={txns} columnFilter={columnFilters.status} onApplyColumnFilter={handleApplyColumnFilter} className="w-24" />
              <JournalFilterableHeader label="Debits" field="debits" sortField={sortField} sortDir={sortDir} onSort={handleSort}
                filterType="amountRange" allTransactions={txns} columnFilter={columnFilters.debits} onApplyColumnFilter={handleApplyColumnFilter} className="w-24 text-right" />
              <JournalFilterableHeader label="Credits" field="credits" sortField={sortField} sortDir={sortDir} onSort={handleSort}
                filterType="amountRange" allTransactions={txns} columnFilter={columnFilters.credits} onApplyColumnFilter={handleApplyColumnFilter} className="w-24 text-right" />
              <th className="py-1 px-2 text-terminal-xs uppercase tracking-widest font-mono font-semibold w-16 text-center">Balanced</th>
              <th className="py-1 px-2 text-terminal-xs uppercase tracking-widest font-mono font-semibold w-36">Related</th>
            </tr>
          </thead>
          <tbody>
            {/* top spacer */}
            {virtualizer.getVirtualItems().length > 0 && (
              <tr style={{ height: virtualizer.getVirtualItems()[0]?.start || 0 }}>
                <td colSpan={8} />
              </tr>
            )}
            {virtualizer.getVirtualItems().map(vRow => {
              const txn = filtered[vRow.index];
              const derivedType = getDerivedType(txn);
              const derivedStatus = getDerivedStatus(txn);
              const debits = getDebits(txn);
              const credits = getCredits(txn);
              const balanced = Math.abs(debits - credits) < 0.005;
              const isReversed = derivedStatus === 'Reversed';
              const isReversal = txn.is_reversal;
              const isExpanded = expandedId === txn.id;

              const rowBg = vRow.index % 2 === 0 ? 'bg-white' : 'bg-bg-row';
              const textClass = isReversed ? 'text-text-faint' : '';
              const borderClass = isReversal ? 'border-l-[3px] border-amber-400' : '';

              return (
                <tr key={txn.id} data-index={vRow.index} data-journal-row={txn.id}>
                  {/* Main row */}
                  <td colSpan={8} className="p-0">
                    <div
                      className={`${rowBg} ${borderClass} hover:bg-brand-purple/[.07] transition-colors cursor-pointer flex items-center ${textClass}`}
                      style={{ height: ROW_HEIGHT }}
                      onClick={() => setExpandedId(isExpanded ? null : txn.id)}
                    >
                      {/* Date */}
                      <div className="px-2 py-1 w-24 flex-shrink-0 whitespace-nowrap font-mono text-text-muted">
                        {formatDate(txn.date)}
                      </div>
                      {/* Description */}
                      <div className="px-2 py-1 min-w-[200px] flex-1 truncate">
                        <span className={isReversed ? 'line-through' : ''}>
                          {isReversal ? 'REVERSAL: ' : ''}{txn.description || '\u2014'}
                        </span>
                      </div>
                      {/* Type */}
                      <div className="px-2 py-1 w-24 flex-shrink-0">
                        <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                          derivedType === 'Reversal' ? 'bg-amber-100 text-amber-700' : 'bg-bg-row text-text-secondary'
                        }`}>
                          {derivedType}
                        </span>
                      </div>
                      {/* Status */}
                      <div className="px-2 py-1 w-24 flex-shrink-0">
                        <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                          derivedStatus === 'Active' ? 'bg-green-100 text-brand-green' :
                          derivedStatus === 'Reversed' ? 'bg-red-100 text-brand-red' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {derivedStatus}
                        </span>
                      </div>
                      {/* Debits */}
                      <div className="px-2 py-1 w-24 flex-shrink-0 text-right font-mono font-semibold">
                        {debits > 0 ? functionalMoneyWords(debits) : '\u2014'}
                      </div>
                      {/* Credits */}
                      <div className="px-2 py-1 w-24 flex-shrink-0 text-right font-mono font-semibold">
                        {credits > 0 ? functionalMoneyWords(credits) : '\u2014'}
                      </div>
                      {/* Balanced */}
                      <div className="px-2 py-1 w-16 flex-shrink-0 text-center">
                        {balanced ? (
                          <span className="text-brand-green font-bold">{'\u2713'}</span>
                        ) : (
                          <span className="text-brand-red font-bold">{'\u2717'}</span>
                        )}
                      </div>
                      {/* Related */}
                      <div className="px-2 py-1 w-36 flex-shrink-0">
                        {isReversal && txn.reverses_journal_id && (
                          <button
                            onClick={(e) => { e.stopPropagation(); setExpandedId(txn.reverses_journal_id); }}
                            className="text-[10px] text-brand-purple hover:underline truncate block"
                          >
                            Reversal of {truncateId(txn.reverses_journal_id)}
                          </button>
                        )}
                        {isReversed && txn.reversed_by_transaction_id && (
                          <button
                            onClick={(e) => { e.stopPropagation(); setExpandedId(txn.reversed_by_transaction_id); }}
                            className="text-[10px] text-brand-purple hover:underline truncate block"
                          >
                            Reversed by {truncateId(txn.reversed_by_transaction_id)}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expanded detail */}
                    {isExpanded && (
                      <div className="bg-bg-row px-6 py-3 border-t border-border-light">
                        {/* DRILL-01: where this entry came from, said in the customer's
                            words, and — for a bank transaction — opened on click. */}
                        <div className="mb-3" data-entry-source-row={txn.id}>
                          <div className="font-mono text-[10px] uppercase tracking-wider text-text-faint">Where it came from</div>
                          <div className="mt-0.5">
                            <EntrySourceCell entryId={txn.id} entry={{ source_type: txn.source_type, source_id: txn.source_id, reverses_entry_id: txn.reverses_entry_id, document_reservation_id: txn.document_reservation_id, document_money_event_id: txn.document_money_event_id, document_reservation: txn.document_reservation, document_money_event: txn.document_money_event }} />
                          </div>
                        </div>
                        <table className="w-full text-terminal-base">
                          <thead className="bg-gray-50 text-text-secondary">
                            <tr>
                              <th className="py-1 px-2 text-left text-terminal-xs uppercase tracking-widest font-mono font-medium">COA Code</th>
                              <th className="py-1 px-2 text-left text-terminal-xs uppercase tracking-widest font-mono font-medium">COA Name</th>
                              <th className="py-1 px-2 text-right text-terminal-xs uppercase tracking-widest font-mono font-medium">Debit</th>
                              <th className="py-1 px-2 text-right text-terminal-xs uppercase tracking-widest font-mono font-medium">Credit</th>
                            </tr>
                          </thead>
                          <tbody>
                            {txn.ledger_entries.map((leg) => {
                              const legDebit = leg.entry_type === 'D' ? leg.amount : 0;
                              const legCredit = leg.entry_type === 'C' ? leg.amount : 0;
                              return (
                                <tr key={leg.id} className={`border-b border-border-light ${isReversed ? 'text-text-faint' : ''}`}>
                                  <td className={`py-1 px-2 font-mono ${isReversed ? 'line-through' : ''}`}>
                                    {leg.account.code}
                                  </td>
                                  <td className={`py-1 px-2 ${isReversed ? 'line-through' : ''}`}>
                                    {leg.account.name}
                                  </td>
                                  <td className={`py-1 px-2 text-right font-mono font-semibold ${isReversed ? 'line-through' : ''}`}>
                                    {legDebit > 0 ? functionalMoneyWords(legDebit) : '\u2014'}
                                  </td>
                                  <td className={`py-1 px-2 text-right font-mono font-semibold ${isReversed ? 'line-through' : ''}`}>
                                    {legCredit > 0 ? functionalMoneyWords(legCredit) : '\u2014'}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot className="bg-bg-row font-semibold">
                            <tr>
                              <td colSpan={2} className="py-1 px-2">Total</td>
                              <td className="py-1 px-2 text-right font-mono font-semibold">{functionalMoneyWords(debits)}</td>
                              <td className="py-1 px-2 text-right font-mono font-semibold">{functionalMoneyWords(credits)}</td>
                            </tr>
                          </tfoot>
                        </table>
                        {/* RECLASS-UNDO-01 (2026-12-22): under a move's lines, the undo — drawn only on a move that still counts. */}
                        <ReclassUndo entry={txn} onUndone={onReload} onKeep={() => setExpandedId(null)} />
                        {txn.strategy && (
                          <div className="mt-2 text-[10px] text-text-muted">
                            Strategy: <span className="font-medium text-text-primary">{txn.strategy}</span>
                            {txn.trade_num && <> | Trade #: <span className="font-medium text-text-primary">{txn.trade_num}</span></>}
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
            {/* bottom spacer */}
            {virtualizer.getVirtualItems().length > 0 && (
              <tr style={{
                height: virtualizer.getTotalSize() - (virtualizer.getVirtualItems()[virtualizer.getVirtualItems().length - 1]?.end || 0)
              }}>
                <td colSpan={8} />
              </tr>
            )}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="px-4 py-8 text-center text-text-faint text-terminal-sm">
            {search || activeColFilterCount > 0 ? 'No journal entries match your filters.' : 'No journal entries yet. Click "+ New Entry" to create one.'}
          </div>
        )}
      </div>

      {/* Footer summary */}
      <div className="bg-bg-row border border-border border-t-0 px-3 py-1.5 flex items-center justify-between text-terminal-sm">
        <span className="text-text-muted">
          {filtered.length === txns.length ? txns.length : `${filtered.length} of ${txns.length}`} entries
        </span>
        <span className="font-mono font-medium">
          Debits: {functionalMoneyWords(filtered.reduce((s, t) => s + getDebits(t), 0))}
          {' \u00B7 '}
          Credits: {functionalMoneyWords(filtered.reduce((s, t) => s + getCredits(t), 0))}
          {' \u00B7 '}
          <span data-functional-currency>{FUNCTIONAL_CURRENCY_WORDS}</span>
        </span>
      </div>
    </div>
  );
}
