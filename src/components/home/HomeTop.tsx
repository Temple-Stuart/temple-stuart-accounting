'use client';

/**
 * HomeTop — THE TOP OF THE DASHBOARD (DASH-06, 2026-12-31): over the statements of /home, four numbers for its dates, then the
 * chart of net worth day by day (WorthChart.tsx) beside the ring of what was spent. HomeStatements.tsx mounts it and hands it the
 * statements it has worked, its dates, today, and the two of its own reads this needs. Every figure and word is a leaf's —
 * src/lib/home/homeTop.ts, src/lib/home/worthChart.ts.
 *
 * WHAT WAITS FOR WHAT (homeTopStateOf, pure). Each number, and each pick of the ring, waits for the income statements it is a row
 * of and for nothing else: Business for every company's, the others for yours — and Travel spend for the Time tab too, whose days
 * it is said over. The chart waits for the balance sheets and for what they moved by, day by day, and for no statement. So one
 * that is still being read, or could not be, leaves the others standing. Dates that hold no books day have no chart, and nothing
 * here waits for them: the statements read nothing over no day, and so do the numbers.
 *
 * ITS OWN TWO READS, each held with what it was asked and handed back only under it, as HomeStatements.tsx holds its own: new
 * dates are never handed an old answer.
 *   · THE MOVES (balanceSheetReads.ts readBalanceMoves), over the very span the statements are read over (statementsSpanOf).
 *   · THE TRADES (statementReads.ts readStatementEntries): the entries behind each line of your income statement that holds closed
 *     trades (tradesAskedOf) — known once that statement is worked out, one question a line of the books, and one that fails is
 *     the read's own failure: a win rate over some of the trades would be a wrong one.
 * With no books day neither is asked; with no such line the entries are not.
 *
 * WHAT CANNOT BE SAID IS NOT DRAWN AS A NUMBER: one still being read, and one that was not read, is the long dash, with words
 * under it — never nothing in cents. A leaf's refusal (HomeTopError, WorthChartError) is said in words where it stops; any other
 * error is the code's own, and is thrown. The look is the frame's stylesheet (src/components/shell/frame.css): no color and no
 * size is typed here.
 *
 * DASH-08 (2027-01-01): A PART OF THE RING OPENS. Its name is a button, as wide as its row, and a panel beside the page says what the part is made of: an account,
 * by the very panel a statement's line opens (HomeReport.tsx LinePanel), with its days, its plan, its actual and its entries; or the accounts
 * that were added up as one, each of which opens in its turn. Nothing is asked before an account is opened.
 * DASH-08 (2027-01-01): WITH ITS AMOUNTS HIDDEN (homePicks.ts useAmounts) the top is drawn from the same state with none in it (hiddenTopOf). With no arc to draw, the
 * ring is one quiet round; its names, its pick and its panels stay.
 */
import { useEffect, useState } from 'react';
import { BriefcaseBusiness, ChartCandlestick, ChevronDown, Plane, UserRound, type LucideIcon } from 'lucide-react';
import type { CardState } from '@/components/home/HomeStatementCard';
import type { HomeStatementsState } from '@/components/home/HomeStatements';
import { LinePanel } from '@/components/home/HomeReport';
import WorthChart from '@/components/home/WorthChart';
import { readBalanceMoves } from '@/components/home/balanceSheetReads';
import { useAmounts } from '@/components/home/homePicks';
import { readStatementEntries } from '@/components/home/statementReads';
import FrameDialog from '@/components/shell/FrameDialog';
import type { Read } from '@/components/workbench/operations/week/weekReads';
import type { IsoDay } from '@/lib/budget/report';
import { balanceSheetDaysOf, type BalanceSheetRead } from '@/lib/home/balanceSheetCard';
import type { CompareRead } from '@/lib/home/compareCards';
import { hiddenCardOf, hiddenSpendingOf, hiddenStateOf } from '@/lib/home/hiddenAmounts';
import { homePickSpanOf, type HomeSpan } from '@/lib/home/homeDates';
import { INCOME_PLACES, NO_ENTRIES_WORDS, accountLineOf } from '@/lib/home/homeReport';
import { statementsSpanOf, type BooksSpan, type ProfitAndLoss, type StatementEntriesRead } from '@/lib/home/homeStatements';
import {
  HomeTopError, NUMBER_NOT_READ_WORDS, OTHER_PART_WORDS, READING_BOOKS_WORDS, RING, RING_ROUND, TOP_CARDS, TOP_KEYS, TOP_LINE, TOP_NAME,
  businessCardOf, closedTradesOf, personalCardOf, ringArcsOf, spendingOf, spendingTitleOf, spentBehind, topLineOf, tradeLinesOf, tradingCardOf, travelCardOf, travelDaysOf,
  type ClosedTrades, type Spending, type SpentAccount, type TopCard, type TopKey, type TradeLine,
} from '@/lib/home/homeTop';
import { TOTAL_WORD, statementFailedWords } from '@/lib/home/statementCard';
import { WorthChartError, worthDaysOf, type BalanceMovesRead, type WorthDay } from '@/lib/home/worthChart';
import { LEDGER_LOADING_WORDS } from '@/lib/operations/ledger';
import { BLANK } from '@/lib/table/words';

