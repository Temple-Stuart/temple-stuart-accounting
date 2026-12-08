/**
 * LinkPicker — LINK-01's list, on the ledger row (LEDGER-03, Alex, 2026-10-19).
 *
 * "Match — amount from Books … never auto link due to risk for error." One leaf
 * the task ledger mounts under a row: the record's own (kind, target_id,
 * occurrence_at) as the links route keys a routine occurrence or a line, and
 * `near` the record's day. It prints the postings already linked, each with
 * "unlink", and the CANDIDATES AS THE ROUTE ANSWERS THEM — this user's postings
 * nearest the record's day within the route's window, at most the route's limit,
 * in date order, not already linked to any item (LINKNEAR-01, 2026-12-08) — each
 * a row of date · description · amount with one "link". A line marks the day:
 * before the first posting on or after it, after the last when none is, and the
 * list opens with that line at its top; when the window held more than the list
 * shows, the line under the heading says how many. Nothing is pre-selected,
 * nothing ranked, no amount closeness, no vendor match — the postings keep the
 * route's order, never sorted here — and the drill panel's own sentence says so
 * above the list. Every word is src/lib/operations/ledger.ts's, or the posting
 * leaf's (src/lib/calendar/postingAmount.ts). LINKNEAR-01 too: the leaf sits at a
 * readable width, held at the sheet's left edge while the sheet scrolls sideways
 * — the ledger mounts it in one cell across every column.
 *
 * The requests are useItemLinks' (hub/useLineLinks.tsx — the three LINK-01
 * requests, shared with the drill panel's lines); after a link or an unlink the
 * route accepted, the leaf reads its own links again (the linked posting leaves
 * the candidates) and tells the ledger (onChanged), which reads its span again.
 * Nothing is stored in the browser.
 *
 * TRAVEL-02b (Alex, 2026-11-03, ruling B): the door for a typed travel expense on the TRAVEL LEDGER — the same picker,
 * kind 'travel_expense', its id, NO instant (the kind carries none; the hook sends none) and `near` its paid-on day.
 *
 * SPLIT-02 (Alex, 2026-12-08): ONE CHARGE SHARED ACROSS THE DAY'S ROWS. Handed the rows of the record's day (`splitRows`, in the
 * sheet's order — the time sheet's mount alone hands them; Bill Pay's and the travel ledger's do not), a candidate with an amount
 * carries "split" beside "link". It opens SplitBox.tsx under the list, one charge at a time: the person ticks the rows the charge
 * paid for and types each share — nothing is ticked for them. A save the box finished closes it, reads this item's links again and
 * tells the ledger; a save refused after some shares were saved says so here, under the refusal line. A linked share says, beside
 * its amount, the charge it is a share of; its "unlink" takes this row's share alone (the hook's DELETE names the row).
 *
 * SPLIT-04 (Alex, 2026-12-09): the time sheet's list alone asks for shares (useItemLinks' fourth argument), and then a charge held by shares
 * on other rows with something left comes back: its amount, then what is left of it (ledger.ts leftToSplitWords), and "split" without
 * "link" — a posting is linked whole or shared, never both — its box handed the shares the charge holds.
 */

'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { REVERSED_TAG_WORDS, useItemLinks, type CandidatePosting } from '@/components/hub/useLineLinks';
import { candidateDayWords, nearestCandidatesWords, reversedCandidatesWords } from '@/lib/calendar/postingAmount';
import type { LinkableKind } from '@/lib/calendar/linkKeys';
import {
  CANDIDATES_WORDS, LINKED_POSTINGS_WORDS, LINKS_LOADING_WORDS, LINK_WORDS, NO_CANDIDATES_WORDS, NO_LINKED_POSTINGS_WORDS, NO_SUGGESTION_WORDS, PICKER_CANCEL_WORDS, UNLINK_WORDS,
  postingAmountWords, postingDateWords,
  SPLIT_WORDS, leftToSplitWords, splitChargeWords, splitLeftCents, splitOfWords, type SplitRow, // SPLIT-02 (2026-12-08): the split chip, its box's charge line, a linked share's words, the rows the box lists · SPLIT-04 (2026-12-09): what is left of a shared candidate
} from '@/lib/operations/ledger';
import SplitBox from './SplitBox';

