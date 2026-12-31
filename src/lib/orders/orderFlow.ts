/**
 * SERVICE-PAY-02 (Alex, design canvas, 2026-12-29) — WHAT EACH PRESS DOES WITH AN ORDER, and what Stripe's own news does. This is the one
 * file that writes an order once its request is in, and the one file that writes its ledger (service_charges). Two routes call it: POST
 * /api/crm/orders, for the platform owner alone, and POST /api/stripe/webhook, on Stripe's signature; scripts/assert-tool-registry.ts
 * holds that no other does.
 *
 * EVERY ENTRY TAKES THE ORDER FIRST, as it was read. EVERY UPDATE NAMES WHAT WAS READ: the order's id, its state, and the attempt it stood
 * on, for an order by the hour comes back to the state it left. Where that changes no row, nothing at all is done: OrderChanged.
 *
 * A CHARGE IS WRITTEN DOWN BEFORE IT IS SENT.
 *   1. The order, as it stands now, offers this press, and what is due is still the figure on its button.
 *   2. What it needs at Stripe is there: with a month in it, the page a client can cancel on.
 *   3. In one transaction the order is claimed (charging) under a new attempt, and the ledger says sent.
 *   4. Stripe is asked, once.
 *   5. In one transaction the ledger says what became of it, and the order goes where the rules say.
 *   6. The letter.
 * WHERE NO ANSWER CAME it stops at 4. Nothing is guessed and nothing is sent again: the order stays charging, and what moves it is a check,
 * which looks and never sends.
 *
 * A LINK IS ENDED BEFORE ITS PLACE IS TAKEN: it is shut at Stripe, and Stripe is asked whether it was paid. If it was, that payment is kept
 * and nothing else is done, so that no client pays twice where Stripe's news is late or lost.
 *
 * A TRANSACTION HOLDS NO LETTER AND NO CALL TO STRIPE, but for the webhook's, which is given the time for a call
 * (src/lib/arrivals/stripeWebhook.ts). A letter that fails undoes nothing: the press is answered with its words.
 */

import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type Stripe from 'stripe';
import { prisma } from '@/lib/prisma';
import { emailLinkPaid } from './orderEvents';
import { emailClient } from './orderMail';
import { chargeOf } from './orderReads';
import {
  cancelPage, cardToCharge, chargeCard, detachCard, failureOf, findCustomer, lookUp, makeCustomer, makeLink, paidByLink, productsOf, readyProducts, shutLink, stripeClient, throughOf,
  type Answer, type NotPaid, type Paid,
} from './orderStripe';
import {
  CANNOT, approvedLetter, declinedLetter, hourlyLetter, hoursLetter, laterLinkLetter, linkWords, noCardLetter, planLetter, priceLetter, refusedLetter, savedCard,
  type ChargeTold, type Letter, type OrderNews,
} from './orderWords';
import { OrderError, actsOf, dueOf, priceOf, stateAfter, type Charge, type ChargeKind, type Due, type Order, type OrderAct, type Price } from './orders';

type Db = Prisma.TransactionClient;

/** What a press is answered with: whether it was carried through, a refusal by the bank among what it can come to; and what is said of it, in red. */
export interface Pressed {
  readonly ok: boolean;
  readonly said: string | null;
}
const DONE: Pressed = { ok: true, said: null };
const cannot = (said: string): Pressed => ({ ok: false, said });

/** The order is not as it was read, or what was pressed is not what it offers. Nothing was done. */
export class OrderChanged extends Error {
  constructor() {
    super(CANNOT.changed);
    this.name = 'OrderChanged';
  }
}
/** What an order must hold for a press to be done with it, or an error by its id. */
function held<T>(value: T | null, order: Order, what: string): T {
  if (value === null) throw new OrderError(`order ${order.id} is ${order.state} and holds no ${what}`);
  return value;
}

/** The card saved with a request, and what was agreed to, emptied: six fields. */
const NO_CARD = { payment_method: null, card_brand: null, card_last4: null, charge_words: null, terms_day: null, agreed_at: null } as const;
const NO_LINK = { link_id: null, link_url: null } as const;
/** Who the ledger names where it was Stripe's own news. */
const BY_WEBHOOK = 'stripe-webhook';
/** How long after a charge was sent Stripe is asked about it at the earliest: nothing the route sent is still on its way by then. */
export const CHECK_AFTER_MS = 2 * 60 * 1000;

// ── THE TWO WRITES ───────────────────────────────────────────────────────────

