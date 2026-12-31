/**
 * SERVICE-PAY-02 (Alex, design canvas, 2026-12-29) — APPROVING A REQUEST: the rules of an order, its words, what is asked of Stripe, what each
 * press does, and what Stripe's own news does.
 *
 * The spec is design-refs/service-pay-02/README.md, and Requests-Reference.html beside it draws the block in every state.
 *
 *   O1  THE RULES — every way an order can stand, by each kind of deal and by every row that can be its newest: what is due, and what is offered;
 *       where paid, refused and void lead; what is a price, and what are hours;
 *   O2  THE REFERENCE — its 34 states, each read from the database by the route, drawn by the block, and held to it word for word;
 *   O3  THE LETTERS — the README's, word for word, and none of its words left over; who is greeted; and never thrown;
 *   O4  STRIPE'S CALLS — what each sends, under which key, and how each kind of answer and of failure is read;
 *   O5  THE FLOW — from each press to where it ends, through the route: answers lost before and after Stripe acts, two
 *       presses at once, links paid while the news of it was lost, a database that fails at each write, letters that do not go;
 *   O6  THE ROUTE — who asks is settled before the body is read; the nine shapes; a sum that is out of date;
 *   O7  STRIPE'S NEWS — through the webhook: each event for an order and for none, one that comes again, and two of one plan at one instant;
 *   O8  THE TABLES — the migration against the schema, its checks and its trigger by name, and no row touched;
 *   O9  THE BLOCK — run by hand over the route;
 *   O10 THE CARD STEP'S LETTER — once for a request, thirty in an hour, to an address of the services.
 *
 * THE STAND-INS. ONE DATABASE: it knows the columns of prisma/schema.prisma and no others, honors every WHERE and every select, refuses what
 * the migrations' checks refuse, holds each unique pair, has no way to change a row of the ledger, puts back what a transaction that throws
 * had written, and runs one at a time; where a test asks for it, a transaction reads the tables as they stood before the one before it, but
 * for a row it takes for itself. ONE STRIPE: it carries out what a key asks for once and answers the same key the same way again,
 * refuses, does not take a request, and loses its answer before or after it acts. ONE MAIL. All three fail a test where Stripe is asked or a
 * letter is sent inside a transaction of five seconds.
 *
 * Source is read through code() and comments() only (the reader law, src/lib/sourceText.ts); rejoin() where a file itself is the subject.
 * Every name, address, card and answer is made up for the test. No database, no Stripe, no mail and no network.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Stripe from 'stripe';
import { FakeLanding } from './fakeLanding';
import { code as readCode, comments as readComments, rejoin } from '../sourceText';
import { CONTROL, SURFACE } from '../ds';
import type { TransactionalEmailInput } from '../email';
import { orderSums, requestSeal } from '../frontRequests';
import { chargeWords, type FrontAnswers } from '../frontServices';
import type { FrontNeed } from '../proposalNeeds';
import { SERVICE_TERMS_DAY } from '../serviceTerms';
import {
  CANNOT, PAY_PAGE_WORDS, REQUESTS_WORDS, approvedLetter, askWords, buttonWords, cardWords, declinedLetter, dollars, hourlyLetter, hoursLetter, hoursWords, laterLinkLetter, lineWords,
  linkPaidLetter, linkWords, newsLetter, noCardLetter, planLetter, priceLetter, priceWords, refusedLetter, requestLetter, whatWords, type Letter, type OrderNews,
} from '../orders/orderWords';
import {
  CHARGE_EVENTS, CHARGE_KINDS, ORDER_STATES, OrderError, actsOf, agreedOf, dueOf, priceOf, standingOf, stateAfter,
  type Charge, type ChargeEvent, type ChargeKind, type Due, type Order, type OrderAct, type OrderFacts, type OrderState, type RequestShown,
} from '../orders/orders';
import CrmRequests, { REQUESTS_API, RequestCard } from '@/components/crm/CrmRequests';

Object.assign(globalThis, { React });
const SERVICES = 'services@example.com';
const SITE = 'https://app.example.com';
Object.assign(process.env, {
  JWT_SECRET: 'made up for the test', ADMIN_USER_ID: 'the-owner', STRIPE_WEBHOOK_SECRET: 'made up for the test too', OWNER_EMAIL: 'signs-in@example.com',
  SERVICES_EMAIL: SERVICES, RESEND_API_KEY: 'made up', EMAIL_FROM: 'from@example.com', NEXT_PUBLIC_APP_URL: SITE,
});

const ROOT = process.cwd();
const README = 'design-refs/service-pay-02/README.md';
const REFERENCE = 'design-refs/service-pay-02/Requests-Reference.html';
const MIGRATION = 'prisma/migrations/20261230100000_service_pay_02_charges/migration.sql';
const SCHEMA = 'prisma/schema.prisma';

/** Each file is split once: nothing here writes a file. */
const once = (read: (file: string) => string): ((file: string) => string) => {
  const kept = new Map<string, string>();
  return (file) => { if (!kept.has(file)) kept.set(file, read(file)); return kept.get(file) as string; };
};
const code = once(readCode);
const comments = once(readComments);
const whole = once((file) => rejoin(code(file), comments(file)));
const nothing = (): void => undefined;
/** The README holds these words, as they stand here. */
const says = (...parts: readonly string[]): void => { for (const part of parts) assert.ok(whole(README).includes(part), `the README says ${part}`); };

type Row = Record<string, unknown>;
const idOf = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** Everything done, in order: the transactions, each call to Stripe, each letter, each limit, and the body of a press read. */
const went: string[] = [];
/** What the app logged, kept off the screen. */
const logged: unknown[][] = [];
console.error = (...line: unknown[]) => { logged.push(line); };
console.log = nothing;

// ── THE DATABASE, STOOD IN FOR ───────────────────────────────────────────────

const TABLES = { users: 'users', proposals: 'proposals', service_orders: 'service_orders', service_charges: 'service_charges', userCategoryEntitlement: 'UserCategoryEntitlement' } as const;
type Table = keyof typeof TABLES;
/** The columns of a model, with their types. */
function columnsOf(model: string): readonly (readonly [name: string, type: string, line: string])[] {
  const body = new RegExp(`^model ${model} \\{\\n([\\s\\S]*?)\\n\\}`, 'm').exec(code(SCHEMA))?.[1] ?? assert.fail(`${SCHEMA} holds ${model}`);
  return body.split('\n').flatMap((line) => { const [, name, type] = /^\s+(\w+)\s+(\w+\??(?:\[\])?)/.exec(line) ?? []; return name === undefined ? [] : [[name, type, line] as const]; });
}
const COLUMNS = Object.fromEntries(Object.entries(TABLES).map(([table, model]) => [table, columnsOf(model).map(([name]) => name)])) as Record<Table, string[]>;

const there = (...values: readonly unknown[]): number => values.filter((value) => value !== null).length;
const isOne = (value: unknown, ...words: readonly string[]): boolean => words.includes(String(value));
const above = (...sums: readonly unknown[]): boolean => sums.every((sum) => sum === null || Number(sum) > 0);
/** What the two migrations' checks hold, by their names (O8 holds the names to the files). */
const CHECKS: Readonly<Partial<Record<Table, Readonly<Record<string, (row: Row) => boolean>>>>> = {
  service_orders: {
    service_orders_state_chk: ({ state }) => isOne(state, ...ORDER_STATES),
    service_orders_sums_chk: ({ once_cents, month_cents, hour_cents }) => above(once_cents, month_cents, hour_cents),
    service_orders_later_chk: ({ month_later, month_cents }) => month_later === false || month_cents !== null,
    service_orders_payment_method_chk: ({ payment_method }) => payment_method === null || /^pm_[A-Za-z0-9_]{8,120}$/.test(String(payment_method)),
    service_orders_card_last4_chk: ({ card_last4 }) => card_last4 === null || /^[0-9]{4}$/.test(String(card_last4)),
    service_orders_card_whole_chk: (row) => [0, 6].includes(there(row.payment_method, row.card_brand, row.card_last4, row.charge_words, row.terms_day, row.agreed_at)),
    service_orders_ready_chk: (row) => row.state !== 'ready' || (row.payment_method !== null && row.quote === false && there(row.once_cents, row.month_cents, row.hour_cents) > 0),
    service_orders_customer_chk: (row) => row.stripe_subscription === null || row.stripe_customer !== null,
    service_orders_attempt_chk: (row) => !isOne(row.state, 'charging', 'linked') || row.attempt !== null,
    service_orders_link_chk: (row) => there(row.link_id, row.link_url) === (row.state === 'linked' ? 2 : 0),
    service_orders_paid_chk: (row) => !isOne(row.state, 'paid', 'active', 'ended') || row.paid_at !== null,
    service_orders_plan_chk: (row) => !isOne(row.state, 'active', 'ended') || row.stripe_subscription !== null,
    service_orders_hourly_chk: (row) => row.state !== 'hourly' || there(row.hour_cents, row.approved_at) === 2,
    service_orders_closed_chk: (row) => (row.closed_at !== null) === isOne(row.state, 'ended', 'closed', 'declined'),
  },
  service_charges: {
    service_charges_event_chk: ({ event }) => isOne(event, ...CHARGE_EVENTS),
    service_charges_kind_chk: ({ kind }) => isOne(kind, ...CHARGE_KINDS),
    service_charges_sums_chk: ({ once_cents, month_cents }) => there(once_cents, month_cents) > 0 && above(once_cents, month_cents),
    service_charges_hours_chk: ({ hours, kind }) => (hours !== null) === (kind === 'hours'),
    service_charges_collected_chk: ({ collected_cents, event }) => (collected_cents !== null) === (event === 'paid'),
    service_charges_stripe_chk: ({ event, stripe_id }) => !isOne(event, 'paid', 'linked') || stripe_id !== null,
    service_charges_words_chk: ({ event, words }) => event === 'paid' || words !== null,
  },
};
/** What may stand once, by the names of its columns. */
const UNIQUE: Readonly<Partial<Record<Table, readonly (readonly string[])[]>>> = { service_orders: [['proposal_id'], ['stripe_subscription']], service_charges: [['seq'], ['attempt', 'event']] };

const held: Record<Table, Row[]> = { users: [], proposals: [], service_orders: [], service_charges: [], userCategoryEntitlement: [] };
const landing = new FakeLanding();
/** The transaction that is open around what runs now, and whether it was given the time for a call to Stripe. */
const inside = new AsyncLocalStorage<{ readonly long: boolean }>();
const inShort = (): boolean => inside.getStore()?.long === false;
let seq = 0;
const FIRST: Readonly<Record<Table, () => Row>> = {
  users: () => ({}), proposals: () => ({ id: randomUUID(), createdAt: new Date() }), userCategoryEntitlement: () => ({ id: `row-${held.userCategoryEntitlement.length + 1}` }),
  service_orders: () => ({ id: randomUUID(), state: 'open', month_later: false, quote: false, past_due: false, created_at: new Date(), updated_at: new Date() }),
  service_charges: () => { seq += 1; return { id: randomUUID(), seq, created_at: new Date() }; },
};
const known = (table: Table, named: object): void => { for (const column of Object.keys(named)) assert.ok(COLUMNS[table].includes(column), `${table} has a column ${column}`); };
/** What the client leaves out of a write is not written. */
const given = (data: Row): Row => Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
/** A row that is about to stand, in the place of this one where it is changed. */
function obeys(table: Table, row: Row, now: Row | null = null): Row {
  for (const [name, holds] of Object.entries(CHECKS[table] ?? {})) if (!holds(row)) throw new Error(`new row for relation ${table} violates check constraint ${name}`);
  for (const columns of UNIQUE[table] ?? []) {
    const twins = held[table].filter((other) => other !== now && columns.every((column) => other[column] !== null && other[column] === row[column]));
    if (twins.length > 0) throw Object.assign(new Error(`Unique constraint failed on the fields: ${columns.join(', ')}`), { code: 'P2002' });
  }
  return row;
}
function put(table: Table, data: Row): Row {
  known(table, data);
  const row = obeys(table, { ...Object.fromEntries(COLUMNS[table].map((column) => [column, null])), ...FIRST[table](), ...given(data) });
  held[table].push(row);
  return row;
}
const fits = (table: Table, row: Row, where: Row): boolean => {
  known(table, where);
  return Object.entries(where).every(([column, want]) => {
    assert.notEqual(want, undefined, `${table}: a WHERE on ${column} with no value would hold for every row`);
    if (typeof want !== 'object' || want === null) return row[column] === want;
    const [[how, list], ...more] = Object.entries(want as Record<string, unknown[]>);
    assert.ok(more.length === 0 && ['in', 'notIn'].includes(how), `${table}: a WHERE on ${column} by ${how}`);
    return list.includes(row[column]) === (how === 'in');
  });
};
interface Asks { readonly where: Row; readonly select?: Record<string, true>; readonly orderBy?: Readonly<Record<string, 'asc' | 'desc'>>; readonly data?: Row }
/** What a transaction reads that began before another was done: the tables as they stood then. A row that it takes for itself first it waits for, and reads as the other left it. */
let asTheyStood: typeof held | null = null;
/** A row as it is handed out: its own copy, with what was asked for and nothing else, and a number of hours as the client hands one. */
function handed(table: Table, row: Row, select?: Record<string, true>): Row {
  if (select !== undefined) known(table, select);
  const all: Row = structuredClone(row);
  if (typeof all.hours === 'number') { const { hours } = all; all.hours = { toNumber: () => hours }; }
  return select === undefined ? all : Object.fromEntries(Object.keys(select).map((column) => [column, all[column]]));
}
/** The tables as the client hands them over. Of the ledger, two ways to add and to read, and none to change it. */
function tablesOf(reach: <T>(act: () => T) => Promise<T>) {
  const one = (table: Table) => ({ where, select }: Asks) => reach(() => { const row = (asTheyStood ?? held)[table].find((each) => fits(table, each, where)); return row === undefined ? null : handed(table, row, select); });
  const many = (table: Table) => ({ where, select, orderBy = {} }: Asks) => reach(() => {
    const [[column, way] = ['', 'asc' as const]] = Object.entries(orderBy);
    const rows = (asTheyStood ?? held)[table].filter((row) => fits(table, row, where)).map((row) => handed(table, row, select));
    return column === '' ? rows : rows.sort((a, b) => (Number(a[column]) - Number(b[column])) * (way === 'asc' ? 1 : -1));
  });
  const add = (table: Table) => ({ data }: { data: Row }) => reach(() => handed(table, put(table, data)));
  const move = (table: Table) => ({ where, data = {} }: Asks) => reach(() => {
    known(table, data);
    const rows = held[table].filter((row) => fits(table, row, where));
    for (const row of rows) Object.assign(row, obeys(table, { ...row, ...given(data) }, row));
    return { count: rows.length };
  });
  const pair = ({ userId_categoryKey }: Row): Row => userId_categoryKey as Row;
  return {
    users: { findUnique: one('users'), findFirst: one('users') },
    proposals: { findUnique: one('proposals'), findMany: many('proposals') },
    service_orders: { findUnique: one('service_orders'), findMany: many('service_orders'), updateMany: move('service_orders') },
    service_charges: { findMany: many('service_charges'), create: add('service_charges') },
    userCategoryEntitlement: {
      findUnique: ({ where, select }: Asks) => one('userCategoryEntitlement')({ where: pair(where), select }), findMany: many('userCategoryEntitlement'),
      update: async (asked: Asks) => { assert.equal((await move('userCategoryEntitlement')(asked)).count, 1); },
      upsert: async ({ where, create, update }: { where: Row; create: Row; update: Row }) => {
        const { count } = await move('userCategoryEntitlement')({ where: pair(where), data: update });
        return count === 1 ? one('userCategoryEntitlement')({ where: pair(where) }) : add('userCategoryEntitlement')({ data: create });
      },
    },
  };
}
/** The one statement the app types itself: a plan's order is taken, for as long as the transaction lasts. */
const takesTheRow = async (words: TemplateStringsArray, plan: unknown): Promise<Row[]> => {
  assert.deepEqual([...words], ['SELECT id FROM service_orders WHERE stripe_subscription = ', ' FOR UPDATE']);
  asTheyStood = null;
  return held.service_orders.filter(({ stripe_subscription }) => stripe_subscription === plan).map(({ id }) => ({ id }));
};
/** One at a time: what is outside a transaction waits for the one that is open. */
let line: Promise<unknown> = Promise.resolve();
const inTurn = <T,>(run: () => Promise<T>): Promise<T> => { const mine = line.then(run); line = mine.catch(nothing); return mine; };
const prisma = {
  ...tablesOf(async (act) => { assert.equal(inside.getStore(), undefined, 'inside a transaction its own client is used'); return inTurn(async () => act()); }),
  $transaction: <T,>(run: (tx: ReturnType<typeof tablesOf> & { readonly $queryRaw: typeof takesTheRow }) => Promise<T>, options: { readonly timeout?: number } = {}): Promise<T> => inTurn(() => inside.run({ long: options.timeout === 120_000 }, async () => {
    const [before, landed] = [structuredClone(held), landing.snapshot()];
    went.push('begin');
    try { const done = await run({ ...tablesOf(async (act) => act()), $queryRaw: takesTheRow }); went.push('commit'); return done; } catch (error) { Object.assign(held, before); landing.restore(landed); went.push('rollback'); throw error; }
  })),
};

// ── STRIPE, STOOD IN FOR ─────────────────────────────────────────────────────

interface Options { readonly timeout?: number; readonly maxNetworkRetries?: number; readonly idempotencyKey?: string }
/** Every call, with what it was given. */
const asked: { readonly call: string; readonly given: unknown; readonly options: Options | undefined }[] = [];
/** How often a client of Stripe's was made. */
let clients = 0;
/** What it holds: each list with its oldest first. */
const at = { customers: [] as Row[], methods: [] as Row[], payments: [] as Row[], plans: [] as Row[], products: [] as Row[], links: [] as Row[], sessions: [] as Row[] };
const keys = new Map<string, { readonly given: string; readonly answer: () => unknown }>();
/** Every sum it took from anybody's card, in order. */
const took: number[] = [];
/** The bank's code for every charge from now on, or null where it takes them. */
let refuses: string | null = null;
/** The next call of this name: its answer is lost, before Stripe acts or after; or Stripe does not take it. */
let lost: { readonly call: string; readonly when: 'before' | 'after' } | null = null;
let turned: { readonly call: string; readonly words: string } | null = null;
const PORTAL_ON = { login_page: { enabled: true, url: 'https://pay.example.com/cancel' }, features: { subscription_cancel: { enabled: true, mode: 'at_period_end' } } };
let portal: unknown = PORTAL_ON;
/** The instant everything at Stripe happens at, and a month after it. */
const NOON = Date.parse('2026-12-30T12:00:00.000Z') / 1000;
const NEXT_NOON = Date.parse('2027-01-30T12:00:00.000Z') / 1000;
const dayAt = (unix: number): Date => new Date(unix * 1000);

const { StripeAPIError, StripeAuthenticationError, StripeCardError, StripeConnectionError, StripeIdempotencyError, StripeInvalidRequestError, StripePermissionError, StripeRateLimitError } = Stripe.errors;
const wrong = (message: string, code?: string): Error => new StripeInvalidRequestError({ message, code, type: 'invalid_request_error', statusCode: code === 'resource_missing' ? 404 : 400 });
const noAnswer = (): Error => new StripeConnectionError({ message: 'An error occurred with our connection to Stripe. Request was retried 1 times.', type: 'api_error' });
const byBank = (decline_code: string): Error => new StripeCardError({ message: 'Your card was declined.', type: 'card_error', code: 'card_declined', decline_code, statusCode: 402 });

async function asks<T>(call: string, sent: object, options: Options | undefined, act: () => T): Promise<T> {
  assert.ok(!inShort(), `${call} is asked inside a transaction`);
  assert.deepEqual([options?.timeout, options?.maxNetworkRetries, options?.idempotencyKey !== undefined], [20_000, 1, call.endsWith('.create')], `${call}: twenty seconds, one retry, and a key where it makes something`);
  asked.push({ call, given: structuredClone(sent), options });
  went.push(call);
  await Promise.resolve();
  const losesIt = (when: 'before' | 'after'): void => { if (lost?.call === call && lost.when === when) { lost = null; throw noAnswer(); } };
  losesIt('before');
  if (turned?.call === call) { const { words } = turned; turned = null; throw wrong(words); }
  const answerOf = (): (() => T) => { try { const done = act(); return () => done; } catch (error) { return () => { throw error; }; } };
  const key = options?.idempotencyKey;
  const [same, before] = [JSON.stringify([call, sent]), key === undefined ? undefined : keys.get(key)];
  if (before !== undefined && before.given !== same) throw new StripeIdempotencyError({ message: 'Keys for idempotent requests can only be used with the same parameters they were first used with.', type: 'idempotency_error', statusCode: 400 });
  const answer = before === undefined ? answerOf() : before.answer as () => T;
  if (key !== undefined) keys.set(key, { given: same, answer });
  losesIt('after');
  return structuredClone(answer());
}
/** A list, the newest first: a page of it where it is awaited, and all of it where it is walked. */
function listed(call: string, sent: { readonly limit?: number }, options: Options | undefined, all: () => Row[]) {
  const every = (): Row[] => all().reverse();
  const page = asks(call, sent, options, () => ({ data: every().slice(0, sent.limit) }));
  return Object.assign(page, { async *[Symbol.asyncIterator]() { await page; yield* structuredClone(every()); } });
}
const made = (list: Row[], name: string, row: Row): Row => { const one = { id: `${name}_${list.length + 1}`, created: NOON, ...row }; list.push(one); return one; };
const find = (list: readonly Row[], id: unknown): Row => list.find((one) => one.id === id) ?? (() => { throw wrong(`No such object: '${String(id)}'`, 'resource_missing'); })();
/** A saved card goes on one customer, once: taken off, it goes on no other. */
function putOn(method: unknown, customer: unknown): void {
  const card = find(at.methods, method);
  if (card.used === true) throw wrong('The payment method you provided has already been attached to a customer.');
  Object.assign(card, { customer, used: true });
}
interface Item { readonly price_data: { readonly unit_amount: number; readonly recurring?: object }; readonly quantity?: number }
const sumOf = (items: readonly Item[]): number => items.reduce((sum, { price_data, quantity = 1 }) => sum + price_data.unit_amount * quantity, 0);
/** A monthly plan that runs, its first month taken. */
const planOf = (row: Row, cents: number): Row => made(at.plans, 'sub', {
  object: 'subscription', status: 'active', cancel_at: null, cancel_at_period_end: false, ended_at: null, items: { data: [{ current_period_end: NEXT_NOON }] }, latest_invoice: { amount_paid: cents }, ...row,
});
const stripe = {
  webhooks: Stripe.webhooks,
  customers: {
    create: (sent: Row, options?: Options) => asks('customers.create', sent, options, () => { const customer = made(at.customers, 'cus', sent); if (sent.payment_method !== undefined) putOn(sent.payment_method, customer.id); return customer; }),
    list: (sent: { email: string; limit: number }, options?: Options) => listed('customers.list', sent, options, () => at.customers.filter(({ email }) => email === sent.email)),
  },
  paymentMethods: {
    list: (sent: { customer: string; type: string; limit: number }, options?: Options) => listed('paymentMethods.list', sent, options, () => at.methods.filter(({ customer, type }) => customer === sent.customer && type === sent.type)),
    retrieve: (id: string, sent?: object, options?: Options) => asks('paymentMethods.retrieve', { id, ...sent }, options, () => find(at.methods, id)),
    detach: (id: string, sent?: object, options?: Options) => asks('paymentMethods.detach', { id, ...sent }, options, () => Object.assign(find(at.methods, id), { customer: null })),
  },
  paymentIntents: {
    create: (sent: Row, options?: Options) => asks('paymentIntents.create', sent, options, () => {
      const row = { customer: sent.customer, metadata: sent.metadata, amount: sent.amount, payment_method: find(at.methods, sent.payment_method) };
      if (refuses !== null) { made(at.payments, 'pi', { ...row, status: 'requires_payment_method', amount_received: 0, last_payment_error: { code: 'card_declined', decline_code: refuses } }); throw byBank(refuses); }
      took.push(Number(sent.amount));
      return made(at.payments, 'pi', { ...row, status: 'succeeded', amount_received: sent.amount, last_payment_error: null });
    }),
    list: (sent: { customer: string; limit: number }, options?: Options) => listed('paymentIntents.list', sent, options, () => at.payments.filter(({ customer }) => customer === sent.customer)),
  },
  subscriptions: {
    create: (sent: Row & { items: Item[]; add_invoice_items?: Item[] }, options?: Options) => asks('subscriptions.create', sent, options, () => {
      if (refuses !== null) throw byBank(refuses);
      const cents = sumOf([...sent.items, ...(sent.add_invoice_items ?? [])]);
      took.push(cents);
      return planOf({ customer: sent.customer, metadata: sent.metadata, default_payment_method: find(at.methods, sent.default_payment_method) }, cents);
    }),
    /** The webhook reads a plan of the app's by its id and no more; an order's is read by orderStripe.ts, with its options. */
    retrieve: async (id: string, sent?: object, options?: Options) => (options === undefined ? structuredClone(find(at.plans, id)) : asks('subscriptions.retrieve', { id, ...sent }, options, () => find(at.plans, id))),
    list: (sent: { customer: string; status: string; limit: number }, options?: Options) => listed('subscriptions.list', sent, options, () => at.plans.filter(({ customer, status }) => customer === sent.customer && [status, 'all'].includes(sent.status))),
  },
  products: {
    retrieve: (id: string, sent?: object, options?: Options) => asks('products.retrieve', { id, ...sent }, options, () => find(at.products, id)),
    create: (sent: Row, options?: Options) => asks('products.create', sent, options, () => made(at.products, 'prod', sent)),
  },
  paymentLinks: {
    create: (sent: Row, options?: Options) => asks('paymentLinks.create', sent, options, () => { const n = at.links.length + 1; return made(at.links, 'plink', { ...sent, active: true, url: `https://pay.example.com/${n}` }); }),
    update: (id: string, sent: { active: boolean }, options?: Options) => asks('paymentLinks.update', { id, ...sent }, options, () => Object.assign(find(at.links, id), sent)),
  },
  checkout: { sessions: { list: (sent: { payment_link: string; status: string; limit: number }, options?: Options) => listed('checkout.sessions.list', sent, options, () => at.sessions.filter(({ payment_link, status }) => payment_link === sent.payment_link && status === sent.status)) } },
  billingPortal: { configurations: { list: (sent: { is_default: boolean; active: boolean; limit: number }, options?: Options) => listed('billingPortal.configurations.list', sent, options, () => (portal === null ? [] : [portal as Row])) } },
};
/** Each call by its name, in order. */
const calls = (): string[] => asked.map(({ call }) => call);

