'use client';

/**
 * WorthChart — NET WORTH, DAY BY DAY, DRAWN (DASH-06, 2026-12-31): the wide card at the top of /home, beside the ring
 * (HomeTop.tsx mounts it, and hands it its days). Its days, its marks, its line and its words are worked in
 * src/lib/home/worthChart.ts; nothing is worked here.
 *
 * WHAT IS PICKED is React's state alone — no storage, no address. The measure — Net worth, Cash on hand, Total assets — is a
 * list under the card's own name. The window is held with the days it was chosen on, by their first and their last: new dates
 * open on all of theirs. The day looked at is held as a day, so another window that does not show it looks at none.
 *
 * THE LINE IS DRAWN FOR ITS ROOM. A ResizeObserver watches the plot's place, and nothing is drawn until its size is known —
 * so the server draws no line, and a room of no size has none.
 *
 * ONE INPUT WALKS THE DAYS: a range over the plot, one step a point, whose words are the day and its figure. Its arrow keys
 * walk it, and so does a pointer over it, by the point nearest. A mouse that leaves goes back to the last day, as leaving the
 * input does; a finger that is lifted leaves its day said, since there is no pointer to hold over it.
 *
 * NO CHART IS EVER A GUESS: while its reads are out it says it is reading; a read that failed, and days that do not come to the
 * balance sheet's own figure, are said in their own words; dates with no books day hold nothing; and cash with no bank account
 * linked says that. The card's name stays over each of them, so another measure can be picked. The look is the frame's own
 * stylesheet (src/components/shell/frame.css): no color and no size is typed here.
 *
 * DASH-08 (2027-01-01): WITH THE PAGE'S AMOUNTS HIDDEN (homePicks.ts useAmounts) days that were read are not drawn at all: a line says as much as its figures do. One
 * button stands in their place and shows the amounts again, on the whole page. The measure, its rule and its list stay. What is said where there
 * are no days is said as before; whether a bank account is linked is not, since that is said of days.
 *
 * DASH-09 (2027-01-02): A CHART FOR EACH PAGE. It is told whose it is (owner: the Dashboard's when it is not told, or a book's page's), and its
 * list, its name and its rule are that one's (worthChart.ts WORTH_SCOPES): the three measures above are the Dashboard's, and a book's page has
 * two of its own. It is told the words for no days too (none) — a page with no book of its kind says that, where dates with no books day say
 * what they said — and the words for cash with no bank account linked are the scope's.
 */
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronDown, Eye, Info } from 'lucide-react';
import type { CardState } from '@/components/home/HomeStatementCard';
import { useAmounts } from '@/components/home/homePicks';
import FrameDialog from '@/components/shell/FrameDialog';
import { functionalMoneyWords } from '@/lib/books/functionalCurrency';
import type { IsoDay } from '@/lib/budget/report';
import { NOTHING_IN_DATES_WORDS } from '@/lib/home/compareCards';
import { SHOW_AMOUNTS_WORDS } from '@/lib/home/hiddenAmounts';
import {
  BEAD, HALO, MARK_GAP, WENT_DOWN_WORDS, WENT_UP_WORDS, WORDS_DROP, WORTH_RULE_WORDS, WORTH_SCOPES,
  chartDayWords, dayBoxOf, nearestOf, pointWords, shownDaysWords, walkBoxOf, worthMeasureOf, worthPlotOf, worthViewOf, worthWindowsOf,
  type WorthDay, type WorthKey, type WorthOwner, type WorthPlot, type WorthPoint, type WorthView, type WorthWindowKey,
} from '@/lib/home/worthChart';
import { LEDGER_LOADING_WORDS } from '@/lib/operations/ledger';

/** The gradient under the line, by the name its area asks for it. */
const AREA = 'worth-area';

interface PlotProps {
  readonly points: readonly WorthPoint[];
  readonly plot: WorthPlot;
  /** The point looked at, by its number — null: none, and the last is marked. */
  readonly at: number | null;
  readonly width: number;
  readonly height: number;
}

