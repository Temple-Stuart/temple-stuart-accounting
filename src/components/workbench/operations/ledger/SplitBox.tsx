/**
 * SplitBox — ONE CHARGE SHARED ACROSS A DAY'S TIME ROWS (SPLIT-02, Alex, 2026-12-08).
 *
 * The Time sheet's link list draws it under its candidates when the person presses "split" beside a charge with an amount
 * (LinkPicker.tsx). It names the charge and its whole, and lists the rows of the record's day as the sheet holds them, in the
 * sheet's order (ledger.ts splitDayRows): a tick, the row's START, its TYPE · VENDOR, its ACTUAL and a share box. Nothing is
 * ticked when it opens and it ticks nothing itself. A tick puts the row's ACTUAL in its share — the box empty when the row has
 * none — for the person to keep or type over; an untick drops the share. The totals line is always drawn (ledger.ts
 * splitTotalsOf, over the ticked shares that read), then the first ticked row whose share does not read, named — or, with
 * nothing ticked, what to do. Save is open only with a row ticked, every ticked share read and the shares not past the charge,
 * and while nothing is saving: it POSTs each ticked row's share, in the rows' order, one request at a time (useLineLinks.tsx
 * postShares — the route checks every one). All saved: the list closes the box and reads again. Refused at the first share:
 * the route's own words stay in the box, and so does every tick. Refused after some were saved: the list closes the box,
 * reads again and says how many were saved before the refusal.
 *
 * Its words are the rules file's (src/lib/operations/ledger.ts, SPLIT-02's block). It reaches no route of its own, sorts and
 * ranks nothing, and stores nothing: the ticks and the shares live in React state and go when the box closes.
 */

'use client';

import { useState } from 'react';
import { postShares } from '@/components/hub/useLineLinks';
import { BLANK } from '@/lib/budget/format';
import {
  PICKER_CANCEL_WORDS, SAVE_SPLIT_WORDS, SAVING_SPLIT_WORDS, SPLIT_NONE_TICKED_WORDS,
  splitActualWords, splitRowRefusalWords, splitSavedWords, splitShareOf, splitTitleWords, splitTotalsOf, type SplitRow,
} from '@/lib/operations/ledger';

interface Props {
  /** The charge — the posting every share is of. */
  readonly journalEntryId: string;
  /** Its whole amount, in cents: the list offers the box only on a charge with one. */
  readonly amountCents: number;
  /** Its date and its bank words (ledger.ts splitChargeWords). */
  readonly charge: string;
  /** The rows of the record's day, in the sheet's order (ledger.ts splitDayRows). */
  readonly rows: readonly SplitRow[];
  /** Every share saved (null), or some saved before the route refused one — the words that say so. */
  readonly onSaved: (said: string | null) => void;
  readonly onCancel: () => void;
}

const chip = 'px-2 py-0.5 border border-border rounded hover:bg-bg-row text-xs disabled:opacity-50';
const saveClass = 'px-2 py-0.5 border border-brand-purple rounded bg-brand-purple text-xs font-semibold text-white hover:bg-brand-purple-hover disabled:opacity-50';
const shareClass = 'w-20 rounded border border-border bg-white px-1 py-0.5 text-right font-mono tabular-nums disabled:opacity-50';
/** The totals line's ink by its state: all of the charge shared, some of it left, or past it. */
const TOTALS_INK = { exact: 'text-brand-green', short: 'text-text-muted', over: 'text-brand-red' } as const;

export default function SplitBox({ journalEntryId, amountCents, charge, rows, onSaved, onCancel }: Props) {
  // A ticked row's key → its share as typed. Empty when the box opens: no row is ticked for the person.
  const [typed, setTyped] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [refusal, setRefusal] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const tick = (row: SplitRow, on: boolean) => setTyped((was) => {
    const next = new Map(was);
    if (on) next.set(row.key, row.actualText); else next.delete(row.key);
    return next;
  });
  const setShare = (row: SplitRow, text: string) => setTyped((was) => new Map(was).set(row.key, text));

  // The ticked rows in the rows' order, each share read by the sheet's own amount rule.
  const ticked = rows.flatMap((row) => {
    const text = typed.get(row.key);
    return text === undefined ? [] : [{ row, read: splitShareOf(text) }];
  });
  const shares = ticked.flatMap((t) => (t.read.ok ? [{ row: t.row, cents: t.read.cents }] : []));
  const refused = ticked.flatMap((t) => (t.read.ok ? [] : [splitRowRefusalWords(t.row, t.read.words)]));
  const totals = splitTotalsOf(amountCents, shares.map((s) => s.cents));
  const canSave = ticked.length > 0 && refused.length === 0 && totals.state !== 'over' && !saving;

  const saveSplit = async () => {
    if (!canSave) return;
    setSaving(true); setRefusal(null);
    try {
      const done = await postShares(journalEntryId, shares.map((s) => ({ kind: s.row.address.kind, id: s.row.address.id, instant: s.row.address.instant, shareCents: s.cents })));
      if (done.refusal === null) onSaved(null);
      else if (done.saved === 0) setRefusal(done.refusal);
      else onSaved(splitSavedWords(done.saved, ticked.length, done.refusal));
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-1.5 rounded border border-brand-purple bg-brand-purple/5 p-2" data-split-box={journalEntryId}>
      <p className="font-semibold uppercase tracking-wide text-brand-purple" data-split-title>{splitTitleWords(amountCents)}</p>
      <p className="text-text-muted" data-split-charge>{charge}</p>
      <ul className="space-y-0.5">
        {rows.map((row) => {
          const text = typed.get(row.key);
          return (
            <li key={row.key} className="flex items-center gap-2" data-split-row={row.key}>
              <input type="checkbox" aria-label={row.words} checked={text !== undefined} disabled={saving} onChange={(e) => tick(row, e.target.checked)} data-split-tick={row.key} />
              <span className="font-mono">{row.start}</span>
              <span className="min-w-0 flex-1 truncate">{row.words}</span>
              <span className="text-text-muted" data-split-actual>{splitActualWords(row.actualCents)}</span>
              {/* An unticked row's box is shut and empty: it holds no share. */}
              <input type="text" inputMode="decimal" className={shareClass} value={text === undefined ? '' : text} placeholder={text === undefined ? BLANK : undefined} disabled={text === undefined || saving} onChange={(e) => setShare(row, e.target.value)} data-split-share={row.key} />
            </li>
          );
        })}
      </ul>
      <p className={TOTALS_INK[totals.state]} data-split-totals={totals.state}>{totals.words}</p>
      {ticked.length === 0 && <p className="text-text-muted" data-split-none-ticked>{SPLIT_NONE_TICKED_WORDS}</p>}
      {refused.length > 0 && <p className="text-brand-red" data-split-row-refused>{refused[0]}</p>}
      {refusal !== null && <p className="text-brand-red" data-split-refusal>{refusal}</p>}
      <div className="flex items-center gap-2">
        <button type="button" className={saveClass} disabled={!canSave} onClick={saveSplit} data-split-save>{saving ? SAVING_SPLIT_WORDS : SAVE_SPLIT_WORDS}</button>
        <button type="button" className={chip} disabled={saving} onClick={onCancel} data-split-cancel>{PICKER_CANCEL_WORDS}</button>
      </div>
    </div>
  );
}
