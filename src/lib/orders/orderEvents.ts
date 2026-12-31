/**
 * SERVICE-PAY-02 (Alex, design canvas, 2026-12-29) — STRIPE'S OWN NEWS OF AN ORDER, for the webhook (src/app/api/stripe/webhook/route.ts):
 * whose order an event is about, looked for first of all, and the letters that go once the delivery is committed.
 *
 * WHOSE ORDER. A finished checkout names it in what was written on its pay link, which Stripe copies there. A monthly plan is known by its
 * id, and an invoice by its plan's (subscriptionIdOfInvoice, src/lib/lapse.ts). Any other event, and one that is about no order, is the
 * plans' of the app, and the webhook goes on as it did.
 *
 * It writes nothing: src/lib/orders/orderFlow.ts keeps the event, and hands back what there is to tell.
 */

import type { Prisma } from '@prisma/client';
import type Stripe from 'stripe';
import type { MailSendResult } from '@/lib/auth/verification';
import { subscriptionIdOfInvoice } from '@/lib/lapse';
import { emailClient, emailOwner, type Client } from './orderMail';
import { orderOf } from './orderReads';
import { cancelPage, stripeClient } from './orderStripe';
import { linkPaidLetter, type ChargeTold, type OrderNews } from './orderWords';
import { OrderError, type Order } from './orders';

/**
 * THE ORDER OF A MONTHLY PLAN, its row held until the delivery is over. Stripe tells one thing by two events at one instant, a refused month by
 * its invoice's and by its plan's: the second waits here, and reads the order as the first left it, so that the owner is told once.
 */
async function orderOfPlan(db: Prisma.TransactionClient, plan: string): Promise<Order | null> {
  await db.$queryRaw`SELECT id FROM service_orders WHERE stripe_subscription = ${plan} FOR UPDATE`;
  return orderOf(db, { stripe_subscription: plan });
}

/** THE ORDER OF AN EVENT, or null where it is about none. A checkout that names an order this database does not hold is an error. */
export async function orderOfEvent(db: Prisma.TransactionClient, event: Stripe.Event): Promise<Order | null> {
  switch (event.type) {
    case 'checkout.session.completed': {
      const { id: checkout, metadata } = event.data.object;
      if (!metadata?.service_order) return null;
      const order = await orderOf(db, { id: metadata.service_order });
      if (order === null) throw new OrderError(`checkout ${checkout} was paid for order ${metadata.service_order}, which is not on file`);
      return order;
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      return orderOfPlan(db, event.data.object.id);
    case 'invoice.payment_failed': {
      const plan = subscriptionIdOfInvoice(event.data.object);
      return plan === null ? null : orderOfPlan(db, plan);
    }
    default:
      return null;
  }
}

/** A PAY LINK WAS PAID, told to the client. Where a month was charged the letter holds the page they cancel on, read back for it. */
export async function emailLinkPaid(client: Client, { due, collected }: Pick<ChargeTold, 'due' | 'collected'>): Promise<MailSendResult> {
  return emailClient(client, async () => linkPaidLetter({ due, collected, cancel: due.month === null ? null : await cancelPage(stripeClient()) }));
}

/** THE LETTERS OF A DELIVERY, once it is committed: a client whose link was paid is told first, for the owner's letter says whether that one went out. */
export async function sendOrderNews(all: readonly OrderNews[]): Promise<void> {
  for (const news of all) {
    const told = news.what !== 'paid' || news.shut || (await emailLinkPaid(news.order, news)).sent;
    await emailOwner(news, told);
  }
}
