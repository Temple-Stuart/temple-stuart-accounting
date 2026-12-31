/**
 * SERVICE-PAY-02 (Alex, design canvas, 2026-12-29) — WHAT IS ASKED OF STRIPE FOR AN ORDER. This is the one file that calls Stripe for one
 * (src/lib/frontPageLaw.ts holds that): the customer, the card, the charge, the monthly plan, the pay link, the cancel page, and the look
 * at what became of a charge whose answer was lost. It writes nothing of its own: what an answer comes to is handed back, and
 * src/lib/orders/orderFlow.ts keeps it.
 *
 * WHAT IS MADE IS MADE ONCE. The attempt is in the key of every create, so the library's one retry, and a second press, are one request to
 * Stripe and are carried out once. Every call waits twenty seconds at the most.
 *
 * WHAT AN ANSWER MEANS.
 *   paid      a payment that succeeded, or a plan that is active. The figure kept is what Stripe says it collected.
 *   refused   a card error: its decline code, or its code.
 *   void      any other 4xx but 409: Stripe did not take the request, and says why.
 *   unknown   all the rest: no connection, no answer in time, a 409, a 5xx, a status this file does not name. NOTHING IS WRITTEN FOR IT
 *             and nothing is guessed: the order stays charging, to be checked.
 * What is no error of Stripe's is thrown on.
 */

import Stripe from 'stripe';
import type { FrontNeed } from '@/lib/proposalNeeds';
import { getStripe } from '@/lib/stripe';
import { PAY_PAGE_WORDS, type CardNamed } from './orderWords';
import { OrderError, type Due, type Order } from './orders';

/** getStripe()'s client. Where the key is not set, its own words are what the owner is told, and nothing is written. */
export function stripeClient(): Stripe {
  try {
    return getStripe();
  } catch (error) {
    throw new OrderError(error instanceof Error ? error.message : String(error));
  }
}

/** Every call waits twenty seconds at the most, and the library tries it once more. */
const ASK = { timeout: 20_000, maxNetworkRetries: 1 } as const;
const under = (key: string) => ({ ...ASK, idempotencyKey: key });
const dateOf = (unix: number): Date => new Date(unix * 1000);
const idOf = (held: string | { readonly id: string } | null, what: string): string => {
  if (held === null) throw new OrderError(`Stripe names no ${what}`);
  return typeof held === 'string' ? held : held.id;
};

// ── WHAT AN ANSWER MEANS ─────────────────────────────────────────────────────

export interface Paid {
  readonly became: 'paid';
  /** The payment, or the monthly plan, and whose it is, as Stripe calls them. */
  readonly id: string;
  readonly customer: string;
  /** What Stripe collected, and when. */
  readonly cents: number;
  readonly at: Date;
  /** For a monthly plan, through when it is paid; null for one payment. */
  readonly through: Date | null;
  /** The card, where the answer names it. */
  readonly card: CardNamed | null;
}
export interface NotPaid {
  readonly became: 'refused' | 'void' | 'unknown';
  /** The code of a refusal; for the others, what was said. */
  readonly words: string;
}
export type Answer = Paid | NotPaid;

/** The code a refusal is kept under: Stripe's decline code, or its error code where there is no other. */
const refusalOf = ({ decline_code, code }: { readonly decline_code?: string; readonly code?: string }): NotPaid => ({ became: 'refused', words: decline_code ?? code ?? 'no reason given' });
const unknown = (words: string): NotPaid => ({ became: 'unknown', words });

/** WHAT A FAILURE MEANS, by the head's table; what is no error of Stripe's is thrown on. */
export function failureOf(error: unknown): NotPaid {
  if (!(error instanceof Stripe.errors.StripeError)) throw error;
  if (error instanceof Stripe.errors.StripeCardError) return refusalOf(error);
  const { statusCode: status, message } = error;
  return status !== undefined && status >= 400 && status < 500 && status !== 409 ? { became: 'void', words: message } : unknown(message);
}

