'use client';

/**
 * FRONT-DASH-01 (Alex, design canvas, 2027-01-02) — THE PICTURE IN THE SOFTWARE SECTION'S WINDOW: the app's own Dashboard, as
 * design-refs/front-dash-01/Front-Page-Reference.html draws it, for the sample account (src/lib/sampleDashboard.ts).
 *
 * IT WORKS NOTHING AND TYPES NO WORD. Every figure, word and shape is handed in, worked by the sample's leaf. The crest and the name
 * over the side menu are the page's own (src/lib/frontPage.ts FRONT_BRAND), and so are the words of a place that waits for a book.
 *
 * WHAT CAN BE PRESSED: a place that waits for a book, and the statement's three books. The side menu, the dates, the spans, the three
 * statements' names and the small arrows are drawn and are no buttons; the menu, the spans and the names are hidden from a screen reader.
 *
 * WHAT CHANGES WITH A PRESS IS A NEW ELEMENT, BY ITS KEY: a number that is added, net worth (the plan's key), the ring and the
 * statement (the key of the book in view). So each comes in as the stylesheet says (.fp-come), and a visitor who asks for less motion
 * sees none move.
 *
 * THE ICONS are single paths in a box of 24, as the reference has them.
 */

import { FRONT_BRAND, FRONT_SOFTWARE } from '@/lib/frontPage';
import type { SampleBook, SampleDashboard, SampleNumberKey, SamplePlace, SamplePlot, SampleRow, SampleToolKey } from '@/lib/sampleDashboard';

const ICON_BOX = '0 0 24 24';
const DASHBOARD = 'M4 3h5a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM15 3h5a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM15 12h5a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1zM4 16h5a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z';
const CALENDAR = 'M8 2v4M16 2v4M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01';
const FIND = 'M21 21l-4.34-4.34M3 11a8 8 0 1 0 16 0a8 8 0 1 0-16 0';
const DOWN = 'M6 9l6 6 6-6';
const ALONG = 'M9 18l6-6-6-6';
const ABOUT = 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M12 16v-4M12 8h.01';
const WENT_UP = 'M7 7h10v10M7 17L17 7';
/** The side menu's three tools, each by its key. */
const TOOL_ICONS: Readonly<Record<SampleToolKey, string>> = {
  calendar: CALENDAR,
  tasks: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 12l2 2 4-4',
  time: 'M12 6v6h4M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
};
/** The four numbers', each by its key. */
const NUMBER_ICONS: Readonly<Record<SampleNumberKey, string>> = {
  personal: 'M7 8a5 5 0 1 0 10 0a5 5 0 1 0-10 0M20 21a8 8 0 0 0-16 0',
  business: 'M12 12h.01M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M22 13a18.15 18.15 0 0 1-20 0M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z',
  trading: 'M9 5v4M8 9h2a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM9 15v2M17 3v2M16 5h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM17 13v3M3 3v16a2 2 0 0 0 2 2h16',
  travel: 'M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z',
};
/** The plus of a book that is not in the plan yet: in the place that waits for it, and beside its name in the statement. */
const ADD_BOX = '0 0 13 13';
const ADD = 'M6.5 1v11M1 6.5h11';
/** A statement's row, by its kind: a heading wears no class of its own, and it and an open one stand behind an arrow. */
const ROW_CLASSES: Readonly<Record<SampleRow['kind'], string | undefined>> = { heading: undefined, open: 'fp-books__open', account: 'fp-books__account', sum: 'fp-books__sum', net: 'fp-books__net' };
const ARROWED: Readonly<Record<SampleRow['kind'], boolean>> = { heading: true, open: true, account: false, sum: false, net: false };

function Icon({ d }: { d: string }) {
  return <svg className="fp-icon" viewBox={ICON_BOX} aria-hidden="true"><path d={d} /></svg>;
}

function Plus() {
  return <svg viewBox={ADD_BOX} aria-hidden="true"><path d={ADD} /></svg>;
}

/** One of the four places: a number with what stands under it and its small line, or the place that waits for a book, which adds it. */
function Place({ place, onAdd }: { place: SamplePlace; onAdd: (book: SampleBook) => void }) {
  if (place.kind === 'empty') {
    return (
      <li className="fp-empty">
        <button type="button" onClick={() => onAdd(place.book)}><span><Plus /></span>{FRONT_SOFTWARE.add(place.name)}</button>
      </li>
    );
  }
  const { key, name, value, under, box, area, line, comes } = place;
  return (
    <li className={comes ? `fp-block fp-number fp-number--${key} fp-come` : `fp-block fp-number fp-number--${key}`}>
      <p className="fp-number__name"><Icon d={NUMBER_ICONS[key]} />{name}</p>
      <p className="fp-number__value">{value}</p>
      <div className="fp-number__under">
        <p>{under.figure !== null && <><b className={under.up ? 'fp-up' : undefined}>{under.figure}</b>{' '}</>}{under.words}</p>
        <svg viewBox={box} preserveAspectRatio="none" aria-hidden="true"><path d={area} /><path d={line} vectorEffect="non-scaling-stroke" /></svg>
      </div>
    </li>
  );
}