interface Props {
  readonly kind: LinkableKind;
  readonly id: string;
  /** A routine occurrence's instant; null for a kind that carries none (TRAVEL-02b: a travel expense). */
  readonly instant: string | null;
  /** The record's day, 'YYYY-MM-DD' — the route's `near`. */
  readonly near: string;
  /** The route accepted a link or an unlink: the ledger reads its span again. */
  readonly onChanged: () => void;
  readonly onClose: () => void;
  /** SPLIT-02 (2026-12-08): the rows of the record's day, in the sheet's order — the time sheet's mount alone hands them; with them a candidate with an amount carries "split". */
  readonly splitRows?: readonly SplitRow[];
}

const chip = 'px-2 py-0.5 border border-border rounded hover:bg-bg-row text-xs disabled:opacity-50';
const splitOpen = 'px-2 py-0.5 border border-brand-purple rounded bg-brand-purple text-xs text-white disabled:opacity-50';
const head = 'text-text-faint uppercase tracking-wide';
/** SPLIT-04 (2026-12-09): a shared candidate's whole — always read, as SPLIT-01's trigger shares a posting with one debit line alone; else thrown by name. */
const sharedWholeOf = (c: CandidatePosting): number => { if (c.amountCents === null) throw new Error(`LinkPicker: the shared candidate ${c.journalEntryId} has no amount that reads — SPLIT-01's trigger shares a posting with one debit line alone`); return c.amountCents; };

