/**
 * LiveStopView (BLOG-LIVE-01, Alex, 2026-12-04) — a stop's page, the body of /my-trip/<id> — PASTLIVE-01 (2026-12-08): every trip's, the typed log's too (a live stop's, a stop after the trip log's last, until then)
 * (src/app/my-trip/[id]/page.tsx): the stop worked out from the Time sheet's own rows (src/lib/liveStops.ts), drawn in the trip
 * post's own format. It wears the trip post's classes — src/app/globals.css's .ts-post port, not a rule of which changes — the way
 * TripPostView.tsx wears them, and the live stop's own (.ts-live…, its root .ts-live) where the port has none. Top down:
 *   · the way back and the stop's number — no "of": the typed pages cannot count a live stop yet; STOPPAGE-02 (Alex, 2026-12-21): the way back alone, in its row — the stop's number beside it until then;
 *   · the head — the title (worked out; STOPPAGE-01, 2026-12-21: the eyebrow above it, "My trip · Stop N", until then), the line under it (SUMMARY-02, 2026-12-06: the stop's published why summary,
 *     only when there is one — the stay row's WHY until then), the place and
 *     the dates (STOPPAGE-02, Alex, 2026-12-21: and the state's line with its count, until then); beside it the stop's photo, when it has one — HOME-LIVE-01 (2026-12-05): drawn as TripPostView draws a typed stop's, from `image` (src/lib/wasHere.ts LIVE_STOP_IMAGES, resolved by the page); null → no figure and no frame, and nothing stands in ("No photo and no frame: a row holds none, and nothing stands in for one" until then);
 *   · no owner's control — BLOGHOME-01 (Alex, 2026-12-22): the owner's panel (SUMMARY-02, 2026-12-06: StopSummaryPanel.tsx) stood here, under the head and its photo, until then — a client
 *     piece that asked the owner-only stop-summary route once mounted; it is mounted on Home's "Your blog" card now, for the stop picked there (src/components/home/HomeBlog.tsx), and this page asks that route no more;
 *   · the four figures — the typed pages' four, under their labels (BLOG-FORMAT-01, 2026-12-05) — STOPPAGE-01 (Alex, 2026-12-21): each its label and its bubble (under, over or on plan; src/lib/liveStopWords.ts liveTileWords) on one row, then its Budget and its Actual, with no note; under them — PASTLIVE-01 (2026-12-08) — a typed stop's own parts (`own`, resolved by the page): its line, the event it was around, DID and LEARNED, drawn as TripPostView draws them, with its classes and its words, and only when one of the four holds something; the tabs (TripPostTabs.tsx, as it is);
 *   · the day he aims for — MYTIME-01 (2026-12-08): its title, "How I spend my time.", and its own line, no hour count (ACCTYPE-01, 2026-12-08: an average day's hours to the nearest hour and the typed post's tail, until then; the count of its parts when no day holds hours, as it was); one bar of the day's TYPES, each as wide as its minutes a day, each in its own ink; under it each account's name, then its types, each with its share of the stay's hours (its minutes a day until then) — drawn when a type has hours (DAYBAR-01, 2026-12-07: the parts, each in its category's ink, and a key line per category, until then); SUMMARY-02 (2026-12-06): and under it, in the same section, The focus and The life as published — each its label, its title and its text, TripPostView's routine card in its pair, only the published ones, focus first — the section drawn when a part has hours or a card is published (FOCUS-01's cards of every typed what and notes until then);
 *   · the events — BLOG-01 (Alex, 2026-12-20): Past & Upcoming Events, the places on the stop's plan and Join me in one section (src/lib/livePlaces.ts, its body LivePlaces.tsx): a bubble a kind of spending, Join me first when there is a join, one row at a time, a card a place with what it cost against the plan, and Join me's cards; drawn when the stop holds a place or a join. BLOG-02 (Alex, 2026-12-20): its one title, the total at its right (PostSection's `beside`, never inside the h2 — on the title's line until then), and every place the stop's plan holds, been or still ahead, a place never gone with its plan (the places been alone until then). Until then two sections: Join me, first (HOST-04, 2026-12-18), and the places he picked — ACCTYPE-01 (2026-12-08): each account, then each TYPE with its places, each place once, a link that opens its first day (every row with a vendor under its part of the day until then); not drawn when no
 *     day row held a vendor;
 *   · the days (LiveStopJournal.tsx) — BLOG-01 (2026-12-20): before what it costs, after it until then; MYWORDS-01 (Alex, 2026-12-08): in the typed post's own words and entry markup, opening on the newest day that holds a recorded item (on liveOpenDay's day while none does): a day's name and its place among the days, its week's line, and its items — each row of the day that holds a record, went or skipped, a day row or (DAYCOST-01, 2026-12-07) a cost row on the one day it happens, in clock order (src/lib/liveStops.ts liveDayItemsOf): its TYPE, its name, its clock, the skipped word on a skipped one, and its own words as typed, its WHY under its label (ITIN-01, Alex 2026-12-20: its WHY alone, and the section in the itinerary's own words, liveSectionWords('journal') — its WHY, NOTES and WHAT under their labels, in the typed post's words, until then) (src/lib/liveStopWords.ts liveWordItemOf); DAYCAL-01 (2026-12-19): the open day's items stand as bars on the day's hours — each placed by the calendar's own extent rules and lanes, in its TYPE's ink of the hours bar or plain where its TYPE has none, both its clocks said where its extent is exact, and a hosted one wearing a mark that opens the events section on Join me (BLOG-01, 2026-12-20: the join section until then) (src/lib/liveDayBars.ts liveDayBarsOf, asked on :134) — one under another, in a list, until then;
 *     DAYS-03 (2026-12-07) until then: opening on the newest day whose paragraph was published, the week's published title, the day's published paragraph, and its chips, the places and the cost rows marked went. Until DAYS-03 each day's rows as cards in clock order: the kind and its hours, the place, the WHY, how it went and what got done (DAYNOTES-01), its budget, its tag, a map link;
 *   · what it costs — ACCTYPE-01 (2026-12-08): the ledger, each account and each TYPE with its budget and its actual, a dash where none, then the whole stop's (the bookings, the day's parts and the total until then); and the budget by category, by account, not drawn when there is no budget a day — STOPPAGE-02 (Alex, 2026-12-21): a client piece (LiveShareCard.tsx) that opens on the totals, with a Total / Daily switch, each row handed its ink; drawn here until then, the rate a day under its label, a note under it, and each row its sum and what it spent;
 *   · the stop before and the stop after, and the band — STOPPAGE-01 (2026-12-21): and the line that said when the sheet was read, until then.
 * Sections are drawn by the trip post's one component (TripPostView.tsx PostSection), each numbered by its place among the sections
 * drawn; a tab whose section is not drawn is not drawn. Nothing is drawn empty. STOPPAGE-01 (Alex, 2026-12-21): a section draws its tab and its title alone — its numbered small heading and its intro were drawn until then.
 *
 * ITS HOOKS are its own — data-live-stop (the id), data-live-stop-state, data-live-day, data-live-pick, data-live-summary (SUMMARY-02, 2026-12-06: each published card, by its kind — FOCUS-01's data-live-said-card until then); DAYS-03 (2026-12-07): data-live-row and data-live-said (DAYNOTES-01) left with the row cards. The two shared
 * components keep the one hook they carry, data-trip-post-section, on a section and on the tabs (Alex's answer in the session,
 * 2026-12-05: both stay exactly as they are); this file types no data-trip-post attribute of its own.
 *
 * PURE and server-safe: props in, markup out — the published summaries are a prop (the page's, from the one loader); the published days were one too (DAYS-03, 2026-12-07) until MYWORDS-01 (2026-12-08), and nothing draws them now; the owner's panel
 * asked for its own, after mount, until BLOGHOME-01 (Alex, 2026-12-22): it left for Home, and nothing mounted here asks for a summary. No clock — the day the days open on is the newest one that holds a recorded item (the newest published one's until MYWORDS-01), or read from the instant the sheet was read. Every
 * word is read from src/lib/liveStopWords.ts or the trip post's own leaves: none is typed here. The page adds nothing up: every
 * figure is the reader's.
 */

