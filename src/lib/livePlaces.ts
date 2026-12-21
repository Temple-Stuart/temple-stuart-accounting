/**
 * BLOG-01 (Alex, 2026-12-20) — PAST & UPCOMING EVENTS: the leaf of a stop page's events section (drawn by src/components/trip/LiveStopView.tsx,
 * its body src/components/trip/LivePlaces.tsx). BLOG-04 (Alex, 2026-12-21): THE HOSTED EVENTS ALONE, PAST AND UPCOMING — it reads the stop's
 * joins (liveJoinsOf, each in the Join me section's own words — liveJoinItemOf — with its button's facts, joinFactsOf, or none for an event that
 * already happened) and nothing else; a stop with no join draws no events section. PURE: no prisma, nothing of next, no react, no clock, no fetch. Every word is src/lib/liveStopWords.ts's or the Join me
 * section's own (src/lib/liveJoinWords.ts). Nothing is added up.
 *
 *   livePlacesOf(stop)   null when the stop holds no join — the section is not drawn; else:
 *     holds      what it holds: no place, a join ({ places: false, joins: true })
 *     words      the section's tab, small heading, title and intro (liveSectionWords('picks', stop, holds)) — its one title, and Join me's intro alone
 *     bubbles    Join me's alone — its key, its words and its count
 *     opens      the bubble opened first: Join me
 *     joins      Join me's cards in liveJoinsOf's order (each day of the stop in turn, a day's by the journal's clock), so those that
 *                already happened come first as the days go — every event the stop's rows hand (src/lib/liveStops.ts handOverHost: past or
 *                ahead, never a row recorded Skipped); Join me's count counts them all. Each: what the Join me section drew (an event that
 *                already happened says so where its mode stands — liveJoinItemOf), its button's facts — none for an event that already
 *                happened (its row's `past`), whose card draws no button: nothing is left to join (CARDS-01, 2026-12-21: its foot's row
 *                holds its state's words; no button row until then) — and its row's account and TYPE (the view's ink reads them);
 *                CARDS-01 (Alex, 2026-12-21): and its row's Instagram tag (`tag`: the directory's, without its @, or null), which the card's
 *                bubble links, and its map link (`map`: livePlaceMapHref of its row's vendor and its stop's city, the link's name for
 *                a screen reader LIVE_EVENTS_MAP — or null when its row holds no vendor, its card then named by its row's label), which the
 *                card's pin opens. STOPPAGE-01 (Alex, 2026-12-21): and its WhatsApp button (`whatsapp`: the WhatsApp group link its row's
 *                TYPE holds — its row's event's, src/lib/liveStops.ts LiveStopHost — with LIVE_EVENTS_WHATSAPP, or null when the TYPE holds
 *                none), which the card's foot draws beside its join button. Of a row, nothing else.
 *   livePlaceMapHref(vendor, city)   a vendor and a city searched in Google Maps: a plain link, the search's documented URL with the
 *                                    two, encoded — no key and no request (CARDS-01, 2026-12-21: back for a Join me card's pin)
 *
 * BLOG-04 (2026-12-21) — WHAT IT HELD UNTIL THEN: the stop's places too (src/lib/liveStops.ts LiveStop.places, the reader's — BLOG-02, Alex
 * 2026-12-20: every place the stop's plan holds, been or still ahead, ITIN-01 (2026-12-20) none from a row marked Skipped; the places I'd been
 * until then — which the reader still reads and hands over), and the page's day, read from the instant the sheet was read, handed in (BLOG-02).
 * Its words were src/lib/liveStopWords.ts's or a formatter the page already reads: a day's span the one date module's (dateWords), a stay's
 * nights the trip post's (nightsWords), stars the sheet's own (operations/ledger.ts ledgerStarsWords). Nothing was added up but the section's
 * total, by the reader's one money rule (livePlaceMoneyOf).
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
 *   livePlaceMapHref(vendor, city)   a place's card's map link — CARDS-01 (2026-12-21): back, above, for a Join me card's pin
 * With them went a TYPE's bubble key (TYPE_KEY, 'type-' and its place among the TYPES), the map search's URL (LIVE_PLACES_MAP_SEARCH — CARDS-01,
 * 2026-12-21: back, for a Join me card's pin), a place's card and a TYPE's row (LivePlaceCard, LivePlacesType), and a card's money and the card
 * itself (moneyOf, cardOf).
 */

