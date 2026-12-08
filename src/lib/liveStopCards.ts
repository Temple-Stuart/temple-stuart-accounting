/**
 * HOME-LIVE-01 (Alex, 2026-12-05) — THE CARDS' FACTS: what a live stop's card on the front door is drawn from, and nothing more.
 *
 * A live stop (src/lib/liveStops.ts) holds its days, its rows and its figures: its own page (/my-trip/<id>) draws those. Its card
 * in Our Story's row draws eight things (HOME-LIVE-03, Alex, 2026-12-09 — ten since HOME-LIVE-02, 2026-12-06; sixteen before it,
 * twelve before BLOG-LIVE-01b), and only those leave the server for the front door:
 *
 *   id · number · place (city, region, country) · from · to · state
 *   costs                      HOME-LIVE-03: the card's three lines — the stay (the stop's own stay row), ground transport (every
 *                              ground transport row, in the stop's order) and the flight in (the FIRST flight row: the trip page's
 *                              flight in, src/lib/liveStops.ts fourOf) — each its rows' budgets summed and what they paid summed,
 *                              null when no row of the line holds one; a row of any other role is on no line. No vendor, no
 *                              category, no type. HOME-LIVE-02 (2026-12-06), until then: one entry for each of the stop's cost rows —
 *                              its category, its type, its budget and what it paid — and the stop's budget and spent beside them
 *                              (budgetCents · spentCents, the Whole stop line's two)
 *   image                      the photo typed under the stop's own id (src/lib/wasHere.ts LIVE_STOP_IMAGES), or null
 *
 * Nothing else of a stop, and nothing else of a row: no day, no day row, no vendor. A card is built key by key — never a stop
 * spread into it — its place a new object of its three words and each line a new object of its two. A line adds up its own rows
 * and nothing more: a row's actual is what the reader worked out once by the one amount rule (src/lib/liveStops.ts LiveStopCost
 * paidCents). HOME-LIVE-02, until HOME-LIVE-03: each cost a new object of its four, and the stop's spent the reader's own. Until
 * HOME-LIVE-02: the stay, ground transport and the flight in, each as one of the stop's four figures with its word, and the stay's
 * and the flight's vendors.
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

/** HOME-LIVE-03 (Alex, 2026-12-09): one of the card's three lines — its rows' budgets summed, and what they paid summed (a row's amount once it went with one, by the one amount rule), each null when no row of the line holds one: never 0. Until then, HOME-LIVE-02 (2026-12-06): LiveStopCardCost, one of a stop's cost rows as its card held it — its category, its TYPE, its budget and what it paid. No vendor. */
export interface LiveStopCardLine {
  budgetCents: number | null;
  actualCents: number | null;
}

/** A live stop's card: the eight facts, and no other key (HOME-LIVE-03, 2026-12-09 — ten since HOME-LIVE-02, 2026-12-06; sixteen before). */
export interface LiveStopCard {
  id: string;
  /** The typed stops' count plus its place among the live stops — the card's STOP n. */
  number: number;
  place: LiveStopCardPlace;
  from: string;
  to: string;
  state: LiveStopCardState;
  /** HOME-LIVE-03 (2026-12-09): the card's three lines — the stay, ground transport and the flight in. Until then (HOME-LIVE-02) one entry for each of the stop's cost rows, in the stop's order, beside the stop's budget (budgetCents) and what its rows paid (spentCents) — the Whole stop line's two, their one reader. */
  costs: { stay: LiveStopCardLine; ground: LiveStopCardLine; flightIn: LiveStopCardLine };
  /** The stop's photo, or null: then the card draws no frame. */
  image: WasHereImage | null;
}

/**
 * What the front door is handed: the sheet was read, and here are its live stops' cards (none is a read too — `cards` is then
 * empty); or the sheet could not be read, and the page says so (HARD GATE 2 — src/lib/liveStopsFrontDoor.ts holds the one catch).
 */
export type FrontDoorLive = { read: true; cards: LiveStopCard[] } | { read: false };

/** What this file reads of a stop — a live stop of the reader's is one: these six, and of each cost its role, its row's budget and what it paid (HOME-LIVE-03, 2026-12-09: the stop's budget and spent, and each row's category and kind, were read until then; HOME-LIVE-02, 2026-12-06: the stop's spent joined; its four figures and each row's vendor were read until then). */
export interface LiveStopCardSource {
  id: string;
  number: number;
  place: LiveStopCardPlace;
  from: string;
  to: string;
  state: LiveStopCardState;
  costs: readonly { role: string; row: { budgetCents: number | null }; paidCents: number | null }[];
}

/** HOME-LIVE-03 (Alex, 2026-12-09): one of the card's three lines, from its rows — the budgets that are not null, summed, and what they paid that is not null, summed; each null when none (never 0). A new object of its two. costOf stood here until then (HOME-LIVE-02): one cost row as the card held it — its category, its type, its budget and what it paid — a row with no category thrown by name. */
function lineOf(costs: readonly LiveStopCardSource['costs'][number][]): LiveStopCardLine {
  const sumOf = (cents: readonly (number | null)[]): number | null => {
    const held = cents.flatMap((c) => (c === null ? [] : [c]));
    return held.length === 0 ? null : held.reduce((sum, c) => sum + c, 0);
  };
  return { budgetCents: sumOf(costs.map((cost) => cost.row.budgetCents)), actualCents: sumOf(costs.map((cost) => cost.paidCents)) };
}

/**
 * One card a live stop, in the stops' order. A stop with no stay row among its cost rows is the reader's error
 * (src/lib/liveStops.ts refuses one), thrown here by name — never a card with a made-up stay. `images` is read by the stop's own
 * id, as an own key alone. HOME-LIVE-03 (Alex, 2026-12-09): its costs are three lines — the stay row; every ground transport row, in
 * the stop's order; the FIRST flight row (src/lib/liveStops.ts fourOf: the trip page's flight in) — and a row of any other role is on
 * none. HOME-LIVE-02 (2026-12-06), until then: its costs were its cost rows, each in the sheet's words, and its actuals what they paid.
 */
export function liveStopCardsOf(stops: readonly LiveStopCardSource[], images: Readonly<Record<string, WasHereImage>>): LiveStopCard[] {
  return stops.map((stop) => {
    const stay = stop.costs.find((cost) => cost.role === 'stay');
    if (stay === undefined) throw new Error(`liveStopCardsOf: the stop "${stop.id}" holds no stay row among its cost rows`);
    const flightIn = stop.costs.find((cost) => cost.role === 'flight');
    return {
      id: stop.id,
      number: stop.number,
      place: { city: stop.place.city, region: stop.place.region, country: stop.place.country },
      from: stop.from,
      to: stop.to,
      state: stop.state,
      costs: { stay: lineOf([stay]), ground: lineOf(stop.costs.filter((cost) => cost.role === 'ground')), flightIn: lineOf(flightIn === undefined ? [] : [flightIn]) },
      image: Object.keys(images).includes(stop.id) ? images[stop.id] : null,
    };
  });
}
