/**
 * LiveStopView (BLOG-LIVE-01, Alex, 2026-12-04) — a live stop's page, the body of /my-trip/<id> for a stop after the trip log's last
 * (src/app/my-trip/[id]/page.tsx): the stop worked out from the Time sheet's own rows (src/lib/liveStops.ts), drawn in the trip
 * post's own format. It wears the trip post's classes — src/app/globals.css's .ts-post port, not a rule of which changes — the way
 * TripPostView.tsx wears them, and the live stop's own (.ts-live…, its root .ts-live) where the port has none. Top down:
 *   · the way back and the stop's number — no "of": the typed pages cannot count a live stop yet;
 *   · the head — the eyebrow, the title (worked out), the line under it (SUMMARY-02, 2026-12-06: the stop's published why summary,
 *     only when there is one — the stay row's WHY until then), the place and
 *     the dates, and the state's line with its count; beside it the stop's photo, when it has one — HOME-LIVE-01 (2026-12-05): drawn as TripPostView draws a typed stop's, from `image` (src/lib/wasHere.ts LIVE_STOP_IMAGES, resolved by the page); null → no figure and no frame, and nothing stands in ("No photo and no frame: a row holds none, and nothing stands in for one" until then);
 *   · the owner's panel (SUMMARY-02, 2026-12-06: StopSummaryPanel.tsx) — under the head and its photo: a client piece that asks the
 *     owner-only stop-summary route once mounted, in the browser, and draws nothing for anyone but him; nothing of it is drawn here; PLACES-02 (2026-12-07): and right after it his places panel (StopPlacesPanel.tsx), which asks the owner-only stop-places route the same way;
 *   · the four figures — the typed pages' four, under their labels (BLOG-FORMAT-01, 2026-12-05); the tabs (TripPostTabs.tsx, as it is);
 *   · the day he aims for — DAYBAR-01 (2026-12-07): its title, its hours and the typed post's tail (the count of its parts when they hold none); one bar of the day's parts in their order, each as wide as its hours, each in its category's ink; its key, one line per category with its hours (a line and an ink per part until then) — drawn when a part has hours; SUMMARY-02 (2026-12-06): and under it, in the same section, The focus and The life as published — each its label, its title and its text, TripPostView's routine card in its pair, only the published ones, focus first — the section drawn when a part has hours or a card is published (FOCUS-01's cards of every typed what and notes until then);
 *   · every place he went — PLACES-02 (2026-12-07): the stop's published place lines, in their order (`places`, src/lib/stopPlacesRead.ts, read by the one loader): a head of four column words, then each place — its day and hours, a link that opens its day, its name, its stars — and its lines, why I went, how it went and what I got done, each under its column word and only when it is not null; not drawn until the stop's places are published (every row with a vendor under its part of the day, each a link that opens its day, not drawn when no
 *     row holds a vendor, until then);
 *   · what it costs — the bookings and the day's parts, the total; and the budget by category, not drawn when there is no budget a day;
 *   · the days (LiveStopJournal.tsx), each day's rows as cards in clock order: the kind and its hours, the place (BLOG-LIVE-01b, 2026-12-06: not drawn for a row with no vendor once it holds a record), the WHY typed for
 *     it, how it went and what got done (DAYNOTES-01, 2026-12-05: the record's notes and its what, each under its label, only when typed), its budget, its tag, a map link;
 *   · the stop before and the stop after, the band, and the line that says when the sheet was read.
 * Sections are drawn by the trip post's one component (TripPostView.tsx PostSection), each numbered by its place among the sections
 * drawn; a tab whose section is not drawn is not drawn. Nothing is drawn empty.
 *
 * ITS HOOKS are its own — data-live-stop (the id), data-live-stop-state, data-live-day, data-live-row, data-live-pick, data-live-said (DAYNOTES-01), data-live-summary (SUMMARY-02, 2026-12-06: each published card, by its kind — FOCUS-01's data-live-said-card until then). The two shared
 * components keep the one hook they carry, data-trip-post-section, on a section and on the tabs (Alex's answer in the session,
 * 2026-12-05: both stay exactly as they are); this file types no data-trip-post attribute of its own.
 *
 * PURE and server-safe: props in, markup out — the published summaries are a prop (the page's, from the one loader); the panel
 * asks for its own, after mount. No clock — the day the days open on is read from the instant the sheet was read. Every
 * word is read from src/lib/liveStopWords.ts or the trip post's own leaves: none is typed here. The page adds nothing up: every
 * figure is the reader's.
 */

