import { createHmac } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { rateLimit, RateLimitError } from '@/lib/rateLimit';
import { ORDER_OPEN, keptAnswers, orderSums, requestSealHolds } from '@/lib/frontRequests';
import { FRONT_FOUND, chargeWords } from '@/lib/frontServices';
import { emailRequest } from '@/lib/orders/orderMail';
import { FRONT_NEEDS, type FrontNeed } from '@/lib/proposalNeeds';
import { sendRequestMail } from '@/lib/requestMail';
import { SERVICE_TERMS_DAY } from '@/lib/serviceTerms';

/**
 * SERVICE-PAY-01 (Alex, design canvas, 2026-12-29) — POST /api/proposals/add: WHAT IS ADDED TO A REQUEST from the guest home page once it
 * is kept (POST /api/proposals), and nothing else: a saved card's stand-in with what was agreed to, or how the visitor found the site.
 * The page's hook sends both (src/hooks/useFrontRequest.ts FRONT_ADD_API).
 *
 * PUBLIC, under the prefix that is there already (src/middleware.ts PUBLIC_PATHS /api/proposals), and safe to be, in this order:
 *   1. THE LIMIT, before a byte of the body is read: 20 an hour for each hashed address (rateLimit under proposal-add).
 *   2. THE SHAPE: two, each strict, and no other. One field more is refused, and so is a price, which neither has a place for. What names
 *      a card must open with pm_, as Stripe's stand-in for one does, so a card number fits nowhere.
 *   3. THE SEAL (src/lib/frontRequests.ts), before any read: only the browser that sent the request was given it. A wrong one is answered
 *      word for word as a request that is not there, so no answer tells which requests are.
 *   4. The reads and the write: one order, while it is still open or ready. The request itself is never rewritten.
 *
 * A CARD IS KEPT ON THE SERVER'S OWN SENTENCE. What it agrees to is worked out again from the answers that were KEPT, and it and the day of
 * the terms must be word for word what was sent, and the order's sums the ones that sentence says; or the page is out of date, and nothing
 * is kept. Then the letter to the owner (src/lib/requestMail.ts), which is never thrown. SERVICE-PAY-02 (Alex, design canvas, 2026-12-29):
 * and after it one to the visitor, I got your request (src/lib/orders/orderMail.ts), for the first card of a request alone: its order was
 * open until that came, so another card in its place sends none. It is never thrown either, and the visitor's answer is the same.
 *
 * NOTHING IS CHARGED, AND STRIPE IS NOT CALLED. The browser gave the card to Stripe and hands over what Stripe calls it; no file in this
 * folder imports Stripe (src/lib/frontPageLaw.ts holds that).
 */

const named = { id: z.string().uuid(), seal: z.string().max(64) };
const cardSchema = z.object({
  ...named,
  card: z.object({ paymentMethod: z.string().regex(/^pm_[A-Za-z0-9_]{8,120}$/), brand: z.string().regex(/^[a-z_]{1,40}$/), last4: z.string().regex(/^[0-9]{4}$/) }).strict(),
  charge: z.string().max(1000),
  terms: z.string().max(10),
}).strict();
const foundSchema = z.object({ ...named, found: z.enum(FRONT_FOUND) }).strict();

const isFront = (need: string): need is FrontNeed => (FRONT_NEEDS as readonly string[]).includes(need);
const refuse = (status: number, error: string, issues?: string[]) => NextResponse.json(issues === undefined ? { error } : { error, issues }, { status });
const notThere = () => refuse(404, 'That request was not found. Please send it again.');
const outOfDate = () => refuse(409, 'This page is out of date. Please reload it and send your request again.');

export async function POST(request: Request) {
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      // As in the request route: fail loud, never hash with a guessable key.
      throw new Error('JWT_SECRET environment variable is required for IP hashing');
    }

    // 1. The limit, for the hashed address.
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';
    const ipHash = createHmac('sha256', secret).update(ip).digest('hex');
    try {
      await rateLimit(`proposal-add:${ipHash}`, { limit: 20, windowSeconds: 3600 });
    } catch (error) {
      if (error instanceof RateLimitError) {
        return NextResponse.json(
          { error: 'Too many submissions — please try again later.' },
          { status: 429, headers: { 'Retry-After': String(error.retryAfterSeconds) } },
        );
      }
      throw error;
    }

    // 2. The shape: how the visitor found the site, or a card.
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return refuse(400, 'Invalid JSON body');
    }
    const asksFound = typeof body === 'object' && body !== null && 'found' in body;
    const parsed = asksFound ? foundSchema.safeParse(body) : cardSchema.safeParse(body);
    if (!parsed.success) return refuse(400, 'Invalid submission', parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
    const sent = parsed.data;
    const { id } = sent;

    // 3. The seal, before any read.
    if (!requestSealHolds(id, sent.seal)) return notThere();

    // 4. The reads and the write. An order is one request's, and holds only a request of the guest home page.
    const kept = await prisma.proposals.findUnique({
      where: { id },
      select: { createdAt: true, name: true, email: true, business: true, need: true, referralSource: true, answers: true },
    });
    const order = await prisma.service_orders.findUnique({ where: { proposal_id: id }, select: { id: true, state: true } });
    if (kept === null || order === null || !isFront(kept.need)) return notThere();

    if ('found' in sent) {
      const marked = await prisma.service_orders.updateMany({ where: { proposal_id: id, state: { in: [...ORDER_OPEN] } }, data: { found: sent.found } });
      return marked.count === 0 ? outOfDate() : NextResponse.json({ ok: true });
    }

    const { card, charge, terms } = sent;
    const answers = keptAnswers(id, kept.answers);
    if (charge !== chargeWords(kept.need, answers) || terms !== SERVICE_TERMS_DAY) return outOfDate();
    const sums = orderSums(kept.need, answers);
    const firstCard = order.state === 'open';
    const saved = await prisma.service_orders.updateMany({
      where: { proposal_id: id, state: { in: [...ORDER_OPEN] }, ...sums },
      data: {
        state: 'ready',
        payment_method: card.paymentMethod,
        card_brand: card.brand,
        card_last4: card.last4,
        charge_words: charge,
        terms_day: new Date(`${terms}T00:00:00Z`),
        agreed_at: new Date(),
      },
    });
    if (saved.count === 0) return outOfDate();

    await sendRequestMail({
      request: { id, created_at: kept.createdAt.toISOString(), name: kept.name, email: kept.email, business: kept.business, need: kept.need, referral_source: kept.referralSource, answers: kept.answers },
      card: { brand: card.brand, last4: card.last4, charge, terms },
    });
    if (firstCard) await emailRequest({ id: order.id, name: kept.name, email: kept.email }, { need: kept.need, sums, card: { brand: card.brand, last4: card.last4 } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Proposal add error:', error);
    return refuse(500, 'Something broke on our side — please email astuart@templestuart.com instead.');
  }
}
