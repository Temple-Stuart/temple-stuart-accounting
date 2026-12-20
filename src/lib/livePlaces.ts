/**
 * BLOG-01 (Alex, 2026-12-20) — PAST & UPCOMING EVENTS: the leaf of a stop page's events section (drawn by src/components/trip/LiveStopView.tsx,
 * its body src/components/trip/LivePlaces.tsx). It reads the stop's places I've been (src/lib/liveStops.ts LiveStop.places, the reader's) and its
 * joins (liveJoinsOf, each in the Join me section's own words — liveJoinItemOf — with its button's facts, joinFactsOf). PURE: no prisma, nothing
 * of next, no react, no clock, no fetch. Every word is src/lib/liveStopWords.ts's or a formatter the page already reads: a day's span is the one
 * date module's (dateWords), a stay's nights the trip post's (nightsWords), stars the sheet's own (operations/ledger.ts ledgerStarsWords). Nothing
 * is added up here but the section's total, by the reader's one money rule (livePlaceMoneyOf).
 *
 *   livePlacesOf(stop)   null when the stop holds no place I've been and no join — the section is not drawn; else:
 *     holds      what it holds: a place, a join
 *     words      the section's tab, small heading, title and intro by what it holds (liveSectionWords('picks', stop, holds))
 *     total      the places counted, then their money against the plan — "7 places · $12.00 under plan"; null with no place
 *     titleLine  the title, and the total on its line
 *     bubbles    Join me first when there is a join, then each TYPE — each its key, its words and its count
 *     opens      the bubble opened first: Join me when there is a join, else the first TYPE
 *     types      each TYPE's row: its account, its TYPE, its places counted, its money against the plan, and a card a place
 *     joins      Join me's cards, soonest first (liveJoinsOf's order: each day of the stop in turn, a day's by the journal's clock):
 *                each what the Join me section drew, its button's facts, and its row's account and TYPE (the view's ink reads them)
 *   livePlaceMapHref(vendor, city)   the place in Google Maps: a plain link, the search's documented URL with the vendor and the city,
 *                                    encoded — no key and no request
 */

import { liveJoinsOf, livePlaceMoneyOf, type LiveStop, type LiveStopPlaceBeen } from './liveStops';
import { LIVE_EVENTS_JOIN, liveSectionWords, livePlaceMoneyWords, livePlacesCountWords, livePlanWords, liveVisitsWords, type LiveEventsHolds, type LiveSectionWords } from './liveStopWords';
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

/** A place's card: its name, its stars, its dates, its visits (a stay: its nights), its money against the plan, its map link, and the day it opens. */
export interface LivePlaceCard {
  vendor: string;
  stars: string | null;
  dates: string;
  visits: string;
  money: { line: string; chip: string; sign: string } | null;
  map: string;
  day: string;
}

/** A TYPE's row: its key, its account, its TYPE, its places counted, its money against the plan (null when no place holds money), and its cards. */
export interface LivePlacesType { key: string; category: string; kind: string; count: string; money: string | null; cards: LivePlaceCard[] }

/** A Join me card: what the Join me section drew, its button's facts, and its row's account and TYPE. */
export interface LivePlacesJoin { item: LiveJoinItem; facts: JoinFacts; category: string | null; kind: string }

/** The section: what it holds, its words, its total and its title's line, its bubbles and the one opened first, its TYPES' rows and Join me's cards. */
export interface LivePlacesWords {
  holds: LiveEventsHolds;
  words: LiveSectionWords;
  total: string | null;
  titleLine: string;
  bubbles: LivePlacesBubble[];
  opens: string;
  types: LivePlacesType[];
  joins: LivePlacesJoin[];
}

/** A place in Google Maps: the search URL, its query the vendor and the city joined as a place's parts are, encoded. */
export const livePlaceMapHref = (vendor: string, city: string): string => `${LIVE_PLACES_MAP_SEARCH}${encodeURIComponent(`${vendor}${PLACE_JOIN}${city}`)}`;

/** A place's card, in the page's words. */
const cardOf = (place: LiveStopPlaceBeen, city: string): LivePlaceCard => ({
  vendor: place.vendor,
  stars: place.stars === null ? null : ledgerStarsWords(place.stars),
  dates: dateWords(place.first, place.last),
  visits: place.nights === null ? liveVisitsWords(place.visits) : nightsWords(place.nights),
  money: place.money === null ? null : livePlaceMoneyWords(place.money),
  map: livePlaceMapHref(place.vendor, city),
  day: place.first,
});

/** The events section of a stop, in its words — null when it holds no place I've been and no join. */
export function livePlacesOf(stop: Pick<LiveStop, 'places' | 'place' | 'days' | 'costs' | 'parts' | 'hours' | 'state'>): LivePlacesWords | null {
  const joins: LivePlacesJoin[] = liveJoinsOf(stop).map(({ day, item }) => ({ item: liveJoinItemOf(day, item), facts: joinFactsOf(item), category: item.row.category, kind: item.row.kind }));
  const holds: LiveEventsHolds = { places: stop.places.length > 0, joins: joins.length > 0 };
  if (!holds.places && !holds.joins) return null;
  const types: LivePlacesType[] = stop.places.map((type, at) => ({
    key: `${TYPE_KEY}${at}`,
    category: type.category,
    kind: type.kind,
    count: livePlacesCountWords(type.places.length),
    money: type.money === null ? null : livePlanWords(type.money),
    cards: type.places.map((place) => cardOf(place, stop.place.city)),
  }));
  const placed = stop.places.flatMap((type) => type.places);
  const money = livePlaceMoneyOf(placed.flatMap((place) => (place.money === null ? [] : [place.money])));
  const total = placed.length === 0 ? null : money === null ? livePlacesCountWords(placed.length) : `${livePlacesCountWords(placed.length)}${JOIN}${livePlanWords(money)}`;
  const words = liveSectionWords('picks', stop, holds);
  const bubbles: LivePlacesBubble[] = [
    ...(holds.joins ? [{ key: LIVE_PLACES_JOIN_KEY, label: LIVE_EVENTS_JOIN, count: joins.length }] : []),
    ...types.map((type, at) => ({ key: type.key, label: type.kind, count: stop.places[at].places.length })),
  ];
  return { holds, words, total, titleLine: total === null ? words.title : `${words.title} ${total}`, bubbles, opens: holds.joins ? LIVE_PLACES_JOIN_KEY : types[0].key, types, joins };
}
