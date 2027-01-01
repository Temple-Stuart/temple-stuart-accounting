'use client';

/**
 * HomeReport — THE DASHBOARD'S ONE CARD OF FINANCIAL STATEMENTS (DASH-07, 2027-01-01): whose books, which of their three statements, and
 * the dates as a whole or a column for each of their months. Each group folds its accounts away until it is opened, and an income
 * statement's account opens its entries, in a panel beside the page. HomeStatements.tsx mounts this under the page's top and hands it every
 * statement it has worked. Until this step each book had a card of its own, one under the other.
 *
 * THE BOOKS (reportBooksOf, pure) are Personal, each Business book, then Trading, each with its three statements as rows
 * (src/lib/home/homeReport.ts, which every figure and every word here is from). EACH OF THEM WAITS FOR ITS OWN READS AND NO OTHER: an
 * income statement for the page's own of those books; a balance sheet for the balance sheets' cards; a cash flow for the span statements,
 * the balance sheets being read already — and never for the month-ends. So one still being read, or not read, leaves the others standing.
 * A leaf's refusal is said in words in the statement it stops; any other error is the code's own, and is thrown.
 *   With no Business book its button stays, and its statements say there is none; with no Trading book the same, save an income statement
 *   that holds the trading costs the Personal book paid: money that was spent is drawn. The first Business book is picked by one key
 *   whatever its id, so its button can be pressed before the books are known.
 *
 * WHAT IS PICKED is React's state alone: no storage, no address. The card stands while new dates are read and when they were not, and its
 * picks stand with it. Another book, or another statement, shuts the groups and the panel; the view is kept. By month is offered for dates
 * that touch two calendar months or more, and dates inside one are drawn as a whole whatever was picked before. A book that was picked and
 * is among the books no longer is said to be gone: another's figures never stand in its place.
 *
 * A LINE'S PANEL asks for its entries when it opens and not before: one question for each of the line's books (statementReads.ts
 * readStatementEntries), held with what was asked as one text and handed back only under it. They are drawn only when they add to the
 * line (LineEntries.tsx lineEntriesStateOf).
 *
 * The look is the frame's stylesheet (src/components/shell/frame.css): no color and no size is typed here. The shell's own component: no
 * registry row.
 */
import { Fragment, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, Rows3, Search } from 'lucide-react';
import type { CardState } from '@/components/home/HomeStatementCard';
import { lineEntriesStateOf, type LineEntriesState } from '@/components/home/LineEntries';
import { readStatementEntries } from '@/components/home/statementReads';
import FrameDialog from '@/components/shell/FrameDialog';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import {
  BalanceSheetCardError, PERSONAL_CARD_KEY,
  type BalanceSheetCard, type BalanceSheetCards, type BalanceSheetDays, type BalanceSheetMonthCard, type BalanceSheetMonthCards, type BalanceSheetRead, type MonthColumn,
} from '@/lib/home/balanceSheetCard';
import { cashActivitiesOf } from '@/lib/home/cashActivities';
import {
  BOOK_GONE_WORDS, BOOK_PICK_WORDS, COLLAPSE_ALL_WORDS, ENTRIES_TITLE, EXPAND_ALL_WORDS, FIRST_ENTRIES, HomeReportError, MORE_ENTRIES, NO_BUSINESS_BOOK_WORDS, NO_ENTRIES_WORDS,
  NO_TRADING_BOOK_WORDS, REPORT_CURRENCY_WORDS, REPORT_STATEMENTS, REPORT_TITLE, REPORT_VIEWS, REPORT_VIEW_KEYS, SEARCH_ENTRIES_WORDS, SHOW_MORE_WORDS, STATEMENT_PICK_WORDS,
  TREND_HEAD_WORDS, TREND_LINE, VIEW_PICK_WORDS, balanceReportOf, cashReportOf, companyIncomeOf, entriesFoundOf, lineSpanWords, trendPathOf, yourIncomesOf,
  type Report, type ReportAsk, type ReportBook, type ReportLine, type ReportPlace, type ReportStatement, type ReportView,
} from '@/lib/home/homeReport';
import {
  HomeStatementsError, PERSONAL_FLOW_KEY, TRADING_FLOW_KEY,
  type BookRef, type BooksLine, type ProfitAndLoss, type SpanStatementsRead, type StatementEntriesRead,
} from '@/lib/home/homeStatements';
import { ACCOUNT_HEAD_WORDS, statementFailedWords } from '@/lib/home/statementCard';
import { BOOK_WORDS, LEDGER_LOADING_WORDS } from '@/lib/operations/ledger';
import { dayWords } from '@/lib/operations/work';