// MYWORDS-01 (2026-12-08): PublishedDays (src/lib/stopDaysRead.ts), the stop's published days, was imported on this line until then; DAYS-03 (2026-12-07): react's ReactNode, the row cards' alone, until then
import type { WasHereImage } from '@/lib/wasHere'; import type { Experience } from '@/lib/experiences'; // PASTLIVE-01 (2026-12-08): the event of a typed stop's own parts — on this line, so no line below moves
import { liveDayItemsOf, liveJournalOpenDay, liveRowFilled, type LiveStop } from '@/lib/liveStops';
import {
  LIVE_FOCUS_LABEL, LIVE_LIFE_LABEL, LIVE_SECTION_KEYS, liveDatesWords, liveHoursBarWords, liveHoursKeyWords, liveLedgerWords, livePlaceLine, liveReadDay,
  liveSectionWords, liveShareWords, liveTileWords, // STOPPAGE-01 (2026-12-21): liveReadWords, the read line's words, left this list with the line · STOPPAGE-02 (2026-12-21): liveStateWords, the state's line's, left it with the line
  liveTitleWords, liveWeekWords, type LiveSectionKey, LIVE_EVENTS_EARLIER, LIVE_EVENTS_JOIN, LIVE_EVENTS_LATER, type LiveSectionWords, // BLOG-01 (2026-12-20): the events section's words the view hands its body, the JOIN mark's word, and a section's words' shape — on this line, so no line below moves · BLOG-04 (2026-12-21): LIVE_EVENTS_MAP, a place's map link's words, left this list with the places' cards · DAYCAL-01 (2026-12-19): liveWordItemOf left this list — the day's bars ask it now (src/lib/liveDayBars.ts), and nothing else here read it
} from '@/lib/liveStopWords';
import type { PublishedSummary } from '@/lib/stopSummaryRead'; import { LIVE_PLACES_JOIN_KEY, livePlacesOf } from '@/lib/livePlaces'; import LivePlaces from './LivePlaces'; // BLOG-01 (2026-12-20): the events section — its leaf and its body, which draws Join me's cards and their join buttons; HOST-04's joins (liveJoinsOf), an entry's words (liveJoinItemOf) and, HOST-05c's, its button and its facts (LiveJoinButton, joinFactsOf) were imported on this line until then, and are the leaf's and the body's now
import { dateWords, experienceWindowLine, weekdayWords } from '@/lib/experienceWords';
import { listWords } from '@/lib/wasHereWords'; // STOPPAGE-02 (2026-12-21): stopWords, the stop's number beside the way back, left this list with it
import { bookLine, dayLabel } from '@/lib/tripPostWords'; // STOPPAGE-01 (2026-12-21): postEyebrow, the line above the title, left with it — and numberedEyebrow, a section's numbered small heading, the next line's list
import { calendarSeats, weekdayDates } from '@/lib/tripFigures';
import { EARLIER_DAY, JOIN, LATER_DAY, PAGER_LABEL, TABS_LABEL, calendarDayWords, dayOfWords, daysWords, eventKindWords, pagerAfterWords, pagerBeforeWords, type StopAround } from '@/lib/tripPostPageWords';
import TripPostTabs from './TripPostTabs';
import LiveStopJournal, { type LiveJournalDay, type LiveJournalWeek } from './LiveStopJournal'; import { liveDayBarsOf } from '@/lib/liveDayBars'; // DAYCAL-01 (2026-12-19): a day's items as bars on its hours — on this line, so no line below moves
import LiveShareCard from './LiveShareCard'; import LiveReels from './LiveReels'; import type { StopReel } from '@/lib/stopReels'; // STOPPAGE-02 (2026-12-21): the budget by category, a client piece — on this line, so no line below moves · REELS-01 (2026-12-22): the reel series, a client piece, and a reel's type — on this line too
import { BOOK_BUTTON, BOOK_HREF, DID, LEARNED, POST_BACK, POST_BACK_HREF, PostSection } from './TripPostView'; import { ArrowDown, ArrowUp } from 'lucide-react'; // STOPPAGE-01 (2026-12-21): a figure's bubble's arrows — lucide-react's, as a Join me card's map pin is (LivePlaces.tsx) — on this line, so no line below moves

