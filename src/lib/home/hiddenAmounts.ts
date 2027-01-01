/**
 * hiddenAmounts — THE PAGE WITH NO AMOUNT IN IT, PURE (DASH-08, 2027-01-01). A reader of /home can hide its amounts (src/components/home/homePicks.ts
 * useAmounts): each of them is then drawn as four dots, and the names, the dates and the counts beside them stay. This file takes what the
 * page holds — a number of its top, a pick of its ring, a statement, a line, an entry — to the very same shape with no amount in it, so the
 * components draw the one as they draw the other (HomeTop.tsx, HomeReport.tsx).
 *
 * AN AMOUNT IN WORDS (hiddenIn) is one as the books' formatter writes it (functionalCurrency.ts functionalMoneyWords), a plus or a minus before
 * it or neither: the sign goes with it. Everything else in the words stays, so a sentence with an amount in it is still the sentence. A figure
 * of another kind — a count, a day, a number with no currency on it — is no amount.
 *
 * WHAT GOES WITH THE AMOUNTS is what would say them another way: a share, the way a figure leans, a small line, the arcs of the ring. What is
 * NOT KNOWN stays the long dash: hiding it would say that there is a figure.
 *
 * WHAT A LINE OPENS ON IS AS IT WAS: it is asked for, and held to its figure, by its own row. What comes back is hidden as it is drawn.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React. It works no figure and types no currency.
 */
import type { CardState } from '@/components/home/HomeStatementCard';
import type { Report, ReportFigure, ReportLine } from '@/lib/home/homeReport';
import type { LineEntry } from '@/lib/home/homeStatements';
import type { Spending, TopCard } from '@/lib/home/homeTop';

/** What stands in an amount's place. */
export const HIDDEN_WORDS = '••••';
/** The one button that turns them: what it does, while they are shown and while they are hidden. */
export const HIDE_AMOUNTS_WORDS = 'Hide amounts';
export const SHOW_AMOUNTS_WORDS = 'Show amounts';

/** An amount as functionalMoneyWords writes one: its sign, its currency's, its digits in threes and its two decimals. */
const AMOUNT = /[-+]?\p{Sc}\d{1,3}(?:,\d{3})*\.\d{2}(?!\d)/gu;

/** Some words with no amount in them. */
export const hiddenIn = (words: string): string => words.replace(AMOUNT, HIDDEN_WORDS);

/** A card's state with no amount in it: what was read through its own way of hiding, and a failure's words. */
export function hiddenStateOf<T>(state: CardState<T>, hide: (value: T) => T): CardState<T> {
  switch (state.kind) {
    case 'reading':
      return state;
    case 'failed':
      return { kind: 'failed', words: state.words.map(hiddenIn) };
    case 'ok':
      return { kind: 'ok', value: hide(state.value) };
  }
}

/** A number of the page's top: its figure is a share, so it goes whole. */
export const hiddenCardOf = ({ value, under }: TopCard): TopCard => ({
  value: hiddenIn(value),
  under: {
    figure: under.figure === null ? null : HIDDEN_WORDS,
    lean: null,
    words: hiddenIn(under.words),
    ...(under.why === undefined ? {} : { why: hiddenIn(under.why) }),
  },
  line: [],
});

/** What was spent, of one pick: a part that comes to nothing has no arc (homeTop.ts ringArcsOf). */
export const hiddenSpendingOf = (spending: Spending): Spending => ({
  ...spending,
  parts: spending.parts.map((part) => ({ ...part, cents: 0, amount: hiddenIn(part.amount), share: HIDDEN_WORDS })),
  accounts: spending.accounts.map((account) => ({ ...account, amount: hiddenIn(account.amount) })),
  total: hiddenIn(spending.total),
});

const hiddenFigureOf = ({ text }: ReportFigure): ReportFigure => ({ cents: null, text: hiddenIn(text), lean: null });

/** A line of a statement. */
export const hiddenLineOf = (line: ReportLine): ReportLine => ({ ...line, months: line.months.map(hiddenFigureOf), places: line.places.map(hiddenFigureOf), trend: [] });

/** A statement: each of its rows with the lines it opens into — or its words, when it is words alone. */
export const hiddenReportOf = (report: Report): Report =>
  (report.nothing !== null ? { nothing: hiddenIn(report.nothing) } : { ...report, rows: report.rows.map((row) => ({ ...row, ...hiddenLineOf(row), lines: row.lines.map(hiddenLineOf) })) });

/** An entry behind a line: its own words can hold an amount too. */
export const hiddenEntryOf = (entry: LineEntry): LineEntry => ({ ...entry, description: hiddenIn(entry.description), amount: { cents: null, text: hiddenIn(entry.amount.text) } });