// ── THE BOOKS ───────────────────────────────────────────────────────────────

/** One of the card's books: its key, the word on its button, and its three statements — each still read, not read, or its rows. */
export interface ReportBookState {
  readonly key: string;
  readonly word: string;
  readonly statements: Readonly<Record<ReportStatement, CardState<Report>>>;
}

/** What the card draws: its books, in their order, and whether the dates are drawn by month too. */
export interface ReportBooks {
  readonly books: readonly ReportBookState[];
  readonly byMonth: boolean;
}

/** The balance sheets' cards: of the two days, or by month. */
type SheetCards = BalanceSheetCards | BalanceSheetMonthCards;
type SheetCard = BalanceSheetCard | BalanceSheetMonthCard;

/** What the page has worked and read, as the books are made from it. A read is null until it has answered. */
export interface ReportReads {
  readonly books: readonly BookRef[];
  /** Each Business book's income statement, in the books' order, and yours: the ones the page's sections hold. */
  readonly companies: readonly { readonly book: BookRef; readonly income: CardState<ProfitAndLoss> }[];
  readonly yours: CardState<ProfitAndLoss>;
  /** By month when `columns` holds months. */
  readonly cards: Read<SheetCards> | null;
  /** The span statements — null inside the read when the dates hold no books day. */
  readonly span: Read<SpanStatementsRead | null> | null;
  readonly sheets: BalanceSheetRead;
  readonly days: BalanceSheetDays;
  /** The dates' month columns — null when the page is asked for no month, or the dates hold no books day. */
  readonly columns: readonly MonthColumn[] | null;
}

/** The first Business book's key, and the one its button wears while there is none, or none is known. */
const BUSINESS_KEY = 'business' satisfies ReportBook;
/** The buttons while no book is known: one for each kind. */
const BOOKS_UNREAD: readonly Pick<ReportBookState, 'key' | 'word'>[] = [
  { key: PERSONAL_FLOW_KEY, word: BOOK_WORDS.personal },
  { key: BUSINESS_KEY, word: BOOK_WORDS.sole_prop },
  { key: TRADING_FLOW_KEY, word: BOOK_WORDS.trading },
];

/** A leaf's work, or its refusal said in words — any other error is the code's own, and is thrown. */
function refusedOf<T>(work: () => T): Read<T> {
  try {
    return { ok: true, value: work() };
  } catch (error) {
    if (error instanceof HomeReportError || error instanceof HomeStatementsError || error instanceof BalanceSheetCardError) return { ok: false, words: statementFailedWords(error.message) };
    throw error;
  }
}

/** A read as the card draws it: still being read until it has answered. */
const stateOf = <T,>(read: Read<T> | null): CardState<T> => (read === null ? { kind: 'reading' } : read.ok ? { kind: 'ok', value: read.value } : { kind: 'failed', words: [read.words] });
/** Something worked from another state's value: it reads while that reads, and fails in that one's words. */
const over = <A, B>(state: CardState<A>, work: (value: A) => B): CardState<B> => (state.kind === 'ok' ? stateOf(refusedOf(() => work(state.value))) : state);
/** A statement that is words alone. */
const saidOf = (nothing: string): CardState<Report> => ({ kind: 'ok', value: { nothing } });
/** Whether a statement holds a line at all. */
const holdsLines = (report: Report): boolean => report.nothing === null && report.rows.some(({ lines }) => lines.length > 0);