/** The page's statements, as this is handed them: still being read, or its sections. */
export type StatementsOfTop = Extract<HomeStatementsState, { readonly kind: 'reading' | 'ok' }>;

/** What the entries' read came to: for each line it was asked for, in order, one answer for each of its books lines. */
export type TradeEntries = readonly (readonly StatementEntriesRead[])[];

/** What the top draws: the four numbers, the ring's four picks, the chart — null for dates that hold no books day — and whether those dates are this year. */
export interface HomeTopState {
  readonly cards: Readonly<Record<TopKey, CardState<TopCard>>>;
  readonly spending: Readonly<Record<TopKey, CardState<Spending>>>;
  readonly chart: CardState<readonly WorthDay[] | null>;
  readonly thisYear: boolean;
}

// ── THE STATE ───────────────────────────────────────────────────────────────

/** A leaf's work, or its refusal said in words — any other error is the code's own, and is thrown. */
function refusedOf<T>(work: () => T): Read<T> {
  try {
    return { ok: true, value: work() };
  } catch (error) {
    if (error instanceof HomeTopError || error instanceof WorthChartError) return { ok: false, words: statementFailedWords(error.message) };
    throw error;
  }
}

const cardOf = <T,>(read: Read<T>): CardState<T> => (read.ok ? { kind: 'ok', value: read.value } : { kind: 'failed', words: [read.words] });

/** Something worked from another card's value: it reads while that reads, and fails in that one's words. */
const over = <A, B>(state: CardState<A>, work: (value: A) => B): CardState<B> => (state.kind === 'ok' ? cardOf(refusedOf(() => work(state.value))) : state);

/** Your income statement, among the page's. */
function yoursOf(statements: StatementsOfTop): CardState<ProfitAndLoss> {
  if (statements.kind === 'reading') return { kind: 'reading' };
  const yours = statements.sections.find((section) => section.kind === 'personal');
  return yours === undefined ? { kind: 'failed', words: [statementFailedWords('the page holds no income statement of yours')] } : yours.pnl;
}

/** Every company's income statement, together: read when each one is, failed when one is not. */
function companiesOf(statements: StatementsOfTop): CardState<readonly ProfitAndLoss[]> {
  if (statements.kind === 'reading') return { kind: 'reading' };
  const states = statements.sections.filter((section) => section.kind === 'llc').map((section) => section.pnl);
  if (states.some((state) => state.kind === 'reading')) return { kind: 'reading' };
  const words = states.flatMap((state) => (state.kind === 'failed' ? state.words : []));
  return words.length > 0 ? { kind: 'failed', words } : { kind: 'ok', value: states.flatMap((state) => (state.kind === 'ok' ? [state.value] : [])) };
}

