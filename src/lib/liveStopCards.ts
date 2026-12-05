/**
 * HOME-LIVE-01 (Alex, 2026-12-05) — THE CARDS' FACTS: what a live stop's card on the front door is drawn from, and nothing more.
 *
 * A live stop (src/lib/liveStops.ts) holds its days, its rows and its figures: its own page (/my-trip/<id>) draws those. Its card
 * in Our Story's row draws twelve things, and only those twelve leave the server for the front door:
 *
 *   id · number · place (city, region, country) · from · to · state · budgetCents (the stop's)
 *   stayCents · stayName      the stay row's budget and its vendor
 *   flightCents · flightName  the first cost row whose role is 'flight' — null and null when the stop has none
 *   image                     the photo typed under the stop's own id (src/lib/wasHere.ts LIVE_STOP_IMAGES), or null
 *
 * Nothing else of a stop, and nothing else of a row: no day, no day row, no other cost row. A card is built key by key — never a
 * stop spread into it — and its place is a new object of its three words.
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

/** A live stop's card: the twelve facts, and no other key. */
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
  /** The stay row's budget and its vendor — each null when the row holds none. */
  stayCents: number | null;
  stayName: string | null;
  /** The flight in: the first cost row whose role is 'flight' — null and null when the stop has none. */
  flightCents: number | null;
  flightName: string | null;
  /** The stop's photo, or null: then the card draws no frame. */
  image: WasHereImage | null;
}

/**
 * What the front door is handed: the sheet was read, and here are its live stops' cards (none is a read too — `cards` is then
 * empty); or the sheet could not be read, and the page says so (HARD GATE 2 — src/lib/liveStopsFrontDoor.ts holds the one catch).
 */
export type FrontDoorLive = { read: true; cards: LiveStopCard[] } | { read: false };

/** What this file reads of a stop — a live stop of the reader's is one: these eight, and of `costs` each row's role, budget and vendor. */
export interface LiveStopCardSource {
  id: string;
  number: number;
  place: LiveStopCardPlace;
  from: string;
  to: string;
  state: LiveStopCardState;
  budgetCents: number | null;
  costs: readonly { role: string; row: { budgetCents: number | null; vendor: string | null } }[];
}

/**
 * One card a live stop, in the stops' order. A stop with no stay row among its cost rows is the reader's error
 * (src/lib/liveStops.ts refuses one), thrown here by name — never a card with a made-up stay. `images` is read by the stop's own
 * id, as an own key alone.
 */
export function liveStopCardsOf(stops: readonly LiveStopCardSource[], images: Readonly<Record<string, WasHereImage>>): LiveStopCard[] {
  return stops.map((stop) => {
    const stay = stop.costs.find((cost) => cost.role === 'stay');
    if (stay === undefined) throw new Error(`liveStopCardsOf: the stop "${stop.id}" holds no stay row among its cost rows`);
    const flight = stop.costs.find((cost) => cost.role === 'flight'); // the flight in: the FIRST cost row whose role is 'flight' — the rule the live page's Flight figure holds too (src/lib/liveStops.ts fourOf; BLOG-FORMAT-01, 2026-12-05). ONE rule, named in both.
    return {
      id: stop.id,
      number: stop.number,
      place: { city: stop.place.city, region: stop.place.region, country: stop.place.country },
      from: stop.from,
      to: stop.to,
      state: stop.state,
      budgetCents: stop.budgetCents,
      stayCents: stay.row.budgetCents,
      stayName: stay.row.vendor,
      flightCents: flight === undefined ? null : flight.row.budgetCents,
      flightName: flight === undefined ? null : flight.row.vendor,
      image: Object.keys(images).includes(stop.id) ? images[stop.id] : null,
    };
  });
}
