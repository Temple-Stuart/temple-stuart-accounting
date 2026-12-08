'use client';

/**
 * LINES-01 — the links of a routine occurrence's LINES, read and written from
 * the drill panel.
 *
 * One hook, one route: it reads every line's links from /api/calendar/links
 * on kind 'routine_line' keyed (step, instant), and links or unlinks one line
 * at a time through the same route. The occurrence's actual is the SUM of the
 * lines' actuals, each of which is sumLinks() over that line's own links — so
 * a null amount on any posting is REPORTED by the leaf, never summed as zero,
 * and the routine grain is never added in.
 *
 * NOTHING IS SUGGESTED. The candidate list is the same date-ordered window
 * LINK-01 established, with nothing pre-selected and no score.
 *
 * LEDGER-03 (Alex, 2026-10-19): GENERALISED. The three requests (readLinks,
 * postLink, deleteLink — the same URLs, the same bodies, the same refusal words
 * LINES-01 made) are shared by two hooks: useLineLinks, unchanged in signature
 * and behaviour for the drill panel's lines, and useItemLinks(kind, id, instant)
 * — ONE item of any linkable kind, which the ledger's LinkPicker uses on a stop
 * record's own (kind, target_id, occurrence_at). Nothing is stored in the
 * browser; nothing is ranked.
 *
 * LINK-LAW-01 (Alex, 2026-10-28, ruling C): the route marks each linked posting `reversed` (the leaf's sum leaves a
 * reversed one out and names it) and offers no reversed posting as a candidate, answering how many it left out
 * (candidatesReversed). The count is read, never assumed: an answer without it is refused by name.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { LinkableKind } from '@/lib/calendar/linkKeys'; import { unlinkQuery, type HeldShare } from '@/lib/calendar/linkShares';
import { sumLinks, type LinkedActual, type LinkedPosting } from '@/lib/calendar/links';

export interface LineLink extends LinkedPosting { linkedAt: string; linkedBy: string | null; shareOfCents: number | null }
interface LineState { links: LineLink[]; summed: LinkedActual }

type Outcome<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly words: string };

/** LINK-LAW-01: the words a candidate answer without its reversed count is refused with — never read as none. */
export const CANDIDATES_REVERSED_MISSING_WORDS = 'The candidates came back without the count of reversed postings left out — the list is not shown.';
/** LINK-LAW-01: the tag a reversed linked posting wears beside its amount. */
export const REVERSED_TAG_WORDS = 'reversed';

/** GET the item's links and, with `near`, its candidates — the route's words on refusal. */
async function readLinks(kind: LinkableKind, id: string, instant: string | null, near: string | undefined, shares: boolean): Promise<Outcome<{ links: LineLink[]; candidates: CandidatePosting[] | null; candidatesReversed: number | null; candidatesWindow: { inWindow: number; days: number } | null }>> {
  const q = new URLSearchParams({ kind, id });
  if (instant) q.set('instant', instant);
  if (near) q.set('near', near); if (near && shares) q.set('shares', '1');
  const res = await fetch(`/api/calendar/links?${q.toString()}`);
  const data = await res.json().catch(() => null);
  if (!res.ok) return { ok: false, words: data?.error ?? `Links could not be read (HTTP ${res.status}).` };
  if (near && typeof data.candidatesReversed !== 'number') return { ok: false, words: CANDIDATES_REVERSED_MISSING_WORDS }; if (near && (typeof data.candidatesInWindow !== 'number' || typeof data.candidateWindowDays !== 'number')) return { ok: false, words: CANDIDATES_WINDOW_MISSING_WORDS }; if (near && Array.isArray(data.candidates) && data.candidates.some((c: { shares?: unknown }) => !Array.isArray(c.shares))) return { ok: false, words: CANDIDATE_SHARES_MISSING_WORDS };
  return { ok: true, value: { links: data.links ?? [], candidates: near ? (data.candidates ?? []) : null, candidatesReversed: near ? data.candidatesReversed : null, candidatesWindow: near ? { inWindow: data.candidatesInWindow, days: data.candidateWindowDays } : null } };
}
/** POST one link. */
async function postLink(kind: LinkableKind, id: string, instant: string | null, journalEntryId: string, shareCents: number | null): Promise<Outcome<null>> {
  const res = await fetch('/api/calendar/links', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, id, instant, journalEntryId, shareCents }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) return { ok: false, words: data?.error ?? `The link was not made (HTTP ${res.status}).` };
  return { ok: true, value: null };
}
/** DELETE one link, by its posting. */
async function deleteLink(journalEntryId: string, item: { readonly kind: LinkableKind; readonly id: string; readonly instant: string | null }): Promise<Outcome<null>> {
  const res = await fetch(`/api/calendar/links?${unlinkQuery(journalEntryId, item)}`, { method: 'DELETE' });
  const data = await res.json().catch(() => null);
  if (!res.ok) return { ok: false, words: data?.error ?? `The link was not removed (HTTP ${res.status}).` };
  return { ok: true, value: null };
}

