'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { TAB_DESCRIPTORS } from '@/lib/tabDescriptors';
import { createPortal } from 'react-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Button } from '@/components/ui';
import { FUNCTIONAL_CURRENCY, bankMoneyWords, centsOfTypedDollars, functionalMoneyWords, isWholeCents } from '@/lib/books/functionalCurrency';
// PENDING-01 (Alex, 2026-11-11): a pending bank row is never a posting's source — the rule and every word of it are the leaf's.
import {
  PENDING_AT_BANK_CELL, PENDING_AT_BANK_CHIP, SHOW_ALL_COMMITTED, SHOW_ONLY_PENDING_AT_BANK,
  committableIds, committableRows, committedStillPendingWords, isPendingAtBank, rowsPendingAtBank,
} from '@/lib/books/bankPending';
// ADD-01 (Alex, 2026-11-30): the new-account form picks a section of the book — the number and the family come from it.
import { sectionsFor } from '@/lib/coa/sections';
// UNCOMMIT-SAFE-01 (2026-12-21): Commit and Uncommit send the ticked rows in slices, one request after another — the sender and every word of a run are the leaf's.
import {
  COMMIT_ROUTE, COMMIT_WORDS, UNCOMMIT_ROUTE, UNCOMMIT_WORDS,
  allDoneWords, endLineWords, everyRowDone, lastLineWords, runningWords, sendRowsInSlices,
  type RowsOutcome, type RowsPost, type RunWords,
} from '@/lib/books/rowsInSlices';


// ─── Types ───────────────────────────────────────────────────────────────────

const ENTITY_LABELS: Record<string, string> = {
  personal: 'Personal',
  sole_prop: 'Business',
  business: 'Business',
  trading: 'Trading',
};

export interface CoaOption {
  id: string;
  code: string;
  name: string;
  accountType: string;
  balanceType: string;
  entity_id?: string;
  entity_type?: string | null;
}

export interface SpendingTransaction {
  id: string;
  transactionId: string;
  date: string;
  name: string;
  merchantName: string | null;
  amount: number;
  /** FX-01b: the account's stated currency (accounts.isoCurrencyCode via /api/transactions), or NULL — a bank row prints in it, never as dollars by assumption. */
  currency: string | null;
  category: string | null;
  /** The bank's own flag, as Plaid states it (transactions.pending via /api/transactions). PENDING-01: a row still pending at the bank is marked and cannot be committed (src/lib/books/bankPending.ts). */
  pending: boolean;
  authorized_date: string | null;
  payment_channel: string | null;
  personal_finance_category: { primary?: string; detailed?: string } | null;
  personal_finance_category_icon_url: string | null;
  transaction_code: string | null;
  transaction_type: string | null;
  logo_url: string | null;
  website: string | null;
  counterparties: any;
  location: any;
  accountId: string;
  accountName: string | null;
  accountType: string | null;
  entityType: string | null;
  institutionName: string | null;
  accountCode: string | null;
  subAccount: string | null;
  entity_id: string | null;
  predicted_coa_code: string | null;
  prediction_confidence: number | null;
  review_status: string;
  manually_overridden: boolean;
  createdAt: string;
  updatedAt: string;
  journalProof?: any;
}

interface SpendingTabProps {
  transactions: SpendingTransaction[];
  committedTransactions: SpendingTransaction[];
  coaOptions: CoaOption[];
  onReload: () => Promise<void>;
}

type SortField = 'date' | 'merchantName' | 'name' | 'amount' | 'accountName' | 'institutionName';
type SortDir = 'asc' | 'desc';

interface ActiveFilters {
  search: string;
  merchants: string[];
  categories: string[];
  accounts: string[];
  channels: string[];
  dateFrom: string;
  dateTo: string;
  amountMin: string;
  amountMax: string;
}

const EMPTY_FILTERS: ActiveFilters = {
  search: '',
  merchants: [],
  categories: [],
  accounts: [],
  channels: [],
  dateFrom: '',
  dateTo: '',
  amountMin: '',
  amountMax: '',
};

// ─── Column Filter Types ────────────────────────────────────────────────────

type ColumnFilterValue =
  | { type: 'checkbox'; selected: string[] }
  | { type: 'dateRange'; from: string; to: string }
  | { type: 'amountRange'; min: string; max: string }
  | { type: 'search'; term: string };

type ColumnFilters = Partial<Record<SortField, ColumnFilterValue>>;

const COLUMN_FILTER_TYPE: Record<SortField, 'checkbox' | 'dateRange' | 'amountRange' | 'search'> = {
  date: 'dateRange',
  merchantName: 'checkbox',
  name: 'search',
  amount: 'amountRange',
  accountName: 'checkbox',
  institutionName: 'checkbox',
};

const EMPTY_COL_FILTERS: ColumnFilters = {};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(d: string) {
  const dt = new Date(d);
  return `${String(dt.getMonth() + 1).padStart(2, '0')}/${String(dt.getDate()).padStart(2, '0')}/${dt.getFullYear()}`;
}

// UNCOMMIT-SAFE-01 (2026-12-21): a row a run did not do, in the table's own words — its date as the Date cell prints
// it, its merchant (else its description), its amount as the Amount cell prints it, sign included — then ' — ' and
// the route's words for it.
function notDoneRowWords(txn: SpendingTransaction, words: string): string {
  return `${formatDate(txn.date)} · ${txn.merchantName || txn.name} · ${txn.amount > 0 ? '-' : '+'}${bankMoneyWords(Math.abs(txn.amount), txn.currency)} — ${words}`;
}

// UNCOMMIT-SAFE-01: the ticked rows at the press, in the order they are sent. An id this table holds no row for is a
// fault by name, thrown before anything is sent.
function rowsAtPress(ids: readonly string[], rows: readonly SpendingTransaction[]): SpendingTransaction[] {
  const byId = new Map(rows.map((t) => [t.id, t]));
  return ids.map((id) => {
    const txn = byId.get(id);
    if (txn === undefined) throw new Error(`SpendingTab: ticked row ${id} is not a row of this table`);
    return txn;
  });
}

// UNCOMMIT-SAFE-01: what a run that did not do every row leaves on its bar — the end line, one line per row not done
// (in the order sent), and the stop line when it also stopped.
interface RunEnd {
  readonly end: string;
  readonly rows: readonly string[];
  readonly last: string | null;
}

function runEndOf(words: RunWords, outcome: RowsOutcome, rows: readonly SpendingTransaction[]): RunEnd {
  const said = new Map(outcome.notDone.map((row) => [row.id, row.words]));
  return {
    end: endLineWords(words, outcome),
    rows: rows.flatMap((txn) => { const words = said.get(txn.id); return words === undefined ? [] : [notDoneRowWords(txn, words)]; }),
    last: lastLineWords(outcome),
  };
}

// UNCOMMIT-SAFE-01: one slice's request — POST, the body as JSON — and its answer handed back to the leaf as it came.
const postJson: RowsPost = (route, body) => fetch(route, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// UNCOMMIT-SAFE-01: a selection without the rows a run has done.
function withoutIds(ids: ReadonlySet<string>, done: readonly string[]): Set<string> {
  const out = new Set(ids);
  for (const id of done) out.delete(id);
  return out;
}

function matchesSearch(txn: SpendingTransaction, term: string): boolean {
  const lower = term.toLowerCase();
  return (
    txn.name.toLowerCase().includes(lower) ||
    (txn.merchantName?.toLowerCase().includes(lower) ?? false) ||
    (txn.personal_finance_category?.primary?.toLowerCase().includes(lower) ?? false) ||
    (txn.personal_finance_category?.detailed?.toLowerCase().includes(lower) ?? false)
  );
}

function applyFilters(txns: SpendingTransaction[], filters: ActiveFilters): SpendingTransaction[] {
  let result = txns;
  if (filters.search) {
    result = result.filter(t => matchesSearch(t, filters.search));
  }
  if (filters.merchants.length > 0) {
    result = result.filter(t => filters.merchants.includes(t.merchantName || t.name));
  }
  if (filters.categories.length > 0) {
    result = result.filter(t => filters.categories.includes(t.personal_finance_category?.primary || 'Other'));
  }
  if (filters.accounts.length > 0) {
    result = result.filter(t => filters.accounts.includes(t.accountName || 'Unknown'));
  }
  if (filters.channels.length > 0) {
    result = result.filter(t => filters.channels.includes(t.payment_channel || 'other'));
  }
  if (filters.dateFrom) {
    const from = new Date(filters.dateFrom);
    result = result.filter(t => new Date(t.date) >= from);
  }
  if (filters.dateTo) {
    const to = new Date(filters.dateTo);
    to.setHours(23, 59, 59, 999);
    result = result.filter(t => new Date(t.date) <= to);
  }
  if (filters.amountMin) {
    const min = parseFloat(filters.amountMin);
    if (!isNaN(min)) result = result.filter(t => Math.abs(t.amount) >= min);
  }
  if (filters.amountMax) {
    const max = parseFloat(filters.amountMax);
    if (!isNaN(max)) result = result.filter(t => Math.abs(t.amount) <= max);
  }
  return result;
}

function getFieldValue(txn: SpendingTransaction, field: SortField): string {
  switch (field) {
    case 'date': return txn.date;
    case 'merchantName': return txn.merchantName || txn.name;
    case 'name': return txn.name;
    case 'amount': return String(Math.abs(txn.amount));
    case 'accountName': return txn.accountName || 'Unknown';
    case 'institutionName': return txn.institutionName || 'Unknown';
  }
}

function getUniqueValues(txns: SpendingTransaction[], field: SortField): [string, number][] {
  const m = new Map<string, number>();
  txns.forEach(t => {
    const v = getFieldValue(t, field);
    if (v) m.set(v, (m.get(v) || 0) + 1);
  });
  return Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0]));
}