import type { ReactNode } from 'react';
import type { WasHereImage } from '@/lib/wasHere';
import { liveOpenDay, livePartCategories, livePartOf, type LiveStop, type LiveStopRow } from '@/lib/liveStops';
import {
  LIVE_BOOKED_LABEL, LIVE_EVERY_DAY_LABEL, LIVE_FOCUS_LABEL, LIVE_LIFE_LABEL, LIVE_NOTES_LABEL, LIVE_NO_ROWS_WORDS, LIVE_PLACE_HEAD, LIVE_SECTION_KEYS, LIVE_WHAT_LABEL, LIVE_WHY_WENT_LABEL, liveChipWords, liveCostWords, liveDatesWords, livePartCostWords, livePlaceLine, liveReadDay,
  liveReadWords, liveRoutineBarWords, liveRoutineKey, liveRoutineKeyWords, liveRowFootWords, liveRowNameWords, liveRowStateWords, liveRowWent, liveRowWhenWords, liveSectionWords, liveShareWords, liveStateWords, liveTileWords,
  liveTitleWords, liveTotalWords, liveWeekWords, type LiveSectionKey, type LiveShareRow,
} from '@/lib/liveStopWords';
import type { PublishedSummary } from '@/lib/stopSummaryRead';
import { placeDayWords, type PlaceLine } from '@/lib/stopPlaces';
import { ledgerStarsWords } from '@/lib/operations/ledger';
import { dateWords, weekdayWords } from '@/lib/experienceWords';
import { stopWords } from '@/lib/wasHereWords';
import { bookLine, dayLabel, postEyebrow } from '@/lib/tripPostWords';
import { calendarSeats, weekdayDates } from '@/lib/tripFigures';
import { EARLIER_DAY, JOIN, LATER_DAY, PAGER_LABEL, TABS_LABEL, calendarDayWords, dayOfWords, daysWords, numberedEyebrow, pagerAfterWords, pagerBeforeWords, type StopAround } from '@/lib/tripPostPageWords';
import TripPostTabs from './TripPostTabs';
import LiveStopJournal, { type LiveJournalDay, type LiveJournalWeek } from './LiveStopJournal';
import StopSummaryPanel from './StopSummaryPanel';
import StopPlacesPanel from './StopPlacesPanel';
import { BOOK_BUTTON, BOOK_HREF, POST_BACK, POST_BACK_HREF, PostSection } from './TripPostView';

/** The inks of a day's parts, by their category (DAYBAR-01, 2026-12-07): a category's place among the stop's categories, in the order the parts first hold them — the port's own classes, as colours only; the seventh category wears the first again. By a part's own place among the parts until then. */
export const LIVE_STOP_PART_INKS = ['meals', 'activity', 'focus', 'sleep', 'entertainment', 'moto'] as const;
/** A cost row's ink, by its role. BLOG-FORMAT-01 (2026-12-05): a 'ground' row wears the ink 'other' wears. */
export const LIVE_STOP_COST_INKS = { flight: 'flight', stay: 'stay', ground: 'moto', other: 'moto' } as const;

const inkClass = (ink: string): string => `ts-post-ink--${ink}`;
/** The ink a part wears — its category's (DAYBAR-01, 2026-12-07; its own place among the parts until then): LIVE_STOP_PART_INKS at its category's place among the stop's categories, in the order the parts first hold them, so two parts of one category wear one ink and the seventh category wears the first again. `categories` is the stop's, one per part (livePartCategories). On its bar, its split row and its rows' dots in a day; a key line wears its category's — its first part's. */
const partInk = (categories: readonly string[], at: number): string => inkClass(LIVE_STOP_PART_INKS[[...new Set(categories)].indexOf(categories[at]) % LIVE_STOP_PART_INKS.length]);

/** Each section's id — what its tab opens. */
export const LIVE_SECTION_IDS: Readonly<Record<LiveSectionKey, string>> = { routine: 'live-routine', picks: 'live-picks', costs: 'live-costs', journal: 'live-journal' };
/** Each section's hook on the shared section component — the typed page's own word for the section that holds the same thing. */
const SECTION_HOOKS: Readonly<Record<LiveSectionKey, string>> = { routine: 'routine', picks: 'picks', costs: 'cost', journal: 'days' };

