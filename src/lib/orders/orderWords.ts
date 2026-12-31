/**
 * SERVICE-PAY-02 (Alex, design canvas, 2026-12-29) — EVERY WORD OF AN ORDER: what the Requests block on /crm says of one, what each
 * button and its question say, what is said when a press cannot be done, what a client reads on Stripe's pay page, and every letter. They
 * are design-refs/service-pay-02/README.md's, word for word, each typed here, once.
 *
 * Read by the block (src/components/crm/CrmRequests.tsx), the flow (src/lib/orders/orderFlow.ts), its calls to Stripe (orderStripe.ts), its
 * letters' sender (orderMail.ts) and Stripe's own news (orderEvents.ts). A service's name is frontService's (src/lib/frontServices.ts). A
 * day on the page is the reader's own (instantDayWords); a day in a letter is written out, in UTC (formatEndedOn).
 *
 * A LETTER IS ITS SUBJECT AND ITS PARAGRAPHS. Who it greets, how it closes, and its html are the sender's.
 *
 * PURE: no clock, no fetch, no Stripe, no address of its own. A link and the cancel page's address are handed in.
 */

import { frontService } from '@/lib/frontServices';
import { formatEndedOn } from '@/lib/lapse';
import { instantDayWords } from '@/lib/operations/work';
import type { FrontNeed } from '@/lib/proposalNeeds';
import { OrderError, dueOf, type Due, type OrderAct, type OrderFacts } from './orders';

// ── MONEY, HOURS, CARDS, REASONS ─────────────────────────────────────────────

/** $2,650, and cents only where there are some: $118.75. */
export function dollars(cents: number): string {
  const whole = `$${String(Math.floor(cents / 100)).replace(/\B(?=(?:\d{3})+$)/g, ',')}`;
  return cents % 100 === 0 ? whole : `${whole}.${String(cents % 100).padStart(2, '0')}`;
}

/** 1 hour, 2 hours, 1.25 hours. */
export const hoursWords = (hours: number): string => `${hours} ${hours === 1 ? 'hour' : 'hours'}`;

/** Stripe's name for a card's brand, in words. Any other is Card. */
const BRANDS: Readonly<Record<string, string>> = {
  visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', discover: 'Discover', diners: 'Diners Club', jcb: 'JCB', unionpay: 'UnionPay',
};

/** A card, by what may be said of it. */
export interface CardNamed {
  readonly brand: string;
  readonly last4: string;
}
/** Visa ending 4242. */
export const cardWords = ({ brand, last4 }: CardNamed): string => `${Object.hasOwn(BRANDS, brand) ? BRANDS[brand] : 'Card'} ending ${last4}`;

/** The card saved with the request, or null: none was, or they paid by a link and it left the order. */
export const savedCard = ({ card_brand: brand, card_last4: last4 }: Pick<OrderFacts, 'card_brand' | 'card_last4'>): CardNamed | null => (brand === null || last4 === null ? null : { brand, last4 });
/** The card a charge goes to, as a question names it. */
const chargedCard = (order: OrderFacts): string => {
  const card = savedCard(order);
  return card === null ? 'card they paid with' : cardWords(card);
};

/** Stripe's code for a refusal, with spaces for its underscores. */
const reasonWords = (code: string): string => code.replace(/_/g, ' ');

/** What a row must hold for a sentence to be said of it. */
function held<T>(value: T | null, what: string): T {
  if (value === null) throw new OrderError(`orderWords: the order holds no ${what}`);
  return value;
}
const dayOf = (instant: string | null, what: string): string => instantDayWords(held(instant, what));

// ── THE BLOCK ────────────────────────────────────────────────────────────────

export const REQUESTS_WORDS = {
  title: 'Requests',
  none: 'No requests yet.',
  mailOff: 'Emails are off, for you and for your clients. In Vercel, check that SERVICES_EMAIL, RESEND_API_KEY and EMAIL_FROM are set, then redeploy.',
  answers: 'Answers',
  onceBox: 'Once $',
  monthBox: 'Each month $',
  hoursBox: 'Hours',
  openStripe: 'Open in Stripe',
  openLink: 'Open the link',
  notYet: 'Not yet',
  noAnswer: 'No answer came back. Reload the page before you press again.',
  failed: (words: string): string => `The requests could not be read — ${words}`,
} as const;