function applyColumnFilters(txns: SpendingTransaction[], colFilters: ColumnFilters): SpendingTransaction[] {
  let result = txns;
  for (const [field, filter] of Object.entries(colFilters) as [SortField, ColumnFilterValue][]) {
    if (!filter) continue;
    switch (filter.type) {
      case 'checkbox':
        if (filter.selected.length > 0) {
          result = result.filter(t => filter.selected.includes(getFieldValue(t, field)));
        }
        break;
      case 'dateRange':
        if (filter.from) {
          const from = new Date(filter.from);
          result = result.filter(t => new Date(t.date) >= from);
        }
        if (filter.to) {
          const to = new Date(filter.to);
          to.setHours(23, 59, 59, 999);
          result = result.filter(t => new Date(t.date) <= to);
        }
        break;
      case 'amountRange': {
        if (filter.min) {
          const min = parseFloat(filter.min);
          if (!isNaN(min)) result = result.filter(t => Math.abs(t.amount) >= min);
        }
        if (filter.max) {
          const max = parseFloat(filter.max);
          if (!isNaN(max)) result = result.filter(t => Math.abs(t.amount) <= max);
        }
        break;
      }
      case 'search':
        if (filter.term) {
          const lower = filter.term.toLowerCase();
          result = result.filter(t => getFieldValue(t, field).toLowerCase().includes(lower));
        }
        break;
    }
  }
  return result;
}

function columnFilterLabel(field: SortField): string {
  switch (field) {
    case 'date': return 'Date';
    case 'merchantName': return 'Merchant';
    case 'name': return 'Description';
    case 'amount': return 'Amount';
    case 'accountName': return 'Account';
    case 'institutionName': return 'Institution';
  }
}

