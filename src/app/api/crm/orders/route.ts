/**
 * GET + POST /api/crm/orders — THE REQUESTS OF THE GUEST HOME PAGE, AND WHAT THE PLATFORM OWNER DOES WITH ONE. SERVICE-PAY-02 (Alex, design
 * canvas, 2026-12-29). Not in PUBLIC_PATHS.
 *
 * THIS ROUTE STARTS A CHARGE, and no other does. Who asks is settled before anything else: a verified cookie or 401, the user or 404, then
 * the owner (isAdminUser, src/lib/admin.ts; without ADMIN_USER_ID that is a 500, by its own words). To anyone else a press is answered 404, as a
 * page that is not there, before the body is read, before an order is, and before Stripe's client is made.
 *
 *   GET — { ownerOnly: true, requests: [] } for anyone but the owner; for the owner every request the block shows
 *     (src/lib/orders/orderReads.ts), and mail: whether the app can send letters about services at all.
 *   POST — one act, its own shape and nothing more (400 with the field otherwise), on one order (404 where there is none). What it does is
 *     src/lib/orders/orderFlow.ts's, handed the order this gate read. Answers { ok, said }; and 409, with nothing done, where the order is
 *     not as the page showed it.
 *
 * NINETY SECONDS AT THE MOST, so that nothing it sent to Stripe is still on its way when Check with Stripe may be pressed.
 */
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { AdminConfigError, isAdminUser } from '@/lib/admin';
import { getVerifiedEmail } from '@/lib/cookie-auth';
import { validationOf } from '@/lib/crm/contactWrites';
import { CrmLawError } from '@/lib/crm/crm';
import { failClosedResponse } from '@/lib/http/failClosedResponse';
import {
  OrderChanged, approveOrder, chargeHours, chargeOrder, checkOrder, closeOrder, declineOrder, linkOrder, priceOrder, shutOrderLink, type Pressed,
} from '@/lib/orders/orderFlow';
import { mailIsSet } from '@/lib/orders/orderMail';
import { orderOf, requestsShown } from '@/lib/orders/orderReads';
import { OrderError, type Order } from '@/lib/orders/orders';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const maxDuration = 90;

const INVALID_JSON = Symbol('invalid json');
const id = z.string().uuid();
const cents = z.number().int().positive();
/** What is in a box, as it was typed: orders.ts reads it. */
const typed = z.string().max(20);
const pressBody = z.discriminatedUnion('act', [
  z.object({ act: z.literal('charge'), id, cents }).strict(),
  z.object({ act: z.literal('approve'), id }).strict(),
  z.object({ act: z.literal('hours'), id, hours: typed, cents }).strict(),
  z.object({ act: z.literal('price'), id, once: typed, month: typed }).strict(),
  z.object({ act: z.literal('link'), id, cents }).strict(),
  z.object({ act: z.literal('shut'), id }).strict(),
  z.object({ act: z.literal('check'), id }).strict(),
  z.object({ act: z.literal('decline'), id }).strict(),
  z.object({ act: z.literal('close'), id }).strict(),
]);

const refuse = (status: number, body: Record<string, unknown>) => ({ ok: false as const, response: NextResponse.json(body, { status }) });
type Gate = ReturnType<typeof refuse> | { readonly ok: true; readonly owner: string; readonly press: z.infer<typeof pressBody>; readonly order: Order };

/** THE GATE: the cookie, the user, the owner; then the body, and the order it names. */
async function ownerGate(request: Request): Promise<Gate> {
  const userEmail = await getVerifiedEmail();
  if (!userEmail) return refuse(401, { error: 'Unauthorized' });
  const user = await prisma.users.findFirst({ where: { email: userEmail } });
  if (!user) return refuse(404, { error: 'User not found' });
  if (!isAdminUser(user.id)) return refuse(404, { error: 'Not found' });

  const json: unknown = await request.json().catch(() => INVALID_JSON);
  if (json === INVALID_JSON) return refuse(400, { error: 'Validation', field: 'body', message: 'Invalid JSON body' });
  const parsed = pressBody.safeParse(json);
  if (!parsed.success) return refuse(400, validationOf(parsed.error));
  const order = await orderOf(prisma, { id: parsed.data.id });
  if (order === null) return refuse(404, { error: 'Not found' });
  return { ok: true, owner: user.id, press: parsed.data, order };
}

/** What went wrong, by its own words where it has them; anything else stays on the server. */
const failed = (what: string, words: string, error: unknown) =>
  error instanceof AdminConfigError || error instanceof CrmLawError || error instanceof OrderError ? NextResponse.json({ error: error.message }, { status: 500 }) : failClosedResponse(what, words, error);

export async function GET() {
  try {
    const userEmail = await getVerifiedEmail();
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await prisma.users.findFirst({ where: { email: userEmail } });
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    if (!isAdminUser(user.id)) return NextResponse.json({ ownerOnly: true, requests: [] });
    return NextResponse.json({ ownerOnly: false, requests: await requestsShown(prisma), mail: mailIsSet() });
  } catch (error) {
    return failed('CRM orders GET', 'Failed to read the requests', error);
  }
}

export async function POST(request: Request) {
  try {
    const g = await ownerGate(request);
    if (!g.ok) return g.response;
    const { press, owner } = g;
    let answer: Pressed;
    switch (press.act) {
      case 'charge': answer = await chargeOrder(g.order, press.cents, owner); break;
      case 'approve': answer = await approveOrder(g.order); break;
      case 'hours': answer = await chargeHours(g.order, press.hours, press.cents, owner); break;
      case 'price': answer = await priceOrder(g.order, press.once, press.month, owner); break;
      case 'link': answer = await linkOrder(g.order, press.cents, owner); break;
      case 'shut': answer = await shutOrderLink(g.order, owner); break;
      case 'check': answer = await checkOrder(g.order, owner); break;
      case 'decline': answer = await declineOrder(g.order, owner); break;
      case 'close': answer = await closeOrder(g.order); break;
    }
    return NextResponse.json(answer);
  } catch (error) {
    if (error instanceof OrderChanged) return NextResponse.json({ ok: false, said: error.message }, { status: 409 });
    return failed('CRM orders POST', 'Failed to carry this out', error);
  }
}