/** THE CARD'S BOOKS, from what the page has worked and read. */
export function reportBooksOf({ books, companies, yours, cards, span, sheets, days, columns }: ReportReads): readonly ReportBookState[] {
  const trading = books.some((book) => book.type === 'trading');
  const halves = over(yours, yourIncomesOf);

  const balanceOf = (kind: ReportBook, cardOf: (held: SheetCards) => SheetCard): CardState<Report> =>
    over(stateOf(cards), (held) => balanceReportOf(kind, cardOf(held), days, columns));
  const keyed = (key: string) => (held: SheetCards): SheetCard => {
    const card = held.cards.find((one) => one.key === key);
    if (card === undefined) throw new HomeReportError('no-row', `the balance sheets hold no card for ${JSON.stringify(key)}`);
    return card;
  };
  const cashOf = (kind: ReportBook, key: string): CardState<Report> =>
    over(stateOf(span), (read) => cashReportOf(kind, cashActivitiesOf({ key, books, read, sheets, days }), columns));

  const noCompany = saidOf(NO_BUSINESS_BOOK_WORDS);
  const noTrading = saidOf(NO_TRADING_BOOK_WORDS);
  return [
    {
      key: PERSONAL_FLOW_KEY,
      word: BOOK_WORDS.personal,
      statements: { income: over(halves, ({ personal }) => personal), balance: balanceOf('personal', keyed(PERSONAL_CARD_KEY)), cash: cashOf('personal', PERSONAL_FLOW_KEY) },
    },
    ...(companies.length === 0 ? [{ key: BUSINESS_KEY, word: BOOK_WORDS.sole_prop, statements: { income: noCompany, balance: noCompany, cash: noCompany } }] : []),
    ...companies.map(({ book, income }, i): ReportBookState => ({
      key: i === 0 ? BUSINESS_KEY : book.id,
      word: companies.length === 1 ? BOOK_WORDS.sole_prop : book.name,
      statements: { income: over(income, companyIncomeOf), balance: balanceOf('business', keyed(book.id)), cash: cashOf('business', book.id) },
    })),
    {
      key: TRADING_FLOW_KEY,
      word: BOOK_WORDS.trading,
      statements: {
        // With no Trading book, the trading costs the Personal book paid are still drawn.
        income: over(halves, (half) => (trading || holdsLines(half.trading) ? half.trading : { nothing: NO_TRADING_BOOK_WORDS })),
        balance: trading ? balanceOf('trading', (held) => held.trading) : noTrading,
        cash: trading ? cashOf('trading', TRADING_FLOW_KEY) : noTrading,
      },
    },
  ];
}

// ── THE TABLE ───────────────────────────────────────────────────────────────

/** A statement that holds rows. */
type ReportRows = Extract<Report, { readonly nothing: null }>;

/** What a row, a place and a leaning figure wear — each typed whole: the stylesheet's classes are read from the strings that hold them. */
const ROW_CLASSES = { group: 'fr-ledger__group', total: 'fr-ledger__total', final: 'fr-ledger__final' } as const;
const PLACE_CLASSES = { plan: 'fr-ledger__plan', main: 'fr-ledger__main', apart: 'fr-ledger__apart' } as const;
const LEANS = { up: 'fr-up', down: 'fr-down' } as const;

interface TableProps {
  readonly report: ReportRows;
  /** Whether the months stand in columns; as a whole, a row's months are its small line. */
  readonly byMonth: boolean;
  /** The groups that are open, by key. */
  readonly open: readonly string[];
  readonly onToggle: (group: string) => void;
  readonly onLine: (line: ReportLine) => void;
}