/** The plot, drawn: its marks and their words, the words under it, the area, the line, and the last day marked — or the day looked at, with its words beside it. Pure. Exported for its own test. */
export function WorthPlotView({ points, plot, at, width, height }: PlotProps) {
  const marked = plot.points[at === null ? points.length - 1 : at];
  return (
    <>
      <svg width={width} height={height} aria-hidden="true" data-worth-plot>
        <defs>
          <linearGradient id={AREA} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" className="fr-plot__top" />
            <stop offset="1" className="fr-plot__foot" />
          </linearGradient>
        </defs>
        {plot.marks.map(({ y, words }, i) => (
          <g key={y}>
            <line className={i === plot.marks.length - 1 ? 'fr-plot__mark fr-plot__mark--foot' : 'fr-plot__mark'} x1={plot.left} x2={plot.right} y1={y} y2={y} />
            <text x={plot.left - MARK_GAP} y={y} textAnchor="end" dominantBaseline="middle">{words}</text>
          </g>
        ))}
        {plot.words.map(({ x, words }) => <text key={x} x={x} y={plot.foot + WORDS_DROP} textAnchor="middle">{words}</text>)}
        <path d={plot.area} fill={`url(#${AREA})`} />
        <path className="fr-plot__line" d={plot.line} />
        {at !== null && <line className="fr-plot__walk" x1={marked.x} x2={marked.x} y1={plot.top} y2={plot.foot} />}
        <circle className="fr-plot__halo" cx={marked.x} cy={marked.y} r={HALO} />
        <circle className="fr-plot__bead" cx={marked.x} cy={marked.y} r={BEAD} />
      </svg>
      {at !== null && (
        <p className="fr-plot__day" style={dayBoxOf(plot, marked)} data-worth-day={points[at].day}>
          {chartDayWords(points[at].day, true)}
          <b>{functionalMoneyWords(points[at].cents)}</b>
        </p>
      )}
    </>
  );
}

/** The plot's place: its size, once it is known, and the day looked at. */
function WorthRoom({ name, points }: { readonly name: string; readonly points: readonly WorthPoint[] }) {
  const place = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<{ readonly width: number; readonly height: number } | null>(null);
  const [looked, setLooked] = useState<IsoDay | null>(null);

  useEffect(() => {
    const held = place.current;
    if (held === null) return;
    const watch = new ResizeObserver(([{ contentRect: { width, height } }]) => setRoom(width > 0 && height > 0 ? { width, height } : null));
    watch.observe(held);
    return () => watch.disconnect();
  }, []);

  if (room === null) return <div ref={place} className="fr-plot" />;

  const plot = worthPlotOf(points, room.width, room.height);
  const over = walkBoxOf(plot);
  const found = points.findIndex(({ day }) => day === looked);
  const at = found === -1 ? null : found;
  const last = points.length - 1;
  /** The point nearest the pointer. */
  const walk = (event: PointerEvent<HTMLInputElement>): void =>
    setLooked(points[nearestOf(plot, event.clientX - event.currentTarget.getBoundingClientRect().left + over.left)].day);
  return (
    <div ref={place} className="fr-plot">
      <WorthPlotView points={points} plot={plot} at={at} width={room.width} height={room.height} />
      <input
        type="range"
        min={0}
        max={last}
        step={1}
        value={at === null ? last : at}
        aria-label={name}
        aria-valuetext={pointWords(points[at === null ? last : at])}
        style={over}
        onChange={(event) => setLooked(points[Number(event.target.value)].day)}
        onPointerDown={walk}
        onPointerMove={walk}
        onPointerLeave={(event) => { if (event.pointerType === 'mouse') setLooked(null); }}
        onBlur={() => setLooked(null)}
      />
    </div>
  );
}