/** THE ORDER IS MOVED, if it still is as it was read; or nothing is done. */
async function move(db: Db, order: Order, data: Prisma.service_ordersUpdateManyMutationInput): Promise<void> {
  const { count } = await db.service_orders.updateMany({ where: { id: order.id, state: order.state, attempt: order.attempt }, data });
  if (count !== 1) throw new OrderChanged();
}

type Told =
  | { readonly event: 'sent' | 'refused' | 'void'; readonly words: string }
  | { readonly event: 'linked'; readonly stripe_id: string; readonly words: string }
  | { readonly event: 'paid'; readonly stripe_id: string; readonly collected_cents: number };

/** THE LEDGER GETS A ROW: what became of an attempt, and what it was for. */
async function tell(db: Db, order: Order, attempt: string, { kind, once, month, hours }: Due, by: string, told: Told): Promise<void> {
  await db.service_charges.create({ data: { order_id: order.id, attempt, kind, once_cents: once, month_cents: month, hours, by_user: by, ...told } });
}
const paidRow = ({ id, cents }: Paid): Told => ({ event: 'paid', stripe_id: id, collected_cents: cents });

// ── WHAT IS ASKED BEFORE ANYTHING ────────────────────────────────────────────

/** The state offers it, or it is refused, by the rule the page draws by. */
function offered(order: Order, act: OrderAct): void {
  if (!actsOf(order).includes(act)) throw new OrderChanged();
}
/** What is due now is the figure that stood on the button, or nothing is done. */
function seen(due: Due | null, cents: number): Due {
  if (due === null || due.cents !== cents) throw new OrderChanged();
  return due;
}
/** What Stripe said where it was not an answer: it reaches the log by the order's id, and what the owner is told is the caller's. */
function failed(order: Order, what: string, error: unknown): NotPaid {
  const failure = failureOf(error);
  console.error(`[orders] ${what}:`, { order: order.id, state: order.state, words: failure.words });
  return failure;
}
/** The letter to the client, and what is said where it did not go out. */
async function emailed(order: Order, letter: () => Letter | Promise<Letter>, notSent: (email: string) => string = CANNOT.notEmailed): Promise<Pressed> {
  const { sent } = await emailClient(order, letter);
  return sent ? DONE : { ok: true, said: notSent(order.email) };
}

// ── A CHARGE ─────────────────────────────────────────────────────────────────

const LETTER_OF: Readonly<Record<ChargeKind, (told: ChargeTold) => Letter>> = { first: approvedLetter, plan: planLetter, hours: hoursLetter };
const emailCharged = (order: Order, due: Due, paid: Paid, cancel: () => Promise<string | null>): Promise<Pressed> =>
  emailed(order, async () => LETTER_OF[due.kind]({ need: order.need, due, collected: paid.cents, card: held(paid.card, order, 'name for the card that was charged'), cancel: due.month === null ? null : await cancel() }));

/** 3. The order is claimed under a new attempt, and the ledger says sent, with what was agreed to. */
async function claim(order: Order, due: Due, by: string): Promise<Order> {
  const attempt = randomUUID();
  const words = held(order.agreed, order, 'words that were agreed to');
  await prisma.$transaction(async (tx) => {
    await move(tx, order, { state: 'charging', attempt, ...(order.approved_at === null ? { approved_at: new Date() } : {}) });
    await tell(tx, order, attempt, due, by, { event: 'sent', words });
  });
  return { ...order, state: 'charging', attempt };
}

/** The customer's id is kept the moment there is one: lost, the saved card could be put on no other. */
async function keepCustomer(order: Order, customer: string): Promise<string> {
  await move(prisma, order, { stripe_customer: customer });
  return customer;
}

/** 4. Stripe is asked, once. The card is read back, for a client may have changed it there; and with none there is nothing to send. */
async function ask(order: Order, stripe: Stripe, due: Due): Promise<Answer> {
  try {
    const customer = order.stripe_customer ?? await keepCustomer(order, await makeCustomer(stripe, order));
    const card = await cardToCharge(stripe, customer);
    return card === null ? { became: 'refused', words: 'no card on file' } : await chargeCard(stripe, order, due, customer, card);
  } catch (error) {
    return failureOf(error);
  }
}

/** 5. What became of a charge is kept, and the order goes where the rules say. */
async function settle(order: Order, due: Due, answer: Paid | (NotPaid & { readonly became: 'refused' | 'void' }), by: string): Promise<void> {
  const attempt = held(order.attempt, order, 'attempt');
  await prisma.$transaction(async (tx) => {
    await move(tx, order, {
      state: stateAfter(due, answer.became),
      ...(answer.became !== 'paid' ? {} : { paid_at: answer.at, ...(answer.through === null ? {} : { stripe_subscription: answer.id, paid_through: answer.through }) }),
    });
    await tell(tx, order, attempt, due, by, answer.became === 'paid' ? paidRow(answer) : { event: answer.became, words: answer.words });
  });
}