/** The client's page at Stripe. */
export const stripePage = (customer: string): string => `https://dashboard.stripe.com/customers/${encodeURIComponent(customer)}`;

/** Under the name: the service, the day it came in, and how they found the site. */
export const whatWords = ({ need, came, found }: { readonly need: FrontNeed; readonly came: string; readonly found: string | null }): string =>
  [frontService(need).title, `came in ${instantDayWords(came)}`, ...(found === null ? [] : [`how they found you: ${found}`])].join(' · ');

/** THE PRICE, at the top right: its sum, and what stands under it. */
export function priceWords({ once_cents: once, month_cents: month, hour_cents: hour, month_later: later, quote, priced_at }: OrderFacts): { readonly sum: string; readonly more: string | null } {
  const whose = quote ? 'asked for a price' : priced_at !== null ? 'your price' : null;
  const priced = (sum: string, beside: string | null) => {
    const more = [beside, whose].filter((part) => part !== null);
    return { sum: `${quote ? 'From ' : ''}${sum}`, more: more.length === 0 ? null : more.join(', ') };
  };
  if (hour !== null) return priced(`${dollars(hour)} / hour`, null);
  if (month !== null && !later) return priced(`${dollars(month)} / month`, once === null ? null : `+ ${dollars(once)} once`);
  if (once !== null) return priced(`${dollars(once)} one time`, month === null ? null : `then ${dollars(month)} / month`);
  return { sum: 'No price', more: null };
}

/** THE LINE: how it stands, and whether that is good or bad news. */
export interface Line {
  readonly words: string;
  readonly tone: 'good' | 'bad' | null;
}
const plain = (words: string): Line => ({ words, tone: null });
const good = (words: string): Line => ({ words, tone: 'good' });
const bad = (words: string): Line => ({ words, tone: 'bad' });

export function lineWords(order: OrderFacts): Line {
  const { state, last, paid } = order;
  const paidWords = (): string => `Paid ${dollars(held(paid && paid.collected_cents, 'payment'))} on ${dayOf(order.paid_at, 'day it was paid')}.`;
  const monthWords = (): string => dollars(held(order.month_cents, 'monthly sum'));
  const refusal = (): string => reasonWords(held(last && last.words, 'reason it was refused'));
  switch (state) {
    case 'open':
      if (order.need === 'ask') return plain('Write back from your email, or send a price.');
      if (order.quote) return plain('They asked for a price.');
      return plain(order.hour_cents === null ? 'They stopped at the card step, so there is no card to charge.' : 'They stopped at the card step. Send a price, or decline.');
    case 'ready': {
      const card = cardWords(held(savedCard(order), 'card'));
      return plain(order.hour_cents === null ? card : `${card}. Nothing is charged until you enter your hours.`);
    }
    case 'charging':
      return bad('This went to Stripe, and no answer came back yet. It may or may not have gone through. Nothing more is charged until you check.');
    case 'refused':
      return bad(`The bank refused the card: ${refusal()}. Nothing was charged.`);
    case 'linked': {
      const { kind, created_at } = held(last, 'link');
      const what = kind === 'first' ? '' : kind === 'plan' ? ` for ${monthWords()} a month` : ` for ${dollars(held(dueOf(order), 'sum').cents)}`;
      return plain(`You emailed a pay link${what} on ${instantDayWords(created_at)}. It isn’t paid yet.`);
    }
    case 'paid':
      return last?.event === 'refused' ? bad(`The bank refused ${monthWords()}: ${refusal()}. The plan has not started.`) : good(paidWords());
    case 'active':
      if (order.past_due) return bad('The bank refused the last monthly payment.');
      if (order.ends_at !== null) return plain(`They canceled. It’s paid through ${instantDayWords(order.ends_at)}.`);
      return good(`${paidWords()} The next ${monthWords()} is on ${dayOf(order.paid_through, 'day it is paid through')}.`);
    case 'hourly':
      if (last?.event === 'refused') return bad(`The bank refused ${dollars(held(dueOf(order), 'sum').cents)}: ${refusal()}. Nothing was charged.`);
      return good(paid === null ? `Approved on ${dayOf(order.approved_at, 'day it was approved')}.` : paidWords());
    case 'ended':
      return plain(`This plan ended on ${dayOf(order.closed_at, 'day it ended')}.`);
    case 'replaced':
    case 'closed':
    case 'declined':
      throw new OrderError(`orderWords: a request that is ${state} has no line — the block does not show it`);
  }
}

