/**
 * SERVICE-PAY-02 (Alex, design canvas, 2026-12-29) — AN ORDER, READ: one with its request and its ledger, for the flow and for Stripe's own
 * news; and every one the Requests block on /crm shows.
 *
 * ONE READING OF A REQUEST. The block's answers are proposalRowsOf's (src/lib/crm/crm.ts), which the Proposals table under it draws too, so
 * the two say one thing. The site and the phone are kept among the answers, and stand beside the email here.
 *
 * EVERY ROW OF AN ORDER'S LEDGER IS READ, by seq; what the order stands on is standingOf's (orders.ts).
 *
 * A row that contradicts itself, a state or a service no code writes, is refused by name: nothing is shown or charged from it. So is an order
 * whose line, button or question cannot be said by what it and its ledger hold: found here it is this read's error, and not the page's.
 *
 * READS ONLY. The database is handed in, for the webhook reads inside its delivery's transaction.
 */

import type { Prisma, service_charges, service_orders } from '@prisma/client';
import { proposalRowsOf } from '@/lib/crm/crm';
import { FRONT_NEEDS, type FrontNeed } from '@/lib/proposalNeeds';
import {
  CHARGE_EVENTS, CHARGE_KINDS, ORDERS_PUT_AWAY, ORDER_STATES, OrderError, actsOf, agreedOf, dueOf, standingOf, type Charge, type Order, type OrderFacts, type RequestShown,
} from './orders';
import { askWords, buttonWords, lineWords } from './orderWords';

type Db = Prisma.TransactionClient;

/** One of the words a CHECK holds, or a data error by name. */
function wordOf<Word extends string>(words: readonly Word[], value: string, where: string): Word {
  const word = words.find((one) => one === value);
  if (word === undefined) throw new OrderError(`${where} holds "${value}", which is none of its words — a data error, reported`);
  return word;
}
const iso = (at: Date | null): string | null => (at === null ? null : at.toISOString());

/** A row of the ledger, read. */
export const chargeOf = ({ seq, attempt, event, kind, once_cents, month_cents, hours, collected_cents, stripe_id, words, created_at }: service_charges): Charge => ({
  seq, attempt, once_cents, month_cents, collected_cents, stripe_id, words,
  event: wordOf(CHARGE_EVENTS, event, `service_charges ${seq}.event`),
  kind: wordOf(CHARGE_KINDS, kind, `service_charges ${seq}.kind`),
  hours: hours === null ? null : hours.toNumber(),
  created_at: created_at.toISOString(),
});

/** What the rules and the words read of an order. */
const factsOf = (row: service_orders, need: string, name: string, ledger: readonly Charge[]): OrderFacts => ({
  need: wordOf<FrontNeed>(FRONT_NEEDS, need, `the request of service_orders ${row.id}`),
  name,
  state: wordOf(ORDER_STATES, row.state, `service_orders ${row.id}.state`),
  once_cents: row.once_cents, month_cents: row.month_cents, hour_cents: row.hour_cents, month_later: row.month_later, quote: row.quote,
  card_brand: row.card_brand, card_last4: row.card_last4,
  priced_at: iso(row.priced_at), approved_at: iso(row.approved_at), paid_at: iso(row.paid_at), paid_through: iso(row.paid_through), ends_at: iso(row.ends_at), closed_at: iso(row.closed_at),
  past_due: row.past_due,
  ...standingOf(row.attempt, ledger),
});

/** ONE ORDER, by its id or by its monthly plan's, with the service, the name and the email of its request, and its ledger; or null. */
export async function orderOf(db: Db, by: { readonly id: string } | { readonly stripe_subscription: string }): Promise<Order | null> {
  const row = await db.service_orders.findUnique({ where: by });
  if (row === null) return null;
  const request = await db.proposals.findUnique({ where: { id: row.proposal_id }, select: { need: true, name: true, email: true } });
  if (request === null) throw new OrderError(`service_orders ${row.id} stands on no request — a data error, reported`);
  const ledger = (await db.service_charges.findMany({ where: { order_id: row.id }, orderBy: { seq: 'asc' } })).map(chargeOf);
  return {
    ...factsOf(row, request.need, request.name, ledger),
    id: row.id, email: request.email, payment_method: row.payment_method, attempt: row.attempt,
    stripe_customer: row.stripe_customer, stripe_subscription: row.stripe_subscription, link_id: row.link_id, link_url: row.link_url,
    agreed: agreedOf({ charge_words: row.charge_words, terms_day: row.terms_day === null ? null : row.terms_day.toISOString().slice(0, 10) }, ledger),
  };
}

/** A request the page can draw: its line can be said, and each button and question that waits for nothing typed. */
function sayable(request: RequestShown): RequestShown {
  try {
    const due = dueOf(request);
    lineWords(request);
    for (const act of actsOf(request)) {
      buttonWords(act, request, due);
      if (act !== 'price' && act !== 'hours') askWords(act, request, due);
    }
    return request;
  } catch (error) {
    throw new OrderError(`service_orders ${request.id} contradicts itself (${error instanceof Error ? error.message : String(error)}) — a data error, reported`);
  }
}

/** EVERY REQUEST THE BLOCK SHOWS, the newest first: each that has an order, but for the ones put away. */
export async function requestsShown(db: Db): Promise<readonly RequestShown[]> {
  const rows = await db.service_orders.findMany({ where: { state: { notIn: [...ORDERS_PUT_AWAY] } } });
  const [requests, charges] = await Promise.all([
    db.proposals.findMany({
      where: { id: { in: rows.map((row) => row.proposal_id) } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, createdAt: true, name: true, email: true, business: true, need: true, referralSource: true, answers: true },
    }),
    db.service_charges.findMany({ where: { order_id: { in: rows.map((row) => row.id) } }, orderBy: { seq: 'asc' } }),
  ]);
  const drawn = proposalRowsOf(requests.map(({ createdAt, referralSource, ...request }) => ({
    ...request, created_at: createdAt.toISOString(), referral_source: referralSource,
    modules: null, start_window: null, budget_range: null, current_stack: null, hard_deadline: null, deadline_driver: null, links: null, team_size: null, notes_from_them: null,
  })));
  const held = rows.filter((row) => !drawn.some((request) => request.id === row.proposal_id));
  if (held.length > 0) throw new OrderError(`service_orders ${held.map((row) => row.id).join(', ')} stand on no request — a data error, reported`);
  return drawn.flatMap((request) => rows.filter((row) => row.proposal_id === request.id).map((row): RequestShown => {
    const answers = request.answers ?? [];
    const answerTo = (key: string): string | null => answers.find((one) => one.key === key)?.answer ?? null;
    return sayable({
      ...factsOf(row, request.need, request.name, charges.filter((charge) => charge.order_id === row.id).map(chargeOf)),
      id: row.id, email: request.email, business: request.business, phone: answerTo('phone'), web: answerTo('web'),
      came: request.created_at, found: row.found,
      answers: answers.filter(({ key }) => key !== 'phone' && key !== 'web').map(({ key, question, answer }) => ({ key, question, answer })),
      stripe_customer: row.stripe_customer, link_url: row.link_url,
    });
  }));
}
