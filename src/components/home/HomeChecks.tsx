'use client';

/**
 * HomeChecks — ONE TRUTH: THE PAGE CHECKS ITSELF (WORTH-01, Alex, 2026-12-20): last on /home, under the balance sheets
 * (HomeBalanceSheets.tsx) — each tied chart row's books met with its bank accounts' saved balances, the bank accounts no
 * book is tied to, the asset and liability accounts under zero, and whether each book balances on the sheets' two days.
 *
 * THE DATES are the balance sheets' own: the one Dates bar's pair, read through useSearchParams by the one rule for the
 * page's dates (homeDatePairOf, homeDatesOf); today the browser's, read on mount (localToday) — never during the server
 * render; nothing is drawn before it is known. Dates the rule refuses: the section says the rule's own words and reads
 * nothing.
 *
 * THE READ is ONE: readBalanceSheets over the balance sheets' two days, and today when it is not one of them
 * (balanceSheetCard.ts checkDaysOf), through the balance sheets' own hook (HomeBalanceSheets.tsx useBalanceSheetsRead —
 * the answer held with the days it answered). No reader and no network call of its own. Until it has answered the section
 * is reading (LEDGER_LOADING_WORDS); a failed read — or an answer the leaf refuses by name — is said in its own words:
 * never a zero, never a check drawn over a guessed figure.
 *
 * THE LINES are oneTruthOf's (src/lib/home/balanceSheetCard.ts — every word and figure the leaf's), drawn by ChecksView,
 * which is pure, in the statement card's classes: the title, then one card of lines, each with its mark — HOLDS_MARK in
 * the house's green (tailwind.config.ts brand.green), FAILS_MARK in its red (brand.red). No intro, no sub-labels, no
 * notes. The shell's own component: no registry row.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useBalanceSheetsRead } from '@/components/home/HomeBalanceSheets';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import {
  BalanceSheetCardError, CHECKS_TITLE, FAILS_MARK, HOLDS_MARK, balanceSheetDaysOf, checkDaysOf, oneTruthOf,
  type BalanceSheetRead, type TruthLine,
} from '@/lib/home/balanceSheetCard';
import { homeDatePairOf, homeDatesOf, type HomeDates } from '@/lib/home/homeDates';
import { statementFailedWords } from '@/lib/home/statementCard';
import { localToday } from '@/lib/localToday';
import { LEDGER_LOADING_WORDS } from '@/lib/operations/ledger';

/** What the checks' one read came to: their dates refused (nothing read, the rule's words), still reading, failed in words, or their lines. */
export type ChecksState =
  | { readonly kind: 'refused'; readonly words: readonly string[] }
  | { readonly kind: 'reading' }
  | { readonly kind: 'failed'; readonly words: readonly string[] }
  | { readonly kind: 'ok'; readonly lines: readonly TruthLine[] };

/** A failed read in words — the statement card's own box (HomeStatementCard.tsx REFUSED). */
const REFUSED = 'mt-3 text-xs px-3 py-2 rounded border bg-red-50 border-red-200 text-red-800';

/** The section, drawn: the title, then one card — its lines, each with its mark, or that state's words. Pure: no state, no read. */
export function ChecksView({ state }: { state: ChecksState }) {
  return (
    <section aria-label={CHECKS_TITLE} data-home-checks data-checks-state={state.kind}>
      <h2 className="ts-post-section__title">{CHECKS_TITLE}</h2>
      <div className="ts-live">
        <div className="ts-post-costs">
          <div className="ts-post-card ts-post-card--stack">
            {state.kind === 'ok' && state.lines.map((line, i) => (
              <p key={`${i} ${line.words}`} className="ts-post-card__text" data-check={line.holds ? 'holds' : 'fails'}>
                <span className={line.holds ? 'text-brand-green' : 'text-brand-red'}>{line.holds ? HOLDS_MARK : FAILS_MARK}</span> {line.words}
              </p>
            ))}
            {state.kind === 'reading' && <div className="mt-3 text-xs text-text-muted" data-checks-reading>{LEDGER_LOADING_WORDS}</div>}
            {(state.kind === 'refused' || state.kind === 'failed') && state.words.map((words) => <div key={words} className={REFUSED} data-checks-failed>{words}</div>)}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * What the checks' read came to, for the page's dates and today: refused dates read nothing and are said in the rule's own
 * words; until the read has answered under its days the section is reading; a failed read, in its own words; otherwise the
 * leaf's lines — an answer the leaf refuses by name (BalanceSheetCardError) is said in those words, never drawn.
 */
export function checksStateOf(dates: HomeDates, today: string, read: Read<BalanceSheetRead> | null): ChecksState {
  const span = dates.read;
  if (span === null) return { kind: 'refused', words: dates.refusals };
  if (read === null) return { kind: 'reading' };
  if (!read.ok) return { kind: 'failed', words: [read.words] };
  try {
    return { kind: 'ok', lines: oneTruthOf(read.value, balanceSheetDaysOf(span, today), today) };
  } catch (error) {
    if (error instanceof BalanceSheetCardError) return { kind: 'failed', words: [statementFailedWords(error.message)] };
    throw error;
  }
}

export default function HomeChecks() {
  const search = useSearchParams();
  const [today, setToday] = useState<string | null>(null);

  // The browser's today, read on mount — never during the server render (the statement card's own rule, HomeStatementCard.tsx).
  useEffect(() => {
    setToday(localToday());
  }, []);

  // The page's one pair, as the address holds it — the Dates bar writes it (HomeDatesBar.tsx); the section keeps no copy and writes nothing.
  const dates = today === null ? null : homeDatesOf(homeDatePairOf(search), today);
  const span = dates === null ? null : dates.read;
  // One read — the books through the two days, and today when it is not one of them.
  const read = useBalanceSheetsRead(today === null || span === null ? null : checkDaysOf(balanceSheetDaysOf(span, today), today));

  // Nothing is drawn before the day is known: the server render does not guess the browser's today.
  if (today === null || dates === null) return null;
  return <ChecksView state={checksStateOf(dates, today, read)} />;
}