/** A CLIENT PAYS A LINK: the payment or the plan it makes, the card it leaves, and the news of it as Stripe sends it. */
function pays(link: string, cents?: number): Row {
  const paid = find(at.links, link);
  assert.ok(paid.active === true && !at.sessions.some(({ payment_link }) => payment_link === link), 'a link is paid while it is open, once');
  const { line_items, metadata, subscription_data, payment_intent_data } = paid as { line_items: Item[]; metadata: Row; subscription_data?: Row; payment_intent_data?: Row };
  const sum = cents ?? sumOf(line_items);
  const customer = made(at.customers, 'cus', { email: 'typed-at-stripe@example.com', metadata: {} });
  const monthly = subscription_data !== undefined;
  if (monthly || payment_intent_data?.setup_future_usage === 'off_session') at.methods.push({ id: `pm_paid_by_${link}`, type: 'card', customer: customer.id, used: true, card: { brand: 'amex', last4: '0005' } });
  took.push(sum);
  const row = monthly ? planOf({ customer: customer.id, metadata: subscription_data.metadata }, sum) : made(at.payments, 'pi', { customer: customer.id, metadata: payment_intent_data?.metadata, status: 'succeeded', amount_received: sum, last_payment_error: null });
  const session = made(at.sessions, 'cs', { object: 'checkout.session', payment_link: link, status: 'complete', payment_status: 'paid', amount_total: sum, customer: customer.id, metadata, subscription: monthly ? row : null, payment_intent: monthly ? null : row });
  return newsOf('checkout.session.completed', { ...session, subscription: monthly ? row.id : null, payment_intent: monthly ? null : row.id });
}
let news = 0;
const newsOf = (type: string, object: Row): Row => { news += 1; return { id: `evt_${news}`, object: 'event', type, created: NOON, data: { object }, request: null }; };

// ── THE APP OVER THEM ────────────────────────────────────────────────────────

const letters: TransactionalEmailInput[] = [];
/** The address no letter reaches now; or every one. */
let down: string | null = null;
const EVERYONE = 'everyone';
/** How often each limit was asked in this hour. */
const hour = new Map<string, number>();
class OverTheLimit extends Error { readonly name = 'RateLimitError'; readonly retryAfterSeconds = 60; }
const audits: Row[] = [];
/** The cookie of whoever is signed in. */
let cookie: string | null = null;

const req = createRequire(resolve(ROOT, 'package.json'));
/** Put where the loader keeps a module it has read, before the app is read. */
const standIn = (file: string, exports: object): void => {
  const name = req.resolve(file);
  assert.ok(req.cache[name] === undefined, `${file} has not been read yet`);
  req.cache[name] = { id: name, filename: name, loaded: true, exports } as unknown as NodeJS.Module;
};
standIn('./src/lib/prisma.ts', { prisma });
standIn('./src/lib/stripe.ts', {
  getStripe: () => { clients += 1; if (process.env.STRIPE_IS_NOT_SET !== undefined) throw new Error('STRIPE_SECRET_KEY is not set'); return stripe; },
  getEntitlementKeyFromPriceId: (price: string) => (price === 'price_of_books' ? 'tab:books' : null),
});
standIn('./src/lib/email.ts', { sendTransactionalEmail: async (letter: TransactionalEmailInput) => {
  assert.equal(inside.getStore(), undefined, 'a letter is sent inside a transaction');
  went.push(`letter ${letter.subject}`);
  if (down === letter.to || down === EVERYONE) throw new Error('the mail is down');
  letters.push(letter);
  return { id: `letter-${letters.length}` };
} });
standIn('./src/lib/rateLimit.ts', { RateLimitError: OverTheLimit, rateLimit: async (key: string, { limit, windowSeconds }: { limit: number; windowSeconds: number }) => {
  assert.equal(windowSeconds, 3600);
  const name = key.split(':')[0];
  went.push(`limit ${name} ${limit}`);
  hour.set(name, (hour.get(name) ?? 0) + 1);
  if ((hour.get(name) ?? 0) > limit) throw new OverTheLimit(`${name} is over its limit`);
} });
standIn('./src/lib/arrivals/prismaLanding.ts', { prismaLanding: () => landing });
standIn('./src/lib/audit/writeAuditLog.ts', { writeAuditLog: async (entry: Row) => { audits.push(entry); } });
standIn('next/headers', { cookies: async () => ({ get: (name: string) => (name === 'userEmail' && cookie !== null ? { name, value: cookie } : undefined) }) });
const { signCookie } = req('./src/lib/cookie-auth.ts') as typeof import('../cookie-auth');
type Handler = (request: Request) => Promise<Response>;
const ROUTE = req('./src/app/api/crm/orders/route.ts') as { readonly GET: () => Promise<Response>; readonly POST: Handler; readonly maxDuration: number };
const ADD = req('./src/app/api/proposals/add/route.ts') as { readonly POST: Handler };
const WEBHOOK = req('./src/app/api/stripe/webhook/route.ts') as { readonly POST: Handler };
const mailer = req('./src/lib/orders/orderMail.ts') as typeof import('../orders/orderMail');
const calling = req('./src/lib/orders/orderStripe.ts') as typeof import('../orders/orderStripe');
const { CHECK_AFTER_MS } = req('./src/lib/orders/orderFlow.ts') as typeof import('../orders/orderFlow');
/** The stand-in, where a client of Stripe's own type is asked for. */
const client = stripe as unknown as Stripe;

const OWNER = { id: 'the-owner', email: 'signs-in@example.com' };
const OTHER = { id: 'somebody', email: 'somebody@example.com' };
/** An empty database, an empty Stripe, no letters, and the owner signed in. */
function clear(): void {
  for (const list of [...Object.values(held), ...Object.values(at), went, logged, asked, took, letters, audits]) list.length = 0;
  for (const map of [keys, hour, landing.arrivals]) map.clear();
  [refuses, lost, turned, down, portal, clients, cookie, asTheyStood] = [null, null, null, null, PORTAL_ON, 0, signCookie(OWNER.email), null];
  put('users', OWNER);
  put('users', OTHER);
}

interface Answered { readonly status: number; readonly answer: Row }
const answered = async (response: Response): Promise<Answered> => ({ status: response.status, answer: await response.json() as Row });
/** A press as the page sends one; the body tells when it is read. */
async function sent(body: unknown): Promise<Answered> {
  const request = new Request(`${SITE}${REQUESTS_API}`, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });
  const read = request.json.bind(request);
  Object.defineProperty(request, 'json', { value: () => { went.push('body read'); return read(); } });
  return answered(await ROUTE.POST(request));
}
const press = (act: OrderAct, id: string, more: Row = {}): Promise<Answered> => sent({ act, id, ...more });
const carried = (said: string | null = null): Answered => ({ status: 200, answer: { ok: true, said } });
const notDone = (said: string): Answered => ({ status: 200, answer: { ok: false, said } });
const CHANGED: Answered = { status: 409, answer: { ok: false, said: 'This request has changed. Reload the page.' } };
/** What the page reads. */
const shown = async (): Promise<RequestShown[]> => ((await answered(await ROUTE.GET())).answer.requests) as RequestShown[];
/** Stripe's own news, signed as Stripe signs it. */
async function delivered(event: Row): Promise<Answered> {
  const payload = JSON.stringify(event);
  const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret: String(process.env.STRIPE_WEBHOOK_SECRET) });
  return answered(await WEBHOOK.POST(new Request(`${SITE}/api/stripe/webhook`, { method: 'POST', headers: { 'stripe-signature': signature }, body: payload })));
}
/** Something done this long after now, where the clock is Date.now's. */
async function later<T>(ms: number, run: () => Promise<T>): Promise<T> {
  const real = Date.now;
  Date.now = () => real() + ms;
  try { return await run(); } finally { Date.now = real; }
}

// ── WHO ASKED FOR WHAT ───────────────────────────────────────────────────────

/** The people of the reference, each made up, as the database keeps their request. */
interface Person { readonly name: string; readonly email: string; readonly business: string | null; readonly need: FrontNeed; readonly answers: FrontAnswers; readonly beside: Readonly<Record<string, string>>; readonly came: string; readonly found: string | null; readonly card: { readonly brand: string; readonly last4: string } }
const VISA = { brand: 'visa', last4: '4242' };
const yearOf2026 = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`);
const PEOPLE = {
  maya: {
    name: 'Maya Torres', email: 'maya@example.com', business: 'Torres Ceramics', need: 'books', beside: { phone: '+1 310 555 0142', web: '@torresceramics' }, came: '2026-12-30', found: 'Instagram', card: VISA,
    answers: { need: 'Both', volume: '51–100', accounts: '1–4', months: yearOf2026, state: 'Nothing yet', papers: 'Yes', due: 'My tax return', kept: 'QuickBooks', tax: 'LLC, one owner', also: ['Sales tax'] },
  },
  jordan: {
    name: 'Jordan Lee', email: 'jordan@example.com', business: 'Lee Travel', need: 'full', beside: { web: '@leetravel' }, came: '2027-01-04', found: null, card: VISA,
    answers: { goal: 'Plan and sell group trips.', who: 'My business', where: 'United States', domain: 'Yes', have: ['GitHub', 'Vercel'], start: 'As soon as possible' },
  },
  dana: {
    name: 'Dana Kim', email: 'dana@example.com', business: 'Kim & Co. Studio', need: 'books', beside: {}, came: '2026-12-29', found: null, card: VISA,
    answers: { need: 'Monthly bookkeeping', volume: 'Up to 50', accounts: '1–4', kept: 'Wave', tax: 'Just me, no LLC', also: ['None of these'] },
  },
  sam: {
    name: 'Sam Ortiz', email: 'sam@example.com', business: 'Ortiz Imports', need: 'books', beside: { phone: '+1 305 555 0177' }, came: '2026-12-28', found: 'A friend', card: VISA,
    answers: { need: 'Monthly bookkeeping', volume: '101–200', accounts: '1–4', kept: 'QuickBooks', tax: 'S corp', also: ['Inventory'] },
  },
  noah: {
    name: 'Noah Reed', email: 'noah@example.com', business: 'Reed Films', need: 'books', beside: {}, came: '2026-12-30', found: null, card: VISA,
    answers: { need: 'Catch-up only', volume: 'Up to 50', accounts: '1–4', months: ['2026-10', '2026-11', '2026-12'], state: 'Nothing yet', papers: 'Yes', due: 'No rush', kept: 'Nothing yet', tax: 'Just me, no LLC', also: ['None of these'] },
  },
  priya: {
    name: 'Priya Nair', email: 'priya@example.com', business: null, need: 'upkeep', beside: {}, came: '2027-01-07', found: null, card: { brand: 'mastercard', last4: '4444' },
    answers: { plan: '$95 an hour', work: 'Something broke', bad: 'One part is broken', site: 'app.example.com', what: 'The bank connection stopped on Monday.' },
  },
  alma: { name: 'Alma Reyes', email: 'alma@example.com', business: null, need: 'ask', beside: {}, came: '2027-01-08', found: null, card: VISA, answers: { story: 'I have three years of receipts in a box and no idea where to start.' } },
} as const satisfies Readonly<Record<string, Person>>;
type Who = keyof typeof PEOPLE;
const noonOf = (day: string): Date => new Date(`${day}T12:00:00.000Z`);
/** The six fields of the card saved with a request, as the card step keeps them. */
const cardOf = (who: Who, method = `pm_saved_by_${who}`): Row => {
  const { need, answers, card } = PEOPLE[who];
  return { payment_method: method, card_brand: card.brand, card_last4: card.last4, charge_words: chargeWords(need, answers), terms_day: new Date(`${SERVICE_TERMS_DAY}T00:00:00Z`), agreed_at: noonOf('2026-12-30') };
};
/** A request that is in, with its order: the order's id, which its request's is made from. */
function seat(who: Who, order: Row = {}, ledger: readonly Row[] = []): string {
  const { name, email, business, need, answers, beside, came, found } = PEOPLE[who];
  const n = held.service_orders.length + 1;
  put('proposals', { id: idOf(1000 + n), createdAt: noonOf(came), name, email, business, need, referralSource: null, answers: { ...answers, ...beside } });
  put('service_orders', { id: idOf(n), proposal_id: idOf(1000 + n), found, ...orderSums(need, answers), ...order });
  for (const row of ledger) put('service_charges', { order_id: idOf(n), by_user: OWNER.id, ...row });
  return idOf(n);
}
/** A request with a card saved, and that card at Stripe, on nobody yet. */
function ready(who: Who): string {
  const card = cardOf(who);
  at.methods.push({ id: card.payment_method, type: 'card', customer: null, used: false, card: { brand: card.card_brand, last4: card.card_last4 } });
  return seat(who, { state: 'ready', ...card });
}
const rowOf = (id: string): Row => held.service_orders.find((row) => row.id === id) ?? assert.fail(`${id} is on file`);
const stateOf = (id: string): unknown => rowOf(id).state;
/** An order's ledger in its order: what became of each attempt, what it was for, and what it says. */
const ledgerOf = (id: string): string[] => {
  const rows = held.service_charges.filter((row) => row.order_id === id).sort((a, b) => Number(a.seq) - Number(b.seq));
  const attempts = [...new Set(rows.map(({ attempt }) => attempt))];
  return rows.map(({ attempt, event, kind, once_cents, month_cents, hours, collected_cents, stripe_id, words, by_user }) =>
    [`${attempts.indexOf(attempt) + 1} ${String(event)} ${String(kind)}`, once_cents ?? '-', month_cents ?? '-', hours ?? '-', ...(event === 'paid' ? [`got ${String(collected_cents)} by ${String(stripe_id)}`] : event === 'linked' ? [stripe_id, words] : [words]), ...(by_user === OWNER.id ? [] : [by_user])].join(' · '));
};
const agreed = (who: Who): string => `${chargeWords(PEOPLE[who].need, PEOPLE[who].answers)} (The terms of ${SERVICE_TERMS_DAY}.)`;
const subjects = (): string[] => letters.map(({ to, subject }) => `${to}: ${subject}`);
/** Of what was done, the writes and the calls that matter to an order's own order. */
const steps = (): string[] => went.filter((step) => !/retrieve|products|configurations/.test(step));

// ── O1 · THE RULES ───────────────────────────────────────────────────────────

const FACTS: OrderFacts = {
  need: 'books', name: 'Ada Lovelace', state: 'open', once_cents: null, month_cents: null, hour_cents: null, month_later: false, quote: false, card_brand: null, card_last4: null,
  priced_at: null, approved_at: null, paid_at: null, paid_through: null, ends_at: null, closed_at: null, past_due: false, last: null, paid: null,
};
/** Each kind of deal an order can hold, by the sums in it. */
const DEALS = {
  month: { month_cents: 19500 }, both: { once_cents: 240000, month_cents: 25000 }, once: { once_cents: 46800 }, later: { need: 'full', once_cents: 195000, month_cents: 9900, month_later: true },
  hour: { need: 'upkeep', hour_cents: 9500 }, quote: { month_cents: 32500, quote: true }, question: { need: 'ask' }, priced: { need: 'ask', once_cents: 90000, month_cents: 45000, priced_at: '2026-12-29T12:00:00.000Z' },
} as const satisfies Readonly<Record<string, Partial<OrderFacts>>>;
type Deal = keyof typeof DEALS;
/** What a row of the ledger is for: the first payment of each deal, the plan of a setup, and two hours. */
const FOR: Readonly<Record<ChargeKind, (deal: Deal) => Pick<Charge, 'once_cents' | 'month_cents' | 'hours'>>> = {
  first: (deal) => { const { once_cents = null, month_cents = null, month_later = false } = DEALS[deal] as Partial<OrderFacts>; return { once_cents, month_cents: month_later ? null : month_cents, hours: null }; },
  plan: () => ({ once_cents: null, month_cents: 9900, hours: null }),
  hours: () => ({ once_cents: 19000, month_cents: null, hours: 2 }),
};
const rowFor = (deal: Deal, event: ChargeEvent, kind: ChargeKind, more: Partial<Charge> = {}): Charge => ({ seq: 1, attempt: 'a', event, kind, collected_cents: null, stripe_id: null, words: null, created_at: '2026-12-30T12:00:00.000Z', ...FOR[kind](deal), ...more });
/** What is due, in a line: what for, its sums, and what they come to. */
const dueIn = (due: Due | null): string | null => (due === null ? null : `${due.kind}: ${[...(due.once === null ? [] : [`${due.once} once`]), ...(due.month === null ? [] : [`${due.month} a month`]), ...(due.later === null ? [] : [`${due.later} later`]), ...(due.hours === null ? [] : [`${due.hours} hours`])].join(', ')} = ${due.cents}`);

/** Every way an order can stand: its state, its deals, the newest row of its attempt, what is due, and what is offered. The README's table, row by row. */
const FIRST_DUE = { month: 'first: 19500 a month = 19500', both: 'first: 240000 once, 25000 a month = 265000', once: 'first: 46800 once = 46800', later: 'first: 195000 once, 9900 later = 195000', priced: 'first: 90000 once, 45000 a month = 135000' } as const;
const SET = ['month', 'both', 'once', 'later'] as const;
type Stand = readonly [state: OrderState, deals: readonly Deal[], newest: readonly (readonly [ChargeEvent, ChargeKind] | null)[], due: 'the first' | string | null, offered: string];
const STANDS: readonly Stand[] = [
  ['open', SET, [null], 'the first', 'link decline'],
  ['open', ['quote', 'hour'], [null], null, 'price decline'],
  ['open', ['question'], [null], null, 'price close'],
  ['ready', SET, [null, ['void', 'first']], 'the first', 'charge decline'],
  ['ready', ['hour'], [null], null, 'approve decline'],
  ['charging', SET, [['sent', 'first']], 'the first', 'check'],
  ['charging', ['later'], [['sent', 'plan']], 'plan: 9900 a month = 9900', 'check'],
  ['charging', ['hour'], [['sent', 'hours']], 'hours: 19000 once, 2 hours = 19000', 'check'],
  ['refused', SET, [['refused', 'first']], 'the first', 'link decline'],
  ['linked', SET, [['linked', 'first']], 'the first', 'link decline'],
  ['linked', ['priced'], [['linked', 'first']], 'the first', 'price decline'],
  ['linked', ['later'], [['linked', 'plan']], 'plan: 9900 a month = 9900', 'link shut'],
  ['linked', ['hour'], [['linked', 'hours']], 'hours: 19000 once, 2 hours = 19000', 'link shut'],
  ['paid', ['once'], [['paid', 'first']], null, 'close'],
  ['paid', ['later'], [['paid', 'first'], ['void', 'plan']], 'plan: 9900 a month = 9900', 'charge close'],
  ['paid', ['later'], [['refused', 'plan']], 'plan: 9900 a month = 9900', 'charge link close'],
  ['active', ['month', 'both', 'priced'], [['paid', 'first']], null, ''],
  ['active', ['later'], [['paid', 'plan']], null, ''],
  ['hourly', ['hour'], [null, ['paid', 'hours'], ['void', 'hours']], null, 'hours close'],
  ['hourly', ['hour'], [['refused', 'hours']], 'hours: 19000 once, 2 hours = 19000', 'hours link close'],
  ['ended', ['month', 'both', 'priced'], [['paid', 'first']], null, 'close'],
  ['ended', ['later'], [['paid', 'plan']], null, 'close'],
  ['closed', Object.keys(DEALS) as Deal[], [null, ['paid', 'first'], ['void', 'first']], null, ''],
  ['declined', Object.keys(DEALS) as Deal[], [null, ['refused', 'first'], ['void', 'first']], null, ''],
  ['replaced', Object.keys(DEALS) as Deal[], [null], null, ''],
];

test('O1 what is due and what is offered: every way an order can stand, by each kind of deal and by every row that can be its newest; and no other state offers anything', () => {
  let ways = 0;
  for (const [state, deals, newest, due, offered] of STANDS) for (const deal of deals) for (const row of newest) {
    const order: OrderFacts = { ...FACTS, ...DEALS[deal], state, last: row === null ? null : rowFor(deal, ...row) };
    const what = `${state}, ${deal}, ${row === null ? 'no row' : row.join(' ')}`;
    assert.equal(dueIn(dueOf(order)), due === 'the first' ? FIRST_DUE[deal as keyof typeof FIRST_DUE] : due, `${what}: what is due`);
    assert.deepEqual(actsOf(order), offered.split(' ').filter((act) => act !== ''), `${what}: what is offered`);
    ways += 1;
  }
  assert.deepEqual([...new Set(STANDS.map(([state]) => state))].sort(), [...ORDER_STATES].sort(), 'each of the twelve');
  assert.equal(ways, 105);
  // whatever its deal and its newest row, only these states are ever charged, and one that waits for an answer offers a look and nothing else
  const rows: readonly (Charge | null)[] = [null, ...CHARGE_KINDS.flatMap((kind) => CHARGE_EVENTS.map((event) => rowFor('later', event, kind)))];
  for (const state of ORDER_STATES) for (const deal of Object.keys(DEALS) as Deal[]) for (const last of rows) {
    const acts = actsOf({ ...FACTS, ...DEALS[deal], state, last });
    if (acts.includes('charge') || acts.includes('hours')) assert.ok(['ready', 'paid', 'hourly'].includes(state), `${state} is charged`);
    if (state === 'charging') assert.deepEqual(acts, ['check']);
    if (['replaced', 'declined', 'closed', 'active'].includes(state)) assert.deepEqual(acts, []);
  }
});

test('O1 where it goes: paid, refused and never charged, for a first payment with a month and without, for a plan and for hours, by the README', () => {
  says('Paid: the first goes to `active` with a month in it and to `paid` without; the plan to `active`; hours to `hourly`. Refused: the first to `refused`, the plan to `paid`, hours to `hourly`. Never charged: the first back to `ready`, the plan to `paid`, hours to `hourly`.');
  const lead = (kind: ChargeKind, month: number | null): OrderState[] => (['paid', 'refused', 'void'] as const).map((became) => stateAfter({ kind, month }, became));
  assert.deepEqual(lead('first', 19500), ['active', 'refused', 'ready']);
  assert.deepEqual(lead('first', null), ['paid', 'refused', 'ready']);
  assert.deepEqual(lead('plan', 9900), ['active', 'paid', 'paid']);
  assert.deepEqual(lead('hours', null), ['hourly', 'hourly', 'hourly']);
});

test('O1 a price: one box or both, in whole dollars from 1 to 100,000; a setup must have the sum charged once, and its month starts later; for everything else a month starts at once', () => {
  const priced = (need: FrontNeed, once: string, month: string): unknown => { const price = priceOf(need, once, month); return price === null ? null : [price.once_cents, price.month_cents, price.month_later, dueIn(price.due)]; };
  assert.deepEqual(priced('books', '', '425'), [null, 42500, false, 'first: 42500 a month = 42500']);
  assert.deepEqual(priced('ask', '500', ''), [50000, null, false, 'first: 50000 once = 50000']);
  assert.deepEqual(priced('upkeep', '900', '450'), [90000, 45000, false, 'first: 90000 once, 45000 a month = 135000']);
  for (const need of ['full', 'partial'] as const) {
    assert.deepEqual(priced(need, '3000', '99'), [300000, 9900, true, 'first: 300000 once, 9900 later = 300000'], need);
    assert.deepEqual(priced(need, '3000', ''), [300000, null, false, 'first: 300000 once = 300000'], need);
    assert.equal(priced(need, '', '99'), null, `${need}: a month alone`);
  }
  assert.deepEqual(priced('ask', ' 1 ', '100,000'), [100, 10_000_000, false, 'first: 100 once, 10000000 a month = 10000100'], 'the least and the most, a comma, and what stands around it');
  for (const no of ['0', '00', '-5', '1.5', '9.00', '100001', '100,001', '1,00', '1e3', '$5', 'five', '５']) {
    assert.equal(priceOf('ask', no, ''), null, `${no} is no price`);
    assert.equal(priceOf('ask', '500', no), null, `${no} beside a price`);
  }
  assert.equal(priceOf('ask', '', ''), null, 'no box');
  assert.equal(priceOf('ask', '  ', ' '), null, 'nor one of spaces');
});

test('O1 hours: from 1 to 40, in quarters, at the hourly price; and only of an order by the hour that was approved', () => {
  const hourly: OrderFacts = { ...FACTS, ...DEALS.hour, state: 'hourly' };
  const comes = (typed: string): string | null => dueIn(dueOf(hourly, typed));
  assert.equal(comes('1'), 'hours: 9500 once, 1 hours = 9500');
  assert.equal(comes('1.25'), 'hours: 11875 once, 1.25 hours = 11875');
  assert.equal(comes(' 40 '), 'hours: 380000 once, 40 hours = 380000');
  for (const no of ['', '0', '0.75', '0.99', '1.1', '1.125', '40.25', '41', '100', '-2', '1,5', '1e1', 'two', '.5', '2.']) assert.equal(comes(no), null, `${no} is not hours`);
  for (const quarter of ['1.5', '1.75', '2.25', '39.75']) assert.equal(dueOf(hourly, quarter)?.cents, Number(quarter) * 9500, quarter);
  for (const state of ORDER_STATES) if (state !== 'hourly') assert.equal(dueOf({ ...hourly, state }, '2'), null, state);
  assert.equal(dueOf({ ...FACTS, ...DEALS.month, state: 'hourly' }, '2'), null, 'and none without an hourly price');
});

test('O1 what it stands on: its own attempt\'s newest row, by seq and by no instant; the newest payment, but not one for a link that was shut; and what was agreed to', () => {
  const row = (seqNo: number, attempt: string, event: ChargeEvent, kind: ChargeKind = 'first', more: Partial<Charge> = {}): Charge => rowFor('later', event, kind, { seq: seqNo, attempt, words: `${event} ${seqNo}`, ...more });
  const early = '2026-12-30T11:00:00.000Z';
  const one = [row(2, 'a', 'refused', 'first', { created_at: early }), row(1, 'a', 'sent')];
  assert.equal(standingOf('a', one).last?.event, 'refused', 'the highest seq, though its instant is the earlier');
  assert.equal(standingOf('a', [...one].reverse()).last?.event, 'refused', 'in whatever order they are read');
  assert.deepEqual(standingOf('b', one), { last: null, paid: null }, 'another attempt is not what it stands on');
  assert.deepEqual(standingOf(null, one), { last: null, paid: null });
  const shut = [row(1, 'a', 'paid', 'first', { words: null }), row(2, 'b', 'linked', 'plan'), row(3, 'b', 'void', 'plan'), row(4, 'b', 'paid', 'plan', { words: null })];
  assert.deepEqual([standingOf('a', shut).last?.seq, standingOf('a', shut).paid?.seq], [1, 1], 'a link that was paid after it was shut moves nothing');
  // what was agreed to: the sentence under the card; once they paid by a link, what stands in the ledger
  const card = { charge_words: 'If they approve it.', terms_day: '2026-12-29' };
  const none = { charge_words: null, terms_day: null };
  assert.equal(agreedOf(card, []), 'If they approve it. (The terms of 2026-12-29.)');
  assert.equal(agreedOf(none, []), null, 'nothing was agreed to yet');
  assert.equal(agreedOf(none, [row(1, 'a', 'linked'), row(2, 'a', 'paid', 'first', { words: null })]), 'linked 1', 'the words of the link they paid the first sum by');
  assert.equal(agreedOf(none, [row(1, 'a', 'sent', 'hours'), row(2, 'a', 'refused', 'hours'), row(3, 'b', 'linked', 'hours'), row(4, 'b', 'paid', 'hours', { words: null })]), 'sent 1', 'for hours, the sentence their first hours were charged under');
});

// ── the block, run by hand ───────────────────────────────────────────────────

/** React as every part reads its hooks from it: the one module. */
const react = req('react') as Record<string, unknown>;
const HOOKS = ['useState', 'useEffect'] as const;
/** The block, run by hand: its state is kept here from one draw to the next, and its effects are listed and run only when a test runs one. React's own hooks are put back after every draw. */
function byHand<T>(part: () => T): { readonly now: () => T; readonly effects: readonly (() => unknown)[] } {
  const kept: unknown[] = [];
  const effects: (() => unknown)[] = [];
  const real = Object.fromEntries(HOOKS.map((name) => [name, react[name]]));
  const now = (): T => {
    let seat = 0;
    effects.length = 0;
    Object.assign(react, {
      useState: (first: unknown) => {
        const i = seat; seat += 1;
        if (i >= kept.length) kept.push(first);
        return [kept[i], (next: unknown) => { kept[i] = typeof next === 'function' ? (next as (was: unknown) => unknown)(kept[i]) : next; }];
      },
      useEffect: (effect: () => unknown) => { effects.push(effect); },
    });
    try { return part(); } finally { Object.assign(react, real); }
  };
  return { now, effects };
}
type CardProps = Parameters<typeof RequestCard>[0];
const cardsIn = (node: unknown): CardProps[] => (Array.isArray(node) ? node.flatMap(cardsIn) : React.isValidElement<{ children?: unknown }>(node) ? [...(node.type === RequestCard ? [node.props as unknown as CardProps] : []), ...cardsIn(node.props.children)] : []);
/** The next turn of the loop: every promise that can go on by itself has gone on by then. */
const turn = (): Promise<void> => new Promise((next) => { setImmediate(next); });

interface Block {
  /** What it draws now, as markup; and each card's props. */
  readonly markup: () => string;
  readonly cards: () => CardProps[];
  /** What it asked the route for: a read, or a press with its body. */
  readonly asks: readonly unknown[];
  /** The first card's button pressed, and its question answered, where it asks one. */
  readonly press: (act: OrderAct, answer?: 'yes' | 'not yet') => Promise<void>;
  readonly type: (boxes: Partial<CardProps['typed']>) => void;
  /** Whatever was asked for has been answered, and what came back is in its state. */
  readonly settled: () => Promise<void>;
}
/** The network between the block and its route: open, cut, or held until this is done. */
let network: 'open' | 'cut' | Promise<void> = 'open';
async function withBlock(run: (block: Block) => Promise<void>): Promise<void> {
  const real = globalThis.fetch;
  const asks: unknown[] = [];
  let flying = 0;
  network = 'open';
  globalThis.fetch = (async (to: string, init?: RequestInit) => {
    assert.equal(to, REQUESTS_API);
    assert.deepEqual(init === undefined ? null : [init.method, init.headers], init === undefined ? null : ['POST', { 'Content-Type': 'application/json' }]);
    asks.push(init === undefined ? 'read' : JSON.parse(String(init.body)));
    flying += 1;
    try {
      if (network === 'cut') throw new TypeError('fetch failed');
      if (network !== 'open') await network;
      const { status, answer } = init === undefined ? await answered(await ROUTE.GET()) : await sent(String(init.body));
      return Response.json(answer, { status });
    } finally { void turn().then(() => { flying -= 1; }); }
  }) as typeof fetch;
  const { now, effects } = byHand(() => CrmRequests());
  const markup = (): string => renderToStaticMarkup(now());
  const cards = (): CardProps[] => cardsIn(now());
  const settled = async (): Promise<void> => { for (let i = 0; i < 400 && (i < 2 || flying > 0); i += 1) await turn(); assert.equal(flying, 0, 'it is answered'); await turn(); };
  const press: Block['press'] = async (act, answer = 'yes') => {
    cards()[0].onAsk(act);
    if (cards()[0].asking !== null) { if (answer === 'yes') cards()[0].onSend(act); else cards()[0].onNotYet(); }
    await settled();
  };
  try {
    assert.equal(now(), null, 'nothing is drawn before the requests were read');
    assert.equal(effects.length, 1, 'one effect: the read');
    effects[0]();
    await settled();
    await run({ markup, cards, asks, press, settled, type: (boxes) => { const [card] = cards(); card.onType({ ...card.typed, ...boxes }); } });
  } finally { globalThis.fetch = real; }
}

// ── O2 · THE REFERENCE ───────────────────────────────────────────────────────

/** Each state of the reference, by its name. */
const DRAWN = new Map(whole(REFERENCE).split('<div data-state="').slice(1).map((part) => [part.slice(0, part.indexOf('"')), part.slice(part.indexOf('>') + 1)] as const));
const ENTITIES: Readonly<Record<string, string>> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': '\'' };
const wordsOf = (inner: string): string => inner.replace(/<[^>]*>/g, '').replace(/&(?:amp|lt|gt|quot|#x27);/g, (one) => ENTITIES[one]).trim();
/** A piece of markup as its reader meets it: every heading, line, answer, box, link and button in its order, with its words, its tone, and whether it can be used. */
function outlineOf(markup: string): string[] {
  return [...markup.matchAll(/<details\b([^>]*)>|<(h3|p|b|a|summary|dt|dd|label|button)\b([^>]*)>([\s\S]*?)<\/\2>/g)].map(([, folded, tag, attrs, inner]) => {
    if (folded !== undefined) return /\bopen\b/.test(folded) ? 'answers, open' : 'answers, folded away';
    const words = wordsOf(inner);
    if (tag === 'label') return `box: ${words} [${/value="([^"]*)"/.exec(inner)?.[1] ?? assert.fail(inner)}]`;
    if (tag === 'button') {
      const outlined = attrs.includes('class="ghost"') || attrs.includes(CONTROL.ghostButton);
      assert.ok(outlined || !attrs.includes('class=') || attrs.includes(CONTROL.primaryButton), `${words} is one of the two buttons`);
      return `${outlined ? 'outlined' : 'solid'} button: ${words}${/ disabled(?:=""|$)/.test(attrs) ? ', not yet' : ''}`;
    }
    const tone = attrs.includes('role="alert"') ? ', refused' : /"good"|\btext-green-700\b/.test(attrs) ? ', good' : /"bad"|\btext-red-800\b/.test(attrs) ? ', bad' : '';
    return `${tag}${tone}: ${words}`;
  });
}
const ATTEMPT = idOf(501);
const SECOND = idOf(502);
/** A row of the ledger, by whose request it is, what became of it, and what it was for. */
function row(who: Who, event: ChargeEvent, kind: ChargeKind, day: string, more: Row = {}): Row {
  const { once_cents, month_cents, month_later } = orderSums(PEOPLE[who].need, PEOPLE[who].answers);
  const sums = kind === 'first' ? { once_cents, month_cents: month_later ? null : month_cents } : kind === 'plan' ? { month_cents } : { once_cents: 19000, hours: 2 };
  const told = event === 'paid' ? { collected_cents: Number(sums.once_cents ?? 0) + Number('month_cents' in sums ? sums.month_cents ?? 0 : 0), stripe_id: 'pi_or_sub' } : { words: `${event}, in words`, ...(event === 'linked' ? { stripe_id: 'plink_1' } : {}) };
  return { attempt: kind === 'first' ? ATTEMPT : SECOND, event, kind, ...sums, ...told, created_at: noonOf(day), ...more };
}
const LINK = { link_id: 'plink_1', link_url: 'https://pay.example.com/1' };
/** Orders as the flow leaves them, for the days the reference is drawn on. */
const SEATED = {
  charging: () => seat('maya', { state: 'charging', attempt: ATTEMPT, approved_at: noonOf('2026-12-30'), ...cardOf('maya') }, [row('maya', 'sent', 'first', '2026-12-30')]),
  refused: () => seat('dana', { state: 'refused', attempt: ATTEMPT, stripe_customer: 'cus_1', approved_at: noonOf('2026-12-30'), ...cardOf('dana') }, [row('dana', 'sent', 'first', '2026-12-30'), row('dana', 'refused', 'first', '2026-12-30', { words: 'insufficient_funds' })]),
  active: (more: Row = {}) => seat('maya', { state: 'active', attempt: ATTEMPT, stripe_customer: 'cus_1', stripe_subscription: 'sub_1', approved_at: noonOf('2026-12-30'), paid_at: noonOf('2026-12-30'), paid_through: noonOf('2027-01-30'), ...cardOf('maya'), ...more }, [row('maya', 'sent', 'first', '2026-12-30'), row('maya', 'paid', 'first', '2026-12-30')]),
  linked: () => seat('dana', { state: 'linked', attempt: ATTEMPT, ...LINK }, [row('dana', 'linked', 'first', '2026-12-30')]),
  priced: () => seat('sam', { state: 'linked', attempt: ATTEMPT, month_cents: 42500, quote: false, priced_at: noonOf('2026-12-29'), ...LINK }, [row('sam', 'linked', 'first', '2026-12-29', { month_cents: 42500 })]),
  paid: () => seat('noah', { state: 'paid', attempt: ATTEMPT, stripe_customer: 'cus_1', paid_at: noonOf('2026-12-30'), ...cardOf('noah') }, [row('noah', 'sent', 'first', '2026-12-30'), row('noah', 'paid', 'first', '2026-12-30')]),
  setup: (more: Row = {}, ledger: readonly Row[] = []) => seat('jordan', { state: 'paid', attempt: ledger.length === 0 ? ATTEMPT : SECOND, stripe_customer: 'cus_1', approved_at: noonOf('2027-01-06'), paid_at: noonOf('2027-01-06'), ...cardOf('jordan'), ...more }, [row('jordan', 'sent', 'first', '2027-01-06'), row('jordan', 'paid', 'first', '2027-01-06'), ...ledger]),
  hourly: (more: Row = {}, ledger: readonly Row[] = []) => seat('priya', { state: 'hourly', approved_at: noonOf('2027-01-08'), ...(ledger.length === 0 ? {} : { attempt: SECOND, stripe_customer: 'cus_1' }), ...cardOf('priya'), ...more }, ledger),
} as const;
const HOURS_REFUSED = [row('priya', 'sent', 'hours', '2027-01-09'), row('priya', 'refused', 'hours', '2027-01-09', { words: 'do_not_honor' })];
/** What brings the block to each state: the request as it is on file, and what the owner does with it on the page. */
const REACHED: Readonly<Record<string, { readonly seat: () => string; readonly then?: (block: Block) => Promise<void> | void }>> = {
  ready: { seat: () => ready('maya') },
  'ready-sure': { seat: () => ready('maya'), then: ({ cards }) => { cards()[0].onAsk('charge'); } },
  'ready-setup-sure': { seat: () => ready('jordan'), then: ({ cards }) => { cards()[0].onAsk('charge'); } },
  'ready-cancel-page-off': { seat: () => ready('maya'), then: ({ press: pressed }) => { portal = null; return pressed('charge'); } },
  'ready-declining': { seat: () => ready('maya'), then: ({ cards }) => { cards()[0].onAsk('decline'); } },
  charging: { seat: SEATED.charging },
  refused: { seat: SEATED.refused },
  active: { seat: SEATED.active },
  'active-not-emailed': { seat: () => ready('maya'), then: ({ press: pressed }) => { down = EVERYONE; return pressed('charge'); } },
  'active-canceled': { seat: () => SEATED.active({ ends_at: noonOf('2027-01-30') }) },
  'active-past-due': { seat: () => SEATED.active({ past_due: true }) },
  ended: { seat: () => SEATED.active({ state: 'ended', ends_at: noonOf('2027-01-30'), closed_at: noonOf('2027-01-30') }) },
  'open-no-card': { seat: () => seat('dana') },
  'open-no-card-sure': { seat: () => seat('dana'), then: ({ cards }) => { cards()[0].onAsk('link'); } },
  'open-price': { seat: () => seat('sam') },
  'open-price-sure': { seat: () => seat('sam'), then: ({ type, cards }) => { type({ month: '425' }); cards()[0].onAsk('price'); } },
  'open-question': { seat: () => seat('alma') },
  'open-hour': { seat: () => seat('priya') },
  linked: { seat: SEATED.linked },
  'linked-price': { seat: SEATED.priced },
  'linked-price-sure': { seat: SEATED.priced, then: ({ type, cards }) => { type({ month: '450' }); cards()[0].onAsk('price'); } },
  paid: { seat: SEATED.paid },
  'paid-plan': { seat: SEATED.setup },
  'paid-plan-sure': { seat: SEATED.setup, then: ({ cards }) => { cards()[0].onAsk('charge'); } },
  'paid-plan-refused': { seat: () => SEATED.setup({}, [row('jordan', 'sent', 'plan', '2027-01-20'), row('jordan', 'refused', 'plan', '2027-01-20', { words: 'expired_card' })]) },
  'linked-plan': { seat: () => SEATED.setup({ state: 'linked', ...LINK }, [row('jordan', 'linked', 'plan', '2027-01-20')]) },
  'ready-hour': { seat: () => ready('priya') },
  'ready-hour-sure': { seat: () => ready('priya'), then: ({ cards }) => { cards()[0].onAsk('approve'); } },
  hourly: { seat: SEATED.hourly, then: ({ type }) => { type({ hours: '2' }); } },
  'hourly-sure': { seat: SEATED.hourly, then: ({ type, cards }) => { type({ hours: '2' }); cards()[0].onAsk('hours'); } },
  'hourly-refused': { seat: () => SEATED.hourly({}, HOURS_REFUSED) },
  'linked-hours': { seat: () => SEATED.hourly({ state: 'linked', ...LINK }, [row('priya', 'linked', 'hours', '2027-01-12')]) },
  none: { seat: () => '' },
  'mail-off': { seat: () => { delete process.env.SERVICES_EMAIL; return ''; } },
};