import { liveJoinsOf, type LiveDayItem, type LiveStop } from './liveStops'; // BLOG-04 (2026-12-21): the joins alone, and an item's type — and livePlaceMoneyOf and LiveStopVendor (ITIN-01, 2026-12-20; LiveStopPlaceBeen until then), the places' money and a place, until then
import { LIVE_EVENTS_JOIN, LIVE_EVENTS_MAP, LIVE_EVENTS_WHATSAPP, liveSectionWords, type LiveEventsHolds, type LiveSectionWords } from './liveStopWords'; // CARDS-01 (2026-12-21): and LIVE_EVENTS_MAP, a Join me card's pin's name // BLOG-04 (2026-12-21): Join me's word and the section's words alone — and LIVE_EVENTS_COMING_UP, liveReadDay, livePlaceMoneyWords, livePlacePlanWords, livePlacesCountWords, livePlanWords and liveVisitsWords (BLOG-02, 2026-12-20: the tag's word, the page's day and a place's plan alone), the places' words, until then
import { liveJoinItemOf, type LiveJoinItem } from './liveJoinWords';
import { JoinActError, joinFactsOf, type JoinFacts } from './liveJoinAct';
import { PLACE_JOIN } from './wasHereWords'; // CARDS-01 (2026-12-21): back for a Join me card's pin — the map query's join
// BLOG-04 (2026-12-21): a place's dates (./experienceWords dateWords), the total's mark and a stay's nights (./tripPostPageWords JOIN, nightsWords), the map query's join (./wasHereWords PLACE_JOIN — CARDS-01, 2026-12-21: back, above) and a place's stars (./operations/ledger ledgerStarsWords) were read here until then

/** The Join me bubble's key — BLOG-04 (2026-12-21): the one bubble; a TYPE's was TYPE_KEY and its place among the TYPES until then. */
export const LIVE_PLACES_JOIN_KEY = 'join';

// CARDS-01 (2026-12-21): back for a Join me card's pin
/** Google Maps' search URL — a plain link, opened in a new tab: no key, no request from this page. */
export const LIVE_PLACES_MAP_SEARCH = 'https://www.google.com/maps/search/?api=1&query=';

/** A bubble: its key, its words and its count. */
export interface LivePlacesBubble { key: string; label: string; count: number }

/** A Join me card: what the Join me section drew, its button's facts — none for an event that already happened — and its row's account and TYPE. CARDS-01 (Alex, 2026-12-21): and its row's Instagram tag, or none, and its map link — its pin's href and the pin's name — or none. STOPPAGE-01 (Alex, 2026-12-21): and its WhatsApp button — the WhatsApp group link its row's TYPE holds, as its owner set it (src/lib/liveStops.ts LiveStopHost.whatsapp), and the button's words — or none, when the TYPE holds no link. */
export interface LivePlacesJoin { item: LiveJoinItem; facts: JoinFacts | null; category: string | null; kind: string; tag: string | null; map: { href: string; label: string } | null; whatsapp: { href: string; words: string } | null }

/** A join's button's facts (joinFactsOf) — none for an event that already happened (its row's event's `past`, as the reader handed it:
 *  src/lib/liveStops.ts LiveStopHost), whose card draws no button: nothing is left to join (CARDS-01, 2026-12-21: its foot's row holds its
 *  state's words; no button row until then). An item whose row hands no event has no button: thrown by name, as joinFactsOf throws. */
