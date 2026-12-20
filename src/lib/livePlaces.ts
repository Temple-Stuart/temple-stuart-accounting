/**
 * BLOG-01 (Alex, 2026-12-20) — PAST & UPCOMING EVENTS: the leaf of a stop page's events section (drawn by src/components/trip/LiveStopView.tsx,
 * its body src/components/trip/LivePlaces.tsx). It reads the stop's places (src/lib/liveStops.ts LiveStop.places, the reader's — BLOG-02, Alex
 * 2026-12-20: every place the stop's plan holds, been or still ahead, ITIN-01 (2026-12-20) none from a row marked Skipped; the places I'd been until then) and its
 * joins (liveJoinsOf, each in the Join me section's own words — liveJoinItemOf — with its button's facts, joinFactsOf). PURE: no prisma, nothing
 * of next, no react, no clock, no fetch — the page's day is read from the instant the sheet was read, handed in (BLOG-02). Every word is src/lib/liveStopWords.ts's or a formatter the page already reads: a day's span is the one
 * date module's (dateWords), a stay's nights the trip post's (nightsWords), stars the sheet's own (operations/ledger.ts ledgerStarsWords). Nothing
 * is added up here but the section's total, by the reader's one money rule (livePlaceMoneyOf).
 *
 *   livePlacesOf(stop, readAt)   null when the stop holds no place and no join — the section is not drawn; else (BLOG-02, 2026-12-20: `readAt`,
 *                the instant the sheet was read, handed in — the page's day is its day, liveReadDay, as the days' calendar reads it; livePlacesOf(stop) until then):
 *     holds      what it holds: a place, a join
 *     words      the section's tab, small heading, title and intro (liveSectionWords('picks', stop, holds)) — BLOG-02: its one title, whatever it holds; its intro by what it holds
 *     total      the places counted — every one — then their money against the plan, over the places that hold an actual against it —
 *                "7 places · $12.00 under plan"; null with no place. BLOG-02 (Alex, 2026-12-20): drawn at the title's right, on the head's row, never inside
 *                the h2 — `titleLine`, the title and the total on its line, the h2's words, stood here until then
 *     bubbles    Join me first when there is a join, then each TYPE — each its key, its words and its count
 *     opens      the bubble opened first: Join me when there is a join, else the first TYPE
 *     types      each TYPE's row: its account, its TYPE, its places counted, its money against the plan, and a card a place, in the reader's
 *                date order (BLOG-02) — a card's money against the plan with its chip, else its plan alone, and "Coming up" on a place still ahead
 *     joins      Join me's cards, soonest first (liveJoinsOf's order: each day of the stop in turn, a day's by the journal's clock):
 *                each what the Join me section drew, its button's facts, and its row's account and TYPE (the view's ink reads them)
 *   livePlaceMapHref(vendor, city)   the place in Google Maps: a plain link, the search's documented URL with the vendor and the city,
 *                                    encoded — no key and no request
 */

import { liveJoinsOf, livePlaceMoneyOf, type LiveStop, type LiveStopVendor } from './liveStops'; // ITIN-01 (2026-12-20): LiveStopVendor — LiveStopPlaceBeen until then
import { LIVE_EVENTS_COMING_UP, LIVE_EVENTS_JOIN, liveReadDay, liveSectionWords, livePlaceMoneyWords, livePlacePlanWords, livePlacesCountWords, livePlanWords, liveVisitsWords, type LiveEventsHolds, type LiveSectionWords } from './liveStopWords'; // BLOG-02 (2026-12-20): and the tag's word, the page's day and a place's plan alone
import { liveJoinItemOf, type LiveJoinItem } from './liveJoinWords';
import { joinFactsOf, type JoinFacts } from './liveJoinAct';
import { dateWords } from './experienceWords';
import { JOIN, nightsWords } from './tripPostPageWords';
import { PLACE_JOIN } from './wasHereWords';
import { ledgerStarsWords } from './operations/ledger';

/** The Join me bubble's key; a TYPE's is TYPE_KEY and its place among the TYPES. */
export const LIVE_PLACES_JOIN_KEY = 'join';
const TYPE_KEY = 'type-';

/** Google Maps' search URL — a plain link, opened in a new tab: no key, no request from this page. */
export const LIVE_PLACES_MAP_SEARCH = 'https://www.google.com/maps/search/?api=1&query=';

/** A bubble: its key, its words and its count. */
export interface LivePlacesBubble { key: string; label: string; count: number }

/**
 * A place's card: its name, its stars, its dates, its visits (a stay: its nights — BLOG-02, Alex 2026-12-20: and none on any other place none of
 * whose rows went, its dates alone), its money, its tag, its map link, and the day it opens. BLOG-02 (2026-12-20): its money is what it cost
 * against the plan — its line and its under or over chip (its words, its sign) — or, where it holds no actual against the plan, its plan alone,
 * its line and no chip; none with neither ({ line, chip, sign } against the plan, or none, until then). Its tag: "Coming up" on a place whose
 * first day is after the page's day; none on any other.
 */