export function useLineLinks(stepIds: readonly string[], instant: string | null) {
  const [byStep, setByStep] = useState<Map<string, LineState>>(new Map());
  const [picking, setPicking] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<LinkedPosting[] | null>(null);
  const [candidatesReversed, setCandidatesReversed] = useState<number | null>(null); const [candidatesWindow, setCandidatesWindow] = useState<{ inWindow: number; days: number } | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const key = stepIds.join('|');

  const loadOne = useCallback(async (stepId: string, near?: string): Promise<LineLink[] | null> => {
    if (!instant) return null;
    const read = await readLinks('routine_line', stepId, instant, near, false);
    if (!read.ok) { setRefusal(read.words); return null; }
    if (near) { setCandidates(read.value.candidates ?? []); setCandidatesReversed(read.value.candidatesReversed); setCandidatesWindow(read.value.candidatesWindow); }
    return read.value.links;
  }, [instant]);

  const reload = useCallback(async () => {
    if (!instant || stepIds.length === 0) return;
    const next = new Map<string, LineState>();
    for (const id of stepIds) {
      const links = await loadOne(id);
      if (links) next.set(id, { links, summed: sumLinks(links) });
    }
    setByStep(next);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instant, key, loadOne]);

  useEffect(() => { void reload(); }, [reload]);

  const openPicker = useCallback(async (stepId: string, near: string) => {
    setRefusal(null); setCandidates(null); setPicking(stepId);
    await loadOne(stepId, near);
  }, [loadOne]);
  const closePicker = useCallback(() => { setPicking(null); setCandidates(null); }, []);

  const link = useCallback(async (stepId: string, journalEntryId: string) => {
    if (!instant) return;
    setRefusal(null);
    const done = await postLink('routine_line', stepId, instant, journalEntryId, null);
    if (!done.ok) { setRefusal(done.words); return; }
    setPicking(null); setCandidates(null);
    await reload();
  }, [instant, reload]);

  const unlink = useCallback(async (stepId: string, journalEntryId: string) => {
    setRefusal(null);
    const done = await deleteLink(journalEntryId, { kind: 'routine_line', id: stepId, instant });
    if (!done.ok) { setRefusal(done.words); return; }
    await reload();
  }, [instant, reload]);

  // THE OCCURRENCE'S ACTUAL: the lines' links, pooled, summed ONCE by the leaf —
  // so an unreadable amount on any line is named in the occurrence's own line.
  const summed = useMemo(() => sumLinks([...byStep.values()].flatMap((l) => l.links)), [byStep]);

  return { byStep, summed, picking, candidates, candidatesReversed, candidatesWindow, refusal, openPicker, closePicker, link, unlink };
}

/**
 * LEDGER-03: ONE item's links — any linkable kind, keyed as the route keys it
 * (kind, id, instant; the instant null for a kind that carries none). The links
 * are read on mount; openPicker(near) reads them again with the candidates near
 * a day; link and unlink go through the route and read again (with the
 * candidates when `near` is given, so a linked posting leaves the list), and
 * answer true when the route accepted — the caller re-reads what it owns.
 */