/** The inks of the day's TYPES (ACCTYPE-01, 2026-12-08): a type's ink is this list at its place among the day's types — every account's in turn, in the order the reader's hours hold them — the seventh wearing the first again; the port's own classes, as colours only. A part's, by its category's place among the stop's categories (DAYBAR-01, 2026-12-07), until then; by a part's own place among the parts before that. */
export const LIVE_STOP_PART_INKS = ['meals', 'activity', 'focus', 'sleep', 'entertainment', 'moto'] as const;
/** ACCTYPE-01 (2026-12-08): an account's ink in "Budget by category", by its slot (src/lib/liveStops.ts LIVE_STOP_ACCOUNT_ORDER) — the flight, the stay, ground transport, meals, activities: five, one of each colour the port's inks hold; the port's own classes, as colours only. SHOWALL-01 (Alex, 2026-12-09): an account's ink is this list at its slot modulo the list's length — the sixth wearing the first again, as the day's types' inks do (LIVE_STOP_PART_INKS); at its slot alone until then. LIVE_STOP_COST_INKS, a cost row's ink by its role, stood above until then, and a part wore its category's. */
export const LIVE_STOP_ACCOUNT_INKS = ['flight', 'stay', 'entertainment', 'meals', 'sleep'] as const;

const inkClass = (ink: string): string => `ts-post-ink--${ink}`;
// ACCTYPE-01 (2026-12-08): partInk, a part's ink by its category's place among the stop's categories (livePartCategories), stood here; it went with the parts' bar, key and split rows.