/** A CHARGE, from its first step to its last. */
async function charge(order: Order, due: Due, by: string): Promise<Pressed> {
  const stripe = stripeClient();
  let cancel: string | null = null;
  if (due.month !== null) {
    try {
      cancel = await cancelPage(stripe);
      if (cancel === null) return cannot(CANNOT.cancelPageOff('charge'));
      await readyProducts(stripe, productsOf(order.need, due));
    } catch (error) {
      return cannot(CANNOT.stripeSaid('charge', failed(order, 'nothing was charged, for what a plan needs could not be read', error).words));
    }
  }
  const claimed = await claim(order, due, by);
  const answer = await ask(claimed, stripe, due);
  switch (answer.became) {
    case 'unknown':
      console.error('[orders] Stripe gave no answer to a charge — it waits to be checked:', { order: claimed.id, attempt: claimed.attempt, words: answer.words });
      return cannot(CANNOT.chargeUnanswered);
    case 'void':
      await settle(claimed, due, { became: 'void', words: answer.words }, by);
      return cannot(CANNOT.stripeSaid('charge', answer.words));
    case 'refused':
      await settle(claimed, due, { became: 'refused', words: answer.words }, by);
      return DONE;
    case 'paid':
      await settle(claimed, due, answer, by);
      return emailCharged(claimed, due, answer, async () => cancel);
  }
}

/** APPROVE AND CHARGE, and START THE PLAN. */
export async function chargeOrder(order: Order, cents: number, by: string): Promise<Pressed> {
  offered(order, 'charge');
  return charge(order, seen(dueOf(order), cents), by);
}

/** CHARGE FOR HOURS. */
export async function chargeHours(order: Order, hours: string, cents: number, by: string): Promise<Pressed> {
  offered(order, 'hours');
  return charge(order, seen(dueOf(order, hours), cents), by);
}

/** APPROVE, by the hour. Stripe is not asked. */
export async function approveOrder(order: Order): Promise<Pressed> {
  offered(order, 'approve');
  await move(prisma, order, { state: 'hourly', approved_at: new Date() });
  return emailed(order, () => hourlyLetter({ card: held(savedCard(order), order, 'card'), hour: held(order.hour_cents, order, 'hourly price') }));
}

/** CHECK WITH STRIPE. It looks, and sends nothing. */
export async function checkOrder(order: Order, by: string): Promise<Pressed> {
  offered(order, 'check');
  const sent = held(order.last, order, 'row that says it was sent');
  if (Date.now() - Date.parse(sent.created_at) < CHECK_AFTER_MS) return cannot(CANNOT.tooSoon);
  const due = held(dueOf(order), order, 'sum');
  const stripe = stripeClient();
  let answer: Answer | null;
  try {
    const found = order.stripe_customer ?? await findCustomer(stripe, order);
    if (found !== null && order.stripe_customer === null) await keepCustomer(order, found);
    answer = found === null ? null : await lookUp(stripe, order, due, found);
  } catch (error) {
    answer = { became: 'unknown', words: failed(order, 'what became of a charge could not be read', error).words };
  }
  if (answer === null) {
    await settle(order, due, { became: 'void', words: 'never charged' }, by);
    return { ok: true, said: CANNOT.neverCharged };
  }
  switch (answer.became) {
    case 'unknown':
    case 'void':
      return cannot(CANNOT.chargeUnanswered);
    case 'refused':
      await settle(order, due, { became: 'refused', words: answer.words }, by);
      return DONE;
    case 'paid':
      await settle(order, due, answer, by);
      return emailCharged(order, due, answer, () => cancelPage(stripe));
  }
}

// ── A PAY LINK ───────────────────────────────────────────────────────────────

/** A LINK WAS PAID, however it was learned. The card saved with the request leaves the order: another one paid. */
async function keepLinkPaid(db: Db, order: Order, due: Due, paid: Paid, by: string): Promise<void> {
  await move(db, order, {
    state: stateAfter(due, 'paid'), stripe_customer: paid.customer, paid_at: paid.at, ...NO_LINK, ...NO_CARD,
    ...(paid.through === null ? {} : { stripe_subscription: paid.id, paid_through: paid.through }),
  });
  await tell(db, order, held(order.attempt, order, 'attempt'), due, by, paidRow(paid));
}