export function useItemLinks(kind: LinkableKind, id: string, instant: string | null, shares: boolean) {
  const [links, setLinks] = useState<LineLink[] | null>(null);
  const [candidates, setCandidates] = useState<CandidatePosting[] | null>(null);
  const [candidatesReversed, setCandidatesReversed] = useState<number | null>(null); const [candidatesWindow, setCandidatesWindow] = useState<{ inWindow: number; days: number } | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async (near?: string) => {
    const read = await readLinks(kind, id, instant, near, shares);
    if (!read.ok) { setRefusal(read.words); return; }
    setLinks(read.value.links);
    if (near) { setCandidates(read.value.candidates ?? []); setCandidatesReversed(read.value.candidatesReversed); setCandidatesWindow(read.value.candidatesWindow); }
  }, [kind, id, instant, shares]);

  useEffect(() => { void reload(); }, [reload]);

  const openPicker = useCallback(async (near: string) => { setRefusal(null); setCandidates(null); await reload(near); }, [reload]);
  const closePicker = useCallback(() => { setCandidates(null); }, []);

  const link = useCallback(async (journalEntryId: string, near?: string): Promise<boolean> => {
    setBusy(true); setRefusal(null);
    try {
      const done = await postLink(kind, id, instant, journalEntryId, null);
      if (!done.ok) { setRefusal(done.words); return false; }
      await reload(near);
      return true;
    } finally { setBusy(false); }
  }, [kind, id, instant, reload]);

  const unlink = useCallback(async (journalEntryId: string, near?: string): Promise<boolean> => {
    setBusy(true); setRefusal(null);
    try {
      const done = await deleteLink(journalEntryId, { kind, id, instant });
      if (!done.ok) { setRefusal(done.words); return false; }
      await reload(near);
      return true;
    } finally { setBusy(false); }
  }, [kind, id, instant, reload]);

  const summed = useMemo(() => sumLinks(links ?? []), [links]);

  return { links, summed, candidates, candidatesReversed, candidatesWindow, refusal, busy, openPicker, closePicker, link, unlink, reload };
}

/** LINKNEAR-01 (2026-12-08): the words a candidate answer without the count of postings its window held, or the window's days, is refused with — never read as none. */
export const CANDIDATES_WINDOW_MISSING_WORDS = 'The candidates came back without the count of postings in their window — the list is not shown.';

/**
 * SPLIT-02 (Alex, 2026-12-08): ONE charge shared across a day's Time rows — each share POSTed as its own link through postLink, one
 * request at a time, in the order given; the route checks every one (the row is the caller's, the occurrence is real, a posting is linked
 * whole or shared and never both, the shares never past the charge — SPLIT-01). The first refusal stops the rest: the shares before it
 * stay saved and are counted, and the refusal is the route's own words. Since SPLIT-02 postLink carries shareCents (null: the whole
 * posting, as every link before it) and deleteLink names the row it unlinks (unlinkQuery) — both changed in place, so the lines the
 * registry cites stay where they are (toolRegistry.ts :175).
 */
export async function postShares(journalEntryId: string, shares: readonly { readonly kind: LinkableKind; readonly id: string; readonly instant: string | null; readonly shareCents: number }[]): Promise<{ readonly saved: number; readonly refusal: string | null }> {
  let saved = 0;
  for (const share of shares) {
    const done = await postLink(share.kind, share.id, share.instant, journalEntryId, share.shareCents);
    if (!done.ok) return { saved, refusal: done.words };
    saved += 1;
  }
  return { saved, refusal: null };
}

/**
 * SPLIT-04 (Alex, 2026-12-09): A CHARGE SPLIT PART-WAY COMES BACK FOR WHAT IS LEFT. A candidate carries the shares its posting already holds
 * (linkShares.ts HeldShare — [] for a posting no link holds). The Time sheet's list asks for them (useItemLinks' `shares`, the GET's shares=1)
 * and is then offered, beside the postings no link holds, a posting held by shares on other rows while something is left of it; the lines
 * hook asks for none. readLinks refuses an answer whose candidate comes without its shares, by name — never read as none. readLinks,
 * the lines hook and useItemLinks change in place, so the lines the registry cites stay where they are (toolRegistry.ts :175).
 */
export type CandidatePosting = LinkedPosting & { readonly shares: readonly HeldShare[] };
export const CANDIDATE_SHARES_MISSING_WORDS = 'The candidates came back without the shares they hold — the list is not shown.';