/** Each section's id — what its tab opens. */
export const LIVE_SECTION_IDS: Readonly<Record<LiveSectionKey, string>> = { routine: 'live-routine', picks: 'live-picks', costs: 'live-costs', journal: 'live-journal', reels: 'live-reels' }; // REELS-01 (Alex, 2026-12-22): 'live-reels', the reel series' · BLOG-01 (2026-12-20): 'live-join' went with its section — the events keep 'live-picks' (HOST-04, 2026-12-18: and the first section's, 'live-join', until then)
/** Each section's hook on the shared section component — the typed page's own word for the section that holds the same thing. */
const SECTION_HOOKS: Readonly<Record<LiveSectionKey, string>> = { routine: 'routine', picks: 'picks', costs: 'cost', journal: 'days', reels: 'reels' }; // REELS-01 (Alex, 2026-12-22): 'reels', the reel series' own word · BLOG-01 (2026-12-20): 'join' went with its section — the events keep 'picks' (HOST-04, 2026-12-18: and the first section's, its own word, until then)

// DAYS-03 (2026-12-07): OUT, a link out of the page (a new tab, nothing of this page handed to it), stood here until then — the row cards' tag and map links, its only wearers, left with them.

/** PASTLIVE-01 (2026-12-08): a typed stop's own parts — its line, the event it was around, what he did and what he learned — as TripPostView draws them (src/app/my-trip/[id]/page.tsx resolves them from the stop's typed row). */
export type LiveStopOwn = { line: string | null; event: Experience | null; did: readonly string[]; learned: readonly string[] };