/** A LINK IS ENDED. Null where nobody had paid it; or that payment is kept, the client is emailed, and this is what the owner is told. */
async function endLink(order: Order, stripe: Stripe, by: string): Promise<Pressed | null> {
  const paid = await shutLink(stripe, held(order.link_id, order, 'link'));
  if (paid === null) return null;
  const due = held(dueOf(order), order, 'sum');
  await prisma.$transaction((tx) => keepLinkPaid(tx, order, due, paid, by));
  const { sent } = await emailLinkPaid(order, { due, collected: paid.cents });
  return cannot([CANNOT.paidAlready, ...(sent ? [] : [CANNOT.notEmailed(order.email)])].join(' '));
}

/** The attempt of a link whose place is taken, or that was taken back: void, and why. Nothing where the order stood on no link. */
async function linkVoid(db: Db, order: Order, words: string, by: string): Promise<void> {
  if (order.state !== 'linked') return;
  await tell(db, order, held(order.attempt, order, 'attempt'), held(dueOf(order), order, 'sum'), by, { event: 'void', words });
}

const notSent = (order: Order, error: unknown): Pressed => {
  const { became, words } = failed(order, 'no pay link was sent', error);
  return cannot(became === 'unknown' ? CANNOT.linkUnanswered : CANNOT.stripeSaid('link', words));
};

/** A LINK IS MADE, kept and emailed: for a price, or for what is due. */
async function link(order: Order, due: Due, by: string, letter: (url: string) => Letter, price: Price | null): Promise<Pressed> {
  const stripe = stripeClient();
  const attempt = randomUUID();
  let made: { readonly id: string; readonly url: string };
  try {
    if ((due.month !== null || due.later !== null) && (await cancelPage(stripe)) === null) return cannot(CANNOT.cancelPageOff('link'));
    const ended = order.state === 'linked' ? await endLink(order, stripe, by) : null;
    if (ended !== null) return ended;
    await readyProducts(stripe, productsOf(order.need, due));
    made = await makeLink(stripe, { ...order, attempt }, due);
  } catch (error) {
    return notSent(order, error);
  }
  try {
    await prisma.$transaction(async (tx) => {
      await move(tx, order, {
        state: 'linked', attempt, link_id: made.id, link_url: made.url,
        ...(price === null ? {} : { once_cents: price.once_cents, month_cents: price.month_cents, hour_cents: null, month_later: price.month_later, quote: false, priced_at: new Date() }),
      });
      await linkVoid(tx, order, 'a new link took its place', by);
      await tell(tx, order, attempt, due, by, { event: 'linked', stripe_id: made.id, words: linkWords(due) });
    });
  } catch (error) {
    // Nobody was sent this one, and the order does not know it.
    await shutLink(stripe, made.id).catch((shut: unknown) => failed(order, `pay link ${made.id} is kept nowhere and could not be shut`, shut));
    throw error;
  }
  return emailed(order, () => letter(made.url), CANNOT.linkNotEmailed);
}

/** EMAIL A PAY LINK, and EMAIL IT AGAIN. */
export async function linkOrder(order: Order, cents: number, by: string): Promise<Pressed> {
  offered(order, 'link');
  const due = seen(dueOf(order), cents);
  const card = savedCard(order);
  return link(order, due, by, (url) => (due.kind !== 'first' ? laterLinkLetter(due, url) : card === null ? noCardLetter(due, url) : refusedLetter(due, card, url)), null);
}

/** EMAIL THIS PRICE. It is the order's from then on. */
export async function priceOrder(order: Order, once: string, month: string, by: string): Promise<Pressed> {
  offered(order, 'price');
  const price = priceOf(order.need, once, month);
  return price === null ? cannot(CANNOT.notAPrice) : link(order, price.due, by, (url) => priceLetter(price.due, url), price);
}

/** TAKE THE LINK BACK. */
export async function shutOrderLink(order: Order, by: string): Promise<Pressed> {
  offered(order, 'shut');
  const due = held(dueOf(order), order, 'sum');
  const stripe = stripeClient();
  try {
    const ended = await endLink(order, stripe, by);
    if (ended !== null) return ended;
  } catch (error) {
    failed(order, 'a pay link was not taken back', error);
    return cannot(CANNOT.linkStillOpen);
  }
  await prisma.$transaction(async (tx) => {
    await move(tx, order, { state: stateAfter(due, 'void'), ...NO_LINK });
    await linkVoid(tx, order, 'taken back', by);
  });
  return DONE;
}

// ── NO, AND DONE ─────────────────────────────────────────────────────────────

