'use client';

/**
 * CoaSelect (HB-4b) — a self-fetching chart-of-accounts picker, mirroring the project-task COA
 * select (TaskRowView.tsx:473-490). Scoped to ONE entity: it fetches
 * /api/chart-of-accounts?entity_id={entityId} and lists "CODE — Name" options. The VALUE is the
 * BARE code (e.g. "B-9200") — never code+name (the column is VarChar(50), code only).
 *
 * Empty selection → "" (the caller maps "" → null on submit: no default account). If the current
 * value isn't in the fetched list (archived / out-of-entity), it's still surfaced with a ⚠ so the
 * user is never silently re-categorized — same guard as the task picker.
 *
 * SHEET-03 (Alex, 2026-11-29) — CATEGORY ADDS AN ACCOUNT. Behind `adds` (set by the time sheet's CATEGORY box alone —
 * ColumnBox; Expenses' forms do not set it), "+ add an account" is the last choice. Picked, a CODE box and a NAME box stand in
 * the box's group under the add form's own line for this book's expenses (scheme.ts schemeHint); Enter hands the book, CODE and
 * NAME to `adds.add` — the time sheet's writer (ledger/ledgerWrites.ts addExpenseAccount), which POSTs them, family 'expense',
 * to /api/chart-of-accounts as the Chart of accounts page does; no write is sent from this file. Added: the list is read again and
 * the new account picked, then `adds.onAdded` runs (the box's own Enter). Refused: the route's own words on the line, nothing
 * picked. And THE READ FAILS LOUD: an answer that is not ok, or a read that throws, says `the chart could not be read — …` in
 * the box — read as an empty list until then. The read again after an add is that read: failing, the box says so, nothing picked.
 *
 * ADD-01 (Alex, 2026-11-30 — "I don't wanna have to type out a #"): the add form asks SECTION — the row's book's EXPENSE sections
 * (coa/sections.ts sectionsFor), opening on the first — and NAME; the CODE box is gone, and the line above the boxes is the picked
 * section's (sectionLine — scheme.ts schemeHint's until then). Enter hands the book, the section and the NAME to `adds.add`, which POSTs
 * { entityId, section, name }: the number and the family come from the section. Added and refused as before.
 */

import { useEffect, useState, type KeyboardEvent } from 'react';
import { sectionLine, sectionsFor } from '@/lib/coa/sections';

interface CoaAccount {
  code: string;
  name: string;
}

interface Props {
  /** The routine's entity — scopes the COA list. '' → no options (empty entity). */
  entityId: string;
  /** The bare COA code currently selected ('' = none). */
  value: string;
  /** Receives the bare code ('' when cleared). */
  onChange: (code: string) => void;
  className?: string;
  /** ROUTINE-02b: off, with the caller saying why beside it. */
  disabled?: boolean;
  /** A test hook the caller names. */
  'data-routine-coa'?: boolean;
  /** SHEET-03 (2026-11-29): "+ add an account" — the book's entity type (its sections — ADD-01; the add form's line), the writer that adds the account to a section (its code, or the route's words), and what runs once it is added and picked. */
  adds?: {
    readonly entityType: string;
    readonly add: (entityId: string, section: string, name: string) => Promise<{ readonly ok: true; readonly value: { readonly code: string } } | { readonly ok: false; readonly words: string }>;
    readonly onAdded: () => void;
  };
}