/** What the trades' entries are asked by: the lines that hold them, and the span they were read over — null until your income statement is worked out, and when it holds no such line. */
export function tradesAskedOf(statements: StatementsOfTop): { readonly lines: readonly TradeLine[]; readonly span: BooksSpan } | null {
  const yours = yoursOf(statements);
  if (yours.kind !== 'ok' || yours.value.span === null) return null;
  // A line whose code no rule reads is refused here and again by the number, which says it.
  const lines = refusedOf(() => tradeLinesOf(yours.value));
  return lines.ok && lines.value.length > 0 ? { lines: lines.value, span: yours.value.span } : null;
}

/** THE TOP'S STATE, from what the page has worked and read: `entries` is the trades' read and `moves` the days', each null until it has answered. */
export function homeTopStateOf(input: {
  readonly statements: StatementsOfTop;
  readonly span: HomeSpan;
  readonly today: IsoDay;
  readonly time: Read<CompareRead> | null;
  readonly sheets: Read<BalanceSheetRead> | null;
  readonly moves: Read<BalanceMovesRead> | null;
  readonly entries: Read<TradeEntries> | null;
}): HomeTopState {
  const { statements, span, today, time, sheets, moves, entries } = input;
  const days = balanceSheetDaysOf(span, today);
  const books = statementsSpanOf(span, days);
  const yours = yoursOf(statements);
  const companies = companiesOf(statements);

  /** The closed trades behind your Trading lines: none with no line of them; null while their entries are read; the words of a read that failed, or of entries that do not add to their line. */
  const tradesOf = (statement: ProfitAndLoss): ClosedTrades | string | null => {
    const lines = tradeLinesOf(statement);
    if (lines.length === 0) return closedTradesOf([], []);
    if (entries === null) return null;
    if (!entries.ok) return entries.words;
    const { value } = entries;
    const closed = refusedOf(() => closedTradesOf(lines, value));
    return closed.ok ? closed.value : closed.words;
  };
  /** Travel spend: yours, over the days the Time tab puts you on the road. */
  const travelOf = (): CardState<TopCard> => {
    if (yours.kind !== 'ok') return yours;
    if (time === null) return { kind: 'reading' };
    if (!time.ok) return { kind: 'failed', words: [time.words] };
    const { sheet } = time.value;
    return over(yours, (statement) => travelCardOf(statement, books === null ? 0 : travelDaysOf(sheet, books.from, books.through).length));
  };
  /** The chart: the balance sheets and their moves, and no statement. */
  const chartOf = (): HomeTopState['chart'] => {
    if (books === null) return { kind: 'ok', value: null };
    if (sheets === null || moves === null) return { kind: 'reading' };
    if (!sheets.ok || !moves.ok) return { kind: 'failed', words: [...(sheets.ok ? [] : [sheets.words]), ...(moves.ok ? [] : [moves.words])] };
    const [held, moved] = [sheets.value, moves.value];
    return cardOf(refusedOf(() => worthDaysOf(moved, held, days)));
  };

  const spentOf = (pick: TopKey): CardState<Spending> => over(yours, (statement) => spendingOf(pick, statement, []));
  const year = homePickSpanOf('this-year', today);
  return {
    cards: {
      personal: over(yours, personalCardOf),
      business: over(companies, businessCardOf),
      trading: over(yours, (statement) => tradingCardOf(statement, tradesOf(statement))),
      travel: travelOf(),
    },
    spending: { personal: spentOf('personal'), business: over(companies, (all) => spendingOf('business', null, all)), trading: spentOf('trading'), travel: spentOf('travel') },
    chart: chartOf(),
    thisYear: span.from === year.from && span.to === year.to,
  };
}

/** THE SAME TOP WITH NO AMOUNT IN IT (DASH-08, 2027-01-01): its four numbers, its four picks of what was spent, and the words of a chart that failed. The chart's days are as they are: its card draws none of them while the amounts are hidden. */
export const hiddenTopOf = ({ cards, spending, chart, thisYear }: HomeTopState): HomeTopState => ({
  cards: {
    personal: hiddenStateOf(cards.personal, hiddenCardOf), business: hiddenStateOf(cards.business, hiddenCardOf),
    trading: hiddenStateOf(cards.trading, hiddenCardOf), travel: hiddenStateOf(cards.travel, hiddenCardOf),
  },
  spending: {
    personal: hiddenStateOf(spending.personal, hiddenSpendingOf), business: hiddenStateOf(spending.business, hiddenSpendingOf),
    trading: hiddenStateOf(spending.trading, hiddenSpendingOf), travel: hiddenStateOf(spending.travel, hiddenSpendingOf),
  },
  chart: hiddenStateOf(chart, (days) => days),
  thisYear,
});

