'use client';

/**
 * LineEntries — THE ENTRIES THAT MAKE AN INCOME STATEMENT LINE'S ACTUAL (LINEDRILL-01, Alex, 2026-12-22). A line of the
 * income statement card (HomeStatementCard.tsx PnlLine) that carries books lines, on a statement that holds a span, mounts
 * this under itself when it is opened: it asks the statements' reader (statementReads.ts readStatementEntries — GET
 * /api/statement/entries) once for each book behind the line, holds the answers with the line and the span they answered —
 * handed back only under them — and draws them through the leaf (homeStatements.ts lineEntriesOf): the entries in day
 * order, or the tie's words when their sum is not the line's Actual. The cards' file makes no read; this file makes the
 * line's.
 *
 * LineEntriesView is pure, drawn from a state: reading — LEDGER_LOADING_WORDS on the card's reading line; failed — the
 * card's red box in the reader's words; refused — the red box in the tie's words; ok — a row per entry, on the
 * card's own row and columns (.ts-live-ledger__row, PNL_COLUMNS): in the name cell the day by dayWords (mono, 11px, the
 * muted ink, regular weight — LINEDRILL-01b, 2026-12-22), then the description (13px, regular weight), the cell set in 16px more than its line's; nothing under
 * Budget; the amount under Actual in the Actual's own ink, medium weight; nothing under vs Budget. The card's classes and
 * utilities only — no rule of its own in globals.css. The shell's own component, as the card is: no registry row.
 *
 * DASH-04 (2026-12-27): under a statement that holds months an entry stands on the statement's one sheet — its row types no
 * columns, its name cell runs across the months to the Budget's column, and nothing under Budget, its amount under Actual and
 * nothing under Variance each stand in their own column of the sheet (HomeStatementCard.tsx pnlPlaceColumn). The view is told
 * how many months its line holds; with none an entry is drawn as it was. The reading line and the red box are as they were.
 * DASH-07 (2027-01-01): the rows of this file are drawn by nothing, until a step of its own takes them out; lineEntriesStateOf is HomeReport.tsx's too.
 */
import { useEffect, useState } from 'react';
import { PNL_COLUMNS, READING, REFUSED, pnlPlaceColumn } from '@/components/home/HomeStatementCard';
import { readStatementEntries } from '@/components/home/statementReads';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import { dayWords } from '@/lib/experienceWords';
import { lineEntriesOf, type BooksLine, type BooksSpan, type LineEntry, type PnlRow, type StatementEntriesRead } from '@/lib/home/homeStatements';
import { STATEMENT_HEADS } from '@/lib/home/statementCard';
import { LEDGER_LOADING_WORDS } from '@/lib/operations/ledger';

/** What a line's entries came to: still reading, a read that failed (in its words), the tie broken (in its words), or the entries to draw. */
export type LineEntriesState =
  | { readonly kind: 'reading' }
  | { readonly kind: 'failed'; readonly words: string }
  | { readonly kind: 'refused'; readonly words: string }
  | { readonly kind: 'ok'; readonly entries: readonly LineEntry[] };

/** The reads of a line's books → what it draws: the first read that failed, in its words; else the leaf's entries, or the tie's words. */
export function lineEntriesStateOf(row: PnlRow, reads: readonly Read<StatementEntriesRead>[]): LineEntriesState {
  const answers: StatementEntriesRead[] = [];
  for (const read of reads) {
    if (!read.ok) return { kind: 'failed', words: read.words };
    answers.push(read.value);
  }
  const drawn = lineEntriesOf(row.actual, answers);
  return drawn.ok ? { kind: 'ok', entries: drawn.entries } : { kind: 'refused', words: drawn.words };
}

/** One entry on the card's own row: the day and the description in the name cell, set in; its amount under Actual; nothing under Budget or vs Budget. DASH-04 (2026-12-27): on a sheet of `months` months, the name cell across them and each of the three in its own column. */
function EntryRow({ entry, inner, months }: { entry: LineEntry; inner: boolean; months: number }) {
  const column = (place: 1 | 2 | 3) => (months === 0 ? undefined : { gridColumn: pnlPlaceColumn(months, place) });
  return (
    <div className="ts-live-ledger__row" style={months === 0 ? PNL_COLUMNS : undefined} data-line-entry>
      <p className={inner ? 'ts-live-ledger__type pl-8' : 'ts-live-ledger__type pl-4'} style={months === 0 ? undefined : { gridColumn: `1 / ${pnlPlaceColumn(months, 1)}` }} data-entry-cell="name">
        <span className="mr-2 font-mono text-[11px] font-normal text-fs-ink-muted">{dayWords(entry.day)}</span>
        <span className="text-[13px] font-normal">{entry.description}</span>
      </p>
      <p className="ts-live-ledger__amount ts-live-ledger__amount--budget" style={column(1)} data-entry-cell="budget" />
      <p className="ts-live-ledger__amount ts-live-ledger__amount--actual" style={column(2)} aria-label={`${STATEMENT_HEADS.actual} ${entry.amount.text}`} data-entry-cell="actual">
        <span className="font-medium">{entry.amount.text}</span>
      </p>
      <p className="ts-live-ledger__amount" style={column(3)} data-entry-cell="versus" />
    </div>
  );
}

/** A line's entries, drawn from their state — `inner` when the line is an account drawn under a cost group or a Trading book; `months` how many its statement holds (DASH-04, 2026-12-27). Pure. */
export function LineEntriesView({ state, inner, months }: { state: LineEntriesState; inner: boolean; months: number }) {
  if (state.kind === 'reading') return <div className={READING} data-line-entries="reading">{LEDGER_LOADING_WORDS}</div>;
  if (state.kind === 'failed' || state.kind === 'refused') return <div className={REFUSED} data-line-entries={state.kind}>{state.words}</div>;
  return <>{state.entries.map((entry) => <EntryRow key={entry.key} entry={entry} inner={inner} months={months} />)}</>;
}

/** What a line asks: its key, the span and each book behind it — held as text, so an answer is handed back only under the very ask it answered. */
interface Ask {
  readonly key: string;
  readonly from: string;
  readonly through: string;
  readonly books: readonly BooksLine[];
}

/** The entries behind a line: asked once for each of its books when mounted, held with the line and the span they answered. */
export function LineEntries({ row, span, inner }: { row: PnlRow; span: BooksSpan; inner: boolean }) {
  const asked = JSON.stringify({ key: row.key, from: span.from, through: span.through, books: row.books } satisfies Ask);
  const [held, setHeld] = useState<{ readonly asked: string; readonly reads: readonly Read<StatementEntriesRead>[] } | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const ask = JSON.parse(asked) as Ask;
      const reads = await Promise.all(ask.books.map((b) => readStatementEntries(b.book, b.code, ask.from, ask.through)));
      if (live) setHeld({ asked, reads });
    })();
    return () => { live = false; };
  }, [asked]);

  return <LineEntriesView state={held !== null && held.asked === asked ? lineEntriesStateOf(row, held.reads) : { kind: 'reading' }} inner={inner} months={row.months.length} />;
}
