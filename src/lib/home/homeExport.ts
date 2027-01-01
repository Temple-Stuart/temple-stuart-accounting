/**
 * homeExport — THE STATEMENTS AS A FILE, PURE (DASH-08, 2027-01-01). /home's card of statements (src/components/home/HomeReport.tsx) hands every
 * statement of every book to the panel its band's Export button opens, and the panel saves them as one CSV. This file writes that text, names it,
 * and holds the panel's words. NO FIGURE IS WORKED HERE: each is a row's own, in cents, as homeReport.ts came to it.
 *
 * THE ROWS (exportCsvOf): the books in the card's order, the statements of each in theirs, and the rows of each in its own — a group with every
 * line it opens into after it, open on the screen or not. A row says whose it is, which statement, which group, which account and what kind of
 * row, then the dates that were picked and the day the books were read through; then a figure for each month the dates touch, and one for
 * each place. The places of the three statements are not one list, so a column says both things that can stand in it, and a place a
 * statement does not have is empty.
 *
 * WHAT IS NOT KNOWN IS AN EMPTY FIELD, never nothing in cents. A statement that is words alone is one row that says them, and one that was not read
 * is one row that says why: nothing is left out without a word. One that is STILL BEING READ cannot be handed over (TakenStatement).
 *
 * THE MONTHS ARE THE DATES' OWN. A statement by month that holds another number of them is refused by name: its figures would stand under
 * months they are not of. One that holds none — dates wholly ahead, over which a balance sheet has no month — leaves them empty.
 *
 * THE BYTES are the tables' own (src/lib/table/csv.ts), with the mark of UTF-8 before them: Excel reads a file as UTF-8 only when it finds
 * that mark, and a name can hold a character that is not plain English. The tables' files have none, and are what they were.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React. Every refusal is a HomeReportError with its code. No currency is typed here.
 */
import type { CardState } from '@/components/home/HomeStatementCard';
import { FUNCTIONAL_CURRENCY } from '@/lib/books/functionalCurrency';
import type { IsoDay } from '@/lib/budget/report';
import { HomeReportError, REPORT_STATEMENTS, type Report, type ReportLine, type ReportPlace, type ReportRow, type ReportStatement } from '@/lib/home/homeReport';
import { MONTH_NAMES, NOTE_JOIN } from '@/lib/home/monthCards';
import { csvMoney, csvText } from '@/lib/table/csv';

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** The band's button, and the panel it opens. */
export const EXPORT_WORDS = 'Export';
export const EXPORT_TITLE = 'Export report';
/** What is taken; what the file does with amounts that are hidden; and, while they are, what the print view does. */
export const EXPORT_TAKES_WORDS = 'Each book’s income statement, balance sheet and cash flow.';
export const FILE_AMOUNTS_WORDS = 'The file will include all amounts, even when they’re hidden on screen.';
export const PRINT_AMOUNTS_WORDS = 'Print view keeps them hidden.';
/** The two ways. */
export const DOWNLOAD_WORDS = 'Download CSV';
export const PRINT_WORDS = 'Print view';
/** A statement that was not read, by its name. */
export const notReadWords = (name: string): string => `${name} was not read. The file says so in its place.`;

/** Each statement's title by its key: the card's own, one list for the card, the file and the printed pages. */
export const STATEMENT_TITLES = Object.fromEntries(REPORT_STATEMENTS.map(({ key, title }) => [key, title])) as Readonly<Record<ReportStatement, string>>;
/** A statement's name away from the card: the book's word, then its title. */
export const statementNameOf = (word: string, key: ReportStatement): string => `${word}${NOTE_JOIN}${STATEMENT_TITLES[key]}`;

// ── WHAT IS TAKEN ───────────────────────────────────────────────────────────

/** The dates of the statements: the two that were picked, the day the books were read through, and the calendar months they touch, 'YYYY-MM' — none when they stand inside one. */
export interface ReportDates {
  readonly from: IsoDay;
  readonly to: IsoDay;
  readonly through: IsoDay;
  readonly months: readonly string[];
}