/** WHAT A BUTTON SAYS. Its sum is the sum its press carries; with no hours typed, Charge says no sum. */
export function buttonWords(act: OrderAct, order: OrderFacts, due: Due | null): string {
  switch (act) {
    case 'charge': {
      const { kind, cents } = held(due, 'sum that is due');
      return kind === 'plan' ? `It’s running: start ${dollars(cents)} a month` : `Approve and charge ${dollars(cents)}`;
    }
    case 'approve': return 'Approve';
    case 'hours': return due === null ? 'Charge' : `Charge ${dollars(due.cents)}`;
    case 'price': return 'Email this price';
    case 'link': return order.state === 'linked' ? 'Email it again' : 'Email a pay link';
    case 'shut': return 'Take the link back';
    case 'check': return 'Check with Stripe';
    case 'decline': return 'Decline';
    case 'close': return 'Close';
  }
}

const starts = (later: number): string => `The ${dollars(later)} a month starts when you say the copy is running.`;

/** THE QUESTION BEFORE A PRESS that charges or emails, and its yes; null for one that is not asked. */
export function askWords(act: OrderAct, order: OrderFacts, due: Due | null): { readonly question: string; readonly yes: string } | null {
  switch (act) {
    case 'charge': {
      const { cents, month, later } = held(due, 'sum that is due');
      const charge = `Charge ${dollars(cents)} to the ${chargedCard(order)} now`;
      return { question: month !== null ? `${charge}, then ${dollars(month)} every month?` : later !== null ? `${charge}? ${starts(later)}` : `${charge}?`, yes: 'Yes, charge it' };
    }
    case 'hours': {
      const { cents, hours } = held(due, 'sum that is due');
      const worked = held(hours, 'hours');
      return { question: `Charge ${dollars(cents)} to the ${chargedCard(order)} for ${hoursWords(worked)}?${worked > 1 ? ' Past one hour, they must have said yes first.' : ''}`, yes: 'Yes, charge it' };
    }
    case 'approve':
      return { question: `Approve ${order.name} and email them? Nothing is charged now.`, yes: 'Yes, approve' };
    case 'price':
    case 'link': {
      const { cents, month, later } = held(due, 'sum that is due');
      const email = `Email ${order.name} a pay link for ${dollars(cents)}`;
      const question = month !== null ? `${email} today, then ${dollars(month)} every month?` : `${email}?${later === null ? '' : ` ${starts(later)}`}`;
      return { question: `${question}${order.state === 'linked' ? ' The link before it stops working.' : ''}`, yes: 'Yes, email it' };
    }
    case 'decline':
      return { question: `Decline ${order.name} and email them?${savedCard(order) === null ? '' : ' Their card is not charged.'}`, yes: 'Yes, decline' };
    case 'shut':
    case 'check':
    case 'close':
      return null;
  }
}

// ── WHEN IT CANNOT ───────────────────────────────────────────────────────────

const CANCEL_PAGE_OFF = 'Your terms say a client can cancel online, and that page is off in Stripe. Open Settings, Billing, Customer portal: activate the link, let customers cancel at the end of the period, and save.';
const NOT_BY_US = { charge: 'Not charged.', link: 'Not sent.' } as const;

