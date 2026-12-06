/**
 * HOME-LIVE-01 (Alex, 2026-12-05) — THE CARDS' FACTS: what a live stop's card on the front door is drawn from, and nothing more.
 *
 * A live stop (src/lib/liveStops.ts) holds its days, its rows and its figures: its own page (/my-trip/<id>) draws those. Its card
 * in Our Story's row draws ten things (HOME-LIVE-02, Alex, 2026-12-06 — sixteen until then, twelve before BLOG-LIVE-01b), and only
 * those leave the server for the front door:
 *
 *   id · number · place (city, region, country) · from · to · state
 *   budgetCents · spentCents   the stop's budget, and what its rows that went paid — each null when there is none
 *   costs                      one entry for each of the stop's cost rows, in the stop's order: its category (its chart account's
 *                              name), its type, its budget and what it paid — no vendor
 *   image                      the photo typed under the stop's own id (src/lib/wasHere.ts LIVE_STOP_IMAGES), or null
 *
 * Nothing else of a stop, and nothing else of a row: no day, no day row, no vendor. A card is built key by key — never a stop
 * spread into it — its place a new object of its three words and each cost a new object of its four. It adds nothing up: a
 * cost's actual is what the reader worked out once by the one amount rule (src/lib/liveStops.ts LiveStopCost paidCents), and the
 * stop's spent is the reader's own. Until HOME-LIVE-02: the stay, ground transport and the flight in, each as one of the stop's four
 * figures with its word, and the stay's and the flight's vendors.
 *
 * PURE: one import, a type — no database client, no next, no react, no clock, no env (the build's law holds the imports). The
 * stops and the photos are arguments. WIRE-SHAPED: strings, numbers, nulls and plain objects, because a server page hands the
 * cards to client components (GuestLanding → Landing → WasHereSection).
 *
 * WHAT IT READS OF A STOP IS TYPED HERE (LiveStopCardSource), by shape, and not imported from the reader: the client components
 * take their prop's type — FrontDoorLive, below — from this file, and a file that named the reader, even for a type, would put
 * the reader and the sheet's rules behind it into what the public pages import. The build's type pass holds the two shapes
 * together where the front door hands the reader's stops in (src/lib/liveStopsFrontDoor.ts), and homeLive01.test.ts holds a card's
 * place and state equal to the reader's own types.
 * THE PUBLIC PAGES' IMPORT CLOSURE: this file joins the import closure of the public pages that mount Our Story — as a type alone
 * (WasHereSection.tsx) — and it reads no data.
 */

import type { WasHereImage } from './wasHere';

/** A place, as the reader types it: its city, its region and its country. */
export interface LiveStopCardPlace {
  city: string;
  region: string | null;
  country: string | null;
}

/** Where a stop stands against the day it was read on — the reader's four states. */
export type LiveStopCardState = 'next' | 'now' | 'final' | 'past';

/** HOME-LIVE-02 (Alex, 2026-12-06): one of a stop's cost rows as its card holds it, in the sheet's own words — its category (its chart account's name), its TYPE, its budget, and what it paid (its amount once it went with one, by the one amount rule; null until then). No vendor. */
export interface LiveStopCardCost {
  category: string;
  type: string;
  budgetCents: number | null;
  actualCents: number | null;
}

/** A live stop's card: the ten facts, and no other key (HOME-LIVE-02, 2026-12-06 — sixteen until then). */
export interface LiveStopCard {
  id: string;
  /** The typed stops' count plus its place among the live stops — the card's STOP n. */
  number: number;
  place: LiveStopCardPlace;
  from: string;
  to: string;
  state: LiveStopCardState;
  /** The stop's budget — null when no row of it holds one. */
  budgetCents: number | null;
  /** HOME-LIVE-02: what the stop's rows that went paid, summed — the stop's own (src/lib/liveStops.ts LiveStop spentCents); null when none says. */
  spentCents: number | null;
  /** HOME-LIVE-02: one entry for each of the stop's cost rows, in the stop's order. */
  costs: LiveStopCardCost[];
  /** The stop's photo, or null: then the card draws no frame. */
  image: WasHereImage | null;
}

/**
 * What the front door is handed: the sheet was read, and here are its live stops' cards (none is a read too — `cards` is then
 * empty); or the sheet could not be read, and the page says so (HARD GATE 2 — src/lib/liveStopsFrontDoor.ts holds the one catch).
 */
export type FrontDoorLive = { read: true; cards: LiveStopCard[] } | { read: false };

/** What this file reads of a stop — a live stop of the reader's is one: these eight, and of each cost its role, its row's category, kind and budget, and what it paid (HOME-LIVE-02, 2026-12-06: the stop's spent joined; its four figures and each row's vendor were read until then). */
export interface LiveStopCardSource {
  id: string;
  number: number;
  place: LiveStopCardPlace;
  from: string;
  to: string;
  state: LiveStopCardState;
  budgetCents: number | null;
  spentCents: number | null;
  costs: readonly { role: string; row: { category: string | null; kind: string; budgetCents: number | null }; paidCents: number | null }[];
}

/** HOME-LIVE-02 (Alex, 2026-12-06): one cost row as the card holds it — a new object, key by key: its category, its type, its budget and what it paid; nothing else of the row, and no vendor. A row's category is its chart account's name, which the sheet holds only when the user's chart has it (src/lib/operations/ledger.ts LedgerCoa; src/lib/liveStops.ts handOver refuses a row with no account, not one whose account has no name): a row with none is thrown here by name — a card never draws a blank label. */
function costOf(stopId: string, cost: LiveStopCardSource['costs'][number]): LiveStopCardCost {
  if (cost.row.category === null) throw new Error(`liveStopCardsOf: the stop "${stopId}" holds a cost row with no category`);
  return { category: cost.row.category, type: cost.row.kind, budgetCents: cost.row.budgetCents, actualCents: cost.paidCents };
}

/**
 * One card a live stop, in the stops' order. A stop with no stay row among its cost rows is the reader's error
 * (src/lib/liveStops.ts refuses one), thrown here by name — never a card with a made-up stay. `images` is read by the stop's own
 * id, as an own key alone. HOME-LIVE-02: its costs are its cost rows, each in the sheet's words, and its actuals what they paid.
 */
export function liveStopCardsOf(stops: readonly LiveStopCardSource[], images: Readonly<Record<string, WasHereImage>>): LiveStopCard[] {
  return stops.map((stop) => {
    const stay = stop.costs.find((cost) => cost.role === 'stay');
    if (stay === undefined) throw new Error(`liveStopCardsOf: the stop "${stop.id}" holds no stay row among its cost rows`);
    return {
      id: stop.id,
      number: stop.number,
      place: { city: stop.place.city, region: stop.place.region, country: stop.place.country },
      from: stop.from,
      to: stop.to,
      state: stop.state,
      budgetCents: stop.budgetCents,
      spentCents: stop.spentCents,
      costs: stop.costs.map((cost) => costOf(stop.id, cost)),
      image: Object.keys(images).includes(stop.id) ? images[stop.id] : null,
    };
  });
}