/** A statement as it is taken: what it says, or the words of why it was not read — never one that is still being read. */
export type TakenStatement = Exclude<CardState<Report>, { readonly kind: 'reading' }>;

/** A book as it is taken: its word, and its three statements. */
export interface TakenBook {
  readonly word: string;
  readonly statements: Readonly<Record<ReportStatement, TakenStatement>>;
}

// ── THE FILE ────────────────────────────────────────────────────────────────

/** The mark of UTF-8, before the first byte of the text. */
const UTF8_MARK = '\uFEFF';
/** The heads over what a row is, and what it is of. */
const ROW_HEADS = ['Book', 'Statement', 'Group', 'Account', 'Row type', 'From', 'To', 'Books through'] as const;
/** The three places in their order, each under a head that holds for every statement: a plan stands where an opening figure does, and a variance where a change does. */
const PLACE_HEADS: readonly { readonly kind: ReportPlace['kind']; readonly head: string }[] = [
  { kind: 'plan', head: 'Budget or opening' },
  { kind: 'main', head: 'Actual or closing' },
  { kind: 'apart', head: 'Favorable variance or change' },
];
/** What kind of row it is, in a word: the statement's own three, a line of a group, and the two rows that stand for a whole statement. */
const ROW_WORDS: Readonly<Record<ReportRow['kind'], string>> = { group: 'Group', total: 'Total', final: 'Result' };
const LINE_ROW_WORDS = 'Account';
const NOTE_ROW_WORDS = 'Note';
const NOT_READ_ROW_WORDS = 'Not read';

/** A month as the head of its figures: its three letters and its year. */
const monthHeadOf = (month: string): string => `${MONTH_NAMES[Number(month.slice(5, 7)) - 1].slice(0, 3)} ${month.slice(0, 4)}`;

/** THE WHOLE FILE: the heads, then every row of every statement of every book. */
export function exportCsvOf(books: readonly TakenBook[], { from, to, through, months }: ReportDates): string {
  const figureHeads = [...months.map(monthHeadOf), ...PLACE_HEADS.map(({ head }) => head)].map((head) => `${head} ${FUNCTIONAL_CURRENCY}`);
  const noFigures = figureHeads.map(() => '');

  const rows = books.flatMap(({ word, statements }) => REPORT_STATEMENTS.flatMap(({ key }) => {
    const rowOf = (group: string, account: string, kind: string, figures: readonly string[]): readonly string[] =>
      [word, STATEMENT_TITLES[key], group, account, kind, from, to, through, ...figures];
    const statement = statements[key];
    if (statement.kind === 'failed') return [rowOf('', statement.words.join(' '), NOT_READ_ROW_WORDS, noFigures)];
    const report = statement.value;
    if (report.nothing !== null) return [rowOf('', report.nothing, NOTE_ROW_WORDS, noFigures)];

    const byMonth = report.months.length > 0;
    if (byMonth && report.months.length !== months.length) {
      throw new HomeReportError('no-figure', `${statementNameOf(word, key)} holds ${report.months.length} months, and its dates touch ${months.length}`);
    }
    const figuresOf = (line: ReportLine): readonly string[] => [
      ...months.map((_, at) => (byMonth ? csvMoney(line.months[at].cents) : '')),
      ...PLACE_HEADS.map(({ kind }) => {
        const at = report.places.findIndex((place) => place.kind === kind);
        return at === -1 ? '' : csvMoney(line.places[at].cents);
      }),
    ];
    return report.rows.flatMap((row) => [
      row.kind === 'group' ? rowOf(row.name, '', ROW_WORDS.group, figuresOf(row)) : rowOf('', row.name, ROW_WORDS[row.kind], figuresOf(row)),
      ...row.lines.map((line) => rowOf(row.name, line.name, LINE_ROW_WORDS, figuresOf(line))),
    ]);
  }));
  return `${UTF8_MARK}${csvText([...ROW_HEADS, ...figureHeads], rows)}`;
}

/** The file's name, by the dates that were picked. */
export const exportFileName = ({ from, to }: ReportDates): string => `financial-statements-${from}-to-${to}.csv`;