export const CANNOT = {
  cancelPageOff: (what: 'charge' | 'link') => `${NOT_BY_US[what]} ${CANCEL_PAGE_OFF}`,
  changed: 'This request has changed. Reload the page.',
  stripeSaid: (what: 'charge' | 'link', words: string) => `${NOT_BY_US[what]} Stripe said: ${words}`,
  chargeUnanswered: 'Stripe didn’t answer. Press Check with Stripe.',
  linkUnanswered: 'Not sent. Stripe didn’t answer. Try again.',
  tooSoon: 'Give it two minutes, then check.',
  neverCharged: 'It never went through, so nothing was charged.',
  notAPrice: 'That price can’t be sent. Use whole dollars, and for a setup fill in Once.',
  paidAlready: 'They had already paid this link, so nothing else was done.',
  linkStillOpen: 'The link is still open. Stripe didn’t take it back. Try again.',
  notDeclined: 'Not declined. Stripe didn’t answer. Try again.',
  notEmailed: (email: string) => `The email to ${email} did not go out. Write to them yourself.`,
  linkNotEmailed: (email: string) => `The email to ${email} did not go out. Open the link and send it yourself.`,
} as const;

// ── AT STRIPE ────────────────────────────────────────────────────────────────

/** What a client reads on the pay page: by its button, after paying, and on a link that was used or shut. */
export const PAY_PAGE_WORDS = {
  terms: 'By paying you agree to the service terms at templestuart.com/terms/services.',
  paid: 'Thank you. Check your email for what comes next.',
  shut: 'This link is no longer open. Reply to my email and I’ll send you a new one.',
} as const;

// ── THE LETTERS ──────────────────────────────────────────────────────────────

/** A paragraph: its words, and the one address it may end on. */
export interface Paragraph {
  readonly words: string;
  readonly link?: string;
}
export interface Letter {
  readonly subject: string;
  readonly paragraphs: readonly Paragraph[];
}
const says = (words: string, link?: string): Paragraph => (link === undefined ? { words } : { words, link });

const CANCEL_ANYTIME = 'You can cancel online at any time';
const NEXT: Paragraph = says('Next, I’ll email you a short list of what I need to start.');
const cancelOn = (page: string): Paragraph => says(`${CANCEL_ANYTIME}:`, page);
const everyMonth = (month: number): string => `After this it’s ${dollars(month)} every month until you cancel.`;
const planComes = (later: number): string => `Your ${dollars(later)} a month plan starts the day your copy is running, and I’ll email you that day.`;
/** A month is charged, now or later: the letter that asks for the first payment says it can be canceled. */
const hasMonth = ({ month, later }: Due): boolean => month !== null || later !== null;

/** What a request comes to, as an order holds it (src/lib/frontRequests.ts orderSums). */
export type Sums = Pick<OrderFacts, 'once_cents' | 'month_cents' | 'hour_cents' | 'month_later'>;

/** A CARD WAS SAVED: what they ticked, said to them. Sent by the card step, before the owner has looked. */
export function requestLetter({ need, sums, card, terms }: { readonly need: FrontNeed; readonly sums: Sums; readonly card: CardNamed; readonly terms: string }): Letter {
  const { once_cents: once, month_cents: month, hour_cents: hour, month_later: later } = sums;
  const charge = `If I approve it, I’ll charge your ${cardWords(card)}`;
  const until = `until you cancel. ${CANCEL_ANYTIME}.`;
  const approved = hour !== null ? `${charge} ${dollars(hour)} for each hour I work, with a one-hour minimum. I’ll ask you before I go past one hour.`
    : month === null ? `${charge} ${dollars(held(once, 'sum'))} once, before I start.`
    : later ? `${charge} ${dollars(held(once, 'sum'))} that day, then ${dollars(month)} every month from the day your copy is running ${until}`
    : `${charge} ${dollars(month + (once ?? 0))} that day, then ${dollars(month)} every month ${until}`;
  return {
    subject: 'I got your request',
    paragraphs: [
      says(`I got your ${frontService(need).title.toLowerCase()} request. I’ll check it and email you within one business day. Nothing is charged until I approve it.`),
      says(approved),
      says('The terms you agreed to:', terms),
      says('If you need to change anything, reply to this email.'),
    ],
  };
}

/** What was charged, for a letter to say: what it was for, what Stripe collected, and on which card. */
export interface ChargeTold {
  readonly need: FrontNeed;
  readonly due: Due;
  readonly collected: number;
  readonly card: CardNamed;
  /** The page they cancel on, where a month is charged. */
  readonly cancel: string | null;
}

