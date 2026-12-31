/**
 * SERVICE-PAY-01 (Alex, design canvas, 2026-12-29) — THE SERVICES OF THE GUEST HOME PAGE: what they ask, what they cost, what is sent, and
 * what is kept.
 *
 * The spec is design-refs/service-pay-01/README.md. How each state of the forms is drawn is src/lib/__tests__/frontPage01.test.ts's, which
 * holds every one of them to the reference; this file holds the rest. That file's P6, P7 and P8 held the four forms of the day before: they
 * moved here, said anew.
 *
 *   S1  THE PRICES — the 108 sets of what is needed, volume and accounts, the 15 sets of parts for each answer to who, and the rest, against
 *       the README's prices written out here; and each answer that leaves the price unset, one by one, with every other one that does not;
 *   S2  THE SENTENCES — the README's five, word for word, and none where no price is set;
 *   S3  THE QUESTIONS — their keys in order on every path; what is marked; the months offered and marked on four days; the presses; what is
 *       sent, and what is missing, in order;
 *   S4  THE CHECK — each refusal by name;
 *   S5  THE ROUTES — both walked over a stand-in database, limiter and mail: their order; what is stored, in cents; what is refused; a card
 *       kept, and on whose sentence; a changed request; a letter that fails; the six older kinds;
 *   S6  THE FORMS' STATE — run by hand over the two routes;
 *   S7  THE CARD STEP — run by hand over a stand-in Stripe;
 *   S8  THE LETTER — to the owner alone, and never thrown;
 *   S9  THE TERMS AND THE PRIVACY PARAGRAPH — the README's words, and no others;
 *   S10 THE TABLE — the migration against the schema, and no row touched;
 *   S11 THE CRM — a row of each of the five, and a row of each of the four as they were kept on 2026-12-28.
 *
 * Source is read through code() and comments() only (the reader law, src/lib/sourceText.ts); rejoin() where a file itself is the subject.
 * Every name, address, card and answer here is made up for the test. No clock but the route's own day, no live call, no database, no Stripe.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Script from 'next/script';
import { code as readCode, comments as readComments, rejoin } from '../sourceText';
import {
  FRONT_FOUND, FRONT_SERVICES, FrontServicesError, chargeWords, dealWords, firstAnswers, frontCheck, frontDeal, frontFeeWords, frontHint, frontMissing, frontQuestions, frontService,
  monthYears, monthsWords, pickedOf, pressAnswer, sentAnswers, typeAnswer, type FrontAnswers,
} from '../frontServices';
import { FRONT_NEEDS, SERVICE_NEEDS, SERVICE_QUESTIONS, needCheckWords, proposalCheck, startAnswers, type Answers, type FrontNeed, type ServiceNeed } from '../proposalNeeds';
import { CrmLawError, needWords, proposalRowsOf, type ProposalInput } from '../crm/crm';
import { verifyCookie } from '../cookie-auth';
import { SERVICE_TERMS_DAY, SERVICE_TERMS_PATH } from '../serviceTerms';
import type { TransactionalEmailInput } from '../email';
import { CORE_START, PROPOSALS_API, proposalBody, type CoreAnswers } from '@/hooks/useProposalForm';
import { FRONT_ADD_API, FrontRequestError, frontRequestStart, useFrontRequest, type FrontCardSaved, type FrontRequest, type FrontTyped } from '@/hooks/useFrontRequest';
import FrontCard, { FrontCardView, type FrontCardViewProps } from '@/components/front-page/FrontCard';
import FrontServices, { FrontServicesView } from '@/components/front-page/FrontServices';
import ServiceTermsPage from '@/app/terms/services/page';
import PrivacyPage from '@/app/privacy/page';

Object.assign(globalThis, { React });
process.env.JWT_SECRET = 'made up for the test';
process.env.SERVICES_EMAIL = 'owner@example.com'; process.env.NEXT_PUBLIC_APP_URL = 'https://app.example.com'; // SERVICE-PAY-02 (2026-12-29): re-pointed — the letters go to the address of the services, and one of them names a page of the site

const ROOT = process.cwd();
const README = 'design-refs/service-pay-01/README.md';
const MIGRATION = '20261229190000_service_pay_01_orders';
/** A day of the step's own month. The route reads its own, so what it is sent holds no month after a month that is long past. */
const TODAY = '2026-12-29';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** Each file is split once: nothing here writes a file. */
const once = (read: (file: string) => string): ((file: string) => string) => {
  const held = new Map<string, string>();
  return (file) => { if (!held.has(file)) held.set(file, read(file)); return held.get(file) as string; };
};
const code = once(readCode);
const comments = once(readComments);
const whole = once((file) => rejoin(code(file), comments(file)));
const says = (...parts: readonly string[]): void => { for (const part of parts) assert.ok(whole(README).includes(part), `the README says ${part}`); };
const nothing = (): void => undefined;
/** What a run throws is this kind of error, and names each of these. */
const refusedBy = (kind: new (message: string) => Error, ...named: readonly string[]) => (e: unknown): boolean => e instanceof kind && named.every((part) => e.message.includes(part));

/** A whole set of answers to each service, every question answered. */
const WHOLE: Readonly<Record<FrontNeed, FrontAnswers>> = {
  books: { need: 'Both', volume: 'Up to 50', accounts: '1–4', months: ['2026-01', '2026-02'], state: 'Nothing yet', papers: 'Yes', due: 'No rush', kept: 'Xero', tax: 'S corp', also: ['Payroll', 'Sales tax'], note: 'A made-up note.' },
  full: { goal: 'Run a made-up studio.', who: 'My business', where: 'Canada', domain: 'Yes', have: ['GitHub', 'Vercel'], start: 'Later' },
  partial: { parts: ['Banking & books', 'Trading'], goal: 'Keep made-up books.', who: 'Just me', where: 'United States', domain: 'Not yet', have: ['None yet'], start: 'In 2–4 weeks' },
  upkeep: { plan: '$95 an hour', work: 'Something broke', bad: 'One part is broken', site: 'app.example.com', what: 'A made-up error.' },
  ask: { story: 'A made-up question.' },
};
/** Every answer that leaves the price unset, by its service and its question: the README's list, written out. */
const UNSET: Readonly<Record<FrontNeed, Readonly<Record<string, readonly string[]>>>> = {
  books: { volume: ['Over 400'], accounts: ['9 or more'], state: ['All of it, but it’s wrong'], papers: ['Some are missing', 'Not sure'], tax: ['Not a US business'], also: ['Inventory', 'Foreign accounts', 'Crypto or trading', 'More than one business'] },
  full: { who: ['My customers too'], where: ['Somewhere else'] },
  partial: { who: ['My customers too'], where: ['Somewhere else'] },
  upkeep: { work: ['A change'] },
  ask: {},
};
const dollars = (sum: number): string => `$${sum.toLocaleString('en-US')}`;
const PAY = 'Continue to payment';
const ASK = 'Ask for a price';

// ── S1 · THE PRICES ──────────────────────────────────────────────────────────

/** Bookkeeping's prices, each month: by transactions, and what the accounts add. Where the README sets none, what the answer counts as until one is given. */
const BY_VOLUME: readonly (readonly [answer: string, month: number, set: boolean])[] = [['Up to 50', 195, true], ['51–100', 250, true], ['101–200', 325, true], ['201–300', 400, true], ['301–400', 475, true], ['Over 400', 475, false]];
const BY_ACCOUNTS: readonly (readonly [answer: string, more: number, set: boolean])[] = [['1–4', 0, true], ['5', 25, true], ['6', 50, true], ['7', 75, true], ['8', 100, true], ['9 or more', 100, false]];
const PARTS = ['Travel booking', 'Banking & books', 'Budgeting & planning', 'Trading'];
/** The sum of a fee, what it is for, what is charged beside it, and the button. */
const feeOf = (need: FrontNeed, answers: FrontAnswers): readonly (string | null)[] => { const { sum, per, plus, send } = frontFeeWords(need, answers); return [sum, per, plus, send]; };

test('S1 bookkeeping: the 108 sets of what is needed, volume and accounts, at the README\'s prices; catch-up is each month picked, at 20% less, charged once', () => {
  says('Up to 50 $195, 51–100 $250, 101–200 $325, 201–300 $400, 301–400 $475; and $25 a month for each account from the fifth to the eighth. Catch-up is charged once: the months picked, each at 20% less than the monthly price');
  let sets = 0;
  for (const need of ['Monthly bookkeeping', 'Catch-up only', 'Both']) {
    for (const [volume, base, priced] of BY_VOLUME) {
      for (const [accounts, more, counted] of BY_ACCOUNTS) {
        const what = `${need}, ${volume}, ${accounts}`;
        const answers = { ...WHOLE.books, need, volume, accounts, months: ['2026-01', '2026-02', '2026-03'] };
        const month = base + more;
        const catchUp = (3 * month * 4) / 5;
        const quote = !(priced && counted);
        assert.deepEqual(frontDeal('books', answers), { once: need === 'Monthly bookkeeping' ? null : catchUp, month: need === 'Catch-up only' ? null : month, hour: null, later: false, quote }, what);
        const from = quote ? 'From ' : '';
        const send = quote ? ASK : PAY;
        const fee = need === 'Catch-up only' ? [`${from}${dollars(catchUp)}`, 'one time', null, send] : [`${from}${dollars(month)}`, '/ month', need === 'Both' ? `+ ${dollars(catchUp)} once, for catch-up` : null, send];
        assert.deepEqual(feeOf('books', answers), fee, `${what}: in words`);
        sets += 1;
      }
    }
  }
  assert.equal(sets, 108);
  // the months: each one more, at the same price
  const every = monthYears(TODAY).flatMap(({ months }) => months.map(({ month }) => month));
  every.forEach((_, i) => assert.equal(frontDeal('books', { ...WHOLE.books, months: every.slice(0, i + 1) }).once, 156 * (i + 1), `${i + 1} months of the $195`));
  assert.equal(every.length, 24);
  assert.match(frontFeeWords('books', { ...WHOLE.books, months: ['2026-01'] }).note, /^1 month at \$156, 20% off the monthly price\. /);
  assert.match(frontFeeWords('books', WHOLE.books).note, /^2 months at \$156 each, 20% off the monthly price\. Four accounts are included, and each one after that is \$25 a month\.$/);
});

test('S1 the setups: the 15 sets of parts for each answer to who, and the full setup for each; a business adds the plan, which starts later, and so does Travel booking alone for customers', () => {
  says('| `full` | Full setup | $1,950 once |', '$900 once for the first part and $350 for each one after it, so all four are $1,950', 'A setup for a business adds the $99 a month plan, which starts the day the copy runs. So does Travel booking alone for the visitor\'s customers.');
  const sets = Array.from({ length: 2 ** PARTS.length - 1 }, (_, i) => PARTS.filter((__, at) => ((i + 1) >> at) & 1));
  assert.deepEqual([sets.length, new Set(sets.map((set) => set.join())).size], [15, 15]);
  const held = (need: 'full' | 'partial', given: FrontAnswers, sum: number, what: string): void => {
    for (const who of ['Just me', 'My business', 'My customers too']) {
      const alone = need === 'partial' && what === 'Travel booking';
      const quote = who === 'My customers too' && !alone;
      const plan = who === 'My business' || (who === 'My customers too' && alone);
      const answers = { ...WHOLE[need], ...given, who };
      assert.deepEqual(frontDeal(need, answers), { once: sum, month: plan ? 99 : null, hour: null, later: plan, quote }, `${what}, ${who}`);
      assert.deepEqual(feeOf(need, answers), [`${quote ? 'From ' : ''}${dollars(sum)}`, 'one time', plan ? 'then $99 / month' : null, quote ? ASK : PAY], `${what}, ${who}: in words`);
    }
  };
  for (const parts of sets) {
    held('partial', { parts }, 900 + 350 * (parts.length - 1), parts.join(', '));
    assert.ok(frontFeeWords('partial', { ...WHOLE.partial, parts }).note.startsWith(parts.length === 4 ? 'All four parts, the same as full setup.' : `${parts.join(', ')}. Includes testing`), `${parts.join(', ')}: the note names what is picked`);
  }
  held('full', {}, 1950, 'the full setup');
});

test('S1 the rest: Maintenance by the month and by the hour, whatever it is for, and a question, which is free', () => {
  says('| `upkeep` | Maintenance | $99 a month, or $95 an hour |', '| `ask` | Not sure yet? Ask me | none: its fee reads Free |');
  for (const work of ['Keep it updated', 'Reconnect a provider', 'Something broke']) {
    assert.deepEqual(feeOf('upkeep', { ...WHOLE.upkeep, plan: '$99 a month', work }), ['$99', '/ month', null, PAY], work);
    assert.deepEqual(feeOf('upkeep', { ...WHOLE.upkeep, plan: '$95 an hour', work }), ['$95', '/ hour', null, PAY], work);
  }
  assert.deepEqual(frontDeal('upkeep', { ...WHOLE.upkeep, plan: '$99 a month' }), { once: null, month: 99, hour: null, later: false, quote: false });
  assert.deepEqual(frontDeal('upkeep', WHOLE.upkeep), { once: null, month: null, hour: 95, later: false, quote: false });
  assert.deepEqual([frontDeal('ask', WHOLE.ask), feeOf('ask', WHOLE.ask)], [{ once: null, month: null, hour: null, later: false, quote: false }, ['Free', '', null, 'Send']]);
});