/** Net worth's chart in one of its two rooms. Both are in the page at once, and the stylesheet shows the one that fits. */
function Plot({ plot, label }: { plot: SamplePlot; label: string }) {
  const fade = `fp-fade-${plot.size}`;
  return (
    <svg className={`fp-plot fp-plot--${plot.size}`} viewBox={plot.box} role="img" aria-label={label}>
      <defs>
        <linearGradient id={fade} x1="0" x2="0" y1="0" y2="1"><stop offset="0" /><stop offset="1" /></linearGradient>
      </defs>
      <path className="fp-plot__marks" d={plot.marks} />
      <path className="fp-plot__foot" d={plot.foot} />
      {plot.steps.map(({ x, y, words }) => <text key={words} x={x} y={y} textAnchor="end" dominantBaseline="middle">{words}</text>)}
      {plot.months.map(({ x, y, words }) => <text key={words} x={x} y={y} textAnchor="middle">{words}</text>)}
      <path d={plot.area} fill={`url(#${fade})`} />
      <path className="fp-plot__line" d={plot.line} />
      <circle className="fp-plot__halo" cx={plot.last.x} cy={plot.last.y} r={plot.last.halo} />
      <circle className="fp-plot__bead" cx={plot.last.x} cy={plot.last.y} r={plot.last.bead} />
    </svg>
  );
}

export default function FrontDash({ picture, onAdd, onBook }: {
  /** Everything drawn, as the sample's leaf answers it. */
  picture: SampleDashboard;
  /** A place that waits for a book is pressed. */
  onAdd: (book: SampleBook) => void;
  /** One of the statement's three books is pressed. */
  onBook: (book: SampleBook) => void;
}) {
  const { name, menu, line, dates, places, worth, ring, report } = picture;
  return (
    <div className="fp-dash">
      <div className="fp-dash__menu" aria-hidden="true">
        <p className="fp-dash__brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={FRONT_BRAND.crest} alt="" />{FRONT_BRAND.name}
        </p>
        <p className="fp-dash__here"><Icon d={DASHBOARD} />{name}</p>
        <p className="fp-dash__group">{menu.group}</p>
        {menu.tools.map((tool) => <p key={tool.key}><Icon d={TOOL_ICONS[tool.key]} />{tool.name}</p>)}
        <p><Icon d={FIND} />{menu.find}</p>
        <p className="fp-dash__who"><i>{menu.initial}</i>{menu.who}</p>
      </div>
      <div>
        <div className="fp-dash__band">
          <div>
            <p className="fp-dash__title">{name}</p>
            <p className="fp-dash__line">{line}</p>
          </div>
          <p className="fp-dash__dates"><Icon d={CALENDAR} />{dates}<Icon d={DOWN} /></p>
        </div>
        <div className="fp-dash__page">
          <ul className="fp-numbers">
            {places.map((place) => <Place key={place.kind === 'empty' ? `${place.kind} ${place.book}` : `${place.kind} ${place.key}`} place={place} onAdd={onAdd} />)}
          </ul>
          <div className="fp-graphs">
            <div className="fp-block fp-graph">
              <div className="fp-graph__head">
                <h3>{worth.name}</h3>
                <Icon d={DOWN} />
                <Icon d={ABOUT} />
                <p className="fp-graph__spans" aria-hidden="true">
                  {worth.spans.map(({ words, on }) => <span key={words} className={on ? 'fp-on' : undefined}>{words}</span>)}
                </p>
              </div>
              <div className="fp-come" key={worth.key}>
                <p className="fp-graph__total">{worth.total}<span><Icon d={WENT_UP} />{worth.change}</span></p>
                {worth.plots.map((plot) => <Plot key={plot.size} plot={plot} label={worth.label} />)}
              </div>
            </div>
            <div className="fp-block fp-graph fp-graph--spent">
              <div className="fp-spent fp-come" key={ring.key}>
                <div className="fp-graph__head">
                  <h3>{ring.title}</h3>
                  <p className="fp-graph__pick">{ring.pick}<Icon d={DOWN} /></p>
                </div>
                <div className="fp-round">
                  <div className="fp-round__ring">
                    <svg viewBox={ring.box} aria-hidden="true">
                      {ring.parts.map((part) => <circle key={part.name} cx={ring.middle} cy={ring.middle} r={ring.radius} strokeWidth={ring.stroke} pathLength={ring.round} strokeDasharray={part.dash} strokeDashoffset={part.offset} transform={ring.turn} />)}
                    </svg>
                    <p>{ring.total.words}<b>{ring.total.amount}</b></p>
                  </div>
                  <ul>
                    {ring.parts.map((part) => <li key={part.name}><i /><span>{part.name}</span><b>{part.amount}<small>{part.share}</small></b></li>)}
                  </ul>
                </div>
              </div>
            </div>
          </div>
          <div className="fp-block fp-report">
            <div className="fp-report__head">
              <h3>{report.title}</h3>
              <p className="fp-report__kinds" aria-hidden="true">
                {report.kinds.map(({ words, on }) => <span key={words} className={on ? 'fp-on' : undefined}>{words}</span>)}
              </p>
              <div className="fp-switch" role="group" aria-label={report.pick}>
                {report.books.map(({ book, name: word, added, on }) => (
                  <button key={book} type="button" aria-pressed={on} onClick={() => onBook(book)}>{!added && <Plus />}{word}</button>
                ))}
              </div>
            </div>
            <table className="fp-books fp-come" aria-label={report.name} key={report.key}>
              <thead>
                <tr>
                  <th scope="col">{report.heads.account}</th>
                  {report.heads.months.map((month) => <th key={month} scope="col">{month}</th>)}
                  <th scope="col" className="fp-trend">{report.heads.trend}</th>
                  <th scope="col">{report.heads.total}</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((row) => (
                  <tr key={row.name} className={ROW_CLASSES[row.kind]}>
                    <th scope="row">{ARROWED[row.kind] ? <span><Icon d={ALONG} />{row.name}</span> : row.name}</th>
                    {row.months.map(({ words, below }, at) => <td key={report.heads.months[at]} className={below ? 'fp-below' : undefined}>{words}</td>)}
                    <td className="fp-trend"><svg viewBox={report.trendBox} aria-hidden="true"><path d={row.trend} /></svg></td>
                    <td className={row.total.below ? 'fp-below' : undefined}>{row.total.words}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