test('O2 the reference: each of its 34 states, reached on the page from what is on file, is drawn as it draws it, word for word: the request, its price, its line, its answers, its boxes, its links, its buttons and its question', async () => {
  assert.deepEqual([...DRAWN.keys()].sort(), Object.keys(REACHED).sort(), 'the 34, by name');
  assert.equal(DRAWN.size, 34);
  for (const [state, { seat: seated, then }] of Object.entries(REACHED)) {
    clear();
    seated();
    try {
      await withBlock(async (block) => {
        await then?.(block);
        const wanted = outlineOf(DRAWN.get(state) ?? '');
        const drawn = outlineOf(block.markup());
        assert.ok(wanted.length > 0, state);
        if (state === 'mail-off') assert.deepEqual(drawn, [...wanted, 'p: No requests yet.'], state);
        else assert.deepEqual(drawn, wanted, state);
      });
    } finally { process.env.SERVICES_EMAIL = SERVICES; }
  }
});

test('O2 and each of those words is the words\' own function\'s: the price, the line, the buttons, the question and its yes', async () => {
  let questions = 0;
  for (const [state, { seat: seated, then }] of Object.entries(REACHED)) {
    if (state === 'none' || state === 'mail-off') continue;
    clear();
    seated();
    await withBlock(async (block) => {
      await then?.(block);
      const [{ request, typed, asking }] = block.cards();
      const wanted = outlineOf(DRAWN.get(state) ?? '');
      const { sum, more } = priceWords(request);
      const from = wanted.indexOf(`b: ${sum}`);
      assert.notEqual(from, -1, `${state}: ${sum}`);
      assert.deepEqual(wanted.slice(from + 1, wanted.indexOf(`p: ${whatWords(request)}`)), more === null ? [] : [`p: ${more}`], `${state}: under its price`);
      const due = (act: OrderAct): Due | null => (act === 'price' ? priceOf(request.need, typed.once, typed.month)?.due ?? null : act === 'hours' ? dueOf(request, typed.hours) : dueOf(request));
      const buttons = wanted.flatMap((one) => { const [, words] = /^(?:solid|outlined) button: (.+?)(?:, not yet)?$/.exec(one) ?? []; return words === undefined ? [] : [words]; });
      if (asking === null) {
        const { words, tone } = lineWords(request);
        assert.ok(wanted.includes(`p${tone === null ? '' : `, ${tone}`}: ${words}`), `${state}: ${words}`);
        assert.deepEqual(actsOf(request).map((act) => buttonWords(act, request, due(act))), buttons, `${state}: its buttons`);
      } else {
        const { question, yes } = askWords(asking, request, due(asking)) ?? assert.fail(`${state} asks`);
        assert.ok(wanted.includes(`p: ${question}`), `${state}: ${question}`);
        assert.deepEqual([yes, REQUESTS_WORDS.notYet], buttons, `${state}: its yes, and no`);
        questions += 1;
      }
    });
  }
  assert.equal(questions, 9);
});

// ── O3 · THE LETTERS ─────────────────────────────────────────────────────────

/** What the README quotes of the letters to a client, and what of it a letter was held to. */
const OF_LETTERS = whole(README).slice(whole(README).indexOf('## The letters to a client'), whole(README).indexOf('## The letters to the owner'));
const spoken = new Set<string>();
/** These words as the README has them, each {thing} in them filled in. */
function by(words: string, fill: Readonly<Record<string, string>> = {}): string {
  assert.ok(OF_LETTERS.includes(words), `the README says ${words}`);
  spoken.add(words);
  return words.replace(/\{([^}]+)\}/g, (_, thing: string) => fill[thing] ?? assert.fail(`{${thing}} is filled in`));
}
const CANCEL = 'https://pay.example.com/cancel';
const PAY = 'https://pay.example.com/1';
/** A letter as it is read: its subject, then each paragraph. */
const read = ({ subject, paragraphs }: Letter): string[] => [subject, ...paragraphs.map(({ words, link }) => (link === undefined ? words : `${words} ${link}`))];
const dueTo = (kind: ChargeKind, onceCents: number | null, month: number | null, more: Partial<Due> = {}): Due => ({ kind, once: onceCents, month, later: null, hours: null, cents: (onceCents ?? 0) + (month ?? 0), ...more });
const MASTERCARD = { brand: 'mastercard', last4: '4444' };
const cancelAt = (): string => by('You can cancel online at any time: {cancel page}', { 'cancel page': CANCEL });
const next = (): string => by('Next, I’ll email you a short list of what I need to start.');

test('O3 I got your request, by each kind of deal: the README\'s words, with the service named, the card, and its own part of the terms; and its sums are those of the sentence that was ticked', () => {
  const PART = { books: 'bookkeeping', full: 'setups', partial: 'setups', upkeep: 'maintenance' } as const;
  const NAMED = { books: 'bookkeeping', full: 'full setup', partial: 'partial setup', upkeep: 'maintenance' } as const;
  says('The request is named by its service: bookkeeping, full setup, partial setup or maintenance.');
  const letterFor = (need: keyof typeof PART, answers: FrontAnswers): Letter => requestLetter({ need, sums: orderSums(need, answers), card: VISA, terms: `${SITE}/terms/services#${PART[need]}` });
  const wanted = (need: keyof typeof PART, approved: string): string[] => [
    by('I got your request'),
    by('I got your bookkeeping request. I’ll check it and email you within one business day. Nothing is charged until I approve it.').replace('bookkeeping', NAMED[need]),
    by('{if approved}', { 'if approved': approved }),
    by('The terms you agreed to: {the service\'s part of the terms page}', { 'the service\'s part of the terms page': `${SITE}/terms/services#${PART[need]}` }),
    by('If you need to change anything, reply to this email.'),
  ];
  assert.deepEqual(read(letterFor('books', PEOPLE.maya.answers)), wanted('books', by('If I approve it, I’ll charge your Visa ending 4242 $2,650 that day, then $250 every month until you cancel. You can cancel online at any time.')));
  assert.deepEqual(read(letterFor('books', PEOPLE.noah.answers)), wanted('books', by('If I approve it, I’ll charge your Visa ending 4242 $468 once, before I start.')));
  assert.deepEqual(read(letterFor('full', PEOPLE.jordan.answers)), wanted('full', by('If I approve it, I’ll charge your Visa ending 4242 $1,950 that day, then $99 every month from the day your copy is running until you cancel. You can cancel online at any time.')));
  assert.deepEqual(read(letterFor('upkeep', PEOPLE.priya.answers)), wanted('upkeep', by('If I approve it, I’ll charge your Visa ending 4242 $95 for each hour I work, with a one-hour minimum. I’ll ask you before I go past one hour.')));
  const partial = { parts: ['Banking & books'], goal: 'Keep made-up books.', who: 'Just me', where: 'United States', domain: 'Not yet', have: ['None yet'], start: 'In 2–4 weeks' };
  const plan = { ...PEOPLE.priya.answers, plan: '$99 a month' };
  // each kind of deal: the letter and the sentence under the card name the same sums, in the same order
  const deals: readonly (readonly [keyof typeof PART, FrontAnswers])[] = [
    ...(['maya', 'dana', 'noah'] as const).map((who) => ['books', PEOPLE[who].answers] as const), ['full', PEOPLE.jordan.answers], ['full', { ...PEOPLE.jordan.answers, who: 'Just me' }], ['partial', partial], ['partial', { ...partial, who: 'My business' }], ['upkeep', PEOPLE.priya.answers], ['upkeep', plan],
  ];
  const sumsIn = (text: string): string[] => text.match(/\$[\d,]+(?:\.\d\d)?/g) ?? [];
  for (const [need, answers] of deals) {
    const ticked = chargeWords(need, answers) ?? assert.fail(`${need} has a price`);
    const [, asks_, approved] = read(letterFor(need, answers));
    assert.ok(sumsIn(ticked).length > 0, ticked);
    assert.deepEqual(sumsIn(approved), sumsIn(ticked), `${need}: ${ticked}`);
    assert.ok(asks_.startsWith(`I got your ${NAMED[need]} request.`), need);
    for (const part of ['once, before', 'every month from the day', 'until', 'online at any time.', 'for each hour', 'one-hour minimum', 'past one hour']) assert.equal(approved.includes(part), ticked.includes(part), `${need}: ${part}`);
  }
});

test('O3 the letters of a charge: approved, for each kind of deal; approved by the hour; the plan started; hours charged', () => {
  const approved = (need: FrontNeed, due: Due): string[] => read(approvedLetter({ need, due, collected: due.cents, card: VISA, cancel: due.month === null ? null : CANCEL }));
  const glad = (charged: string): string => by('I’m glad to take this on. {charged}', { charged });
  const subject = by('You’re approved');
  assert.deepEqual(approved('books', dueTo('first', null, 19500)), [subject, glad(by('I charged your Visa ending 4242 $195 today, for your first month. After this it’s $195 every month until you cancel.')), cancelAt(), next()]);
  const both = by('I charged your Visa ending 4242 $2,650 today: $250 for your first month and $2,400 for catch-up. After this it’s $250 every month until you cancel.');
  assert.deepEqual(approved('books', dueTo('first', 240000, 25000)), [subject, glad(both), cancelAt(), next()]);
  says('*(for the one-time work, not for catch-up, where the service is not bookkeeping)*');
  for (const need of ['ask', 'upkeep'] as const) assert.deepEqual(approved(need, dueTo('first', 240000, 25000)), [subject, glad(both.replace('for catch-up', 'for the one-time work')), cancelAt(), next()], need);
  assert.deepEqual(approved('books', dueTo('first', 60000, null)), [subject, glad(by('I charged your Visa ending 4242 $600 today.')), next()]);
  assert.deepEqual(approved('full', dueTo('first', 195000, null, { later: 9900 })), [subject, glad(by('I charged your Visa ending 4242 $1,950 today. Your $99 a month plan starts the day your copy is running, and I’ll email you that day.')), next()], 'nothing to cancel yet');
  assert.deepEqual(read(hourlyLetter({ card: MASTERCARD, hour: 9500 })), [subject, by('I’m glad to take this on. Nothing has been charged yet. Before I start, I’ll tell you how long I expect it to take. I charge your Mastercard ending 4444 $95 for each hour I work, with a one-hour minimum, and I’ll ask you before I go past one hour.')]);
  assert.deepEqual(read(planLetter({ need: 'full', due: dueTo('plan', null, 9900), collected: 9900, card: VISA, cancel: CANCEL })), [
    by('Your copy is running'), by('Your copy is running, so your $99 a month plan starts today. I charged your Visa ending 4242 $99. After this it’s $99 every month until you cancel.'), cancelAt(),
  ]);
  assert.deepEqual(read(hoursLetter({ need: 'upkeep', due: dueTo('hours', 19000, null, { hours: 2 }), collected: 19000, card: MASTERCARD, cancel: null })), [
    by('$190 for 2 hours of work'), by('I charged your Mastercard ending 4444 $190 today, for 2 hours of work. If anything looks off, reply to this email.'),
  ]);
  // the sum in a letter is what Stripe collected
  assert.match(read(approvedLetter({ need: 'books', due: dueTo('first', 60000, null), collected: 60050, card: VISA, cancel: null }))[1], /\$600\.50 today\.$/);
  assert.throws(() => approvedLetter({ need: 'books', due: dueTo('first', null, 19500), collected: 19500, card: VISA, cancel: null }), OrderError, 'a month is never charged by a letter with no page to cancel on');
});