/** A link out of the page: a new tab, and nothing of this page handed to it. */
const OUT = { target: '_blank', rel: 'noopener noreferrer' } as const;

/** PLACES-02 (2026-12-07): the places list's head, its four column words, in order. */
const PLACE_HEADS = [LIVE_PLACE_HEAD, LIVE_WHY_WENT_LABEL, LIVE_NOTES_LABEL, LIVE_WHAT_LABEL] as const;
/** PLACES-02 (2026-12-07): a place's three lines, each with its column word, in order — why I went, how it went, what I got done. */
const PLACE_LINES = [['why', LIVE_WHY_WENT_LABEL], ['how', LIVE_NOTES_LABEL], ['what', LIVE_WHAT_LABEL]] as const;

export default function LiveStopView({ stop, readAt, around, image, summary, places }: {
  stop: LiveStop;
  /** The instant the sheet was read, ISO text in UTC. */
  readAt: string;
  /** The stop before and the stop after, each or null. */
  around: { before: StopAround | null; after: StopAround | null };
  /** HOME-LIVE-01 (2026-12-05): the stop's photo — its entry in src/lib/wasHere.ts LIVE_STOP_IMAGES, resolved by the page — or null: then no figure is drawn. Required: the page states it. */
  image: WasHereImage | null;
  /** SUMMARY-02 (2026-12-06): the stop's published summaries — the line under its title and its two cards, each null until published (src/lib/stopSummaryRead.ts, read by the one loader). Required: the page states it. */
  summary: PublishedSummary;
  /** PLACES-02 (2026-12-07): the stop's published place lines, in their order (src/lib/stopPlacesRead.ts, read by the one loader) — an empty list until they are published. Required: the page states it. */
  places: readonly PlaceLine[];
}) {
  const placeLine = livePlaceLine(stop.place);
  const state = liveStateWords(stop);
  const tiles = liveTileWords(stop);
  // DAYBAR-01 (2026-12-07): each part's category, in the parts' order — asked here, at render, like livePartOf; a part whose rows hold none, or two, is refused by name and the page with it — and the day's key, one line per category
  const categories = livePartCategories(stop);
  const routineKey = liveRoutineKey(stop.parts, categories);
  const share = liveShareWords(stop);
  const total = liveTotalWords(stop);
  // SUMMARY-02 (2026-12-06): The focus and The life as published, focus first — only the published ones (FOCUS-01's cards of every typed what and notes until then)
  const hasHours = stop.parts.some((part) => part.minutes > 0);
  const summaryCards = ([['focus', LIVE_FOCUS_LABEL, summary.focus], ['life', LIVE_LIFE_LABEL, summary.life]] as const).flatMap(([kind, label, words]) => (words === null ? [] : [{ kind, label, words }]));

  // the sections drawn, in the page's order — each numbered by its place among them, each with the id its tab opens; SUMMARY-02 (2026-12-06): the routine section when a part has hours or a card is published
  const drawn = LIVE_SECTION_KEYS.filter((key) => (key !== 'routine' || hasHours || summaryCards.length > 0) && (key !== 'picks' || places.length > 0)); // PLACES-02 (2026-12-07): the places when one line is published (`picks.length > 0`, a part with a vendor picked, until then)
  const head = (key: LiveSectionKey) => {
    const words = liveSectionWords(key, stop);
    return { id: LIVE_SECTION_IDS[key], label: words.tab, first: drawn[0] === key, hook: SECTION_HOOKS[key], eyebrow: numberedEyebrow(drawn.indexOf(key) + 1, words.eyebrow), title: words.title, intro: words.intro };
  };
  const shareInk = (row: LiveShareRow): string => (row.from === 'cost' ? inkClass(LIVE_STOP_COST_INKS[stop.costs[row.at].role]) : partInk(categories, row.at));

  // the days, in the words they are drawn in: every day, its place among them, its week
  const dates = stop.days.map((day) => day.date);
  const weekOf = (date: string) => {
    const week = stop.weeks.find((w) => w.first <= date && date <= w.last);
    if (week === undefined) throw new Error(`LiveStopView: ${date} is in no week of the stop`);
    return week;
  };
  const journalDays: LiveJournalDay[] = stop.days.map((day) => ({
    date: day.date,
    label: dayLabel(day.date),
    seat: calendarDayWords(day.date),
    place: dayOfWords(day.n, stop.days.length),
    week: liveWeekWords(weekOf(day.date)),
    chips: day.rows.flatMap((row) => { const chip = liveChipWords(row); return chip === null ? [] : [chip]; }),
  }));
  const journalWeeks: LiveJournalWeek[] = stop.weeks.map((week) => ({ n: week.n, when: liveWeekWords(week), first: week.first }));

  /** A day row's card: its when-line and its state, its name (BLOG-LIVE-01b, 2026-12-06: not drawn when it has none), its WHY as typed, how it went and what got done — each under its label, as typed (DAYNOTES-01, 2026-12-05) — its foot. A part that is null is not drawn. */
  const card = (row: LiveStopRow, n: number): ReactNode => {
    const rowState = liveRowStateWords(row); const nameLine = liveRowNameWords(row); // BLOG-LIVE-01b (2026-12-06): null for a row with no vendor that holds a record
    const foot = liveRowFootWords(row, placeLine);
    const pieces: ReactNode[] = [];
    if (foot.budget !== null) pieces.push(<span key="budget" className="ts-live-stop__budget">{foot.budget}</span>);
    if (foot.spent !== null) pieces.push(<span key="spent" className="ts-live-stop__spent">{foot.spent}</span>);
    if (foot.delta !== null) pieces.push(<span key="delta">{foot.delta}</span>);
    if (foot.noAmount !== null) pieces.push(<span key="none">{foot.noAmount}</span>);
    if (foot.tag !== null) pieces.push(foot.tag.href === null ? <span key="tag">{foot.tag.words}</span> : <a key="tag" href={foot.tag.href} className="ts-live-stop__link" {...OUT}>{foot.tag.words}</a>);
    if (foot.map !== null) pieces.push(<a key="map" href={foot.map.href} className="ts-live-stop__link" {...OUT}>{foot.map.words}</a>);
    return (
      <article key={n} className="ts-live-stop" data-live-row={n}>
        <p className="ts-live-stop__when">
          <span className={`ts-post-dot ${partInk(categories, livePartOf(stop.parts, row))}`} aria-hidden="true" />
          <span>{liveRowWhenWords(row)}</span>
          {rowState !== null && <span className={liveRowWent(row) ? 'ts-live-stop__state ts-live-stop__state--went' : 'ts-live-stop__state'}>{rowState}</span>}
        </p>
        {nameLine !== null && <h3 className="ts-live-stop__name">{nameLine}</h3>}
        {row.why !== null && <p className="ts-live-stop__why">{row.why}</p>}
        {row.notes !== null && <p className="ts-live-stop__said" data-live-said="notes"><span className="ts-live-stop__said-label">{LIVE_NOTES_LABEL}</span>{row.notes}</p>}
        {row.what !== null && <p className="ts-live-stop__said" data-live-said="what"><span className="ts-live-stop__said-label">{LIVE_WHAT_LABEL}</span>{row.what}</p>}
        {pieces.length > 0 && <p className="ts-live-stop__foot">{pieces}</p>}
      </article>
    );
  };
  const cards: ReactNode[] = stop.days.map((day) => (day.rows.length === 0
    ? <p key={day.date} className="ts-post-entry__story">{LIVE_NO_ROWS_WORDS}</p>
    : <div key={day.date} className="ts-live-stops">{day.rows.map((row, i) => card(row, i + 1))}</div>));

  return (
    <div className="ts-post ts-live" data-live-stop={stop.id} data-live-stop-state={stop.state}>
      <div className="ts-post__inner ts-post__top">
        <div className="ts-post__crumb">
          <a href={POST_BACK_HREF} className="ts-post__back">{POST_BACK}</a>
          <p className="ts-post__count">{stopWords(stop.number)}</p>
        </div>
        <div className="ts-post__hero">
          <header className="ts-post__head">
            <p className="ts-post__eyebrow">{postEyebrow(stop.number)}</p>
            <h1 className="ts-post__title">{liveTitleWords(stop)}</h1>
            {summary.why !== null && <p className="ts-post__dek">{summary.why}</p>}
            <p className="ts-post__meta"><span>{placeLine}</span><span>{liveDatesWords(stop)}</span></p>
            <p className="ts-post__unwritten">{state.line} <b className="ts-live-count">{state.count}</b></p>
          </header>
          {image !== null && (
            <figure className="ts-post-photo">
              {/* A plain <img>, as TripPostView draws a typed stop's: a file under public/, served as-is. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.src} alt={image.alt} className="ts-post-photo__img" />
              <figcaption className="ts-post-photo__credit">{image.credit}</figcaption>
            </figure>
          )}
        </div>
        <StopSummaryPanel stopId={stop.id} />
        <StopPlacesPanel stopId={stop.id} />
        <div className="ts-post-tiles">
          {tiles.map((tile) => (
            <div key={tile.label} className="ts-post-tile">
              <p className="ts-post-tile__label">{tile.label}</p>
              {tile.value.kind === 'words' ? (
                <p className="ts-post-tile__value ts-post-tile__value--words">{tile.value.text}</p>
              ) : (
                <p className="ts-post-tile__value">{tile.value.text}{tile.value.unit !== null && <> <span className="ts-post-tile__unit">{tile.value.unit}</span></>}</p>
              )}
              {tile.note !== null && <p className="ts-post-tile__note">{tile.note}</p>}
            </div>
          ))}
        </div>
      </div>

      <TripPostTabs label={TABS_LABEL} tabs={drawn.map((key) => ({ href: `#${LIVE_SECTION_IDS[key]}`, label: liveSectionWords(key, stop).tab }))} />

      <div className="ts-post__inner ts-post__body">
        {drawn.includes('routine') && (
          <PostSection {...head('routine')}>
            <div className="ts-post-stack">
              {hasHours && (
                <div className="ts-post-card">
                  <div className="ts-post-bar" role="img" aria-label={liveRoutineBarWords(routineKey)}>
                    {stop.parts.map((part, i) => (part.minutes > 0 ? <span key={i} className={`ts-post-bar__part ${partInk(categories, i)}`} style={{ flexGrow: part.minutes }} /> : null))}
                  </div>
                  <ul className="ts-post-key">
                    {routineKey.map((line) => <li key={line.category} className="ts-post-key__item"><span className={`ts-post-dot ${partInk(categories, categories.indexOf(line.category))}`} aria-hidden="true" />{liveRoutineKeyWords(line)}</li>)}
                  </ul>
                </div>
              )}
              {summaryCards.length > 0 && (
                <div className="ts-post-pair">
                  {summaryCards.map((card) => <div key={card.kind} className="ts-post-card" data-live-summary={card.kind}><p className="ts-post-card__label">{card.label}</p><p className="ts-post-card__title">{card.words.title}</p><p className="ts-post-card__text">{card.words.text}</p></div>)}
                </div>
              )}
            </div>
          </PostSection>
        )}

        {drawn.includes('picks') && (
          <PostSection {...head('picks')}>
            <div className="ts-post-card ts-live-places-card">
              <ul className="ts-live-places">
                <li className="ts-live-places__heads">
                  {PLACE_HEADS.map((word) => <span key={word} className="ts-live-places__head">{word}</span>)}
                </li>
                {places.map((line, i) => (
                  <li key={i} className="ts-live-places__row">
                    <div className="ts-live-places__place">
                      <a href={`#${LIVE_SECTION_IDS.journal}`} className="ts-live-places__when" data-live-pick={line.day}>{placeDayWords(line)}</a>
                      <span className="ts-live-places__name">{line.vendor}</span>
                      {line.stars !== null && <span className="ts-live-places__stars">{ledgerStarsWords(line.stars)}</span>}
                    </div>
                    {PLACE_LINES.map(([key, word]) => (line[key] === null ? null : <p key={key} className={`ts-live-places__line ts-live-places__line--${key}`}><span className="ts-live-places__label">{word}</span>{line[key]}</p>))}
                  </li>
                ))}
              </ul>
            </div>
          </PostSection>
        )}

        <PostSection {...head('costs')}>
          <div className="ts-post-costs">
            <div className="ts-post-card">
              {stop.costs.length > 0 && <p className="ts-post-card__label">{LIVE_BOOKED_LABEL}</p>}
              {stop.costs.map((cost, i) => {
                const words = liveCostWords(cost);
                return (
                  <div key={i} className={i === 0 ? 'ts-post-cost ts-post-cost--first' : 'ts-post-cost'}>
                    <div><p className="ts-post-cost__name">{words.name}</p>{words.detail !== null && <p className="ts-post-cost__detail">{words.detail}</p>}</div>
                    <p className={words.figure ? 'ts-post-cost__amount ts-post-cost__amount--paid' : 'ts-post-cost__amount'}>{words.amount}</p>
                  </div>
                );
              })}
              {stop.parts.length > 0 && <p className={stop.costs.length > 0 ? 'ts-post-card__label ts-post-card__label--more' : 'ts-post-card__label'}>{LIVE_EVERY_DAY_LABEL}</p>}
              {stop.parts.map((part, i) => {
                const words = livePartCostWords(part);
                return (
                  <div key={i} className="ts-post-cost ts-post-cost--own">
                    <div><p className="ts-post-cost__name">{words.name}</p>{words.detail !== null && <p className="ts-post-cost__detail">{words.detail}</p>}</div>
                    <p className={words.figure ? 'ts-post-cost__amount ts-post-cost__amount--paid' : 'ts-post-cost__amount'}>{words.amount}</p>
                  </div>
                );
              })}
              <div className="ts-post-total"><div><p className="ts-post-total__label">{total.label}</p>{total.note !== null && <p className="ts-post-total__note">{total.note}</p>}</div><p className="ts-post-total__amount">{total.amount}</p></div>
            </div>
            {share !== null && (
              <div className="ts-post-card ts-post-card--stack">
                <p className="ts-post-card__label">{share.label}</p>
                <p className="ts-post-rate">{share.rate} <span className="ts-post-rate__unit">{share.unit}</span></p>
                <p className="ts-post-rate__note">{share.note}</p>
                <div className="ts-post-bar ts-post-bar--split" role="img" aria-label={share.bar}>
                  {share.rows.map((row, i) => <span key={i} className={`ts-post-bar__part ${shareInk(row)}`} style={{ flexGrow: row.budgetCents }} />)}
                </div>
                <div className="ts-post-split">
                  {share.rows.map((row, i) => (
                    <div key={i} className="ts-post-split__row"><span className={`ts-post-dot ${shareInk(row)}`} aria-hidden="true" /><p className="ts-post-split__what"><span className="ts-post-split__name">{row.name}</span> <span className="ts-post-split__sum">{row.sum}</span>{row.spent !== null && <span className="ts-post-split__sum ts-live-split__spent">{row.spent}</span>}</p><p className="ts-post-split__rate">{row.rate}</p></div>
                  ))}
                </div>
                {share.rest !== null && <div className="ts-post-rest ts-post-rest--foot"><p className="ts-post-rest__label">{share.rest.label}</p><p className="ts-post-rest__text">{share.rest.text}</p></div>}
              </div>
            )}
          </div>
        </PostSection>

        <PostSection {...head('journal')}>
          <LiveStopJournal
            span={dateWords(dates[0], dates[dates.length - 1])}
            count={daysWords(dates.length)}
            weekdays={weekdayDates(dates[0]).map(weekdayWords)}
            seats={calendarSeats(dates)}
            days={journalDays}
            weeks={journalWeeks}
            earlier={EARLIER_DAY}
            later={LATER_DAY}
            join={JOIN}
            opens={liveOpenDay(stop, liveReadDay(readAt))}
            cards={cards}
          />
        </PostSection>

        {(around.before !== null || around.after !== null) && (
          <nav className="ts-post-pager" aria-label={PAGER_LABEL}>
            {around.before !== null && <a href={around.before.href} className="ts-post-pager__card"><span className="ts-post-pager__stop">{pagerBeforeWords(around.before.stop)}</span><span className="ts-post-pager__place">{around.before.place}</span></a>}
            {around.after !== null && <a href={around.after.href} className="ts-post-pager__card ts-post-pager__card--next"><span className="ts-post-pager__stop">{pagerAfterWords(around.after.stop)}</span><span className="ts-post-pager__place">{around.after.place}</span></a>}
          </nav>
        )}

        <section aria-label={BOOK_BUTTON} className="ts-post-band"><p className="ts-post-band__line">{bookLine({ city: stop.place.city })}</p><a href={BOOK_HREF} className="ts-post-band__go">{BOOK_BUTTON}</a></section>

        <p className="ts-post__written ts-live-read">{liveReadWords(readAt)}</p>
      </div>
    </div>
  );
}
