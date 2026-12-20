'use client';

/**
 * HomeChecks — ONE TRUTH: THE PAGE CHECKS ITSELF (WORTH-01, Alex, 2026-12-20; STATEMENTS-02, Alex, 2026-12-20): one pure
 * view the one statements component draws (HomeStatements.tsx), last on /home, under the Personal section. It reads
 * nothing: its lines are the leaves' — first the four ties (src/lib/home/homeStatements.ts fourTiesOf: cash flow ↔ balance
 * sheet, each P&L ↔ its balance sheet, the LLC's draws ↔ yours), then WORTH-01's (src/lib/home/balanceSheetCard.ts
 * oneTruthOf: books against the bank, the bank accounts not tied, below zero, own − owe = equity). Until STATEMENTS-02 this
 * file held its own boundary on /home and read the books through the balance sheets' hook (useBalanceSheetsRead); the one
 * component holds that read now — one read for the cards and One truth.
 *
 * THE LINES, drawn in the statement cards' classes: the title, then one card of lines, each with its mark — HOLDS_MARK in
 * the house's green (tailwind.config.ts brand.green), FAILS_MARK in its red (brand.red). Reading or failed: the statement
 * cards' words (CardWords) — never a check drawn over a guessed figure. No intro, no sub-labels, no notes. The shell's own
 * component: no registry row.
 */
import { CardWords, type CardState } from '@/components/home/HomeStatementCard';
import { CHECKS_TITLE, FAILS_MARK, HOLDS_MARK, type TruthLine } from '@/lib/home/balanceSheetCard';

/** One truth, drawn: the title, then one card — its lines, each with its mark, or its state's words. Pure: no state, no read. */
export function ChecksView({ state }: { state: CardState<readonly TruthLine[]> }) {
  return (
    <section aria-label={CHECKS_TITLE} data-home-checks data-checks-state={state.kind}>
      <h2 className="ts-post-section__title">{CHECKS_TITLE}</h2>
      <div className="ts-post-costs">
        <div className="ts-post-card ts-post-card--stack">
          {state.kind !== 'ok' && <CardWords state={state} card="checks" />}
          {state.kind === 'ok' && state.value.map((line, i) => (
            <p key={`${i} ${line.words}`} className="ts-post-card__text" data-check={line.holds ? 'holds' : 'fails'}>
              <span className={line.holds ? 'text-brand-green' : 'text-brand-red'}>{line.holds ? HOLDS_MARK : FAILS_MARK}</span> {line.words}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