test('O3 the letters of a pay link: a price, in each of its four forms; the card refused; no card saved; the plan or the hours; the link paid; and declined', () => {
  const link = { link: PAY };
  const priced = (inWords: string, due: Due, month: boolean, subject = inWords): void => assert.deepEqual(read(priceLetter(due, PAY)), [
    by('Your price: $425 a month').replace('$425 a month', subject), by('I looked at what you sent. I can take this on for $425 a month. If that works for you, pay here and I’ll start: {link}', link).replace('$425 a month', inWords),
    ...(month ? [by('You can cancel online at any time.')] : []), by('If you have a question, reply to this email.'),
  ], inWords);
  priced(by('$425 a month'), dueTo('first', null, 42500), true);
  priced(by('$500 once'), dueTo('first', 50000, null), false);
  priced(by('$900 once and $450 a month'), dueTo('first', 90000, 45000), true);
  priced(by('$3,000 once, then $99 a month from the day your copy is running'), dueTo('first', 300000, null, { later: 9900 }), true, '$3,000 once, then $99 a month');
  says('The subject of the last stops at $99 a month.');
  // the first payment by a link: the bank refused the card, or none was saved
  const TODAY: readonly (readonly [today: string, due: Due, month: boolean])[] = [
    [by('$195 today, then $195 every month until you cancel'), dueTo('first', null, 19500), true], [by('$600 today'), dueTo('first', 60000, null), false], [by('$1,950 today, then $99 a month from the day your copy is running'), dueTo('first', 195000, null, { later: 9900 }), true],
  ];
  for (const [today, due, month] of TODAY) {
    const sum = by('It’s {today}. You can cancel online at any time.', { today }).replace(month ? '' : ' You can cancel online at any time.', '');
    assert.deepEqual(read(refusedLetter(due, VISA, PAY)), [by('Your card didn’t go through'), by('I’m glad to take this on, but your bank refused your Visa ending 4242, so nothing was charged. You can pay with another card here: {link}', link), sum], today);
    assert.deepEqual(read(noCardLetter(due, PAY)), [by('Your request is almost done'), by('Your request came in, but no card was saved with it. If you still want to go ahead, pay here and I’ll start: {link}', link), sum], today);
  }
  const later = (what: string): string[] => [by('Your card didn’t go through'), by('I couldn’t charge your card for {what}, so nothing was charged. You can pay with another card here: {link}', { ...link, what })];
  assert.deepEqual(read(laterLinkLetter(dueTo('plan', null, 9900), PAY)), later(by('your $99 a month plan')));
  assert.deepEqual(read(laterLinkLetter(dueTo('hours', 11875, null, { hours: 1.25 }), PAY)), later(by('1.25 hours of work')));
  // paid
  const paid = (due: Due): string[] => read(linkPaidLetter({ due, collected: due.cents, cancel: due.month === null ? null : CANCEL }));
  const thanks = (sum: string): string => by('Thank you. I got your {sum} today.', { sum });
  const subject = by('I got your payment');
  assert.deepEqual(paid(dueTo('first', null, 42500)), [subject, `${thanks('$425')} ${by('After this it’s $425 every month until you cancel.')}`, cancelAt(), next()]);
  assert.deepEqual(paid(dueTo('first', 60000, null)), [subject, thanks('$600'), next()]);
  assert.deepEqual(paid(dueTo('first', 195000, null, { later: 9900 })), [subject, `${thanks('$1,950')} ${by('Your $99 a month plan starts the day your copy is running, and I’ll email you that day.')}`, next()]);
  assert.deepEqual(paid(dueTo('plan', null, 9900)), [subject, `${thanks('$99')} After this it’s $99 every month until you cancel.`, cancelAt()], 'a plan: nothing to start with after it');
  says('*(for hours: today, for 2 hours of work)*');
  assert.deepEqual(paid(dueTo('hours', 19000, null, { hours: 2 })), [subject, 'Thank you. I got your $190 today, for 2 hours of work.']);
  // declined
  const no = [by('About your request'), by('Thank you for asking me. I can’t take this one on, so I wanted to tell you right away.')];
  assert.deepEqual(read(declinedLetter(true)), [...no, by('Your card was not charged, and I’ve removed it from your request.')]);
  assert.deepEqual(read(declinedLetter(false)), no, 'where no card was saved');
});

test('O3 nothing the README quotes of a letter to a client is left unsaid', () => {
  assert.ok(spoken.size > 30, 'the letters were held to it');
  const said = [...spoken].sort((a, b) => b.length - a.length);
  const quoted = OF_LETTERS.split('\n').filter((one) => /^(?:> .|- )/.test(one)).map((one) => one.replace(/^> /, '').replace(/^- [^:]+: /, '').replace(/\s*\*\([^)]*\)\*/g, ''));
  assert.equal(quoted.length, 32, 'its paragraphs and the lines of its lists');
  for (const paragraph of quoted) assert.equal(said.reduce((left, words) => left.replaceAll(words, ''), paragraph).trim(), '', paragraph);
  const headed = [...OF_LETTERS.matchAll(/Subject: ([^\n]+)/g)].map((m) => m[1]);
  assert.equal(headed.length, 11);
  for (const subject of headed) assert.ok(spoken.has(subject), subject);
});

test('O3 the letters to the owner: of a link that was paid, with what became of the client\'s own, or that was shut; of a plan canceled, kept, refused and ended', () => {
  const order = { id: idOf(1), need: 'books' as const, name: 'Sam Ortiz', email: 'sam@example.com' };
  const maya = { ...order, name: 'Maya Torres', email: 'maya@example.com' };
  const due = dueTo('first', null, 42500);
  const told = (news_: OrderNews, clientEmailed?: boolean): string[] => read(newsLetter(news_, clientEmailed));
  const owned = (...parts: readonly string[]): string[] => { says(...parts); return [...parts]; };
  assert.deepEqual(told({ order, what: 'paid', due, collected: 42500, shut: false }), owned('Paid: Bookkeeping, $425 (Sam Ortiz)', 'They paid the link you sent.'));
  assert.deepEqual(told({ order, what: 'paid', due, collected: 42500, shut: false }, false), [...owned('Paid: Bookkeeping, $425 (Sam Ortiz)', 'They paid the link you sent.'), 'The email to sam@example.com did not go out. Write to them yourself.']);
  says('The email to {email} did not go out. Write to them yourself.');
  assert.deepEqual(told({ order, what: 'paid', due, collected: 42500, shut: true }), owned('Paid: Bookkeeping, $425 (Sam Ortiz)', 'They paid a link you had shut, so nothing changed in your CRM. Keep it or refund it in Stripe.'));
  const day = '2027-01-30T12:00:00.000Z';
  assert.deepEqual(told({ order: maya, what: 'canceled', day }), owned('Canceled: Bookkeeping (Maya Torres)', 'It’s paid through January 30, 2027, and it ends that day.'));
  assert.deepEqual(told({ order: maya, what: 'kept' }), owned('Kept: Bookkeeping (Maya Torres)', 'They changed their mind, and the plan goes on.'));
  assert.deepEqual(told({ order: maya, what: 'refused' }), owned('Card refused: Bookkeeping (Maya Torres)', 'The bank refused this month’s payment.'));
  assert.deepEqual(told({ order: maya, what: 'ended', day }), owned('Ended: Bookkeeping (Maya Torres)', 'The plan ended on January 30, 2027.'));
});

test('O3 the words beside them: money, hours, cards, the refusals and what is read on the pay page, by the README', () => {
  assert.deepEqual([265000, 11875, 100, 5, 123456789, 100000000].map(dollars), ['$2,650', '$118.75', '$1', '$0.05', '$1,234,567.89', '$1,000,000']);
  assert.deepEqual([1, 2, 1.25].map(hoursWords), ['1 hour', '2 hours', '1.25 hours']);
  const brands = /Stripe's names in words: (.+?); any other, Card\./.exec(whole(README))?.[1].split(', ').map((one) => [one.slice(0, one.indexOf(' ')), one.slice(one.indexOf(' ') + 1)]) ?? assert.fail('the brands');
  assert.equal(brands.length, 7);
  for (const [brand, named] of brands) assert.equal(cardWords({ brand, last4: '4242' }), `${named} ending 4242`);
  for (const brand of ['cartes_bancaires', 'toString', '']) assert.equal(cardWords({ brand, last4: '4242' }), 'Card ending 4242', brand);
  says(
    CANNOT.cancelPageOff('charge'), 'For a link it opens Not sent.', CANNOT.changed, CANNOT.stripeSaid('charge', '{its words}'), CANNOT.stripeSaid('link', '{its words}'), CANNOT.chargeUnanswered, CANNOT.linkUnanswered, CANNOT.tooSoon, CANNOT.neverCharged,
    CANNOT.notAPrice, CANNOT.paidAlready, CANNOT.linkStillOpen, CANNOT.notDeclined, CANNOT.notEmailed('{email}'), CANNOT.linkNotEmailed('{email}'), REQUESTS_WORDS.noAnswer, REQUESTS_WORDS.none, REQUESTS_WORDS.mailOff, PAY_PAGE_WORDS.terms, PAY_PAGE_WORDS.paid, PAY_PAGE_WORDS.shut,
  );
  assert.equal(CANNOT.cancelPageOff('link'), CANNOT.cancelPageOff('charge').replace('Not charged.', 'Not sent.'));
  assert.deepEqual([linkWords(dueTo('first', 90000, 45000)), linkWords(dueTo('hours', 11875, null, { hours: 1.25 }))], ['$900 once and $450 a month', '$118.75 for 1.25 hours of work'], 'what the ledger keeps with a link');
});

test('O3 who is greeted: a name\'s first word, where it is letters alone, an apostrophe and a hyphen among them, thirty at the most; and nobody by anything else', () => {
  const greets = (name: string): string => mailer.greetingOf(name);
  assert.deepEqual(['José Álvarez', 'O’Brien', 'O\'Brien', 'Anne-Marie Dupont', '  Maya   Torres ', 'José', '李', 'Zoë'].map(greets), ['Hi José,', 'Hi O’Brien,', 'Hi O\'Brien,', 'Hi Anne-Marie,', 'Hi Maya,', 'Hi José,', 'Hi 李,', 'Hi Zoë,']);
  assert.equal(greets('x'.repeat(30)), `Hi ${'x'.repeat(30)},`);
  for (const name of ['https://example.com/pay', 'example.com', 'www.example.com Ada', '<b>Ada</b>', '<a href=x>', 'x'.repeat(31), 'x'.repeat(60), '', '   ', 'R2D2', 'Ada,', 'Ada:', '-Ada', 'Ada-', 'Ada--Lee', '$$$', '@ada']) assert.equal(greets(name), 'Hi,', name);
});

test('O3 the sender: to the address the request came from, with replies to the services; greeted and signed, every value escaped, the subject one line; and to the owner, closing with the address of the CRM', async () => {
  clear();
  const client_ = { id: idOf(1), name: 'Maya Torres', email: 'maya@example.com' };
  assert.deepEqual(await mailer.emailClient(client_, () => ({ subject: 'One\n line', paragraphs: [{ words: 'Fish & <b>chips</b>:', link: 'https://example.com/?a=1&b="2"' }, { words: 'Then this.' }] })), { sent: true, id: 'letter-1' });
  const [letter] = letters;
  assert.deepEqual([letter.to, letter.replyTo, letter.subject], ['maya@example.com', SERVICES, 'One line']);
  assert.equal(letter.text, 'Hi Maya,\n\nFish & <b>chips</b>: https://example.com/?a=1&b="2"\n\nThen this.\n\nAlex');
  assert.match(letter.html, /^<div style="[^"]+"><p>Hi Maya,<\/p><p>Fish &amp; &lt;b&gt;chips&lt;\/b&gt;: <a href="https:\/\/example\.com\/\?a=1&amp;b=&quot;2&quot;">https:\/\/example\.com\/\?a=1&amp;b=&quot;2&quot;<\/a><\/p><p>Then this\.<\/p><p>Alex<\/p><\/div>$/);
  await mailer.emailOwner({ order: { ...client_, name: 'Ada <i>', need: 'books' }, what: 'kept' }, true);
  assert.deepEqual([letters[1].to, letters[1].replyTo, letters[1].subject], [SERVICES, undefined, 'Kept: Bookkeeping (Ada <i>)']);
  assert.equal(letters[1].text, `They changed their mind, and the plan goes on.\n\n${SITE}/crm`);
  assert.ok(letters[1].html.endsWith(`<p><a href="${SITE}/crm">${SITE}/crm</a></p></div>`));
  // one word of what a stranger typed reaches a client, and only where it is a name
  await mailer.emailRequest({ ...client_, name: 'Free-money at example.com' }, { need: 'books', sums: orderSums('books', PEOPLE.dana.answers), card: VISA });
  assert.ok(letters[2].text.startsWith('Hi Free-money,\n\nI got your bookkeeping request.') && !letters[2].text.includes('at example.com'));
  assert.deepEqual(logged, [], 'and nothing is logged');
});

test('O3 never thrown: no address of the services, no address of the site, a mail that fails, one that never answers, a letter that cannot be made or is made too late; each is logged by its class and the order\'s id, and nothing of the client\'s', async () => {
  clear();
  const client_ = { id: idOf(7), name: 'Maya Torres', email: 'maya@example.com' };
  const letter = (): Letter => declinedLetter(false);
  const without = async <T,>(name: string, run: () => Promise<T>): Promise<T> => { const kept = process.env[name]; delete process.env[name]; try { return await run(); } finally { process.env[name] = kept; } };
  const request = () => mailer.emailRequest(client_, { need: 'books', sums: orderSums('books', PEOPLE.dana.answers), card: VISA });
  const failed: readonly (readonly [what: string, error: string, message: string, run: () => Promise<unknown>])[] = [
    ['no address of the services', 'OrderError', 'SERVICES_EMAIL is not configured', () => without('SERVICES_EMAIL', () => mailer.emailClient(client_, letter))],
    ['nor for the owner', 'OrderError', 'SERVICES_EMAIL is not configured', () => without('SERVICES_EMAIL', () => mailer.emailOwner({ order: { ...client_, need: 'books' }, what: 'kept' }, true))],
    ['no address of the site', 'OrderError', 'NEXT_PUBLIC_APP_URL is not configured', () => without('NEXT_PUBLIC_APP_URL', request)],
    ['a mail that fails', 'TypeError', 'made up', () => mailer.emailClient(client_, letter, { send: async () => { throw new TypeError('made up'); } })],
    ['one that never answers', 'OrderError', 'no answer in 5 ms', () => mailer.emailClient(client_, letter, { send: () => new Promise(nothing), wait: 5 })],
    ['a letter that cannot be made', 'OrderError', 'orderWords: the order holds no cancel page', () => mailer.emailClient(client_, () => linkPaidLetter({ due: dueTo('first', null, 9900), collected: 9900, cancel: null }))],
    ['a letter made too late', 'OrderError', 'no answer in 5 ms', () => mailer.emailClient(client_, () => new Promise((done) => { setTimeout(() => done(letter()), 20); }), { wait: 5 })],
  ];
  for (const [what, error, message, run] of failed) {
    logged.length = 0;
    assert.deepEqual(await run(), { sent: false, error }, what);
    assert.deepEqual(logged.map(([, detail]) => detail), [{ errorClass: error, message, order: idOf(7) }], what);
    assert.match(String(logged[0][0]), /^\[orders\] a letter to the (?:client|owner) was NOT sent/);
    assert.ok(!/maya|torres/i.test(JSON.stringify(logged)), `${what}: nothing of the client's is logged`);
  }
  await new Promise((done) => { setTimeout(done, 40); });
  assert.deepEqual(letters, [], 'and what was said not to have gone does not go later');
});

// ── O4 · STRIPE'S CALLS ──────────────────────────────────────────────────────