export default function LiveStopView({ stop, readAt, around, image, summary, own, reels }: {
  stop: LiveStop;
  /** The instant the sheet was read, ISO text in UTC. */
  readAt: string;
  /** The stop before and the stop after, each or null. */
  around: { before: StopAround | null; after: StopAround | null };
  /** HOME-LIVE-01 (2026-12-05): the stop's photo — its entry in src/lib/wasHere.ts LIVE_STOP_IMAGES, resolved by the page — or null: then no figure is drawn. Required: the page states it. */
  image: WasHereImage | null;
  /** SUMMARY-02 (2026-12-06): the stop's published summaries — the line under its title and its two cards, each null until published (src/lib/stopSummaryRead.ts, read by the one loader). Required: the page states it. */
  summary: PublishedSummary;
  /** PASTLIVE-01 (2026-12-08): a typed stop's own parts — or null, for a stop of no typed row: then none is drawn. Required: the page states it. */
  own: LiveStopOwn | null; reels: StopReel[]; // REELS-01 (Alex, 2026-12-22): the stop's reel series — its saved reels by day (src/lib/stopReelsRead.ts, read by the one loader), an empty list when it holds none: then no section is drawn. Required: the page states it.
}) {
  const placeLine = livePlaceLine(stop.place);
  // STOPPAGE-02 (2026-12-21): the state's line and its count — `const state = liveStateWords(stop);` — were asked here until then; the page draws neither now
  const tiles = liveTileWords(stop);
  // PASTLIVE-01 (2026-12-08): a typed stop's own parts, drawn as TripPostView draws them — only when one of the four holds something
  const ownParts = own !== null && (own.line !== null || own.event !== null || own.did.length > 0 || own.learned.length > 0) ? own : null;
  // ACCTYPE-01 (2026-12-08): the day by account and TYPE is the reader's (stop.hours, stop.picks) — its types in the bar's order, every account's in turn, each its ink by its place among them; dayRows, each part's category asked at render (livePartCategories), the day's key by category (liveRoutineKey) and the parts' picks and the costs card's total (liveTotalWords) stood here until then
  const dayTypes = stop.hours.flatMap((account) => account.types).map((type, at) => ({ type, ink: inkClass(LIVE_STOP_PART_INKS[at % LIVE_STOP_PART_INKS.length]) })); const typeInks = stop.hours.flatMap((account) => account.types.map((type) => ({ category: account.category, kind: type.kind }))).map((held, at) => ({ category: held.category, kind: held.kind, ink: dayTypes[at].ink })); const typeInkOf = (row: { category: string | null; kind: string }): string | null => { const held = typeInks.find((one) => one.category === row.category && one.kind === row.kind); return held === undefined ? null : held.ink; }; // DAYCAL-01 (2026-12-19): A TYPE'S INK BY ITS CATEGORY AND KIND — worked out once, here, from the stop's hours in the bar's own order, each the ink dayTypes gives the same place; a row whose TYPE holds no hours has NO ink, said as null — a state of its own, never another TYPE's ink
  const hoursKey = stop.hours.map((account, a) => {
    const first = stop.hours.slice(0, a).reduce((n, before) => n + before.types.length, 0);
    return { category: account.category, types: dayTypes.slice(first, first + account.types.length) };
  });
  const share = liveShareWords(stop);
  const ledger = liveLedgerWords(stop);
  // SUMMARY-02 (2026-12-06): The focus and The life as published, focus first — only the published ones (FOCUS-01's cards of every typed what and notes until then)
  const hasHours = stop.hours.some((account) => account.types.length > 0);
  const summaryCards = ([['focus', LIVE_FOCUS_LABEL, summary.focus], ['life', LIVE_LIFE_LABEL, summary.life]] as const).flatMap(([kind, label, words]) => (words === null ? [] : [{ kind, label, words }]));

  // the sections drawn, in the page's order — each numbered by its place among them, each with the id its tab opens; SUMMARY-02 (2026-12-06): the routine section when a part has hours or a card is published; BLOG-01 (2026-12-20): the events when the stop holds a place he has been or a join — worked out once, here, by its leaf (null: neither, and the section is not drawn). HOST-04 (2026-12-18) until then: the join section only when the stop held a join, its joins worked out here, each in its leaf's words, with (HOST-05c, 2026-12-20) its button's facts; and the picks when a day row held a vendor
  const events = livePlacesOf(stop); const drawn = LIVE_SECTION_KEYS.filter((key) => (key !== 'routine' || hasHours || summaryCards.length > 0) && (key !== 'picks' || events !== null) && (key !== 'reels' || reels.length > 0)); // REELS-01 (Alex, 2026-12-22): the reel series ONLY when the stop holds a reel · BLOG-04 (2026-12-21): the events when the stop holds a join — the hosted events alone; livePlacesOf(stop, readAt), the page's day a place's "Coming up", until then
  const sectionWords = (key: LiveSectionKey): LiveSectionWords => { if (key !== 'picks') return liveSectionWords(key, stop); if (events === null) throw new Error('LiveStopView: the events section is asked for, and the stop holds no place he has been and no join'); return events.words; }; // BLOG-01 (2026-12-20): a section's words — the events' its leaf's (BLOG-02, 2026-12-20: its title alone — its total is drawn beside it; `{ ...events.words, title: events.titleLine }`, the total on the title's line, until then); every other the words leaf's
  const head = (key: LiveSectionKey) => {
    const words = sectionWords(key);
    return { id: LIVE_SECTION_IDS[key], label: words.tab, first: drawn[0] === key, hook: SECTION_HOOKS[key], eyebrow: null, title: words.title, intro: null }; // STOPPAGE-01 (Alex, 2026-12-21): its tab and its title alone — no small heading and no intro; `eyebrow: numberedEyebrow(drawn.indexOf(key) + 1, words.eyebrow)` and `intro: words.intro` until then
  };
  // ACCTYPE-01 (2026-12-08): an account's ink, by its slot — shareInk, a cost row's by its role and a part's by its category, until then
  const slotInk = (slot: number): string => {
    const ink = LIVE_STOP_ACCOUNT_INKS[slot % LIVE_STOP_ACCOUNT_INKS.length];
    if (ink === undefined) throw new Error(`LiveStopView: the slot ${slot} holds no ink`);
    return inkClass(ink);
  };
  // ACCTYPE-01 (2026-12-08): a ledger amount, named by its column for a screen reader (the head row is hidden from one), as the front door's two columns name theirs (src/components/landing/WasHereSection.tsx LiveCosts)
  const ledgerAmount = (head: string, column: 'budget' | 'actual', value: { text: string; none: boolean }) => (
    <p className={value.none ? `ts-live-ledger__amount ts-live-ledger__amount--${column} ts-live-ledger__amount--none` : `ts-live-ledger__amount ts-live-ledger__amount--${column}`} aria-label={`${head} ${value.text}`}>{value.text}</p>
  );

  // the days, in the words they are drawn in: every day, its place among them, its week
  const dates = stop.days.map((day) => day.date);
  const weekOf = (date: string) => {
    const week = stop.weeks.find((w) => w.first <= date && date <= w.last);
    if (week === undefined) throw new Error(`LiveStopView: ${date} is in no week of the stop`);
    return week;
  };
  // MYWORDS-01 (2026-12-08): the published words (DAYS-03, 2026-12-07: the `journal` prop, its paragraphs by date and its week titles by number, each found by a date or a week the stop holds — storyOf and titleOf) were drawn from here until then; the loader still reads them, and nothing draws them
  const journalDays: LiveJournalDay[] = stop.days.map((day) => {
    const week = weekOf(day.date);
    return {
      date: day.date,
      label: dayLabel(day.date),
      seat: calendarDayWords(day.date),
      place: dayOfWords(day.n, stop.days.length),
      week: liveWeekWords(week),
      // MYWORDS-01 (Alex, 2026-12-08): the day's items, each in its own words (liveWordItemOf) — SHOWALL-01 (Alex, 2026-12-09): every item of the day (liveDayItemsOf: its rows and the cost rows that happen on it, in clock order), each with its state — none when it went, skipped, else planned; only those whose row holds a record (liveRowFilled), went or skipped, until then: its TYPE, never a part's label or a cost word, its name, its clock, its state, and its WHY as typed (ITIN-01, 2026-12-20: its WHY, NOTES and WHAT until then). The chips until then (DAYCOST-01 and DAYS-03, 2026-12-07): a place marked went under its part's label, a cost row that went under the page's own cost word, its notes and what never drawn
      ...liveDayBarsOf(liveDayItemsOf(stop, day), typeInkOf, { tab: LIVE_EVENTS_JOIN, href: `#${LIVE_SECTION_IDS.picks}` }), // BLOG-01 (2026-12-20): the JOIN mark says Join me and opens the events, which open on Join me when there is a join — the join section's tab and its href, `{ tab: liveSectionWords('join', stop).tab, href: `#${LIVE_SECTION_IDS.join}` }`, until then // DAYCAL-01 (2026-12-19): the day's items, its hour lines and its columns are liveDayBarsOf's — asked with the day's items, a row's ink, and the join section's tab words and href, which only an item whose row hands a hosted event reads; `items: liveDayItemsOf(stop, day).map(liveWordItemOf)`, a list of the items' words alone, until then
    };
  });
  const journalWeeks: LiveJournalWeek[] = stop.weeks.map((week) => ({ n: week.n, when: liveWeekWords(week), first: week.first })); // MYWORDS-01 (2026-12-08): its when alone — its published title (DAYS-03) until then
  // MYWORDS-01 (2026-12-08): the calendar opens on the newest day that holds a recorded item — SHOWALL-01 (2026-12-09): read from the stop's days, since every item is drawn now and the items drawn no longer tell (the days whose drawn items were any, until then) — while none does, on liveOpenDay's day, as it did; on the newest day whose paragraph was published (DAYS-03, 2026-12-07) until then. The row cards (each row's when-line and state, name, WHY, notes, what and foot) were drawn here until DAYS-03, one list a day.
  const opens = liveJournalOpenDay(stop, stop.days.filter((day) => liveDayItemsOf(stop, day).some((item) => liveRowFilled(item.row))).map((day) => day.date), liveReadDay(readAt));

  return (
    <div className="ts-post ts-live" data-live-stop={stop.id} data-live-stop-state={stop.state}>
      <div className="ts-post__inner ts-post__top">
        <div className="ts-post__crumb">
          <a href={POST_BACK_HREF} className="ts-post__back">{POST_BACK}</a>
          {/* STOPPAGE-02 (Alex, 2026-12-21): the stop's number — `<p className="ts-post__count">{stopWords(stop.number)}</p>` — stood here, beside the way back, until then */}
        </div>
        <div className="ts-post__hero">
          <header className="ts-post__head">
            {/* STOPPAGE-01 (2026-12-21): the line above the title — `<p className="ts-post__eyebrow">{postEyebrow(stop.number)}</p>`, "My trip · Stop N" — stood here until then */}
            <h1 className="ts-post__title">{liveTitleWords(stop)}</h1>
            {summary.why !== null && <p className="ts-post__dek">{summary.why}</p>}
            <p className="ts-post__meta"><span>{placeLine}</span><span>{liveDatesWords(stop)}</span></p>
            {/* STOPPAGE-02 (Alex, 2026-12-21): the state's line and its count — `<p className="ts-post__unwritten">{state.line} <b className="ts-live-count">{state.count}</b></p>` — stood here until then */}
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
        {/* BLOGHOME-01 (Alex, 2026-12-22): the owner's panel — `<StopSummaryPanel stopId={stop.id} />`, SUMMARY-02's — stood here, under the head and its photo, until then; it is mounted on Home's "Your blog" card, for the stop picked there (src/components/home/HomeBlog.tsx), and this page mounts no owner's control */}
        <div className="ts-post-tiles">
          {tiles.map((tile) => (
            <div key={tile.label} className="ts-post-tile">
              <div className="ts-live-figure__head"><p className="ts-post-tile__label">{tile.label}</p>{tile.kind === 'figures' && tile.bubble !== null && <p className={`ts-live-figure__bubble ts-live-figure__bubble--${tile.bubble.sign}`} aria-label={tile.bubble.name}>{tile.bubble.arrow === 'down' && <ArrowDown className="ts-live-figure__arrow" size={12} aria-hidden="true" />}{tile.bubble.arrow === 'up' && <ArrowUp className="ts-live-figure__arrow" size={12} aria-hidden="true" />}{tile.bubble.text}</p>}</div>
              {tile.kind === 'none' ? (
                <p className="ts-post-tile__value ts-post-tile__value--words">{tile.text}</p>
              ) : (
                <dl className="ts-live-figure__lines"><dt className="ts-live-figure__word">{tile.budget.word}</dt><dd className={tile.budget.none ? 'ts-live-figure__amount ts-live-figure__amount--none' : 'ts-live-figure__amount'}>{tile.budget.text}</dd><dt className="ts-live-figure__word">{tile.actual.word}</dt><dd className={tile.actual.none ? 'ts-live-figure__amount ts-live-figure__amount--none' : 'ts-live-figure__amount'}>{tile.actual.text}</dd></dl>
              )}
              {/* STOPPAGE-01 (Alex, 2026-12-21): each figure its label and its bubble on one row, then its Budget and its Actual; NOT_IN_LOG as before. UNTIL THEN its total (ts-post-tile__value, its unit where it had one) and the note under it, `<p className="ts-post-tile__note">` */}
            </div>
          ))}
        </div>
        {ownParts !== null && (
          <div className="ts-post-own">
            {ownParts.line !== null && <p className="ts-post-line">{ownParts.line}</p>}
            {ownParts.event !== null && (
              <div className="ts-post-event">
                <p className="ts-post-event__kind">{eventKindWords(ownParts.event)}</p>
                <p className="ts-post-event__name">{ownParts.event.name}</p>
                <p className="ts-post-event__venue">{ownParts.event.venue}</p>
                <p className="ts-post-event__window">{experienceWindowLine(ownParts.event)}</p>
              </div>
            )}
            {ownParts.did.length > 0 && (
              <section className="ts-post-list"><p className="ts-post-list__label">{DID}</p><p className="ts-post-list__text">{listWords(ownParts.did)}</p></section>
            )}
            {ownParts.learned.length > 0 && (
              <section className="ts-post-list"><p className="ts-post-list__label">{LEARNED}</p>{ownParts.learned.map((paragraph, i) => <p key={i} className="ts-post-list__text">{paragraph}</p>)}</section>
            )}
          </div>
        )}
      </div>

      <TripPostTabs label={TABS_LABEL} tabs={drawn.map((key) => ({ href: `#${LIVE_SECTION_IDS[key]}`, label: sectionWords(key).tab }))} />

      <div className="ts-post__inner ts-post__body">
        {/* BLOG-01 (2026-12-20): the join section — HOST-04's, first, its entries each ending with HOST-05c's join button — stood here; its entries are Join me's cards in the events section now */}
        {drawn.includes('routine') && (
          <PostSection {...head('routine')}>
            <div className="ts-post-stack">
              {hasHours && (
                <div className="ts-post-card">
                  <div className="ts-post-bar" role="img" aria-label={liveHoursBarWords(stop.hours)}>
                    {dayTypes.map((one, i) => <span key={i} className={`ts-post-bar__part ${one.ink}`} style={{ flexGrow: one.type.minutes }} />)}
                  </div>
                  {hoursKey.map((account, a) => (
                    <div key={a}>
                      <p className="ts-live-key__account">{account.category}</p>
                      <ul className="ts-post-key">
                        {account.types.map((one, i) => <li key={i} className="ts-post-key__item"><span className={`ts-post-dot ${one.ink}`} aria-hidden="true" />{liveHoursKeyWords(one.type)}</li>)}
                      </ul>
                    </div>
                  ))}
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

        {events !== null && drawn.includes('picks') && ( // BLOG-01 (2026-12-20): the events — its body a client piece, handed the leaf's words and each row's ink (typeInkOf); the picks' list, each account's TYPES and their places as links to their first days, until then · BLOG-02 (Alex, 2026-12-20): and its total at the title's right, a line of its own on the head's row — never inside the h2 (PostSection's `beside`); none with no place · BLOG-04 (Alex, 2026-12-21): Join me's cards alone, each with its ink — the places' total beside the title (`beside`, its line ts-live-events__total in ts-live-events__headline), each TYPE's row with its ink (`types`) and a place's map link's words (`map`, LIVE_EVENTS_MAP), until then
          <PostSection {...head('picks')}>
            <LivePlaces
              bubbles={events.bubbles}
              joinKey={LIVE_PLACES_JOIN_KEY}
              opens={events.opens}
              // BLOG-04 (2026-12-21): `types`, each TYPE's row with its ink (typeInkOf), handed here until then — on this line, so no line below moves
              joins={events.joins.map((join) => ({ ...join, ink: typeInkOf(join) }))}
              journal={`#${LIVE_SECTION_IDS.journal}`}
              // BLOG-04 (2026-12-21): `map`, a place's map link's words (LIVE_EVENTS_MAP), handed here until then — on this line, so no line below moves
              earlier={LIVE_EVENTS_EARLIER}
              later={LIVE_EVENTS_LATER}
            />
          </PostSection>
        )}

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
            opens={opens}
          />
        </PostSection>

        <PostSection {...head('costs')}>
          <div className="ts-post-costs">
            <div className="ts-post-card">
              <div className="ts-live-ledger__row ts-live-ledger__row--head" aria-hidden="true">
                <p className="ts-live-ledger__col ts-live-ledger__col--budget">{ledger.heads.budget}</p>
                <p className="ts-live-ledger__col">{ledger.heads.actual}</p>
              </div>
              {ledger.accounts.map((account, a) => (
                <div key={a}>
                  <p className={a === 0 ? 'ts-post-card__label ts-live-ledger__label ts-live-ledger__label--first' : 'ts-post-card__label ts-live-ledger__label'}>{account.category}</p>
                  {account.lines.map((line, i) => (
                    <div key={i} className="ts-live-ledger__row">
                      <p className="ts-live-ledger__type">{line.name}</p>
                      {ledgerAmount(ledger.heads.budget, 'budget', line.budget)}
                      {ledgerAmount(ledger.heads.actual, 'actual', line.actual)}
                    </div>
                  ))}
                </div>
              ))}
              <div className="ts-live-ledger__row ts-live-ledger__row--whole">
                <p className="ts-live-ledger__type">{ledger.whole.name}</p>
                {ledgerAmount(ledger.heads.budget, 'budget', ledger.whole.budget)}
                {ledgerAmount(ledger.heads.actual, 'actual', ledger.whole.actual)}
              </div>
            </div>
            {/* STOPPAGE-02 (Alex, 2026-12-21): the budget by category — LiveShareCard.tsx, a client piece, opening on Total with a Total / Daily switch; the view hands it the leaf's words and each row's ink (slotInk), and it draws the label, the headline, the bar, the rows and the foot. Drawn here until then: the rate a day under the label, the note under it (ts-post-rate__note), and each row its name, its sum (ts-live-split__sum) and what it spent (ts-live-split__spent) beside its rate */}
            {share !== null && <LiveShareCard share={{ ...share, rows: share.rows.map((row) => ({ ...row, ink: slotInk(row.slot) })) }} />}
          </div>
        </PostSection>

        {/* BLOG-01 (2026-12-20): the days stood here, after what it costs, until they came before it */}
        {drawn.includes('reels') && <PostSection {...head('reels')}><LiveReels reels={reels} label={sectionWords('reels').title} earlier={LIVE_EVENTS_EARLIER} later={LIVE_EVENTS_LATER} /></PostSection>}{/* REELS-01 (Alex, 2026-12-22): THE REEL SERIES — the fifth section and the last, after what it costs and before the pager, drawn ONLY when the stop holds a reel (`drawn`); its body a client piece, src/components/trip/LiveReels.tsx, in the Join me row's own rail (LivePlaces.tsx Row), its arrows named as Join me's — on this line, where a blank line stood, so no line below moves */}
        {(around.before !== null || around.after !== null) && (
          <nav className="ts-post-pager" aria-label={PAGER_LABEL}>
            {around.before !== null && <a href={around.before.href} className="ts-post-pager__card"><span className="ts-post-pager__stop">{pagerBeforeWords(around.before.stop)}</span><span className="ts-post-pager__place">{around.before.place}</span></a>}
            {around.after !== null && <a href={around.after.href} className="ts-post-pager__card ts-post-pager__card--next"><span className="ts-post-pager__stop">{pagerAfterWords(around.after.stop)}</span><span className="ts-post-pager__place">{around.after.place}</span></a>}
          </nav>
        )}

        <section aria-label={BOOK_BUTTON} className="ts-post-band"><p className="ts-post-band__line">{bookLine({ city: stop.place.city })}</p><a href={BOOK_HREF} className="ts-post-band__go">{BOOK_BUTTON}</a></section>

        {/* STOPPAGE-01 (2026-12-21): the line that said when the sheet was read — `<p className="ts-post__written ts-live-read">{liveReadWords(readAt)}</p>` — stood here until then */}
      </div>
    </div>
  );
}