function columnFilterSummary(filter: ColumnFilterValue): string {
  switch (filter.type) {
    case 'checkbox': return filter.selected.slice(0, 2).join(', ') + (filter.selected.length > 2 ? ` +${filter.selected.length - 2}` : '');
    case 'dateRange': return [filter.from, filter.to].filter(Boolean).join(' – ');
    case 'amountRange': return [filter.min, filter.max].filter(Boolean).join(' – ');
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

function sortTransactions(txns: SpendingTransaction[], field: SortField, dir: SortDir): SpendingTransaction[] {
  const sorted = [...txns];
  sorted.sort((a, b) => {
    let cmp = 0;
    switch (field) {
      case 'date': cmp = new Date(a.date).getTime() - new Date(b.date).getTime(); break;
      case 'merchantName': cmp = (a.merchantName || a.name).localeCompare(b.merchantName || b.name); break;
      case 'name': cmp = a.name.localeCompare(b.name); break;
      case 'amount': cmp = Math.abs(a.amount) - Math.abs(b.amount); break;
      case 'accountName': cmp = (a.accountName || '').localeCompare(b.accountName || ''); break;
      case 'institutionName': cmp = (a.institutionName || '').localeCompare(b.institutionName || ''); break;
    }
    return dir === 'asc' ? cmp : -cmp;
  });
  return sorted;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function MultiSelectFilter({ label, options, selected, onToggle }: { label: string;
  options: [string, number][];
  selected: string[];
  onToggle: (val: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`px-2 py-1 text-terminal-sm font-mono border rounded flex items-center gap-1 transition-colors ${
          selected.length > 0 ? 'bg-brand-purple-deep text-white border-brand-purple-deep' : 'bg-white hover:border-border'
        }`}
      >
        {label} {selected.length > 0 && <span className="px-1 py-0.5 bg-white/20 rounded text-[8px]">{selected.length}</span>}
        <span className="text-[8px]">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="absolute z-30 top-full mt-1 left-0 bg-white border border-border rounded shadow-sm max-h-60 overflow-auto min-w-[200px]">
          {options.map(([val, count]) => (
            <label key={val} className="flex items-center gap-2 px-2 py-1 hover:bg-bg-row cursor-pointer text-terminal-sm">
              <input
                type="checkbox"
                checked={selected.includes(val)}
                onChange={() => onToggle(val)}
                className="w-3 h-3 rounded"
              />
              <span className="truncate flex-1">{val}</span>
              <span className="text-text-faint text-terminal-xs">{count}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function SortHeader({ label, field, currentField, currentDir, onSort, className = '' }: { label: string;
  field: SortField;
  currentField: SortField;
  currentDir: SortDir;
  onSort: (f: SortField) => void;
  className?: string;
}) {
  const isActive = currentField === field;
  return (
    <th
      className={`px-2 py-1 text-terminal-xs font-semibold font-mono uppercase tracking-widest cursor-pointer select-none hover:bg-gray-100 transition-colors ${className}`}
      onClick={() => onSort(field)}
    >
      <span className="flex items-center gap-1">
        {label}
        {isActive && <span className="text-[8px]">{currentDir === 'asc' ? '▲' : '▼'}</span>}
      </span>
    </th>
  );
}

/** ADD-01 (Alex, 2026-11-30): a book as the new-account form lists it — GET /api/entities, the route the time sheet reads its books from. */
interface CreateCoaBook {
  readonly id: string;
  readonly name: string;
  readonly entity_type: string;
}

/**
 * ADD-01 (Alex, 2026-11-30): the new-account form while categorizing — BOOK (the caller's books), SECTION (that book's, coa/sections.ts
 * sectionsFor, opening on its first expense section) and NAME. It POSTs { entityId, section, name } to /api/chart-of-accounts: the number
 * and the family come from the section. Until then it sent { code, name, accountType, entityType } — no book — and the route answered 400
 * "entityId is required". The books' read failing says so in the form, never an empty list; a refusal is the route's own words.
 */
function CreateCoaModal({ onClose, onCreate }: { onClose: () => void;
  onCreate: (account: CoaOption) => void;
}) {
  const [books, setBooks] = useState<readonly CreateCoaBook[] | null>(null);
  const [booksError, setBooksError] = useState<string | null>(null);
  const [bookId, setBookId] = useState('');
  const [section, setSection] = useState('');
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const readBooks = async (): Promise<CreateCoaBook[]> => {
      const res = await fetch('/api/entities');
      if (!res.ok) throw new Error(`the books route answered ${res.status}`);
      const body = (await res.json()) as { entities?: unknown };
      if (!Array.isArray(body.entities)) throw new Error('the books route answered no list of books');
      return body.entities.map((e: { id?: unknown; name?: unknown; entity_type?: unknown }) => {
        if (typeof e.id !== 'string' || typeof e.name !== 'string' || typeof e.entity_type !== 'string') throw new Error('the books route answered a book with no id, name or type');
        return { id: e.id, name: e.name, entity_type: e.entity_type };
      });
    };
    readBooks().then(
      (list) => { if (!cancelled) setBooks(list); },
      (err: unknown) => { if (!cancelled) setBooksError(`the books could not be read — ${err instanceof Error ? err.message : String(err)}`); },
    );
    return () => { cancelled = true; };
  }, []);

  const book = books === null ? undefined : books.find((b) => b.id === bookId);
  /** The picked book's sections — none until a book is picked. */
  const sections = book === undefined ? null : sectionsFor(book.entity_type);
  /** A book picked: SECTION opens on that book's first expense section; "— book —" again clears it. */
  const pickBook = (id: string) => {
    setBookId(id);
    const picked = books === null ? undefined : books.find((b) => b.id === id);
    setSection(picked === undefined ? '' : sectionsFor(picked.entity_type).filter((s) => s.family === 'expense')[0].key);
  };

  const handleCreate = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/chart-of-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityId: bookId, section, name })
      });
      const data = await res.json();
      if (!res.ok) { setError(typeof data?.error === 'string' ? data.error : `the chart route answered ${res.status}`); setSaving(false); return; }
      onCreate(data.account);
      onClose();
    } catch (err) {
      setError(`the account could not be added — ${err instanceof Error ? err.message : String(err)}`);
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded shadow-sm w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="bg-brand-purple-deep text-white px-4 py-3 rounded-t-lg flex items-center justify-between">
          <span className="text-sm font-semibold">Create New COA Account</span>
          <button onClick={onClose} className="text-white/60 hover:text-white text-terminal-lg">×</button>
        </div>
        <div className="p-4 space-y-3">
          {error && <div className="text-xs text-brand-red bg-red-50 px-3 py-2 rounded" role="alert" data-create-coa-error>{error}</div>}
          {booksError !== null && <div className="text-xs text-brand-red bg-red-50 px-3 py-2 rounded" role="alert" data-create-coa-books-unread>{booksError}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">Book</label>
              <select value={bookId} onChange={e => pickBook(e.target.value)} className="w-full px-3 py-2 border rounded text-sm" disabled={books === null} data-create-coa-book>
                <option value="">— book —</option>
                {books !== null && books.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">Section</label>
              <select value={section} onChange={e => setSection(e.target.value)} className="w-full px-3 py-2 border rounded text-sm" disabled={sections === null} data-create-coa-section>
                {sections !== null && sections.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Account Name</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Office Supplies" className="w-full px-3 py-2 border rounded text-sm" data-create-coa-name />
          </div>
        </div>
        <div className="px-4 pb-4 flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" loading={saving} onClick={handleCreate} disabled={book === undefined || section === '' || name.trim() === ''}>Create</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Column Filter Dropdown ──────────────────────────────────────────────────

function ColumnFilterDropdown({ field,
  filterType,
  allTransactions,
  currentFilter,
  onApply,
  onCancel,
  anchorEl,
  sortField,
  sortDir,
  onSortWithDir,
  coaLookup,
}: { field: SortField;
  filterType: 'checkbox' | 'dateRange' | 'amountRange' | 'search';
  allTransactions: SpendingTransaction[];
  currentFilter: ColumnFilterValue | undefined;
  onApply: (filter: ColumnFilterValue | undefined) => void;
  onCancel: () => void;
  anchorEl: HTMLElement | null;
  sortField: SortField;
  sortDir: SortDir;
  onSortWithDir: (field: SortField, dir: SortDir) => void;
  coaLookup: Map<string, CoaOption>;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Local state
  const [localSearch, setLocalSearch] = useState('');
  const [localSelected, setLocalSelected] = useState<Set<string>>(() => {
    if (currentFilter?.type === 'checkbox') return new Set(currentFilter.selected);
    return new Set();
  });
  const [localFrom, setLocalFrom] = useState(() =>
    currentFilter?.type === 'dateRange' ? currentFilter.from : ''
  );
  const [localTo, setLocalTo] = useState(() =>
    currentFilter?.type === 'dateRange' ? currentFilter.to : ''
  );
  const [localMin, setLocalMin] = useState(() =>
    currentFilter?.type === 'amountRange' ? currentFilter.min : ''
  );
  const [localMax, setLocalMax] = useState(() =>
    currentFilter?.type === 'amountRange' ? currentFilter.max : ''
  );
  const [localTerm, setLocalTerm] = useState(() =>
    currentFilter?.type === 'search' ? currentFilter.term : ''
  );

  // Unique values for checkbox type
  const uniqueValues = useMemo(() => {
    if (filterType !== 'checkbox') return [];
    return getUniqueValues(allTransactions, field);
  }, [allTransactions, field, filterType]);

  const filteredValues = useMemo(() => {
    if (!localSearch) return uniqueValues;
    const lower = localSearch.toLowerCase();
    return uniqueValues.filter(([val]) => val.toLowerCase().includes(lower));
  }, [uniqueValues, localSearch]);

  // Position
  const [pos, setPos] = useState({ top: 0, left: 0, alignRight: false });

  useEffect(() => {
    if (!anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const alignRight = rect.left > window.innerWidth * 0.6;
    setPos({
      top: rect.bottom + 4,
      left: alignRight ? 0 : rect.left,
      alignRight,
    });
  }, [anchorEl]);

  // Auto-focus search
  useEffect(() => {
    const t = setTimeout(() => searchRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  // Click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onCancel();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onCancel]);

  const handleApply = () => {
    switch (filterType) {
      case 'checkbox':
        onApply(localSelected.size > 0 ? { type: 'checkbox', selected: Array.from(localSelected) } : undefined);
        break;
      case 'dateRange':
        onApply(localFrom || localTo ? { type: 'dateRange', from: localFrom, to: localTo } : undefined);
        break;
      case 'amountRange':
        onApply(localMin || localMax ? { type: 'amountRange', min: localMin, max: localMax } : undefined);
        break;
      case 'search':
        onApply(localTerm ? { type: 'search', term: localTerm } : undefined);
        break;
    }
  };

  const sortAscLabel = field === 'date' ? 'Sort Oldest First' : field === 'amount' ? 'Sort Low \u2192 High' : 'Sort A \u2192 Z';
  const sortDescLabel = field === 'date' ? 'Sort Newest First' : field === 'amount' ? 'Sort High \u2192 Low' : 'Sort Z \u2192 A';
  const isSortedAsc = sortField === field && sortDir === 'asc';
  const isSortedDesc = sortField === field && sortDir === 'desc';

  const displayVal = (val: string) => {
    return val;
  };

  const panelStyle: React.CSSProperties = {
    top: pos.top,
    ...(pos.alignRight && anchorEl
      ? { right: window.innerWidth - anchorEl.getBoundingClientRect().right }
      : { left: pos.left }),
  };

  return createPortal(
    <div ref={panelRef} className="fixed bg-white border border-border rounded shadow-sm z-[100] w-64" style={panelStyle}>
      {/* Sort controls */}
      <div className="border-b border-border-light p-2 space-y-1">
        <button
          onClick={() => { onSortWithDir(field, 'asc'); onCancel(); }}
          className={`w-full text-left px-2 py-1.5 text-xs rounded hover:bg-bg-row flex items-center gap-2 ${isSortedAsc ? 'text-brand-purple-deep font-semibold bg-brand-purple-deep/5' : 'text-text-secondary'}`}
        >
          <span className="text-[10px]">{'\u25B2'}</span> {sortAscLabel}
        </button>
        <button
          onClick={() => { onSortWithDir(field, 'desc'); onCancel(); }}
          className={`w-full text-left px-2 py-1.5 text-xs rounded hover:bg-bg-row flex items-center gap-2 ${isSortedDesc ? 'text-brand-purple-deep font-semibold bg-brand-purple-deep/5' : 'text-text-secondary'}`}
        >
          <span className="text-[10px]">{'\u25BC'}</span> {sortDescLabel}
        </button>
      </div>

      {/* Filter content */}
      <div className="p-2">
        {filterType === 'checkbox' && (
          <>
            {uniqueValues.length > 6 && (
              <input
                ref={searchRef}
                type="text"
                placeholder="Search..."
                value={localSearch}
                onChange={e => setLocalSearch(e.target.value)}
                className="w-full px-2 py-1.5 text-xs border rounded mb-2 outline-none focus:border-brand-purple-deep"
              />
            )}
            <div className="flex items-center justify-between mb-1 px-1">
              <button onClick={() => setLocalSelected(new Set(filteredValues.map(([v]) => v)))} className="text-[10px] text-brand-purple-deep hover:underline">Select All</button>
              <button onClick={() => setLocalSelected(new Set())} className="text-[10px] text-brand-red hover:underline">Clear All</button>
            </div>
            <div className="max-h-[300px] overflow-auto border rounded">
              {filteredValues.map(([val, count]) => (
                <label key={val} className="flex items-center gap-2 px-2 py-1.5 hover:bg-bg-row cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={localSelected.has(val)}
                    onChange={() => {
                      setLocalSelected(prev => {
                        const next = new Set(prev);
                        if (next.has(val)) next.delete(val); else next.add(val);
                        return next;
                      });
                    }}
                    className="w-3.5 h-3.5 rounded flex-shrink-0"
                  />
                  <span className="truncate flex-1">{displayVal(val)}</span>
                  <span className="text-text-faint text-[10px] flex-shrink-0">({count})</span>
                </label>
              ))}
              {filteredValues.length === 0 && (
                <div className="px-2 py-3 text-center text-text-faint text-xs">No values found</div>
              )}
            </div>
          </>
        )}

        {filterType === 'dateRange' && (
          <div className="space-y-2">
            <div>
              <label className="block text-[10px] text-text-muted mb-1">From</label>
              <input ref={searchRef} type="date" value={localFrom} onChange={e => setLocalFrom(e.target.value)} className="w-full px-2 py-1.5 text-xs border rounded outline-none focus:border-brand-purple-deep" />
            </div>
            <div>
              <label className="block text-[10px] text-text-muted mb-1">To</label>
              <input type="date" value={localTo} onChange={e => setLocalTo(e.target.value)} className="w-full px-2 py-1.5 text-xs border rounded outline-none focus:border-brand-purple-deep" />
            </div>
          </div>
        )}

        {filterType === 'amountRange' && (
          <div className="space-y-2">
            <div>
              <label className="block text-[10px] text-text-muted mb-1">Min</label>
              <input ref={searchRef} type="number" placeholder="0.00" value={localMin} onChange={e => setLocalMin(e.target.value)} className="w-full px-2 py-1.5 text-xs border rounded outline-none focus:border-brand-purple-deep" />
            </div>
            <div>
              <label className="block text-[10px] text-text-muted mb-1">Max</label>
              <input type="number" placeholder="999999" value={localMax} onChange={e => setLocalMax(e.target.value)} className="w-full px-2 py-1.5 text-xs border rounded outline-none focus:border-brand-purple-deep" />
            </div>
          </div>
        )}

        {filterType === 'search' && (
          <input ref={searchRef} type="text" placeholder="Search descriptions..." value={localTerm} onChange={e => setLocalTerm(e.target.value)} className="w-full px-2 py-1.5 text-xs border rounded outline-none focus:border-brand-purple-deep" />
        )}
      </div>

      {/* Apply / Cancel */}
      <div className="border-t border-border-light p-2 flex justify-between gap-2">
        <button onClick={() => onApply(undefined)} className="text-[10px] text-brand-red hover:underline">Clear</button>
        <div className="flex gap-2">
          <button onClick={onCancel} className="px-3 py-1 text-xs border rounded hover:bg-bg-row">Cancel</button>
          <button onClick={handleApply} className="px-3 py-1 text-xs bg-brand-purple-deep text-white rounded hover:bg-brand-purple-hover">Apply</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// ─── Filterable Header ──────────────────────────────────────────────────────

function FilterableHeader({ label, field, sortField, sortDir, onSort,
  filterType, allTransactions, columnFilter, onApplyColumnFilter,
  className, coaLookup,
}: { label: string;
  field: SortField;
  sortField: SortField;
  sortDir: SortDir;
  onSort: (f: SortField, dir?: SortDir) => void;
  filterType: 'checkbox' | 'dateRange' | 'amountRange' | 'search';
  allTransactions: SpendingTransaction[];
  columnFilter: ColumnFilterValue | undefined;
  onApplyColumnFilter: (field: SortField, value: ColumnFilterValue | undefined) => void;
  className?: string;
  coaLookup: Map<string, CoaOption>;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const isSortActive = sortField === field;
  const hasFilter = !!columnFilter;

  return (
    <th className={`px-2 py-1 text-terminal-xs font-semibold font-mono uppercase tracking-widest select-none ${className || ''}`}>
      <span className="flex items-center gap-0.5">
        <span
          className="cursor-pointer hover:underline truncate"
          onClick={() => onSort(field)}
        >
          {label}
          {isSortActive && <span className="text-[8px] ml-0.5">{sortDir === 'asc' ? '\u25B2' : '\u25BC'}</span>}
        </span>
        <button
          ref={btnRef}
          onClick={e => { e.stopPropagation(); setOpen(!open); }}
          className={`ml-auto w-3.5 h-3.5 flex items-center justify-center rounded text-[8px] flex-shrink-0 ${
            hasFilter
              ? 'text-amber-400 bg-amber-400/20'
              : 'text-white/40 hover:text-white/80 hover:bg-white/10'
          }`}
        >
          {'\u25BC'}
        </button>
      </span>
      {open && (
        <ColumnFilterDropdown
          field={field}
          filterType={filterType}
          allTransactions={allTransactions}
          currentFilter={columnFilter}
          onApply={(val) => { onApplyColumnFilter(field, val); setOpen(false); }}
          onCancel={() => setOpen(false)}
          anchorEl={btnRef.current}
          sortField={sortField}
          sortDir={sortDir}
          onSortWithDir={(f, d) => onSort(f, d)}
          coaLookup={coaLookup}
        />
      )}
    </th>
  );
}

// ─── JE Proof Helpers ────────────────────────────────────────────────────────

function getProofDrAccounts(journalProof: any): string {
  if (!journalProof?.ledgerEntries) return '\u2014';
  return journalProof.ledgerEntries
    .filter((le: any) => le.entryType === 'D')
    .map((le: any) => `${le.accountCode} - ${le.accountName}`)
    .join(', ') || '\u2014';
}

function getProofCrAccounts(journalProof: any): string {
  if (!journalProof?.ledgerEntries) return '\u2014';
  return journalProof.ledgerEntries
    .filter((le: any) => le.entryType === 'C')
    .map((le: any) => `${le.accountCode} - ${le.accountName}`)
    .join(', ') || '\u2014';
}

function isProofBalanced(journalProof: any): boolean | null {
  if (!journalProof?.ledgerEntries) return null;
  const dr = journalProof.ledgerEntries
    .filter((le: any) => le.entryType === 'D')
    .reduce((sum: number, le: any) => sum + Number(le.amount), 0);
  const cr = journalProof.ledgerEntries
    .filter((le: any) => le.entryType === 'C')
    .reduce((sum: number, le: any) => sum + Number(le.amount), 0);
  return dr === cr;
}

function formatProofDate(d: string | null | undefined): string {
  if (!d) return '\u2014';
  const dt = new Date(d);
  return `${String(dt.getMonth() + 1).padStart(2, '0')}/${String(dt.getDate()).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

// ─── Virtualized Table ───────────────────────────────────────────────────────

function VirtualTable({ rows,
  coaOptions,
  coaGroupedByEntity,
  selected,
  setSelected,
  rowChanges,
  setRowChanges,
  sortField,
  sortDir,
  onSort,
  variant,
  coaLookup,
  allTransactions,
  columnFilters,
  onApplyColumnFilter,
}: { rows: SpendingTransaction[];
  coaOptions: CoaOption[];
  coaGroupedByEntity: Record<string, CoaOption[]>;
  selected: Set<string>;
  setSelected: (fn: (prev: Set<string>) => Set<string>) => void;
  rowChanges: Record<string, { coa: string; sub: string }>;
  setRowChanges: React.Dispatch<React.SetStateAction<Record<string, { coa: string; sub: string }>>>;
  sortField: SortField;
  sortDir: SortDir;
  onSort: (f: SortField, dir?: SortDir) => void;
  variant: 'pending' | 'committed';
  coaLookup: Map<string, CoaOption>;
  allTransactions: SpendingTransaction[];
  columnFilters: ColumnFilters;
  onApplyColumnFilter: (field: SortField, value: ColumnFilterValue | undefined) => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const ROW_HEIGHT = 30;

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 20,
  });

  // PENDING-01: in the queue a row still pending at the bank has no tick box, so select-all never reaches it. In the
  // committed table every row is tickable — Uncommit works on a pending one as on any other.
  const tickable = variant === 'pending' ? committableRows(rows) : rows;
  const allSelected = tickable.length > 0 && tickable.every(r => selected.has(r.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelected(prev => {
        const next = new Set(prev);
        tickable.forEach(r => next.delete(r.id));
        return next;
      });
    } else {
      setSelected(prev => {
        const next = new Set(prev);
        tickable.forEach(r => next.add(r.id));
        return next;
      });
    }
  };

  const toggleOne = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  return (
    <div ref={parentRef} className="overflow-auto [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:bg-bg-row [&::-webkit-scrollbar-thumb]:bg-brand-purple/30 [&::-webkit-scrollbar-thumb]:rounded" style={{ maxHeight: '600px' }}>
      <table className={`w-full text-xs border-collapse ${variant === 'committed' ? 'min-w-[1500px]' : 'min-w-[900px]'}`}>
        <thead className="bg-gray-50 text-text-secondary sticky top-0 z-10">
          <tr>
            <th className="px-2 py-1 w-10 sticky left-0 bg-gray-50 z-20">
              <input type="checkbox" checked={allSelected} onChange={toggleAll} className="w-3 h-3 rounded" />
            </th>
            <FilterableHeader label="Date" field="date" sortField={sortField} sortDir={sortDir} onSort={onSort} filterType="dateRange" allTransactions={allTransactions} columnFilter={columnFilters.date} onApplyColumnFilter={onApplyColumnFilter} coaLookup={coaLookup} className="w-24" />
            <FilterableHeader label="Merchant" field="merchantName" sortField={sortField} sortDir={sortDir} onSort={onSort} filterType="checkbox" allTransactions={allTransactions} columnFilter={columnFilters.merchantName} onApplyColumnFilter={onApplyColumnFilter} coaLookup={coaLookup} className="min-w-[130px]" />
            <FilterableHeader label="Desc" field="name" sortField={sortField} sortDir={sortDir} onSort={onSort} filterType="search" allTransactions={allTransactions} columnFilter={columnFilters.name} onApplyColumnFilter={onApplyColumnFilter} coaLookup={coaLookup} className="min-w-[200px]" />
            <FilterableHeader label="Amount" field="amount" sortField={sortField} sortDir={sortDir} onSort={onSort} filterType="amountRange" allTransactions={allTransactions} columnFilter={columnFilters.amount} onApplyColumnFilter={onApplyColumnFilter} coaLookup={coaLookup} className="w-24 text-right" />
            <FilterableHeader label="Account" field="accountName" sortField={sortField} sortDir={sortDir} onSort={onSort} filterType="checkbox" allTransactions={allTransactions} columnFilter={columnFilters.accountName} onApplyColumnFilter={onApplyColumnFilter} coaLookup={coaLookup} className="w-28" />
            <FilterableHeader label="Inst" field="institutionName" sortField={sortField} sortDir={sortDir} onSort={onSort} filterType="checkbox" allTransactions={allTransactions} columnFilter={columnFilters.institutionName} onApplyColumnFilter={onApplyColumnFilter} coaLookup={coaLookup} className="w-28" />
            <th className="px-2 py-1 text-terminal-xs font-semibold font-mono uppercase tracking-widest min-w-[180px]">COA</th>
            {variant === 'committed' && (
              <>
                <th className="px-2 py-1 text-terminal-xs font-semibold font-mono uppercase tracking-widest w-20">JE ID</th>
                <th className="px-2 py-1 text-terminal-xs font-semibold font-mono uppercase tracking-widest w-28">DR Acct</th>
                <th className="px-2 py-1 text-terminal-xs font-semibold font-mono uppercase tracking-widest w-28">CR Acct</th>
                <th className="px-2 py-1 text-terminal-xs font-semibold font-mono uppercase tracking-widest w-10 text-center">D=C</th>
                <th className="px-2 py-1 text-terminal-xs font-semibold font-mono uppercase tracking-widest w-20">Entity</th>
                <th className="px-2 py-1 text-terminal-xs font-semibold font-mono uppercase tracking-widest w-24">By</th>
                <th className="px-2 py-1 text-terminal-xs font-semibold font-mono uppercase tracking-widest w-20">At</th>
                <th className="px-2 py-1 text-terminal-xs font-semibold font-mono uppercase tracking-widest w-8 text-center" title="Trigger-enforced immutability">{'\uD83D\uDD12'}</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {/* spacer for virtual scroll offset */}
          {virtualizer.getVirtualItems().length > 0 && (
            <tr style={{ height: virtualizer.getVirtualItems()[0]?.start || 0 }}>
              <td colSpan={variant === 'pending' ? 8 : 16} />
            </tr>
          )}
          {virtualizer.getVirtualItems().map(vRow => {
            const txn = rows[vRow.index];
            const isSelected = selected.has(txn.id);
            // PENDING-01: the bank still lists this row as pending — marked in both tables; in the queue it cannot be ticked or given an account.
            const pendingAtBank = isPendingAtBank(txn);
            const rowBg = isSelected
              ? 'bg-brand-purple-deep/5'
              : vRow.index % 2 === 0
                ? 'bg-white'
                : 'bg-bg-row';

            return (
              <tr
                key={txn.id}
                data-index={vRow.index}
                className={`${rowBg} hover:bg-brand-purple-deep/[.07] border-b border-border-light transition-colors`}
                style={{ height: ROW_HEIGHT }}
              >
                {/* Checkbox — PENDING-01: none in the queue for a row still pending at the bank */}
                <td className="py-1 px-2 sticky left-0 z-[5]" style={{ background: 'inherit' }}>
                  {!(variant === 'pending' && pendingAtBank) && (
                    <input type="checkbox" checked={isSelected} onChange={() => toggleOne(txn.id)} className="w-3 h-3 rounded" />
                  )}
                </td>
                {/* Date */}
                <td className="py-1 px-2 text-text-muted whitespace-nowrap font-mono text-terminal-base">{formatDate(txn.date)}</td>
                {/* Merchant */}
                <td className="py-1 px-2">
                  <div className="flex items-center gap-1">
                    {txn.logo_url && <img src={txn.logo_url} alt="" className="w-3.5 h-3.5 rounded-sm flex-shrink-0" />}
                    <span className="truncate font-medium text-terminal-base">{txn.merchantName || '\u2014'}</span>
                  </div>
                </td>
                {/* Description — PENDING-01: the chip first, so a long description can never push it out of sight */}
                <td className="py-1 px-2 text-text-secondary text-terminal-sm truncate">
                  {pendingAtBank && (
                    <span data-pending-at-bank-chip className="mr-1.5 inline-block rounded bg-amber-100 px-1 text-[9px] font-mono font-semibold tracking-wider text-amber-800 whitespace-nowrap align-middle">{PENDING_AT_BANK_CHIP}</span>
                  )}
                  {txn.name}
                </td>
                {/* Amount */}
                <td className="py-1 px-2 text-right font-mono font-semibold whitespace-nowrap text-terminal-base">
                  <span className={txn.amount > 0 ? 'text-brand-red' : 'text-brand-green'}>
                    {txn.amount > 0 ? '-' : '+'}{bankMoneyWords(Math.abs(txn.amount), txn.currency)}
                  </span>
                </td>
                {/* Account */}
                <td className="py-1 px-2 font-mono text-terminal-sm text-text-muted truncate">{txn.accountName || '\u2014'}</td>
                {/* Institution */}
                <td className="py-1 px-2 font-mono text-terminal-sm text-text-muted truncate">{txn.institutionName || '\u2014'}</td>
                {/* COA dropdown — PENDING-01: no account to pick for a row still pending at the bank; the cell says so */}
                <td className="py-1 px-2">
                  {variant === 'pending' && pendingAtBank ? (
                    <span data-pending-at-bank-cell className="font-mono text-terminal-sm text-amber-800 whitespace-nowrap">{PENDING_AT_BANK_CELL}</span>
                  ) : variant === 'pending' ? (
                    <select
                      value={rowChanges[txn.id]?.coa || ''}
                      onChange={e => setRowChanges(prev => ({ ...prev, [txn.id]: { ...(prev[txn.id] || { coa: '', sub: '' }), coa: e.target.value } }))}
                      className="w-full text-terminal-sm font-mono border border-border rounded px-1 py-0.5 bg-white focus:border-brand-purple-deep focus:ring-1 focus:ring-brand-purple-deep outline-none"
                    >
                      <option value="">{txn.predicted_coa_code ? `${txn.predicted_coa_code} - ${coaLookup.get(txn.predicted_coa_code)?.name || 'Unknown'}` : 'Select...'}</option>
                      {Object.entries(coaGroupedByEntity).map(([entity, opts]) => (
                        <optgroup key={entity} label={ENTITY_LABELS[entity] || entity || 'General'}>
                          {opts.map(o => <option key={o.id} value={`${o.code}|${o.entity_id || ''}`}>{o.code} - {o.name} ({ENTITY_LABELS[o.entity_type || ''] || o.entity_type || 'General'})</option>)}
                        </optgroup>
                      ))}
                      <option value="__NEW__">+ Add Category</option>
                    </select>
                  ) : (() => {
                    const jp = (txn as any).journalProof;
                    const drEntry = jp?.ledgerEntries?.find((e: any) => e.entryType === 'D' && e.accountCode !== txn.accountCode);
                    const drName = jp?.ledgerEntries?.find((e: any) => e.entryType === 'D' && e.accountCode === txn.accountCode)?.accountName;
                    const displayName = drName || coaLookup.get(txn.accountCode!)?.name;
                    return (
                      <span className="font-mono text-brand-green text-terminal-sm">
                        {txn.accountCode}
                        {displayName && <span className="text-text-faint ml-1">{displayName}</span>}
                      </span>
                    );
                  })()}
                </td>
                {/* JE Proof columns */}
                {variant === 'committed' && (() => {
                  const jp = (txn as any).journalProof;
                  const balanced = isProofBalanced(jp);
                  return (
                    <>
                      <td className="py-1 px-2 font-mono text-terminal-sm whitespace-nowrap text-brand-purple" title={jp?.jeId || ''}>
                        {jp?.jeId ? jp.jeId.slice(0, 8) : '\u2014'}
                      </td>
                      <td className="py-1 px-2 text-terminal-sm text-text-secondary truncate" title={getProofDrAccounts(jp)}>
                        {getProofDrAccounts(jp)}
                      </td>
                      <td className="py-1 px-2 text-terminal-sm text-text-secondary truncate" title={getProofCrAccounts(jp)}>
                        {getProofCrAccounts(jp)}
                      </td>
                      <td className="py-1 px-2 text-center text-terminal-base">
                        {balanced === null ? '\u2014' : balanced ? <span className="text-brand-green font-bold">{'\u2713'}</span> : <span className="text-brand-red font-bold">{'\u2717'}</span>}
                      </td>
                      <td className="py-1 px-2 text-terminal-sm text-text-muted truncate">{jp?.entityName || '\u2014'}</td>
                      <td className="py-1 px-2 text-terminal-sm text-text-muted truncate" title={jp?.createdBy || ''}>
                        {jp?.createdBy || '\u2014'}
                      </td>
                      <td className="py-1 px-2 text-terminal-sm text-text-faint font-mono whitespace-nowrap">{formatProofDate(jp?.createdAt)}</td>
                      <td className="py-1 px-2 text-center" title="Immutable (trigger-enforced)">
                        <span className="text-brand-gold">{'\uD83D\uDD12'}</span>
                      </td>
                    </>
                  );
                })()}
              </tr>
            );
          })}
          {/* bottom spacer */}
          {virtualizer.getVirtualItems().length > 0 && (
            <tr style={{
              height: virtualizer.getTotalSize() - (virtualizer.getVirtualItems()[virtualizer.getVirtualItems().length - 1]?.end || 0)
            }}>
              <td colSpan={variant === 'pending' ? 8 : 16} />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}


// ─── Toast ───────────────────────────────────────────────────────────────────

function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 3000); return () => clearTimeout(t); }, [onDone]);
  return (
    <div className="fixed bottom-4 right-4 z-50 bg-green-600 text-white px-4 py-3 rounded shadow-sm text-sm font-medium animate-[fadeIn_0.2s_ease-in]">
      {message}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function SpendingTab({ transactions: pendingAsRead, committedTransactions: committedAsRead, coaOptions, onReload }: SpendingTabProps & { }) {
  // State
  const [pendingFilters, setPendingFilters] = useState<ActiveFilters>(EMPTY_FILTERS);
  const [committedFilters, setCommittedFilters] = useState<ActiveFilters>(EMPTY_FILTERS);
  const [pendingSort, setPendingSort] = useState<{ field: SortField; dir: SortDir }>({ field: 'date', dir: 'desc' });
  const [committedSort, setCommittedSort] = useState<{ field: SortField; dir: SortDir }>({ field: 'date', dir: 'desc' });
  const [selectedPending, setSelectedPending] = useState<Set<string>>(new Set());
  const [selectedCommitted, setSelectedCommitted] = useState<Set<string>>(new Set());
  const [rowChanges, setRowChanges] = useState<Record<string, { coa: string; sub: string }>>({});
  const [batchCoa, setBatchCoa] = useState('');
  const [batchSub, setBatchSub] = useState('');
  // ── DIM-3: commit-time dimensions — vendor (per batch) + allocation links.
  // Vendor is a CONFIRMABLE pick: the merchant-match chip requires a click,
  // never auto-writes. Links absent = dimensionless (legacy-epoch semantic);
  // present → the server enforces sum-to-100 fail-loud regardless of the UI.
  const [vendors, setVendors] = useState<{ id: string; vendor_name: string }[]>([]);
  const [batchVendor, setBatchVendor] = useState('');
  const [batchLinks, setBatchLinks] = useState<{ targetType: 'project' | 'routine' | 'trip' | 'module'; targetId: string; percent: string }[]>([]);
  const [linkTargets, setLinkTargets] = useState<{
    projects: { id: string; title: string }[];
    routines: { id: string; name: string }[];
    trips: { id: string; name: string }[];
  } | null>(null);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [showCreateCoa, setShowCreateCoa] = useState(false);
  const [localCoaOptions, setLocalCoaOptions] = useState<CoaOption[]>(coaOptions);
  const [committing, setCommitting] = useState(false);
  const [uncommitting, setUncommitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeTable, setActiveTable] = useState<'pending' | 'committed'>('pending');
  const [pendingColFilters, setPendingColFilters] = useState<ColumnFilters>(EMPTY_COL_FILTERS);
  const [committedColFilters, setCommittedColFilters] = useState<ColumnFilters>(EMPTY_COL_FILTERS);
  // PENDING-01: the committed table shows only its rows still pending at the bank — to tick and Uncommit — or all of them.
  const [onlyPendingAtBank, setOnlyPendingAtBank] = useState(false);
  // UNCOMMIT-SAFE-01 (2026-12-21): Commit and Uncommit send the ticked rows in slices (src/lib/books/rowsInSlices.ts).
  // A run's running words while it goes (null when none goes); what a run that did not do every row leaves on its bar.
  const [commitRun, setCommitRun] = useState<string | null>(null);
  const [uncommitRun, setUncommitRun] = useState<string | null>(null);
  const [commitEnd, setCommitEnd] = useState<RunEnd | null>(null);
  const [uncommitEnd, setUncommitEnd] = useState<RunEnd | null>(null);
  // The rows a run here has done — posted or reversed — until the next reload. Each leaves its table at once, as the
  // reload would take it out, so it can be neither ticked nor sent again; everything below reads these two lists.
  const [doneHere, setDoneHere] = useState<ReadonlySet<string>>(new Set());
  const transactions = useMemo(() => pendingAsRead.filter((t) => !doneHere.has(t.id)), [pendingAsRead, doneHere]);
  const committedTransactions = useMemo(() => committedAsRead.filter((t) => !doneHere.has(t.id)), [committedAsRead, doneHere]);
  // False once the screen is gone: a run sends nothing after that and sets nothing. Set on mount as well — strict mode mounts twice.
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  // Sync coaOptions from parent
  useEffect(() => { setLocalCoaOptions(coaOptions); }, [coaOptions]);

  // Watch for __NEW__ in rowChanges to trigger COA modal
  useEffect(() => {
    for (const [id, change] of Object.entries(rowChanges)) {
      if (change.coa === '__NEW__') {
        setShowCreateCoa(true);
        setRowChanges(prev => ({ ...prev, [id]: { ...prev[id], coa: '' } }));
        break;
      }
    }
  }, [rowChanges]);

  // Derived
  const coaLookup = useMemo(() => {
    const map = new Map<string, CoaOption>();
    localCoaOptions.forEach(o => map.set(o.code, o));
    return map;
  }, [localCoaOptions]);

  const coaGroupedByEntity = useMemo(() => {
    const g: Record<string, CoaOption[]> = {};
    localCoaOptions.forEach(o => {
      const key = o.entity_type || o.accountType;
      if (!g[key]) g[key] = [];
      g[key].push(o);
    });
    return g;
  }, [localCoaOptions]);

  // PENDING-01: A PENDING BANK ROW IS NEVER COMMITTED (src/lib/books/bankPending.ts). The queue draws no tick box
  // and no account select for one, and select-all skips it; the batch and the per-row commit read what they send
  // through the leaf all the same, so the bar's count, its sum and both commit paths can never include one.
  const selectedToCommit = useMemo(
    () => new Set(committableIds(Array.from(selectedPending), transactions)),
    [selectedPending, transactions],
  );
  const rowEntriesToCommit = useMemo(() => {
    const chosen = Object.entries(rowChanges).filter(([, c]) => c.coa && c.coa !== '__NEW__');
    const allowed = new Set(committableIds(chosen.map(([id]) => id), transactions));
    return chosen.filter(([id]) => allowed.has(id));
  }, [rowChanges, transactions]);
  // The committed rows the bank still lists as pending — counted above the committed table.
  const committedPendingAtBank = useMemo(() => rowsPendingAtBank(committedTransactions), [committedTransactions]);
  // The table shows only them while the button is on AND there are any: when the last one is uncommitted the table shows all again.
  const showingOnlyPendingAtBank = onlyPendingAtBank && committedPendingAtBank.length > 0;

  // DIM-3: the canonical module_key vocabulary — the SAME leaf the server
  // validates against (tabDescriptors keys). One source, no drift.
  const MODULE_KEY_OPTIONS = useMemo(() => Object.keys(TAB_DESCRIPTORS), []);

  // ── DIM-3: vendor list (once) + lazy link-target lists (first editor use). ──
  useEffect(() => {
    let cancelled = false;
    fetch('/api/operations/vendor-directory')
      .then(async (res) => {
        if (!res.ok) return; // vendor picking simply unavailable — no fake list
        const data = await res.json();
        if (!cancelled) setVendors(Array.isArray(data.vendors) ? data.vendors : []);
      })
      .catch(() => { /* picker stays empty — commit works dimensionless */ });
    return () => { cancelled = true; };
  }, []);

  const loadLinkTargets = async () => {
    if (linkTargets) return;
    try {
      const [p, r, t] = await Promise.all([
        fetch('/api/operations/projects').then((res) => (res.ok ? res.json() : { projects: [] })),
        fetch('/api/operations/routines').then((res) => (res.ok ? res.json() : { routines: [] })),
        fetch('/api/trips').then((res) => (res.ok ? res.json() : { trips: [] })),
      ]);
      setLinkTargets({
        projects: Array.isArray(p.projects) ? p.projects : [],
        routines: Array.isArray(r.routines) ? r.routines : [],
        trips: Array.isArray(t.trips) ? t.trips : [],
      });
    } catch {
      setBatchError('Could not load link targets — try again.');
    }
  };

  // Integer centipercent sum — the same mechanism the server enforces.
  const linksCentiSum = useMemo(
    () => batchLinks.reduce((s, l) => {
      const p = parseFloat(l.percent);
      return Number.isFinite(p) ? s + Math.round(p * 100) : s;
    }, 0),
    [batchLinks],
  );
  const linksSumOk = batchLinks.length === 0 || linksCentiSum === 10000;

  // The vendor SUGGESTION: the selected batch's dominant merchant name matched
  // (case-insensitive) against the directory — rendered as a chip that
  // REQUIRES a click; never auto-applied.
  const suggestedVendor = useMemo(() => {
    if (batchVendor || vendors.length === 0 || selectedToCommit.size === 0) return null;
    const merchants = transactions
      .filter((t) => selectedToCommit.has(t.id))
      .map((t) => t.merchantName)
      .filter((m): m is string => !!m);
    if (merchants.length === 0) return null;
    const counts: Record<string, number> = {};
    merchants.forEach((m) => { counts[m] = (counts[m] || 0) + 1; });
    const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0].toLowerCase();
    return vendors.find((v) => v.vendor_name.toLowerCase() === dominant) ?? null;
  }, [batchVendor, vendors, transactions, selectedToCommit]);

  // Determine the dominant entity type for selected pending transactions
  const selectedEntityType = useMemo(() => {
    if (selectedToCommit.size === 0) return null;
    const types = transactions
      .filter(t => selectedToCommit.has(t.id))
      .map(t => t.entityType)
      .filter(Boolean);
    if (types.length === 0) return null;
    // Return the most common entity type among selected
    const counts: Record<string, number> = {};
    types.forEach(t => { counts[t!] = (counts[t!] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  }, [transactions, selectedToCommit]);

  // Check if batch COA is cross-entity
  const batchCrossEntity = useMemo(() => {
    if (!batchCoa || !selectedEntityType) return null;
    const [, coaEntityId] = batchCoa.split('|');
    if (!coaEntityId) return null;
    const coaOpt = localCoaOptions.find(o => o.entity_id === coaEntityId);
    if (!coaOpt || !coaOpt.entity_type) return null;
    if (coaOpt.entity_type !== selectedEntityType) {
      return {
        txnEntity: ENTITY_LABELS[selectedEntityType] || selectedEntityType,
        coaEntity: ENTITY_LABELS[coaOpt.entity_type] || coaOpt.entity_type,
      };
    }
    return null;
  }, [batchCoa, selectedEntityType, localCoaOptions]);

  // Sort entity groups: matching entity first
  const sortedCoaGroups = useMemo(() => {
    const entries = Object.entries(coaGroupedByEntity);
    if (!selectedEntityType) return entries;
    return entries.sort(([a], [b]) => {
      if (a === selectedEntityType) return -1;
      if (b === selectedEntityType) return 1;
      return 0;
    });
  }, [coaGroupedByEntity, selectedEntityType]);

  // Unique values for filters
  const pendingMerchants = useMemo(() => {
    const m = new Map<string, number>();
    transactions.forEach(t => { const k = t.merchantName || t.name; m.set(k, (m.get(k) || 0) + 1); });
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [transactions]);

  const pendingAccounts = useMemo(() => {
    const m = new Map<string, number>();
    transactions.forEach(t => { const k = t.accountName || 'Unknown'; m.set(k, (m.get(k) || 0) + 1); });
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [transactions]);

  // Filtered + sorted rows (top-level filters AND column filters stacked)
  const pendingRows = useMemo(() => {
    let filtered = applyFilters(transactions, pendingFilters);
    filtered = applyColumnFilters(filtered, pendingColFilters);
    return sortTransactions(filtered, pendingSort.field, pendingSort.dir);
  }, [transactions, pendingFilters, pendingColFilters, pendingSort]);

  const committedRows = useMemo(() => {
    // PENDING-01: only the rows still pending at the bank while the line's button is on; the filters and the sort apply to them as to all.
    let filtered = applyFilters(showingOnlyPendingAtBank ? committedPendingAtBank : committedTransactions, committedFilters);
    filtered = applyColumnFilters(filtered, committedColFilters);
    return sortTransactions(filtered, committedSort.field, committedSort.dir);
  }, [committedTransactions, committedPendingAtBank, showingOnlyPendingAtBank, committedFilters, committedColFilters, committedSort]);

  const hasActiveFilters = (f: ActiveFilters) =>
    f.search || f.merchants.length || f.categories.length || f.accounts.length || f.channels.length || f.dateFrom || f.dateTo || f.amountMin || f.amountMax;

  const pendingColFilterCount = countActiveColumnFilters(pendingColFilters);
  const committedColFilterCount = countActiveColumnFilters(committedColFilters);
  const hasPendingColFilters = pendingColFilterCount > 0;
  const hasCommittedColFilters = committedColFilterCount > 0;

  // Selection total — FX-01b (ruling A): a sum of integer CENTS over the selected rows stated in the functional
  // currency; a row in another currency, with no stated currency, or not whole cents is counted out BY NAME,
  // never added as dollars by assumption. PENDING-01: over the selection that may be committed.
  const selectedPendingTotal = useMemo(() => {
    let cents = BigInt(0);
    let countedOut = 0;
    for (const t of transactions) {
      if (!selectedToCommit.has(t.id)) continue;
      const abs = Math.abs(t.amount);
      if (t.currency === null || t.currency.toUpperCase() !== FUNCTIONAL_CURRENCY || !isWholeCents(abs)) { countedOut += 1; continue; }
      cents += centsOfTypedDollars(String(abs));
    }
    return { cents, countedOut };
  }, [transactions, selectedToCommit]);

  // Handlers
  const handlePendingSort = (field: SortField, forcedDir?: SortDir) => {
    setPendingSort(prev => ({
      field,
      dir: forcedDir ?? (prev.field === field && prev.dir === 'asc' ? 'desc' : 'asc')
    }));
  };

  const handleCommittedSort = (field: SortField, forcedDir?: SortDir) => {
    setCommittedSort(prev => ({
      field,
      dir: forcedDir ?? (prev.field === field && prev.dir === 'asc' ? 'desc' : 'asc')
    }));
  };

  const handlePendingColFilter = useCallback((field: SortField, value: ColumnFilterValue | undefined) => {
    setPendingColFilters(prev => {
      const next = { ...prev };
      if (value) next[field] = value; else delete next[field];
      return next;
    });
  }, []);

  const handleCommittedColFilter = useCallback((field: SortField, value: ColumnFilterValue | undefined) => {
    setCommittedColFilters(prev => {
      const next = { ...prev };
      if (value) next[field] = value; else delete next[field];
      return next;
    });
  }, []);

  const toggleFilter = (filters: ActiveFilters, setFilters: (f: ActiveFilters) => void, key: 'merchants' | 'categories' | 'accounts' | 'channels', val: string) => {
    const arr = filters[key];
    setFilters({ ...filters, [key]: arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val] });
  };

  const removeFilterPill = (key: keyof ActiveFilters, val?: string) => {
    if (key === 'search' || key === 'dateFrom' || key === 'dateTo' || key === 'amountMin' || key === 'amountMax') {
      setPendingFilters(prev => ({ ...prev, [key]: '' }));
    } else if (val) {
      setPendingFilters(prev => ({ ...prev, [key]: (prev[key] as string[]).filter(v => v !== val) }));
    }
  };

  const handleBatchCommit = async () => {
    // PENDING-01: the selection that may be committed — never a row still pending at the bank.
    const ids = Array.from(selectedToCommit);
    if (ids.length === 0) return;
    if (!batchCoa) { alert('Select a COA account first'); return; }

    // Parse "code|entity_id" from dropdown value
    const [accountCode, coaEntityId] = batchCoa.split('|');
    // UNCOMMIT-SAFE-01 (2026-12-21): what was picked at the press is what every slice is sent with — built once, here.
    const picked = {
      accountCode,
      subAccount: batchSub || null,
      entityId: coaEntityId || undefined,
      // DIM-3: dimensions ride the commit — absent = dimensionless.
      ...(batchVendor ? { vendorId: batchVendor } : {}),
      ...(batchLinks.length > 0
        ? {
            links: batchLinks.map((l) => ({
              targetType: l.targetType,
              ...(l.targetType === 'module' ? { moduleKey: l.targetId } : { targetId: l.targetId }),
              percent: parseFloat(l.percent),
            })),
          }
        : {}),
    };
    const rows = rowsAtPress(ids, transactions);

    // UNCOMMIT-SAFE-01: the rows go in slices of 25, one request after another. As each answers the count moves, and a
    // done row unticks, leaves the queue and loses any per-row account picked for it. DIM-3's refusals, the document
    // gate's and every row's own words come back named, in the outcome below the bar; nothing is retried.
    setCommitting(true);
    setBatchError(null);
    setCommitEnd(null);
    setCommitRun(runningWords(COMMIT_WORDS, 0, ids.length));
    const outcome = await sendRowsInSlices({
      route: COMMIT_ROUTE,
      ids,
      bodyOf: (slice) => ({ transactionIds: slice, ...picked }),
      post: postJson,
      keepGoing: () => alive.current,
      onAnswered: (done, notDone) => {
        if (!alive.current) return;
        const doneNow = new Set(done);
        setSelectedPending((prev) => withoutIds(prev, done));
        setRowChanges((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !doneNow.has(id))));
        setDoneHere((prev) => new Set([...prev, ...done]));
        setCommitRun(runningWords(COMMIT_WORDS, done.length + notDone.length, ids.length));
      },
    });
    if (!alive.current) return;
    setCommitRun(null);
    setCommitting(false);
    if (everyRowDone(outcome)) {
      setToast(allDoneWords(COMMIT_WORDS, outcome.done.length));
      setSelectedPending(new Set());
      setBatchCoa('');
      setBatchSub('');
      setBatchVendor('');
      setBatchLinks([]);
      await onReload();
      return;
    }
    setCommitEnd(runEndOf(COMMIT_WORDS, outcome, rows));
  };

  const handleRowCommit = async () => {
    // PENDING-01: the per-row choices that may be committed — never one on a row still pending at the bank.
    const entries = rowEntriesToCommit;
    if (entries.length === 0) return;

    setCommitting(true);
    let committed = 0;
    try {
      for (const [id, change] of entries) {
        // Parse "code|entity_id" from dropdown value
        const [accountCode, coaEntityId] = change.coa.split('|');
        const res = await fetch('/api/transactions/commit-to-ledger', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transactionIds: [id], accountCode, subAccount: change.sub || null, entityId: coaEntityId || undefined })
        });
        const data = await res.json();
        if (data.success) committed += data.committed;
      }
      if (committed > 0) {
        setToast(`Committed ${committed} transaction${committed !== 1 ? 's' : ''}`);
        setRowChanges({});
        await onReload();
      } else {
        alert('No transactions were committed — check that accounts have COA codes mapped');
      }
    } catch (e) {
      console.error('Row commit error:', e);
      alert(`Commit error: ${e instanceof Error ? e.message : 'Network error'}`);
    }
    setCommitting(false);
  };

  const handleUncommit = async () => {
    const ids = Array.from(selectedCommitted);
    if (ids.length === 0) return;
    const rows = rowsAtPress(ids, committedTransactions);

    // UNCOMMIT-SAFE-01 (2026-12-21): the rows go in slices of 25, one request after another. As each answers the count
    // moves and a done row unticks and leaves the table; the end is named on the bar — no popup, and nothing is retried.
    setUncommitting(true);
    setUncommitEnd(null);
    setUncommitRun(runningWords(UNCOMMIT_WORDS, 0, ids.length));
    const outcome = await sendRowsInSlices({
      route: UNCOMMIT_ROUTE,
      ids,
      bodyOf: (slice) => ({ transactionIds: slice }),
      post: postJson,
      keepGoing: () => alive.current,
      onAnswered: (done, notDone) => {
        if (!alive.current) return;
        setSelectedCommitted((prev) => withoutIds(prev, done));
        setDoneHere((prev) => new Set([...prev, ...done]));
        setUncommitRun(runningWords(UNCOMMIT_WORDS, done.length + notDone.length, ids.length));
      },
    });
    if (!alive.current) return;
    setUncommitRun(null);
    setUncommitting(false);
    if (everyRowDone(outcome)) {
      setToast(allDoneWords(UNCOMMIT_WORDS, outcome.done.length));
      setSelectedCommitted(new Set());
      await onReload();
      return;
    }
    setUncommitEnd(runEndOf(UNCOMMIT_WORDS, outcome, rows));
  };

  const handleCoaCreated = (account: CoaOption) => {
    setLocalCoaOptions(prev => [...prev, account].sort((a, b) => a.code.localeCompare(b.code)));
  };

  const rowsWithCoa = rowEntriesToCommit.length;
  // UNCOMMIT-SAFE-01: while the bulk Commit runs, what it was sent with stands still — the bar's picks cannot change.
  const batchRunning = commitRun !== null;

  if (!transactions && !committedTransactions) {
    return <div className="p-4 text-center text-text-faint">Loading...</div>;
  }

  return (
    <div className="space-y-2">
      {/* Compact Filter Bar — always visible */}
      <div className="flex items-center gap-2 flex-wrap">
        <input
          type="text"
          placeholder="Search..."
          value={activeTable === 'pending' ? pendingFilters.search : committedFilters.search}
          onChange={e => activeTable === 'pending'
            ? setPendingFilters(prev => ({ ...prev, search: e.target.value }))
            : setCommittedFilters(prev => ({ ...prev, search: e.target.value }))}
          className="flex-1 min-w-[120px] max-w-[200px] h-7 px-2 text-terminal-sm font-mono border border-border rounded bg-white focus:border-brand-purple-deep outline-none"
        />
        <input type="date" value={pendingFilters.dateFrom} onChange={e => setPendingFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
          className="h-7 px-1.5 text-terminal-sm font-mono border border-border rounded bg-white" />
        <span className="text-terminal-xs text-text-faint">{'\u2192'}</span>
        <input type="date" value={pendingFilters.dateTo} onChange={e => setPendingFilters(prev => ({ ...prev, dateTo: e.target.value }))}
          className="h-7 px-1.5 text-terminal-sm font-mono border border-border rounded bg-white" />
        <input type="number" placeholder="Min $" value={pendingFilters.amountMin} onChange={e => setPendingFilters(prev => ({ ...prev, amountMin: e.target.value }))}
          className="w-16 h-7 px-1.5 text-terminal-sm font-mono border border-border rounded bg-white" />
        <span className="text-terminal-xs text-text-faint">-</span>
        <input type="number" placeholder="Max $" value={pendingFilters.amountMax} onChange={e => setPendingFilters(prev => ({ ...prev, amountMax: e.target.value }))}
          className="w-16 h-7 px-1.5 text-terminal-sm font-mono border border-border rounded bg-white" />
        <MultiSelectFilter label="Merchant" options={pendingMerchants} selected={pendingFilters.merchants}
          onToggle={val => toggleFilter(pendingFilters, setPendingFilters, 'merchants', val)} />
        <MultiSelectFilter label="Account" options={pendingAccounts} selected={pendingFilters.accounts}
          onToggle={val => toggleFilter(pendingFilters, setPendingFilters, 'accounts', val)} />
        {(hasActiveFilters(pendingFilters) || hasPendingColFilters) && (
          <button onClick={() => { setPendingFilters(EMPTY_FILTERS); setPendingColFilters(EMPTY_COL_FILTERS); }}
            className="text-terminal-sm text-brand-red hover:underline font-mono">Clear</button>
        )}
        {rowsWithCoa > 0 && (
          <Button size="sm" loading={committing} onClick={handleRowCommit} className="ml-auto">
            Commit {rowsWithCoa} Row{rowsWithCoa !== 1 ? 's' : ''}
          </Button>
        )}
      </div>

      {/* Table Tabs */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTable('pending')}
          className={`px-3 py-1 text-terminal-base font-mono font-medium border-b-2 transition-colors ${
            activeTable === 'pending'
              ? 'border-brand-amber text-brand-amber'
              : 'border-transparent text-text-muted hover:text-text-secondary'
          }`}
        >
          Pending ({pendingRows.length}{hasActiveFilters(pendingFilters) || hasPendingColFilters ? ` of ${transactions.length}` : ''})
        </button>
        <button
          onClick={() => setActiveTable('committed')}
          className={`px-3 py-1 text-terminal-base font-mono font-medium border-b-2 transition-colors ${
            activeTable === 'committed'
              ? 'border-brand-green text-brand-green'
              : 'border-transparent text-text-muted hover:text-text-secondary'
          }`}
        >
          Committed ({committedRows.length}{hasActiveFilters(committedFilters) || hasCommittedColFilters || showingOnlyPendingAtBank ? ` of ${committedTransactions.length}` : ''})
        </button>
      </div>

      {/* Pending Table */}
      {activeTable === 'pending' && (
        <>
          {pendingRows.length === 0 ? (
            <div className="text-center py-12 text-text-faint">
              {transactions.length === 0 ? (
                <>
                  <div className="text-3xl mb-2">✓</div>
                  <p className="text-sm">All transactions have been committed</p>
                </>
              ) : (
                <>
                  <p className="text-sm">No transactions match current filters</p>
                  <button onClick={() => { setPendingFilters(EMPTY_FILTERS); setPendingColFilters(EMPTY_COL_FILTERS); }} className="text-xs text-brand-purple-deep mt-2 underline">Clear filters</button>
                </>
              )}
            </div>
          ) : (
            <VirtualTable
              rows={pendingRows}
              coaOptions={localCoaOptions}
              coaGroupedByEntity={coaGroupedByEntity}
              selected={selectedPending}
              setSelected={setSelectedPending}
              rowChanges={rowChanges}
              setRowChanges={setRowChanges}
              sortField={pendingSort.field}
              sortDir={pendingSort.dir}
              onSort={handlePendingSort}
              variant="pending"
              coaLookup={coaLookup}
              allTransactions={transactions}
              columnFilters={pendingColFilters}
              onApplyColumnFilter={handlePendingColFilter}
            />
          )}
        </>
      )}

      {/* Committed Table */}
      {activeTable === 'committed' && (
        <>
          {/* Committed filter bar */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <input
              type="text"
              placeholder="Search committed..."
              value={committedFilters.search}
              onChange={e => setCommittedFilters(prev => ({ ...prev, search: e.target.value }))}
              className="flex-1 max-w-xs px-2 py-1 text-terminal-base font-mono border rounded bg-white focus:border-brand-purple-deep outline-none"
            />
            {hasActiveFilters(committedFilters) && (
              <button onClick={() => setCommittedFilters(EMPTY_FILTERS)} className="text-terminal-sm text-brand-red">Clear search</button>
            )}
            {hasCommittedColFilters && (
              <button onClick={() => setCommittedColFilters(EMPTY_COL_FILTERS)} className="text-terminal-sm text-brand-amber hover:text-brand-red">Clear column filters</button>
            )}
          </div>
          {/* Committed column filter pills */}
          {hasCommittedColFilters && (
            <div className="flex flex-wrap gap-1.5">
              {(Object.entries(committedColFilters) as [SortField, ColumnFilterValue][]).map(([field, filter]) => filter && (
                <span key={`col-${field}`} className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-800 rounded-full text-[10px]">
                  {columnFilterLabel(field)}: {columnFilterSummary(filter)}
                  <button onClick={() => handleCommittedColFilter(field, undefined)} className="hover:text-brand-red">{'\u00D7'}</button>
                </span>
              ))}
            </div>
          )}
          {/* PENDING-01: the committed rows the bank still lists as pending — counted, with a button that shows only
              them (to tick and Uncommit) and shows all again. They were committed before the rule; nothing here reverses one. */}
          {committedPendingAtBank.length > 0 && (
            <div data-committed-pending-at-bank className="flex items-center gap-2 text-terminal-sm font-mono text-amber-800">
              <span>{committedStillPendingWords(committedPendingAtBank.length)}</span>
              <button
                type="button"
                onClick={() => setOnlyPendingAtBank(only => !only)}
                className="rounded border border-amber-800/40 px-2 py-0.5 hover:bg-amber-100"
              >
                {showingOnlyPendingAtBank ? SHOW_ALL_COMMITTED : SHOW_ONLY_PENDING_AT_BANK}
              </button>
            </div>
          )}
          {committedRows.length === 0 ? (
            <div className="text-center py-12 text-text-faint">
              <p className="text-sm">{committedTransactions.length === 0 ? 'No committed transactions yet' : 'No matches'}</p>
            </div>
          ) : (
            <VirtualTable
              rows={committedRows}
              coaOptions={localCoaOptions}
              coaGroupedByEntity={coaGroupedByEntity}
              selected={selectedCommitted}
              setSelected={setSelectedCommitted}
              rowChanges={{}}
              setRowChanges={() => {}}
              sortField={committedSort.field}
              sortDir={committedSort.dir}
              onSort={handleCommittedSort}
              variant="committed"
              coaLookup={coaLookup}
              allTransactions={committedTransactions}
              columnFilters={committedColFilters}
              onApplyColumnFilter={handleCommittedColFilter}
            />
          )}
        </>
      )}

      {/* Batch Commit Bar (sticky bottom when pending selected) — PENDING-01: over the selection that may be committed */}
      {selectedToCommit.size > 0 && activeTable === 'pending' && (
        <div className="sticky bottom-0 left-0 right-0 bg-brand-purple-deep text-white p-2 rounded shadow-sm z-20">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-terminal-base font-mono font-medium">
              {/* UNCOMMIT-SAFE-01: while the run goes, its running words stand where the count is */}
              {batchRunning ? commitRun : (
                <>
                  {selectedToCommit.size} txn{selectedToCommit.size !== 1 ? 's' : ''}
                  <span className="ml-1 text-white/60" data-selection-total>({functionalMoneyWords(selectedPendingTotal.cents)}{selectedPendingTotal.countedOut > 0 ? ` · ${selectedPendingTotal.countedOut} not in ${FUNCTIONAL_CURRENCY} or not whole cents, counted out` : ''})</span>
                </>
              )}
            </span>
            <select
              value={batchCoa}
              disabled={batchRunning}
              onChange={e => {
                if (e.target.value === '__NEW__') { setShowCreateCoa(true); return; }
                setBatchCoa(e.target.value);
              }}
              className="flex-1 min-w-[200px] bg-brand-purple-hover text-white border-0 text-terminal-base font-mono px-2 py-1 rounded"
            >
              <option value="">Select COA...</option>
              {sortedCoaGroups.map(([entity, opts]) => (
                <optgroup key={entity} label={ENTITY_LABELS[entity] || entity || 'General'}>
                  {opts.map(o => <option key={o.id} value={`${o.code}|${o.entity_id || ''}`}>{o.code} - {o.name} ({ENTITY_LABELS[o.entity_type || ''] || o.entity_type || 'General'})</option>)}
                </optgroup>
              ))}
              <option value="__NEW__">+ Add Category</option>
            </select>
            {batchCrossEntity && (
              <span className="text-[11px] text-amber-300 font-mono">
                ⚠ Cross-entity: txn is {batchCrossEntity.txnEntity} but COA is {batchCrossEntity.coaEntity}
              </span>
            )}
            <input
              type="text"
              placeholder="Sub-account"
              value={batchSub}
              disabled={batchRunning}
              onChange={e => setBatchSub(e.target.value)}
              className="w-32 bg-brand-purple-hover text-white border-0 text-terminal-base font-mono px-2 py-1 rounded placeholder-white/40"
            />
            <Button
              size="sm"
              loading={committing}
              disabled={!batchCoa || !linksSumOk}
              onClick={handleBatchCommit}
              className="!bg-green-500 hover:!bg-green-600 !text-white"
            >
              Commit
            </Button>
            {/* UNCOMMIT-SAFE-01: no Clear while the run goes; Clear also clears what the last run left below the bar */}
            {!batchRunning && (
              <button
                onClick={() => { setSelectedPending(new Set()); setCommitEnd(null); }}
                className="text-white/60 hover:text-white text-terminal-sm underline"
              >
                Clear
              </button>
            )}
          </div>

          {/* ── DIM-3: vendor + allocation links — captured at commit, never
                imputed. The chip is a SUGGESTION requiring a click. ────────── */}
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <select
              value={batchVendor}
              disabled={batchRunning}
              onChange={e => setBatchVendor(e.target.value)}
              className="min-w-[160px] bg-brand-purple-hover text-white border-0 text-terminal-base font-mono px-2 py-1 rounded"
            >
              <option value="">Vendor: none</option>
              {vendors.map(v => <option key={v.id} value={v.id}>{v.vendor_name}</option>)}
            </select>
            {suggestedVendor && (
              <button
                type="button"
                disabled={batchRunning}
                onClick={() => setBatchVendor(suggestedVendor.id)}
                className="rounded border border-white/40 px-2 py-1 text-[11px] font-mono text-white hover:bg-white/10"
              >
                Matches {suggestedVendor.vendor_name} — apply
              </button>
            )}
            <button
              type="button"
              disabled={batchRunning}
              onClick={() => { void loadLinkTargets(); setBatchLinks(prev => [...prev, { targetType: 'module', targetId: '', percent: prev.length === 0 ? '100' : '' }]); }}
              className="rounded border border-white/40 px-2 py-1 text-[11px] font-mono text-white hover:bg-white/10"
            >
              + Allocate to
            </button>
            {batchLinks.length > 0 && (
              <span className={`text-[11px] font-mono ${linksSumOk ? 'text-green-300' : 'text-amber-300'}`}>
                Allocations must total 100% — currently {(linksCentiSum / 100).toFixed(2)}%
              </span>
            )}
          </div>
          {batchLinks.map((l, i) => (
            <div key={i} className="mt-1 flex items-center gap-2 flex-wrap">
              <select
                value={l.targetType}
                disabled={batchRunning}
                onChange={e => setBatchLinks(prev => prev.map((row, j) => j === i ? { ...row, targetType: e.target.value as typeof row.targetType, targetId: '' } : row))}
                className="bg-brand-purple-hover text-white border-0 text-terminal-base font-mono px-2 py-1 rounded"
              >
                <option value="module">Module</option>
                <option value="project">Project</option>
                <option value="routine">Routine</option>
                <option value="trip">Trip</option>
              </select>
              <select
                value={l.targetId}
                disabled={batchRunning}
                onChange={e => setBatchLinks(prev => prev.map((row, j) => j === i ? { ...row, targetId: e.target.value } : row))}
                className="flex-1 min-w-[160px] bg-brand-purple-hover text-white border-0 text-terminal-base font-mono px-2 py-1 rounded"
              >
                <option value="">Select…</option>
                {l.targetType === 'module' && MODULE_KEY_OPTIONS.map(k => <option key={k} value={k}>{k}</option>)}
                {l.targetType === 'project' && (linkTargets?.projects ?? []).map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                {l.targetType === 'routine' && (linkTargets?.routines ?? []).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                {l.targetType === 'trip' && (linkTargets?.trips ?? []).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <input
                type="text"
                inputMode="decimal"
                placeholder="%"
                value={l.percent}
                disabled={batchRunning}
                onChange={e => setBatchLinks(prev => prev.map((row, j) => j === i ? { ...row, percent: e.target.value } : row))}
                className="w-16 bg-brand-purple-hover text-white border-0 text-terminal-base font-mono px-2 py-1 rounded placeholder-white/40"
              />
              <button
                type="button"
                disabled={batchRunning}
                onClick={() => setBatchLinks(prev => prev.filter((_, j) => j !== i))}
                className="text-white/60 hover:text-white text-terminal-sm underline"
              >
                remove
              </button>
            </div>
          ))}
          {batchError && (
            <p className="mt-2 text-[11px] font-mono text-red-300">{batchError}</p>
          )}
          {/* UNCOMMIT-SAFE-01: what a run that did not do every row leaves — the end line, a line per row not done, the stop line */}
          {commitEnd !== null && (
            <div data-commit-end className="mt-2 text-[11px] font-mono text-red-300">
              <p>{commitEnd.end}</p>
              {commitEnd.rows.map((line, i) => <p key={i}>{line}</p>)}
              {commitEnd.last !== null && <p>{commitEnd.last}</p>}
            </div>
          )}
        </div>
      )}

      {/* Uncommit Bar (sticky bottom when committed selected) */}
      {selectedCommitted.size > 0 && activeTable === 'committed' && (
        <div className="sticky bottom-0 left-0 right-0 bg-brand-red text-white p-2 rounded shadow-sm z-20">
          <div className="flex items-center gap-2">
            <span className="text-terminal-base font-mono font-medium">
              {/* UNCOMMIT-SAFE-01: while the run goes, its running words stand where the count is */}
              {uncommitRun !== null ? uncommitRun : <>{selectedCommitted.size} txn{selectedCommitted.size !== 1 ? 's' : ''} to uncommit</>}
            </span>
            <div className="flex-1" />
            <Button
              size="sm"
              variant="danger"
              loading={uncommitting}
              onClick={handleUncommit}
              className="!bg-white !text-brand-red hover:!bg-red-50"
            >
              Uncommit
            </Button>
            {/* UNCOMMIT-SAFE-01: no Clear while the run goes; Clear also clears what the last run left on the bar */}
            {uncommitRun === null && (
              <button
                onClick={() => { setSelectedCommitted(new Set()); setUncommitEnd(null); }}
                className="text-white/60 hover:text-white text-terminal-sm underline"
              >
                Clear
              </button>
            )}
          </div>
          {/* UNCOMMIT-SAFE-01: what a run that did not do every row leaves — the end line, a line per row not done, the stop line */}
          {uncommitEnd !== null && (
            <div data-uncommit-end className="mt-1 text-[11px] font-mono">
              <p>{uncommitEnd.end}</p>
              {uncommitEnd.rows.map((line, i) => <p key={i} className="text-white/80">{line}</p>)}
              {uncommitEnd.last !== null && <p>{uncommitEnd.last}</p>}
            </div>
          )}
        </div>
      )}

      {/* Create COA Modal */}
      {showCreateCoa && (
        <CreateCoaModal
          onClose={() => setShowCreateCoa(false)}
          onCreate={handleCoaCreated}
        />
      )}

      {/* Toast */}
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </div>
  );
}