test('S1 no price is set: each answer the README names leaves it unset, one by one, and no other answer does; one under a question that is asked no more counts for nothing', () => {
  says('Over 400 transactions; 9 or more accounts; Not a US business; Inventory, Foreign accounts, Crypto or trading, or More than one business; for catch-up, books that are All of it, but it\'s wrong, or statements that are Some are missing or Not sure; for a setup, My customers too (Travel booking alone aside) or Somewhere else; for maintenance, A change.');
  const left: string[] = [];
  for (const need of FRONT_NEEDS) {
    assert.equal(frontDeal(need, WHOLE[need]).quote, false, `${need}: its whole answers have a price`);
    for (const { key, kind, answers: offered } of frontQuestions(need, WHOLE[need])) {
      for (const answer of offered) {
        const given = { ...WHOLE[need], [key]: kind === 'many' ? [answer] : answer };
        const unset = UNSET[need][key]?.includes(answer) ?? false;
        assert.equal(frontDeal(need, given).quote, unset, `${need}, ${key}: ${answer}`);
        if (!unset) continue;
        left.push(answer);
        const { sum, note, send } = frontFeeWords(need, given);
        assert.deepEqual([sum.startsWith('From $'), note, send], [true, 'I’ll look at this first and email you one fixed price.', ASK], `${answer}: the fee reads From, and the button asks`);
        assert.equal(chargeWords(need, given), null, `${answer}: and there is no sentence to agree to`);
      }
    }
  }
  assert.deepEqual(left.length, Object.values(UNSET).flatMap((of) => Object.values(of).flat()).length, 'each of them, once');
  const wrong = { ...WHOLE.books, state: 'All of it, but it’s wrong' };
  assert.deepEqual([frontDeal('books', wrong).quote, frontDeal('books', { ...wrong, need: 'Monthly bookkeeping' }).quote], [true, false], 'the catch-up\'s own answers, once no catch-up is asked for');
});

// ── S2 · THE SENTENCES ───────────────────────────────────────────────────────

test('S2 the sentences: the README\'s five, word for word, each for answers that come to it, and at another sum the same words; none where no price is set', () => {
  const said = new Map([...whole(README).matchAll(/^\| (a sum[^|]*|a setup[^|]*|the hour) \| (If Alex [^|]+) \|$/gm)].map((m) => [m[1], m[2]] as const));
  assert.equal(said.size, 5, 'the README holds five');
  const books = { ...WHOLE.books, volume: '51–100', months: ['2026-01', '2026-02', '2026-03'] };
  const cases: readonly (readonly [what: string, need: FrontNeed, answers: FrontAnswers, swap?: readonly (readonly [string, string])[]])[] = [
    ['a sum each month', 'books', { ...books, need: 'Monthly bookkeeping' }],
    ['a sum each month, and catch-up', 'books', books],
    ['a sum once', 'full', { ...WHOLE.full, who: 'Just me' }],
    ['a setup for a business', 'full', WHOLE.full],
    ['the hour', 'upkeep', WHOLE.upkeep],
    ['a sum each month', 'upkeep', { ...WHOLE.upkeep, plan: '$99 a month' }, [['$250 that day', '$99 that day'], ['$250 every', '$99 every']]],
    ['a sum once', 'books', { ...books, need: 'Catch-up only' }, [['$1,950', '$600']]],
    ['a sum once', 'partial', WHOLE.partial, [['$1,950', '$1,250']]],
    ['a setup for a business', 'partial', { ...WHOLE.partial, parts: ['Travel booking'], who: 'My customers too' }, [['$1,950', '$900']]],
  ];
  for (const [what, need, answers, swap = []] of cases) {
    const sentence = swap.reduce((text, [from, to]) => { assert.equal(count(text, from), 1); return text.split(from).join(to); }, said.get(what) as string);
    assert.equal(chargeWords(need, answers), sentence, `${need}: ${what}`);
  }
  assert.equal(chargeWords('ask', WHOLE.ask), null, 'a question has none');
  assert.equal(chargeWords('books', { ...books, need: 'Catch-up only', months: [] }), null, 'nor has catch-up of no month');
  assert.equal(chargeWords('full', { ...WHOLE.full, who: 'My customers too' }), null);
});

// ── S3 · THE QUESTIONS ───────────────────────────────────────────────────────

const keysOf = (need: FrontNeed, answers: FrontAnswers): string => frontQuestions(need, answers).map(({ key }) => key).join(' ');
const CATCH_UP = 'months state papers due';
const COPY = 'goal who where domain have start';

test('S3 the paths: the questions of each service, in order, for each answer that leads to others; what is marked as a form opens, and nothing else', () => {
  assert.deepEqual(FRONT_SERVICES.map(({ need }) => need), [...FRONT_NEEDS]);
  assert.equal(keysOf('books', { need: 'Monthly bookkeeping' }), 'need volume accounts kept tax also note');
  for (const need of ['Catch-up only', 'Both']) assert.equal(keysOf('books', { need }), `need volume accounts ${CATCH_UP} kept tax also note`, need);
  assert.equal(keysOf('full', {}), COPY);
  assert.equal(keysOf('partial', {}), `parts ${COPY}`);
  assert.equal(keysOf('upkeep', {}), 'plan work site');
  for (const [work, more] of [['Keep it updated', 'site'], ['Reconnect a provider', 'site what'], ['Something broke', 'bad site what'], ['A change', 'site what']]) assert.equal(keysOf('upkeep', { work }), `plan work ${more}`, work);
  assert.equal(keysOf('ask', {}), 'story');
  assert.deepEqual(FRONT_NEEDS.map((need) => firstAnswers(need, '2027-05-01')), [
    { need: 'Monthly bookkeeping', volume: 'Up to 50', accounts: '1–4', months: ['2027-01', '2027-02', '2027-03', '2027-04', '2027-05'] }, {}, { parts: ['Travel booking'] }, { plan: '$99 a month' }, {},
  ]);
  // the accounts a copy may need are its parts', and the full setup's are every part's
  const every = ['GitHub', 'Vercel', 'OpenAI or Claude'];
  const have = (need: FrontNeed, parts: readonly string[]): readonly string[] => frontQuestions(need, { parts }).find(({ key }) => key === 'have')?.answers ?? [];
  assert.deepEqual(PARTS.map((part) => have('partial', [part])), [
    [...every, 'Google Cloud', 'LiteAPI', 'Viator', 'None yet'], [...every, 'Plaid', 'None yet'], [...every, 'Plaid', 'None yet'], [...every, 'Plaid', 'tastytrade', 'Finnhub', 'None yet'],
  ]);
  assert.deepEqual([have('full', []), have('partial', PARTS)], Array(2).fill([...every, 'Plaid', 'Google Cloud', 'LiteAPI', 'Viator', 'tastytrade', 'Finnhub', 'None yet']));
  // the line under a question: what the picked answer says there, or the tip
  const hint = (need: FrontNeed, key: string, answers: FrontAnswers): string | null => frontHint(frontQuestions(need, answers).find((question) => question.key === key) ?? assert.fail(key), answers);
  assert.deepEqual([hint('books', 'kept', { kept: 'QuickBooks' }), hint('books', 'kept', { kept: 'Wave' })], ['You’ll invite me as your accountant. It doesn’t use one of your seats.', null]);
  assert.deepEqual([hint('full', 'who', { who: 'My business' }), hint('full', 'who', { who: 'Just me' })], ['Using it in a business needs the $99 a month plan. That covers your license and one hour of my time each month.', null]);
  assert.equal(hint('books', 'accounts', { accounts: '8' }), 'Banks, cards, loans, PayPal and Stripe all count.');
});

test('S3 the months: this year\'s up to this month and all of last year\'s are offered; from January to April last year\'s twelve are marked, and from May this year\'s so far', () => {
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const year = (of: number, to = 12): { month: string; name: string }[] => names.slice(0, to).map((name, i) => ({ month: `${of}-${String(i + 1).padStart(2, '0')}`, name }));
  const marked = (today: string): unknown => firstAnswers('books', today).months;
  for (const [today, now, last, picked] of [
    ['2027-01-04', year(2027, 1), year(2026), year(2026)], ['2027-04-30', year(2027, 4), year(2026), year(2026)], ['2027-05-01', year(2027, 5), year(2026), year(2027, 5)], ['2026-12-29', year(2026), year(2025), year(2026)],
  ] as const) {
    assert.deepEqual(monthYears(today), [{ year: Number(today.slice(0, 4)), months: now }, { year: Number(today.slice(0, 4)) - 1, months: last }], `${today}: offered`);
    assert.deepEqual(marked(today), picked.map(({ month }) => month), `${today}: marked`);
  }
  for (const day of ['a day', '2027-13-01', '2027-00-10', '2027-01-32', '2027-1-4']) assert.throws(() => monthYears(day), refusedBy(FrontServicesError, day), 'a day that is none');
  // in words, each run of them as one
  assert.equal(monthsWords(['2026-01', '2026-02', '2026-03']), 'Jan–Mar 2026');
  assert.equal(monthsWords(['2026-06', '2025-12', '2026-01', '2025-11', '2026-02']), 'Nov 2025–Feb 2026, Jun 2026', 'over a year\'s end, and in any order');
  assert.deepEqual([monthsWords(['2026-06']), monthsWords([])], ['Jun 2026', '']);
  assert.throws(() => monthsWords(['June']), refusedBy(FrontServicesError, 'June'));
});

test('S3 the presses: None of these clears the rest and any other clears it; the last part never goes; a list keeps its own order; what is not offered, and what is not asked, is refused by name', () => {
  const press = (need: FrontNeed, answers: FrontAnswers, key: string, ...presses: readonly string[]): unknown => presses.reduce((now, answer) => pressAnswer(need, now, key, answer, TODAY), answers)[key];
  const books = firstAnswers('books', TODAY);
  assert.deepEqual(press('books', books, 'also', 'Sales tax', 'Payroll'), ['Payroll', 'Sales tax'], 'in the list\'s order, whatever the presses\'');
  assert.deepEqual(press('books', books, 'also', 'Sales tax', 'Payroll', 'None of these'), ['None of these'], 'None of these clears the rest');
  assert.deepEqual(press('books', books, 'also', 'None of these', 'Payroll'), ['Payroll'], 'and any other clears it');
  assert.deepEqual(press('books', books, 'also', 'Payroll', 'Payroll'), [], 'a second press takes an answer back');
  assert.deepEqual(press('full', {}, 'have', 'GitHub', 'None yet'), ['None yet']);
  assert.deepEqual(press('full', {}, 'have', 'None yet', 'Vercel'), ['Vercel']);
  const partial = firstAnswers('partial', TODAY);
  assert.deepEqual(press('partial', partial, 'parts', 'Travel booking'), ['Travel booking'], 'the last part stays');
  assert.deepEqual(press('partial', partial, 'parts', 'Trading', 'Travel booking', 'Trading'), ['Trading'], 'whichever it is');
  assert.deepEqual([press('books', books, 'volume', '51–100'), press('books', books, 'volume', '51–100', '51–100')], ['51–100', '51–100'], 'a pick-one takes the answer pressed, and keeps it');
  const both = { ...books, need: 'Both', months: ['2026-03'] };
  assert.deepEqual(press('books', both, 'months', '2025-12', '2026-01', '2026-03'), ['2025-12', '2026-01'], 'the months in the calendar\'s order');
  for (const [need, answers, key, answer, ...named] of [
    ['books', books, 'volume', 'A few', 'How many transactions a month?', 'A few'], ['books', both, 'months', '2027-01', 'Which months need doing?', '2027-01'], ['books', both, 'months', '2024-12', '2024-12'],
    ['books', books, 'months', '2026-01', 'books', 'months'], ['books', books, 'fee', '1', 'fee'], ['partial', partial, 'have', 'tastytrade', 'tastytrade'], ['full', {}, 'goal', 'words', 'goal', 'words'],
  ] as readonly [FrontNeed, FrontAnswers, string, string, ...string[]][]) assert.throws(() => pressAnswer(need, answers, key, answer, TODAY), (e: unknown) => refusedBy(FrontServicesError, ...named.filter((part) => part !== 'goal' && part !== 'words'))(e), `${need} ${key} ${answer}`);
  assert.equal(typeAnswer('ask', {}, 'story', ' As it is typed ').story, ' As it is typed ');
  assert.throws(() => typeAnswer('books', books, 'volume', '9'), refusedBy(FrontServicesError, 'How many transactions a month?'), 'a pick is not typed');
  assert.throws(() => typeAnswer('upkeep', { work: 'Keep it updated' }, 'what', 'x'), refusedBy(FrontServicesError, 'what'));
});