const cardOf = (method: string | Stripe.PaymentMethod | null): CardNamed | null =>
  method === null || typeof method === 'string' || !method.card ? null : { brand: method.card.brand, last4: method.card.last4 };

/** The day a monthly plan is paid through: the end of the period its one item is in. */
export function throughOf(subscription: Stripe.Subscription): Date {
  const end = subscription.items.data[0]?.current_period_end;
  if (typeof end !== 'number') throw new OrderError(`plan ${subscription.id} names no end of its period`);
  return dateOf(end);
}

function paymentAnswer(intent: Stripe.PaymentIntent, card: CardNamed | null): Answer {
  if (intent.status === 'succeeded') return { became: 'paid', id: intent.id, customer: idOf(intent.customer, 'customer on the payment'), cents: intent.amount_received, at: dateOf(intent.created), through: null, card };
  if (intent.last_payment_error !== null) return refusalOf(intent.last_payment_error);
  return unknown(`payment ${intent.id} is ${intent.status}`);
}

function planAnswer(subscription: Stripe.Subscription, card: CardNamed | null): Answer {
  const { id, status, customer, created, latest_invoice: invoice } = subscription;
  if (status !== 'active' || invoice === null || typeof invoice === 'string') return unknown(`plan ${id} is ${status}`);
  return { became: 'paid', id, customer: idOf(customer, 'customer on the plan'), cents: invoice.amount_paid, at: dateOf(created), through: throughOf(subscription), card };
}

// ── THE PRODUCTS ─────────────────────────────────────────────────────────────

/** The products, under fixed ids, by their names on a client's receipt. */
export const SERVICE_PRODUCTS = {
  'service-books-month': 'Bookkeeping',
  'service-books-once': 'Catch-up bookkeeping',
  'service-full-once': 'Full setup',
  'service-partial-once': 'Partial setup',
  'service-plan-month': 'Maintenance plan',
  'service-hours': 'Maintenance by the hour',
  'service-other-month': 'Professional services',
  'service-other-once': 'Professional services',
} as const;
export type ServiceProduct = keyof typeof SERVICE_PRODUCTS;

const MONTH_OF: Readonly<Record<FrontNeed, ServiceProduct>> = {
  books: 'service-books-month', full: 'service-plan-month', partial: 'service-plan-month', upkeep: 'service-plan-month', ask: 'service-other-month',
};
const ONCE_OF: Readonly<Record<FrontNeed, ServiceProduct>> = {
  books: 'service-books-once', full: 'service-full-once', partial: 'service-partial-once', upkeep: 'service-other-once', ask: 'service-other-once',
};
/** What each sum is for. */
const monthOf = (need: FrontNeed): ServiceProduct => MONTH_OF[need];
const onceOf = (need: FrontNeed, due: Due): ServiceProduct => (due.kind === 'hours' ? 'service-hours' : ONCE_OF[need]);
/** The products a charge or a link of this names. */
export const productsOf = (need: FrontNeed, due: Due): readonly ServiceProduct[] => [...(due.month === null ? [] : [monthOf(need)]), ...(due.once === null ? [] : [onceOf(need, due)])];

/** A product is read, and made the first time it is not there. That is its beginning, not another way around a failure: any other stops. */
export async function readyProducts(stripe: Stripe, ids: readonly ServiceProduct[]): Promise<void> {
  for (const id of ids) {
    try {
      await stripe.products.retrieve(id, undefined, ASK);
    } catch (error) {
      if (!(error instanceof Stripe.errors.StripeInvalidRequestError) || error.code !== 'resource_missing') throw error;
      await stripe.products.create({ id, name: SERVICE_PRODUCTS[id] }, under(`service-product:${id}`));
    }
  }
}

