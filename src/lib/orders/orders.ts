/**
 * SERVICE-PAY-02 (Alex, design canvas, 2026-12-29) — THE RULES OF AN ORDER, once the request it stands on is in: how it can stand, what is
 * due, what can be pressed, and where a charge leads. They are the table of design-refs/service-pay-02/README.md and the paragraphs under it.
 *
 * ONE RULE, BOTH SIDES. The Requests block on /crm (src/components/crm/CrmRequests.tsx) draws a button for each act of actsOf's, and the
 * flow (src/lib/orders/orderFlow.ts) refuses what actsOf does not give. What is due is dueOf's for both: a press carries the sum on its
 * button, and the flow refuses it where that is not the sum due.
 *
 * AN ATTEMPT is one charge, or one pay link. The ledger (service_charges) tells what became of each. AN ORDER STANDS ON ITS OWN ATTEMPT: a
 * link that somebody paid after it was shut writes a row under the attempt it was made for, and that row moves nothing here.
 *
 * REFUSED BY NULL: a typed price or typed hours that are none. No sum is guessed at, rounded or filled in.
 *
 * PURE: its one import is a type. No clock, no database, no Stripe.
 */

import type { FrontNeed } from '@/lib/proposalNeeds';

/** WHAT CANNOT BE, BY NAME: an order that contradicts itself, an answer of Stripe's that does not add up, a name that is not set. */
export class OrderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OrderError';
  }
}

/** How an order can stand: the words of service_orders_state_chk, in its order. */
export const ORDER_STATES = ['open', 'ready', 'replaced', 'charging', 'refused', 'linked', 'paid', 'hourly', 'active', 'ended', 'closed', 'declined'] as const;
export type OrderState = (typeof ORDER_STATES)[number];
/** The ones the block does not show. The Proposals table under it still holds every request. */
export const ORDERS_PUT_AWAY = ['replaced', 'declined', 'closed'] as const satisfies readonly OrderState[];

/** What becomes of an attempt, and what it is for: the words of the ledger's two CHECKs. */
export const CHARGE_EVENTS = ['sent', 'linked', 'paid', 'refused', 'void'] as const;
export type ChargeEvent = (typeof CHARGE_EVENTS)[number];
export const CHARGE_KINDS = ['first', 'plan', 'hours'] as const;
export type ChargeKind = (typeof CHARGE_KINDS)[number];

/** What can be pressed: the acts of POST /api/crm/orders. */
export type OrderAct = 'charge' | 'approve' | 'hours' | 'price' | 'link' | 'shut' | 'check' | 'decline' | 'close';

/** One row of the ledger. */
export interface Charge {
  readonly seq: number;
  readonly attempt: string;
  readonly event: ChargeEvent;
  readonly kind: ChargeKind;
  readonly once_cents: number | null;
  readonly month_cents: number | null;
  readonly hours: number | null;
  readonly collected_cents: number | null;
  readonly stripe_id: string | null;
  readonly words: string | null;
  readonly created_at: string;
}

/** An order as the rules and the words read one: every sum in cents, every instant an ISO string. */
export interface OrderFacts {
  readonly need: FrontNeed;
  readonly name: string;
  readonly state: OrderState;
  readonly once_cents: number | null;
  readonly month_cents: number | null;
  readonly hour_cents: number | null;
  readonly month_later: boolean;
  readonly quote: boolean;
  /** The card saved with the request: both, or neither. */
  readonly card_brand: string | null;
  readonly card_last4: string | null;
  readonly priced_at: string | null;
  readonly approved_at: string | null;
  readonly paid_at: string | null;
  readonly paid_through: string | null;
  readonly ends_at: string | null;
  readonly closed_at: string | null;
  readonly past_due: boolean;
  /** The newest row of the attempt it stands on; null where nothing was asked of Stripe yet. */
  readonly last: Charge | null;
  /** The newest payment it stands on; null where nothing was paid. */
  readonly paid: Charge | null;
}

/** An order as the flow holds one: with what is Stripe's, and what was agreed to. */
export interface Order extends OrderFacts {
  readonly id: string;
  readonly email: string;
  readonly payment_method: string | null;
  readonly attempt: string | null;
  readonly stripe_customer: string | null;
  readonly stripe_subscription: string | null;
  readonly link_id: string | null;
  readonly link_url: string | null;
  /** The words a charge of it is kept with in the ledger (agreedOf); null where nothing was agreed to yet. */
  readonly agreed: string | null;
}