export interface LivePlaceCard {
  vendor: string;
  stars: string | null;
  dates: string;
  visits: string | null;
  money: { line: string; chip: { text: string; sign: string } | null } | null;
  tag: string | null;
  map: string;
  day: string;
}

/** A TYPE's row: its key, its account, its TYPE, its places counted, its money against the plan (null when no place holds money), and its cards. */
export interface LivePlacesType { key: string; category: string; kind: string; count: string; money: string | null; cards: LivePlaceCard[] }

/** A Join me card: what the Join me section drew, its button's facts, and its row's account and TYPE. */
export interface LivePlacesJoin { item: LiveJoinItem; facts: JoinFacts; category: string | null; kind: string }

/** The section: what it holds, its words, its total (BLOG-02, 2026-12-20: drawn beside the title — its title's line, `titleLine`, until then), its bubbles and the one opened first, its TYPES' rows and Join me's cards. */
export interface LivePlacesWords {
  holds: LiveEventsHolds;
  words: LiveSectionWords;
  total: string | null;
  bubbles: LivePlacesBubble[];
  opens: string;
  types: LivePlacesType[];
  joins: LivePlacesJoin[];
}

/** A place in Google Maps: the search URL, its query the vendor and the city joined as a place's parts are, encoded. */
export const livePlaceMapHref = (vendor: string, city: string): string => `${LIVE_PLACES_MAP_SEARCH}${encodeURIComponent(`${vendor}${PLACE_JOIN}${city}`)}`;

/** BLOG-02 (Alex, 2026-12-20): a place's money in the page's words — against the plan, its line and its chip; else its plan alone, its line and no chip; else none. */
const moneyOf = (place: LiveStopVendor): LivePlaceCard['money'] => {
  if (place.money !== null) {
    const words = livePlaceMoneyWords(place.money);
    return { line: words.line, chip: { text: words.chip, sign: words.sign } };
  }
  return place.planCents === null ? null : { line: livePlacePlanWords(place.planCents), chip: null };
};

/** A place's card, in the page's words — `today`, the page's day (BLOG-02, 2026-12-20). */
const cardOf = (place: LiveStopVendor, city: string, today: string): LivePlaceCard => ({
  vendor: place.vendor,
  stars: place.stars === null ? null : ledgerStarsWords(place.stars),
  dates: dateWords(place.first, place.last),
  visits: place.nights !== null ? nightsWords(place.nights) : place.visits === 0 ? null : liveVisitsWords(place.visits), // BLOG-02 (2026-12-20): none on a place none of whose rows went — `place.nights === null ? liveVisitsWords(place.visits) : nightsWords(place.nights)` until then
  money: moneyOf(place), // BLOG-02 (2026-12-20): `place.money === null ? null : livePlaceMoneyWords(place.money)` until then
  tag: place.first > today ? LIVE_EVENTS_COMING_UP : null, // BLOG-02 (2026-12-20): a place whose first day is after the page's day
  map: livePlaceMapHref(place.vendor, city),
  day: place.first,
});

/** The events section of a stop, in its words — null when it holds no place and no join. BLOG-02 (2026-12-20): `readAt`, the instant the sheet was read — the page's day is its day (liveReadDay), and an instant that is no ISO text in UTC is refused by name there. */
export function livePlacesOf(stop: Pick<LiveStop, 'places' | 'place' | 'days' | 'costs' | 'parts' | 'hours' | 'state'>, readAt: string): LivePlacesWords | null {
  const today = liveReadDay(readAt);
  const joins: LivePlacesJoin[] = liveJoinsOf(stop).map(({ day, item }) => ({ item: liveJoinItemOf(day, item), facts: joinFactsOf(item), category: item.row.category, kind: item.row.kind }));
  const holds: LiveEventsHolds = { places: stop.places.length > 0, joins: joins.length > 0 };
  if (!holds.places && !holds.joins) return null;
  const types: LivePlacesType[] = stop.places.map((type, at) => ({
    key: `${TYPE_KEY}${at}`,
    category: type.category,
    kind: type.kind,
    count: livePlacesCountWords(type.places.length),
    money: type.money === null ? null : livePlanWords(type.money),
    cards: type.places.map((place) => cardOf(place, stop.place.city, today)),
  }));
  const placed = stop.places.flatMap((type) => type.places);
  const money = livePlaceMoneyOf(placed.flatMap((place) => (place.money === null ? [] : [place.money])));
  const total = placed.length === 0 ? null : money === null ? livePlacesCountWords(placed.length) : `${livePlacesCountWords(placed.length)}${JOIN}${livePlanWords(money)}`;
  const words = liveSectionWords('picks', stop, holds);
  const bubbles: LivePlacesBubble[] = [
    ...(holds.joins ? [{ key: LIVE_PLACES_JOIN_KEY, label: LIVE_EVENTS_JOIN, count: joins.length }] : []),
    ...types.map((type, at) => ({ key: type.key, label: type.kind, count: stop.places[at].places.length })),
  ];
  return { holds, words, total, bubbles, opens: holds.joins ? LIVE_PLACES_JOIN_KEY : types[0].key, types, joins }; // BLOG-02 (2026-12-20): `titleLine: total === null ? words.title : `${words.title} ${total}`,` after the total until then
}