const USD = 'usd';
const monthly = (need: FrontNeed, cents: number) => ({ currency: USD, product: monthOf(need), recurring: { interval: 'month' as const }, unit_amount: cents });
const single = (need: FrontNeed, due: Due, cents: number) => ({ currency: USD, product: onceOf(need, due), unit_amount: cents });
/** The attempt a create is made under: its key, and with the order's id what is written on everything made for it. */
const attemptOf = ({ id, attempt }: Order): string => {
  if (attempt === null) throw new OrderError(`order ${id} has no attempt to ask Stripe under`);
  return attempt;
};
const marks = (order: Order) => ({ service_order: order.id, service_attempt: attemptOf(order) });

// ── THE CUSTOMER, THE CARD, THE CHARGE ───────────────────────────────────────

/** THE CUSTOMER, once for an order, with the card that was saved with the request. */
export async function makeCustomer(stripe: Stripe, order: Order): Promise<string> {
  const method = order.payment_method;
  if (method === null) throw new OrderError(`order ${order.id} has no saved card to make a customer with`);
  const customer = await stripe.customers.create(
    { name: order.name, email: order.email, payment_method: method, invoice_settings: { default_payment_method: method }, metadata: { service_order: order.id } },
    under(`service-customer:${attemptOf(order)}`),
  );
  return customer.id;
}

/** THE CARD to charge: the newest on the customer, read back for each charge, since they can change it there. Null where there is none. */
export async function cardToCharge(stripe: Stripe, customer: string): Promise<(CardNamed & { readonly id: string }) | null> {
  const { data: [method] } = await stripe.paymentMethods.list({ customer, type: 'card', limit: 1 }, ASK);
  const card = method === undefined ? null : cardOf(method);
  return card === null ? null : { id: method.id, ...card };
}

/** THE CHARGE, asked for once: a sum, or a monthly plan with the sum charged once on its first invoice. */
export async function chargeCard(stripe: Stripe, order: Order, due: Due, customer: string, card: CardNamed & { readonly id: string }): Promise<Answer> {
  const { need } = order;
  const key = under(`service-charge:${attemptOf(order)}`);
  if (due.month === null) {
    const intent = await stripe.paymentIntents.create({
      amount: due.cents, currency: USD, customer, payment_method: card.id, payment_method_types: ['card'], confirm: true, off_session: true,
      description: SERVICE_PRODUCTS[onceOf(need, due)], metadata: marks(order),
    }, key);
    return paymentAnswer(intent, card);
  }
  const subscription = await stripe.subscriptions.create({
    customer, default_payment_method: card.id, payment_behavior: 'error_if_incomplete', off_session: true,
    items: [{ price_data: monthly(need, due.month) }],
    ...(due.once === null ? {} : { add_invoice_items: [{ price_data: single(need, due, due.once) }] }),
    metadata: marks(order), expand: ['latest_invoice'],
  }, key);
  return planAnswer(subscription, card);
}

// ── THE LOOK ─────────────────────────────────────────────────────────────────

/** The customer made for this order whose id was lost, by what is written on it; null where none was made. */
export async function findCustomer(stripe: Stripe, order: Order): Promise<string | null> {
  for await (const customer of stripe.customers.list({ email: order.email, limit: 100 }, ASK)) if (customer.metadata.service_order === order.id) return customer.id;
  return null;
}

/** WHAT STRIPE HOLDS FOR ONE ATTEMPT. It looks, and sends nothing. Null where nothing is under it: it was never charged. */
export async function lookUp(stripe: Stripe, order: Order, due: Due, customer: string): Promise<Answer | null> {
  const attempt = attemptOf(order);
  if (due.month === null) {
    for await (const intent of stripe.paymentIntents.list({ customer, limit: 100, expand: ['data.payment_method'] }, ASK)) if (intent.metadata.service_attempt === attempt) return paymentAnswer(intent, cardOf(intent.payment_method));
    return null;
  }
  const held = { customer, status: 'all' as const, limit: 100, expand: ['data.latest_invoice', 'data.default_payment_method'] };
  for await (const subscription of stripe.subscriptions.list(held, ASK)) if (subscription.metadata.service_attempt === attempt) return planAnswer(subscription, cardOf(subscription.default_payment_method));
  return null;
}