/** One request as the block draws it. */
export interface RequestShown extends OrderFacts {
  readonly id: string;
  readonly email: string;
  readonly business: string | null;
  readonly phone: string | null;
  readonly web: string | null;
  /** When it came in, and how they found the site. */
  readonly came: string;
  readonly found: string | null;
  /** Every other answer, under its question's own words. */
  readonly answers: readonly { readonly key: string; readonly question: string; readonly answer: string }[];
  readonly stripe_customer: string | null;
  readonly link_url: string | null;
}

// ── THE LEDGER, AS IT IS READ ────────────────────────────────────────────────

/**
 * What an order stands on: the newest row of its own attempt, and its newest payment. WHICH IS NEWEST IS TOLD BY seq, and by no
 * instant, for the rows of one transaction carry one. The payment of a link that was shut is not one it stands on.
 */
export function standingOf(attempt: string | null, rows: readonly Charge[]): { readonly last: Charge | null; readonly paid: Charge | null } {
  const newest = [...rows].sort((a, b) => b.seq - a.seq);
  const shut = (row: Charge): boolean => newest.some((other) => other.attempt === row.attempt && other.event === 'void');
  return {
    last: newest.find((row) => attempt !== null && row.attempt === attempt) ?? null,
    paid: newest.find((row) => row.event === 'paid' && !shut(row)) ?? null,
  };
}

/**
 * WHAT WAS AGREED TO, for the ledger to keep beside a charge: the sentence under the card, and the day of its terms. Where they paid by a
 * link that card has left the order, and the words stand in the ledger: for a plan, the link's they paid the first sum by; for hours, the
 * sentence their first hours were charged under.
 */
export function agreedOf(order: { readonly charge_words: string | null; readonly terms_day: string | null }, rows: readonly Charge[]): string | null {
  if (order.charge_words !== null && order.terms_day !== null) return `${order.charge_words} (The terms of ${order.terms_day}.)`;
  const newest = [...rows].sort((a, b) => b.seq - a.seq);
  const { paid } = standingOf(null, rows);
  const opened = paid?.kind === 'first' ? newest.find((row) => row.attempt === paid.attempt && row.event === 'linked') : newest.find((row) => row.event === 'sent');
  return opened?.words ?? null;
}

// ── WHAT IS DUE ──────────────────────────────────────────────────────────────

/** What is asked for: its two sums, a month that starts later and is not in them, the hours, and what they come to. */
export interface Due {
  readonly kind: ChargeKind;
  readonly once: number | null;
  readonly month: number | null;
  readonly later: number | null;
  readonly hours: number | null;
  readonly cents: number;
}

const dueFor = (kind: ChargeKind, once: number | null, month: number | null, more: { readonly later?: number | null; readonly hours?: number | null } = {}): Due | null =>
  once === null && month === null ? null : { kind, once, month, later: more.later ?? null, hours: more.hours ?? null, cents: (once ?? 0) + (month ?? 0) };

/** The first payment of a deal: the sum charged once and the first month, but for a plan that starts later, whose month is not due yet. */
const firstDue = ({ once_cents: once, month_cents: month, month_later: later }: Pick<OrderFacts, 'once_cents' | 'month_cents' | 'month_later'>): Due | null =>
  later ? dueFor('first', once, null, { later: month }) : dueFor('first', once, month);

/** What a row of the ledger is for. */
const rowDue = (row: Charge | null, order: OrderFacts): Due | null =>
  row === null ? null : dueFor(row.kind, row.once_cents, row.month_cents, { hours: row.hours, later: row.kind === 'first' && order.month_later ? order.month_cents : null });

/** A setup was paid, and the owner has not started its plan. */
const planWaits = (order: OrderFacts): boolean => order.state === 'paid' && order.month_later && order.month_cents !== null;
const isRefused = (order: OrderFacts): boolean => order.last?.event === 'refused';

/**
 * WHAT IS DUE NOW: what a charge of this order takes, or what a pay link of it is for; null where nothing is. With the hours the owner
 * typed, what they come to at the hourly price.
 */