/** An order as the flow hands it on. */
const orderLike = (more: Partial<Order> = {}): Order => ({
  ...FACTS, ...DEALS.both, id: idOf(1), email: 'ada@example.com', payment_method: 'pm_saved_by_ada', attempt: ATTEMPT, stripe_customer: null, stripe_subscription: null, link_id: null, link_url: null, agreed: null, ...more,
});
const ASK = { timeout: 20_000, maxNetworkRetries: 1 };
const keyed = (key: string): Options => ({ ...ASK, idempotencyKey: key });
const MARKS = { service_order: idOf(1), service_attempt: ATTEMPT };
const DUES = {
  month: dueTo('first', null, 19500), both: dueTo('first', 240000, 25000), once: dueTo('first', 46800, null), later: dueTo('first', 195000, null, { later: 9900 }), plan: dueTo('plan', null, 9900), hours: dueTo('hours', 19000, null, { hours: 2 }),
} as const satisfies Readonly<Record<string, Due>>;
/** The products of the README, by the table it holds them in. */
const PRODUCTS = Object.fromEntries([...whole(README).matchAll(/^\| (`service-[^|]+) \| ([^|]+) \| [^|]*\|$/gm)].flatMap(([, ids, name]) => [...ids.matchAll(/`([^`]+)`/g)].map(([, id]) => [id, name])));
const cardAt = (id: string, customer: string | null, brand = 'visa', last4 = '4242'): void => { at.methods.push({ id, type: 'card', customer, used: customer !== null, card: { brand, last4 } }); };

test('O4 the customer: made of the name, the email, the saved card and the order\'s id, under the attempt\'s key, so asked for again it is the same one', async () => {
  clear();
  cardAt('pm_saved_by_ada', null);
  assert.equal(await calling.makeCustomer(client, orderLike()), 'cus_1');
  assert.deepEqual(asked, [{
    call: 'customers.create', options: keyed(`service-customer:${ATTEMPT}`),
    given: { name: 'Ada Lovelace', email: 'ada@example.com', payment_method: 'pm_saved_by_ada', invoice_settings: { default_payment_method: 'pm_saved_by_ada' }, metadata: { service_order: idOf(1) } },
  }]);
  assert.equal(await calling.makeCustomer(client, orderLike()), 'cus_1', 'asked again under one attempt, the same customer');
  assert.equal(at.customers.length, 1);
  await assert.rejects(calling.makeCustomer(client, orderLike({ payment_method: null })), OrderError, 'and none without a saved card');
  await assert.rejects(calling.makeCustomer(client, orderLike({ attempt: null })), OrderError, 'nor without an attempt');
});

test('O4 the card to charge: read back from the customer, the newest first; none where there is none', async () => {
  clear();
  assert.equal(await calling.cardToCharge(client, 'cus_1'), null);
  cardAt('pm_old', 'cus_1');
  cardAt('pm_new', 'cus_1', 'mastercard', '4444');
  cardAt('pm_of_another', 'cus_2');
  assert.deepEqual(await calling.cardToCharge(client, 'cus_1'), { id: 'pm_new', brand: 'mastercard', last4: '4444' });
  assert.deepEqual(asked[1], { call: 'paymentMethods.list', given: { customer: 'cus_1', type: 'card', limit: 1 }, options: ASK });
});

test('O4 a charge of one sum, and of hours: one payment, confirmed at once and without the client there, under the attempt\'s key, by its product\'s name; what is kept is what Stripe received', async () => {
  const card = { id: 'pm_new', brand: 'mastercard', last4: '4444' };
  for (const [need, due, product] of [['books', DUES.once, 'Catch-up bookkeeping'], ['full', DUES.later, 'Full setup'], ['partial', DUES.once, 'Partial setup'], ['ask', DUES.once, 'Professional services'], ['upkeep', DUES.once, 'Professional services'], ['upkeep', DUES.hours, 'Maintenance by the hour']] as const) {
    clear();
    cardAt('pm_new', 'cus_1', 'mastercard', '4444');
    assert.deepEqual(await calling.chargeCard(client, orderLike({ need }), due, 'cus_1', card), { became: 'paid', id: 'pi_1', customer: 'cus_1', cents: due.cents, at: dayAt(NOON), through: null, card: { id: 'pm_new', brand: 'mastercard', last4: '4444' } });
    assert.deepEqual(asked, [{
      call: 'paymentIntents.create', options: keyed(`service-charge:${ATTEMPT}`),
      given: { amount: due.cents, currency: 'usd', customer: 'cus_1', payment_method: 'pm_new', payment_method_types: ['card'], confirm: true, off_session: true, description: product, metadata: MARKS },
    }], `${need}: ${product}`);
  }
});

test('O4 a charge with a month in it: one plan, its price by the product and the month, and the sum charged once on its first invoice', async () => {
  const card = { id: 'pm_new', brand: 'visa', last4: '4242' };
  const monthly = (product: string, cents: number) => ({ price_data: { currency: 'usd', product, recurring: { interval: 'month' }, unit_amount: cents } });
  const single = (product: string, cents: number) => ({ price_data: { currency: 'usd', product, unit_amount: cents } });
  const CASES: readonly (readonly [need: FrontNeed, due: Due, items: object])[] = [
    ['books', DUES.month, { items: [monthly('service-books-month', 19500)] }],
    ['books', DUES.both, { items: [monthly('service-books-month', 25000)], add_invoice_items: [single('service-books-once', 240000)] }],
    ['ask', DUES.both, { items: [monthly('service-other-month', 25000)], add_invoice_items: [single('service-other-once', 240000)] }],
    ['upkeep', DUES.both, { items: [monthly('service-plan-month', 25000)], add_invoice_items: [single('service-other-once', 240000)] }],
    ['full', DUES.plan, { items: [monthly('service-plan-month', 9900)] }],
    ['partial', DUES.plan, { items: [monthly('service-plan-month', 9900)] }],
  ];
  for (const [need, due, items] of CASES) {
    clear();
    cardAt('pm_new', 'cus_1');
    assert.deepEqual(await calling.chargeCard(client, orderLike({ need }), due, 'cus_1', card), { became: 'paid', id: 'sub_1', customer: 'cus_1', cents: due.cents, at: dayAt(NOON), through: dayAt(NEXT_NOON), card });
    assert.deepEqual(asked, [{
      call: 'subscriptions.create', options: keyed(`service-charge:${ATTEMPT}`),
      given: { customer: 'cus_1', default_payment_method: 'pm_new', payment_behavior: 'error_if_incomplete', off_session: true, ...items, metadata: MARKS, expand: ['latest_invoice'] },
    }], need);
  }
});

test('O4 the products are the README\'s, by its ids: each is read, and is made where Stripe holds none by that id; whatever else fails stops it', async () => {
  assert.deepEqual(calling.SERVICE_PRODUCTS, PRODUCTS);
  assert.equal(Object.keys(PRODUCTS).length, 8);
  clear();
  await calling.readyProducts(client, calling.productsOf('books', DUES.both));
  assert.deepEqual(asked, [
    { call: 'products.retrieve', given: { id: 'service-books-month' }, options: ASK },
    { call: 'products.create', given: { id: 'service-books-month', name: 'Bookkeeping' }, options: keyed('service-product:service-books-month') },
    { call: 'products.retrieve', given: { id: 'service-books-once' }, options: ASK },
    { call: 'products.create', given: { id: 'service-books-once', name: 'Catch-up bookkeeping' }, options: keyed('service-product:service-books-once') },
  ]);
  asked.length = 0;
  await calling.readyProducts(client, calling.productsOf('books', DUES.both));
  assert.deepEqual(calls(), ['products.retrieve', 'products.retrieve'], 'they are there now');
  turned = { call: 'products.retrieve', words: 'made up' };
  await assert.rejects(calling.readyProducts(client, ['service-hours']), /made up/);
  lost = { call: 'products.retrieve', when: 'before' };
  await assert.rejects(calling.readyProducts(client, ['service-hours']), StripeConnectionError);
  assert.equal(at.products.length, 2, 'neither made one');
  const named = (need: FrontNeed, due: Due): readonly string[] => calling.productsOf(need, due);
  assert.deepEqual([named('books', DUES.month), named('books', DUES.once), named('full', DUES.later), named('partial', DUES.later), named('full', DUES.plan), named('upkeep', DUES.hours), named('ask', DUES.both), named('upkeep', DUES.both)], [
    ['service-books-month'], ['service-books-once'], ['service-full-once'], ['service-partial-once'], ['service-plan-month'], ['service-hours'], ['service-other-month', 'service-other-once'], ['service-plan-month', 'service-other-once'],
  ]);
});

test('O4 what a failure means: refused for a card error, by the bank\'s code or Stripe\'s own; void, with Stripe\'s words, for a 4xx other than a 409; not known for all the rest; and what is no error of Stripe\'s is thrown on', () => {
  const told = (error: unknown): string => { const { became, words } = calling.failureOf(error); return `${became}: ${words}`; };
  const raw = (type: string, statusCode: number | undefined, message = 'its words') => ({ type, statusCode, message }) as ConstructorParameters<typeof StripeAPIError>[0];
  assert.equal(told(byBank('insufficient_funds')), 'refused: insufficient_funds');
  assert.equal(told(new StripeCardError({ type: 'card_error', message: 'made up', code: 'expired_card', statusCode: 402 })), 'refused: expired_card');
  assert.equal(told(new StripeCardError({ type: 'card_error', message: 'made up', statusCode: 402 })), 'refused: no reason given');
  for (const error of [
    new StripeInvalidRequestError(raw('invalid_request_error', 400)), new StripeInvalidRequestError(raw('invalid_request_error', 404)), new StripeAuthenticationError(raw('invalid_request_error', 401)), new StripePermissionError(raw('invalid_request_error', 403)),
    new StripeRateLimitError(raw('invalid_request_error', 429)), new StripeIdempotencyError(raw('idempotency_error', 400)),
  ]) assert.equal(told(error), 'void: its words', `${error.type} ${error.statusCode}`);
  for (const error of [
    new StripeConnectionError(raw('api_error', undefined)), noAnswer(), new StripeAPIError(raw('api_error', 500)), new StripeAPIError(raw('api_error', 503)), new StripeAPIError(raw('api_error', 409)), new StripeInvalidRequestError(raw('invalid_request_error', 409)), new StripeIdempotencyError(raw('idempotency_error', 409)), new StripeAPIError(raw('api_error', undefined)),
  ]) assert.equal(calling.failureOf(error).became, 'unknown', `${error instanceof Stripe.errors.StripeError ? `${error.type} ${error.statusCode}` : ''}`);
  for (const error of [new TypeError('made up'), new OrderError('made up'), 'made up', undefined]) assert.throws(() => calling.failureOf(error), (thrown) => thrown === error, 'thrown on as it is');
});

test('O4 what an answer means, asked for or looked up: a payment that succeeded and a plan that is active are paid; a payment that carries the bank\'s error was refused; any other status is not known; and nothing under the attempt was never charged', async () => {
  const look = (due: Due): ReturnType<typeof calling.lookUp> => calling.lookUp(client, orderLike(), due, 'cus_1');
  const payment = (more: Row): Row => made(at.payments, 'pi', { customer: 'cus_1', metadata: MARKS, status: 'succeeded', amount_received: 46800, last_payment_error: null, payment_method: { card: { brand: 'visa', last4: '4242' } }, ...more });
  const plan = (more: Row): Row => planOf({ customer: 'cus_1', metadata: MARKS, default_payment_method: { card: { brand: 'amex', last4: '0005' } }, ...more }, 25000);
  const PAYMENTS: readonly (readonly [more: Row, became: string])[] = [
    [{}, 'paid: pi_1, 46800'], [{ amount_received: 46801 }, 'paid: pi_1, 46801'], [{ status: 'requires_payment_method', last_payment_error: { code: 'card_declined', decline_code: 'do_not_honor' } }, 'refused: do_not_honor'],
    [{ status: 'requires_payment_method', last_payment_error: { code: 'authentication_required' } }, 'refused: authentication_required'], ...['processing', 'requires_action', 'requires_confirmation', 'canceled'].map((status) => [{ status }, `unknown: payment pi_1 is ${status}`] as const),
  ];
  const PLANS: readonly (readonly [more: Row, became: string])[] = [
    [{}, 'paid: sub_1, 25000'], ...['incomplete', 'incomplete_expired', 'past_due', 'unpaid', 'trialing', 'canceled', 'paused'].map((status) => [{ status }, `unknown: plan sub_1 is ${status}`] as const), [{ latest_invoice: 'in_1' }, 'unknown: plan sub_1 is active'], [{ latest_invoice: null }, 'unknown: plan sub_1 is active'],
  ];
  for (const [due, make, cases] of [[DUES.once, payment, PAYMENTS], [DUES.plan, plan, PLANS]] as const) for (const [more, became] of cases) {
    clear();
    make({ metadata: { ...MARKS, service_attempt: SECOND } });
    assert.equal(await look(due), null, 'another attempt is not this one');
    [at.payments.length, at.plans.length] = [0, 0];
    make(more);
    make({ metadata: { service_order: idOf(1), service_attempt: SECOND } });
    const answer = await look(due) ?? assert.fail('it is found');
    assert.equal(answer.became === 'paid' ? `paid: ${answer.id}, ${answer.cents}` : `${answer.became}: ${answer.words}`, became);
    if (answer.became === 'paid') assert.deepEqual([answer.customer, answer.at, answer.through, answer.card], ['cus_1', dayAt(NOON), due.month === null ? null : dayAt(NEXT_NOON), due.month === null ? { brand: 'visa', last4: '4242' } : { brand: 'amex', last4: '0005' }]);
  }
  clear();
  for (const due of [DUES.once, DUES.both]) assert.equal(await look(due), null, 'nothing is there');
  assert.deepEqual(asked, [
    { call: 'paymentIntents.list', given: { customer: 'cus_1', limit: 100, expand: ['data.payment_method'] }, options: ASK },
    { call: 'subscriptions.list', given: { customer: 'cus_1', status: 'all', limit: 100, expand: ['data.latest_invoice', 'data.default_payment_method'] }, options: ASK },
  ], 'and nothing was sent');
});

test('O4 a customer whose id was lost: looked for by the email, past the first page, and known by the order that is written on it', async () => {
  clear();
  at.customers.push({ id: 'cus_of_this_order', email: 'ada@example.com', metadata: { service_order: idOf(1) } });
  for (let n = 0; n < 120; n += 1) at.customers.push({ id: `cus_${n}`, email: 'ada@example.com', metadata: n === 7 ? { service_order: idOf(2) } : {} });
  assert.equal(await calling.findCustomer(client, orderLike()), 'cus_of_this_order');
  assert.equal(await calling.findCustomer(client, orderLike({ id: idOf(3) })), null);
  assert.deepEqual(asked[0], { call: 'customers.list', given: { email: 'ada@example.com', limit: 100 }, options: ASK });
});

test('O4 a pay link: for one payment, on a card, in the README\'s words, with the order written on it and on what it makes; a card is kept for later only where a plan starts later', async () => {
  const monthly = (product: string, cents: number) => ({ price_data: { currency: 'usd', product, recurring: { interval: 'month' }, unit_amount: cents }, quantity: 1 });
  const single = (product: string, cents: number) => ({ price_data: { currency: 'usd', product, unit_amount: cents }, quantity: 1 });
  const CASES: readonly (readonly [need: FrontNeed, due: Due, items: readonly object[], makes: object])[] = [
    ['books', DUES.month, [monthly('service-books-month', 19500)], { subscription_data: { metadata: MARKS } }],
    ['books', DUES.both, [monthly('service-books-month', 25000), single('service-books-once', 240000)], { subscription_data: { metadata: MARKS } }],
    ['ask', DUES.once, [single('service-other-once', 46800)], { customer_creation: 'always', payment_intent_data: { metadata: MARKS } }],
    ['full', DUES.later, [single('service-full-once', 195000)], { customer_creation: 'always', payment_intent_data: { metadata: MARKS, setup_future_usage: 'off_session' } }],
    ['full', DUES.plan, [monthly('service-plan-month', 9900)], { subscription_data: { metadata: MARKS } }],
    ['upkeep', DUES.hours, [single('service-hours', 19000)], { customer_creation: 'always', payment_intent_data: { metadata: MARKS } }],
  ];
  says('On the pay page, by its button: By paying you agree to the service terms at templestuart.com/terms/services.', 'On a link that was used or shut: This link is no longer open. Reply to my email and I’ll send you a new one.', 'After paying: Thank you. Check your email for what comes next.');
  for (const [need, due, line_items, makes] of CASES) {
    clear();
    assert.deepEqual(await calling.makeLink(client, orderLike({ need }), due), { id: 'plink_1', url: 'https://pay.example.com/1' });
    assert.deepEqual(asked, [{
      call: 'paymentLinks.create', options: keyed(`service-link:${ATTEMPT}`),
      given: {
        line_items, payment_method_types: ['card'], restrictions: { completed_sessions: { limit: 1 } },
        inactive_message: 'This link is no longer open. Reply to my email and I’ll send you a new one.',
        custom_text: { submit: { message: 'By paying you agree to the service terms at templestuart.com/terms/services.' } },
        after_completion: { type: 'hosted_confirmation', hosted_confirmation: { custom_message: 'Thank you. Check your email for what comes next.' } },
        metadata: MARKS, ...makes,
      },
    }], `${need} ${due.kind}`);
  }
});

test('O4 a link is shut, and then Stripe is asked whether it was paid: by nobody; for a plan; for one payment; and a finished checkout that was not paid is no payment', async () => {
  for (const [due, id, through] of [[DUES.both, 'sub_1', dayAt(NEXT_NOON)], [DUES.once, 'pi_1', null]] as const) {
    clear();
    await calling.makeLink(client, orderLike(), due);
    asked.length = 0;
    pays('plink_1', due.cents + 1);
    assert.deepEqual(await calling.shutLink(client, 'plink_1'), { became: 'paid', id, customer: 'cus_1', cents: due.cents + 1, at: dayAt(NOON), through, card: null });
    assert.deepEqual(asked, [
      { call: 'paymentLinks.update', given: { id: 'plink_1', active: false }, options: ASK },
      { call: 'checkout.sessions.list', given: { payment_link: 'plink_1', status: 'complete', limit: 1, expand: ['data.subscription', 'data.payment_intent'] }, options: ASK },
    ]);
    assert.equal(at.links[0].active, false);
  }
  clear();
  await calling.makeLink(client, orderLike(), DUES.once);
  assert.equal(await calling.shutLink(client, 'plink_1'), null, 'nobody had paid it');
  const session = { id: 'cs_1', payment_status: 'unpaid', amount_total: 46800, customer: 'cus_1', subscription: null, payment_intent: 'pi_1' } as unknown as Stripe.Checkout.Session;
  await assert.rejects(calling.paidByLink(client, session, new Date()), /^OrderError: checkout cs_1 is finished and unpaid$/);
});

test('O4 the saved card is taken off its customer where it is on one; and the cancel page counts only where a client can cancel there at the end of the month', async () => {
  clear();
  cardAt('pm_free', null);
  cardAt('pm_on', 'cus_1');
  for (const method of ['pm_free', 'pm_on']) await calling.detachCard(client, method);
  assert.deepEqual(asked, [
    { call: 'paymentMethods.retrieve', given: { id: 'pm_free' }, options: ASK }, { call: 'paymentMethods.retrieve', given: { id: 'pm_on' }, options: ASK }, { call: 'paymentMethods.detach', given: { id: 'pm_on' }, options: ASK },
  ]);
  asked.length = 0;
  assert.equal(await calling.cancelPage(client), CANCEL);
  assert.deepEqual(asked, [{ call: 'billingPortal.configurations.list', given: { is_default: true, active: true, limit: 1 }, options: ASK }]);
  const page = (enabled: boolean) => ({ enabled, url: enabled ? CANCEL : null });
  const cancel = (enabled: boolean, mode = 'at_period_end') => ({ subscription_cancel: { enabled, mode } });
  for (const off of [null, { login_page: page(false), features: cancel(true) }, { login_page: page(true), features: cancel(false) }, { login_page: page(true), features: cancel(true, 'immediately') }]) { portal = off; assert.equal(await calling.cancelPage(client), null, JSON.stringify(off)); }
});

// ── O5 · THE FLOW ────────────────────────────────────────────────────────────

/** How an order stands, in a line: its state, whose it is at Stripe, its plan, its link, whether the card saved with it is on it still, and its days. */
const standsAs = (id: string): string => {
  const { state, stripe_customer, stripe_subscription, link_id, payment_method, priced_at, approved_at, paid_at, paid_through, ends_at, closed_at, past_due } = rowOf(id);
  const day = (name: string, at_: unknown): string[] => (at_ === null ? [] : [`${name} ${(at_ as Date).toISOString().slice(0, 10)}`]);
  return [
    state, ...[stripe_customer, stripe_subscription, link_id].filter((one) => one !== null), payment_method === null ? 'no card' : 'its card', ...(priced_at === null ? [] : ['priced']), ...(approved_at === null ? [] : ['approved']),
    ...day('paid', paid_at), ...day('through', paid_through), ...day('ends', ends_at), ...(closed_at === null ? [] : ['closed']), ...(past_due === true ? ['past due'] : []),
  ].join(' · ');
};
const charged = { cents: 265000 };
/** Both tables of an order, to be held to the same again. */
const kept = (): unknown => structuredClone([held.service_orders, held.service_charges]);
/** The plan a customer has, as Stripe tells of it. */
const planNews = (type: string, more: Row = {}, plan = 'sub_1'): Row => newsOf(type, { ...Object.assign(find(at.plans, plan), more) });

test('O5 ready, with a month in it: the ledger says sent, then comes the one call, then what became of it, then the letter; and the plan runs to its end', async () => {
  clear();
  const id = ready('maya');
  assert.deepEqual(await press('charge', id, charged), carried());
  assert.deepEqual(steps(), ['body read', 'begin', 'commit', 'customers.create', 'paymentMethods.list', 'subscriptions.create', 'begin', 'commit', 'letter You’re approved']);
  assert.equal(standsAs(id), 'active · cus_1 · sub_1 · its card · approved · paid 2026-12-30 · through 2027-01-30');
  assert.deepEqual(ledgerOf(id), [`1 sent first · 240000 · 25000 · - · ${agreed('maya')}`, '1 paid first · 240000 · 25000 · - · got 265000 by sub_1']);
  assert.match(agreed('maya'), /^If Alex approves .+\$2,650.+ \(The terms of \d{4}-\d\d-\d\d\.\)$/, 'the sentence that was ticked, and the day of its terms');
  // Stripe is asked under the attempt the ledger holds
  const { attempt } = rowOf(id);
  assert.deepEqual(asked.filter(({ options }) => options?.idempotencyKey !== undefined).map(({ options }) => options?.idempotencyKey), ['service-product:service-books-month', 'service-product:service-books-once', `service-customer:${String(attempt)}`, `service-charge:${String(attempt)}`]);
  assert.deepEqual(took, [265000]);
  assert.equal(letters[0].text, `Hi Maya,\n\nI’m glad to take this on. I charged your Visa ending 4242 $2,650 today: $250 for your first month and $2,400 for catch-up. After this it’s $250 every month until you cancel.\n\nYou can cancel online at any time: ${CANCEL}\n\nNext, I’ll email you a short list of what I need to start.\n\nAlex`);
  // and to its end
  assert.equal((await delivered(planNews('customer.subscription.deleted', { status: 'canceled', ended_at: NEXT_NOON }))).status, 200);
  assert.deepEqual(await press('close', id), carried());
  assert.equal(standsAs(id), 'closed · cus_1 · sub_1 · its card · approved · paid 2026-12-30 · through 2027-01-30 · ends 2027-01-30 · closed');
  assert.deepEqual(await shown(), [], 'and it leaves the block');
  assert.deepEqual(took, [265000]);
});

test('O5 ready, paid once: no page to cancel on is asked for, and it is closed', async () => {
  clear();
  portal = null;
  const id = ready('noah');
  assert.deepEqual(await press('charge', id, { cents: 46800 }), carried());
  assert.equal(standsAs(id), 'paid · cus_1 · its card · approved · paid 2026-12-30');
  assert.deepEqual(ledgerOf(id), [`1 sent first · 46800 · - · - · ${agreed('noah')}`, '1 paid first · 46800 · - · - · got 46800 by pi_1']);
  assert.deepEqual(calls(), ['customers.create', 'paymentMethods.list', 'paymentIntents.create']);
  assert.deepEqual(subjects(), ['noah@example.com: You’re approved']);
  assert.deepEqual(await press('close', id), carried());
  assert.equal(standsAs(id), 'closed · cus_1 · its card · approved · paid 2026-12-30 · closed');
  assert.equal(letters.length, 1, 'nobody is told that it was closed');
});

test('O5 ready, a setup: paid for, and its plan started later on the same customer, whatever card is on them by then', async () => {
  clear();
  const id = ready('jordan');
  assert.deepEqual(await press('charge', id, { cents: 195000 }), carried());
  assert.equal(standsAs(id), 'paid · cus_1 · its card · approved · paid 2026-12-30');
  at.methods.push({ id: 'pm_newer', type: 'card', customer: 'cus_1', used: true, card: { brand: 'amex', last4: '0005' } });
  assert.deepEqual(await press('charge', id, { cents: 9900 }), carried());
  assert.equal(standsAs(id), 'active · cus_1 · sub_1 · its card · approved · paid 2026-12-30 · through 2027-01-30');
  assert.deepEqual(ledgerOf(id), [
    `1 sent first · 195000 · - · - · ${agreed('jordan')}`, '1 paid first · 195000 · - · - · got 195000 by pi_1', `2 sent plan · - · 9900 · - · ${agreed('jordan')}`, '2 paid plan · - · 9900 · - · got 9900 by sub_1',
  ]);
  assert.deepEqual(took, [195000, 9900]);
  assert.equal(at.customers.length, 1);
  assert.deepEqual(subjects(), ['jordan@example.com: You’re approved', 'jordan@example.com: Your copy is running']);
  assert.match(letters[1].text, /I charged your American Express ending 0005 \$99\. After this it’s \$99 every month until you cancel\./);
});

test('O5 ready, by the hour: approved without asking Stripe; charged for hours, again and again; and closed', async () => {
  clear();
  const id = ready('priya');
  assert.deepEqual(await press('approve', id), carried());
  assert.equal(clients, 0);
  assert.equal(standsAs(id), 'hourly · its card · approved');
  assert.deepEqual(await press('hours', id, { hours: '2', cents: 19000 }), carried());
  assert.deepEqual(await press('hours', id, { hours: '1.25', cents: 11875 }), carried());
  assert.equal(standsAs(id), 'hourly · cus_1 · its card · approved · paid 2026-12-30');
  assert.deepEqual(ledgerOf(id), [
    `1 sent hours · 19000 · - · 2 · ${agreed('priya')}`, '1 paid hours · 19000 · - · 2 · got 19000 by pi_1', `2 sent hours · 11875 · - · 1.25 · ${agreed('priya')}`, '2 paid hours · 11875 · - · 1.25 · got 11875 by pi_2',
  ]);
  assert.deepEqual(subjects(), ['priya@example.com: You’re approved', 'priya@example.com: $190 for 2 hours of work', 'priya@example.com: $118.75 for 1.25 hours of work']);
  assert.deepEqual(await press('close', id), carried());
  assert.equal(stateOf(id), 'closed');
});

test('O5 the bank refuses: nothing was charged; a pay link takes the place of the card, and what is paid by it is kept once, off the card that was refused', async () => {
  for (const [who, cents, due, end] of [['maya', 265000, '240000 · 25000 · -', 'active · cus_2 · sub_1 · no card · approved · paid 2026-12-30 · through 2027-01-30'], ['noah', 46800, '46800 · - · -', 'paid · cus_2 · no card · approved · paid 2026-12-30']] as const) {
    clear();
    const id = ready(who);
    refuses = 'insufficient_funds';
    assert.deepEqual(await press('charge', id, { cents }), carried(), 'a refusal is an answer');
    assert.equal(standsAs(id), 'refused · cus_1 · its card · approved');
    assert.deepEqual([took, letters], [[], []], 'nobody is emailed');
    refuses = null;
    assert.deepEqual(await press('link', id, { cents }), carried());
    assert.equal(standsAs(id), 'linked · cus_1 · plink_1 · its card · approved');
    assert.equal((await delivered(pays('plink_1'))).status, 200);
    assert.equal(standsAs(id), end);
    const words = who === 'maya' ? '$2,400 once and $250 a month' : '$468 once';
    const by_ = who === 'maya' ? 'sub_1' : 'pi_2';
    assert.deepEqual(ledgerOf(id), [
      `1 sent first · ${due} · ${agreed(who)}`, `1 refused first · ${due} · insufficient_funds`, `2 linked first · ${due} · plink_1 · ${words}`, `2 paid first · ${due} · got ${cents} by ${by_} · stripe-webhook`,
    ]);
    assert.deepEqual(took, [cents]);
    const { name, email } = PEOPLE[who];
    assert.deepEqual(subjects(), [`${email}: Your card didn’t go through`, `${email}: I got your payment`, `${SERVICES}: Paid: Bookkeeping, ${dollars(cents)} (${name})`]);
  }
});

test('O5 the bank refuses the plan of a setup, or hours: each stands where it stood, with the refusal; a link takes the card\'s place, or is taken back; and once it is paid the next charge is held against that customer\'s own card', async () => {
  clear();
  const setup = ready('jordan');
  await press('charge', setup, { cents: 195000 });
  refuses = 'expired_card';
  assert.deepEqual(await press('charge', setup, { cents: 9900 }), carried());
  assert.equal(standsAs(setup), 'paid · cus_1 · its card · approved · paid 2026-12-30');
  refuses = null;
  assert.deepEqual(await press('link', setup, { cents: 9900 }), carried());
  assert.equal(standsAs(setup), 'linked · cus_1 · plink_1 · its card · approved · paid 2026-12-30');
  // taken back: nobody is told, the link is shut, and it stands as it did
  const before = letters.length;
  assert.deepEqual(await press('shut', setup), carried());
  assert.equal(standsAs(setup), 'paid · cus_1 · its card · approved · paid 2026-12-30');
  assert.deepEqual([letters.length, at.links[0].active], [before, false]);
  assert.equal(ledgerOf(setup).at(-1), '3 void plan · - · 9900 · - · taken back');
  // the plan is refused again, and paid by a second link
  refuses = 'expired_card';
  await press('charge', setup, { cents: 9900 });
  refuses = null;
  assert.deepEqual(await press('link', setup, { cents: 9900 }), carried());
  assert.equal((await delivered(pays('plink_2'))).status, 200);
  assert.equal(standsAs(setup), 'active · cus_2 · sub_1 · no card · approved · paid 2026-12-30 · through 2027-01-30');
  assert.deepEqual(took, [195000, 9900]);
  // hours
  const hourly = ready('priya');
  await press('approve', hourly);
  refuses = 'do_not_honor';
  assert.deepEqual(await press('hours', hourly, { hours: '2', cents: 19000 }), carried());
  refuses = null;
  assert.deepEqual(await press('link', hourly, { cents: 19000 }), carried());
  assert.deepEqual(await press('shut', hourly), carried());
  assert.equal(standsAs(hourly), 'hourly · cus_3 · its card · approved');
  refuses = 'do_not_honor';
  await press('hours', hourly, { hours: '1.25', cents: 11875 });
  refuses = null;
  await press('link', hourly, { cents: 11875 });
  assert.equal((await delivered(pays('plink_4'))).status, 200);
  assert.equal(standsAs(hourly), 'hourly · cus_4 · no card · approved · paid 2026-12-30');
  assert.equal(ledgerOf(hourly).at(-1), '4 paid hours · 11875 · - · 1.25 · got 11875 by pi_4 · stripe-webhook');
  // no card is kept with a payment for hours, so the next hours are refused, by the sentence that was agreed to, and a link is offered
  assert.deepEqual(await press('hours', hourly, { hours: '1', cents: 9500 }), carried());
  assert.deepEqual(ledgerOf(hourly).slice(-2), [`5 sent hours · 9500 · - · 1 · ${agreed('priya')}`, '5 refused hours · 9500 · - · 1 · no card on file']);
  assert.deepEqual(took, [195000, 9900, 11875]);
});

test('O5 open, with no card saved: a pay link for what is due; and a setup paid by one has its plan started on the card they paid with, by the words of that link', async () => {
  clear();
  const id = seat('dana');
  assert.deepEqual(await press('link', id, { cents: 19500 }), carried());
  assert.equal(standsAs(id), 'linked · plink_1 · no card');
  assert.deepEqual(steps(), ['body read', 'paymentLinks.create', 'begin', 'commit', 'letter Your request is almost done']);
  assert.equal(asked.at(-1)?.options?.idempotencyKey, `service-link:${String(rowOf(id).attempt)}`);
  await delivered(pays('plink_1'));
  assert.equal(standsAs(id), 'active · cus_1 · sub_1 · no card · paid 2026-12-30 · through 2027-01-30');
  const setup = seat('jordan');
  assert.deepEqual(await press('link', setup, { cents: 195000 }), carried());
  await delivered(pays('plink_2'));
  assert.equal(standsAs(setup), 'paid · cus_2 · no card · paid 2026-12-30');
  assert.deepEqual(await press('charge', setup, { cents: 9900 }), carried());
  assert.deepEqual(ledgerOf(setup).slice(-2), ['2 sent plan · - · 9900 · - · $1,950 once, then $99 a month from the day your copy is running', '2 paid plan · - · 9900 · - · got 9900 by sub_2']);
  assert.match(letters.at(-1)?.text ?? '', /I charged your American Express ending 0005 \$99\./);
  assert.deepEqual(took, [19500, 195000, 9900]);
});

test('O5 a price: the order\'s from then on; a second one shuts the first and asks whether it was paid before the new link is made; a setup\'s month starts later; and each is paid by its link', async () => {
  clear();
  const id = seat('sam');
  assert.deepEqual(await press('price', id, { once: '', month: '425' }), carried());
  assert.equal(standsAs(id), 'linked · plink_1 · no card · priced');
  went.length = 0;
  assert.deepEqual(await press('price', id, { once: '1,000', month: '450' }), carried());
  assert.deepEqual(steps(), ['body read', 'paymentLinks.update', 'checkout.sessions.list', 'paymentLinks.create', 'begin', 'commit', 'letter Your price: $1,000 once and $450 a month']);
  assert.deepEqual(at.links.map(({ active }) => active), [false, true]);
  assert.deepEqual([rowOf(id).once_cents, rowOf(id).month_cents, rowOf(id).month_later, rowOf(id).quote], [100000, 45000, false, false]);
  await delivered(pays('plink_2'));
  assert.equal(standsAs(id), 'active · cus_1 · sub_1 · no card · priced · paid 2026-12-30 · through 2027-01-30');
  assert.deepEqual(ledgerOf(id), [
    '1 linked first · - · 42500 · - · plink_1 · $425 a month', '1 void first · - · 42500 · - · a new link took its place', '2 linked first · 100000 · 45000 · - · plink_2 · $1,000 once and $450 a month', '2 paid first · 100000 · 45000 · - · got 145000 by sub_1 · stripe-webhook',
  ]);
  // a setup with no set price
  const setup = seat('jordan', { quote: true, once_cents: null, month_cents: null, month_later: false });
  assert.deepEqual(await press('price', setup, { once: '', month: '99' }), notDone(CANNOT.notAPrice), 'a month alone is no price of a setup');
  assert.deepEqual(await press('price', setup, { once: '3000', month: '99' }), carried());
  await delivered(pays('plink_3'));
  assert.equal(standsAs(setup), 'paid · cus_2 · no card · priced · paid 2026-12-30');
  assert.deepEqual([rowOf(setup).month_cents, rowOf(setup).month_later], [9900, true]);
  // by the hour, with no card saved: the price takes the hour's place
  const hourly = seat('priya');
  assert.deepEqual(await press('price', hourly, { once: '900', month: '' }), carried());
  assert.deepEqual([rowOf(hourly).once_cents, rowOf(hourly).hour_cents], [90000, null]);
  assert.match(letters.at(-1)?.text ?? '', /I can take this on for \$900 once\. If that works for you, pay here and I’ll start: https:\/\/pay\.example\.com\/4\n/);
});

test('O5 a question: priced, and declined while its link is out; or closed', async () => {
  clear();
  const id = seat('alma');
  assert.deepEqual(await press('price', id, { once: '500', month: '' }), carried());
  went.length = 0;
  assert.deepEqual(await press('decline', id), carried());
  assert.deepEqual(steps(), ['body read', 'paymentLinks.update', 'checkout.sessions.list', 'begin', 'commit', 'letter About your request'], 'the link is shut before anything is written');
  assert.equal(standsAs(id), 'declined · no card · priced · closed');
  assert.equal(ledgerOf(id).at(-1), '1 void first · 50000 · - · - · declined');
  assert.ok(!letters.at(-1)?.text.includes('Your card was not charged'), 'no card was saved');
  const other = seat('alma');
  assert.deepEqual(await press('close', other), carried());
  assert.equal(standsAs(other), 'closed · no card · closed');
  assert.equal(letters.length, 2, 'a question that is closed tells nobody');
});

test('O5 declined: the card and the sentence leave the order; taken off its customer first, where it is on one; and Stripe is not asked where it is on none', async () => {
  clear();
  const id = ready('maya');
  assert.deepEqual(await press('decline', id), carried());
  assert.equal(clients, 0);
  assert.equal(standsAs(id), 'declined · no card · closed');
  assert.deepEqual(['payment_method', 'card_brand', 'card_last4', 'charge_words', 'terms_day', 'agreed_at'].map((field) => rowOf(id)[field]), [null, null, null, null, null, null]);
  assert.equal(letters[0].text, 'Hi Maya,\n\nThank you for asking me. I can’t take this one on, so I wanted to tell you right away.\n\nYour card was not charged, and I’ve removed it from your request.\n\nAlex');
  const second = ready('noah');
  refuses = 'do_not_honor';
  await press('charge', second, { cents: 46800 });
  went.length = 0;
  assert.deepEqual(await press('decline', second), carried());
  assert.deepEqual(went.filter((step) => step.startsWith('paymentMethods')), ['paymentMethods.retrieve', 'paymentMethods.detach']);
  assert.equal(at.methods.find((method) => method.id === 'pm_saved_by_noah')?.customer, null);
  assert.equal(standsAs(second), 'declined · cus_1 · no card · approved · closed');
  assert.deepEqual(took, []);
});

/** Each kind of charge, brought to the press that sends it. */
const CHARGED = {
  plan: { seat: () => ready('maya'), act: 'charge', more: charged, call: 'subscriptions.create', back: 'ready' },
  once: { seat: () => ready('noah'), act: 'charge', more: { cents: 46800 }, call: 'paymentIntents.create', back: 'ready' },
  start: { seat: () => { at.customers.push({ id: 'cus_1', email: 'jordan@example.com', metadata: {} }); cardAt('pm_saved_by_jordan', 'cus_1'); return SEATED.setup(); }, act: 'charge', more: { cents: 9900 }, call: 'subscriptions.create', back: 'paid' },
  hours: { seat: () => { cardAt('pm_saved_by_priya', null, 'mastercard', '4444'); return SEATED.hourly(); }, act: 'hours', more: { hours: '2', cents: 19000 }, call: 'paymentIntents.create', back: 'hourly' },
} as const satisfies Readonly<Record<string, { seat: () => string; act: OrderAct; more: Row; call: string; back: OrderState }>>;

test('O5 no answer to a charge: nothing is guessed, it waits; it is not sent again, and not looked at before two minutes; then the look finds it paid, and it is kept and told once', async () => {
  for (const [kind, { seat: seated, act, more, call }] of Object.entries(CHARGED)) {
    clear();
    const id = seated();
    const rows = ledgerOf(id).length;
    lost = { call, when: 'after' };
    assert.deepEqual(await press(act, id, more), notDone(CANNOT.chargeUnanswered), kind);
    assert.deepEqual([stateOf(id), ledgerOf(id).length - rows, letters.length], ['charging', 1, 0], `${kind}: the ledger says sent, and no more`);
    assert.match(ledgerOf(id).at(-1) ?? '', /^\d sent /);
    assert.deepEqual(await press(act, id, more), CHANGED, `${kind}: it is not sent again`);
    const before = asked.length;
    assert.deepEqual(await later(CHECK_AFTER_MS - 5_000, () => press('check', id)), notDone('Give it two minutes, then check.'), kind);
    assert.equal(asked.length, before, `${kind}: and Stripe is not asked before that`);
    assert.deepEqual(await later(CHECK_AFTER_MS, () => press('check', id)), carried(), kind);
    assert.ok(asked.slice(before).every(({ call: looked }) => looked.endsWith('.list')), `${kind}: a look sends nothing`);
    assert.deepEqual([took.length, letters.length, ledgerOf(id).length - rows], [1, 1, 2], `${kind}: one charge, one letter`);
    assert.match(ledgerOf(id).at(-1) ?? '', /^\d paid /);
    assert.notEqual(stateOf(id), 'charging');
    assert.deepEqual(await later(CHECK_AFTER_MS, () => press('check', id)), CHANGED);
  }
  assert.equal(CHECK_AFTER_MS, 120_000);
  assert.ok(ROUTE.maxDuration * 1000 < CHECK_AFTER_MS, 'nothing the route sent is on its way by then');
});

test('O5 no answer, and Stripe never got it: the look finds nothing, the order is free again, and it is charged once in all; whichever of the calls it was', async () => {
  for (const [kind, { seat: seated, act, more, call, back }] of Object.entries(CHARGED)) for (const at_ of ['customers.create', 'paymentMethods.list', call]) for (const when of ['before', 'after'] as const) {
    if (at_ === call && when === 'after') continue; // the test above
    clear();
    const id = seated();
    if (at_ === 'customers.create' && rowOf(id).stripe_customer !== null) continue; // it is a customer already
    lost = { call: at_, when };
    const what = `${kind}: ${at_}, ${when}`;
    assert.deepEqual(await press(act, id, more), notDone(CANNOT.chargeUnanswered), what);
    assert.equal(stateOf(id), 'charging', what);
    assert.deepEqual(took, [], what);
    const before = asked.length;
    assert.deepEqual(await later(CHECK_AFTER_MS, () => press('check', id)), carried('It never went through, so nothing was charged.'), what);
    assert.ok(asked.slice(before).every(({ call: looked }) => looked.endsWith('.list')), `${what}: a look sends nothing`);
    assert.equal(stateOf(id), back, what);
    assert.match(ledgerOf(id).at(-1) ?? '', / · never charged$/, what);
    assert.equal(letters.length, 0, what);
    if (at_ === 'customers.create' && when === 'after') assert.equal(rowOf(id).stripe_customer, 'cus_1', `${what}: the customer whose id was lost is found by the order written on it, and kept`);
    assert.deepEqual(await press(act, id, more), carried(), `${what}: and it can be charged again`);
    assert.deepEqual([took.length, at.customers.length, letters.length], [1, 1, 1], `${what}: one charge, on one customer`);
  }
});

test('O5 the look: what it finds refused is refused; a charge that was refused with its answer lost never went through, for a plan; and where the look has no answer either, nothing is written', async () => {
  clear();
  const id = ready('noah');
  [refuses, lost] = ['insufficient_funds', { call: 'paymentIntents.create', when: 'after' }];
  assert.deepEqual(await press('charge', id, { cents: 46800 }), notDone(CANNOT.chargeUnanswered));
  const before = kept();
  lost = { call: 'paymentIntents.list', when: 'before' };
  assert.deepEqual(await later(CHECK_AFTER_MS, () => press('check', id)), notDone(CANNOT.chargeUnanswered));
  turned = { call: 'paymentIntents.list', words: 'made up' };
  assert.deepEqual(await later(CHECK_AFTER_MS, () => press('check', id)), notDone(CANNOT.chargeUnanswered));
  assert.deepEqual(kept(), before, 'nothing is written');
  assert.deepEqual(await later(CHECK_AFTER_MS, () => press('check', id)), carried());
  assert.equal(standsAs(id), 'refused · cus_1 · its card · approved');
  assert.equal(ledgerOf(id).at(-1), '1 refused first · 46800 · - · - · insufficient_funds');
  // a payment Stripe is still working on is neither
  clear();
  const still = ready('noah');
  lost = { call: 'paymentIntents.create', when: 'after' };
  await press('charge', still, { cents: 46800 });
  Object.assign(at.payments[0], { status: 'processing' });
  assert.deepEqual(await later(CHECK_AFTER_MS, () => press('check', still)), notDone(CANNOT.chargeUnanswered));
  assert.equal(stateOf(still), 'charging');
  // no plan is made where the bank refuses its first month
  clear();
  const plan = ready('maya');
  [refuses, lost] = ['insufficient_funds', { call: 'subscriptions.create', when: 'after' }];
  await press('charge', plan, charged);
  assert.deepEqual(await later(CHECK_AFTER_MS, () => press('check', plan)), carried(CANNOT.neverCharged));
  assert.equal(stateOf(plan), 'ready');
});

test('O5 the database fails at a write of a charge: at the first, nothing is charged and nothing is kept; after Stripe was asked, the press says that it failed, the order waits, and the look finds what was taken, or that nothing was, and keeps it once', async () => {
  const away = async (): Promise<never> => { throw new Error('the made-up database is away'); };
  const [through, orders] = [prisma.$transaction, prisma.service_orders];
  /** The ledger takes no row in the transaction of this number, so that all of it is put back. */
  const noRowIn = (n: number): void => {
    let i = 0;
    prisma.$transaction = (run, options) => { i += 1; return through(i === n ? (tx) => run(Object.assign(Object.create(tx) as typeof tx, { service_charges: { findMany: away, create: away } })) : run, options); };
  };
  const FAILS: Readonly<Record<string, () => void>> = { 'its first write': () => noRowIn(1), 'the customer kept': () => { prisma.service_orders = { ...orders, updateMany: away }; }, 'its last write': () => noRowIn(2) };
  for (const [kind, { seat: seated, act, more, back }] of Object.entries(CHARGED)) for (const [where, fails] of Object.entries(FAILS)) {
    clear();
    const id = seated();
    if (where === 'the customer kept' && rowOf(id).stripe_customer !== null) continue; // it is kept already
    const [what, before] = [`${kind}: ${where}`, kept()];
    fails();
    let answer: Answered;
    try { answer = await press(act, id, more); } finally { [prisma.$transaction, prisma.service_orders] = [through, orders]; }
    assert.deepEqual([answer.status, answer.answer.ok, answer.answer.message], [500, false, 'Failed to carry this out'], what);
    if (where === 'its first write') { assert.deepEqual([kept(), clients === 0 || calls().every((call) => call.endsWith('.list') || call.startsWith('products.')), took, letters], [before, true, [], []], what); continue; }
    const taken = where === 'its last write' ? 1 : 0;
    assert.deepEqual([stateOf(id), took.length, letters.length], ['charging', taken, 0], what);
    assert.deepEqual(await press(act, id, more), CHANGED, `${what}: it is not sent again`);
    assert.deepEqual(await later(CHECK_AFTER_MS, () => press('check', id)), carried(taken === 1 ? null : CANNOT.neverCharged), what);
    assert.deepEqual([took.length, letters.length], [taken, taken], what);
    if (taken === 0) assert.deepEqual([stateOf(id), rowOf(id).stripe_customer], [back, 'cus_1'], `${what}: and the customer is found, and kept`); else assert.match(ledgerOf(id).at(-1) ?? '', /^\d paid /, what);
  }
});

test('O5 Stripe does not take it: not charged, by its own words, and the order is free again; charged later under an attempt of its own, on the same customer', async () => {
  for (const [kind, { seat: seated, act, more, call, back }] of Object.entries(CHARGED)) {
    clear();
    const id = seated();
    turned = { call, words: 'Made-up words of Stripe’s.' };
    assert.deepEqual(await press(act, id, more), notDone('Not charged. Stripe said: Made-up words of Stripe’s.'), kind);
    assert.equal(stateOf(id), back, kind);
    assert.match(ledgerOf(id).at(-1) ?? '', /void .+ · Made-up words of Stripe’s\.$/, kind);
    const first = rowOf(id).attempt;
    assert.deepEqual(await press(act, id, more), carried(), kind);
    assert.notEqual(rowOf(id).attempt, first, kind);
    assert.deepEqual([took.length, at.customers.length, letters.length], [1, 1, 1], kind);
  }
  // the customer itself is not taken: nothing is charged
  clear();
  const id = ready('maya');
  turned = { call: 'customers.create', words: 'made up' };
  assert.deepEqual(await press('charge', id, charged), notDone('Not charged. Stripe said: made up'));
  assert.equal(standsAs(id), 'ready · its card · approved');
});

test('O5 two presses at once: one charge, one link, one letter; and the other is told that the request has changed', async () => {
  const both = async (first: () => Promise<Answered>, second: () => Promise<Answered>): Promise<number[]> => (await Promise.all([first(), second()])).map(({ status }) => status).sort();
  for (const [kind, { seat: seated, act, more }] of Object.entries(CHARGED)) {
    clear();
    const id = seated();
    assert.deepEqual(await both(() => press(act, id, more), () => press(act, id, more)), [200, 409], kind);
    assert.deepEqual([took.length, letters.length, ledgerOf(id).filter((row_) => row_.includes(' sent ')).length], [1, 1, held.service_charges.filter(({ event }) => event === 'sent').length], kind);
  }
  clear();
  const id = ready('maya');
  assert.deepEqual(await both(() => press('charge', id, charged), () => press('decline', id)), [200, 409], 'charged, or declined');
  assert.equal(letters.length, 1);
  assert.equal(took.length, stateOf(id) === 'active' ? 1 : 0);
  // two links are made, and the one that has no order is shut
  clear();
  const open = seat('dana');
  assert.deepEqual(await both(() => press('link', open, { cents: 19500 }), () => press('link', open, { cents: 19500 })), [200, 409]);
  assert.deepEqual([letters.length, ledgerOf(open).length, at.links.filter(({ active }) => active === true).map((link) => link.id)], [1, 1, [rowOf(open).link_id]]);
});

test('O5 a press that read the order before another went through whole: an order by the hour is back in the state it was read in, and is not charged twice all the same', async () => {
  clear();
  const { seat: seated, act, more } = CHARGED.hours;
  const id = seated();
  const real = prisma.service_orders;
  let [go, itIsRead]: (() => void)[] = [nothing, nothing];
  const [waits, isRead] = [new Promise<void>((done) => { go = done; }), new Promise<void>((done) => { itIsRead = done; })];
  prisma.service_orders = { ...real, findUnique: async (asks_) => { const row_ = await real.findUnique(asks_); itIsRead(); await waits; return row_; } };
  const late = press(act, id, more);
  await isRead;
  prisma.service_orders = real;
  assert.deepEqual(await press(act, id, more), carried());
  assert.equal(stateOf(id), 'hourly');
  go();
  assert.deepEqual(await late, CHANGED);
  assert.deepEqual([took, letters.length, ledgerOf(id).length], [[19000], 1, 2]);
});

test('O5 a link that was paid while its news was lost: Email it again, Email this price, Take it back and Decline each ask Stripe first, keep that payment once, tell the client, and do nothing else; and the news, when it comes, changes nothing', async () => {
  const PAID: Readonly<Record<string, { readonly seat: () => string; readonly act: OrderAct; readonly more?: Row; readonly stands: string }>> = {
    'emailed again': { seat: () => seat('dana'), act: 'link', more: { cents: 19500 }, stands: 'active · cus_1 · sub_1 · no card · paid 2026-12-30 · through 2027-01-30' },
    'priced again': { seat: () => seat('sam'), act: 'price', more: { once: '', month: '450' }, stands: 'active · cus_1 · sub_1 · no card · priced · paid 2026-12-30 · through 2027-01-30' },
    'taken back': { seat: () => SEATED.hourly({}, HOURS_REFUSED), act: 'shut', stands: 'hourly · cus_1 · no card · approved · paid 2026-12-30' },
    declined: { seat: () => seat('noah'), act: 'decline', stands: 'paid · cus_1 · no card · paid 2026-12-30' },
  };
  for (const [what, { seat: seated, act, more, stands }] of Object.entries(PAID)) for (const mail of ['up', 'down'] as const) {
    clear();
    const id = seated();
    const [request] = await shown();
    if (actsOf(request).includes('price')) await press('price', id, { once: '', month: '425' }); else await press('link', id, { cents: dueOf(request)?.cents });
    const late = pays('plink_1');
    const [before, links] = [letters.length, at.links.length];
    if (mail === 'down') down = EVERYONE;
    const said = 'They had already paid this link, so nothing else was done.';
    const { email } = Object.values(PEOPLE).find(({ name }) => name === request.name) ?? assert.fail();
    assert.deepEqual(await press(act, id, more), notDone(mail === 'up' ? said : `${said} The email to ${email} did not go out. Write to them yourself.`), `${what}, the mail ${mail}`);
    down = null;
    assert.equal(standsAs(id), stands, what);
    assert.deepEqual(subjects().slice(before), mail === 'up' ? [`${email}: I got your payment`] : [], what);
    assert.equal(at.links.length, links, `${what}: no other link is made`);
    assert.match(ledgerOf(id).at(-1) ?? '', /^\d paid \w+ .+ by (?:sub|pi)_1$/, `${what}: by the owner's press`);
    const after = kept();
    const count = letters.length;
    assert.deepEqual(await delivered(late), { status: 200, answer: { received: true, landed: 'landed', handled: true } }, what);
    assert.deepEqual(kept(), after, `${what}: the news changes nothing`);
    assert.equal(letters.length, count, `${what}: and tells nobody again`);
    assert.equal(took.length, 1, what);
  }
});

test('O5 the cancel page is off: with a month in it, now or later, nothing is charged, no link is made, and nothing is written; with none it is not asked for', async () => {
  const OFF: readonly (readonly [seated: () => string, act: OrderAct, more: Row, said: string])[] = [
    [() => ready('maya'), 'charge', charged, CANNOT.cancelPageOff('charge')], [() => SEATED.setup(), 'charge', { cents: 9900 }, CANNOT.cancelPageOff('charge')], [() => seat('dana'), 'link', { cents: 19500 }, CANNOT.cancelPageOff('link')],
    [() => seat('jordan'), 'link', { cents: 195000 }, CANNOT.cancelPageOff('link')], [() => seat('sam'), 'price', { once: '', month: '425' }, CANNOT.cancelPageOff('link')],
  ];
  for (const [seated, act, more, said] of OFF) {
    clear();
    portal = null;
    const id = seated();
    const before = kept();
    assert.deepEqual(await press(act, id, more), notDone(said));
    assert.deepEqual([kept(), calls(), letters], [before, ['billingPortal.configurations.list'], []], said);
  }
  for (const [seated, act, more] of [[() => seat('noah'), 'link', { cents: 46800 }], [() => seat('alma'), 'price', { once: '500', month: '' }]] as const) {
    clear();
    portal = null;
    assert.deepEqual(await press(act, seated(), more), carried());
    assert.ok(!calls().includes('billingPortal.configurations.list'));
  }
  // what a plan needs cannot be read, or its product cannot be made: not charged, by Stripe's words, and nothing is written
  for (const call of ['billingPortal.configurations.list', 'products.retrieve', 'products.create']) {
    clear();
    const id = ready('maya');
    const before = kept();
    turned = { call, words: 'made up' };
    assert.deepEqual(await press('charge', id, charged), notDone('Not charged. Stripe said: made up'), call);
    assert.deepEqual([kept(), took], [before, []], call);
  }
});

test('O5 a letter that does not go: what it tells of stands, and the answer says so, by the address; with a link that was made, by the words for a link', async () => {
  const MAIL: readonly (readonly [seated: () => string, act: OrderAct, more: Row, said: string, state: OrderState])[] = [
    [() => ready('maya'), 'charge', charged, 'The email to maya@example.com did not go out. Write to them yourself.', 'active'], [() => ready('priya'), 'approve', {}, 'The email to priya@example.com did not go out. Write to them yourself.', 'hourly'],
    [() => ready('noah'), 'decline', {}, 'The email to noah@example.com did not go out. Write to them yourself.', 'declined'], [() => seat('dana'), 'link', { cents: 19500 }, 'The email to dana@example.com did not go out. Open the link and send it yourself.', 'linked'],
    [() => seat('sam'), 'price', { once: '', month: '425' }, 'The email to sam@example.com did not go out. Open the link and send it yourself.', 'linked'],
  ];
  for (const [seated, act, more, said, state] of MAIL) for (const how of ['down', 'unset'] as const) {
    clear();
    const id = seated();
    if (how === 'down') down = EVERYONE; else delete process.env.SERVICES_EMAIL;
    try { assert.deepEqual(await press(act, id, more), carried(said)); } finally { process.env.SERVICES_EMAIL = SERVICES; }
    assert.equal(stateOf(id), state, said);
    assert.equal(letters.length, 0);
    assert.equal(took.length, act === 'charge' ? 1 : 0, 'and it is charged once');
  }
});

test('O5 a link that Stripe does not take or does not answer: nothing is sent and the order stands as it did; a link that could not be shut is still open, and nothing takes its place', async () => {
  for (const [how, said] of [['lost', 'Not sent. Stripe didn’t answer. Try again.'], ['turned', 'Not sent. Stripe said: made up']] as const) {
    clear();
    const id = seat('dana');
    const before = kept();
    if (how === 'lost') lost = { call: 'paymentLinks.create', when: 'before' }; else turned = { call: 'paymentLinks.create', words: 'made up' };
    assert.deepEqual(await press('link', id, { cents: 19500 }), notDone(said));
    assert.deepEqual([kept(), letters], [before, []], said);
    assert.deepEqual(await press('link', id, { cents: 19500 }), carried(), 'and it is tried again');
  }
  const STAYS: readonly (readonly [act: OrderAct, more: Row, said: string])[] = [['link', { cents: 19000 }, 'Not sent. Stripe didn’t answer. Try again.'], ['shut', {}, 'The link is still open. Stripe didn’t take it back. Try again.']];
  for (const call of ['paymentLinks.update', 'checkout.sessions.list']) for (const when of ['before', 'after'] as const) {
    for (const [act, more, said] of STAYS) {
      clear();
      const id = SEATED.hourly({}, HOURS_REFUSED);
      await press('link', id, { cents: 19000 });
      const before = kept();
      const links = at.links.length;
      lost = { call, when };
      assert.deepEqual(await press(act, id, more), notDone(said), `${call}, ${when}: ${act}`);
      assert.deepEqual([kept(), at.links.length, letters.length], [before, links, 1], `${call}, ${when}: ${act}`);
      assert.deepEqual(await press(act, id, more), carried(), `${call}, ${when}: ${act}, again`);
      assert.equal(at.links[0].active, false);
    }
    clear();
    const id = seat('dana');
    await press('link', id, { cents: 19500 });
    const before = kept();
    lost = { call, when };
    assert.deepEqual(await press('decline', id), notDone('Not declined. Stripe didn’t answer. Try again.'), `${call}, ${when}`);
    assert.deepEqual([kept(), letters.length], [before, 1]);
  }
  // the card that could not be taken off
  clear();
  const id = ready('noah');
  refuses = 'do_not_honor';
  await press('charge', id, { cents: 46800 });
  const before = kept();
  lost = { call: 'paymentMethods.detach', when: 'before' };
  assert.deepEqual(await press('decline', id), notDone(CANNOT.notDeclined));
  assert.deepEqual([kept(), letters], [before, []]);
});

test('O5 the customer\'s id is kept the moment there is one; and where Stripe is not set up at all, its own words are said and nothing is written', async () => {
  clear();
  const id = ready('maya');
  lost = { call: 'paymentMethods.list', when: 'before' };
  await press('charge', id, charged);
  assert.equal(rowOf(id).stripe_customer, 'cus_1');
  clear();
  const other = ready('maya');
  const before = kept();
  process.env.STRIPE_IS_NOT_SET = 'yes';
  try { assert.deepEqual(await press('charge', other, charged), { status: 500, answer: { error: 'STRIPE_SECRET_KEY is not set' } }); } finally { delete process.env.STRIPE_IS_NOT_SET; }
  assert.deepEqual([kept(), letters], [before, []]);
});

// ── O6 · THE ROUTE ───────────────────────────────────────────────────────────

/** Each act in its own shape. */
const bodiesFor = (id: string): readonly Row[] => [
  { act: 'charge', id, ...charged }, { act: 'approve', id }, { act: 'hours', id, hours: '2', cents: 19000 }, { act: 'price', id, once: '500', month: '' }, { act: 'link', id, cents: 19500 }, { act: 'shut', id }, { act: 'check', id }, { act: 'decline', id }, { act: 'close', id },
];
const without = <T,>(name: string, run: () => Promise<T>): Promise<T> => { const was = process.env[name]; delete process.env[name]; return run().finally(() => { process.env[name] = was; }); };

test('O6 who asks is settled first, for each of the nine acts: 401 with no cookie, or one nobody signed; 404 for nobody on file and for anyone but the owner; before the body is read, before an order is, and before Stripe is made', async () => {
  const ASKING: readonly (readonly [who: string, signedAs: string | null, status: number, error: string, reads: Answered])[] = [
    ['nobody signed in', null, 401, 'Unauthorized', { status: 401, answer: { error: 'Unauthorized' } }],
    ['a cookie nobody signed', `${signCookie(OWNER.email).slice(0, -8)}00000000`, 401, 'Unauthorized', { status: 401, answer: { error: 'Unauthorized' } }],
    ['nobody on file', signCookie('nobody@example.com'), 404, 'User not found', { status: 404, answer: { error: 'User not found' } }],
    ['somebody else', signCookie(OTHER.email), 404, 'Not found', { status: 200, answer: { ownerOnly: true, requests: [] } }],
  ];
  for (const [who, signedAs, status, error, reads] of ASKING) {
    clear();
    const id = ready('maya');
    const before = kept();
    cookie = signedAs;
    for (const body of [...bodiesFor(id), 'not json']) assert.deepEqual(await sent(body), { status, answer: { error } }, `${who}: ${JSON.stringify(body)}`);
    assert.deepEqual([went, clients, kept(), letters, logged], [[], 0, before, [], []], `${who}: nothing was read, asked, written or told`);
    assert.deepEqual(await answered(await ROUTE.GET()), reads, `${who}: and the page reads nothing`);
  }
  // it stands behind the sign-in, as the rest of the CRM does
  const open = [...(/const PUBLIC_PATHS = \[([\s\S]*?)\n\];/.exec(code('src/middleware.ts'))?.[1] ?? '').matchAll(/^\s+'([^']+)'/gm)].map(([, path]) => path);
  assert.ok(open.includes('/api/proposals') && !open.some((path) => REQUESTS_API === path || REQUESTS_API.startsWith(`${path}/`)), 'and it is no public path');
});

test('O6 with ADMIN_USER_ID not set nobody can be told from the owner: a 500 by its name, for a read and for a press, before the body', async () => {
  clear();
  const id = ready('maya');
  const said = { status: 500, answer: { error: 'ADMIN_USER_ID is not set — the admin gate cannot decide (set it in the deployment env)' } };
  await without('ADMIN_USER_ID', async () => {
    for (const body of bodiesFor(id)) assert.deepEqual(await sent(body), said);
    assert.deepEqual(await answered(await ROUTE.GET()), said);
  });
  assert.deepEqual([went, clients, stateOf(id)], [[], 0, 'ready']);
});

test('O6 nine acts, each its own shape and nothing more: one field more, one less, a sum that is no sum, an act there is not; 400 with the field, and an order that is not there is 404', async () => {
  clear();
  const id = ready('maya');
  const before = kept();
  const field = async (body: unknown): Promise<unknown> => { const { status, answer } = await sent(body); assert.deepEqual([status, answer.error, typeof answer.message], [400, 'Validation', 'string'], JSON.stringify(body)); return answer.field; };
  assert.equal(bodiesFor(id).length, 9);
  for (const body of bodiesFor(id)) {
    assert.equal(await field({ ...body, note: 'x' }), 'body', `${String(body.act)}: one field more`);
    for (const name of Object.keys(body)) assert.equal(await field(Object.fromEntries(Object.entries(body).filter(([key]) => key !== name))), name, `${String(body.act)} without ${name}`);
    assert.equal(await field({ ...body, id: 'x' }), 'id');
    assert.deepEqual(await sent({ ...body, id: idOf(99) }), { status: 404, answer: { error: 'Not found' } }, `${String(body.act)} on an order that is not there`);
  }
  for (const cents of ['265000', 0, -1, 1.5, null, true]) for (const act of ['charge', 'link']) assert.equal(await field({ act, id, cents }), 'cents', `${act}: ${String(cents)}`);
  assert.equal(await field({ act: 'hours', id, hours: 2, cents: 19000 }), 'hours');
  assert.equal(await field({ act: 'price', id, once: '1'.repeat(21), month: '' }), 'once');
  assert.equal(await field({ act: 'refund', id }), 'act');
  for (const body of ['not json', '']) assert.deepEqual(await sent(body), { status: 400, answer: { error: 'Validation', field: 'body', message: 'Invalid JSON body' } });
  for (const body of [null, [], 'null', '7']) assert.equal((await sent(body)).status, 400);
  assert.deepEqual([kept(), clients, letters], [before, 0, []]);
});

test('O6 what the page does not draw is refused, however an order stands, and so is a sum that is out of date: 409, with nothing asked of Stripe, written or told', async () => {
  let refused = 0;
  for (const [state, { seat: seated }] of Object.entries(REACHED)) {
    if (state === 'none' || state === 'mail-off') continue;
    clear();
    const id = seated();
    const [request] = await shown();
    const before = kept();
    const offers = actsOf(request);
    for (const body of bodiesFor(id)) {
      const act = body.act as OrderAct;
      const due = act === 'hours' ? dueOf(request, '2') : dueOf(request);
      if (!offers.includes(act)) { assert.deepEqual(await sent({ ...body, ...('cents' in body && due !== null ? { cents: due.cents } : {}) }), CHANGED, `${state}: ${act} is not offered`); refused += 1; }
      else if ('cents' in body) for (const off of [1, -1]) { assert.deepEqual(await sent({ ...body, cents: (due?.cents ?? 0) + off }), CHANGED, `${state}: ${act}, a cent off`); refused += 1; }
    }
    assert.deepEqual([kept(), clients, letters], [before, 0, []], state);
  }
  assert.ok(refused > 200, String(refused));
  // hours that are none, and the sum of other hours
  clear();
  const id = SEATED.hourly();
  for (const [hours, cents] of [['0.75', 7125], ['1.1', 10450], ['40.25', 382375], ['', 9500], ['3', 19000]] as const) assert.deepEqual(await press('hours', id, { hours, cents }), CHANGED, hours);
  // a price that is none is said, and nothing is sent
  const quote = seat('sam');
  for (const [once, month] of [['', ''], ['0', ''], ['9.50', ''], ['', '100001']] as const) assert.deepEqual(await press('price', quote, { once, month }), notDone('That price can’t be sent. Use whole dollars, and for a setup fill in Once.'), `${once}, ${month}`);
  assert.deepEqual([clients, letters, stateOf(quote)], [0, [], 'open']);
});

test('O6 what the page reads: every request that has an order, the newest first, but for the ones put away; how it stands; and whether a letter about services can go at all', async () => {
  clear();
  const [maya] = [ready('maya'), seat('dana'), seat('sam', { state: 'replaced' }), seat('noah', { state: 'declined', closed_at: new Date() }), seat('alma', { state: 'closed', closed_at: new Date() }), SEATED.hourly()];
  const { answer } = await answered(await ROUTE.GET());
  assert.deepEqual([answer.ownerOnly, answer.mail], [false, true]);
  const requests = answer.requests as RequestShown[];
  assert.deepEqual(requests.map(({ name }) => name), ['Priya Nair', 'Maya Torres', 'Dana Kim']);
  const { answers, ...request } = requests[1];
  assert.deepEqual(request, {
    id: maya, need: 'books', name: 'Maya Torres', email: 'maya@example.com', business: 'Torres Ceramics', phone: '+1 310 555 0142', web: '@torresceramics', came: '2026-12-30T12:00:00.000Z', found: 'Instagram', state: 'ready',
    once_cents: 240000, month_cents: 25000, hour_cents: null, month_later: false, quote: false, card_brand: 'visa', card_last4: '4242', priced_at: null, approved_at: null, paid_at: null, paid_through: null, ends_at: null, closed_at: null, past_due: false, last: null, paid: null, stripe_customer: null, link_url: null,
  }, 'and neither the name of the saved card at Stripe nor what was agreed to leaves the server');
  assert.deepEqual(answers.map(({ key }) => key), ['need', 'volume', 'accounts', 'months', 'state', 'papers', 'due', 'kept', 'tax', 'also'], 'the site and the phone stand beside the email');
  for (const name of ['SERVICES_EMAIL', 'RESEND_API_KEY', 'EMAIL_FROM']) await without(name, async () => assert.equal((await answered(await ROUTE.GET())).answer.mail, false, name));
});

test('O6 a row that contradicts itself is refused by name, and nothing is shown or charged from it; any other failure keeps its words on the server', async () => {
  clear();
  const id = ready('maya');
  rowOf(id).state = 'waiting';
  const said = { status: 500, answer: { error: `service_orders ${id}.state holds "waiting", which is none of its words — a data error, reported` } };
  assert.deepEqual([await answered(await ROUTE.GET()), await press('charge', id, charged)], [said, said]);
  // a line, a button and a question that cannot be said: the read tells it by the order's id, and the page is not left to draw it
  const contradicts = (order: string, what: string) => ({ status: 500, answer: { error: `service_orders ${order} contradicts itself (orderWords: the order holds no ${what}) — a data error, reported` } });
  rowOf(id).state = 'refused';
  assert.deepEqual(await answered(await ROUTE.GET()), contradicts(id, 'reason it was refused'));
  Object.assign(rowOf(id), { state: 'ready', once_cents: null, month_later: true });
  assert.deepEqual(await answered(await ROUTE.GET()), contradicts(id, 'sum that is due'), 'Approve and charge, of nothing');
  clear();
  const dana = SEATED.refused();
  rowOf(dana).month_cents = null;
  assert.deepEqual(await answered(await ROUTE.GET()), contradicts(dana, 'sum that is due'), 'a pay link, for nothing');
  clear();
  ready('maya');
  held.proposals.length = 0;
  assert.deepEqual([await answered(await ROUTE.GET()), await press('charge', id, charged)].map(({ status, answer }) => [status, answer.error]), [[500, `service_orders ${id} stand on no request — a data error, reported`], [500, `service_orders ${id} stands on no request — a data error, reported`]]);
  assert.equal(clients, 0);
  const real = prisma.service_orders;
  prisma.service_orders = { ...real, findMany: async () => { throw new Error('the made-up database is away'); }, findUnique: async () => { throw new Error('the made-up database is away'); } };
  try {
    const answers = [await answered(await ROUTE.GET()), await press('charge', id, charged)];
    assert.deepEqual(answers.map(({ status, answer }) => [status, answer.error]), [[500, 'Failed to read the requests'], [500, 'Failed to carry this out']]);
    assert.ok(!JSON.stringify(answers).includes('away') && JSON.stringify(logged).includes('away'), 'it is logged, and not said');
  } finally { prisma.service_orders = real; }
});

// ── O7 · STRIPE'S NEWS ───────────────────────────────────────────────────────

const HANDLED: Answered = { status: 200, answer: { received: true, landed: 'landed', handled: true } };
const AGAIN: Answered = { status: 200, answer: { received: true, landed: 'already_landed', handled: false } };
const FAILED: Answered = { status: 500, answer: { error: 'Webhook failed' } };
/** A plan of an order that runs, as it is at Stripe and on file. */
function running(): string {
  const id = SEATED.active();
  planOf({ customer: 'cus_1', metadata: {} }, 25000);
  return id;
}
const invoiceNews = (plan: string, more: Row = {}): Row => newsOf('invoice.payment_failed', { id: 'in_1', object: 'invoice', parent: { subscription_details: { subscription: plan } }, ...more });

test('O7 a link is paid: kept inside the delivery, told once it is committed, the client first and then the owner; the same event again, and another of the same checkout, change and tell nothing', async () => {
  clear();
  const id = seat('dana');
  await press('link', id, { cents: 19500 });
  [went.length, letters.length] = [0, 0];
  const event = pays('plink_1');
  assert.deepEqual(await delivered(event), HANDLED);
  assert.deepEqual(went, ['begin', 'subscriptions.retrieve', 'commit', 'billingPortal.configurations.list', 'letter I got your payment', 'letter Paid: Bookkeeping, $195 (Dana Kim)']);
  assert.equal(standsAs(id), 'active · cus_1 · sub_1 · no card · paid 2026-12-30 · through 2027-01-30');
  assert.equal(ledgerOf(id).at(-1), '1 paid first · - · 19500 · - · got 19500 by sub_1 · stripe-webhook');
  assert.deepEqual([letters[1].to, letters[1].text], [SERVICES, `They paid the link you sent.\n\n${SITE}/crm`]);
  const before = kept();
  assert.deepEqual(await delivered(event), AGAIN);
  assert.deepEqual(await delivered({ ...event, id: 'evt_of_its_own' }), HANDLED);
  assert.deepEqual([kept(), letters.length], [before, 2]);
  // the sum kept, and told, is what Stripe collected; and where the client's letter did not go, the owner's says so
  clear();
  const hourly = SEATED.hourly({}, HOURS_REFUSED);
  await press('link', hourly, { cents: 19000 });
  letters.length = 0;
  down = 'priya@example.com';
  await delivered(pays('plink_1', 19001));
  assert.equal(ledgerOf(hourly).at(-1), '2 paid hours · 19000 · - · 2 · got 19001 by pi_1 · stripe-webhook');
  assert.deepEqual(letters.map(({ to, subject, text }) => [to, subject, text]), [[SERVICES, 'Paid: Maintenance, $190.01 (Priya Nair)', `They paid the link you sent.\n\nThe email to priya@example.com did not go out. Write to them yourself.\n\n${SITE}/crm`]]);
});

test('O7 a link that was paid after it was shut: the ledger gets its row, the owner a letter, and the order is not moved; where a new link took its place, where it was taken back, and where the request was declined', async () => {
  const SHUT: readonly (readonly [what: string, seated: () => string, link: Row, act: OrderAct, more: Row, subject: string])[] = [
    ['a new link took its place', () => seat('sam'), { act: 'price', once: '', month: '425' }, 'price', { once: '', month: '450' }, 'Paid: Bookkeeping, $425 (Sam Ortiz)'],
    ['taken back', () => SEATED.hourly({}, HOURS_REFUSED), { act: 'link', cents: 19000 }, 'shut', {}, 'Paid: Maintenance, $190 (Priya Nair)'],
    ['declined', () => seat('noah'), { act: 'link', cents: 46800 }, 'decline', {}, 'Paid: Bookkeeping, $468 (Noah Reed)'],
  ];
  for (const [what, seated, { act: first, ...with_ }, act, more, subject] of SHUT) {
    clear();
    const id = seated();
    assert.deepEqual(await press(first as OrderAct, id, with_), carried());
    assert.deepEqual(await press(act, id, more), carried());
    const before = structuredClone(rowOf(id));
    const rows = ledgerOf(id);
    letters.length = 0;
    // it was on its way when the link was shut
    at.links[0].active = true;
    const event = pays('plink_1');
    at.links[0].active = false;
    assert.deepEqual(await delivered(event), HANDLED, what);
    assert.deepEqual(rowOf(id), before, `${what}: the order stands as it did`);
    assert.deepEqual([ledgerOf(id).length, / paid .+ stripe-webhook/.test(ledgerOf(id).at(-1) ?? '')], [rows.length + 1, true], what);
    assert.deepEqual(letters.map(({ to, subject: about, text }) => [to, about, text]), [[SERVICES, subject, `They paid a link you had shut, so nothing changed in your CRM. Keep it or refund it in Stripe.\n\n${SITE}/crm`]], what);
    if (act !== 'decline') { const [request] = await shown(); assert.equal(request.paid, null, `${what}: and the page does not say that it was paid`); }
    await delivered({ ...event, id: 'evt_of_its_own' });
    assert.deepEqual([ledgerOf(id).length, letters.length], [rows.length + 1, 1], `${what}: once`);
  }
});

test('O7 a checkout that cannot be kept is an error, and everything it wrote is put back: an order not on file, an attempt with no link, one that was not paid; Stripe sends it again', async () => {
  const broken = (change: (session: Row) => Row): Row => { const event = pays('plink_1'); const { object } = event.data as { object: Row }; return { ...event, data: { object: change(object) } }; };
  const WRONG: readonly (readonly [change: (session: Row) => Row, words: RegExp])[] = [
    [(session) => ({ ...session, metadata: { service_order: idOf(99), service_attempt: ATTEMPT } }), /^checkout cs_1 was paid for order 0{8}-.+99, which is not on file$/],
    [(session) => ({ ...session, metadata: { service_order: idOf(1), service_attempt: SECOND } }), /^checkout cs_1 was paid under attempt .+ of order .+, which holds no pay link$/],
    [(session) => ({ ...session, metadata: { service_order: idOf(1) } }), /holds no attempt on checkout cs_1$/],
    [(session) => ({ ...session, payment_status: 'unpaid' }), /^checkout cs_1 is finished and unpaid$/],
  ];
  for (const [change, words] of WRONG) {
    clear();
    const id = seat('dana');
    await press('link', id, { cents: 19500 });
    const before = kept();
    [letters.length, logged.length] = [0, 0];
    assert.deepEqual(await delivered(broken(change)), FAILED);
    assert.deepEqual([kept(), letters, landing.arrivals.size, went.at(-1)], [before, [], 0, 'rollback'], String(words));
    assert.match((logged.at(-1)?.[1] as Error).message, words);
    // the news as it was, once it can be kept
    assert.deepEqual(await delivered(newsOf('checkout.session.completed', { ...at.sessions[0], subscription: 'sub_1' })), HANDLED);
    assert.equal(stateOf(id), 'active');
  }
});

test('O7 a plan is canceled, in both of Stripe\'s shapes, and kept after all: the day it ends is read, it runs until then, and the owner is told once of each', async () => {
  const day = (id: string): unknown => rowOf(id).ends_at;
  const CANCELS: readonly (readonly [shape: string, more: Row, back: Row])[] = [
    ['by the day alone', { cancel_at: NEXT_NOON, cancel_at_period_end: false }, { cancel_at: null }],
    ['by both', { cancel_at: NEXT_NOON, cancel_at_period_end: true }, { cancel_at: null, cancel_at_period_end: false }],
    ['by the end of the period alone', { cancel_at: null, cancel_at_period_end: true }, { cancel_at_period_end: false }],
  ];
  for (const [shape, more, back] of CANCELS) {
    clear();
    const id = running();
    const event = planNews('customer.subscription.updated', more);
    assert.deepEqual(await delivered(event), HANDLED, shape);
    assert.deepEqual([stateOf(id), day(id)], ['active', dayAt(NEXT_NOON)], shape);
    assert.deepEqual(letters.map(({ to, subject, text }) => [to, subject, text]), [[SERVICES, 'Canceled: Bookkeeping (Maya Torres)', `It’s paid through January 30, 2027, and it ends that day.\n\n${SITE}/crm`]], shape);
    assert.deepEqual(await delivered(event), AGAIN);
    await delivered(planNews('customer.subscription.updated', { metadata: { made: 'up' } }));
    assert.equal(letters.length, 1, `${shape}: told once, however many events say so`);
    // a change of mind
    await delivered(planNews('customer.subscription.updated', back));
    assert.deepEqual([stateOf(id), day(id), letters.length, letters[1].subject], ['active', null, 2, 'Kept: Bookkeeping (Maya Torres)'], shape);
    await delivered(planNews('customer.subscription.updated', { metadata: {} }));
    assert.equal(letters.length, 2, shape);
    // and canceled again, it is told again
    await delivered(planNews('customer.subscription.updated', more));
    assert.equal(letters.length, 3, shape);
  }
});

test('O7 two events of one plan at one instant: the second waits for the first, and reads the order as that one left it; a refused month, a cancellation, a change of mind and an end are each told once', async () => {
  const updated = (more: Row): Row => planNews('customer.subscription.updated', more);
  const deleted = (): Row => planNews('customer.subscription.deleted', { status: 'canceled', ended_at: NEXT_NOON });
  const TOLD: readonly (readonly [was: Row, events: () => Row[], subject: string])[] = [
    [{}, () => [invoiceNews('sub_1'), updated({ status: 'past_due' })], 'Card refused'],
    [{}, () => [updated({ cancel_at: NEXT_NOON }), updated({ cancel_at: NEXT_NOON })], 'Canceled'],
    [{ ends_at: dayAt(NEXT_NOON) }, () => [updated({ cancel_at: null }), updated({ cancel_at: null })], 'Kept'],
    [{}, () => [deleted(), deleted()], 'Ended'],
  ];
  for (const [was, events, subject] of TOLD) for (const [first, second] of [[0, 1], [1, 0]]) {
    clear();
    Object.assign(rowOf(running()), was);
    const both = events();
    const asItStood = structuredClone(held);
    assert.deepEqual(await delivered(both[first]), HANDLED, subject);
    asTheyStood = asItStood; // the second began before the first was done
    assert.deepEqual(await delivered(both[second]), HANDLED, subject);
    assert.deepEqual(subjects(), [`${SERVICES}: ${subject}: Bookkeeping (Maya Torres)`], `${subject}: once`);
  }
});

test('O7 a month the bank refuses: past due, by whichever event says so first, told once; paid through moves only while the plan is active; and it ends once', async () => {
  const LATER = NEXT_NOON + 30 * 24 * 3600;
  const past = (status: string): Row => planNews('customer.subscription.updated', { status, items: { data: [{ current_period_end: LATER }] } });
  for (const [what, first, second] of [['the plan first', () => past('past_due'), () => invoiceNews('sub_1')], ['the invoice first', () => invoiceNews('sub_1'), () => past('past_due')], ['unpaid', () => past('unpaid'), () => invoiceNews('sub_1')], ['an invoice as it was', () => invoiceNews('', { parent: null, subscription: 'sub_1' }), () => past('past_due')]] as const) {
    clear();
    const id = running();
    for (const event of [first(), second()]) {
      assert.deepEqual(await delivered(event), HANDLED, what);
      assert.deepEqual([rowOf(id).past_due, rowOf(id).paid_through, stateOf(id)], [true, dayAt(NEXT_NOON), 'active'], `${what}: it is not paid through the month that was refused`);
    }
    assert.deepEqual(letters.map(({ to, subject, text }) => [to, subject, text]), [[SERVICES, 'Card refused: Bookkeeping (Maya Torres)', `The bank refused this month’s payment.\n\n${SITE}/crm`]], what);
    // paid after all
    await delivered(planNews('customer.subscription.updated', { status: 'active' }));
    assert.deepEqual([rowOf(id).past_due, rowOf(id).paid_through, letters.length], [false, dayAt(LATER), 1], what);
    // and over
    await delivered(planNews('customer.subscription.deleted', { status: 'canceled', ended_at: LATER }));
    assert.equal(standsAs(id), 'ended · cus_1 · sub_1 · its card · approved · paid 2026-12-30 · through 2027-03-01 · ends 2027-03-01 · closed');
    assert.deepEqual([letters.length, letters[1].subject, letters[1].text], [2, 'Ended: Bookkeeping (Maya Torres)', `The plan ended on March 1, 2027.\n\n${SITE}/crm`], what);
    const before = kept();
    for (const event of [planNews('customer.subscription.deleted'), past('canceled'), invoiceNews('sub_1')]) assert.deepEqual(await delivered(event), HANDLED);
    assert.deepEqual([kept(), letters.length], [before, 2], `${what}: nothing of it is news once it has ended`);
  }
});

test('O7 a renewal moves the day it is paid through, and tells nobody; and an order\'s news never reaches the plans of the app', async () => {
  clear();
  const id = running();
  // somebody of the app whose names at Stripe are, made up, the very same
  Object.assign(held.users[1], { stripeCustomerId: 'cus_1' });
  put('userCategoryEntitlement', { userId: OTHER.id, categoryKey: 'tab:books', status: 'active', stripeSubscriptionId: 'sub_1' });
  const plans = structuredClone(held.userCategoryEntitlement);
  const LATER = NEXT_NOON + 28 * 24 * 3600;
  await delivered(planNews('customer.subscription.updated', { items: { data: [{ current_period_end: LATER, price: { id: 'price_of_books' } }] } }));
  assert.deepEqual([rowOf(id).paid_through, letters], [dayAt(LATER), []]);
  await delivered(invoiceNews('sub_1', { customer: 'cus_1' }));
  await delivered(planNews('customer.subscription.deleted'));
  assert.deepEqual([held.userCategoryEntitlement, audits, letters.map(({ to }) => to)], [plans, [], [SERVICES, SERVICES]]);
  // and the news of a plan that no order holds yet, as one that comes before its own charge is kept, is nobody's
  clear();
  const waits = SEATED.charging();
  const before = kept();
  planOf({ customer: 'cus_1', metadata: { service_order: waits, service_attempt: ATTEMPT }, items: { data: [{ current_period_end: NEXT_NOON, price: { id: 'price_made_for_it' } }] } }, 265000);
  assert.deepEqual(await delivered(planNews('customer.subscription.updated')), HANDLED);
  assert.deepEqual([kept(), letters], [before, []]);
});

test('O7 an entitlement\'s four events do what they did: granted, revoked, granted again, lapsed for a payment and for a cancellation, each audited and told as before, and no order touched', async () => {
  clear();
  const order = SEATED.active();
  const before = kept();
  Object.assign(held.users[1], { name: 'Ada Lovelace', stripeCustomerId: 'cus_of_the_app' });
  const plan = planOf({ id: 'sub_of_the_app', customer: 'cus_of_the_app', items: { data: [{ current_period_end: NEXT_NOON, price: { id: 'price_of_books' } }] } }, 2000);
  const stands = (): unknown[] => held.userCategoryEntitlement.map(({ userId, categoryKey, status, stripeSubscriptionId, currentPeriodEnd, ended_at, ended_reason }) => [userId, categoryKey, status, stripeSubscriptionId, currentPeriodEnd, ended_at, ended_reason]);
  const told = (): unknown[] => audits.map((entry) => { const { action, request_id } = entry as { action: { type: string }; request_id: string }; return [action.type, request_id.split(':').slice(1).join(':')]; });
  const session = { id: 'cs_of_the_app', object: 'checkout.session', customer: 'cus_of_the_app', subscription: plan.id, metadata: { userId: OTHER.id, entitlementKey: 'tab:books' } };
  assert.deepEqual(await delivered(newsOf('checkout.session.completed', session)), HANDLED);
  assert.deepEqual(stands(), [[OTHER.id, 'tab:books', 'active', 'sub_of_the_app', dayAt(NEXT_NOON), null, null]]);
  await delivered(planNews('customer.subscription.updated', { status: 'past_due' }, 'sub_of_the_app'));
  assert.deepEqual(stands(), [[OTHER.id, 'tab:books', 'inactive', 'sub_of_the_app', dayAt(NEXT_NOON), null, null]]);
  assert.deepEqual(await delivered(invoiceNews('sub_of_the_app', { customer: 'cus_of_the_app' })), { status: 200, answer: { ...HANDLED.answer, lapseMails: { sent: 1, failed: 0 } } });
  assert.deepEqual(stands(), [[OTHER.id, 'tab:books', 'inactive', 'sub_of_the_app', dayAt(NEXT_NOON), dayAt(NOON), 'payment_failed']]);
  await delivered(planNews('customer.subscription.updated', { status: 'active' }, 'sub_of_the_app'));
  assert.deepEqual(stands(), [[OTHER.id, 'tab:books', 'active', 'sub_of_the_app', dayAt(NEXT_NOON), null, null]]);
  assert.deepEqual(await delivered(planNews('customer.subscription.deleted', { status: 'canceled', ended_at: NEXT_NOON }, 'sub_of_the_app')), { status: 200, answer: { ...HANDLED.answer, lapseMails: { sent: 1, failed: 0 } } });
  assert.deepEqual(stands(), [[OTHER.id, 'tab:books', 'inactive', 'sub_of_the_app', dayAt(NEXT_NOON), dayAt(NEXT_NOON), 'canceled']]);
  const key = `${OTHER.id}:tab:books`;
  assert.deepEqual(told(), [['permission_granted', key], ['permission_revoked', key], ['permission_granted', key], ['permission_revoked', key]]);
  assert.equal(letters.length, 2);
  assert.ok(letters.every(({ to, subject }) => to === OTHER.email && /^Your .+ subscription ended$/.test(subject)));
  assert.match(letters[0].text, /ended on December 30, 2026 — a payment failed\./);
  assert.match(letters[1].text, /ended on January 30, 2027 — it was canceled\./);
  assert.deepEqual([kept(), stateOf(order)], [before, 'active']);
  // what is not signed by Stripe lands nowhere
  const unsigned = await WEBHOOK.POST(new Request(`${SITE}/api/stripe/webhook`, { method: 'POST', headers: { 'stripe-signature': 't=1,v1=00' }, body: JSON.stringify(newsOf('customer.subscription.deleted', plan)) }));
  assert.deepEqual([unsigned.status, kept()], [400, before]);
});

// ── O8 · THE TABLES ──────────────────────────────────────────────────────────

const SQL_TYPES: Readonly<Record<string, string>> = { UUID: 'String @db.Uuid', TEXT: 'String @db.Text', INTEGER: 'Int', SERIAL: 'Int', BOOLEAN: 'Boolean', 'NUMERIC(5,2)': 'Decimal @db.Decimal(5, 2)', 'TIMESTAMPTZ(6)': 'DateTime @db.Timestamptz(6)' };
/** A column as the model names it: its name, its type, and whether it may be empty. */
const asModel = (name: string, type: string, needed: boolean): string => {
  const [prisma_, ...db] = (SQL_TYPES[type] ?? `String @db.${type.replace('VARCHAR', 'VarChar')}`).split(' @');
  return [`${name} ${prisma_}${needed ? '' : '?'}`, ...db].join(' @');
};
const inModel = (model: string): string[] => columnsOf(model).map(([name, type, line_]) => [`${name} ${type}`, ...(/@db\.\w+(?:\([\d, ]+\))?/.exec(line_) ?? [])].join(' '));
const columnsIn = (text: string): string[] => [...text.matchAll(/^ {2}(?:ADD COLUMN )?"(\w+)"\s+([A-Z]+(?:\([\d,]+\))?)( NOT NULL)?/gm)].map(([, name, type, needed]) => asModel(name, type, needed !== undefined));

test('O8 the migration: twelve columns after the ones that were there, and one new table, each as its model has it; six statements before the ledger\'s trigger; and no row of any table read, changed or deleted', () => {
  const sql = code(MIGRATION);
  const [orders, ledger] = [sql.slice(0, sql.indexOf('CREATE TABLE')), sql.slice(sql.indexOf('CREATE TABLE'))];
  assert.deepEqual(columnsIn(orders), inModel('service_orders').slice(17));
  assert.equal(columnsIn(orders).length, 12);
  assert.deepEqual(columnsIn(ledger), inModel('service_charges'));
  assert.equal(columnsIn(ledger).length, 14);
  assert.match(orders, /ADD COLUMN "past_due" +BOOLEAN NOT NULL DEFAULT false,/);
  for (const [name, more] of [['stripe_subscription', '@unique'], ['past_due', '@default(false)']] as const) assert.ok(columnsOf('service_orders').find(([column]) => column === name)?.[2].includes(more), name);
  const [body, trigger] = [sql.slice(0, sql.indexOf('CREATE FUNCTION')), sql.slice(sql.indexOf('CREATE FUNCTION'))];
  const statements = body.split(';').map((one) => one.replace(/\s+/g, ' ').trim()).filter((one) => one !== '');
  assert.deepEqual(statements.map((one) => /^(ALTER TABLE "\w+" (?:(?:DROP|ADD) CONSTRAINT "\w+"|ADD COLUMN)|CREATE TABLE "\w+"|CREATE INDEX "\w+")/.exec(one)?.[1]), [
    'ALTER TABLE "service_orders" DROP CONSTRAINT "service_orders_state_chk"', 'ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_state_chk"', 'ALTER TABLE "service_orders" ADD COLUMN', 'CREATE TABLE "service_charges"', 'CREATE INDEX "service_charges_order_id_idx"', 'ALTER TABLE "service_charges" ADD CONSTRAINT "service_charges_order_id_fkey"',
  ]);
  assert.match(statements[4], /ON "service_charges"\("order_id"\)$/);
  assert.match(statements[5], /FOREIGN KEY \("order_id"\) REFERENCES "service_orders"\("id"\) ON DELETE RESTRICT ON UPDATE CASCADE$/);
  assert.doesNotMatch(body.replace(/ON (?:DELETE|UPDATE) (?:RESTRICT|CASCADE)/g, ''), /\b(?:UPDATE|INSERT|DELETE|TRUNCATE|SELECT|DROP TABLE|DROP COLUMN|IF EXISTS)\b/i);
  assert.match(trigger.replace(/\s+/g, ' '), /^CREATE FUNCTION "service_charges_no_change"\(\) RETURNS TRIGGER AS \$\$ BEGIN RAISE EXCEPTION '[^']+', TG_OP, OLD\.id USING ERRCODE = 'check_violation'; END; \$\$ LANGUAGE plpgsql; CREATE TRIGGER "service_charges_no_change" BEFORE UPDATE OR DELETE ON "service_charges" FOR EACH ROW EXECUTE FUNCTION "service_charges_no_change"\(\); *$/, 'and the trigger refuses, and does nothing else');
  assert.ok(comments(MIGRATION).includes('AUTHORED, NOT APPLIED'));
});

test('O8 each check and each key by its name, and the words of the three lists are the code\'s; the stand-in of this file holds the same ones', () => {
  const sql = code(MIGRATION);
  const [LAST, first] = ['prisma/migrations/20261229190000_service_pay_01_orders/migration.sql', /CONSTRAINT "(\w+)" (PRIMARY KEY|UNIQUE|CHECK|FOREIGN KEY)/g];
  const named = (file: string): string[] => [...code(file).matchAll(first)].map(([, name, kind]) => `${name} ${kind}`);
  assert.deepEqual(named(MIGRATION), [
    'service_orders_stripe_subscription_key UNIQUE', ...['customer', 'attempt', 'link', 'paid', 'plan', 'hourly', 'closed'].map((name) => `service_orders_${name}_chk CHECK`),
    'service_charges_pkey PRIMARY KEY', 'service_charges_seq_key UNIQUE', 'service_charges_attempt_event_key UNIQUE', ...['event', 'kind', 'sums', 'hours', 'collected', 'stripe', 'words'].map((name) => `service_charges_${name}_chk CHECK`), 'service_charges_order_id_fkey FOREIGN KEY',
  ].filter((name) => sql.includes(`"${name.split(' ')[0]}"`)));
  assert.equal(named(MIGRATION).length, 19);
  const list = (words: readonly string[]): string => `IN (${words.map((word) => `'${word}'`).join(', ')})`;
  for (const [check, words] of [['service_orders_state_chk', ORDER_STATES], ['service_charges_event_chk', CHARGE_EVENTS], ['service_charges_kind_chk', CHARGE_KINDS]] as const) assert.match(sql.replace(/\s+/g, ' '), new RegExp(`"${check}" CHECK \\("\\w+" ${list(words).replace(/[()]/g, '\\$&')}\\)`), check);
  assert.ok(code(LAST).includes(list(ORDER_STATES.slice(0, 3))), 'the three that were there first stand first');
  const checks = [...new Set([...named(LAST), ...named(MIGRATION)])].filter((name) => name.endsWith(' CHECK') && name.startsWith('service_')).map((name) => name.split(' ')[0]);
  assert.deepEqual(Object.values(CHECKS).flatMap((of) => Object.keys(of)).sort(), checks.sort());
  assert.match(code(SCHEMA), /@@unique\(\[attempt, event\]\)\n +@@index\(\[order_id\]\)/);
});

test('O8 the ledger is written by one file and changed by none; an order, once its request is in, by the same one', () => {
  const files = ['src/lib/orders/orderFlow.ts', 'src/lib/orders/orderReads.ts', 'src/lib/orders/orderEvents.ts', 'src/lib/orders/orderStripe.ts', 'src/lib/orders/orderMail.ts', 'src/app/api/crm/orders/route.ts', 'src/app/api/stripe/webhook/route.ts', 'src/app/api/proposals/route.ts', 'src/app/api/proposals/add/route.ts'];
  const uses = (table: string): string[] => files.flatMap((file) => [...code(file).matchAll(new RegExp(`\\.${table}\\.(\\w+)\\(`, 'g'))].map(([, how]) => `${file.split('/').slice(-2).join('/')} ${how}`));
  assert.deepEqual([...new Set(uses('service_charges'))], ['orders/orderFlow.ts create', 'orders/orderFlow.ts findMany', 'orders/orderReads.ts findMany']);
  assert.deepEqual([...new Set(uses('service_orders'))], ['orders/orderFlow.ts updateMany', 'orders/orderReads.ts findUnique', 'orders/orderReads.ts findMany', 'proposals/route.ts create', 'proposals/route.ts updateMany', 'add/route.ts findUnique', 'add/route.ts updateMany']);
});

// ── O9 · THE BLOCK ───────────────────────────────────────────────────────────

const buttonsIn = (markup: string): string[] => outlineOf(markup).filter((one) => one.includes('button: '));
const alerts = (markup: string): string[] => outlineOf(markup).filter((one) => one.startsWith('p, refused: ')).map((one) => one.slice('p, refused: '.length));

test('O9 it draws nothing for any other account; and what could not be read is said by name', async () => {
  clear();
  ready('maya');
  cookie = signCookie(OTHER.email);
  await withBlock(async ({ markup, asks }) => { assert.deepEqual([markup(), asks], ['', ['read']]); });
  for (const [what, words, broken] of [['nobody signed in', 'Unauthorized', () => { cookie = null; }], ['no owner named', 'ADMIN_USER_ID is not set — the admin gate cannot decide (set it in the deployment env)', () => { cookie = signCookie(OWNER.email); delete process.env.ADMIN_USER_ID; }]] as const) {
    broken();
    try { await withBlock(async ({ markup }) => { assert.deepEqual(outlineOf(markup()), [`p, refused: ${REQUESTS_WORDS.failed(words)}`], what); }); } finally { process.env.ADMIN_USER_ID = OWNER.id; }
  }
});

test('O9 a press that charges asks once, and names its sum: Not yet sends nothing; yes sends the act, the request and that sum, and the requests are read again', async () => {
  clear();
  const id = ready('maya');
  await withBlock(async ({ markup, cards, asks, press: pressed }) => {
    assert.deepEqual(buttonsIn(markup()), ['solid button: Approve and charge $2,650', 'outlined button: Decline']);
    cards()[0].onAsk('charge');
    assert.deepEqual(buttonsIn(markup()), ['solid button: Yes, charge it', 'outlined button: Not yet']);
    assert.ok(markup().includes('Charge $2,650 to the Visa ending 4242 now, then $250 every month?'));
    assert.deepEqual(asks, ['read'], 'nothing is sent by asking');
    cards()[0].onNotYet();
    assert.deepEqual(buttonsIn(markup()), ['solid button: Approve and charge $2,650', 'outlined button: Decline']);
    await pressed('charge', 'not yet');
    assert.deepEqual([asks, clients, stateOf(id)], [['read'], 0, 'ready']);
    await pressed('charge');
    assert.deepEqual(asks, ['read', { act: 'charge', id, cents: 265000 }, 'read']);
    assert.deepEqual([buttonsIn(markup()), alerts(markup())], [[], []], 'the plan runs, and there is nothing to press');
    assert.ok(markup().includes('Paid $2,650 on Dec 30, 2026.') && markup().includes('https://dashboard.stripe.com/customers/cus_1'));
  });
  assert.deepEqual([took, letters.length], [[265000], 1]);
});

/** One of a card's buttons, by its words, pressed as a hand presses it. */
function byItsButton(card: CardProps, words: string): void {
  const buttons = (node: unknown): React.ReactElement<{ children?: unknown; onClick: () => void }>[] => (Array.isArray(node) ? node.flatMap(buttons) : React.isValidElement<{ children?: unknown; onClick: () => void }>(node) ? [...(node.type === 'button' ? [node] : []), ...buttons(node.props.children)] : []);
  (buttons(RequestCard(card)).find(({ props }) => props.children === words) ?? assert.fail(`it has the button ${words}`)).props.onClick();
}
test('O9 a double click only asks: the yes stands where the button stood that asked, so no answer is taken in the half second after its question; and then each is', async () => {
  clear();
  ready('maya');
  await withBlock(async ({ cards, asks, settled }) => {
    const real = Date.now;
    let now = real();
    Date.now = () => now;
    const pressed = (words: string): OrderAct | null => { byItsButton(cards()[0], words); return cards()[0].asking; };
    try {
      assert.deepEqual([pressed('Approve and charge $2,650'), pressed('Yes, charge it'), pressed('Not yet')], ['charge', 'charge', 'charge'], 'at once');
      now += 499;
      assert.deepEqual([pressed('Yes, charge it'), pressed('Not yet'), asks], ['charge', 'charge', ['read']], 'and within the half second');
      now += 1;
      assert.deepEqual([pressed('Not yet'), pressed('Decline'), pressed('Not yet')], [null, 'decline', 'decline'], 'the next question has a half second of its own');
      now += 500;
      assert.deepEqual([pressed('Not yet'), pressed('Approve and charge $2,650'), asks], [null, 'charge', ['read']]);
      now += 500;
      pressed('Yes, charge it');
    } finally { Date.now = real; }
    await settled();
    assert.deepEqual(asks, ['read', { act: 'charge', id: idOf(1), cents: 265000 }, 'read']);
  });
  assert.deepEqual([took, letters.length], [[265000], 1]);
});

test('O9 what each press sends; and Close, Take the link back and Check with Stripe ask nothing first', async () => {
  const SENDS: readonly (readonly [seated: () => string, act: OrderAct, typed: Partial<CardProps['typed']>, more: Row, asksFirst: boolean])[] = [
    [() => ready('priya'), 'approve', {}, {}, true], [() => SEATED.hourly(), 'hours', { hours: '1.25' }, { hours: '1.25', cents: 11875 }, true], [() => seat('sam'), 'price', { once: '1,000', month: '450' }, { once: '1,000', month: '450' }, true],
    [() => seat('dana'), 'link', {}, { cents: 19500 }, true], [() => ready('noah'), 'decline', {}, {}, true], [() => SEATED.setup({ state: 'linked', ...LINK }, [row('jordan', 'linked', 'plan', '2027-01-20')]), 'shut', {}, {}, false],
    [() => SEATED.charging(), 'check', {}, {}, false], [() => SEATED.paid(), 'close', {}, {}, false],
  ];
  for (const [seated, act, typed, more, asksFirst] of SENDS) {
    clear();
    const id = seated();
    if (act === 'shut') made(at.links, 'plink', { active: true });
    await withBlock(async ({ cards, asks, type, settled }) => {
      type(typed);
      cards()[0].onAsk(act);
      assert.equal(cards()[0].asking, asksFirst ? act : null, act);
      if (asksFirst) { assert.equal(asks.length, 1); cards()[0].onSend(act); }
      await settled();
      assert.deepEqual(asks, ['read', { act, id, ...more }, 'read'], act);
    });
  }
});

test('O9 one card asks at a time; and while a press is on its way nothing can be pressed or typed, on any card', async () => {
  clear();
  ready('maya');
  seat('dana');
  seat('sam');
  SEATED.hourly();
  await withBlock(async ({ markup, cards, asks, settled }) => {
    const names = (): string[] => cards().map(({ request }) => request.name);
    assert.deepEqual(names(), ['Priya Nair', 'Maya Torres', 'Dana Kim', 'Sam Ortiz']);
    const asking = (): (OrderAct | null)[] => cards().map((card) => card.asking);
    cards()[1].onAsk('charge');
    assert.deepEqual(asking(), [null, 'charge', null, null]);
    cards()[2].onAsk('link');
    assert.deepEqual(asking(), [null, null, 'link', null], 'the one before it is asked no more');
    let answer: () => void = nothing;
    network = new Promise((done) => { answer = done; });
    cards()[2].onSend('link');
    await turn();
    const busy = markup();
    assert.ok(buttonsIn(busy).length >= 8 && buttonsIn(busy).every((button) => button.endsWith(', not yet')), 'every button');
    assert.equal(busy.match(/<input\b/g)?.length, 3);
    assert.equal(busy.match(/<input\b[^>]* disabled=""/g)?.length, 3, 'and every box');
    assert.equal(asks.length, 2);
    network = 'open';
    answer();
    await settled();
    assert.deepEqual([asking(), asks.length, buttonsIn(markup()).some((button) => !button.endsWith(', not yet'))], [[null, null, null, null], 3, true]);
  });
});

test('O9 what is said after: under the card it is about; over the cards where the card has left; a refusal or a failure by its own words; and what was typed stays only where it was not carried through', async () => {
  clear();
  const id = ready('maya');
  await withBlock(async ({ markup, press: pressed, cards }) => {
    // the page is older than the order
    rowOf(id).month_cents = 26000;
    await pressed('charge');
    assert.deepEqual(alerts(markup()), ['This request has changed. Reload the page.']);
    assert.equal(cards()[0].said, 'This request has changed. Reload the page.');
    assert.ok(markup().includes('Approve and charge $2,660'), 'and it is read again');
    // a new question takes its place
    cards()[0].onAsk('charge');
    assert.deepEqual(alerts(markup()), []);
    // the server fails: it says so, and it is never passed over
    const real = prisma.$transaction;
    prisma.$transaction = async () => { throw new Error('the made-up database is away'); };
    try { await pressed('charge'); } finally { prisma.$transaction = real; }
    assert.deepEqual(alerts(markup()), ['Failed to carry this out']);
  });
  // a card that leaves the block, with its letter not sent
  clear();
  ready('noah');
  down = EVERYONE;
  await withBlock(async ({ markup, press: pressed }) => {
    await pressed('decline');
    assert.deepEqual(outlineOf(markup()), ['p, refused: The email to noah@example.com did not go out. Write to them yourself.', 'p: No requests yet.']);
  });
  // a price that is none is said, and nothing is asked or sent; what was typed stays until it is carried through
  clear();
  seat('sam');
  await withBlock(async ({ markup, press: pressed, type, cards, asks }) => {
    assert.equal(cards()[0].typed.month, '');
    type({ month: '425.50' });
    await pressed('price');
    assert.deepEqual([cards()[0].asking, asks, alerts(markup())], [null, ['read'], ['That price can’t be sent. Use whole dollars, and for a setup fill in Once.']]);
    type({ month: '425' });
    lost = { call: 'paymentLinks.create', when: 'before' };
    await pressed('price');
    assert.deepEqual([cards()[0].typed.month, alerts(markup())], ['425', ['Not sent. Stripe didn’t answer. Try again.']]);
    await pressed('price');
    assert.deepEqual([cards()[0].typed, alerts(markup())], [{ once: '', month: '425', hours: '' }, []], 'the boxes hold the price that is out');
    type({ month: '450' });
    await pressed('price');
    assert.deepEqual([cards()[0].typed.month, held.service_orders[0].month_cents], ['450', 45000]);
  });
});

test('O9 no answer at all: it says so, and nothing more is pressed until the page is loaded again; and a page that cannot be read again says both', async () => {
  clear();
  ready('maya');
  await withBlock(async ({ markup, press: pressed, asks }) => {
    network = 'cut';
    await pressed('charge');
    assert.deepEqual(alerts(markup()), ['No answer came back. Reload the page before you press again.']);
    assert.deepEqual(asks, ['read', { act: 'charge', id: idOf(1), cents: 265000 }], 'and it does not read again by itself');
    assert.ok(buttonsIn(markup()).every((button) => button.endsWith(', not yet')));
  });
  clear();
  const id = ready('maya');
  down = EVERYONE;
  await withBlock(async ({ markup, press: pressed }) => {
    const real = prisma.service_orders;
    prisma.service_orders = { ...real, findMany: async () => { throw new Error('the made-up database is away'); } };
    try { await pressed('charge'); } finally { prisma.service_orders = real; }
    assert.deepEqual(outlineOf(markup()), [`p, refused: ${CANNOT.notEmailed('maya@example.com')} ${REQUESTS_WORDS.failed('Failed to read the requests')}`]);
  });
  assert.equal(stateOf(id), 'active');
});

test('O9 the page: the block stands over the CRM\'s one section; it is drawn on the app\'s own classes, and decides nothing itself', () => {
  const page = code('src/app/crm/page.tsx');
  assert.match(page, /<CrmRequests \/>\s*<CrmSection \/>/);
  const block = code('src/components/crm/CrmRequests.tsx');
  for (const use of ['className={SURFACE.card}', 'CONTROL.primaryButton', 'CONTROL.ghostButton', 'CONTROL.input', 'actsOf(request)', 'dueOf(request)']) assert.ok(block.includes(use), use);
  assert.equal(typeof SURFACE.card, 'string');
  // the server asks the same two before anything is done
  assert.ok(code('src/lib/orders/orderFlow.ts').includes('actsOf(order).includes(act)') && code('src/lib/orders/orderFlow.ts').includes('dueOf(order)'));
});

// ── O10 · THE CARD STEP'S LETTER ─────────────────────────────────────────────

const ADD_API = '/api/proposals/add';
/** What the page sends once a card is saved with a request, and what it sends when it is told how they found the site. */
const named = (order: string): Row => { const id = String(rowOf(order).proposal_id); return { id, seal: requestSeal(id) }; };
const cardSent = (order: string, who: Who, last4 = '4242'): Row => ({
  ...named(order), card: { paymentMethod: `pm_made_up_${last4}`, brand: 'visa', last4 }, charge: chargeWords(PEOPLE[who].need, PEOPLE[who].answers), terms: SERVICE_TERMS_DAY,
});
const added = async (body: Row): Promise<Answered> => answered(await ADD.POST(new Request(`${SITE}${ADD_API}`, { method: 'POST', body: JSON.stringify(body) })));
const KEPT: Answered = { status: 200, answer: { ok: true } };

test('O10 a card is saved: the owner is told, and then the client, once for a request; not for a second card in its place, and not for how they found the site', async () => {
  clear();
  const id = seat('maya');
  assert.deepEqual(await added({ ...named(id), found: 'Google' }), KEPT);
  assert.equal(letters.length, 0);
  assert.deepEqual(await added(cardSent(id, 'maya')), KEPT);
  assert.deepEqual(went.slice(-4), ['limit request-mail 30', 'letter Card saved: Bookkeeping, Maya Torres', 'limit client-mail 30', 'letter I got your request']);
  assert.deepEqual(letters.map(({ to, replyTo }) => [to, replyTo]), [[SERVICES, 'maya@example.com'], ['maya@example.com', SERVICES]]);
  assert.equal(letters[1].text, [
    'Hi Maya,', 'I got your bookkeeping request. I’ll check it and email you within one business day. Nothing is charged until I approve it.',
    'If I approve it, I’ll charge your Visa ending 4242 $2,650 that day, then $250 every month until you cancel. You can cancel online at any time.', `The terms you agreed to: ${SITE}/terms/services#bookkeeping`, 'If you need to change anything, reply to this email.', 'Alex',
  ].join('\n\n'));
  assert.deepEqual([await added(cardSent(id, 'maya', '1111')), rowOf(id).card_last4, stateOf(id)], [KEPT, '1111', 'ready']);
  assert.deepEqual(subjects().slice(2), [`${SERVICES}: Card saved: Bookkeeping, Maya Torres`], 'a second card tells the owner alone');
  await added({ ...named(id), found: 'Reddit' });
  assert.deepEqual([letters.length, rowOf(id).found], [3, 'Reddit']);
  assert.equal(clients, 0, 'and Stripe is not asked');
  // each service, by its own words and its own part of the terms
  for (const [who, called, part] of [['jordan', 'full setup', 'setups'], ['priya', 'maintenance', 'maintenance']] as const) {
    clear();
    await added(cardSent(seat(who), who));
    assert.ok(letters[1].text.includes(`I got your ${called} request.`) && letters[1].text.includes(`${SITE}/terms/services#${part}\n`), who);
  }
});

test('O10 the letter that does not go changes neither the card that was kept nor the answer, and is logged by its class and the order\'s id; the thirty-first of an hour too', async () => {
  clear();
  const id = seat('dana');
  down = 'dana@example.com';
  assert.deepEqual(await added(cardSent(id, 'dana')), KEPT);
  assert.deepEqual([stateOf(id), subjects()], ['ready', [`${SERVICES}: Card saved: Bookkeeping, Dana Kim`]]);
  assert.deepEqual(logged, [['[orders] a letter to the client was NOT sent — what it tells of stands:', { errorClass: 'Error', message: 'the mail is down', order: id }]]);
  clear();
  for (let n = 1; n <= mailer.CLIENT_LETTERS_AN_HOUR + 1; n += 1) { for (const other of ['request-mail', 'proposal-add']) hour.delete(other); assert.deepEqual(await added(cardSent(seat('dana'), 'dana')), KEPT, String(n)); }
  assert.equal(mailer.CLIENT_LETTERS_AN_HOUR, 30);
  assert.deepEqual([letters.filter(({ subject }) => subject === 'I got your request').length, letters.length, held.service_orders.filter(({ state }) => state === 'ready').length], [30, 61, 31]);
  assert.deepEqual(logged.map(([, detail]) => detail), [{ errorClass: 'RateLimitError', message: 'client-mail is over its limit', order: idOf(31) }]);
});

test('O10 SERVICES_EMAIL not set: no letter goes to anyone, each says so by name, and the owner\'s sign-in address is not read in its place', async () => {
  clear();
  const id = seat('dana');
  await without('SERVICES_EMAIL', async () => assert.deepEqual(await added(cardSent(id, 'dana')), KEPT));
  assert.deepEqual([letters, stateOf(id)], [[], 'ready']);
  assert.deepEqual(logged.map(([, detail]) => (detail as Row).message), ['SERVICES_EMAIL is not configured', 'SERVICES_EMAIL is not configured']);
  for (const file of ['src/lib/requestMail.ts', 'src/lib/orders/orderMail.ts', 'src/app/api/proposals/add/route.ts', 'src/app/api/proposals/route.ts', 'src/app/api/crm/orders/route.ts']) assert.ok(!code(file).includes('OWNER_EMAIL'), file);
});