/** THE FIRST CHARGE WENT THROUGH. */
export function approvedLetter({ need, due, collected, card, cancel }: ChargeTold): Letter {
  const { once, month, later } = due;
  const charged = `I charged your ${cardWords(card)} ${dollars(collected)} today`;
  const what = month === null ? (later === null ? `${charged}.` : `${charged}. ${planComes(later)}`)
    : once === null ? `${charged}, for your first month. ${everyMonth(month)}`
    : `${charged}: ${dollars(month)} for your first month and ${dollars(once)} for ${need === 'books' ? 'catch-up' : 'the one-time work'}. ${everyMonth(month)}`;
  return {
    subject: 'You’re approved',
    paragraphs: [says(`I’m glad to take this on. ${what}`), ...(month === null ? [] : [cancelOn(held(cancel, 'cancel page'))]), NEXT],
  };
}

/** APPROVED, BY THE HOUR: nothing is charged yet. */
export const hourlyLetter = ({ card, hour }: { readonly card: CardNamed; readonly hour: number }): Letter => ({
  subject: 'You’re approved',
  paragraphs: [
    says(`I’m glad to take this on. Nothing has been charged yet. Before I start, I’ll tell you how long I expect it to take. I charge your ${cardWords(card)} ${dollars(hour)} for each hour I work, with a one-hour minimum, and I’ll ask you before I go past one hour.`),
  ],
});

/** THE PLAN STARTED: the copy of a setup is running. */
export function planLetter({ due, collected, card, cancel }: ChargeTold): Letter {
  const month = held(due.month, 'monthly sum');
  return {
    subject: 'Your copy is running',
    paragraphs: [
      says(`Your copy is running, so your ${dollars(month)} a month plan starts today. I charged your ${cardWords(card)} ${dollars(collected)}. ${everyMonth(month)}`),
      cancelOn(held(cancel, 'cancel page')),
    ],
  };
}

/** HOURS WERE CHARGED. */
export function hoursLetter({ due, collected, card }: ChargeTold): Letter {
  const worked = hoursWords(held(due.hours, 'hours'));
  return {
    subject: `${dollars(collected)} for ${worked} of work`,
    paragraphs: [says(`I charged your ${cardWords(card)} ${dollars(collected)} today, for ${worked} of work. If anything looks off, reply to this email.`)],
  };
}

/** The price of a first payment in words: $425 a month; $500 once; $900 once and $450 a month; $3,000 once, then $99 a month from … */
export function priceInWords({ once, month, later }: Due, whole = true): string {
  if (later !== null) return `${dollars(held(once, 'sum'))} once, then ${dollars(later)} a month${whole ? ' from the day your copy is running' : ''}`;
  if (month === null) return `${dollars(held(once, 'sum'))} once`;
  return once === null ? `${dollars(month)} a month` : `${dollars(once)} once and ${dollars(month)} a month`;
}
/** What the ledger keeps with a pay link: what it is for, in the words of its letter. */
export const linkWords = (due: Due): string => (due.hours === null ? priceInWords(due) : `${dollars(due.cents)} for ${hoursWords(due.hours)} of work`);

/** What is paid on the day of the link, and what comes after. */
const todayWords = ({ cents, month, later }: Due): string =>
  month !== null ? `${dollars(cents)} today, then ${dollars(month)} every month until you cancel`
    : later !== null ? `${dollars(cents)} today, then ${dollars(later)} a month from the day your copy is running`
    : `${dollars(cents)} today`;
const itIsToday = (due: Due): Paragraph => says(`It’s ${todayWords(due)}.${hasMonth(due) ? ` ${CANCEL_ANYTIME}.` : ''}`);

/** A PRICE, with its link. */
export const priceLetter = (due: Due, link: string): Letter => ({
  subject: `Your price: ${priceInWords(due, false)}`,
  paragraphs: [
    says(`I looked at what you sent. I can take this on for ${priceInWords(due)}. If that works for you, pay here and I’ll start:`, link),
    ...(hasMonth(due) ? [says(`${CANCEL_ANYTIME}.`)] : []),
    says('If you have a question, reply to this email.'),
  ],
});