test('S3 what is sent, and what is missing: only what the answers lead to, trimmed; an account whose part was dropped is not among them; what is missing comes in the order it is asked, and then who asks', () => {
  const nobody: FrontTyped = { name: '', email: '', business: '', web: '', phone: '', website: '' };
  const somebody: FrontTyped = { ...nobody, name: 'Ada', email: 'ada@example.com', business: 'Analytical Engines' };
  const books = firstAnswers('books', TODAY);
  assert.deepEqual(sentAnswers('books', books), { need: 'Monthly bookkeeping', volume: 'Up to 50', accounts: '1–4' }, 'the months are marked, and not sent while they are not asked for');
  assert.deepEqual(sentAnswers('upkeep', { ...WHOLE.upkeep, work: 'Keep it updated', site: '  app.example.com ' }), { plan: '$95 an hour', work: 'Keep it updated', site: 'app.example.com' });
  const have = ['GitHub', 'Plaid', 'tastytrade'];
  const traded = { ...WHOLE.partial, parts: ['Travel booking', 'Trading'], have };
  assert.deepEqual(sentAnswers('partial', traded).have, have);
  const dropped = pressAnswer('partial', traded, 'parts', 'Trading', TODAY);
  assert.deepEqual([dropped.have, sentAnswers('partial', dropped).have], [have, ['GitHub']], 'kept in the form, and not sent');
  assert.deepEqual(sentAnswers('partial', pressAnswer('partial', dropped, 'parts', 'Trading', TODAY)).have, have, 'and there again with its part');
  assert.deepEqual(frontMissing('partial', { ...dropped, have: ['tastytrade'] }, somebody), ['have'], 'with no account left, the question is');
  for (const need of FRONT_NEEDS) assert.deepEqual([frontMissing(need, WHOLE[need], somebody), sentAnswers(need, WHOLE[need])], [[], WHOLE[need]], `${need}: nothing is missing, and all of it is sent`);
  const missing = (need: FrontNeed, answers: FrontAnswers): string => frontMissing(need, answers, nobody).join(' ');
  assert.equal(missing('books', books), 'kept tax also name email business', 'a note is not needed');
  assert.equal(missing('books', { ...books, need: 'Both', months: [] }), `${CATCH_UP} kept tax also name email business`);
  assert.equal(missing('full', {}), `${COPY} name email business`);
  assert.equal(missing('full', { who: 'Just me' }), 'goal where domain have start name email', 'no business is asked for, for the visitor alone');
  assert.equal(missing('partial', firstAnswers('partial', TODAY)), `${COPY} name email business`);
  assert.equal(missing('upkeep', { plan: '$95 an hour', work: 'Something broke' }), 'bad site what name email');
  assert.equal(missing('ask', { story: '   ' }), 'story name email', 'and blanks are no answer');
  assert.deepEqual(frontMissing('ask', WHOLE.ask, { ...somebody, email: '  ' }), ['email']);
  assert.deepEqual(pickedOf(frontQuestions('books', {})[1], { volume: 'A few' }), [], 'what a list does not offer is not picked');
});

// ── S4 · THE CHECK ───────────────────────────────────────────────────────────

const words = (need: FrontNeed, key: string): string => frontQuestions(need, WHOLE[need]).find((question) => question.key === key)?.words ?? assert.fail(`${need} asks ${key}`);

test('S4 the check: a whole set of answers passes as it is; each one missing, and each one wrong, is refused by its question\'s own words', () => {
  for (const need of FRONT_NEEDS) {
    assert.deepEqual(frontCheck({ need, answers: WHOLE[need], today: TODAY }), { held: [], empty: [], wrong: [], answers: WHOLE[need] }, `${need}: whole`);
    const asked = frontQuestions(need, {});
    const boxes = asked.filter(({ kind }) => kind === 'line' || kind === 'text');
    const picks = asked.filter((question) => !boxes.includes(question)).map((question) => question.words);
    assert.deepEqual(frontCheck({ need, answers: {}, today: TODAY }), { held: picks, empty: boxes.filter(({ optional }) => !optional).map((question) => question.words), wrong: [], answers: {} }, `${need}: with none given, each one named`);
  }
  const of = (need: FrontNeed, over: Readonly<Record<string, unknown>>): [held: readonly string[], empty: readonly string[], wrong: readonly string[]] => {
    const { held, empty, wrong } = frontCheck({ need, answers: { ...WHOLE[need], ...over }, today: TODAY });
    return [held, empty, wrong];
  };
  const wrong = (need: FrontNeed, key: string, given: unknown, why: string): void => assert.deepEqual(of(need, { [key]: given }), [[], [], [`${words(need, key)}: ${why}`]], `${need} ${key}: ${JSON.stringify(given)}`);
  // what is missing
  for (const given of [undefined, '', []]) assert.deepEqual(of('books', { also: given }), [[words('books', 'also')], [], []]);
  for (const given of [undefined, '', '  \n ']) assert.deepEqual(of('ask', { story: given }), [[], [words('ask', 'story')], []]);
  assert.deepEqual(of('books', { note: '  ' }), [[], [], []], 'an empty note is no note');
  // a key no question asks, one its answers do not lead to, and a price
  for (const [need, key] of [['books', 'fee'], ['books', 'month_cents'], ['full', 'parts'], ['ask', 'plan']] as const) assert.deepEqual(of(need, { [key]: 1 }), [[], [], [`answers: no question asks "${key}"`]], `${need} ${key}`);
  assert.deepEqual(of('books', { need: 'Monthly bookkeeping' })[2], ['months', 'state', 'papers', 'due'].map((key) => `answers: no question asks "${key}"`), 'the catch-up\'s own, with no catch-up asked for');
  // a pick-one
  wrong('books', 'volume', 'A few', '"A few" is not one of its answers');
  for (const shape of [4, ['Up to 50'], null, { a: 1 }]) wrong('books', 'volume', shape, 'not one of its answers');
  // a list
  wrong('books', 'also', ['Payroll', 'Everything'], 'an answer it does not offer');
  for (const shape of ['Payroll', 7, null, { a: 1 }, ['Payroll', 7]]) wrong('books', 'also', shape, 'an answer it does not offer');
  wrong('books', 'also', ['Payroll', 'Payroll'], 'an answer twice');
  wrong('books', 'also', ['Payroll', 'None of these'], '"None of these" stands alone');
  wrong('full', 'have', ['None yet', 'GitHub'], '"None yet" stands alone');
  wrong('partial', 'have', ['GitHub', 'LiteAPI'], 'an answer it does not offer');
  assert.deepEqual(frontCheck({ need: 'books', answers: { ...WHOLE.books, also: ['Sales tax', 'Payroll'] }, today: TODAY }).answers.also, ['Payroll', 'Sales tax'], 'and is kept in its own order');
  // the months
  wrong('books', 'months', ['2026-01', 'June'], '"June" is not a month');
  wrong('books', 'months', ['2027-01'], 'a month after this one');
  wrong('books', 'months', ['2023-12'], 'a month before January 2024');
  wrong('books', 'months', ['2026-01', '2026-01'], 'an answer twice');
  assert.deepEqual(frontCheck({ need: 'books', answers: { ...WHOLE.books, months: ['2026-12', '2024-01'] }, today: TODAY }).answers.months, ['2024-01', '2026-12'], 'the first and the last it takes, in order');
  // a box
  wrong('upkeep', 'site', 'x'.repeat(256), 'more than 255 characters');
  wrong('ask', 'story', 'x'.repeat(2001), 'more than 2000 characters');
  for (const shape of [7, ['words'], null]) wrong('ask', 'story', shape, 'not words');
  assert.equal(frontCheck({ need: 'ask', answers: { story: ` ${'x'.repeat(2000)} ` }, today: TODAY }).answers.story, 'x'.repeat(2000), 'trimmed, then measured');
});

// ── S5 · THE ROUTES ──────────────────────────────────────────────────────────

type Row = { readonly id: string; readonly createdAt: Date } & Readonly<Record<'name' | 'email' | 'need' | 'ipHash', string>> & { readonly business: string | null; readonly referralSource: string | null; readonly answers: Record<string, unknown> };
type Order = Record<string, unknown>;
const rows: Row[] = [];
const orders: Order[] = [];
const letters: TransactionalEmailInput[] = [];
const limits: { key: string; options: unknown }[] = [];
/** Everything asked of the stand-ins, in order. */
const went: string[] = [];
/** The limit that is over, by how its key opens; the mail that is down; and the database that does not answer. */
let over: string | null = null;
let down = false;
let out = false;
const reach = (): void => { if (out) throw new Error('the database is down'); };
function clear(): void { for (const list of [rows, orders, letters, limits, went]) list.length = 0; }
const idOf = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** The limiter's error as the routes read it: its class, and the seconds it carries. */
class StandInLimit extends Error { readonly name = 'RateLimitError'; readonly retryAfterSeconds = 60; }
const fits = (order: Order, where: Readonly<Record<string, unknown>>): boolean => Object.entries(where).every(([column, want]) => (typeof want === 'object' && want !== null && 'in' in want ? (want.in as unknown[]).includes(order[column]) : order[column] === want));
const tables = {
  proposals: {
    create: async ({ data }: { data: Omit<Row, 'id' | 'createdAt'> }) => { went.push('request written'); const row = { id: idOf(rows.length + 1), createdAt: new Date('2026-12-29T10:00:00.000Z'), ...data }; rows.push(row); return row; },
    findUnique: async ({ where }: { where: { id: string } }) => { reach(); went.push('request read'); return rows.find((row) => row.id === where.id) ?? null; },
  },
  service_orders: {
    create: async ({ data }: { data: Order }) => { went.push('order written'); orders.push({ id: `order-${orders.length + 1}`, state: 'open', payment_method: null, card_brand: null, card_last4: null, charge_words: null, terms_day: null, agreed_at: null, found: null, ...data }); return {}; },
    findUnique: async ({ where }: { where: Order }) => { went.push('order read'); return orders.find((order) => fits(order, where)) ?? null; },
    updateMany: async ({ where, data }: { where: Order; data: Order }) => { const held = orders.filter((order) => fits(order, where)); went.push(`${held.length} moved`); held.forEach((order) => Object.assign(order, data)); return { count: held.length }; },
  },
};
/** Both routes and the letter, loaded over the stand-ins: each is put where the loader keeps a module it has read, before they are read. */
const req = createRequire(resolve(ROOT, 'package.json'));
const standIn = (file: string, exports: object): void => {
  const name = req.resolve(file);
  assert.equal(req.cache[name], undefined, `${file} has not been read yet`);
  req.cache[name] = { id: name, filename: name, loaded: true, exports } as unknown as NodeJS.Module;
};
standIn('./src/lib/prisma.ts', { prisma: { ...tables, $transaction: async (run: (tx: typeof tables) => Promise<unknown>) => { reach(); went.push('begin'); const done = await run(tables); went.push('end'); return done; } } });
standIn('./src/lib/rateLimit.ts', { RateLimitError: StandInLimit, rateLimit: async (key: string, options: unknown) => { limits.push({ key, options }); went.push(`limit ${key.split(':')[0]}`); if (over !== null && key.startsWith(over)) throw new StandInLimit('over the limit'); } });
standIn('./src/lib/email.ts', { sendTransactionalEmail: async (letter: TransactionalEmailInput) => { went.push('letter'); if (down) throw new Error('the mail is down'); letters.push(letter); return { id: 'made-up-letter' }; } });
type Route = { POST: (request: Request) => Promise<Response> };
const ROUTES: Readonly<Record<string, Route>> = { [PROPOSALS_API]: req('./src/app/api/proposals/route.ts') as Route, [FRONT_ADD_API]: req('./src/app/api/proposals/add/route.ts') as Route };
const { requestSeal, requestSealHolds, frontRequestCheck } = req('./src/lib/frontRequests.ts') as typeof import('../frontRequests');
const { LETTERS_AN_HOUR, LETTER_WAIT_MS, requestEmail, sendRequestMail } = req('./src/lib/requestMail.ts') as typeof import('../requestMail');