// ── THE FOUR NUMBERS ────────────────────────────────────────────────────────

const PICTURES: Readonly<Record<TopKey, LucideIcon>> = { personal: UserRound, business: BriefcaseBusiness, trading: ChartCandlestick, travel: Plane };

/** What a card draws: its number; or, still being read or not read, the long dash and the words for that. */
function drawnOf(state: CardState<TopCard>): TopCard {
  switch (state.kind) {
    case 'reading':
      return { value: BLANK, under: { figure: null, lean: null, words: READING_BOOKS_WORDS }, line: [] };
    case 'failed':
      return { value: BLANK, under: { figure: null, lean: null, words: NUMBER_NOT_READ_WORDS, why: state.words.join(' ') }, line: [] };
    case 'ok':
      return state.value;
  }
}

const LEANS = { up: 'fr-up', down: 'fr-down' } as const;

/** A number's running total, drawn small beside it — nothing for one of no month. */
function TopLine({ name, line }: { readonly name: TopKey; readonly line: readonly number[] }) {
  const drawn = topLineOf(line);
  if (drawn === null) return null;
  const shade = `top-line-${name}`;
  return (
    <svg className="fr-stat__line" viewBox={`0 0 ${TOP_LINE.width} ${TOP_LINE.height}`} preserveAspectRatio="none" aria-hidden="true" data-top-line>
      <defs>
        <linearGradient id={shade} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity={TOP_LINE.fadesFrom} />
          <stop offset="1" stopColor="currentColor" stopOpacity={TOP_LINE.fadesTo} />
        </linearGradient>
      </defs>
      <path d={drawn.area} fill={`url(#${shade})`} />
      <path d={drawn.line} fill="none" stroke="currentColor" strokeWidth={TOP_LINE.stroke} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function TopStat({ name, state }: { readonly name: TopKey; readonly state: CardState<TopCard> }) {
  const { name: title, rule } = TOP_CARDS[name];
  const { value, under, line } = drawnOf(state);
  const Picture = PICTURES[name];
  return (
    <li className="fr-block fr-stat" title={rule} data-top-card={name} data-top-state={state.kind}>
      <p className="fr-stat__name"><Picture aria-hidden="true" />{title}</p>
      <p className="fr-stat__value">{value}</p>
      <div className="fr-stat__under">
        <p title={under.why}>{under.figure !== null && <><b className={under.lean === null ? undefined : LEANS[under.lean]}>{under.figure}</b>{' '}</>}{under.words}</p>
        <TopLine name={name} line={line} />
      </div>
    </li>
  );
}

// ── THE RING ────────────────────────────────────────────────────────────────

/** The parts' colors, in their order — each typed whole: the stylesheet's classes are read from the strings that hold them. */
const PART_CLASSES = ['fr-part--first', 'fr-part--second', 'fr-part--third', 'fr-part--fourth'] as const;

interface RingProps {
  readonly spending: Spending;
  /** The key of the part looked at — null, or one that is no part of these: none. */
  readonly at: string | null;
  readonly onLook: (part: string | null) => void;
  /** DASH-08 (2027-01-01): a part's name was pressed. */
  readonly onOpen: (part: string) => void;
}

/** The ring and its parts: with one looked at the middle says it, and the others are drawn quiet. With no arc at all, one round of no part's color (DASH-08, 2027-01-01). Pure. Exported for its own test. */
export function SpendingRing({ spending: { parts, total }, at, onLook, onOpen }: RingProps) {
  const looked = parts.find(({ key }) => key === at);
  const arcs = ringArcsOf(parts);
  const middle = RING.box / 2;
  /** What a part wears and hears, in the ring and in the list alike. */
  const part = (key: string, i: number) => ({
    className: looked === undefined || looked.key === key ? PART_CLASSES[i] : `${PART_CLASSES[i]} fr-quiet`,
    onMouseEnter: () => onLook(key),
    onMouseLeave: () => onLook(null),
  });
  return (
    <div className="fr-ring">
      <div className="fr-ring__round">
        <svg viewBox={`0 0 ${RING.box} ${RING.box}`} aria-hidden="true">
          {arcs.every((arc) => arc === null) && <circle className="fr-ring__bare" cx={middle} cy={middle} r={RING.round} fill="none" strokeWidth={RING.wide} />}
          {parts.map(({ key }, i) => {
            const arc = arcs[i];
            return arc !== null && (
              <circle key={key} {...part(key, i)} cx={middle} cy={middle} r={RING.round} fill="none" strokeWidth={RING.wide} pathLength={RING_ROUND} strokeDasharray={`${arc.length} ${RING_ROUND}`} strokeDashoffset={-arc.opens} transform={`rotate(-90 ${middle} ${middle})`} />
            );
          })}
        </svg>
        <p className="fr-ring__middle"><small>{looked === undefined ? TOTAL_WORD : looked.name}</small><b>{looked === undefined ? total : looked.amount}</b></p>
      </div>
      <ul className="fr-ring__parts">
        {parts.map(({ key, name, amount, share }, i) => (
          <li key={key} {...part(key, i)} data-spending-part={name}><i aria-hidden="true" /><span><button type="button" aria-haspopup="dialog" onClick={() => onOpen(key)}>{name}</button></span><b>{amount}</b><small>{share}</small></li>
        ))}
      </ul>
    </div>
  );
}

/** What an account's panel holds (DASH-08, 2027-01-01): its line of its income statement, as the card of statements opens it — or that it has no entry, when there is nothing to ask for. */
function SpentPanel({ account: { row, span } }: { readonly account: SpentAccount }) {
  const line = accountLineOf(row, span);
  return line.ask === null ? <p className="fr-none">{NO_ENTRIES_WORDS}</p> : <LinePanel line={line} ask={line.ask} places={INCOME_PLACES} />;
}

/** The ring's card: a pick, and what was spent of it. The pick, the part looked at and the one opened (DASH-08, 2027-01-01) are React's state alone; another pick looks at none. */
function SpendingCard({ spending }: { readonly spending: HomeTopState['spending'] }) {
  const [pick, setPick] = useState<TopKey>('personal');
  const [at, setAt] = useState<string | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const state = spending[pick];
  const title = spendingTitleOf(pick);
  // The accounts behind the part opened: a panel never outlives the pick its part stands in.
  const behind = state.kind !== 'ok' || opened === null ? [] : spentBehind(state.value, opened);
  if (opened !== null && behind.length === 0) setOpened(null);
  return (
    <section className="fr-block fr-graph" data-spending={pick}>
      <div className="fr-graph__head fr-graph__head--apart">
        <h2 className="fr-graph__title">{title}</h2>
        <label className="fr-drop">
          <span>{TOP_CARDS[pick].pick}</span>
          <ChevronDown aria-hidden="true" />
          <select aria-label={title} value={pick} onChange={(event) => { setPick(event.target.value as TopKey); setAt(null); }}>
            {TOP_KEYS.map((key) => <option key={key} value={key}>{TOP_CARDS[key].pick}</option>)}
          </select>
        </label>
      </div>
      {state.kind === 'reading' && <p className="fr-none">{LEDGER_LOADING_WORDS}</p>}
      {state.kind === 'failed' && state.words.map((words, i) => <p key={i} className="fr-none fr-down" role="alert">{words}</p>)}
      {state.kind === 'ok' && (state.value.none === null ? <SpendingRing spending={state.value} at={at} onLook={setAt} onOpen={setOpened} /> : <p className="fr-none">{state.value.none}</p>)}
      <FrameDialog name="spending" title={behind.length === 1 ? behind[0].name : OTHER_PART_WORDS} open={behind.length > 0} onClose={() => setOpened(null)} side>
        {behind.length === 1 ? <SpentPanel account={behind[0]} /> : (
          <ul>
            {behind.map(({ key, name, amount }) => <li key={key}><button type="button" className="fr-list__row" onClick={() => setOpened(key)}>{name}<span>{amount}</span></button></li>)}
          </ul>
        )}
      </FrameDialog>
    </section>
  );
}

// ── THE TOP ─────────────────────────────────────────────────────────────────

/** The top, drawn from its state — with no amount in it while they are hidden (DASH-08, 2027-01-01). It reads nothing of the books; an account that is opened asks for its entries. */
export function HomeTopView({ state }: { readonly state: HomeTopState }) {
  const [amounts] = useAmounts();
  const { cards, spending, chart, thisYear } = amounts === 'hidden' ? hiddenTopOf(state) : state;
  return (
    <section aria-label={TOP_NAME} className="fr-top" data-home-top>
      <ul className="fr-stats">{TOP_KEYS.map((key) => <TopStat key={key} name={key} state={cards[key]} />)}</ul>
      <div className="fr-graphs">
        <WorthChart state={chart} thisYear={thisYear} />
        <SpendingCard spending={spending} />
      </div>
    </section>
  );
}

/** THE READ OF THE MOVES over the statements' span — not asked (null) with no books day. Held with the span it answered, and handed back only under it. */
function useMovesRead(asked: { readonly from: string; readonly through: string } | null): Read<BalanceMovesRead> | null {
  const over = asked === null ? null : `${asked.from} ${asked.through}`;
  const [held, setHeld] = useState<{ readonly over: string; readonly read: Read<BalanceMovesRead> } | null>(null);

  useEffect(() => {
    if (over === null) return;
    let live = true;
    (async () => {
      const [from, through] = over.split(' ');
      const read = await readBalanceMoves(from, through);
      if (live) setHeld({ over, read });
    })();
    return () => { live = false; };
  }, [over]);

  return held !== null && held.over === over ? held.read : null;
}

/** The entries behind every books line asked for, one question each — the first that failed is the read's failure. */
async function readTradeEntries(lines: readonly TradeLine['books'][], { from, through }: BooksSpan): Promise<Read<TradeEntries>> {
  const read = await Promise.all(lines.map((books) => Promise.all(books.map(({ book, code }) => readStatementEntries(book, code, from, through)))));
  const answers: StatementEntriesRead[][] = [];
  for (const line of read) {
    const held: StatementEntriesRead[] = [];
    for (const answer of line) {
      if (!answer.ok) return answer;
      held.push(answer.value);
    }
    answers.push(held);
  }
  return { ok: true, value: answers };
}

/** THE READ OF THE TRADES' ENTRIES — not asked (null) until your income statement is worked out, nor with no line of them. Held with the lines and the span it answered, as one text, and handed back only under them. */
function useTradesRead(asked: ReturnType<typeof tradesAskedOf>): Read<TradeEntries> | null {
  const key = asked === null ? null : JSON.stringify({ lines: asked.lines.map((line) => line.books), span: asked.span });
  const [held, setHeld] = useState<{ readonly key: string; readonly read: Read<TradeEntries> } | null>(null);

  useEffect(() => {
    if (key === null) return;
    let live = true;
    (async () => {
      const { lines, span } = JSON.parse(key) as { readonly lines: readonly TradeLine['books'][]; readonly span: BooksSpan };
      const read = await readTradeEntries(lines, span);
      if (live) setHeld({ key, read });
    })();
    return () => { live = false; };
  }, [key]);

  return held !== null && held.key === key ? held.read : null;
}

interface Props {
  readonly statements: StatementsOfTop;
  /** The page's dates. */
  readonly span: HomeSpan;
  readonly today: IsoDay;
  /** The page's own two reads this needs: the Time tab's, and the balance sheets'. */
  readonly time: Read<CompareRead> | null;
  readonly sheets: Read<BalanceSheetRead> | null;
}

export default function HomeTop({ statements, span, today, time, sheets }: Props) {
  const moves = useMovesRead(statementsSpanOf(span, balanceSheetDaysOf(span, today)));
  const entries = useTradesRead(tradesAskedOf(statements));
  return <HomeTopView state={homeTopStateOf({ statements, span, today, time, sheets, moves, entries })} />;
}
