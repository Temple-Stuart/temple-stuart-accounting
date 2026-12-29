/**
 * SERVICE-PAY-01 (Alex, design canvas, 2026-12-29) — THE SERVER'S SIDE OF A REQUEST FROM THE GUEST HOME PAGE, for the two public routes
 * that take one: src/app/api/proposals/route.ts, which keeps it, and src/app/api/proposals/add/route.ts, which adds a card's stand-in to
 * one that is kept, or how the visitor found the site.
 *
 * THE SEAL lets a visitor who has no account add to the request they sent, and to no other. It is an HMAC-SHA256 of the request's id,
 * under a key of its own, the HMAC-SHA256 of front-request: under JWT_SECRET, as the travel quote's seal has one
 * (src/lib/activities/quoteSeal.ts): it is good for this and for nothing else. It is checked in constant time. Without JWT_SECRET there
 * is no seal: it throws.
 *
 * THE CHECK OF A REQUEST is the leaf's (src/lib/frontServices.ts frontCheck), and who asks: a business name where the service asks for one,
 * and no business name and no site where it does not. The site and the phone are kept beside the answers, under web and phone.
 *
 * THE DEAL is worked out from the answers that were checked, never read from the visitor, and an order holds it in cents.
 *
 * Reads JWT_SECRET and nothing else: no database, no clock, no fetch.
 */
import { createHmac } from 'crypto';
import { FRONT_WHO, frontCheck, frontDeal, frontWho, type FrontAnswers, type FrontCheck, type FrontField } from '@/lib/frontServices';
import type { FrontNeed } from '@/lib/proposalNeeds';
import { constantTimeEqual } from '@/lib/webhooks/liteapiWebhook';

export class FrontRequestsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FrontRequestsError';
  }
}

/** The states an order may be added to. The third, replaced, is an order whose request was sent again, changed. */
export const ORDER_OPEN = ['open', 'ready'] as const;

/** The seal of a request: 64 lowercase hex characters. */
export function requestSeal(id: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new FrontRequestsError('JWT_SECRET environment variable is required to seal a request');
  const key = createHmac('sha256', secret).update('front-request:').digest();
  return createHmac('sha256', key).update(id).digest('hex');
}

/** This seal is this request's. */
export const requestSealHolds = (id: string, seal: string): boolean => constantTimeEqual(seal, requestSeal(id));

/** A request as the route's schema read it. */
export interface FrontRequestSent extends Partial<Record<Exclude<FrontField, 'name' | 'email'>, string>> {
  readonly need: FrontNeed;
  readonly answers: Readonly<Record<string, unknown>>;
}

/** The whole check: what is missing and what is wrong, each by its words; and the answers to keep, the site and the phone among them. */
export function frontRequestCheck(sent: FrontRequestSent, today: string): FrontCheck {
  const { need, answers, business, web, phone } = sent;
  const found = frontCheck({ need, answers, today });
  const given = { business, web, phone };
  const asked = frontWho(need, answers);
  const who = (['business', 'web', 'phone'] as const).map((field) => ({ field, words: FRONT_WHO[field], text: given[field], ask: asked.find((one) => one.field === field) }));
  return {
    held: found.held,
    empty: [...found.empty, ...who.filter(({ text, ask }) => ask?.needed && text === undefined).map(({ words }) => words)],
    wrong: [...found.wrong, ...who.filter(({ text, ask }) => ask === undefined && text !== undefined).map(({ words }) => `${words}: not asked for this service`)],
    answers: { ...found.answers, ...(web === undefined ? {} : { web }), ...(phone === undefined ? {} : { phone }) },
  };
}

/** The deal, as an order holds it: its sums in cents, null where there is none. */
export function orderSums(need: FrontNeed, answers: FrontAnswers) {
  const { once, month, hour, later, quote } = frontDeal(need, answers);
  const cents = (dollars: number | null): number | null => (dollars === null ? null : dollars * 100);
  return { once_cents: cents(once), month_cents: cents(month), hour_cents: cents(hour), month_later: later, quote };
}

/** The answers of a kept request, as the leaf reads them. A shape no form writes throws by name. */
export function keptAnswers(id: string, stored: unknown): FrontAnswers {
  const isAnswer = (value: unknown): value is string | string[] => typeof value === 'string' || (Array.isArray(value) && value.every((one) => typeof one === 'string'));
  if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) throw new FrontRequestsError(`request ${id}: its answers are not a set of answers — a data error, reported`);
  const answers = Object.entries(stored);
  for (const [key, value] of answers) if (!isAnswer(value)) throw new FrontRequestsError(`request ${id}: its answer under "${key}" is of a shape no form writes — a data error, reported`);
  return Object.fromEntries(answers) as FrontAnswers;
}