const ADDRESS = '192.0.2.7';
interface Answered { readonly status: number; readonly answer: Record<string, unknown> }
const sentTo = (address: string, body: unknown): Promise<Response> => ROUTES[address].POST(new Request(`https://example.com${address}`, { method: 'POST', headers: { 'x-forwarded-for': ADDRESS }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
async function posted(address: string, body: unknown): Promise<Answered> {
  const response = await sentTo(address, body);
  return { status: response.status, answer: await response.json() as Record<string, unknown> };
}
/** What the console is told while something runs, kept off the screen. */
async function told(run: () => Promise<unknown>): Promise<unknown[][]> {
  const real = console.error;
  const lines: unknown[][] = [];
  console.error = (...line: unknown[]) => { lines.push(line); };
  try { await run(); } finally { console.error = real; }
  return lines;
}
const WHO = { name: 'Ada Lovelace', email: 'ada@example.com' };
const BUSINESS = 'Analytical Engines';
/** Whom each service asks about: a business and a site where it does, and a phone. */
const ASKED: Readonly<Record<FrontNeed, Readonly<Record<string, string>>>> = {
  books: { business: BUSINESS, web: 'example.com', phone: '+00 0000 0000' }, full: { business: BUSINESS }, partial: { web: 'example.com' }, upkeep: { phone: '+00 0000 0000' }, ask: {},
};
const bodyOf = (need: FrontNeed, more: Readonly<Record<string, unknown>> = {}): Record<string, unknown> => ({ ...WHO, ...ASKED[need], need, answers: WHOLE[need], website: '', ...more });
/** Each one's order, in cents. */
const SUMS: Readonly<Record<FrontNeed, Order>> = {
  books: { once_cents: 31200, month_cents: 19500, hour_cents: null, month_later: false, quote: false },
  full: { once_cents: 195000, month_cents: 9900, hour_cents: null, month_later: true, quote: false },
  partial: { once_cents: 125000, month_cents: null, hour_cents: null, month_later: false, quote: false },
  upkeep: { once_cents: null, month_cents: null, hour_cents: 9500, month_later: false, quote: false },
  ask: { once_cents: null, month_cents: null, hour_cents: null, month_later: false, quote: false },
};
const OPEN = { state: 'open', payment_method: null, card_brand: null, card_last4: null, charge_words: null, terms_day: null, agreed_at: null, found: null };
const LIMITED = { status: 429, answer: { error: 'Too many submissions — please try again later.' } };
const GONE = { status: 404, answer: { error: 'That request was not found. Please send it again.' } };
const STALE = { status: 409, answer: { error: 'This page is out of date. Please reload it and send your request again.' } };
const OK = { status: 200, answer: { ok: true } };
const CARD: FrontCardSaved = { paymentMethod: 'pm_made_up_for_the_test', brand: 'visa', last4: '0000' };
/** A request that is in, by its key and its seal; and a card for it, on the sentence its answers come to. */
async function inFor(need: FrontNeed, more: Readonly<Record<string, unknown>> = {}): Promise<{ id: string; seal: string }> {
  const { status, answer } = await posted(PROPOSALS_API, bodyOf(need, more));
  assert.equal(status, 200, JSON.stringify(answer));
  return { id: String(answer.id), seal: String(answer.seal) };
}
const cardFor = (need: FrontNeed, kept: { id: string; seal: string }, more: Readonly<Record<string, unknown>> = {}): Record<string, unknown> => ({ ...kept, card: CARD, charge: chargeWords(need, WHOLE[need]), terms: SERVICE_TERMS_DAY, ...more });

test('S5 the request route\'s order: a filled honeypot answers ok and nothing is asked or written; the limit comes before the parse; then the request and its order in one write, and only then the letter', async () => {
  clear();
  assert.deepEqual([await posted(PROPOSALS_API, bodyOf('full', { website: 'https://example.com' })), went], [OK, []], 'the honeypot: ok, and the limiter not asked');
  over = 'proposal:';
  try { assert.deepEqual([await posted(PROPOSALS_API, { need: 'retainer' }), went], [LIMITED, ['limit proposal']], 'over the limit: refused for that, though the body would not have parsed'); } finally { over = null; }
  clear();
  assert.deepEqual([(await posted(PROPOSALS_API, { need: 'retainer' })).status, went], [400, ['limit proposal']], 'under it, the parse refuses the same body, and nothing is written');
  assert.equal((await posted(PROPOSALS_API, 'not a body')).status, 400);
  clear();
  const { status, answer } = await posted(PROPOSALS_API, bodyOf('books'));
  assert.deepEqual([status, answer], [200, { ok: true, id: idOf(1), seal: requestSeal(idOf(1)) }]);
  assert.deepEqual(went, ['limit proposal', 'begin', 'request written', 'order written', 'end', 'limit request-mail', 'letter']);
  const hash = createHmac('sha256', 'made up for the test').update(ADDRESS).digest('hex');
  assert.deepEqual(limits, [{ key: `proposal:${hash}`, options: { limit: 5, windowSeconds: 3600 } }, { key: 'request-mail', options: { limit: 30, windowSeconds: 3600 } }]);
  assert.ok(!JSON.stringify([rows, orders, letters, limits]).includes(ADDRESS), 'the address is kept as its hash, and nowhere else');
});

test('S5 what is stored: each of the five under its need, with its answers and its order in cents; no price is taken from a visitor; a business, a site and a phone only where they are asked for', async () => {
  for (const need of FRONT_NEEDS) {
    clear();
    const { business, ...beside } = ASKED[need];
    const priced = { once_cents: 1, month_cents: 1, hour_cents: 1, quote: false, month_later: false, price: 1, state: 'ready', payment_method: CARD.paymentMethod };
    assert.equal((await posted(PROPOSALS_API, bodyOf(need, priced))).status, 200, `${need}: taken`);
    const { ipHash, id, createdAt, ...row } = rows[0];
    assert.match(ipHash, /^[0-9a-f]{64}$/);
    assert.deepEqual([rows.length, id, typeof createdAt, row], [1, idOf(1), 'object', { ...WHO, business: business ?? null, need, answers: { ...WHOLE[need], ...beside }, referralSource: null }], `${need}: the request`);
    assert.deepEqual(orders, [{ id: 'order-1', proposal_id: idOf(1), ...OPEN, ...SUMS[need] }], `${need}: its order, and nothing of the visitor's in it`);
    const [question] = frontQuestions(need, WHOLE[need]);
    const without = Object.fromEntries(Object.entries(WHOLE[need]).filter(([key]) => key !== question.key));
    const refused = await posted(PROPOSALS_API, bodyOf(need, { answers: { ...without, month_cents: 1 } }));
    assert.deepEqual([refused.status, refused.answer.error, rows.length], [400, 'Invalid submission', 1], `${need}: a missing answer, and a price among the answers`);
    const { held, empty, wrong } = frontCheck({ need, answers: { ...without, month_cents: 1 }, today: TODAY });
    assert.deepEqual(refused.answer.issues, [...held.map((one) => `${one}: required`), ...empty.map((one) => `${one}: required`), ...wrong], `${need}: each by name`);
  }
  // an order whose price is not set, and one where a plan starts later
  clear();
  await inFor('upkeep', { answers: { ...WHOLE.upkeep, plan: '$99 a month', work: 'A change', bad: undefined } });
  assert.deepEqual([orders[0].month_cents, orders[0].quote], [9900, true], 'the sums of a quote are where it starts');
  // who is asked, and who is not
  const refused = async (need: FrontNeed, more: Readonly<Record<string, unknown>>): Promise<unknown> => { clear(); const { status, answer } = await posted(PROPOSALS_API, bodyOf(need, more)); assert.deepEqual([status, went], [400, ['limit proposal']]); return answer.issues; };
  assert.deepEqual(await refused('books', { business: undefined }), ['Business name: required']);
  assert.deepEqual(await refused('full', { business: undefined }), ['Business name: required']);
  assert.deepEqual(await refused('partial', { business: BUSINESS }), ['Business name: not asked for this service'], 'a setup for the visitor alone');
  assert.deepEqual(await refused('upkeep', { web: 'example.com' }), ['Website or Instagram: not asked for this service']);
  for (const [field, longest] of [['web', 255], ['phone', 40], ['business', 0]] as const) assert.match(String((await refused('books', { [field]: 'x'.repeat(longest === 0 ? 0 : longest + 1) }) as string[])[0]), new RegExp(`^${field}: `), `${field}: too long, or empty`);
  assert.deepEqual(frontRequestCheck({ need: 'books', answers: WHOLE.books, business: BUSINESS, web: 'example.com' }, TODAY).answers, { ...WHOLE.books, web: 'example.com' });
  // a word the form does not send
  for (const word of ['retainer', 'close', 'Books']) assert.match(String((await refused('books', { need: word }) as string[])[0]), /^need: Invalid enum value/, word);
});

test('S5 the add route\'s order: the limit before the parse, twenty an hour for each address; then the shape, then the seal, and only then a read; a wrong seal and a request that is not there have one answer', async () => {
  clear();
  over = 'proposal-add:';
  try {
    assert.deepEqual([await posted(FRONT_ADD_API, 'not a body'), went], [LIMITED, ['limit proposal-add']], 'over the limit: refused for that, and the body not read');
    assert.equal((await sentTo(FRONT_ADD_API, 'not a body')).headers.get('Retry-After'), '60', 'and it says when to come back');
  } finally { over = null; }
  assert.deepEqual(limits.slice(1), [{ key: `proposal-add:${createHmac('sha256', 'made up for the test').update(ADDRESS).digest('hex')}`, options: { limit: 20, windowSeconds: 3600 } }]);
  clear();
  assert.deepEqual([(await posted(FRONT_ADD_API, 'not a body')).status, went], [400, ['limit proposal-add']]);
  const kept = await inFor('books');
  const other = await inFor('books');
  for (const seal of [other.seal, '', 'f'.repeat(64), kept.seal.toUpperCase(), kept.seal.slice(1)]) {
    went.length = 0;
    assert.deepEqual([await posted(FRONT_ADD_API, cardFor('books', { id: kept.id, seal })), went], [GONE, ['limit proposal-add']], `a wrong seal, before any read: ${seal}`);
  }
  assert.deepEqual(await posted(FRONT_ADD_API, cardFor('books', { id: idOf(99), seal: requestSeal(idOf(99)) })), GONE, 'and a request that is not there');
  assert.deepEqual(await posted(FRONT_ADD_API, { id: idOf(99), seal: requestSeal(idOf(99)), found: 'Google' }), GONE);
  assert.ok(orders.every((order) => order.state === 'open' && order.found === null), 'and nothing is kept');
  // the seal is one request's: it holds for no other, and is no other signature's
  assert.match(kept.seal, /^[0-9a-f]{64}$/);
  assert.deepEqual([requestSealHolds(kept.id, kept.seal), requestSealHolds(other.id, kept.seal), verifyCookie(`front-request:${kept.id}.${kept.seal}`), verifyCookie(`${kept.id}.${kept.seal}`)], [true, false, null, null]);
});

test('S5 the add route\'s shapes: a card number where the payment method goes, one field more, both at once, or an answer not offered is refused, and nothing is read', async () => {
  clear();
  const kept = await inFor('books');
  const shapes: readonly (readonly [what: string, body: unknown])[] = [
    ['a card number', cardFor('books', kept, { card: { ...CARD, paymentMethod: '0000000000000000' } })],
    ['another of Stripe\'s names', cardFor('books', kept, { card: { ...CARD, paymentMethod: 'tok_made_up_for_the_test' } })],
    ['a number beside the card', cardFor('books', kept, { card: { ...CARD, number: '0000000000000000' } })],
    ['more digits than four', cardFor('books', kept, { card: { ...CARD, last4: '00000' } })],
    ['a brand in words of its own', cardFor('books', kept, { card: { ...CARD, brand: 'Visa <b>' } })],
    ['a price', cardFor('books', kept, { month_cents: 1 })],
    ['no sentence', cardFor('books', kept, { charge: undefined })],
    ['a sentence that is none', cardFor('books', kept, { charge: null })],
    ['an id that is none', cardFor('books', { ...kept, id: 'made-up' })],
    ['a card and an answer at once', cardFor('books', kept, { found: 'Google' })],
    ['an answer not offered', { ...kept, found: 'A billboard' }],
    ['an answer and one field more', { ...kept, found: 'Google', note: 'x' }],
    ['no body', null], ['a list', []],
  ];
  for (const [what, body] of shapes) {
    went.length = 0;
    const { status, answer } = await posted(FRONT_ADD_API, body);
    assert.deepEqual([status, answer.error, went], [400, 'Invalid submission', ['limit proposal-add']], what);
  }
  assert.deepEqual([orders[0].state, orders[0].payment_method, letters.length], ['open', null, 1], 'nothing is kept, and no letter goes');
});

test('S5 a card kept: on the server\'s own sentence, for its own order, with the day and the instant; the request itself is not touched; another price, or older terms, is refused and nothing is kept', async () => {
  for (const need of ['books', 'full', 'partial', 'upkeep'] as const) {
    clear();
    const kept = await inFor(need);
    const before = structuredClone(rows);
    // the page is out of date: another sentence, other terms
    for (const [what, more] of [['another price', { charge: chargeWords(need, WHOLE[need])?.replace(/\$[\d,]+/, '$1') }], ['one word of it changed', { charge: `${chargeWords(need, WHOLE[need])} ` }], ['the terms of another day', { terms: '2026-12-28' }]] as const) {
      assert.deepEqual([await posted(FRONT_ADD_API, cardFor(need, kept, more)), orders], [STALE, [{ id: 'order-1', proposal_id: kept.id, ...OPEN, ...SUMS[need] }]], `${need}: ${what}`);
    }
    went.length = 0;
    letters.length = 0;
    assert.deepEqual(await posted(FRONT_ADD_API, cardFor(need, kept)), OK, need);
    assert.deepEqual(went, ['limit proposal-add', 'request read', 'order read', '1 moved', 'limit request-mail', 'letter', 'limit client-mail', 'letter']); // SERVICE-PAY-02 (2026-12-29): re-pointed — a request's first card is told to the owner, and then to the client
    const { agreed_at: at, ...order } = orders[0];
    assert.ok(at instanceof Date && Math.abs(Date.now() - at.getTime()) < 60_000, 'the instant');
    assert.deepEqual(order, { id: 'order-1', proposal_id: kept.id, ...SUMS[need], state: 'ready', payment_method: CARD.paymentMethod, card_brand: 'visa', card_last4: '0000', charge_words: chargeWords(need, WHOLE[need]), terms_day: new Date('2026-12-29T00:00:00.000Z'), found: null }, `${need}: the order, ready`);
    assert.deepEqual(rows, before, 'the request as it was');
    assert.deepEqual([letters.length, letters[0].subject, letters[1].subject, letters[1].to], [2, `Card saved: ${needWords(need)}, Ada Lovelace`, 'I got your request', 'ada@example.com']); // SERVICE-PAY-02 (2026-12-29): re-pointed — the client's own beside it
  }
  // another card takes the place of the one before it; and how the visitor found the site goes on the order
  const [{ id }] = rows;
  const kept = { id, seal: requestSeal(id) };
  assert.deepEqual(await posted(FRONT_ADD_API, cardFor('upkeep', kept, { card: { ...CARD, last4: '1111' } })), OK);
  assert.deepEqual([orders[0].card_last4, orders[0].state], ['1111', 'ready']);
  for (const found of FRONT_FOUND) assert.deepEqual([await posted(FRONT_ADD_API, { ...kept, found }), orders[0].found, orders[0].state], [OK, found, 'ready']);
  assert.equal(letters.length, 3, 'an answer sends no letter'); // SERVICE-PAY-02 (2026-12-29): re-pointed — two for the first card, and the owner's alone for the second
  // a sum changed under the sentence: the order is not the one it speaks of
  orders[0].hour_cents = 1;
  assert.deepEqual([await posted(FRONT_ADD_API, cardFor('upkeep', kept)), orders[0].card_last4], [STALE, '1111']);
  // no card is kept where no price is set, nor on a question
  clear();
  const quote = await inFor('full', { answers: { ...WHOLE.full, where: 'Somewhere else' } });
  const ask = await inFor('ask');
  for (const held of [quote, ask]) assert.deepEqual(await posted(FRONT_ADD_API, cardFor('full', held)), STALE);
  assert.ok(orders.every((order) => order.state === 'open' && order.payment_method === null));
  assert.deepEqual([await posted(FRONT_ADD_API, { ...ask, found: 'Reddit' }), orders[1].found], [OK, 'Reddit'], 'and an answer is');
});

test('S5 a changed request: it takes the place of the one before it, whose order is shut to a card and an answer; a seal that does not hold shuts nothing, and the request is kept as a new one', async () => {
  clear();
  const first = await inFor('books');
  assert.deepEqual(await posted(FRONT_ADD_API, cardFor('books', first)), OK);
  const second = await inFor('books', { replaces: first });
  assert.deepEqual([orders.map(({ state }) => state), rows.length], [['replaced', 'open'], 2], 'a ready one too');
  assert.deepEqual(letters.map(({ subject }) => subject), ['New request: Bookkeeping, Ada Lovelace', 'Card saved: Bookkeeping, Ada Lovelace', 'I got your request', 'Changed request: Bookkeeping, Ada Lovelace']); // SERVICE-PAY-02 (2026-12-29): re-pointed — the client's own among them
  for (const body of [cardFor('books', first), { ...first, found: 'Google' }]) assert.deepEqual(await posted(FRONT_ADD_API, body), STALE, 'nothing is added to the one before');
  // a seal that does not hold; one of a request that is not there; and one already shut
  for (const [what, replaces] of [['another\'s seal', { id: second.id, seal: first.seal }], ['none there', { id: idOf(99), seal: requestSeal(idOf(99)) }], ['shut already', first]] as const) {
    letters.length = 0;
    const states = orders.map(({ state }) => state);
    await inFor('full', { replaces });
    assert.deepEqual([orders.slice(0, -1).map(({ state }) => state), orders[orders.length - 1].state, letters[0].subject], [states, 'open', 'New request: Full setup, Ada Lovelace'], what);
  }
  const { status, answer } = await posted(PROPOSALS_API, bodyOf('books', { replaces: { ...first, state: 'open' } }));
  assert.deepEqual([status, (answer.issues as string[])[0].startsWith('replaces: ')], [400, true], 'and one field more is refused');
});

test('S5 the letter that fails: the request stands, and the visitor is answered as before; what went wrong is logged with its class and the request\'s id, and nothing of the visitor\'s', async () => {
  clear();
  down = true;
  try {
    const lines = await told(async () => assert.deepEqual(await posted(PROPOSALS_API, bodyOf('books')), { status: 200, answer: { ok: true, id: idOf(1), seal: requestSeal(idOf(1)) } }));
    assert.deepEqual([rows.length, orders.length, letters.length], [1, 1, 0]);
    assert.deepEqual(lines, [['[proposals] the letter to the owner was NOT sent — the request stands:', { errorClass: 'Error', message: 'the mail is down', request: idOf(1) }]]);
    assert.deepEqual((await told(async () => assert.deepEqual(await posted(FRONT_ADD_API, cardFor('books', { id: idOf(1), seal: requestSeal(idOf(1)) })), OK))).length, 2); // SERVICE-PAY-02 (2026-12-29): re-pointed — the owner's and the client's, each logged
    assert.equal(orders[0].state, 'ready', 'and so does a card');
  } finally { down = false; }
  over = 'request-mail';
  try {
    const lines = await told(async () => assert.equal((await posted(PROPOSALS_API, bodyOf('ask'))).status, 200));
    assert.deepEqual([rows.length, letters.length, (lines[0][1] as Record<string, unknown>).errorClass], [2, 0, 'RateLimitError'], 'the thirty-first of an hour is not sent, and says so');
  } finally { over = null; }
});

test('S5 a database that does not answer, and a site with no secret: both routes say that something broke, and log it by name; nothing is kept, and no letter goes', async () => {
  clear();
  const kept = await inFor('books');
  const [order] = structuredClone(orders);
  const broken = async (why: string): Promise<void> => {
    went.length = 0;
    letters.length = 0;
    for (const [address, body, named] of [[PROPOSALS_API, bodyOf('full'), 'Proposal intake error:'], [FRONT_ADD_API, cardFor('books', kept), 'Proposal add error:']] as const) {
      const lines = await told(async () => { const { status, answer } = await posted(address, body); assert.deepEqual([status, String(answer.error).startsWith('Something broke on our side')], [500, true], `${address}: ${why}`); });
      assert.deepEqual([lines.length, lines[0][0], (lines[0][1] as Error).message.includes(why)], [1, named, true]);
    }
    assert.deepEqual([rows.length, orders, letters], [1, [order], []], why);
  };
  out = true;
  try { await broken('the database is down'); } finally { out = false; }
  const secret = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  try {
    await broken('JWT_SECRET');
    assert.deepEqual(went, [], 'and the limiter is not asked');
    assert.throws(() => requestSeal(kept.id), (e: unknown) => e instanceof Error && e.name === 'FrontRequestsError' && e.message.includes('JWT_SECRET'), 'there is no seal without it');
  } finally { process.env.JWT_SECRET = secret; }
});

/** An older service's answers with every required one given: a pick's first that opens no follow-up, a count each, a text. */
function complete(need: ServiceNeed): Answers {
  let answers: Answers = startAnswers(need);
  for (const q of SERVICE_QUESTIONS[need].filter((asks) => asks.required)) {
    const opens = (a: string): boolean => q.follow !== undefined && q.follow.when.includes(a);
    if (q.kind === 'one') answers = { ...answers, [q.key]: q.answers.filter((a) => !opens(a))[0] };
    else if (q.kind === 'many') answers = { ...answers, [q.key]: [q.answers.filter((a) => !opens(a) && !q.alone.includes(a))[0]] };
    else if (q.kind === 'counts') answers = { ...answers, [q.key]: Object.fromEntries(q.parts.map((part, i) => [part.key, String(i + 1)])) };
    else answers = { ...answers, [q.key]: 'Made up for the test' };
  }
  return answers;
}
const CORE: CoreAnswers = { ...CORE_START, ...WHO, business: BUSINESS, role: 'I decide' };

test('S5 the six older kinds: stored as before, with no order and no seal, and the owner is told', async () => {
  for (const need of SERVICE_NEEDS) {
    clear();
    const body = proposalBody(need, CORE, complete(need), '');
    assert.deepEqual(await posted(PROPOSALS_API, body), { status: 200, answer: { ok: true, id: idOf(1) } }, `${need}: taken, and no seal`);
    const { ipHash, id, createdAt, ...row } = rows[0];
    assert.deepEqual([typeof ipHash, typeof id, typeof createdAt, row], ['string', 'string', 'object', { ...WHO, business: BUSINESS, need, answers: proposalCheck(body).answers, referralSource: null }], `${need}: as before`);
    assert.deepEqual([orders, letters.map(({ subject }) => subject)], [[], [`New request: ${needWords(need)}, Ada Lovelace`]], `${need}: no order`);
    assert.deepEqual(went, ['limit proposal', 'begin', 'request written', 'end', 'limit request-mail', 'letter']);
  }
  clear();
  const { status, answer } = await posted(PROPOSALS_API, { ...proposalBody('setup', CORE, complete('setup'), ''), business: undefined });
  assert.deepEqual([status, (answer.issues as string[])[0].startsWith('business: '), rows], [400, true, []], 'and they still need a business name');
});

// ── a part, and the state, run by hand ───────────────────────────────────────

/** React as every part reads its hooks from it: the one module. */
const react = req('react') as Record<string, unknown>;
const HOOKS = ['useState', 'useRef', 'useCallback', 'useMemo', 'useEffect'] as const;
/** A part, or a hook, run by hand: its state is kept here from one draw to the next, and its effects are listed and run only when a test runs one. React's own hooks are put back after every draw. */
function byHand<T>(part: () => T): { readonly now: () => T; readonly effects: readonly (() => unknown)[] } {
  const held: unknown[] = [];
  const effects: (() => unknown)[] = [];
  const real = Object.fromEntries(HOOKS.map((name) => [name, react[name]]));
  const now = (): T => {
    let at = 0;
    const seat = (first: () => unknown): number => { at += 1; if (at > held.length) held.push(first()); return at - 1; };
    effects.length = 0;
    Object.assign(react, {
      useState: (first: unknown) => {
        const i = seat(() => (typeof first === 'function' ? (first as () => unknown)() : first));
        return [held[i], (next: unknown) => { held[i] = typeof next === 'function' ? (next as (was: unknown) => unknown)(held[i]) : next; }];
      },
      useRef: (first: unknown) => held[seat(() => ({ current: first }))],
      useCallback: (same: unknown) => same,
      useMemo: (make: () => unknown) => make(),
      useEffect: (effect: () => unknown) => { effects.push(effect); },
    });
    try { return part(); } finally { Object.assign(react, real); }
  };
  return { now, effects };
}
/** The props a drawn tree hands each of a kind of part it holds. */
function propsAll<P>(tree: unknown, part: unknown): P[] {
  const all = (node: unknown): React.ReactElement<{ children?: unknown }>[] => (Array.isArray(node) ? node.flatMap(all) : React.isValidElement<{ children?: unknown }>(node) ? [node, ...all(node.props.children)] : []);
  return all(tree).filter((element) => element.type === part).map((element) => element.props as P);
}
function propsOf<P>(tree: unknown, part: unknown): P {
  const found = propsAll<P>(tree, part);
  assert.equal(found.length, 1, 'the part stands in the tree, once');
  return found[0];
}
/** The props of each of one of the page's own tags in a tree, the parts it meets drawn on the way. */
const tagsOf = (node: unknown, tag: string): Record<string, unknown>[] => {
  if (Array.isArray(node)) return node.flatMap((one) => tagsOf(one, tag));
  if (!React.isValidElement<{ children?: unknown }>(node)) return [];
  if (typeof node.type === 'function') return tagsOf((node.type as (props: object) => unknown)(node.props), tag);
  return [...(node.type === tag ? [node.props as Record<string, unknown>] : []), ...tagsOf(node.props.children, tag)];
};
const until = async (done: () => boolean): Promise<void> => { for (let i = 0; i < 200 && !done(); i += 1) await new Promise((next) => { setImmediate(next); }); assert.ok(done(), 'it is answered'); };

// ── S6 · THE FORMS' STATE ────────────────────────────────────────────────────

interface Send { readonly to: string; readonly body: Record<string, unknown> }
/** The forms' state, run by hand, with the network stood in for: what it sends is handed to the two routes. */
async function withForms(run: (forms: { now: () => FrontRequest; sends: Send[]; fill: (need: FrontNeed) => void; press: (need: FrontNeed) => Promise<Send[]> }) => Promise<void>): Promise<void> {
  const real = globalThis.fetch;
  const sends: Send[] = [];
  clear();
  globalThis.fetch = (async (to: string, init: RequestInit) => {
    assert.equal(init.method, 'POST');
    sends.push({ to, body: JSON.parse(String(init.body)) as Record<string, unknown> });
    const { status, answer } = await posted(to, String(init.body));
    return Response.json(answer, { status });
  }) as typeof fetch;
  const { now } = byHand(() => useFrontRequest(TODAY));
  /** Every question of a service answered as WHOLE has it, and who asks. */
  const fill = (need: FrontNeed): void => {
    for (const [field, text] of Object.entries({ ...WHO, ...ASKED[need] })) now().write(field as keyof FrontTyped, text);
    const target = WHOLE[need];
    for (let i = 0; i < 40; i += 1) {
      const answers = now().forms[need].answers;
      const left = frontQuestions(need, answers).find((question) => JSON.stringify(sentAnswers(need, answers)[question.key]) !== JSON.stringify(target[question.key]));
      if (left === undefined) return;
      const want = target[left.key];
      if (left.kind === 'line' || left.kind === 'text') now().type(need, left.key, String(want));
      else if (typeof want === 'string') now().press(need, left.key, want);
      else {
        const picked = pickedOf(left, answers);
        now().press(need, left.key, [...want.filter((answer) => !picked.includes(answer)), ...picked.filter((answer) => !want.includes(answer))][0]);
      }
    }
    assert.fail(`${need} is filled`);
  };
  /** The form's button pressed, and what it sent once that is answered. */
  const press = async (need: FrontNeed): Promise<Send[]> => {
    const from = sends.length;
    now().send(need);
    await until(() => now().sending === null);
    return sends.slice(from);
  };
  try { await run({ now, sends, fill, press }); } finally { globalThis.fetch = real; over = null; }
}

const KEY = 'a made-up key';
/** The site's key for Stripe, set to this or not at all while something runs. No test finds one set. */
function withKey<T>(key: string | null, run: () => T): T {
  if (key !== null) process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = key;
  try { return run(); } finally { delete process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY; }
}
const section = (request: FrontRequest): React.ReactElement => React.createElement(FrontServicesView, { open: null, onOpen: nothing, request, today: TODAY });
/** The rows these words are drawn in as a refusal. */
const refusedIn = (request: FrontRequest, said: string): string[] => withKey(KEY, () => renderToStaticMarkup(section(request))).split('data-service="').slice(1).filter((row) => row.includes(`role="alert">${said}</p>`)).map((row) => row.slice(0, row.indexOf('"')));

test('S6 the button: with something missing it sends nothing and says what, in order; then the request goes before any card is asked for, with who this service asks about, its answers, and no price', async () => {
  await withForms(async ({ now, sends, fill, press }) => {
    assert.deepEqual({ forms: now().forms, who: now().who, sending: now().sending, error: now().error }, frontRequestStart(TODAY), 'as the page opens');
    assert.deepEqual([now().send('books'), now().forms.books.pressed, now().sending, sends], [['kept', 'tax', 'also', 'name', 'email', 'business'], true, null, []], 'nothing is sent with something missing');
    assert.equal(now().forms.full.pressed, false, 'and no other form says so');
    fill('books');
    assert.equal(sends.length, 0, 'nothing is sent before a press');
    now().write('name', ' Ada Lovelace ');
    now().write('web', '');
    const [sent, ...rest] = await press('books');
    assert.deepEqual([sent, rest], [{ to: PROPOSALS_API, body: { ...WHO, business: BUSINESS, phone: ASKED.books.phone, need: 'books', answers: WHOLE.books, website: '' } }, []], 'one request: what was typed, trimmed, and nothing of a site left empty');
    const { step, pressed, kept, found } = now().forms.books;
    assert.deepEqual([step, pressed, kept?.id, kept?.seal, found, now().error], ['card', false, idOf(1), requestSeal(idOf(1)), null, null], 'in, and at its card');
    assert.equal(orders[0].state, 'open');
    // a service that asks for no business and no site sends neither, though they were typed for another
    fill('upkeep');
    const [upkeep] = await press('upkeep');
    assert.deepEqual(Object.keys(upkeep.body).sort(), ['answers', 'email', 'name', 'need', 'phone', 'website']);
    // no card step where no price is set, nor for a question
    fill('ask');
    await press('ask');
    fill('full');
    now().press('full', 'where', 'Somewhere else');
    await press('full');
    assert.deepEqual([now().forms.ask.step, now().forms.full.step, now().forms.upkeep.step], ['sent', 'sent', 'card']);
    assert.deepEqual(rows.map((row) => row.need), ['books', 'upkeep', 'ask', 'full']);
  });
});

test('S6 once is enough: word for word the same is sent once; a change to any answer, or to who asks, goes back to the questions, and is sent in the place of the one before it', async () => {
  await withForms(async ({ now, sends, fill, press }) => {
    fill('books');
    await press('books');
    now().back('books');
    assert.equal(now().forms.books.step, 'form');
    assert.deepEqual([await press('books'), now().forms.books.step], [[], 'card'], 'the same again: nothing is sent, and the card is asked for');
    // a change, at the card
    now().press('books', 'volume', '51–100');
    assert.equal(now().forms.books.step, 'form', 'back to the questions');
    now().press('books', 'volume', 'Up to 50');
    assert.deepEqual([await press('books'), now().forms.books.step], [[], 'card'], 'and changed back, it is the one that is in');
    now().write('phone', '+00 1111 1111');
    assert.equal(now().forms.books.step, 'form', 'who asks counts too');
    const before = now().forms.books.kept;
    const [sent] = await press('books');
    assert.deepEqual([sent.body.phone, sent.body.replaces], ['+00 1111 1111', { id: before?.id, seal: before?.seal }], 'it names the one before it');
    assert.deepEqual([orders.map(({ state }) => state), now().forms.books.kept?.id, now().forms.books.step], [['replaced', 'open'], idOf(2), 'card']);
    // what no one asks here moves nothing: the site is not asked for a question
    fill('ask');
    await press('ask');
    const sofar = sends.length;
    now().write('web', 'other.example.com');
    assert.deepEqual([now().forms.ask.step, now().forms.books.step, sends.length], ['sent', 'form', sofar]);
  });
  // a change while it is on its way: the form stays, to be sent again in the place of the one that went
  await withForms(async ({ now, fill }) => {
    fill('full');
    now().send('full');
    assert.deepEqual([now().sending, now().send('full')], ['full', []], 'one at a time');
    now().press('full', 'start', 'As soon as possible');
    await until(() => now().sending === null);
    assert.deepEqual([now().forms.full.step, now().forms.full.kept?.id, rows.length], ['form', idOf(1), 1]);
  });
});

test('S6 a refusal stays under its own form, in the route\'s own words, its issues after them; an answer that hands back no key is taken as sent, and asks nothing more', async () => {
  await withForms(async ({ now, fill, press }) => {
    fill('full');
    over = 'proposal:';
    await press('full');
    over = null;
    assert.deepEqual([now().error, now().forms.full.step, now().forms.full.kept], [{ need: 'full', words: LIMITED.answer.error }, 'form', null]);
    assert.deepEqual(refusedIn(now(), LIMITED.answer.error), ['full'], 'drawn there, and under no other');
    now().write('email', 'nobody');
    await press('full');
    assert.deepEqual(now().error, { need: 'full', words: 'Invalid submission (email: Invalid email)' });
    now().write('email', WHO.email);
    await press('full');
    assert.deepEqual([now().error, now().forms.full.step], [null, 'card'], 'and sent, the refusal goes');
    // the honeypot's answer
    now().write('website', 'https://example.com');
    fill('ask');
    await press('ask');
    assert.deepEqual([now().forms.ask.step, now().forms.ask.kept, rows.length], ['sent', null, 1]);
    await assert.rejects(now().find('ask', 'Google'), refusedBy(FrontRequestError, 'ask'), 'there is nothing to add to');
  });
});

test('S6 the card and the answer: a card goes with the sentence and the day of the terms, and the form is sent; how the visitor found the site is marked once it is kept; Change my request opens the form as it was left', async () => {
  await withForms(async ({ now, sends, fill, press }) => {
    fill('upkeep');
    await press('upkeep');
    const kept = { id: idOf(1), seal: requestSeal(idOf(1)) };
    // the page is out of date: the refusal stands at the card
    orders[0].hour_cents = 1;
    await now().card('upkeep', CARD);
    assert.deepEqual([now().error, now().forms.upkeep.step, refusedIn(now(), STALE.answer.error)], [{ need: 'upkeep', words: STALE.answer.error }, 'card', ['upkeep']]);
    orders[0].hour_cents = 9500;
    await now().card('upkeep', CARD);
    assert.deepEqual(sends[sends.length - 1], { to: FRONT_ADD_API, body: { ...kept, card: CARD, charge: chargeWords('upkeep', WHOLE.upkeep), terms: SERVICE_TERMS_DAY } });
    assert.deepEqual([now().error, now().forms.upkeep.step, orders[0].state], [null, 'sent', 'ready']);
    const finding = now().find('upkeep', 'YouTube');
    assert.deepEqual([now().sending, now().forms.upkeep.found], ['upkeep', null], 'on its way, and not marked yet');
    await now().find('upkeep', 'Google');
    await finding;
    assert.deepEqual([now().forms.upkeep.found, orders[0].found, sends[sends.length - 1]], ['YouTube', 'YouTube', { to: FRONT_ADD_API, body: { ...kept, found: 'YouTube' } }], 'one at a time');
    over = 'proposal-add:';
    await now().find('upkeep', 'Reddit');
    over = null;
    assert.deepEqual([now().forms.upkeep.found, now().error, refusedIn(now(), LIMITED.answer.error)], ['YouTube', { need: 'upkeep', words: LIMITED.answer.error }, ['upkeep']], 'what is refused is not marked');
    now().again('upkeep');
    assert.deepEqual([now().forms.upkeep.step, now().forms.upkeep.answers, now().error], ['form', { ...WHOLE.upkeep }, null], 'the form, as it was left');
  });
  // which row is open is the section's: one at a time, and a second press shuts it
  const page = byHand(() => FrontServices({ today: TODAY }));
  const open = (): React.ComponentProps<typeof FrontServicesView> => propsOf(page.now(), FrontServicesView);
  assert.deepEqual(['books', 'full', 'full'].map((need) => { open().onOpen(need as FrontNeed); return open().open; }), ['books', 'full', null]);
});

test('S6 the form\'s own submit: the browser\'s is stopped; with something missing the first of it takes the focus; with nothing missing the request goes; and at the card a submit does nothing', async () => {
  await withForms(async ({ now, sends, fill }) => {
    const asked: string[] = [];
    /** A service's form submitted, as a browser hands it over; and what it sought to put the focus on. */
    const submit = (need: FrontNeed): string[] => {
      const sought: string[] = [];
      let stopped = false;
      const request: FrontRequest = { ...now(), send: (of) => { asked.push(of); return now().send(of); } };
      const [form] = byHand(() => tagsOf(tagsOf(section(request), 'div').find((row) => row['data-service'] === need)?.children, 'form')).now();
      (form.onSubmit as (event: object) => void)({ preventDefault: () => { stopped = true; }, currentTarget: { querySelector: (selector: string) => ({ focus: () => { sought.push(selector); } }) } });
      assert.equal(stopped, true);
      return sought;
    };
    assert.deepEqual(submit('books'), ['[name="books-kept"], [name="kept"]'], 'a question\'s own box');
    fill('books');
    now().write('email', '');
    assert.deepEqual(submit('books'), ['[name="books-email"], [name="email"]'], 'and who asks');
    now().write('email', WHO.email);
    assert.deepEqual([submit('books'), now().sending], [[], 'books']);
    await until(() => now().sending === null);
    assert.deepEqual([now().forms.books.step, submit('books'), asked, sends.length], ['card', [], ['books', 'books', 'books'], 1]);
  });
});

// ── S7 · THE CARD STEP ───────────────────────────────────────────────────────

interface Element { readonly type: string; readonly options: Record<string, unknown>; at: unknown; gone: boolean; readonly on: (name: string, run: (event?: unknown) => void) => void; readonly mount: (at: unknown) => void; readonly destroy: () => void }
/** A stand-in Stripe: what it was asked for, and what it answers a card with. */
function stripeOf(answer: () => Promise<unknown>) {
  const keys: string[] = [];
  const boxes: Element[] = [];
  const heard = new Map<string, (event?: unknown) => void>();
  const asked: unknown[] = [];
  const Stripe = (key: string) => {
    keys.push(key);
    const create = (type: string, options: Record<string, unknown>): Element => {
      const box: Element = { type, options, at: null, gone: false, on: (name, run) => { heard.set(`${type} ${name}`, run); }, mount: (at) => { box.at = at; }, destroy: () => { box.gone = true; } };
      boxes.push(box);
      return box;
    };
    return { elements: () => ({ create }), createPaymentMethod: async (given: unknown) => { asked.push(given); return answer(); } };
  };
  return { Stripe, keys, boxes, heard, asked };
}
/** Something run with a stand-in window, taken away after it. */
function inWindow<T>(window: object, run: () => T): T {
  Object.assign(globalThis, { window });
  try { return run(); } finally { Reflect.deleteProperty(globalThis, 'window'); }
}
type ScriptProps = { src: string; strategy: string; onLoad: () => void; onReady: () => void; onError: () => void };
/** The card step for a service that is at it, run by hand; and what leaves it. */
function cardStep(need: FrontNeed, key: string | null = KEY) {
  const left: FrontCardSaved[] = [];
  let backed = 0;
  const start = frontRequestStart(TODAY);
  const request: FrontRequest = {
    ...start, forms: { ...start.forms, [need]: { ...start.forms[need], answers: WHOLE[need], step: 'card' } }, who: { ...start.who, name: ' Ada Lovelace ', email: WHO.email },
    press: nothing, type: nothing, write: nothing, send: () => [], back: () => { backed += 1; }, card: async (_need, saved) => { left.push(saved); }, find: async () => undefined, again: nothing,
  };
  const run = byHand(() => withKey(key, () => FrontCard({ service: frontService(need), request })));
  return { run, left, backs: () => backed, view: (): FrontCardViewProps => propsOf(run.now(), FrontCardView), scripts: (): ScriptProps[] => propsAll<ScriptProps>(run.now(), Script) };
}

test('S7 Stripe\'s script: its one address; no key, a script that failed, and one said to have loaded that is not there, all say so and offer the way back', () => {
  const step = cardStep('books');
  const [script, ...more] = step.scripts();
  assert.deepEqual([script.src, script.strategy, more], ['https://js.stripe.com/v3', 'afterInteractive', []]);
  assert.deepEqual([step.view().failed, step.view().ready], [false, false], 'while it is on its way');
  // each way it may not come
  script.onError();
  assert.deepEqual([step.view().failed, step.scripts()], [true, []], 'it failed');
  for (const said of ['onLoad', 'onReady'] as const) {
    const again = cardStep('books');
    inWindow({}, again.scripts()[0][said]);
    assert.equal(again.view().failed, true, `${said}, and no Stripe on the page`);
    const here = cardStep('books');
    inWindow({ Stripe: nothing }, here.scripts()[0][said]);
    assert.deepEqual([here.view().failed, here.scripts()], [false, []], `${said}, and Stripe is`);
  }
  const unset = cardStep('books', null);
  assert.deepEqual([unset.view().failed, unset.scripts()], [true, []], 'no key: said at once, and no script asked for');
  // what is drawn then
  const drawn = renderToStaticMarkup(React.createElement(FrontCardView, unset.view()));
  assert.ok(drawn.includes('role="alert">The card form didn’t load. I have your request, and I’ll email you within one business day.</p>'));
  assert.deepEqual([count(drawn, '<input'), count(drawn, '<button'), drawn.includes('>Back</button>')], [0, 1, true], 'the one line, and the way back');
  unset.view().onBack();
  assert.equal(unset.backs(), 1);
  // where Stripe is on the page already, no script is asked for
  const there = inWindow({ Stripe: nothing }, () => { const held = cardStep('books'); held.view(); return held; });
  assert.deepEqual([there.scripts(), there.view().failed], [[], false]);
});

/** The step with Stripe's boxes drawn. */
function drawnStep(need: FrontNeed, answer: () => Promise<unknown>) {
  const step = cardStep(need);
  const stripe = stripeOf(answer);
  const places = { number: {}, expiry: {}, cvc: {} };
  const [script] = step.scripts();
  const undo = inWindow({ Stripe: stripe.Stripe }, () => {
    script.onReady();
    const { boxes } = step.view();
    for (const box of ['number', 'expiry', 'cvc'] as const) Object.assign(boxes[box], { current: places[box] });
    return step.run.effects[0]() as () => void;
  });
  const say = (type: string, event: { complete: boolean; error?: { message: string } }): void => stripe.heard.get(`${type} change`)?.(event);
  return { ...step, stripe, places, undo, say };
}
const TYPES = ['cardNumber', 'cardExpiry', 'cardCvc'];

test('S7 the boxes and the button: three boxes of Stripe\'s, each in its place; the button waits for all three, the ZIP and both ticks, and for what is on its way; the boxes go with the step', () => {
  const { stripe, places, view, say, undo } = drawnStep('books', async () => ({}));
  assert.deepEqual([stripe.keys, stripe.boxes.map(({ type }) => type), stripe.boxes.map(({ at }) => at)], [[KEY], TYPES, [places.number, places.expiry, places.cvc]]);
  assert.deepEqual(stripe.boxes.map(({ options }) => options.placeholder), ['Card number', 'MM / YY', 'CVC']);
  assert.deepEqual([view().agreed, view().zip], [[false, false], ''], 'neither box is ticked');
  const give: readonly (readonly [what: string, give: () => void, take: () => void])[] = [
    ...TYPES.map((type) => [type, () => say(type, { complete: true }), () => say(type, { complete: false })] as const),
    ['the ZIP', () => view().onZip(' 00000 '), () => view().onZip('  ')],
    ['the terms', () => view().onAgree([true, view().agreed[1]]), () => view().onAgree([false, view().agreed[1]])],
    ['the charge', () => view().onAgree([view().agreed[0], true]), () => view().onAgree([view().agreed[0], false])],
  ];
  for (const [what, given] of give) { assert.equal(view().ready, false, `before ${what}`); given(); }
  assert.equal(view().ready, true, 'with all of it');
  for (const [what, given, take] of give) { take(); assert.equal(view().ready, false, `without ${what}`); given(); assert.equal(view().ready, true); }
  // what Stripe says of a box is drawn, the first of them, until it is put right
  say('cardCvc', { complete: false, error: { message: 'made up: the CVC' } });
  say('cardNumber', { complete: false, error: { message: 'made up: the number' } });
  assert.equal(view().error, 'made up: the number');
  say('cardNumber', { complete: true });
  say('cardCvc', { complete: true });
  assert.deepEqual([view().error, view().ready], [null, true]);
  undo();
  assert.deepEqual(stripe.boxes.map(({ gone }) => gone), [true, true, true]);
});

test('S7 the press: Stripe is given the card, the name, the email and the ZIP; its id, the brand and the last four are all that leave the step; what Stripe refuses is said in its words, and nothing leaves', async () => {
  let answer: () => Promise<unknown> = async () => ({ paymentMethod: { id: CARD.paymentMethod, card: { brand: 'visa', last4: '0000', exp_year: 2031 }, billing_details: {}, livemode: false } });
  const { stripe, view, say, left } = drawnStep('partial', () => answer());
  TYPES.forEach((type) => say(type, { complete: true }));
  view().onZip(' 00000 ');
  view().onAgree([true, true]);
  view().onSubmit();
  assert.deepEqual([view().sending, view().ready], [true, false], 'on its way');
  await until(() => !view().sending);
  assert.deepEqual(stripe.asked, [{ type: 'card', card: stripe.boxes[0], billing_details: { name: 'Ada Lovelace', email: 'ada@example.com', address: { postal_code: '00000' } } }]);
  assert.deepEqual(left, [CARD], 'and nothing else');
  for (const [what, refuses, says] of [
    ['refused by Stripe', async () => ({ error: { type: 'card_error', message: 'made up: declined' } }), 'made up: declined'],
    ['with no words', async () => ({ error: { type: 'api_error' } }), 'api_error'],
    ['no card in its answer', async () => ({ paymentMethod: { id: CARD.paymentMethod } }), 'Stripe’s answer names no card'],
    ['no answer', async () => { throw new Error('made up: no network'); }, 'made up: no network'],
  ] as const) {
    answer = refuses;
    view().onSubmit();
    await until(() => !view().sending);
    assert.deepEqual([view().error, view().ready, left.length], [says, true, 1], what);
  }
  say('cardNumber', { complete: true });
  assert.equal(view().error, null, 'and goes as the card is typed again');
});

test('S7 a key Stripe will not take, and a box that does not load: named in the console, and the step says the card form did not load', async () => {
  const step = cardStep('full');
  const [script] = step.scripts();
  const lines = await told(async () => inWindow({ Stripe: () => { throw new Error('made up: a bad key'); } }, () => {
    script.onReady();
    const { boxes } = step.view();
    for (const box of Object.values(boxes)) Object.assign(box, { current: {} });
    step.run.effects[0]();
  }));
  assert.deepEqual([step.view().failed, lines.length, String(lines[0][0]).startsWith('FrontCard: ')], [true, 1, true]);
  const drawn = drawnStep('full', async () => ({}));
  assert.equal(drawn.view().failed, false);
  drawn.stripe.heard.get('cardNumber loaderror')?.();
  assert.equal(drawn.view().failed, true);
});

// ── S8 · THE LETTER ──────────────────────────────────────────────────────────

const requestOf = (need: FrontNeed, more: Partial<ProposalInput> = {}) => ({ id: 'made-up', created_at: '2026-12-29T10:00:00.000Z', ...WHO, business: null, need, referral_source: null, answers: WHOLE[need], ...more });

test('S8 the letter: to the owner alone, and the visitor is only its reply-to; its answers are the CRM\'s; every value is escaped, and the subject is one line', async () => {
  const sent: TransactionalEmailInput[] = [];
  const send = async (letter: TransactionalEmailInput): Promise<{ id: string }> => { sent.push(letter); return { id: 'made-up-letter' }; };
  for (const need of FRONT_NEEDS) {
    limits.length = 0;
    const request = requestOf(need);
    assert.deepEqual(await sendRequestMail({ request }, send), { sent: true, id: 'made-up-letter' });
    const { to, replyTo, subject, text } = sent[sent.length - 1];
    assert.deepEqual([to, replyTo, subject], ['owner@example.com', 'ada@example.com', `New request: ${frontService(need).title}, Ada Lovelace`], need);
    assert.deepEqual(limits, [{ key: 'request-mail', options: { limit: LETTERS_AN_HOUR, windowSeconds: 3600 } }]);
    assert.ok(text.includes(dealWords(need, WHOLE[need])), `${need}: the deal, in one line`);
    const [row] = proposalRowsOf([{ ...request, modules: null, start_window: null, budget_range: null, current_stack: null, hard_deadline: null, deadline_driver: null, links: null, team_size: null, notes_from_them: null } as ProposalInput]);
    for (const { question, answer } of row.answers ?? []) assert.ok(text.includes(`${question}\n${answer}`), `${need}: ${question}, as the CRM reads it`);
  }
  assert.equal(LETTERS_AN_HOUR, 30);
  const deals = [['books', WHOLE.books, '$195 a month, and $312 once for catch-up.'], ['books', { ...WHOLE.books, need: 'Monthly bookkeeping' }, '$195 a month.'], ['full', WHOLE.full, '$1,950 once, then $99 a month from the day the copy is running.'], ['partial', WHOLE.partial, '$1,250 once.'], ['upkeep', WHOLE.upkeep, '$95 an hour.'], ['full', { ...WHOLE.full, where: 'Somewhere else' }, 'No price is set. It starts from $1,950 once, then $99 a month from the day the copy is running.'], ['ask', WHOLE.ask, 'No price: it is a question.']] as const;
  for (const [need, answers, line] of deals) assert.equal(dealWords(need, answers), line);
  // what a visitor types is never markup, and never a second line of the subject
  const { subject, html, text } = requestEmail({
    request: requestOf('ask', { name: 'Ada\r\nBcc: other@example.com', answers: { story: '<img src=x onerror="a()"> & more\nand a second line' } }), changed: true, card: { ...CARD, charge: '<b>', terms: SERVICE_TERMS_DAY },
  });
  assert.equal(subject, 'Card saved: Question, Ada Bcc: other@example.com');
  assert.ok(html.includes('&lt;img src=x onerror=&quot;a()&quot;&gt; &amp; more<br>and a second line') && html.includes('&lt;b&gt;') && !html.includes('<img') && !html.includes('<b>'));
  assert.ok(text.includes('visa, ending 0000') && text.includes('It takes the place of the one they sent before.') && text.includes('Nothing is charged. It waits for your approval.'));
  assert.equal(requestEmail({ request: requestOf('ask'), changed: true }).subject, 'Changed request: Question, Ada Lovelace');
});

test('S8 the letter is never thrown: no owner named, a mail that fails, one that never answers and a letter that cannot be read are each logged by their class, with the request\'s id and nothing else of it', async () => {
  const logged: unknown[][] = [];
  const log = (...line: unknown[]): void => { logged.push(line); };
  const send = async (): Promise<{ id: string }> => ({ id: 'made-up-letter' });
  const mail = { request: requestOf('ask') };
  const owner = process.env.SERVICES_EMAIL; // SERVICE-PAY-02 (2026-12-29): re-pointed here and below — the address of the services
  delete process.env.SERVICES_EMAIL;
  try { assert.deepEqual(await sendRequestMail(mail, send, log), { sent: false, error: 'RequestMailError' }); } finally { process.env.SERVICES_EMAIL = owner; }
  assert.deepEqual(await sendRequestMail(mail, async () => { throw new TypeError('made up'); }, log), { sent: false, error: 'TypeError' });
  assert.deepEqual(await sendRequestMail(mail, () => new Promise(nothing), log, 5), { sent: false, error: 'RequestMailError' });
  assert.deepEqual(await sendRequestMail({ request: { ...mail.request, answers: { story: 7 } } }, send, log), { sent: false, error: 'CrmLawError' });
  assert.deepEqual(logged.map(([, detail]) => (detail as Record<string, unknown>).message).slice(0, 3), ['SERVICES_EMAIL is not configured', 'made up', 'no answer in 5 ms']);
  for (const [, detail] of logged) {
    assert.deepEqual([Object.keys(detail as object), (detail as Record<string, unknown>).request], [['errorClass', 'message', 'request'], 'made-up']);
    assert.ok(!JSON.stringify(detail).includes('ada@example.com') && !JSON.stringify(detail).includes('Ada'));
  }
  assert.equal(LETTER_WAIT_MS, 5000);
});

// ── S9 · THE TERMS AND THE PRIVACY PARAGRAPH ─────────────────────────────────

const unescaped = (s: string): string => s.replace(/&#x27;/g, '\'').replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
/** A page's headings and paragraphs, in order, each with its id and its words. */
const saidOn = (page: React.ReactElement): [tag: string, id: string | null, words: string][] => [...renderToStaticMarkup(page).matchAll(/<(h1|h2|h3|p)\b([^>]*)>(.*?)<\/\1>/g)].map(([, tag, attrs, words]) => [tag, / id="([^"]*)"/.exec(attrs)?.[1] ?? null, unescaped(words.replace(/<[^>]+>/g, ''))]);

test('S9 the service terms: the page says the README\'s words, part by part under its ids, and no others; its day is the one a card is kept with; each card step links to its own part', () => {
  const readme = whole(README);
  const section = readme.slice(readme.indexOf('## The service terms, `/terms/services`'), readme.indexOf('## The words that changed elsewhere'));
  const [, name, updated] = /^\*\*(.+)\*\*\. (.+)$/m.exec(section) ?? assert.fail('the README names the page and its day');
  const intro = /^These are the terms .+$/m.exec(section)?.[0] ?? assert.fail('its first paragraph');
  const parts = [...section.matchAll(/^### (.+) \(`#([a-z]+)`\)\n\n((?:- .+\n)+)/gm)];
  assert.deepEqual(parts.map((m) => m[2]), ['all', 'bookkeeping', 'setups', 'maintenance']);
  const theirs: [string, string | null, string][] = [
    ['h1', null, name], ['p', null, updated], ['p', null, intro],
    ...parts.flatMap(([, part, id, list]): [string, string | null, string][] => [['h2', id, part], ...[...list.matchAll(/^- \*\*(.+?)\*\* (.+)$/gm)].map((m): [string, null, string] => ['p', null, `${m[1]} ${m[2]}`])]),
    ['p', null, /^Questions\? .+$/m.exec(section)?.[0] ?? assert.fail('its last line')],
  ];
  assert.deepEqual(saidOn(React.createElement(ServiceTermsPage)), theirs);
  const markup = renderToStaticMarkup(React.createElement(ServiceTermsPage));
  assert.deepEqual([...markup.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g)].map((m) => [m[1], m[2]]), [['/terms', 'Terms of Service'], ['mailto:astuart@templestuart.com', 'astuart@templestuart.com'], ['/', '← Back to Home']], 'its links, and nothing to fill in');
  assert.equal(new Date(`${SERVICE_TERMS_DAY}T00:00:00Z`).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' }), updated.replace('Last updated: ', ''), 'one day, in its two forms');
  // each card step's own part
  for (const need of FRONT_NEEDS) {
    const { terms } = frontService(need);
    assert.equal(terms, { books: 'bookkeeping', full: 'setups', partial: 'setups', upkeep: 'maintenance', ask: null }[need], need);
    if (terms !== null) assert.ok(theirs.some(([tag, id]) => tag === 'h2' && id === terms), `${need}: the part is there`);
  }
  assert.equal(SERVICE_TERMS_PATH, '/terms/services');
});

test('S9 the privacy page: the README\'s one paragraph under its heading, inside Payment Information', () => {
  const [, heading, paragraph] = /under Payment Information: a heading, (.+?), and one paragraph: `(.+?)`/.exec(whole(README)) ?? assert.fail('the README gives the paragraph');
  const said = saidOn(React.createElement(PrivacyPage));
  const at = said.findIndex(([, , text]) => text === heading);
  assert.deepEqual([said[at], said[at + 1]], [['h3', null, 'Service Requests'], ['p', null, paragraph]]);
  const under = said.slice(0, at).filter(([tag]) => tag === 'h2' || tag === 'h3').pop();
  assert.match(String(under?.[2]), /Payment Information/);
  assert.notEqual(said[at + 2]?.[0], 'p', 'one paragraph');
});

// ── S10 · THE TABLE ──────────────────────────────────────────────────────────

test('S10 the migration: its CHECK holds the eleven words and ask; the new table\'s columns are the schema\'s; its CHECKs, each by name; no row of any table is read, changed or deleted', () => {
  const file = `prisma/migrations/${MIGRATION}/migration.sql`;
  const sql = code(file);
  assert.deepEqual(needCheckWords([{ dir: MIGRATION, sql: whole(file) }]), { dir: MIGRATION, words: ['setup', 'maintenance', 'custom', 'embed', 'unsure', 'bookkeeping', 'close', 'books', 'full', 'partial', 'upkeep', 'ask'] });
  const statements = sql.split(';').map((one) => one.replace(/\s+/g, ' ').trim()).filter((one) => one !== '');
  assert.deepEqual(statements.map((one) => /^(ALTER TABLE "\w+" (?:DROP CONSTRAINT|ADD CONSTRAINT|ALTER COLUMN) "\w+"|CREATE TABLE "\w+")/.exec(one)?.[1]), [
    'ALTER TABLE "proposals" DROP CONSTRAINT "proposals_need_chk"', 'ALTER TABLE "proposals" ADD CONSTRAINT "proposals_need_chk"', 'ALTER TABLE "proposals" ALTER COLUMN "business"', 'CREATE TABLE "service_orders"', 'ALTER TABLE "service_orders" ADD CONSTRAINT "service_orders_proposal_id_fkey"',
  ], 'five statements, and no other');
  assert.equal(statements[2], 'ALTER TABLE "proposals" ALTER COLUMN "business" DROP NOT NULL');
  assert.match(statements[4], /FOREIGN KEY \("proposal_id"\) REFERENCES "proposals"\("id"\) ON DELETE RESTRICT ON UPDATE CASCADE$/);
  assert.doesNotMatch(sql.replace(/ON (?:DELETE|UPDATE) (?:RESTRICT|CASCADE)/g, ''), /\b(?:UPDATE|INSERT|DELETE|TRUNCATE|SELECT|DROP TABLE|IF EXISTS)\b/i);
  assert.ok(comments(file).includes('AUTHORED, NOT APPLIED'));
  // the columns, against the model's
  const TYPES_OF: readonly (readonly [RegExp, (size: string) => string])[] = [[/^UUID/, () => 'String @db.Uuid'], [/^VARCHAR\((\d+)\)/, (size) => `String @db.VarChar(${size})`], [/^INTEGER/, () => 'Int'], [/^BOOLEAN/, () => 'Boolean'], [/^TEXT/, () => 'String @db.Text'], [/^DATE/, () => 'DateTime @db.Date'], [/^TIMESTAMPTZ\((\d)\)/, (size) => `DateTime @db.Timestamptz(${size})`]];
  const theirs = [...sql.matchAll(/^ {2}"(\w+)"\s+([A-Z]+(?:\(\d+\))?)( NOT NULL)?/gm)].map(([, name, type, needed]) => {
    const [size, say] = TYPES_OF.map(([re, make]) => [re.exec(type), make] as const).find(([m]) => m !== null) ?? assert.fail(type);
    return `${name} ${say(size?.[1] ?? '').replace(/^(\w+)/, needed === undefined ? '$1?' : '$1')}`;
  });
  const model = /^model service_orders \{\n([\s\S]*?)\n\}/m.exec(code('prisma/schema.prisma'))?.[1] ?? assert.fail('the model');
  const mine = model.split('\n').map((line) => { const [, name, type] = /^\s+(\w+)\s+(\w+\??)/.exec(line) ?? assert.fail(line); const db = / (@db\.\w+(?:\(\d+\))?)/.exec(line); return `${name} ${type}${db === null ? '' : ` ${db[1]}`}`; });
  assert.deepEqual(mine.slice(0, theirs.length), theirs); // SERVICE-PAY-02 (2026-12-29): re-pointed — the model's first seventeen columns are this migration's, and those after them are its own
  assert.equal(theirs.length, 17);
  assert.deepEqual([...sql.matchAll(/CONSTRAINT "(service_orders_\w+)" (PRIMARY KEY|UNIQUE|CHECK)/g)].map((m) => m[1]), [
    'service_orders_pkey', 'service_orders_proposal_id_key', 'service_orders_state_chk', 'service_orders_sums_chk', 'service_orders_later_chk', 'service_orders_payment_method_chk', 'service_orders_card_last4_chk', 'service_orders_card_whole_chk', 'service_orders_ready_chk',
  ]);
  assert.ok(sql.includes('CHECK ("state" IN (\'open\', \'ready\', \'replaced\'))'));
  // the route and the table take the same names for a card
  const shape = '^pm_[A-Za-z0-9_]{8,120}$';
  assert.ok(sql.includes(`~ '${shape}'`) && code('src/app/api/proposals/add/route.ts').includes(`regex(/${shape}/)`));
});

// ── S11 · THE CRM ────────────────────────────────────────────────────────────

const COLUMNS = { modules: null, start_window: null, budget_range: null, current_stack: null, hard_deadline: null, deadline_driver: null, links: null, team_size: null, referral_source: null, notes_from_them: null } as const;
const madeUp = (need: string, answers: unknown): ProposalInput => ({ id: `p-${need}`, created_at: '2026-12-29T10:00:00.000Z', ...WHO, business: null, need, ...COLUMNS, answers } as ProposalInput);
/** A request's answers as the CRM reads them. The database gives a row's keys in an order of its own. */
const readBack = (need: string, answers: Readonly<Record<string, unknown>>): [question: string, answer: string][] => (proposalRowsOf([madeUp(need, Object.fromEntries(Object.entries(answers).reverse()))])[0].answers ?? []).map(({ question, answer }) => [question, answer]);

test('S11 the CRM: a row of each of the five reads its title and its answers under their questions\' words, the months as their runs, and the site and the phone after them; a stray key and a shape no form writes throw by name', () => {
  assert.deepEqual(FRONT_NEEDS.map(needWords), ['Bookkeeping', 'Full setup', 'Partial setup', 'Maintenance', 'Question']);
  for (const need of FRONT_NEEDS) {
    const beside = Object.fromEntries(Object.entries(ASKED[need]).filter(([field]) => field !== 'business'));
    const answers = { ...WHOLE[need], ...beside };
    const inWords = (key: string, value: string | readonly string[]): string => (key === 'months' ? 'Jan–Feb 2026' : typeof value === 'string' ? value : value.join(' · '));
    assert.deepEqual(readBack(need, answers), [
      ...frontQuestions(need, WHOLE[need]).map((question) => [question.words, inWords(question.key, WHOLE[need][question.key])]),
      ...(beside.web === undefined ? [] : [['Website or Instagram', beside.web]]), ...(beside.phone === undefined ? [] : [['Phone or WhatsApp', beside.phone]]),
    ], need);
    assert.equal(proposalRowsOf([madeUp(need, answers)])[0].business, null, 'a request with no business');
    assert.throws(() => proposalRowsOf([madeUp(need, { ...answers, fee: 1 })]), refusedBy(CrmLawError, '"fee"', frontService(need).name), `${need}: a stray key`);
    for (const question of frontQuestions(need, WHOLE[need])) {
      // a box and a pick-one hold words; a list holds words, one at least
      const shapes = question.kind === 'many' || question.kind === 'months' ? ['words', [], [7], 7, null] : [['words'], 7, null, { a: 1 }];
      // an answer others hang on is judged first by the questions it leads to
      for (const shape of shapes.filter(() => !['need', 'parts', 'work'].includes(question.key))) assert.throws(() => proposalRowsOf([madeUp(need, { ...answers, [question.key]: shape })]), refusedBy(CrmLawError, question.words), `${need} ${question.key}: ${JSON.stringify(shape)}`);
    }
  }
  assert.throws(() => proposalRowsOf([madeUp('books', { ...WHOLE.books, months: ['June'] })]), refusedBy(CrmLawError, 'Which months need doing?'));
  assert.throws(() => proposalRowsOf([madeUp('ask', { ...WHOLE.ask, web: 'example.com' })]), refusedBy(CrmLawError, '"web"'), 'a site no question asked for');
  assert.throws(() => needWords('retainer'), refusedBy(CrmLawError, '"retainer" is neither a door of the proposal form', 'nor a service of the guest home page (books, full, partial, upkeep, ask)'));
});

test('S11 the CRM: a request kept on 2026-12-28 still reads, each answer under the words it was asked in; and so do the rows of the older form', () => {
  assert.deepEqual(readBack('books', { volume: 'Up to 100', accounts: '1–3', current: 'Yes' }), [['How many transactions a month?', 'Up to 100'], ['How many accounts?', '1–3'], ['Are your books up to date?', 'Yes']]);
  assert.deepEqual(readBack('full', { providers: 'Some of them', start: 'As soon as possible' }), [['When would you like to start?', 'As soon as possible'], ['Are your provider accounts approved?', 'Some of them']]);
  assert.deepEqual(readBack('partial', { modules: ['Travel', 'Bookkeeping'], providers: 'Yes' }), [['Are your provider accounts approved?', 'Yes'], ['Which modules do you need? Select all that apply.', 'Travel · Bookkeeping']]);
  assert.deepEqual(readBack('upkeep', { which: 'My own copy', work: 'An update' }), [['What do you need?', 'An update'], ['Which installation needs work?', 'My own copy']]);
  for (const [need, answers] of [['books', { providers: 'Yes' }], ['upkeep', { modules: ['Travel'] }], ['ask', { which: 'x' }]] as const) assert.throws(() => proposalRowsOf([madeUp(need, answers)]), refusedBy(CrmLawError), `${need}: another service's old question`);
  const [plain] = proposalRowsOf([{ ...madeUp('setup', null), business: BUSINESS, modules: ['books'], start_window: 'now' }]);
  assert.deepEqual([plain.need_words, plain.modules, plain.start_window, plain.answers], ['Full setup', ['books'], 'now', null], 'a row from before the answers\' column');
  const kept = proposalCheck(proposalBody('bookkeeping', CORE, complete('bookkeeping'), '')).answers;
  const [later] = proposalRowsOf([{ ...madeUp('bookkeeping', kept), business: BUSINESS }]);
  assert.deepEqual([later.need_words, later.answers?.map((answer) => answer.key).sort()], ['Bookkeeping', Object.keys(kept).sort()], 'a row of the older form');
});