/** A row's small line. */
function Trend({ trend }: { readonly trend: readonly number[] }) {
  const path = trendPathOf(trend);
  if (path === null) return null;
  return <svg viewBox={`0 0 ${TREND_LINE.width} ${TREND_LINE.height}`} aria-hidden="true"><path d={path} fill="none" stroke="currentColor" strokeWidth={TREND_LINE.stroke} /></svg>;
}

/** The figures of a row: by month, one under each; as a whole, its small line when any row has one; then the places. Where the last of them has no room, the stylesheet shows its figure under the main one. */
function Figures({ line, places, byMonth, trends }: { readonly line: ReportLine; readonly places: readonly ReportPlace[]; readonly byMonth: boolean; readonly trends: boolean }) {
  const apart = places.findIndex(({ kind }) => kind === 'apart');
  return (
    <>
      {byMonth && line.months.map(({ text }, i) => <td key={i}>{text}</td>)}
      {trends && <td className="fr-ledger__trend"><Trend trend={line.trend} /></td>}
      {places.map(({ kind }, i) => {
        const { text, lean } = line.places[i];
        return (
          <td key={kind} className={lean === null ? PLACE_CLASSES[kind] : `${PLACE_CLASSES[kind]} ${LEANS[lean]}`}>
            {text}
            {kind === 'main' && apart !== -1 && line.places[apart].cents !== null && <small>{line.places[apart].text}</small>}
          </td>
        );
      })}
    </>
  );
}