/** THE BANK REFUSED THE CARD, the first time; with a link to pay by another. */
export const refusedLetter = (due: Due, card: CardNamed, link: string): Letter => ({
  subject: 'Your card didn’t go through',
  paragraphs: [says(`I’m glad to take this on, but your bank refused your ${cardWords(card)}, so nothing was charged. You can pay with another card here:`, link), itIsToday(due)],
});

/** NO CARD WAS SAVED: they stopped at the card step. */
export const noCardLetter = (due: Due, link: string): Letter => ({
  subject: 'Your request is almost done',
  paragraphs: [says('Your request came in, but no card was saved with it. If you still want to go ahead, pay here and I’ll start:', link), itIsToday(due)],
});

/** THE PLAN OR THE HOURS, BY A PAY LINK. */
export const laterLinkLetter = ({ month, hours }: Due, link: string): Letter => ({
  subject: 'Your card didn’t go through',
  paragraphs: [says(`I couldn’t charge your card for ${hours === null ? `your ${dollars(held(month, 'monthly sum'))} a month plan` : `${hoursWords(hours)} of work`}, so nothing was charged. You can pay with another card here:`, link)],
});

/** A PAY LINK WAS PAID. */
export function linkPaidLetter({ due, collected, cancel }: Pick<ChargeTold, 'due' | 'collected' | 'cancel'>): Letter {
  const { kind, month, later, hours } = due;
  const thanks = [
    `Thank you. I got your ${dollars(collected)} today${hours === null ? '' : `, for ${hoursWords(hours)} of work`}.`,
    ...(month === null ? [] : [everyMonth(month)]),
    ...(later === null ? [] : [planComes(later)]),
  ].join(' ');
  return {
    subject: 'I got your payment',
    paragraphs: [says(thanks), ...(month === null ? [] : [cancelOn(held(cancel, 'cancel page'))]), ...(kind === 'first' ? [NEXT] : [])],
  };
}

/** DECLINED. */
export const declinedLetter = (hadCard: boolean): Letter => ({
  subject: 'About your request',
  paragraphs: [
    says('Thank you for asking me. I can’t take this one on, so I wanted to tell you right away.'),
    ...(hadCard ? [says('Your card was not charged, and I’ve removed it from your request.')] : []),
  ],
});

// ── THE LETTERS TO THE OWNER, OF STRIPE'S OWN NEWS ───────────────────────────

/** What Stripe told of an order, for the owner to read. */
export type OrderNews = { readonly order: { readonly id: string; readonly need: FrontNeed; readonly name: string; readonly email: string } } & (
  | { readonly what: 'paid'; readonly due: Due; readonly collected: number; readonly shut: boolean }
  | { readonly what: 'canceled' | 'ended'; readonly day: string }
  | { readonly what: 'kept' | 'refused' }
);

/** Whose it is, as every subject ends: Bookkeeping (Maya Torres). */
const whose = ({ order }: OrderNews, sum = ''): string => `${frontService(order.need).title}${sum} (${order.name})`;

/** ONE LETTER TO THE OWNER. Where a link was paid, it says whether the client's own letter went out. */
export function newsLetter(news: OrderNews, clientEmailed = true): Letter {
  switch (news.what) {
    case 'paid':
      return {
        subject: `Paid: ${whose(news, `, ${dollars(news.collected)}`)}`,
        paragraphs: news.shut
          ? [says('They paid a link you had shut, so nothing changed in your CRM. Keep it or refund it in Stripe.')]
          : [says('They paid the link you sent.'), ...(clientEmailed ? [] : [says(CANNOT.notEmailed(news.order.email))])],
      };
    case 'canceled':
      return { subject: `Canceled: ${whose(news)}`, paragraphs: [says(`It’s paid through ${formatEndedOn(news.day)}, and it ends that day.`)] };
    case 'kept':
      return { subject: `Kept: ${whose(news)}`, paragraphs: [says('They changed their mind, and the plan goes on.')] };
    case 'refused':
      return { subject: `Card refused: ${whose(news)}`, paragraphs: [says('The bank refused this month’s payment.')] };
    case 'ended':
      return { subject: `Ended: ${whose(news)}`, paragraphs: [says(`The plan ended on ${formatEndedOn(news.day)}.`)] };
  }
}