/** SHEET-03 (Alex, 2026-11-29): the add choice, the add form's two boxes, and the box's words when the chart cannot be read. ADD-01 (2026-11-30): SECTION, then NAME — CODE and NAME until then. */
export const ADD_ACCOUNT_WORDS = '+ add an account';
export const ADD_SECTION_WORDS = 'SECTION';
export const ADD_NAME_WORDS = 'NAME';
export const chartUnreadWords = (failed: string): string => `the chart could not be read — ${failed}`;
/** The add choice's value — no account's code is it (a code is digits, its book's letter before them). */
const ADD_VALUE = '+add';

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** The book's chart — SHEET-03 (2026-11-29): an answer that is not ok, or not a list of accounts, is the read's failure, never an empty chart (EntityAccountSelect's read, in its words). */
export async function readChart(entityId: string): Promise<CoaAccount[]> {
  const res = await fetch(`/api/chart-of-accounts?entity_id=${encodeURIComponent(entityId)}`);
  if (!res.ok) throw new Error(`the chart route answered ${res.status}`);
  const body = (await res.json()) as { accounts?: unknown };
  if (!Array.isArray(body.accounts)) throw new Error('the chart route answered no list of accounts');
  return body.accounts.map((a: { code?: unknown; name?: unknown }) => {
    if (typeof a.code !== 'string' || typeof a.name !== 'string') throw new Error('the chart route answered an account with no code or name');
    return { code: a.code, name: a.name };
  });
}

type ChartRead = { readonly kind: 'read'; readonly accounts: readonly CoaAccount[] } | { readonly kind: 'failed'; readonly words: string };

export default function CoaSelect({ entityId, value, onChange, className, disabled = false, adds, ...rest }: Props) {
  const [chart, setChart] = useState<ChartRead>({ kind: 'read', accounts: [] }); // the first read in flight: no option yet, as before
  const [adding, setAdding] = useState(false);
  const [section, setSection] = useState('');
  const [name, setName] = useState('');
  const [refusal, setRefusal] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!entityId) { setChart({ kind: 'read', accounts: [] }); return; }
    let cancelled = false;
    // SHEET-03 (2026-11-29): the read fails loud — an answer that is not ok, or a read that throws, is said in the box ({ accounts: [] } on either until then).
    readChart(entityId).then(
      (accounts) => { if (!cancelled) setChart({ kind: 'read', accounts }); },
      (error: unknown) => { if (!cancelled) setChart({ kind: 'failed', words: chartUnreadWords(messageOf(error)) }); },
    );
    return () => { cancelled = true; };
  }, [entityId]);

  /** ADD-01 (2026-11-30): the add form's sections — the book's EXPENSE sections, in their order; none where the box adds nothing (no `adds`). */
  const addSections = adds === undefined ? null : sectionsFor(adds.entityType).filter((s) => s.family === 'expense');
  /** "+ add an account" picked: the add form opens on the book's first expense section, NAME empty. The choice is drawn only behind `adds`. */
  const openAdd = (): void => {
    if (addSections === null) throw new Error('CoaSelect: "+ add an account" was picked where the box adds nothing — the choice is drawn only behind adds');
    setSection(addSections[0].key);
    setAdding(true);
  };
  /** Enter in the add form: the writer's add; added → the list read again, the new account picked, then the box's own Enter. Refused → the route's words on the line. The read again failing is the box's failure: the account stands in the chart, nothing is picked. */
  const send = async (): Promise<void> => {
    if (adds === undefined || sending) return;
    setSending(true);
    setRefusal(null);
    try {
      const added = await adds.add(entityId, section, name.trim());
      if (!added.ok) { setRefusal(added.words); return; }
      let accounts: CoaAccount[];
      try {
        accounts = await readChart(entityId);
      } catch (error) {
        setChart({ kind: 'failed', words: chartUnreadWords(messageOf(error)) });
        return;
      }
      setChart({ kind: 'read', accounts });
      setAdding(false);
      setSection('');
      setName('');
      onChange(added.value.code);
      adds.onAdded();
    } finally {
      setSending(false);
    }
  };
  /** The add form's keys stay its own — Enter adds, Esc closes the form, Tab moves between its two boxes; none reaches the cell. */
  const addKeys = (e: KeyboardEvent<HTMLInputElement | HTMLSelectElement>): void => {
    e.stopPropagation();
    if (e.key === 'Enter') { e.preventDefault(); void send(); }
    if (e.key === 'Escape') { e.preventDefault(); setAdding(false); setRefusal(null); }
  };

  if (chart.kind === 'failed') return <span className={className} role="alert" data-coa-unread>{chart.words}</span>;
  const accounts = chart.accounts;
  return (
    <>
      <select value={value} onChange={(e) => (e.target.value === ADD_VALUE ? openAdd() : onChange(e.target.value))} className={className} disabled={disabled} {...rest}>
        <option value="">— None —</option>
        {/* Surface an out-of-list current code so saving never silently drops it. */}
        {value !== '' && !accounts.some((a) => a.code === value) && (
          <option value={value}>{value} ⚠ (not in current COA)</option>
        )}
        {accounts.map((a) => (
          <option key={a.code} value={a.code}>
            {a.code} — {a.name}
          </option>
        ))}
        {adds !== undefined && entityId !== '' && <option value={ADD_VALUE}>{ADD_ACCOUNT_WORDS}</option>}
      </select>
      {adds !== undefined && addSections !== null && adding && (
        <span className="block" data-coa-add>
          {addSections.filter((s) => s.key === section).map((s) => <span key={s.key} className="block text-[11px] text-text-muted" data-coa-add-hint>{sectionLine(adds.entityType, s)}</span>)}
          <select value={section} onChange={(e) => setSection(e.target.value)} onKeyDown={addKeys} aria-label={ADD_SECTION_WORDS} className={className} disabled={sending} data-coa-add-section>
            {addSections.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={addKeys} aria-label={ADD_NAME_WORDS} className={className} disabled={sending} autoFocus data-coa-add-name />
          {refusal !== null && <span className="block text-brand-red" role="alert" data-coa-add-refused>{refusal}</span>}
        </span>
      )}
    </>
  );
}