export function dueOf(order: OrderFacts, typedHours?: string): Due | null {
  if (typedHours !== undefined) {
    const hours = hoursOf(typedHours);
    return order.state !== 'hourly' || order.hour_cents === null || hours === null ? null : dueFor('hours', hours * order.hour_cents, null, { hours });
  }
  switch (order.state) {
    case 'open':
    case 'ready':
      return order.quote || order.hour_cents !== null ? null : firstDue(order);
    case 'refused':
      return firstDue(order);
    case 'charging':
    case 'linked':
      return rowDue(order.last, order);
    case 'paid':
      return planWaits(order) ? dueFor('plan', null, order.month_cents) : null;
    case 'hourly':
      return isRefused(order) ? rowDue(order.last, order) : null;
    case 'replaced':
    case 'active':
    case 'ended':
    case 'closed':
    case 'declined':
      return null;
  }
}

// ── WHAT CAN BE PRESSED ──────────────────────────────────────────────────────

/** What an order offers, in the order it is drawn. What is not here is not drawn, and is refused. */
export function actsOf(order: OrderFacts): readonly OrderAct[] {
  switch (order.state) {
    case 'open':
      if (order.need === 'ask') return ['price', 'close'];
      return dueOf(order) === null ? ['price', 'decline'] : ['link', 'decline'];
    case 'ready':
      return [order.hour_cents === null ? 'charge' : 'approve', 'decline'];
    case 'charging':
      return ['check'];
    case 'refused':
      return ['link', 'decline'];
    case 'linked':
      if (order.last?.kind !== 'first') return ['link', 'shut'];
      return [order.priced_at === null ? 'link' : 'price', 'decline'];
    case 'paid':
      if (!planWaits(order)) return ['close'];
      return isRefused(order) ? ['charge', 'link', 'close'] : ['charge', 'close'];
    case 'hourly':
      return isRefused(order) ? ['hours', 'link', 'close'] : ['hours', 'close'];
    case 'ended':
      return ['close'];
    case 'replaced':
    case 'active':
    case 'closed':
    case 'declined':
      return [];
  }
}

/** WHERE AN ORDER GOES once a charge of it, or a link, is paid, refused, or void: never charged, or taken back. */
export function stateAfter({ kind, month }: Pick<Due, 'kind' | 'month'>, became: 'paid' | 'refused' | 'void'): OrderState {
  switch (kind) {
    case 'first':
      if (became === 'paid') return month === null ? 'paid' : 'active';
      return became === 'refused' ? 'refused' : 'ready';
    case 'plan':
      return became === 'paid' ? 'active' : 'paid';
    case 'hours':
      return 'hourly';
  }
}

// ── WHAT IS TYPED ────────────────────────────────────────────────────────────

/** The most a box of a price takes, in whole dollars; and the least and the most hours. */
const DOLLARS_MOST = 100_000;
const HOURS_LEAST = 1;
const HOURS_MOST = 40;

/** A box of whole dollars, in cents: null where it is empty; and false where what is in it is no price. */
function boxCents(typed: string): number | null | false {
  const text = typed.trim();
  if (text === '') return null;
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text)) return false;
  const dollars = Number(text.replace(/,/g, ''));
  return dollars >= 1 && dollars <= DOLLARS_MOST ? dollars * 100 : false;
}

/** A price the owner sends: the order's from then on, and what the link for it is for. */
export interface Price {
  readonly once_cents: number | null;
  readonly month_cents: number | null;
  readonly month_later: boolean;
  readonly due: Due;
}

/**
 * THE TWO BOXES of a price. At least one is filled. A setup must have the sum charged once, and its month starts later, on the day the
 * owner says the copy is running; for everything else a month starts at once.
 */
export function priceOf(need: FrontNeed, once: string, month: string): Price | null {
  const [once_cents, month_cents] = [boxCents(once), boxCents(month)];
  if (once_cents === false || month_cents === false) return null;
  const setup = need === 'full' || need === 'partial';
  if (setup && once_cents === null) return null;
  const month_later = setup && month_cents !== null;
  const due = firstDue({ once_cents, month_cents, month_later });
  return due === null ? null : { once_cents, month_cents, month_later, due };
}

/** THE HOURS BOX: from 1 to 40, in quarters. */
function hoursOf(typed: string): number | null {
  const text = typed.trim();
  if (!/^\d{1,2}(?:\.\d{1,2})?$/.test(text)) return null;
  const hours = Number(text);
  return hours >= HOURS_LEAST && hours <= HOURS_MOST && Number.isInteger(hours * 4) ? hours : null;
}