const factsOf = (item: LiveDayItem): JoinFacts | null => {
  if (item.row.host === null) throw new JoinActError(`livePlacesOf: the ${item.row.kind} on ${item.row.day} hands no hosted event — only an item whose row hands one has a button`);
  return item.row.host.past ? null : joinFactsOf(item);
};

/** STOPPAGE-01 (Alex, 2026-12-21): a join's WhatsApp button — its row's TYPE's link, as its row's event carries it (src/lib/liveStops.ts handOverHost), and LIVE_EVENTS_WHATSAPP; none when the TYPE holds no link. An item whose row hands no event is thrown by name, as factsOf throws: only a join has a card. */
const whatsappOf = (item: LiveDayItem): { href: string; words: string } | null => {
  if (item.row.host === null) throw new JoinActError(`livePlacesOf: the ${item.row.kind} on ${item.row.day} hands no hosted event — only an item whose row hands one has a card`);
  return item.row.host.whatsapp === null ? null : { href: item.row.host.whatsapp, words: LIVE_EVENTS_WHATSAPP };
};

/** The section: what it holds, its words, its bubble and the one opened first, and Join me's cards. BLOG-04 (2026-12-21): and its total (BLOG-02, 2026-12-20: drawn beside the title — its title's line, `titleLine`, until then) and its TYPES' rows, until then. */
export interface LivePlacesWords {
  holds: LiveEventsHolds;
  words: LiveSectionWords;
  bubbles: LivePlacesBubble[];
  opens: string;
  joins: LivePlacesJoin[];
}

// CARDS-01 (2026-12-21): back for a Join me card's pin
/** A place in Google Maps: the search URL, its query the vendor and the city joined as a place's parts are, encoded. */
export const livePlaceMapHref = (vendor: string, city: string): string => `${LIVE_PLACES_MAP_SEARCH}${encodeURIComponent(`${vendor}${PLACE_JOIN}${city}`)}`;

/** The events section of a stop, in its words — null when it holds no join. BLOG-04 (2026-12-21): the hosted events alone; null when it held no place and no join, and `readAt`, the instant the sheet was read (BLOG-02, 2026-12-20: the page's day, a place's "Coming up" — refused by name there when no ISO text in UTC), until then. CARDS-01 (2026-12-21): and the stop's place — its city, a pin's query. */
export function livePlacesOf(stop: Pick<LiveStop, 'days' | 'costs' | 'parts' | 'hours' | 'state' | 'place'>): LivePlacesWords | null { // CARDS-01 (2026-12-21): 'place' — the stop's city, a Join me card's pin's query
  const joins: LivePlacesJoin[] = liveJoinsOf(stop).map(({ day, item }) => ({ item: liveJoinItemOf(day, item), facts: factsOf(item), category: item.row.category, kind: item.row.kind, tag: item.row.tag, map: item.row.vendor === null ? null : { href: livePlaceMapHref(item.row.vendor, stop.place.city), label: LIVE_EVENTS_MAP }, whatsapp: whatsappOf(item) })); // CARDS-01 (2026-12-21): and its row's tag, and its map link — none when its row holds no vendor // STOPPAGE-01 (2026-12-21): and its WhatsApp button — none when its row's TYPE holds no link
  const holds: LiveEventsHolds = { places: false, joins: joins.length > 0 }; // BLOG-04 (2026-12-21): no place — `places: stop.places.length > 0` until then
  if (!holds.joins) return null;
  const words = liveSectionWords('picks', stop, holds);
  const bubbles: LivePlacesBubble[] = [{ key: LIVE_PLACES_JOIN_KEY, label: LIVE_EVENTS_JOIN, count: joins.length }]; // BLOG-04 (2026-12-21): Join me's alone — each TYPE's after it until then
  return { holds, words, bubbles, opens: LIVE_PLACES_JOIN_KEY, joins }; // BLOG-04 (2026-12-21): `total` and `types` after `words`, and opens on the first TYPE with no join, until then
}