// ── THE PAY LINK ─────────────────────────────────────────────────────────────

/** A PAY LINK, for one payment. What is written on it Stripe copies to its checkout, which is how its news names the order. */
export async function makeLink(stripe: Stripe, order: Order, due: Due): Promise<{ readonly id: string; readonly url: string }> {
  const { need } = order;
  const metadata = marks(order);
  const link = await stripe.paymentLinks.create({
    line_items: [
      ...(due.month === null ? [] : [{ price_data: monthly(need, due.month), quantity: 1 }]),
      ...(due.once === null ? [] : [{ price_data: single(need, due, due.once), quantity: 1 }]),
    ],
    payment_method_types: ['card'],
    restrictions: { completed_sessions: { limit: 1 } },
    inactive_message: PAY_PAGE_WORDS.shut,
    custom_text: { submit: { message: PAY_PAGE_WORDS.terms } },
    after_completion: { type: 'hosted_confirmation', hosted_confirmation: { custom_message: PAY_PAGE_WORDS.paid } },
    metadata,
    ...(due.month === null
      ? { customer_creation: 'always' as const, payment_intent_data: { metadata, ...(due.later === null ? {} : { setup_future_usage: 'off_session' as const }) } }
      : { subscription_data: { metadata } }),
  }, under(`service-link:${attemptOf(order)}`));
  return { id: link.id, url: link.url };
}

/** What was paid by a link, and when, from its finished checkout. A plan is read where the checkout names only its id. */
export async function paidByLink(stripe: Stripe, session: Stripe.Checkout.Session, at: Date): Promise<Paid> {
  const { id, payment_status: status, amount_total: cents, subscription: plan, payment_intent: intent } = session;
  if (status !== 'paid' || cents === null) throw new OrderError(`checkout ${id} is finished and ${status}`);
  const told = { became: 'paid' as const, customer: idOf(session.customer, 'customer on the checkout'), cents, at, card: null };
  if (plan === null) return { ...told, id: idOf(intent, 'payment on the checkout'), through: null };
  const subscription = typeof plan === 'string' ? await stripe.subscriptions.retrieve(plan, undefined, ASK) : plan;
  return { ...told, id: subscription.id, through: throughOf(subscription) };
}

/** A LINK IS SHUT, so nobody can pay it from now on; then Stripe is asked whether somebody had. */
export async function shutLink(stripe: Stripe, link: string): Promise<Paid | null> {
  await stripe.paymentLinks.update(link, { active: false }, ASK);
  const { data: [session] } = await stripe.checkout.sessions.list({ payment_link: link, status: 'complete', limit: 1, expand: ['data.subscription', 'data.payment_intent'] }, ASK);
  if (session === undefined) return null;
  const made = session.subscription ?? session.payment_intent;
  if (made === null || typeof made === 'string') throw new OrderError(`checkout ${session.id} does not say when it was paid`);
  return paidByLink(stripe, session, dateOf(made.created));
}

// ── THE CARD TAKEN OFF, AND THE CANCEL PAGE ──────────────────────────────────

/** The saved card is taken off its customer, where it is on one. */
export async function detachCard(stripe: Stripe, method: string): Promise<void> {
  const { customer } = await stripe.paymentMethods.retrieve(method, undefined, ASK);
  if (customer !== null) await stripe.paymentMethods.detach(method, undefined, ASK);
}

/** THE CANCEL PAGE, by its address; null where a client could not cancel there at the end of the month they paid for. */
export async function cancelPage(stripe: Stripe): Promise<string | null> {
  const { data: [portal] } = await stripe.billingPortal.configurations.list({ is_default: true, active: true, limit: 1 }, ASK);
  if (portal === undefined) return null;
  const { login_page: page, features: { subscription_cancel: cancel } } = portal;
  return page.enabled && cancel.enabled && cancel.mode === 'at_period_end' ? page.url : null;
}