/** The last figure, and what it changed by from the day before the days shown. */
function WorthTotal({ view: { end, change } }: { readonly view: WorthView }) {
  const share = change.share === null ? '' : ` (${change.share})`;
  return (
    <p className="fr-graph__total" data-worth-total>
      {end}
      <span className={change.cents > 0 ? 'fr-graph__change fr-up' : change.cents < 0 ? 'fr-graph__change fr-down' : 'fr-graph__change'} data-worth-change>
        {change.cents > 0 && <ArrowUpRight role="img" aria-label={WENT_UP_WORDS} />}
        {change.cents < 0 && <ArrowDownRight role="img" aria-label={WENT_DOWN_WORDS} />}
        {change.text}{share}
      </span>
    </p>
  );
}

interface Props {
  /** Its days — null when the dates hold no books day. */
  readonly state: CardState<readonly WorthDay[] | null>;
  /** Whether the page's dates are this year. */
  readonly thisYear: boolean;
  /** DASH-09 (2027-01-02): whose chart it is — the Dashboard's when it is not told. */
  readonly owner?: WorthOwner;
  /** DASH-09 (2027-01-02): the words in place of no days — that nothing is in the dates, when it is not told. */
  readonly none?: string;
}

export default function WorthChart({ state, thisYear, owner = 'dashboard', none = NOTHING_IN_DATES_WORDS }: Props) {
  const scope = WORTH_SCOPES[owner];
  const [measure, setMeasure] = useState<WorthKey>(scope.measures[0].key);
  const [picked, setPicked] = useState<{ readonly on: string; readonly window: WorthWindowKey } | null>(null);
  const [asking, setAsking] = useState(false);
  const [amounts, pickAmounts] = useAmounts();

  const days = state.kind === 'ok' ? state.value : null;
  const on = days === null ? '' : `${days[0].day} ${days[days.length - 1].day}`;
  const shown = picked !== null && picked.on === on ? picked.window : 'all';
  const windows = days === null ? [] : worthWindowsOf(days, thisYear);
  const view = days === null ? null : worthViewOf(days, measure, shown);
  const { name, rule } = worthMeasureOf(owner, measure);
  const shows = amounts === 'shown';
  return (
    <section aria-label={name} className="fr-block fr-graph" data-worth-chart={state.kind}>
      <div className="fr-graph__head">
        <label className="fr-drop fr-drop--title">
          <span>{name}</span>
          <ChevronDown aria-hidden="true" />
          <select value={measure} onChange={(event) => setMeasure(event.target.value as WorthKey)}>
            {scope.measures.map(({ key, name: words }) => <option key={key} value={key}>{words}</option>)}
          </select>
        </label>
        <button type="button" className="fr-graph__rule" aria-label={WORTH_RULE_WORDS} onClick={() => setAsking(true)}><Info aria-hidden="true" /></button>
        <FrameDialog name="worth-rule" title={name} open={asking} onClose={() => setAsking(false)}>
          <p className="fr-said">{rule}</p>
          {view !== null && <p className="fr-said">{shownDaysWords(view)}</p>}
        </FrameDialog>
        {shows && view !== null && windows.length > 0 && (
          <div className="fr-windows" role="group">
            {windows.map(({ key, words }) => (
              <button key={key} type="button" aria-pressed={key === shown} onClick={() => setPicked({ on, window: key })} data-worth-window={key}>{words}</button>
            ))}
          </div>
        )}
      </div>
      {state.kind === 'reading' && <p className="fr-none">{LEDGER_LOADING_WORDS}</p>}
      {state.kind === 'failed' && state.words.map((words, i) => <p key={i} className="fr-none fr-down" role="alert">{words}</p>)}
      {state.kind === 'ok' && days === null && <p className="fr-none">{none}</p>}
      {days !== null && !shows && <button type="button" className="fr-btn fr-btn--line fr-graph__show" onClick={() => pickAmounts('shown')}><Eye aria-hidden="true" />{SHOW_AMOUNTS_WORDS}</button>}
      {shows && days !== null && view === null && <p className="fr-none">{scope.noCash}</p>}
      {shows && view !== null && <WorthTotal view={view} />}
      {shows && view !== null && <WorthRoom name={name} points={view.points} />}
    </section>
  );
}