/** DECLINE. A card that is on a customer at Stripe is taken off it first. */
export async function declineOrder(order: Order, by: string): Promise<Pressed> {
  offered(order, 'decline');
  const method = order.stripe_customer === null ? null : order.payment_method;
  if (order.state === 'linked' || method !== null) {
    const stripe = stripeClient();
    try {
      const ended = order.state === 'linked' ? await endLink(order, stripe, by) : null;
      if (ended !== null) return ended;
      if (method !== null) await detachCard(stripe, method);
    } catch (error) {
      failed(order, 'a request was not declined', error);
      return cannot(CANNOT.notDeclined);
    }
  }
  await prisma.$transaction(async (tx) => {
    await move(tx, order, { state: 'declined', closed_at: new Date(), ...NO_LINK, ...NO_CARD });
    await linkVoid(tx, order, 'declined', by);
  });
  return emailed(order, () => declinedLetter(savedCard(order) !== null));
}

/** CLOSE. The card leaves the block, and nobody is emailed. */
export async function closeOrder(order: Order): Promise<Pressed> {
  offered(order, 'close');
  await move(prisma, order, { state: 'closed', closed_at: new Date() });
  return DONE;
}

// ── STRIPE'S OWN NEWS ────────────────────────────────────────────────────────

const at = (unix: number): Date => new Date(unix * 1000);
/** The day a plan ends, where it was canceled. cancel_at is read first, for Stripe's own cancel page may set that one alone. */
const endOf = (plan: Stripe.Subscription): Date | null => (plan.cancel_at !== null ? at(plan.cancel_at) : plan.cancel_at_period_end ? throughOf(plan) : null);

/** What a link that was shut had been for, as its row says. */
const forWhat = ({ kind, once_cents, month_cents, hours }: Charge): Due => ({ kind, once: once_cents, month: month_cents, later: null, hours, cents: (once_cents ?? 0) + (month_cents ?? 0) });

/** A PAID CHECKOUT: of the order's link; or of one that was shut, for which the ledger is written and nothing is moved. */
async function keepCheckout(order: Order, db: Db, event: Stripe.CheckoutSessionCompletedEvent): Promise<readonly OrderNews[]> {
  const session = event.data.object;
  const attempt = held(session.metadata?.service_attempt ?? null, order, `attempt on checkout ${session.id}`);
  const rows = (await db.service_charges.findMany({ where: { order_id: order.id, attempt } })).map(chargeOf);
  if (rows.some((row) => row.event === 'paid')) return [];
  const linked = rows.find((row) => row.event === 'linked');
  if (linked === undefined) throw new OrderError(`checkout ${session.id} was paid under attempt ${attempt} of order ${order.id}, which holds no pay link`);
  const out = order.state === 'linked' && order.attempt === attempt;
  const due = out ? held(dueOf(order), order, 'sum') : forWhat(linked);
  const paid = await paidByLink(stripeClient(), session, at(event.created));
  if (out) await keepLinkPaid(db, order, due, paid, BY_WEBHOOK);
  else await tell(db, order, attempt, due, BY_WEBHOOK, paidRow(paid));
  return [{ order, what: 'paid', due, collected: paid.cents, shut: !out }];
}

/** STRIPE'S OWN NEWS of an order, inside its delivery. What is handed back is what there is to tell once the delivery is committed. */
export async function keepOrderEvent(order: Order, db: Db, event: Stripe.Event): Promise<readonly OrderNews[]> {
  if (event.type === 'checkout.session.completed') return keepCheckout(order, db, event);
  // Of a plan: only one that runs has news to keep.
  if (order.state !== 'active') return [];
  switch (event.type) {
    case 'customer.subscription.updated': {
      const plan = event.data.object;
      const past_due = plan.status === 'past_due' || plan.status === 'unpaid';
      const ends = endOf(plan);
      await move(db, order, { past_due, ends_at: ends, ...(plan.status === 'active' ? { paid_through: throughOf(plan) } : {}) });
      return [
        ...(past_due && !order.past_due ? [{ order, what: 'refused' as const }] : []),
        ...(ends !== null && order.ends_at === null ? [{ order, what: 'canceled' as const, day: ends.toISOString() }] : []),
        ...(ends === null && order.ends_at !== null ? [{ order, what: 'kept' as const }] : []),
      ];
    }
    case 'invoice.payment_failed':
      if (order.past_due) return [];
      await move(db, order, { past_due: true });
      return [{ order, what: 'refused' }];
    case 'customer.subscription.deleted': {
      const ended = at(event.data.object.ended_at ?? event.created);
      await move(db, order, { state: 'ended', closed_at: ended, ends_at: ended });
      return [{ order, what: 'ended', day: ended.toISOString() }];
    }
    default:
      throw new OrderError(`Stripe's ${event.type} is no news this keeps for order ${order.id}`);
  }
}