/** The table: a group opens into its lines, and a line that has entries opens them. Pure: what is open is handed to it. */
function ReportTable({ report: { months, places, rows }, byMonth, open, onToggle, onLine }: TableProps) {
  const trends = !byMonth && rows.some(({ trend }) => trend.length > 1);
  const figures = { places, byMonth, trends };
  return (
    <div className="fr-report__scroll">
      <table className={byMonth ? 'fr-ledger fr-ledger--months' : 'fr-ledger'}>
        <thead>
          <tr>
            <th scope="col">{ACCOUNT_HEAD_WORDS}</th>
            {byMonth && months.map((head, i) => <th key={i} scope="col">{head}</th>)}
            {trends && <th scope="col" className="fr-ledger__trend">{TREND_HEAD_WORDS}</th>}
            {places.map(({ head, kind }) => <th key={kind} scope="col" className={PLACE_CLASSES[kind]}>{head}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const opens = row.lines.length > 0;
            const shown = opens && open.includes(row.key);
            return (
              <Fragment key={row.key}>
                <tr className={ROW_CLASSES[row.kind]} data-report-row={row.name}>
                  <th scope="row">{opens ? <button type="button" aria-expanded={shown} onClick={() => onToggle(row.key)}><ChevronRight aria-hidden="true" />{row.name}</button> : row.name}</th>
                  <Figures line={row} {...figures} />
                </tr>
                {shown && row.lines.map((line) => (
                  <tr key={line.key} className="fr-ledger__line" data-report-row={line.name}>
                    <th scope="row">{line.ask === null ? line.name : <button type="button" aria-haspopup="dialog" onClick={() => onLine(line)}>{line.name}<ChevronRight aria-hidden="true" /></button>}</th>
                    <Figures line={line} {...figures} />
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── A LINE'S PANEL ──────────────────────────────────────────────────────────

/** A line's entries, from what their read came to: the search over them, and as many as are shown. A new search starts again at the first ones. Exported for its own test. */
export function EntriesView({ state }: { readonly state: LineEntriesState }) {
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState<number>(FIRST_ENTRIES);
  if (state.kind === 'reading') return <p className="fr-none">{LEDGER_LOADING_WORDS}</p>;
  if (state.kind !== 'ok') return <p className="fr-none fr-down" role="alert">{state.words}</p>;
  const found = entriesFoundOf(state.entries, search);
  return (
    <>
      <label className="fr-search">
        <Search aria-hidden="true" />
        <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setShown(FIRST_ENTRIES); }} aria-label={SEARCH_ENTRIES_WORDS} placeholder={SEARCH_ENTRIES_WORDS} autoComplete="off" />
      </label>
      {found.length === 0 ? <p className="fr-none">{NO_ENTRIES_WORDS}</p> : (
        <ul>
          {found.slice(0, shown).map(({ key, description, day, amount }) => (
            <li key={key} className="fr-entry"><p>{description}<small>{dayWords(day)}</small></p><b>{amount.text}</b></li>
          ))}
        </ul>
      )}
      {found.length > shown && <button type="button" className="fr-btn fr-entry__more" onClick={() => setShown(shown + MORE_ENTRIES)}>{SHOW_MORE_WORDS}</button>}
    </>
  );
}

/** What a line is asked by, as one text: its days, and each of its books with its code there. */
interface Asked {
  readonly from: string;
  readonly through: string;
  readonly books: readonly BooksLine[];
}
const askedOf = ({ row, span }: ReportAsk): string => JSON.stringify({ from: span.from, through: span.through, books: row.books } satisfies Asked);

/** THE READ OF A LINE'S ENTRIES — asked when this is mounted, which is when the panel opens: one question for each of its books. */
function useEntriesRead(ask: ReportAsk): LineEntriesState {
  const asked = askedOf(ask);
  const [held, setHeld] = useState<{ readonly asked: string; readonly reads: readonly Read<StatementEntriesRead>[] } | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const { from, through, books } = JSON.parse(asked) as Asked;
      const reads = await Promise.all(books.map(({ book, code }) => readStatementEntries(book, code, from, through)));
      if (live) setHeld({ asked, reads });
    })();
    return () => { live = false; };
  }, [asked]);

  return held !== null && held.asked === asked ? lineEntriesStateOf(ask.row, held.reads) : { kind: 'reading' };
}

/** What a line's panel holds: its days, its three figures, and its entries. */
function LinePanel({ line, ask, places }: { readonly line: ReportLine; readonly ask: ReportAsk; readonly places: readonly ReportPlace[] }) {
  const entries = useEntriesRead(ask);
  return (
    <>
      <p className="fr-said">{lineSpanWords(ask.span)}</p>
      <dl className="fr-boxes">
        {places.map(({ head, kind }, i) => {
          const { text, lean } = line.places[i];
          return <div key={kind}><dt>{head}</dt><dd className={lean === null ? undefined : LEANS[lean]}>{text}</dd></div>;
        })}
      </dl>
      <h3 className="fr-entry__title">{ENTRIES_TITLE}</h3>
      <EntriesView state={entries} />
    </>
  );
}

// ── THE CARD ────────────────────────────────────────────────────────────────

/** The statement picked: of the books when they are read, and otherwise what the page's reads came to. */
function pickedOf(state: CardState<ReportBooks>, book: string, statement: ReportStatement): CardState<Report> {
  if (state.kind !== 'ok') return state;
  const held = state.value.books.find(({ key }) => key === book);
  return held === undefined ? saidOf(BOOK_GONE_WORDS) : held.statements[statement];
}

export default function HomeReport({ state }: { readonly state: CardState<ReportBooks> }) {
  const [book, setBook] = useState<string>(PERSONAL_FLOW_KEY);
  const [statement, setStatement] = useState<ReportStatement>('income');
  const [view, setView] = useState<ReportView>('summary');
  const [open, setOpen] = useState<readonly string[]>([]);
  const [line, setLine] = useState<string | null>(null);

  const picked = pickedOf(state, book, statement);
  const report = picked.kind === 'ok' && picked.value.nothing === null ? picked.value : null;
  // By month is offered while the books are read, and for dates that hold months; otherwise the dates are drawn as a whole.
  const offered = state.kind === 'reading' || (state.kind === 'ok' && state.value.byMonth);
  const drawn: ReportView = offered ? view : 'summary';
  const groups = report === null ? [] : report.rows.filter(({ lines }) => lines.length > 0).map(({ key }) => key);
  const allOpen = groups.every((key) => open.includes(key));
  // The line opened, among the rows drawn: a panel never outlives the statement its line stands in.
  const opened = report === null || line === null ? undefined : report.rows.flatMap(({ lines }) => lines).find(({ ask }) => ask !== null && askedOf(ask) === line);
  if (line !== null && opened === undefined) setLine(null);

  /** Another book or another statement: its groups are shut, and so is the panel. */
  const shut = (): void => { setOpen([]); setLine(null); };
  const turnBook = (key: string): void => { if (key !== book) { setBook(key); shut(); } };
  const turnStatement = (key: ReportStatement): void => { if (key !== statement) { setStatement(key); shut(); } };

  return (
    <section aria-label={REPORT_TITLE} className="fr-block fr-report" data-report={statement} data-report-book={book} data-report-view={drawn} data-report-state={picked.kind}>
      <div className="fr-report__head">
        <h2 className="fr-graph__title">{REPORT_TITLE}</h2>
        <div className="fr-switch" role="group" aria-label={BOOK_PICK_WORDS}>
          {(state.kind === 'ok' ? state.value.books : BOOKS_UNREAD).map(({ key, word }) => <button key={key} type="button" aria-pressed={key === book} onClick={() => turnBook(key)}>{word}</button>)}
        </div>
      </div>
      <div className="fr-report__tools">
        <div className="fr-tabs" role="group" aria-label={STATEMENT_PICK_WORDS}>
          {REPORT_STATEMENTS.map(({ key, title }) => <button key={key} type="button" aria-pressed={key === statement} onClick={() => turnStatement(key)}>{title}</button>)}
        </div>
        {offered && (
          <label className="fr-drop fr-drop--bare">
            <Rows3 aria-hidden="true" />
            <span>{REPORT_VIEWS[view]}</span>
            <ChevronDown aria-hidden="true" />
            <select aria-label={VIEW_PICK_WORDS} value={view} onChange={(event) => setView(event.target.value as ReportView)}>
              {REPORT_VIEW_KEYS.map((key) => <option key={key} value={key}>{REPORT_VIEWS[key]}</option>)}
            </select>
          </label>
        )}
      </div>
      {picked.kind === 'reading' && <p className="fr-none">{LEDGER_LOADING_WORDS}</p>}
      {picked.kind === 'failed' && picked.words.map((words, i) => <p key={i} className="fr-none fr-down" role="alert">{words}</p>)}
      {picked.kind === 'ok' && picked.value.nothing !== null && <p className="fr-none">{picked.value.nothing}</p>}
      {report !== null && (
        <>
          <ReportTable
            report={report}
            byMonth={drawn === 'months' && report.months.length > 0}
            open={open}
            onToggle={(key) => setOpen(open.includes(key) ? open.filter((one) => one !== key) : [...open, key])}
            onLine={({ ask }) => { if (ask !== null) setLine(askedOf(ask)); }}
          />
          <div className="fr-report__note">
            <p>{report.note} {REPORT_CURRENCY_WORDS}</p>
            {groups.length > 0 && <button type="button" onClick={() => setOpen(allOpen ? [] : groups)}>{allOpen ? COLLAPSE_ALL_WORDS : EXPAND_ALL_WORDS}</button>}
          </div>
        </>
      )}
      <FrameDialog name="line" title={opened === undefined ? ENTRIES_TITLE : opened.name} open={opened !== undefined} onClose={() => setLine(null)} side>
        {report !== null && opened !== undefined && opened.ask !== null && <LinePanel line={opened} ask={opened.ask} places={report.places} />}
      </FrameDialog>
    </section>
  );
}