export default function LinkPicker({ kind, id, instant, near, onChanged, onClose, splitRows }: Props) {
  const item = useItemLinks(kind, id, instant, splitRows !== undefined);
  const { openPicker } = item;
  useEffect(() => { void openPicker(near); }, [openPicker, near]);
  // LINKNEAR-01 (2026-12-08): the day's line sits before the first posting on or after the day — after the last when none
  // is — and when the candidates arrive the list opens with it at its top (the list is `relative`: the line's offsetTop is the list's).
  const dayLine = useRef<HTMLLIElement>(null);
  useEffect(() => { const line = dayLine.current; if (line !== null && line.parentElement !== null) line.parentElement.scrollTop = line.offsetTop; }, [item.candidates]);
  const dayAt = item.candidates?.findIndex((c) => c.date >= near);
  const day = <li ref={dayLine} className="border-t border-brand-purple pt-0.5 font-mono text-brand-purple" data-link-picker-day>{candidateDayWords(near)}</li>;
  // SPLIT-02 (2026-12-08): the charge whose split box is open — one at a time — and the words a save refused part-way left.
  const [splitting, setSplitting] = useState<string | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const splitCharge = item.candidates === null ? undefined : item.candidates.find((c) => c.journalEntryId === splitting);

  return (
    <div className="sticky left-0 max-w-3xl space-y-2 rounded border border-border bg-white p-2 text-xs" data-link-picker={`${kind}:${id}:${instant === null ? '' : instant}`}>
      <p className="text-text-faint" data-link-picker-no-suggestion>{NO_SUGGESTION_WORDS}</p>
      {item.refusal !== null && <p className="text-brand-red" data-link-picker-refusal>{item.refusal}</p>}
      {said !== null && <p className="text-brand-red" data-link-picker-split-said>{said}</p>}
      <p className={head}>{LINKED_POSTINGS_WORDS}</p>
      {item.links === null && <p className="text-text-muted" data-link-picker-loading>{LINKS_LOADING_WORDS}</p>}
      {item.links !== null && item.links.length === 0 && <p className="text-text-muted" data-link-picker-none-linked>{NO_LINKED_POSTINGS_WORDS}</p>}
      {item.links !== null && item.links.length > 0 && (
        <ul className="space-y-0.5">
          {item.links.map((l) => (
            <li key={l.journalEntryId} className="flex items-center gap-2" data-link-picker-linked={l.journalEntryId}>
              <span className="font-mono text-text-muted">{postingDateWords(l.date)}</span>
              <span className="min-w-0 flex-1 truncate">{l.description}</span>
              <span className="font-mono tabular-nums">{postingAmountWords(l.amountCents)}</span>
              {l.shareOfCents !== null && <span className="text-brand-purple" data-link-picker-linked-split>{splitOfWords(l.shareOfCents)}</span>}
              {l.reversed === true && <span className="text-amber-800" data-link-picker-linked-reversed>{REVERSED_TAG_WORDS}</span>}
              <button type="button" className={chip} disabled={item.busy} onClick={async () => { if (await item.unlink(l.journalEntryId, near)) onChanged(); }} data-link-picker-unlink={l.journalEntryId}>{UNLINK_WORDS}</button>
            </li>
          ))}
        </ul>
      )}
      <p className={head}>{CANDIDATES_WORDS}</p>
      {/* LINKNEAR-01 (2026-12-08): the list holds the postings nearest the day — when the window held more, how many, said. */}
      {item.candidates !== null && item.candidatesWindow !== null && item.candidatesWindow.inWindow > item.candidates.length && <p className="text-text-muted" data-link-picker-nearest>{nearestCandidatesWords(item.candidates.length, item.candidatesWindow.inWindow, near, item.candidatesWindow.days)}</p>}
      {item.candidates === null && item.refusal === null && <p className="text-text-muted" data-link-picker-loading-candidates>{LINKS_LOADING_WORDS}</p>}
      {item.candidates !== null && item.candidates.length === 0 && <p className="text-text-muted" data-link-picker-no-candidates>{NO_CANDIDATES_WORDS}</p>}
      {item.candidates !== null && item.candidates.length > 0 && (
        <ul className="relative max-h-56 space-y-0.5 overflow-y-auto">
          {item.candidates.map((c, i) => (
            <Fragment key={c.journalEntryId}>
              {i === dayAt && day}
              <li className="flex items-center gap-2" data-link-picker-candidate={c.journalEntryId}>
                <span className="font-mono text-text-muted">{postingDateWords(c.date)}</span>
                <span className="min-w-0 flex-1 truncate">{c.description}</span>
                <span className="font-mono tabular-nums">{postingAmountWords(c.amountCents)}</span>
                {c.shares.length > 0 && <span className="text-brand-purple" data-link-picker-left={c.journalEntryId}>{leftToSplitWords(splitLeftCents(sharedWholeOf(c), c.shares))}</span>}
                {c.shares.length === 0 && <button type="button" className={chip} disabled={item.busy} onClick={async () => { if (await item.link(c.journalEntryId, near)) onChanged(); }} data-link-picker-link={c.journalEntryId}>{LINK_WORDS}</button>}
                {splitRows !== undefined && c.amountCents !== null && <button type="button" className={splitting === c.journalEntryId ? splitOpen : chip} aria-pressed={splitting === c.journalEntryId} disabled={item.busy} onClick={() => { setSaid(null); setSplitting(splitting === c.journalEntryId ? null : c.journalEntryId); }} data-link-picker-split={c.journalEntryId}>{SPLIT_WORDS}</button>}
              </li>
            </Fragment>
          ))}
          {dayAt === -1 && day}
        </ul>
      )}
      {/* SPLIT-02 (2026-12-08): the open charge's box, under the list, while that charge is still among the candidates. */}
      {splitRows !== undefined && splitCharge !== undefined && splitCharge.amountCents !== null && (
        <SplitBox key={splitCharge.journalEntryId} journalEntryId={splitCharge.journalEntryId} amountCents={splitCharge.amountCents} charge={splitChargeWords(postingDateWords(splitCharge.date), splitCharge.description)} rows={splitRows} held={splitCharge.shares}
          onCancel={() => setSplitting(null)}
          onSaved={async (words) => { setSplitting(null); setSaid(words); await item.reload(near); onChanged(); }} />
      )}
      {/* LINK-LAW-01 (ruling C): the reversed postings in the window are not offered — how many, said. */}
      {item.candidatesReversed !== null && item.candidatesReversed > 0 && <p className="text-amber-800" data-link-picker-candidates-reversed>{reversedCandidatesWords(item.candidatesReversed)}</p>}
      <button type="button" className="text-text-faint hover:text-text-muted" onClick={onClose} data-link-picker-cancel>{PICKER_CANCEL_WORDS}</button>
    </div>
  );
}
