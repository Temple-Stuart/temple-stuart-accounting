'use client';

import { Fragment, useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from 'react';
import { deriveAccountString } from '@/lib/accountString';
import { FUNCTIONAL_CURRENCY, bankMoneyWords, centsOfTypedDollars, decimalStringOfCents, functionalMoneyWords } from '@/lib/books/functionalCurrency';
import { FAMILIES, FAMILY_RULES } from '@/lib/coa/scheme';
import { NO_ACCOUNTS_WORDS, addedWords, notExpenseSectionWords, sectionLine, sectionOf, sectionsFor, standInSections, unreadableCodeWords } from '@/lib/coa/sections';
import { ADD_TYPE_WORDS, typeAddedWords } from '@/lib/coa/subAccounts';
import { ADD_ITEM_WORDS, itemAddedWords, itemCodeOf } from '@/lib/coa/chartItems';
import { WHATSAPP_BOX_WORDS } from '@/lib/coa/whatsappLink';
import { readChartCode, toReportEntity } from '@/lib/budget/reportInputs';
import { BLANK } from '@/lib/table/words';
import { seedSetsFor, type SeedPlanRow } from '@/lib/coa/seedSets';
import type { CleanPlanRow } from '@/lib/coa/cleanList';
import { CLEAN_LIST_HEADS, CLEAN_LIST_PANEL_WORDS, FATE_CLASS, afterPreview, goEnabled, previewCleanList, runCleanListGo, type CleanListShown, type GoSend } from '@/lib/coa/cleanListGo';

/**
 * COA-01 — the chart of accounts is extendable in the product. One table per
 * entity: add (ADD-01, 2026-11-30: a section of the book and a name — the
 * number and the family come from the section, server-side; the scheme's
 * family + code until then), rename, retire / restore (never delete — history stays and shows
 * under "retired"), reclassify (a new journal entry with a memo moving a
 * balance to another account of the same family), and the ruled seed sets
 * (preview every row's fate, then apply — only the absent rows are written).
 * Every failure renders inline with the server's own words; nothing is
 * swallowed. ADD-01 (Alex, 2026-11-30): the expense family stands in the
 * book's sections (sections.ts — each band naming its numbers, an empty one
 * saying so), and each account's types stand under it with "+ add a type".
 * ONELIST-01 (Alex, 2026-12-22): the chart's four levels — under each type (a
 * SUBCATEGORY, "+ add a subcategory" now) its ITEMS / SERVICES with their
 * four-part codes and "+ add an item"; a subcategory and an item retire and
 * restore as an account does.
 */

interface COAManagementTableProps {
  entityId: string;
  entityName: string;
  /** entities.entity_type — personal | sole_prop | trading; drives the code letter and the book's sections (ADD-01: sections.ts sectionsFor). */
  entityType: string;
  /** CHARTSHOW-01 (Alex, 2026-12-23): handed, every active account is drawn from the start, whatever its balance — a chart is built under accounts no money has reached yet; the Chart of accounts page hands it; not handed, the $0 ones stay hidden until their toggle is pressed, as before. */
  zeroShownAtStart?: boolean;
}

interface COAAccount {
  id: string;
  code: string;
  name: string;
  accountType: string;
  balanceType: string;
  /** DIM-2: the dimensional S segment (chart_of_accounts.sub_type, nullable). */
  subType: string | null;
  settledBalance: string;
  pendingBalance: string;
  entityId: string;
  entityType: string;
  is_archived: boolean;
}

/** ADD-01 (Alex, 2026-11-30): a TYPE — a sub-account of an account of this book — as GET /api/chart-of-accounts/sub-accounts answers it. */
interface COAType {
  id: string;
  accountId: string;
  code: string;
  name: string;
  is_archived: boolean;
  /** STOPPAGE-01 (Alex, 2026-12-21): its WhatsApp group's invite link, or null for none — shown on every Join me card of the TYPE. */
  whatsappGroupLink: string | null;
}

/** STOPPAGE-01 (Alex, 2026-12-21): the table's one WhatsApp box — which TYPE's is open, what is typed in it, its save in flight, its refusal, and the words a save leaves on its TYPE's row. */
interface TypeLinkBox {
  readonly openId: string | null;
  readonly draft: string;
  readonly saving: boolean;
  readonly error: string | null;
  readonly done: { readonly id: string; readonly words: string } | null;
  readonly onOpen: (type: COAType) => void;
  readonly onDraftChange: (draft: string) => void;
  readonly onSave: (type: COAType) => void;
  readonly onCancel: () => void;
}

/** ONELIST-01 (Alex, 2026-12-22): an ITEM / SERVICE — the chart's fourth level, under a TYPE (a subcategory) of this book — as GET /api/chart-of-accounts/items answers it. */
interface COAItem {
  id: string;
  subAccountId: string;
  code: string;
  name: string;
  is_archived: boolean;
}

/** ONELIST-01 (Alex, 2026-12-22): the table's one "+ add an item" box — which subcategory's is open, its name, its save, its refusal, the words a save leaves on that subcategory — and a subcategory's or an item's Retire / Restore: the row in flight, and a refusal on its row. */
interface LevelBox {
  readonly itemFormId: string | null;
  readonly itemName: string;
  readonly itemSaving: boolean;
  readonly itemError: string | null;
  readonly itemDone: { readonly id: string; readonly words: string } | null;
  readonly onOpenItem: (type: COAType) => void;
  readonly onItemNameChange: (name: string) => void;
  readonly onCancelItem: () => void;
  readonly onSubmitItem: (type: COAType, typeCode: string) => void;
  readonly busyId: string | null;
  readonly refused: { readonly id: string; readonly words: string } | null;
  readonly onRetireType: (type: COAType, archived: boolean) => void;
  readonly onRetireItem: (item: COAItem, archived: boolean) => void;
}

/** ADD-01 (Alex, 2026-11-30): one band of the table — a family as before, or one of the book's expense sections, named by its line (sections.ts sectionLine). */
interface COABand {
  readonly key: string;
  readonly label: string;
  readonly rows: readonly COAAccount[];
  /** NO_ACCOUNTS_WORDS when the book holds no account in the section; else null. */
  readonly emptyWords: string | null;
}

interface DrilldownTxn {
  id: string;
  date: string;
  merchantName: string | null;
  name: string;
  amount: number;
  /** FX-01: the row's account currency — as Plaid stated it, or null; the drill writes the figure in THAT currency. */
  currency: string | null;
  accountCode: string | null;
}

interface SeedResult {
  applied: boolean;
  set: { key: string; label: string; why: string };
  plan: SeedPlanRow[];
  created: string[];
  counts: { create: number; exists: number; collision: number; retired: number };
}

const ACCOUNT_TYPE_ORDER = [...FAMILIES];
const ACCOUNT_TYPE_LABELS: Record<string, string> = Object.fromEntries(FAMILIES.map((f) => [f, FAMILY_RULES[f].label]));

// FX-01 (2026-10-30, ruling B): a settled balance is the bigint's own text (cents) — written by the books'
// one formatter (functionalMoneyWords(BigInt(text))); a non-integer is refused by name (BigInt throws),
// never a zero for an unreadable figure. The two local Intl formatters are gone.

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** The server's own words from a failed response — the error line, its field when named, else the status. */
async function failureText(res: Response, fallback: string): Promise<string> {
  const data = await res.json().catch(() => ({}));
  const line = typeof data?.error === 'string' ? data.error : typeof data?.message === 'string' ? data.message : `${fallback} (HTTP ${res.status})`;
  return data?.field ? `${data.field}: ${line}` : line;
}

const today = () => new Date().toISOString().slice(0, 10);

const messageOf = (err: unknown): string => (err instanceof Error ? err.message : String(err));

export default function COAManagementTable({ entityId, entityName, entityType, zeroShownAtStart = false }: COAManagementTableProps) {
  const [accounts, setAccounts] = useState<COAAccount[]>([]);
  const [allCoaOptions, setAllCoaOptions] = useState<COAAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showZeroBalances, setShowZeroBalances] = useState(zeroShownAtStart);
  const [showRetired, setShowRetired] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ code: '', name: '', subType: '' });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  // Retire / restore action state — every failure surfaces inline, never swallowed.
  const [archiving, setArchiving] = useState<string | null>(null);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  // Add new account state — ADD-01 (Alex, 2026-11-30): a SECTION of this book and a NAME; the number and the family come from the section
  // (COA-01's family and CODE until then). It opens on the book's first expense section; the answer's words stay on the form.
  const sections = useMemo(() => sectionsFor(entityType), [entityType]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<{ section: string; name: string; subType: string }>(() => ({ section: sectionsFor(entityType).filter((s) => s.family === 'expense')[0].key, name: '', subType: '' }));
  const [addSaving, setAddSaving] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addDone, setAddDone] = useState<string | null>(null);

  // Reclassify state — one open form at a time, keyed by the source account.
  const [reclassId, setReclassId] = useState<string | null>(null);
  const [reclassForm, setReclassForm] = useState({ toCode: '', amount: '', memo: '', date: today() });
  const [reclassSaving, setReclassSaving] = useState(false);
  const [reclassError, setReclassError] = useState<string | null>(null);
  const [reclassDone, setReclassDone] = useState<string | null>(null);
  // TIDY-01 (Alex, 2026-11-29): move plans — one open picker at a time, keyed by the source account; the answer's words stay on its row.
  const [moveId, setMoveId] = useState<string | null>(null);
  const [moveTo, setMoveTo] = useState('');
  const [moveSaving, setMoveSaving] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [moveDone, setMoveDone] = useState<{ readonly id: string; readonly words: string } | null>(null);

  // Seed sets state — preview first, apply second.
  const seedSets = useMemo(() => seedSetsFor(entityType), [entityType]);
  const [seedKey, setSeedKey] = useState<string>('');
  const [seedResult, setSeedResult] = useState<SeedResult | null>(null);
  const [seedBusy, setSeedBusy] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);

  // Drill-down state
  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const [drilldownTxns, setDrilldownTxns] = useState<DrilldownTxn[]>([]);
  const [drilldownLoading, setDrilldownLoading] = useState(false);
  const [drilldownError, setDrilldownError] = useState<string | null>(null);
  const [reassigning, setReassigning] = useState<string | null>(null);
  const [reassignError, setReassignError] = useState<string | null>(null);


  const fetchAccounts = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch(`/api/chart-of-accounts/balances?entityId=${encodeURIComponent(entityId)}&include_archived=true`);
      if (!res.ok) throw new Error(await failureText(res, 'Failed to fetch accounts'));
      const data = await res.json();
      setAccounts(data.accounts || []);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  }, [entityId]);

  // The categorization list — ACTIVE accounts only (the route hides retired ones).
  const fetchAllCoa = useCallback(async () => {
    try {
      const res = await fetch(`/api/chart-of-accounts?entity_id=${encodeURIComponent(entityId)}`);
      if (!res.ok) throw new Error(await failureText(res, 'Failed to fetch the account list'));
      const data = await res.json();
      setAllCoaOptions(data.accounts || []);
    } catch (err) {
      setError(messageOf(err));
    }
  }, [entityId]);

  // ADD-01 (Alex, 2026-11-30): the book's TYPES — every one, retired too — through the sub-accounts route as it stands. A read that fails is the
  // page's own failure line, never an empty list standing in for it.
  const [types, setTypes] = useState<COAType[]>([]);
  const fetchTypes = useCallback(async () => {
    try {
      const res = await fetch(`/api/chart-of-accounts/sub-accounts?entity_id=${encodeURIComponent(entityId)}&include_archived=true`);
      if (!res.ok) throw new Error(await failureText(res, 'Failed to fetch the types'));
      const data = await res.json();
      if (!Array.isArray(data?.subAccounts)) throw new Error('the types came back with no list');
      setTypes(data.subAccounts);
    } catch (err) {
      setError(messageOf(err));
    }
  }, [entityId]);
  // ONELIST-01 (Alex, 2026-12-22): the book's ITEMS — every one, retired too — read once beside its types, through the items route. A read
  // that fails is the page's own failure line, never an empty list standing in for it.
  const [items, setItems] = useState<COAItem[]>([]);
  const fetchItems = useCallback(async () => {
    try {
      const res = await fetch(`/api/chart-of-accounts/items?entity_id=${encodeURIComponent(entityId)}&include_archived=true`);
      if (!res.ok) throw new Error(await failureText(res, 'Failed to fetch the items'));
      const data = await res.json();
      if (!Array.isArray(data?.items)) throw new Error('the items came back with no list');
      setItems(data.items);
    } catch (err) {
      setError(messageOf(err));
    }
  }, [entityId]);

  useEffect(() => { fetchAccounts(); fetchAllCoa(); fetchTypes(); }, [fetchAccounts, fetchAllCoa, fetchTypes]);
  useEffect(() => { fetchItems(); }, [fetchItems]);

  // ADD-01: "+ add a type" — one open NAME box at a time, keyed by its account; the answer's words stay on that account.
  const [typeFormId, setTypeFormId] = useState<string | null>(null);
  const [typeName, setTypeName] = useState('');
  const [typeSaving, setTypeSaving] = useState(false);
  const [typeError, setTypeError] = useState<string | null>(null);
  const [typeDone, setTypeDone] = useState<{ readonly id: string; readonly words: string } | null>(null);
  const openTypeForm = (account: COAAccount) => {
    setTypeFormId(account.id);
    setTypeName('');
    setTypeError(null);
    setTypeDone(null);
  };
  /** The type's name to the sub-accounts route as it stands — { accountId, name }, no code: its nextSubCode gives it. */
  const submitType = async (account: COAAccount) => {
    setTypeSaving(true);
    setTypeError(null);
    try {
      const res = await fetch('/api/chart-of-accounts/sub-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId: account.id, name: typeName }),
      });
      if (!res.ok) throw new Error(await failureText(res, 'Failed to add the type'));
      const data = await res.json();
      if (typeof data?.subAccount?.code !== 'string' || typeof data?.subAccount?.name !== 'string') throw new Error('the type came back without its code or name');
      setTypeDone({ id: account.id, words: typeAddedWords(data.subAccount.name, deriveAccountString({ entityType, code: account.code }), account.name, data.subAccount.code) });
      setTypeFormId(null);
      setTypeName('');
      await fetchTypes();
    } catch (err) {
      setTypeError(messageOf(err));
    } finally {
      setTypeSaving(false);
    }
  };

  // STOPPAGE-01 (Alex, 2026-12-21): a TYPE's WhatsApp group link — one open box at a time, keyed by its TYPE, opened with the link it holds (or
  // empty); Save sends { id, whatsappGroupLink } as typed to the sub-accounts route's PATCH (its one rule reads it: whatsappLink.ts), then the
  // types are read again and the TYPE's row says what was done; a refusal is the route's own words, beside the box, what was typed kept.
  const [linkOpenId, setLinkOpenId] = useState<string | null>(null);
  const [linkDraft, setLinkDraft] = useState('');
  const [linkSaving, setLinkSaving] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkDone, setLinkDone] = useState<{ readonly id: string; readonly words: string } | null>(null);
  const openLinkBox = (type: COAType) => {
    setLinkOpenId(type.id);
    setLinkDraft(type.whatsappGroupLink ?? '');
    setLinkError(null);
    setLinkDone(null);
  };
  const cancelLinkBox = () => {
    setLinkOpenId(null);
    setLinkDraft('');
    setLinkError(null);
  };
  const submitLink = async (type: COAType) => {
    setLinkSaving(true);
    setLinkError(null);
    try {
      const res = await fetch('/api/chart-of-accounts/sub-accounts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: type.id, whatsappGroupLink: linkDraft }),
      });
      if (!res.ok) throw new Error(await failureText(res, WHATSAPP_BOX_WORDS.failed));
      const data = await res.json();
      const link: unknown = data?.subAccount?.whatsappGroupLink;
      if (link !== null && typeof link !== 'string') throw new Error(WHATSAPP_BOX_WORDS.unread);
      setLinkDone({ id: type.id, words: link === null ? WHATSAPP_BOX_WORDS.removed : WHATSAPP_BOX_WORDS.saved });
      setLinkOpenId(null);
      setLinkDraft('');
      await fetchTypes();
    } catch (err) {
      setLinkError(messageOf(err));
    } finally {
      setLinkSaving(false);
    }
  };
  const linkBox: TypeLinkBox = { openId: linkOpenId, draft: linkDraft, saving: linkSaving, error: linkError, done: linkDone, onOpen: openLinkBox, onDraftChange: setLinkDraft, onSave: submitLink, onCancel: cancelLinkBox };

  // ONELIST-01 (Alex, 2026-12-22): "+ add an item" — one open NAME box at a time, keyed by its subcategory; Enter or Add posts { subAccountId, name }
  // to the items route — no code: the one code rule gives it — then the items are read again and the answer stays on that subcategory
  // (itemAddedWords); a refusal is the route's own words, what was typed kept.
  const [itemFormId, setItemFormId] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemSaving, setItemSaving] = useState(false);
  const [itemError, setItemError] = useState<string | null>(null);
  const [itemDone, setItemDone] = useState<{ readonly id: string; readonly words: string } | null>(null);
  const openItemForm = (type: COAType) => {
    setItemFormId(type.id);
    setItemName('');
    setItemError(null);
    setItemDone(null);
  };
  const submitItem = async (type: COAType, typeCode: string) => {
    setItemSaving(true);
    setItemError(null);
    try {
      const res = await fetch('/api/chart-of-accounts/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subAccountId: type.id, name: itemName }),
      });
      if (!res.ok) throw new Error(await failureText(res, 'Failed to add the item'));
      const data = await res.json();
      if (typeof data?.item?.code !== 'string' || typeof data?.item?.name !== 'string') throw new Error('the item came back without its code or name');
      setItemDone({ id: type.id, words: itemAddedWords(data.item.name, typeCode, type.name, data.item.code) });
      setItemFormId(null);
      setItemName('');
      await fetchItems();
    } catch (err) {
      setItemError(messageOf(err));
    } finally {
      setItemSaving(false);
    }
  };
  // ONELIST-01 (Alex, 2026-12-22): a subcategory's or an item's Retire / Restore, as an account's — { id, archived } to its route's PATCH; a refusal
  // is the route's own words on that row; done, the types and the items are read again.
  const [levelBusy, setLevelBusy] = useState<string | null>(null);
  const [levelRefused, setLevelRefused] = useState<{ readonly id: string; readonly words: string } | null>(null);
  const setLevelRetired = async (route: 'sub-accounts' | 'items', id: string, archived: boolean) => {
    setLevelBusy(id);
    setLevelRefused(null);
    try {
      const res = await fetch(`/api/chart-of-accounts/${route}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, archived }),
      });
      if (!res.ok) throw new Error(await failureText(res, archived ? 'Failed to retire' : 'Failed to restore'));
      await fetchTypes();
      await fetchItems();
    } catch (err) {
      setLevelRefused({ id, words: messageOf(err) });
    } finally {
      setLevelBusy(null);
    }
  };
  const levels: LevelBox = {
    itemFormId, itemName, itemSaving, itemError, itemDone,
    onOpenItem: openItemForm, onItemNameChange: setItemName, onCancelItem: () => { setItemFormId(null); setItemError(null); }, onSubmitItem: submitItem,
    busyId: levelBusy, refused: levelRefused,
    onRetireType: (type, archived) => setLevelRetired('sub-accounts', type.id, archived),
    onRetireItem: (item, archived) => setLevelRetired('items', item.id, archived),
  };

  const active = accounts.filter((a) => !a.is_archived);
  const retired = accounts.filter((a) => a.is_archived);
  const nonZeroAccounts = active.filter(a => parseInt(a.settledBalance, 10) !== 0);
  const zeroCount = active.length - nonZeroAccounts.length;
  const displayAccounts = [...(showZeroBalances ? active : nonZeroAccounts), ...(showRetired ? retired : [])];

  // ADD-01 (Alex, 2026-11-30): THE BANDS. Each family as before, in FAMILIES order; the expense family stands in the book's expense sections, in
  // their order, each band named by its line (sections.ts sectionLine) — an account placed by sectionOf over its code read by the one reader of a
  // saved chart code (reportInputs.ts readChartCode), nothing else reading where a code sits. A section the book holds no account in says so
  // (NO_ACCOUNTS_WORDS); an expense account whose code cannot be placed stands apart, under the family's own label, the reason on its row.
  // grouped by family alone until then.
  const book = toReportEntity({ id: entityId, name: entityName, entity_type: entityType });
  const digitsOf = (a: COAAccount): string | null => { const read = readChartCode(a.code, book); return read.ok ? read.code : null; };
  const isExpense = (a: COAAccount) => a.accountType === 'expense';
  const standShown = standInSections(entityType, displayAccounts.filter(isExpense), digitsOf);
  const standAll = standInSections(entityType, accounts.filter(isExpense), digitsOf);
  const bands: COABand[] = ACCOUNT_TYPE_ORDER.flatMap((family): COABand[] => {
    if (family !== 'expense') {
      const rows = displayAccounts.filter((a) => a.accountType === family);
      return rows.length > 0 ? [{ key: family, label: ACCOUNT_TYPE_LABELS[family], rows, emptyWords: null }] : [];
    }
    const inSections = standShown.sections.filter((g) => g.section.family === 'expense').flatMap((g): COABand[] => {
      const held = standAll.sections.filter((h) => h.section.key === g.section.key).flatMap((h) => h.accounts).length;
      return g.accounts.length > 0 || held === 0 ? [{ key: g.section.key, label: sectionLine(entityType, g.section), rows: g.accounts, emptyWords: held === 0 ? NO_ACCOUNTS_WORDS : null }] : [];
    });
    const apart = [...standShown.apart, ...standShown.sections.filter((g) => g.section.family !== 'expense').flatMap((g) => g.accounts)];
    return [...inSections, ...(apart.length > 0 ? [{ key: 'expense-apart', label: ACCOUNT_TYPE_LABELS.expense, rows: apart, emptyWords: null }] : [])];
  });
  /** Why an expense account stands apart — its code not read, or read into a section of another family; null for every other account. */
  const apartWords = (a: COAAccount): string | null => {
    if (!isExpense(a)) return null;
    const digits = digitsOf(a);
    if (digits === null) return unreadableCodeWords(a.code);
    const section = sectionOf(entityType, digits);
    return section.family === 'expense' ? null : notExpenseSectionWords(a.code, section.label);
  };

  const startEdit = (account: COAAccount) => {
    setEditingId(account.id);
    setEditForm({ code: account.code, name: account.name, subType: account.subType ?? '' });
    setEditError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError(null);
  };

  const saveEdit = async (id: string) => {
    setEditSaving(true);
    setEditError(null);
    try {
      const res = await fetch(`/api/chart-of-accounts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: editForm.code,
          name: editForm.name,
          subType: editForm.subType.trim() ? editForm.subType.trim() : null,
        }),
      });
      if (!res.ok) throw new Error(await failureText(res, 'Failed to update'));
      setEditingId(null);
      await fetchAccounts();
      await fetchAllCoa();
    } catch (err) {
      setEditError(messageOf(err));
    } finally {
      setEditSaving(false);
    }
  };

  const addAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddSaving(true);
    setAddError(null);
    setAddDone(null);
    try {
      const res = await fetch('/api/chart-of-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityId,
          section: addForm.section,
          name: addForm.name,
          ...(addForm.subType.trim() ? { subType: addForm.subType.trim() } : {}),
        }),
      });
      if (!res.ok) throw new Error(await failureText(res, 'Failed to create account'));
      // ADD-01: the answer on the form — the number the section gave, the name, the section's label (sections.ts addedWords).
      const data = await res.json();
      if (typeof data?.account?.code !== 'string' || typeof data?.account?.name !== 'string' || typeof data?.section !== 'string') throw new Error('the account came back without its code, name or section');
      setAddDone(addedWords(deriveAccountString({ entityType, code: data.account.code }), data.account.name, data.section));
      setAddForm((f) => ({ ...f, name: '', subType: '' }));
      await fetchAccounts();
      await fetchAllCoa();
    } catch (err) {
      setAddError(messageOf(err));
    } finally {
      setAddSaving(false);
    }
  };

  // Retire / restore — accounts are NEVER deleted (posted history is a
  // permanent financial record; the server PATCH enforces ownership + gate).
  const setRetired = async (id: string, archived: boolean) => {
    setArchiving(id);
    setArchiveError(null);
    try {
      const res = await fetch(`/api/chart-of-accounts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archived }),
      });
      if (!res.ok) throw new Error(await failureText(res, archived ? 'Failed to retire account' : 'Failed to restore account'));
      if (archived) setShowRetired(true);
      await fetchAccounts();
      await fetchAllCoa();
    } catch (err) {
      setArchiveError(messageOf(err));
    } finally {
      setArchiving(null);
    }
  };

  const openReclass = (account: COAAccount) => {
    const cents = Math.abs(parseInt(account.settledBalance, 10) || 0);
    setReclassId(account.id);
    setReclassForm({ toCode: '', amount: decimalStringOfCents(cents), memo: '', date: today() });
    setReclassError(null);
    setReclassDone(null);
  };

  const submitReclass = async (account: COAAccount) => {
    setReclassSaving(true);
    setReclassError(null);
    try {
      // FX-01: the typed figure read as a decimal string into integer cents — refused by name when it is not dollars.
      const amountCents = Number(centsOfTypedDollars(reclassForm.amount));
      const res = await fetch('/api/chart-of-accounts/reclassify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityId,
          fromCode: account.code,
          toCode: reclassForm.toCode,
          amountCents,
          memo: reclassForm.memo,
          date: reclassForm.date,
        }),
      });
      if (!res.ok) throw new Error(await failureText(res, 'Failed to post the reclassification'));
      const data = await res.json();
      setReclassDone(`Posted ${data.description} — journal entry ${data.journalEntryId}`);
      setReclassId(null);
      await fetchAccounts();
    } catch (err) {
      setReclassError(messageOf(err));
    } finally {
      setReclassSaving(false);
    }
  };

  // TIDY-01 (Alex, 2026-11-29): move plans — every plan and one-off on the time sheet that uses the account moves to the one picked (the [id] PATCH's
  // { movePlansTo }); postings in Books stay where they are. A refusal is the route's words, inline on the row, as every failure here is.
  const openMove = (account: COAAccount) => {
    setMoveId(account.id);
    setMoveTo('');
    setMoveError(null);
    setMoveDone(null);
  };

  const submitMove = async (account: COAAccount) => {
    setMoveSaving(true);
    setMoveError(null);
    try {
      const res = await fetch(`/api/chart-of-accounts/${account.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movePlansTo: moveTo }),
      });
      if (!res.ok) throw new Error(await failureText(res, 'Failed to move the plans'));
      const data = await res.json();
      if (typeof data?.words !== 'string') throw new Error('the move came back without its words');
      setMoveDone({ id: account.id, words: data.words });
      setMoveId(null);
    } catch (err) {
      setMoveError(messageOf(err));
    } finally {
      setMoveSaving(false);
    }
  };

  const runSeed = async (apply: boolean) => {
    if (!seedKey) { setSeedError('pick a set first'); return; }
    setSeedBusy(true);
    setSeedError(null);
    try {
      const res = await fetch('/api/chart-of-accounts/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityId, setKey: seedKey, apply }),
      });
      if (!res.ok) throw new Error(await failureText(res, apply ? 'Failed to apply the set' : 'Failed to preview the set'));
      const data: SeedResult = await res.json();
      setSeedResult(data);
      if (apply) { await fetchAccounts(); await fetchAllCoa(); }
    } catch (err) {
      setSeedError(messageOf(err));
    } finally {
      setSeedBusy(false);
    }
  };

  const toggleDrilldown = async (code: string) => {
    if (expandedCode === code) {
      setExpandedCode(null);
      setDrilldownTxns([]);
      return;
    }
    setExpandedCode(code);
    setDrilldownLoading(true);
    setDrilldownError(null);
    try {
      const res = await fetch(`/api/transactions?accountCode=${encodeURIComponent(code)}&entityId=${encodeURIComponent(entityId)}`);
      if (!res.ok) throw new Error(await failureText(res, 'Failed to load transactions'));
      const data = await res.json();
      setDrilldownTxns(data.transactions || []);
    } catch (err) {
      setDrilldownError(messageOf(err));
    } finally { setDrilldownLoading(false); }
  };

  const reassignTransaction = async (txnId: string, newCode: string) => {
    setReassigning(txnId);
    setReassignError(null);
    try {
      const res = await fetch('/api/transactions/assign-coa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionIds: [txnId], accountCode: newCode }),
      });
      if (!res.ok) throw new Error(await failureText(res, 'Failed to reassign'));
      // Refresh drilldown and balances
      if (expandedCode) await toggleDrilldown(expandedCode);
      await fetchAccounts();
    } catch (err) {
      setReassignError(messageOf(err));
    } finally { setReassigning(null); }
  };

  const balanceColor = (type: string) => {
    if (type === 'asset' || type === 'revenue') return 'text-emerald-600';
    if (type === 'liability' || type === 'expense') return 'text-red-600';
    return 'text-text-primary';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-5 h-5 border-2 border-brand-purple-deep border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8 text-sm text-red-500" role="alert">
        Failed to load chart of accounts: {error}
      </div>
    );
  }

  const addSection = sections.find((s) => s.key === addForm.section);

  return (
    <div className="space-y-2" data-coa-table={entityId} data-entity-type={entityType}>
      <div className="border border-gray-200/50 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50">
              <th className="text-left px-3 py-2 text-xs font-semibold text-text-secondary">Code</th>
              <th className="text-left px-3 py-2 text-xs font-semibold text-text-secondary">Account Name</th>
              <th className="text-right px-3 py-2 text-xs font-semibold text-text-secondary">Balance</th>
              <th className="text-right px-3 py-2 text-xs font-semibold text-text-secondary w-[190px]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {/* ADD-01 (Alex, 2026-11-30): the bands — a section the book holds no account in names itself and says so; each account's types under it. */}
            {bands.map((band) => band.rows.length === 0 ? (
              <Fragment key={band.key}>
                <tr className="bg-bg-row" data-band={band.key}>
                  <td colSpan={4} className="px-3 py-1.5">
                    <span className="text-[10px] uppercase text-text-muted font-semibold tracking-wider">{band.label}</span>
                  </td>
                </tr>
                <tr data-band-empty={band.key}>
                  <td colSpan={4} className="px-3 py-2 text-xs text-text-muted">{band.emptyWords}</td>
                </tr>
              </Fragment>
            ) :
              band.rows.map((account, i) => {
                const isEditing = editingId === account.id;
                const isFirst = i === 0;
                const isExpanded = expandedCode === account.code;
                const digits = digitsOf(account);
                return (
                  <GroupedRow
                    key={account.id}
                    account={account}
                    entityType={entityType}
                    isFirst={isFirst}
                    band={band}
                    note={apartWords(account)}
                    types={(
                      <AccountTypes
                        account={account}
                        typeCodeOf={(t) => (digits === null ? BLANK : deriveAccountString({ entityType, code: digits, subType: t.code }))}
                        types={types.filter((t) => t.accountId === account.id)}
                        isAdding={typeFormId === account.id}
                        typeName={typeName}
                        typeSaving={typeSaving}
                        typeError={typeError}
                        typeDone={typeDone !== null && typeDone.id === account.id ? typeDone.words : null}
                        onOpen={openTypeForm}
                        onNameChange={setTypeName}
                        onCancel={() => { setTypeFormId(null); setTypeError(null); }}
                        onSubmit={submitType}
                        linkBox={linkBox}
                        items={items}
                        itemCodeOf={(t, item) => (digits === null ? BLANK : itemCodeOf({ entityType, accountCode: digits, subCode: t.code, itemCode: item.code }))}
                        levels={levels}
                      />
                    )}
                    isEditing={isEditing}
                    isExpanded={isExpanded}
                    isReclassifying={reclassId === account.id}
                    reclassTargets={active.filter((a) => a.accountType === account.accountType && a.id !== account.id)}
                    reclassForm={reclassForm}
                    reclassSaving={reclassSaving}
                    reclassError={reclassError}
                    editForm={editForm}
                    editSaving={editSaving}
                    editError={editError}
                    balanceColor={balanceColor}
                    rowIndex={i}
                    drilldownLoading={drilldownLoading}
                    drilldownError={drilldownError}
                    drilldownTxns={drilldownTxns}
                    allCoaOptions={allCoaOptions}
                    reassigning={reassigning}
                    reassignError={reassignError}
                    archiving={archiving}
                    onEditFormChange={setEditForm}
                    onStartEdit={startEdit}
                    onCancelEdit={cancelEdit}
                    onSaveEdit={saveEdit}
                    onToggleDrilldown={toggleDrilldown}
                    onReassign={reassignTransaction}
                    onRetire={(id) => setRetired(id, true)}
                    onRestore={(id) => setRetired(id, false)}
                    onOpenReclass={openReclass}
                    onReclassFormChange={setReclassForm}
                    onCancelReclass={() => { setReclassId(null); setReclassError(null); }}
                    onSubmitReclass={submitReclass}
                    isMoving={moveId === account.id}
                    moveTargets={allCoaOptions.filter((a) => a.accountType === account.accountType && a.id !== account.id && !a.is_archived)}
                    moveTo={moveTo}
                    moveSaving={moveSaving}
                    moveError={moveError}
                    moveDone={moveDone !== null && moveDone.id === account.id ? moveDone.words : null}
                    onOpenMove={openMove}
                    onMoveToChange={setMoveTo}
                    onCancelMove={() => { setMoveId(null); setMoveError(null); }}
                    onSubmitMove={submitMove}
                  />
                );
              })
            )}
            {displayAccounts.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center py-6 text-xs text-text-muted">
                  No accounts found for this entity. Add one below.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {/* Zero balance toggle */}
        {zeroCount > 0 && (
          <button
            onClick={() => setShowZeroBalances(v => !v)}
            className="text-[11px] text-text-muted hover:text-brand-purple-deep"
          >
            {showZeroBalances
              ? `Hide ${zeroCount} account${zeroCount !== 1 ? 's' : ''} with $0 balance`
              : `${zeroCount} account${zeroCount !== 1 ? 's' : ''} with $0 balance hidden — show`}
          </button>
        )}
        {/* COA-01: retired accounts stay — their balances and history are one click away. */}
        {retired.length > 0 && (
          <button
            onClick={() => setShowRetired(v => !v)}
            className="text-[11px] text-text-muted hover:text-brand-purple-deep"
            data-retired-toggle
          >
            {showRetired
              ? `Hide ${retired.length} retired account${retired.length !== 1 ? 's' : ''}`
              : `${retired.length} retired account${retired.length !== 1 ? 's' : ''} hidden — show`}
          </button>
        )}
      </div>

      {archiveError && <div className="text-xs text-red-500" role="alert">{archiveError}</div>}
      {reclassDone && <div className="text-xs text-emerald-700" data-reclass-done>{reclassDone}</div>}

      {/* Add Account Form — ADD-01 (Alex, 2026-11-30): a SECTION of this book and a NAME; the number and the family come from the section
          (COA-01's family select and CODE box until then). The section's line names its numbers; the answer's words stay on the form. */}
      {showAddForm ? (
        <form onSubmit={addAccount} className="border border-gray-200/50 rounded-lg p-3 bg-white space-y-3" data-add-form>
          <div className="text-xs font-semibold text-text-primary mb-1">New account in {entityName}</div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10px] text-text-muted uppercase tracking-wider block mb-1">Section</label>
              <select
                value={addForm.section}
                onChange={e => setAddForm(f => ({ ...f, section: e.target.value }))}
                className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"
                required
                data-add-section
              >
                {sections.map(s => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-text-muted uppercase tracking-wider block mb-1">Name</label>
              <input
                type="text"
                value={addForm.name}
                onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))}
                className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"
                placeholder="e.g. Finnhub Premium (quarterly plan)"
                required
              />
            </div>
            <div>
              <label className="text-[10px] text-text-muted uppercase tracking-wider block mb-1">Sub (optional)</label>
              <input
                type="text"
                value={addForm.subType}
                onChange={e => setAddForm(f => ({ ...f, subType: e.target.value }))}
                className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep font-mono"
                placeholder="e.g. fixed"
              />
            </div>
          </div>
          {addSection !== undefined && <p className="text-[11px] text-text-muted font-mono" data-section-line>{sectionLine(entityType, addSection)}</p>}
          {addError && <div className="text-xs text-red-500" role="alert" data-add-error>{addError}</div>}
          {addDone && <div className="text-xs text-emerald-700" data-add-done>{addDone}</div>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={addSaving}
              className="px-3 py-1.5 text-xs font-semibold bg-brand-gold text-white rounded hover:bg-brand-gold/90 disabled:opacity-50"
            >
              {addSaving ? 'Saving...' : 'Save Account'}
            </button>
            <button
              type="button"
              onClick={() => { setShowAddForm(false); setAddError(null); setAddDone(null); }}
              className="px-3 py-1.5 text-xs font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          onClick={() => { setShowAddForm(true); setAddDone(null); }}
          className="px-3 py-1.5 text-xs font-semibold bg-brand-gold text-white rounded hover:bg-brand-gold/90"
          data-add-account
        >
          + Add Account
        </button>
      )}

      {/* COA-01: the ruled seed sets — preview every row's fate, then apply only the absent rows. */}
      {seedSets.length > 0 && (
        <div className="border border-gray-200/50 rounded-lg p-3 bg-white space-y-2" data-seed-panel>
          <div className="text-xs font-semibold text-text-primary">Standard sets for this chart</div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={seedKey}
              onChange={e => { setSeedKey(e.target.value); setSeedResult(null); setSeedError(null); }}
              className="px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"
            >
              <option value="">— pick a set —</option>
              {seedSets.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <button type="button" disabled={seedBusy || !seedKey} onClick={() => runSeed(false)} className="px-3 py-1.5 text-xs font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row disabled:opacity-50">
              {seedBusy ? '…' : 'Preview'}
            </button>
            <button
              type="button"
              disabled={seedBusy || !seedResult || seedResult.applied || seedResult.counts.create === 0}
              onClick={() => runSeed(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-brand-gold text-white rounded hover:bg-brand-gold/90 disabled:opacity-50"
              title={seedResult && seedResult.counts.create === 0 ? 'Nothing to create — every row exists, collides or is retired' : 'Insert the rows marked create'}
            >
              Apply
            </button>
          </div>
          {seedKey && <p className="text-[11px] text-text-muted">{seedSets.find(s => s.key === seedKey)?.why}</p>}
          {seedError && <div className="text-xs text-red-500" role="alert">{seedError}</div>}
          {seedResult && (
            <div className="space-y-1" data-seed-plan>
              <p className="text-[11px] text-text-secondary">
                {seedResult.applied ? `Applied — created ${seedResult.created.length}.` : 'Preview — nothing written.'}{' '}
                {seedResult.counts.create} to create · {seedResult.counts.exists} already there · {seedResult.counts.collision} collision{seedResult.counts.collision === 1 ? '' : 's'} · {seedResult.counts.retired} retired
              </p>
              <table className="w-full text-[11px]">
                <tbody>
                  {seedResult.plan.map(row => (
                    <tr key={row.code} className="border-t border-gray-200/50" data-seed-row={row.action}>
                      <td className="py-1 font-mono">{deriveAccountString({ entityType, code: row.code, subType: row.subType })}</td>
                      <td className="py-1">{row.name}</td>
                      <td className="py-1">
                        {row.action === 'create' && <span className="text-emerald-700">{seedResult.applied && seedResult.created.includes(row.code) ? 'created' : 'will be created'}</span>}
                        {row.action === 'exists' && <span className="text-text-muted">already there</span>}
                        {row.action === 'retired' && <span className="text-amber-700">retired as &ldquo;{row.existingName}&rdquo; — restore it, it is not re-added</span>}
                        {row.action === 'collision' && <span className="text-red-600">collision — {row.code} is &ldquo;{row.existingName}&rdquo;; not overwritten</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ONELIST-02 (Alex, 2026-12-22): the clean list — after the sets' panel and outside its condition. Made, the chart is read again. */}
      <CleanListPanel onMade={async () => { await fetchAccounts(); await fetchAllCoa(); await fetchTypes(); await fetchItems(); }} />
    </div>
  );
}

// Individual row with optional group header, the reclassify form and drill-down
function GroupedRow({
  account,
  entityType,
  isFirst,
  band,
  note,
  types,
  isEditing,
  isExpanded,
  isReclassifying,
  reclassTargets,
  reclassForm,
  reclassSaving,
  reclassError,
  editForm,
  editSaving,
  editError,
  balanceColor,
  rowIndex,
  drilldownLoading,
  drilldownError,
  drilldownTxns,
  allCoaOptions,
  reassigning,
  reassignError,
  archiving,
  onEditFormChange,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onToggleDrilldown,
  onReassign,
  onRetire,
  onRestore,
  onOpenReclass,
  onReclassFormChange,
  onCancelReclass,
  onSubmitReclass,
  isMoving,
  moveTargets,
  moveTo,
  moveSaving,
  moveError,
  moveDone,
  onOpenMove,
  onMoveToChange,
  onCancelMove,
  onSubmitMove,
}: {
  account: COAAccount;
  /** DIM-2: the entity's type (from the parent prop — drives the E segment). */
  entityType: string;
  isFirst: boolean;
  /** ADD-01 (2026-11-30): the band the row stands in — its header, the band's label, on the band's first row (the family's label alone until then). */
  band: COABand;
  /** ADD-01: why an expense account stands apart — its code not placed in an expense section — or null. */
  note: string | null;
  /** ADD-01: the account's types and its "+ add a type", under its row. */
  types: ReactNode;
  isEditing: boolean;
  isExpanded: boolean;
  isReclassifying: boolean;
  reclassTargets: COAAccount[];
  reclassForm: { toCode: string; amount: string; memo: string; date: string };
  reclassSaving: boolean;
  reclassError: string | null;
  editForm: { code: string; name: string; subType: string };
  editSaving: boolean;
  editError: string | null;
  balanceColor: (type: string) => string;
  rowIndex: number;
  drilldownLoading: boolean;
  drilldownError: string | null;
  drilldownTxns: DrilldownTxn[];
  allCoaOptions: COAAccount[];
  reassigning: string | null;
  reassignError: string | null;
  archiving: string | null;
  onEditFormChange: (f: { code: string; name: string; subType: string }) => void;
  onStartEdit: (account: COAAccount) => void;
  onCancelEdit: () => void;
  onSaveEdit: (id: string) => void;
  onToggleDrilldown: (code: string) => void;
  onReassign: (txnId: string, newCode: string) => void;
  onRetire: (id: string) => void;
  onRestore: (id: string) => void;
  onOpenReclass: (account: COAAccount) => void;
  onReclassFormChange: (f: { toCode: string; amount: string; memo: string; date: string }) => void;
  onCancelReclass: () => void;
  onSubmitReclass: (account: COAAccount) => void;
  /** TIDY-01 (2026-11-29): move plans — whether its picker is open on this row, the picker's accounts (the book's other active accounts of this family), its pick, and the answer's words for this row. */
  isMoving: boolean;
  moveTargets: COAAccount[];
  moveTo: string;
  moveSaving: boolean;
  moveError: string | null;
  moveDone: string | null;
  onOpenMove: (account: COAAccount) => void;
  onMoveToChange: (code: string) => void;
  onCancelMove: () => void;
  onSubmitMove: (account: COAAccount) => void;
}) {
  const retired = account.is_archived;
  const hasBalance = (parseInt(account.settledBalance, 10) || 0) !== 0;
  return (
    <>
      {/* Group header */}
      {isFirst && (
        <tr className="bg-bg-row" data-band={band.key}>
          <td colSpan={4} className="px-3 py-1.5">
            <span className="text-[10px] uppercase text-text-muted font-semibold tracking-wider">
              {band.label}
            </span>
          </td>
        </tr>
      )}
      {/* Account row */}
      <tr className={`${rowIndex % 2 === 0 ? 'bg-white' : 'bg-bg-row/50'}${retired ? ' opacity-70' : ''}`} data-account={account.code} data-retired={retired ? 'true' : undefined}>
        <td className="px-3 py-2 font-mono text-xs">
          {isEditing ? (
            <div>
              <input
                type="text"
                value={editForm.code}
                onChange={e => onEditFormChange({ ...editForm, code: e.target.value })}
                className="w-20 px-1.5 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep font-mono"
              />
              <div className="text-[9px] text-amber-600 mt-0.5">Changing codes affects categorization mappings</div>
            </div>
          ) : (
            /* DIM-2: the DERIVED dimensional string (E-A-S, from structured
               parts — never stored). Title shows the raw code for clarity. */
            <span title={`code ${account.code}`}>
              {deriveAccountString({ entityType, code: account.code, subType: account.subType })}
            </span>
          )}
        </td>
        <td className="px-3 py-2 text-xs text-text-primary">
          {isEditing ? (
            <div className="space-y-1">
              <input
                type="text"
                value={editForm.name}
                onChange={e => onEditFormChange({ ...editForm, name: e.target.value })}
                className="w-full px-1.5 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"
              />
              <input
                type="text"
                value={editForm.subType}
                onChange={e => onEditFormChange({ ...editForm, subType: e.target.value })}
                placeholder="sub (optional, e.g. fixed)"
                className="w-full px-1.5 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep font-mono"
              />
            </div>
          ) : (
            <>
              {account.name}
              {retired && <span className="ml-2 rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider text-amber-700">retired</span>}
              {note !== null && <div className="text-[11px] text-red-500" role="alert" data-account-apart>{note}</div>}
            </>
          )}
        </td>
        <td className={`px-3 py-2 text-right font-mono font-semibold text-xs ${balanceColor(account.accountType)}`}>
          <button
            onClick={() => onToggleDrilldown(account.code)}
            className="cursor-pointer hover:underline hover:text-brand-purple-deep transition-colors"
            title="Click to view transactions"
          >
            {functionalMoneyWords(BigInt(account.settledBalance))}
          </button>
        </td>
        <td className="px-3 py-2 text-right">
          {isEditing ? (
            <div className="flex items-center justify-end gap-1.5">
              {editError && <span className="text-[10px] text-red-500 mr-1" role="alert">{editError}</span>}
              <button
                onClick={() => onSaveEdit(account.id)}
                disabled={editSaving}
                className="px-2 py-1 text-[10px] font-semibold bg-emerald-500 text-white rounded hover:bg-emerald-600 disabled:opacity-50"
              >
                {editSaving ? '...' : 'Save'}
              </button>
              <button
                onClick={onCancelEdit}
                className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row"
              >
                Cancel
              </button>
            </div>
          ) : retired ? (
            <div className="flex items-center justify-end gap-1.5">
              {hasBalance && (
                <button
                  onClick={() => onOpenReclass(account)}
                  className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row"
                  title="Move this balance to another account with a new journal entry"
                >
                  Reclassify
                </button>
              )}
              <button
                onClick={() => onRestore(account.id)}
                disabled={archiving === account.id}
                className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-muted rounded hover:bg-bg-row disabled:opacity-50"
                title="Restore this account to the working chart"
              >
                {archiving === account.id ? '...' : 'Restore'}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-1.5">
              <button
                onClick={() => onStartEdit(account)}
                className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row"
              >
                Edit
              </button>
              <button
                onClick={() => onOpenReclass(account)}
                disabled={!hasBalance}
                className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row disabled:opacity-40"
                title={hasBalance ? 'Move this balance to another account with a new journal entry' : 'Nothing to move — zero balance'}
              >
                Reclassify
              </button>
              {/* TIDY-01 (2026-11-29): move plans — the time sheet's plans and one-offs on this account move to another of its family. */}
              <button
                onClick={() => onOpenMove(account)}
                className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row"
                title="Move every plan and one-off on the time sheet that uses this account to another account of its family"
                data-move-plans={account.code}
              >
                Move plans
              </button>
              {/* Retire-only removal — never delete. */}
              <button
                onClick={() => onRetire(account.id)}
                disabled={archiving === account.id}
                className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-muted rounded hover:bg-bg-row disabled:opacity-50"
                title="Retire this account — it leaves categorization; its balance and history stay"
              >
                {archiving === account.id ? '...' : 'Retire'}
              </button>
            </div>
          )}
        </td>
      </tr>
      {/* ADD-01 (2026-11-30): the account's types, and its "+ add a type" */}
      {types}
      {/* Reclassify form — a NEW journal entry; nothing old is edited. */}
      {isReclassifying && (
        <tr>
          <td colSpan={4} className="p-0">
            <form
              onSubmit={(e) => { e.preventDefault(); onSubmitReclass(account); }}
              className="bg-amber-50/60 border-l-4 border-brand-gold px-4 py-3 space-y-2"
              data-reclass-form={account.code}
            >
              <div className="text-xs font-semibold text-text-primary">
                Reclassify {deriveAccountString({ entityType, code: account.code, subType: account.subType })} — posts a new journal entry with your memo; the old entries stay as they are.
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="text-[10px] text-text-muted uppercase tracking-wider block mb-1">To account (same family)</label>
                  <select
                    value={reclassForm.toCode}
                    onChange={e => onReclassFormChange({ ...reclassForm, toCode: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"
                    required
                  >
                    <option value="">— pick —</option>
                    {reclassTargets.map(t => (
                      <option key={t.id} value={t.code}>{deriveAccountString({ entityType, code: t.code, subType: t.subType })} — {t.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-text-muted uppercase tracking-wider block mb-1">Amount ({FUNCTIONAL_CURRENCY})</label>
                  <input
                    type="number" step="0.01" min="0.01"
                    value={reclassForm.amount}
                    onChange={e => onReclassFormChange({ ...reclassForm, amount: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] text-text-muted uppercase tracking-wider block mb-1">Date</label>
                  <input
                    type="date"
                    value={reclassForm.date}
                    onChange={e => onReclassFormChange({ ...reclassForm, date: e.target.value })}
                    className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] text-text-muted uppercase tracking-wider block mb-1">Memo</label>
                  <input
                    type="text"
                    value={reclassForm.memo}
                    onChange={e => onReclassFormChange({ ...reclassForm, memo: e.target.value })}
                    placeholder="why the balance moves"
                    className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"
                    required
                  />
                </div>
              </div>
              {reclassError && <div className="text-xs text-red-500" role="alert" data-reclass-error>{reclassError}</div>}
              <div className="flex gap-2">
                <button type="submit" disabled={reclassSaving} className="px-3 py-1.5 text-xs font-semibold bg-brand-gold text-white rounded hover:bg-brand-gold/90 disabled:opacity-50">
                  {reclassSaving ? 'Posting…' : 'Post reclassification'}
                </button>
                <button type="button" onClick={onCancelReclass} className="px-3 py-1.5 text-xs font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row">
                  Cancel
                </button>
              </div>
            </form>
          </td>
        </tr>
      )}
      {/* TIDY-01 (2026-11-29): move plans — one picker of the book's other active accounts of this family, and move; the route's refusal inline. */}
      {isMoving && (
        <tr>
          <td colSpan={4} className="p-0">
            <form
              onSubmit={(e) => { e.preventDefault(); onSubmitMove(account); }}
              className="bg-brand-purple/5 border-l-4 border-brand-purple px-4 py-3 space-y-2"
              data-move-form={account.code}
            >
              <div className="text-xs font-semibold text-text-primary">
                Move plans from {deriveAccountString({ entityType, code: account.code, subType: account.subType })} — every plan and one-off on the time sheet that uses it moves to the account you pick; postings in Books stay where they are (reclassify moves a balance).
              </div>
              <div>
                <label className="text-[10px] text-text-muted uppercase tracking-wider block mb-1">To account (same family)</label>
                <select
                  value={moveTo}
                  onChange={e => onMoveToChange(e.target.value)}
                  className="w-full max-w-xs px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"
                  required
                  data-move-to
                >
                  <option value="">— pick —</option>
                  {moveTargets.map(t => (
                    <option key={t.id} value={t.code}>{deriveAccountString({ entityType, code: t.code, subType: t.subType })} — {t.name}</option>
                  ))}
                </select>
              </div>
              {moveError && <div className="text-xs text-red-500" role="alert" data-move-error>{moveError}</div>}
              <div className="flex gap-2">
                <button type="submit" disabled={moveSaving} className="px-3 py-1.5 text-xs font-semibold bg-brand-purple text-white rounded hover:bg-brand-purple/90 disabled:opacity-50">
                  {moveSaving ? 'Moving…' : 'Move'}
                </button>
                <button type="button" onClick={onCancelMove} className="px-3 py-1.5 text-xs font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row">
                  Cancel
                </button>
              </div>
            </form>
          </td>
        </tr>
      )}
      {moveDone !== null && (
        <tr>
          <td colSpan={4} className="px-4 py-1.5 text-xs text-emerald-700" data-move-done={account.code}>{moveDone}</td>
        </tr>
      )}
      {/* Drill-down panel */}
      {isExpanded && (
        <tr>
          <td colSpan={4} className="p-0">
            <div className="bg-brand-purple/5 border-l-4 border-brand-purple px-4 py-3">
              {drilldownLoading ? (
                <div className="flex items-center gap-2 py-2">
                  <div className="w-4 h-4 border-2 border-brand-purple border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs text-text-muted">Loading transactions...</span>
                </div>
              ) : drilldownError ? (
                <div className="text-xs text-red-500 py-2" role="alert">{drilldownError}</div>
              ) : drilldownTxns.length === 0 ? (
                <div className="text-xs text-text-muted py-2">No transactions assigned to this account.</div>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-text-muted">
                      <th className="text-left pb-1.5 font-medium">Date</th>
                      <th className="text-left pb-1.5 font-medium">Merchant</th>
                      <th className="text-left pb-1.5 font-medium">Description</th>
                      <th className="text-right pb-1.5 font-medium">Amount</th>
                      <th className="text-right pb-1.5 font-medium w-[180px]">Reassign COA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {drilldownTxns.map(txn => (
                      <tr key={txn.id} className="border-t border-gray-200/50">
                        <td className="py-1.5 font-mono text-text-secondary">{formatDate(txn.date)}</td>
                        <td className="py-1.5 text-text-primary">{txn.merchantName || '—'}</td>
                        <td className="py-1.5 text-text-muted truncate max-w-[200px]">{txn.name}</td>
                        <td className="py-1.5 text-right font-mono font-semibold">{bankMoneyWords(txn.amount, txn.currency)}</td>
                        <td className="py-1.5 text-right">
                          <select
                            value={txn.accountCode || ''}
                            disabled={reassigning === txn.id}
                            onChange={e => { if (e.target.value && e.target.value !== txn.accountCode) onReassign(txn.id, e.target.value); }}
                            className="text-[10px] border border-gray-200 rounded px-1.5 py-0.5 bg-white focus:outline-none focus:ring-1 focus:ring-brand-purple-deep disabled:opacity-50 max-w-[170px]"
                          >
                            {allCoaOptions.map(opt => (
                              <option key={opt.id} value={opt.code}>{opt.code} - {opt.name}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {reassignError && <div className="text-xs text-red-500 pt-2" role="alert">{reassignError}</div>}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

/**
 * ADD-01 (Alex, 2026-11-30 — "I need ability and confirmation that when I add new COA it will 100% update the data table"): an account's TYPES under
 * its row — each type's code as the time sheet's COA cell renders it (ledger.ts segmentsOf → accountString.ts deriveAccountString: the book's
 * letter, the account's code as the one reader reads it, the type's code; a type stands on no stop, so it has no Location — `typeCodeOf`) and its
 * name; a retired type marked as a retired account is. Under an ACTIVE account, "+ add a type": a NAME box; Enter or the button posts
 * { accountId, name } to the sub-accounts route as it stands — no code, so its nextSubCode gives it — and the answer stays on the account
 * (typeAddedWords); a refusal is the route's own words.
 * STOPPAGE-01 (Alex, 2026-12-21): and at the right of each type's row, its WhatsApp group link (TypeWhatsAppCell).
 * ONELIST-01 (Alex, 2026-12-22): "+ add a type" says "+ add a subcategory" (ADD_TYPE_WORDS), its box "Subcategory name". Under each
 * subcategory, its ITEMS — each with its four-part code (`itemCodeOf`: accountString.ts deriveAccountString with objectCode) and its
 * name, a retired one marked as a retired subcategory is — and, under an active subcategory of an active account, "+ add an item"
 * (the add form as the subcategory's; its answer itemAddedWords on that subcategory). At the right of each subcategory's row, after
 * its WhatsApp cell, and of each item's: Retire, or Restore when retired, in the account row's button classes; a refusal in red on
 * that row. Exported so it is drawn whole in a test.
 */
export function AccountTypes({
  account,
  typeCodeOf,
  types,
  isAdding,
  typeName,
  typeSaving,
  typeError,
  typeDone,
  onOpen,
  onNameChange,
  onCancel,
  onSubmit,
  linkBox,
  items,
  itemCodeOf,
  levels,
}: {
  account: COAAccount;
  typeCodeOf: (type: COAType) => string;
  types: readonly COAType[];
  isAdding: boolean;
  typeName: string;
  typeSaving: boolean;
  typeError: string | null;
  typeDone: string | null;
  onOpen: (account: COAAccount) => void;
  onNameChange: (name: string) => void;
  onCancel: () => void;
  onSubmit: (account: COAAccount) => void;
  linkBox: TypeLinkBox;
  items: readonly COAItem[];
  itemCodeOf: (type: COAType, item: COAItem) => string;
  levels: LevelBox;
}) {
  const refusedOn = (id: string) => (levels.refused !== null && levels.refused.id === id ? <div className="text-[11px] text-red-500" role="alert" data-level-refused>{levels.refused.words}</div> : null);
  return (
    <>
      {types.map((t) => (
        <Fragment key={t.id}>
        <tr className={`bg-white${t.is_archived ? ' opacity-70' : ''}`} data-type={t.code} data-retired={t.is_archived ? 'true' : undefined}>
          <td className="px-3 py-1 pl-8 font-mono text-[11px] text-text-secondary">{typeCodeOf(t)}</td>
          <td colSpan={3} className="px-3 py-1 text-[11px] text-text-secondary">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <span>
                {t.name}
                {t.is_archived && <span className="ml-2 rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider text-amber-700">retired</span>}
              </span>
              <span className="flex items-center gap-2">
                <TypeWhatsAppCell type={t} box={linkBox} />
                <LevelRetireButton retired={t.is_archived} busy={levels.busyId === t.id} onClick={() => levels.onRetireType(t, !t.is_archived)} />
              </span>
            </div>
            {refusedOn(t.id)}
          </td>
        </tr>
        {items.filter((item) => item.subAccountId === t.id).map((item) => (
          <tr key={item.id} className={`bg-white${item.is_archived ? ' opacity-70' : ''}`} data-item={item.code} data-retired={item.is_archived ? 'true' : undefined}>
            <td className="px-3 py-1 pl-12 font-mono text-[11px] text-text-secondary">{itemCodeOf(t, item)}</td>
            <td colSpan={3} className="px-3 py-1 text-[11px] text-text-secondary">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <span>
                  {item.name}
                  {item.is_archived && <span className="ml-2 rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider text-amber-700">retired</span>}
                </span>
                <LevelRetireButton retired={item.is_archived} busy={levels.busyId === item.id} onClick={() => levels.onRetireItem(item, !item.is_archived)} />
              </div>
              {refusedOn(item.id)}
            </td>
          </tr>
        ))}
        {!account.is_archived && !t.is_archived && (levels.itemFormId === t.id ? (
          <tr data-item-form={t.code}>
            <td colSpan={4} className="px-3 py-1.5 pl-12">
              <form onSubmit={(e) => { e.preventDefault(); levels.onSubmitItem(t, typeCodeOf(t)); }} className="flex items-center gap-2">
                <input
                  type="text"
                  value={levels.itemName}
                  onChange={(e) => levels.onItemNameChange(e.target.value)}
                  aria-label="Item name"
                  placeholder="name"
                  className="px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"
                  disabled={levels.itemSaving}
                  autoFocus
                  data-item-name
                />
                <button type="submit" disabled={levels.itemSaving} className="px-2 py-1 text-[10px] font-semibold bg-brand-gold text-white rounded hover:bg-brand-gold/90 disabled:opacity-50">
                  {levels.itemSaving ? 'Adding…' : 'Add'}
                </button>
                <button type="button" onClick={levels.onCancelItem} className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row">
                  Cancel
                </button>
              </form>
              {levels.itemError && <div className="text-xs text-red-500" role="alert" data-item-error>{levels.itemError}</div>}
            </td>
          </tr>
        ) : (
          <tr data-item-add={t.code}>
            <td colSpan={4} className="px-3 py-0.5 pl-12">
              <button type="button" onClick={() => levels.onOpenItem(t)} className="text-[10px] text-text-muted hover:text-brand-purple-deep" data-add-item>
                {ADD_ITEM_WORDS}
              </button>
              {levels.itemDone !== null && levels.itemDone.id === t.id && <span className="ml-2 text-[11px] text-emerald-700" data-item-done>{levels.itemDone.words}</span>}
            </td>
          </tr>
        ))}
        </Fragment>
      ))}
      {!account.is_archived && (isAdding ? (
        <tr data-type-form={account.code}>
          <td colSpan={4} className="px-3 py-1.5 pl-8">
            <form onSubmit={(e) => { e.preventDefault(); onSubmit(account); }} className="flex items-center gap-2">
              <input
                type="text"
                value={typeName}
                onChange={(e) => onNameChange(e.target.value)}
                aria-label="Subcategory name"
                placeholder="name"
                className="px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"
                disabled={typeSaving}
                autoFocus
                data-type-name
              />
              <button type="submit" disabled={typeSaving} className="px-2 py-1 text-[10px] font-semibold bg-brand-gold text-white rounded hover:bg-brand-gold/90 disabled:opacity-50">
                {typeSaving ? 'Adding…' : 'Add'}
              </button>
              <button type="button" onClick={onCancel} className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row">
                Cancel
              </button>
            </form>
            {typeError && <div className="text-xs text-red-500" role="alert" data-type-error>{typeError}</div>}
          </td>
        </tr>
      ) : (
        <tr data-type-add={account.code}>
          <td colSpan={4} className="px-3 py-0.5 pl-8">
            <button type="button" onClick={() => onOpen(account)} className="text-[10px] text-text-muted hover:text-brand-purple-deep" data-add-type>
              {ADD_TYPE_WORDS}
            </button>
            {typeDone && <span className="ml-2 text-[11px] text-emerald-700" data-type-done>{typeDone}</span>}
          </td>
        </tr>
      ))}
    </>
  );
}

/** ONELIST-01 (Alex, 2026-12-22): a subcategory's or an item's Retire — or Restore when retired — in the account row's button classes; '...' while its write is in flight. */
function LevelRetireButton({ retired, busy, onClick }: { retired: boolean; busy: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-muted rounded hover:bg-bg-row disabled:opacity-50"
      data-level-retire={retired ? 'restore' : 'retire'}
    >
      {busy ? '...' : retired ? 'Restore' : 'Retire'}
    </button>
  );
}

/**
 * STOPPAGE-01 (Alex, 2026-12-21): a TYPE's WhatsApp group link, at the right of its row. With none, "+ WhatsApp group link" (the "+ add a type"
 * classes); with one, "WhatsApp group" and the link shown short — opened in a new tab, rel noopener noreferrer — then "change". Either opens the
 * table's one box: the link (or empty), Save and Cancel — Enter saves, Escape cancels — its refusal in red beside it, what was typed kept. After a
 * save, the row says what was done. A retired TYPE shows its link and no box. Every word is WHATSAPP_BOX_WORDS' (whatsappLink.ts). Pure: what it
 * draws is its two props'.
 */
export function TypeWhatsAppCell({ type, box }: { type: COAType; box: TypeLinkBox }) {
  const done = box.done !== null && box.done.id === type.id ? box.done.words : null;
  if (!type.is_archived && box.openId === type.id) {
    return (
      <span className="flex flex-wrap items-center gap-2" data-type-whatsapp-form={type.code}>
        <form onSubmit={(e) => { e.preventDefault(); box.onSave(type); }} className="flex items-center gap-2">
          <input
            type="text"
            value={box.draft}
            onChange={(e) => box.onDraftChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); box.onCancel(); } }}
            aria-label={WHATSAPP_BOX_WORDS.box}
            placeholder={WHATSAPP_BOX_WORDS.hint}
            className="w-64 px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"
            disabled={box.saving}
            autoFocus
            data-type-whatsapp-box
          />
          <button type="submit" disabled={box.saving} className="px-2 py-1 text-[10px] font-semibold bg-brand-gold text-white rounded hover:bg-brand-gold/90 disabled:opacity-50">
            {box.saving ? WHATSAPP_BOX_WORDS.saving : WHATSAPP_BOX_WORDS.save}
          </button>
          <button type="button" onClick={box.onCancel} className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row">
            {WHATSAPP_BOX_WORDS.cancel}
          </button>
        </form>
        {box.error !== null && <span className="text-xs text-red-500" role="alert" data-type-whatsapp-error>{box.error}</span>}
      </span>
    );
  }
  const link = type.whatsappGroupLink;
  if (link === null && type.is_archived) return null;
  return (
    <span className="flex items-center gap-2" data-type-whatsapp={type.code}>
      {link === null ? (
        <button type="button" onClick={() => box.onOpen(type)} className="text-[10px] text-text-muted hover:text-brand-purple-deep" data-type-whatsapp-add>
          {WHATSAPP_BOX_WORDS.add}
        </button>
      ) : (
        <>
          <span className="text-[10px] text-text-muted">{WHATSAPP_BOX_WORDS.held}</span>
          <a href={link} target="_blank" rel="noopener noreferrer" className="font-mono text-[10px] text-brand-purple-deep hover:underline" data-type-whatsapp-link>
            {WHATSAPP_BOX_WORDS.shown} <span aria-hidden="true">{WHATSAPP_BOX_WORDS.out}</span>
          </a>
          {!type.is_archived && (
            <button type="button" onClick={() => box.onOpen(type)} className="text-[10px] text-text-muted hover:text-brand-purple-deep" data-type-whatsapp-change>
              {WHATSAPP_BOX_WORDS.change}
            </button>
          )}
        </>
      )}
      {done !== null && <span className="ml-2 text-[11px] text-emerald-700" data-type-whatsapp-done>{done}</span>}
    </span>
  );
}

// ── ONELIST-02 (Alex, 2026-12-22): YOUR CLEAN LIST ────────────────────────────
// The pasted list, PREVIEWED (one read-only route answers every row's fate and the calls it would take — src/lib/coa/cleanList.ts) and
// then MADE by Go, through the routes this page and Books already call (src/lib/coa/cleanListGo.ts). Every word and every color comes
// from those two files; this is their look — the sets' panel's own.

/** How a Go ended, as the panel says it: its end line, and every row not done, named. */
export interface CleanListEnd {
  readonly line: string;
  readonly notDone: readonly string[];
}

function CleanListRow({ row }: { row: CleanPlanRow }) {
  return (
    <tr className="border-t border-gray-200/50" data-clean-list-row={row.kind}>
      <td className="py-1 pr-2 font-mono whitespace-nowrap">{row.code}</td>
      <td className="py-1 pr-2">{row.path}</td>
      <td className="py-1 pr-2 whitespace-nowrap">{row.decision}</td>
      <td className="py-1 pr-2">
        {row.fate.map((part, i) => (
          <Fragment key={i}>
            {i > 0 && ' · '}
            <span className={FATE_CLASS[part.tone]} data-clean-list-fate={part.tone}>{part.words}</span>
          </Fragment>
        ))}
      </td>
      <td className="py-1 whitespace-nowrap">{row.lines}</td>
    </tr>
  );
}

/** The panel as it stands — every state handed in, so it renders the same wherever it is drawn. */
export function CleanListView({ text, shown, busy, error, progress, end, onText, onPreview, onGo }: {
  text: string;
  shown: CleanListShown | null;
  busy: boolean;
  error: string | null;
  progress: string | null;
  end: CleanListEnd | null;
  onText: (text: string) => void;
  onPreview: () => void;
  onGo: () => void;
}) {
  const W = CLEAN_LIST_PANEL_WORDS;
  const stale = shown !== null && shown.text !== text;
  return (
    <div className="border border-gray-200/50 rounded-lg p-3 bg-white space-y-2" data-clean-list-panel>
      <div className="text-xs font-semibold text-text-primary">{W.title}</div>
      <textarea
        value={text}
        onChange={e => onText(e.target.value)}
        disabled={busy}
        rows={5}
        placeholder={W.box}
        aria-label={W.title}
        className="w-full px-2 py-1.5 text-xs font-mono border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep disabled:opacity-50"
        data-clean-list-box
      />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy || text.trim() === ''} onClick={onPreview} className="px-3 py-1.5 text-xs font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row disabled:opacity-50" data-clean-list-preview>
          {busy ? '…' : W.preview}
        </button>
        <button
          type="button"
          disabled={!goEnabled(shown, text, busy)}
          onClick={onGo}
          className="px-3 py-1.5 text-xs font-semibold bg-brand-gold text-white rounded hover:bg-brand-gold/90 disabled:opacity-50"
          title={shown === null || stale ? W.previewFirst : shown.plan.calls === 0 ? W.nothingToDo : W.goTitle}
          data-clean-list-go
        >
          {W.go}
        </button>
        {progress !== null && <span className="text-[11px] text-text-secondary" data-clean-list-progress>{progress}</span>}
      </div>
      {error !== null && <div className="text-xs text-red-500" role="alert" data-clean-list-error>{error}</div>}
      {end !== null && (
        <div className="space-y-0.5" data-clean-list-end>
          <p className="text-[11px] text-text-secondary">{end.line}</p>
          {end.notDone.map((words, i) => <p key={i} className="text-[11px] text-red-600" data-clean-list-not-done>{words}</p>)}
        </div>
      )}
      {stale && <p className="text-[11px] text-amber-700" data-clean-list-stale>{W.stale}</p>}
      {shown !== null && (
        <div className="space-y-1" data-clean-list-plan>
          <p className="text-[11px] text-text-secondary" data-clean-list-read>{shown.plan.read}</p>
          <p className="text-[11px] text-text-secondary" data-clean-list-counts>
            {W.nothingWritten}{' '}
            {shown.plan.counts.join(' · ')}
          </p>
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-left text-text-muted">
                {CLEAN_LIST_HEADS.map(head => <th key={head} className="py-1 pr-2 font-medium">{head}</th>)}
              </tr>
            </thead>
            <tbody>
              {shown.plan.rows.map((row, i) => <CleanListRow key={`row-${i}`} row={row} />)}
              {shown.plan.others.length > 0 && (
                <tr className="border-t border-gray-200/50" data-clean-list-others>
                  <td colSpan={CLEAN_LIST_HEADS.length} className="pt-2 pb-1 font-semibold text-text-primary">{W.notInList}</td>
                </tr>
              )}
              {shown.plan.others.map((row, i) => <CleanListRow key={`other-${i}`} row={row} />)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** One request, as the browser sends it. */
const browserSend: GoSend = (method, route, body) => fetch(route, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** The panel with its state: the box, Preview, Go. `onMade` runs after a Go — the page reads its chart again. */
export function CleanListPanel({ onMade }: { onMade: () => Promise<void> }) {
  const [text, setText] = useState('');
  const [shown, setShown] = useState<CleanListShown | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [end, setEnd] = useState<CleanListEnd | null>(null);
  // A run asks before each request whether the panel is still there; it is not after it leaves the page.
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);

  const preview = async () => {
    const pasted = text;
    setBusy(true);
    setError(null);
    setEnd(null);
    // A failed call is said — the preview that stood is taken down, never left as if it were this text's (afterPreview).
    const next = afterPreview(await previewCleanList(browserSend, pasted), pasted);
    if (!here.current) return;
    setShown(next.shown);
    setError(next.error);
    setBusy(false);
  };
  const go = async () => {
    const pasted = text;
    setBusy(true);
    setError(null);
    setEnd(null);
    try {
      const made = await runCleanListGo({ text: pasted, send: browserSend, keepGoing: () => here.current, onProgress: setProgress });
      if (!here.current) return;
      setEnd({ line: made.line, notDone: made.notDone });
      setShown(made.plan === null ? null : { text: pasted, plan: made.plan });
      await onMade();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      if (here.current) { setProgress(null); setBusy(false); }
    }
  };
  return <CleanListView text={text} shown={shown} busy={busy} error={error} progress={progress} end={end} onText={setText} onPreview={preview} onGo={go} />;
}
