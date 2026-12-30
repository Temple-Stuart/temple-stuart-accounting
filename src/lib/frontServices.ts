/**
 * SERVICE-PAY-01 (Alex, design canvas, 2026-12-29) — THE FIVE SERVICES of the guest home page: their words, the questions each one asks,
 * what the answers cost, what the card's box says, and the one check of a request. The spec is design-refs/service-pay-01/: the words are
 * the reference's; the keys, the prices and the five sentences are the README's. Until then this file held FRONT-PAGE-01's four, at the
 * prices of the day before.
 *
 * Each word is typed here, once. The rows and the card step (src/components/front-page/FrontServices.tsx, FrontCard.tsx), the forms'
 * state (src/hooks/useFrontRequest.ts), the server's side of a request (src/lib/frontRequests.ts), its letter (src/lib/requestMail.ts)
 * and the CRM (src/lib/crm/crm.ts) read them.
 *
 * THE KEYS of the services are FRONT_NEEDS of src/lib/proposalNeeds.ts. The services are typed by them, so one too many or too few stops
 * the type-check, and src/lib/frontPageLaw.ts holds the two lists equal at build.
 *
 * A QUESTION IS ASKED WHILE THE ANSWERS LEAD TO IT (frontQuestions). Only then is it drawn, needed, sent and counted in the price.
 *
 * THE DEAL (frontDeal) is worked out from the answers, here and nowhere else, in whole dollars. The fee beside the form, the sentence
 * under the card and the order the server keeps are all read from it. No price is ever sent: a visitor's word is not taken for one.
 *
 * REFUSED BY NAME, never passed through: a question or an answer this list does not hold, and a day that is none.
 *
 * PURE: its one import is a type. No React, no fetch, and no clock: the day is handed in, as YYYY-MM-DD.
 */

import type { FrontNeed, ProposalCheck } from './proposalNeeds';

export class FrontServicesError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FrontServicesError';
  }
}

// ── THE PRICES, in whole dollars ─────────────────────────────────────────────

/** Bookkeeping, each month, by its transactions. The last answer has no price of its own: one is asked for, and it starts where the priced ones end. */
const MONTH_BY_VOLUME: readonly (readonly [answer: string, dollars: number])[] = [['Up to 50', 195], ['51–100', 250], ['101–200', 325], ['201–300', 400], ['301–400', 475], ['Over 400', 475]];
/** What an account after the fourth adds to it, and what each answer comes to. The last has no price of its own either. */
const ACCOUNT = 25;
const MORE_BY_ACCOUNTS: readonly (readonly [answer: string, dollars: number])[] = [['1–4', 0], ['5', ACCOUNT], ['6', 2 * ACCOUNT], ['7', 3 * ACCOUNT], ['8', 4 * ACCOUNT], ['9 or more', 4 * ACCOUNT]];
/** A month of catch-up, out of every hundred of the monthly price. */
const CATCH_UP_SHARE = 80;
const SETUP = 1950;
const FIRST_PART = 900;
const NEXT_PART = 350;
const PLAN_MONTH = 99;
const HOUR = 95;

/** Whole dollars, as the page writes them: $1,950. */
const dollarWords = (dollars: number): string => `$${String(dollars).replace(/\B(?=(?:\d{3})+$)/g, ',')}`;

// ── THE QUESTIONS ────────────────────────────────────────────────────────────

/** How a question is answered: one of its answers, any of them, the months it offers, one line, or a few lines. */
export type FrontKind = 'one' | 'many' | 'months' | 'line' | 'text';

export interface FrontQuestion {
  readonly key: string;
  readonly words: string;
  readonly kind: FrontKind;
  /** What it offers, in order. None for a box, and none for the months, which are the day's (monthYears). */
  readonly answers: readonly string[];
  /** Picked as the form opens. */
  readonly marked?: string;
  /** The answer that stands alone: it clears the others, and any other clears it. */
  readonly alone?: string;
  /** The last one picked never goes. */
  readonly keepsOne?: true;
  /** Asked, and not needed. */
  readonly optional?: true;
  /** The tip under its words; and what a picked answer says there, in the tip's place. */
  readonly tip?: string;
  readonly says?: Readonly<Record<string, string>>;
  /** What an empty box shows. */
  readonly sample?: string;
  /** The answers that leave the price unset. */
  readonly unset?: readonly string[];
}

/** The longest a box takes: one line, and more. */
export const LONGEST: Readonly<Record<'line' | 'text', number>> = { line: 255, text: 2000 };

const NOT_SURE = 'Not sure';
const MONTHLY = 'Monthly bookkeeping';
const CATCH_UP = 'Catch-up only';
const BOTH = 'Both';
const NONE_APPLY = 'None of these';
const NONE_YET = 'None yet';
const TRAVEL = 'Travel booking';
const BANKING = 'Banking & books';
const BUDGETING = 'Budgeting & planning';
const TRADING = 'Trading';
const JUST_ME = 'Just me';
const BUSINESS = 'My business';
const CUSTOMERS = 'My customers too';
const BY_MONTH = `${dollarWords(PLAN_MONTH)} a month`;
const BY_HOUR = `${dollarWords(HOUR)} an hour`;
const UPDATED = 'Keep it updated';
const BROKE = 'Something broke';
const CHANGE = 'A change';

const NEED: FrontQuestion = { key: 'need', words: 'What do you need?', kind: 'one', answers: [MONTHLY, CATCH_UP, BOTH], marked: MONTHLY };
const VOLUME: FrontQuestion = {
  key: 'volume', words: 'How many transactions a month?', kind: 'one', answers: MONTH_BY_VOLUME.map(([answer]) => answer), marked: 'Up to 50',
  tip: 'Count the lines on last month’s bank and card statements. Not sure? Pick the closest one.', unset: ['Over 400'],
};
const ACCOUNTS: FrontQuestion = {
  key: 'accounts', words: 'How many accounts?', kind: 'one', answers: MORE_BY_ACCOUNTS.map(([answer]) => answer), marked: '1–4',
  tip: 'Banks, cards, loans, PayPal and Stripe all count.', unset: ['9 or more'],
};
const MONTHS: FrontQuestion = { key: 'months', words: 'Which months need doing?', kind: 'months', answers: [] };
/** Asked of the months to catch up on, after them. */
const CAUGHT_UP: readonly FrontQuestion[] = [
  MONTHS,
  { key: 'state', words: 'What’s done for those months?', kind: 'one', answers: ['Nothing yet', 'Some of it', 'All of it, but it’s wrong'], unset: ['All of it, but it’s wrong'] },
  { key: 'papers', words: 'Can you download every statement for them?', kind: 'one', answers: ['Yes', 'Some are missing', NOT_SURE], unset: ['Some are missing', NOT_SURE] },
  { key: 'due', words: 'Is there a deadline?', kind: 'one', answers: ['No rush', 'My tax return', 'A loan', 'An IRS letter'] },
];
const BOOKS_REST: readonly FrontQuestion[] = [
  {
    key: 'kept', words: 'Where are your books now?', kind: 'one', answers: ['QuickBooks', 'Xero', 'Wave', 'FreshBooks', 'Not in software yet'],
    says: { QuickBooks: 'You’ll invite me as your accountant. It doesn’t use one of your seats.' },
  },
  { key: 'tax', words: 'How is the business taxed?', kind: 'one', answers: ['Just me, no LLC', 'LLC, one owner', 'LLC, partners', 'S corp', 'C corp', NOT_SURE, 'Not a US business'], unset: ['Not a US business'] },
  {
    key: 'also', words: 'Do any of these apply?', kind: 'many', answers: ['Payroll', 'Sales tax', 'Personal spending mixed in', 'Inventory', 'Foreign accounts', 'Crypto or trading', 'More than one business', NONE_APPLY],
    alone: NONE_APPLY, unset: ['Inventory', 'Foreign accounts', 'Crypto or trading', 'More than one business'],
  },
  { key: 'note', words: 'Anything I should know? (optional)', kind: 'text', answers: [], optional: true, sample: 'A past bookkeeper, something you know is wrong, a question for me. No passwords or account numbers.' },
];

const PARTS: FrontQuestion = { key: 'parts', words: 'Which parts do you want? Select all that apply.', kind: 'many', answers: [TRAVEL, BANKING, BUDGETING, TRADING], marked: TRAVEL, keepsOne: true };
/** The accounts a copy may need, in the order they are drawn, each with the parts that need it; null for the ones every copy needs. */
const PROVIDERS: readonly (readonly [account: string, parts: readonly string[] | null])[] = [
  ['GitHub', null], ['Vercel', null], ['OpenAI or Claude', null], ['Plaid', [BANKING, BUDGETING, TRADING]],
  ['Google Cloud', [TRAVEL]], ['LiteAPI', [TRAVEL]], ['Viator', [TRAVEL]], ['tastytrade', [TRADING]], ['Finnhub', [TRADING]],
];
/** What both setups ask, of a copy with these parts. */
const setupQuestions = (parts: readonly string[]): readonly FrontQuestion[] => [
  { key: 'goal', words: 'What do you want it to do for you?', kind: 'text', answers: [], sample: 'Say it in your own words. No passwords or keys.' },
  {
    key: 'who', words: 'Who is it for?', kind: 'one', answers: [JUST_ME, BUSINESS, CUSTOMERS], unset: [CUSTOMERS],
    says: { [BUSINESS]: `Using it in a business needs the ${BY_MONTH} plan. That covers your license and one hour of my time each month.` },
  },
  { key: 'where', words: 'Where are you based?', kind: 'one', answers: ['United States', 'Canada', 'Somewhere else'], unset: ['Somewhere else'] },
  { key: 'domain', words: 'Do you own a web address for it?', kind: 'one', answers: ['Yes', 'Yes, someone else runs it', 'Not yet'] },
  {
    key: 'have', words: 'Which of these accounts do you already have?', kind: 'many', alone: NONE_YET,
    answers: [...PROVIDERS.filter(([, needs]) => needs === null || needs.some((part) => parts.includes(part))).map(([account]) => account), NONE_YET],
    tip: 'You open and own every account. I’ll walk you through the ones you’re missing.',
  },
  { key: 'start', words: 'When would you like to start?', kind: 'one', answers: ['As soon as possible', 'In 2–4 weeks', 'Later'] },
];

const PLAN: FrontQuestion = { key: 'plan', words: 'How would you like to pay?', kind: 'one', answers: [BY_MONTH, BY_HOUR], marked: BY_MONTH };
const WORK: FrontQuestion = { key: 'work', words: 'What do you need?', kind: 'one', answers: [UPDATED, 'Reconnect a provider', BROKE, CHANGE], unset: [CHANGE] };
const BAD: FrontQuestion = { key: 'bad', words: 'How bad is it?', kind: 'one', answers: ['Everything is down', 'One part is broken', 'It can wait'] };
const SITE: FrontQuestion = { key: 'site', words: 'What’s the web address of your copy?', kind: 'line', answers: [], sample: 'app.yourname.com' };
const WHAT: FrontQuestion = { key: 'what', words: 'What happened, and when did it start?', kind: 'text', answers: [], sample: 'Copy the exact words of any error. No passwords or keys.' };
const STORY: FrontQuestion = { key: 'story', words: 'What’s going on?', kind: 'text', answers: [], sample: 'I’m behind on my books and my taxes are due in March.' };

/**
 * The questions the forms asked on 2026-12-28 and ask no more, by their keys, in the words they were asked in: a request kept that day
 * still reads in the CRM.
 */
export const FRONT_RETIRED: readonly (Pick<FrontQuestion, 'key' | 'words' | 'kind'> & { readonly of: readonly FrontNeed[] })[] = [
  { key: 'current', words: 'Are your books up to date?', kind: 'one', of: ['books'] },
  { key: 'providers', words: 'Are your provider accounts approved?', kind: 'one', of: ['full', 'partial'] },
  { key: 'modules', words: 'Which modules do you need? Select all that apply.', kind: 'many', of: ['partial'] },
  { key: 'which', words: 'Which installation needs work?', kind: 'one', of: ['upkeep'] },
];

// ── THE SERVICES ─────────────────────────────────────────────────────────────

/** The parts of the service terms a card step's first box opens (src/lib/serviceTerms.ts). */
export type FrontTerms = 'bookkeeping' | 'setups' | 'maintenance';

export interface FrontService {
  readonly need: FrontNeed;
  readonly name: string;
  /** What the CRM and the letter call it: its name, but for the last one, whose name is what a visitor says. */
  readonly title: string;
  /** What it is, over the form; and what it is not, under it. */
  readonly line: string;
  readonly scope: string;
  /** The part of the terms its card step links to; none for a question, which has no card step. */
  readonly terms: FrontTerms | null;
}

const BY_NEED: Readonly<Record<FrontNeed, Omit<FrontService, 'need' | 'title'> & { readonly title?: string }>> = {
  books: {
    name: 'Bookkeeping',
    line: 'I keep the books for one business in your own QuickBooks, Xero, Wave or FreshBooks. I match every account to its statement, and you get a profit and loss statement and a balance sheet each month. I’m a CPA candidate with seven years in accounting, not a licensed CPA.',
    scope: 'If I make a mistake, I fix it free. Cash-basis books for one business. Personal charges in a business account count as transactions. I record payroll and sales tax, but running payroll and filing any tax are not included.',
    terms: 'bookkeeping',
  },
  full: {
    name: 'Full setup',
    line: 'I put your own copy of Temple Stuart in your cloud account, connect your providers, test everything with you and show you how to run it.',
    scope: 'One copy, and up to 20 hours of my time. If it needs more, I’ll ask you first. You pay for hosting and your provider accounts. Custom features and moving old data are priced on their own.',
    terms: 'setups',
  },
  partial: {
    name: 'Partial setup',
    line: 'Pick the parts you want. I set them up in your own cloud account, test them with you and show you how to run them.',
    scope: `The first part is ${dollarWords(FIRST_PART)}, with hosting, database and sign-in. Each part after it is ${dollarWords(NEXT_PART)}. All four come to ${dollarWords(SETUP)}, the same as the full setup. You pay for hosting and your provider accounts.`,
    terms: 'setups',
  },
  upkeep: {
    name: 'Maintenance',
    line: 'For copies I set up. I install updates, check your connections and fix what breaks.',
    scope: `The plan includes one hour of my time each month and your business license. More time is ${BY_HOUR}, and I ask you first. New features are priced on their own.`,
    terms: 'maintenance',
  },
  ask: {
    name: 'Not sure yet? Ask me',
    title: 'Question',
    line: 'Tell me what’s going on and I’ll tell you what I’d do, even if it isn’t hiring me.',
    scope: 'Please don’t send passwords or account numbers.',
    terms: null,
  },
};

/** One of the five, by its key. */
export function frontService(need: FrontNeed): FrontService {
  return { need, title: BY_NEED[need].name, ...BY_NEED[need] };
}

/** The five, in the order of their rows. */
export const FRONT_SERVICES: readonly FrontService[] = (Object.keys(BY_NEED) as FrontNeed[]).map(frontService);

// ── THE MONTHS ───────────────────────────────────────────────────────────────

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
/** A month is kept as YYYY-MM, which sorts as it reads. */
const monthOf = (year: number, month: number): string => `${year}-${String(month).padStart(2, '0')}`;
const monthsTo = (year: number, last: number): readonly string[] => MONTH_NAMES.slice(0, last).map((_, i) => monthOf(year, i + 1));

/** The year and the month of a day handed in; refused by name when it is none. */
function dayOf(today: string): { readonly year: number; readonly month: number } {
  const said = /^(\d{4})-(0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.exec(today);
  if (said === null) throw new FrontServicesError(`frontServices: ${today} is not a day (YYYY-MM-DD)`);
  return { year: Number(said[1]), month: Number(said[2]) };
}

/** A month's own year and name; refused by name when it is none. */
function monthParts(month: string): { readonly year: number; readonly at: number; readonly name: string } {
  const said = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
  if (said === null) throw new FrontServicesError(`frontServices: ${month} is not a month (YYYY-MM)`);
  return { year: Number(said[1]), at: Number(said[2]), name: MONTH_NAMES[Number(said[2]) - 1] };
}

/** The months a visitor may pick, a row for each year: this year's up to this month, then all of last year's. */
export function monthYears(today: string): readonly { readonly year: number; readonly months: readonly { readonly month: string; readonly name: string }[] }[] {
  const { year, month } = dayOf(today);
  return ([[year, month], [year - 1, 12]] as const).map(([of, last]) => ({ year: of, months: monthsTo(of, last).map((held) => ({ month: held, name: monthParts(held).name })) }));
}

/** The months picked as the question opens: from January to April, last year's twelve; from May, this year's so far. */
function monthsMarked(today: string): readonly string[] {
  const { year, month } = dayOf(today);
  return month <= 4 ? monthsTo(year - 1, 12) : monthsTo(year, month);
}

/** Months in words, each run of them as one: Jan–Mar 2026, Nov 2025–Feb 2026, Jun 2026. */
export function monthsWords(months: readonly string[]): string {
  const runs: { from: string; to: string }[] = [];
  for (const month of [...months].sort()) {
    const { year, at } = monthParts(month);
    const run = runs[runs.length - 1];
    if (run !== undefined && run.to === (at === 1 ? monthOf(year - 1, 12) : monthOf(year, at - 1))) run.to = month;
    else runs.push({ from: month, to: month });
  }
  return runs.map(({ from, to }) => {
    const [first, last] = [monthParts(from), monthParts(to)];
    const end = `${last.name} ${last.year}`;
    if (from === to) return end;
    return first.year === last.year ? `${first.name}–${end}` : `${first.name} ${first.year}–${end}`;
  }).join(', ');
}

// ── THE ANSWERS ──────────────────────────────────────────────────────────────

/** A service's answers, each under its question's key: what was typed, the one picked, or the ones picked. */
export type FrontAnswers = Readonly<Record<string, string | readonly string[]>>;

/** What a kept answer holds, as a list of words; a shape no form writes holds none. */
function wordsIn(kept: unknown): readonly string[] {
  if (typeof kept === 'string') return [kept];
  return Array.isArray(kept) ? kept.filter((word): word is string => typeof word === 'string') : [];
}

/** THE QUESTIONS a set of answers leads to, in order. */
export function frontQuestions(need: FrontNeed, answers: Readonly<Record<string, unknown>>): readonly FrontQuestion[] {
  const is = (key: string, ...any: readonly string[]): boolean => wordsIn(answers[key]).some((word) => any.includes(word));
  switch (need) {
    case 'books':
      return [NEED, VOLUME, ACCOUNTS, ...(is('need', CATCH_UP, BOTH) ? CAUGHT_UP : []), ...BOOKS_REST];
    case 'full':
      return setupQuestions(PARTS.answers);
    case 'partial':
      return [PARTS, ...setupQuestions(wordsIn(answers[PARTS.key]))];
    case 'upkeep':
      return [PLAN, WORK, ...(is('work', BROKE) ? [BAD] : []), SITE, ...(is('work', ...WORK.answers.filter((answer) => answer !== UPDATED)) ? [WHAT] : [])];
    case 'ask':
      return [STORY];
  }
}

const isBox = (question: FrontQuestion): question is FrontQuestion & { readonly kind: 'line' | 'text' } => question.kind === 'line' || question.kind === 'text';

/** What is picked under a question, of what it offers now, in its own order: an account whose part was dropped is not among them. */
export function pickedOf(question: FrontQuestion, answers: FrontAnswers): readonly string[] {
  const kept = wordsIn(answers[question.key]);
  return question.kind === 'months' ? [...kept].sort() : question.answers.filter((offered) => kept.includes(offered));
}

/** What stands in a box: nothing, until something is typed. */
export function typedIn(question: FrontQuestion, answers: FrontAnswers): string {
  const [text = ''] = wordsIn(answers[question.key]);
  return text;
}

/** The line under a question's words: what the picked answer says there, and the tip while it says nothing. */
export function frontHint(question: FrontQuestion, answers: FrontAnswers): string | null {
  const said = pickedOf(question, answers).flatMap((answer) => question.says?.[answer] ?? []);
  return said[0] ?? question.tip ?? null;
}

/** As the form opens: what is marked, and nothing else. The months are marked here, before the question that shows them is asked. */
export function firstAnswers(need: FrontNeed, today: string): FrontAnswers {
  const marked = frontQuestions(need, {}).flatMap(({ key, kind, marked: answer }) => (answer === undefined ? [] : [[key, kind === 'many' ? [answer] : answer] as const]));
  return { ...Object.fromEntries(marked), ...(need === 'books' ? { [MONTHS.key]: monthsMarked(today) } : {}) };
}

/** The question the answers ask under a key; refused by name when they ask none there. */
function questionAt(need: FrontNeed, answers: FrontAnswers, key: string): FrontQuestion {
  const question = frontQuestions(need, answers).find((asked) => asked.key === key);
  if (question === undefined) throw new FrontServicesError(`frontServices: ${need} asks no question under ${key}`);
  return question;
}

/** One press on an answer: a pick-one takes it; a pick-any adds it or drops it. */
export function pressAnswer(need: FrontNeed, answers: FrontAnswers, key: string, answer: string, today: string): FrontAnswers {
  const question = questionAt(need, answers, key);
  const offered = question.kind === 'months' ? monthYears(today).flatMap(({ months }) => months.map(({ month }) => month)) : question.answers;
  if (!offered.includes(answer)) throw new FrontServicesError(`frontServices: ${question.words} — ${answer} is not one of its answers`);
  if (question.kind === 'one') return { ...answers, [key]: answer };
  const now = pickedOf(question, answers);
  if (now.includes(answer)) return question.keepsOne && now.length === 1 ? answers : { ...answers, [key]: now.filter((kept) => kept !== answer) };
  const next = answer === question.alone ? [answer] : [...now.filter((kept) => kept !== question.alone), answer];
  return { ...answers, [key]: pickedOf(question, { [key]: next }) };
}

/** What is typed in a box, as it is typed. */
export function typeAnswer(need: FrontNeed, answers: FrontAnswers, key: string, text: string): FrontAnswers {
  const question = questionAt(need, answers, key);
  if (!isBox(question)) throw new FrontServicesError(`frontServices: ${question.words} — its answers are picked, not typed`);
  return { ...answers, [key]: text };
}

/** THE ANSWERS AS THEY ARE SENT: the ones the questions asked now have. What is not asked, and what was left empty, is not among them. */
export function sentAnswers(need: FrontNeed, answers: FrontAnswers): FrontAnswers {
  return Object.fromEntries(frontQuestions(need, answers).flatMap((question): [string, string | readonly string[]][] => {
    if (isBox(question)) {
      const text = typedIn(question, answers).trim();
      return text === '' ? [] : [[question.key, text]];
    }
    const picked = pickedOf(question, answers);
    if (picked.length === 0) return [];
    return [[question.key, question.kind === 'one' ? picked[0] : picked]];
  }));
}

// ── WHO ASKS ─────────────────────────────────────────────────────────────────

/** Who asks, under the names the request sends them by: the labels the forms, the CRM and the letter read. */
export const FRONT_WHO = { name: 'Name', email: 'Email', business: 'Business name', web: 'Website or Instagram', phone: 'Phone or WhatsApp' } as const;
export type FrontField = keyof typeof FRONT_WHO;
/** The longest each may be: the boxes stop there, and the server refuses a site or a phone over it. */
export const WHO_LONGEST: Readonly<Record<FrontField, number>> = { name: 255, email: 255, business: 255, web: 255, phone: 40 };
/** What was typed in each, one set for the five forms. */
export type FrontWho = Readonly<Record<FrontField, string>>;

/** Who a service asks about, in order, and which of it is needed. A setup asks for a business unless it is for the visitor alone. */
export function frontWho(need: FrontNeed, answers: Readonly<Record<string, unknown>>): readonly { readonly field: FrontField; readonly needed: boolean }[] {
  const setup = need === 'full' || need === 'partial';
  const business = need === 'books' || (setup && answers.who !== JUST_ME);
  return [
    { field: 'name', needed: true },
    { field: 'email', needed: true },
    ...(business ? [{ field: 'business', needed: true } as const] : []),
    ...(need === 'books' || setup ? [{ field: 'web', needed: false } as const] : []),
    { field: 'phone', needed: false },
  ];
}

/** WHAT IS MISSING, in the order it is asked: the keys of the questions with no answer yet, then the fields of who asks. */
export function frontMissing(need: FrontNeed, answers: FrontAnswers, who: FrontWho): readonly string[] {
  const sent = sentAnswers(need, answers);
  return [
    ...frontQuestions(need, answers).filter((question) => !question.optional && sent[question.key] === undefined).map((question) => question.key),
    ...frontWho(need, answers).filter(({ field, needed }) => needed && who[field].trim() === '').map(({ field }) => field),
  ];
}

// ── THE DEAL ─────────────────────────────────────────────────────────────────

/** What a set of answers comes to, in whole dollars: once, each month and each hour, each null where the work has none. */
export interface FrontDeal {
  readonly once: number | null;
  readonly month: number | null;
  readonly hour: number | null;
  /** The monthly plan starts later: the day the copy runs. */
  readonly later: boolean;
  /** No price is set for these answers. The sums are then where it starts, and are never charged. */
  readonly quote: boolean;
}

/** The dollars a table gives the answer picked; refused by name when it holds none for it. */
function dollarsFor(table: readonly (readonly [answer: string, dollars: number])[], question: FrontQuestion, answers: FrontAnswers): number {
  const [picked] = pickedOf(question, answers);
  const row = table.find(([answer]) => answer === picked);
  if (row === undefined) throw new FrontServicesError(`frontServices: ${question.words} — no answer is kept, so there is no price for it`);
  return row[1];
}

/** A month of books; the months to catch up on, which are none where catch-up is not asked for; and each of those, in whole numbers. */
function booksSums(answers: FrontAnswers): { readonly month: number; readonly months: number; readonly each: number } {
  const month = dollarsFor(MONTH_BY_VOLUME, VOLUME, answers) + dollarsFor(MORE_BY_ACCOUNTS, ACCOUNTS, answers);
  const asked = frontQuestions('books', answers).includes(MONTHS);
  return { month, months: asked ? pickedOf(MONTHS, answers).length : 0, each: (month * CATCH_UP_SHARE) / 100 };
}

export function frontDeal(need: FrontNeed, answers: FrontAnswers): FrontDeal {
  const picked = (key: string): readonly string[] => frontQuestions(need, answers).filter((question) => question.key === key).flatMap((question) => pickedOf(question, answers));
  // travel booking alone may be a visitor's customers' too, at its set price
  const parts = picked(PARTS.key);
  const forCustomers = parts.length === 1 && parts[0] === TRAVEL && picked('who').includes(CUSTOMERS);
  const quote = frontQuestions(need, answers).some(({ key, unset = [] }) => picked(key).some((answer) => unset.includes(answer) && !(answer === CUSTOMERS && forCustomers)));
  const deal: FrontDeal = { once: null, month: null, hour: null, later: false, quote };
  switch (need) {
    case 'books': {
      const { month, months, each } = booksSums(answers);
      return { ...deal, month: picked(NEED.key).includes(CATCH_UP) ? null : month, once: picked(NEED.key).includes(MONTHLY) ? null : months * each };
    }
    case 'full':
    case 'partial': {
      const plan = picked('who').includes(BUSINESS) || forCustomers;
      return { ...deal, once: need === 'full' ? SETUP : FIRST_PART + NEXT_PART * (parts.length - 1), month: plan ? PLAN_MONTH : null, later: plan };
    }
    case 'upkeep':
      return picked(PLAN.key).includes(BY_HOUR) ? { ...deal, hour: HOUR } : { ...deal, month: PLAN_MONTH };
    case 'ask':
      return deal;
  }
}

/** THE FEE IN WORDS: the sum, what it is for, what is charged beside it, the note, and the button that sends the request. */
export interface FrontFeeWords {
  readonly sum: string;
  readonly per: string;
  readonly plus: string | null;
  readonly note: string;
  readonly send: string;
}

const REFUND = 'Not happy with your first month? I’ll refund it.';
const INCLUDED = `Four accounts are included, and each one after that is ${dollarWords(ACCOUNT)} a month.`;

/** What a fee says under its sum, where its price is set. */
function noteFor(need: FrontNeed, answers: FrontAnswers, { month, hour, later }: FrontDeal): string {
  const plan = later ? ' The monthly plan starts the day your copy is running.' : '';
  switch (need) {
    case 'books': {
      const { months, each } = booksSums(answers);
      const catchUp = `${months === 1 ? `1 month at ${dollarWords(each)}` : `${months} months at ${dollarWords(each)} each`}, 20% off the monthly price.`;
      if (month === null) return catchUp;
      return frontQuestions(need, answers).includes(MONTHS) ? `${catchUp} ${INCLUDED}` : `${INCLUDED} No setup fee and no contract. ${REFUND}`;
    }
    case 'full':
      return `Every part and every connection, at one price. Includes testing and a walkthrough.${plan}`;
    case 'partial': {
      const parts = pickedOf(PARTS, answers);
      return `${parts.length === PARTS.answers.length ? 'All four parts, the same as full setup.' : `${parts.join(', ')}. Includes testing and a walkthrough.`}${plan}`;
    }
    case 'upkeep':
      return hour === null ? `One hour of my time each month and your business license are included. ${REFUND}` : 'One-hour minimum. I’ll tell you how long I expect it to take before I start.';
    case 'ask':
      return 'I read these myself and reply within one business day.';
  }
}

export function frontFeeWords(need: FrontNeed, answers: FrontAnswers): FrontFeeWords {
  const deal = frontDeal(need, answers);
  const { once, month, hour, later, quote } = deal;
  if (need === 'ask') return { sum: 'Free', per: '', plus: null, note: noteFor(need, answers, deal), send: 'Send' };
  const from = quote ? 'From ' : '';
  const asks = quote ? { note: 'I’ll look at this first and email you one fixed price.', send: 'Ask for a price' } : { note: noteFor(need, answers, deal), send: 'Continue to payment' };
  if (hour !== null) return { sum: `${from}${dollarWords(hour)}`, per: '/ hour', plus: null, ...asks };
  if (month !== null && !later) return { sum: `${from}${dollarWords(month)}`, per: '/ month', plus: once === null ? null : `+ ${dollarWords(once)} once, for catch-up`, ...asks };
  if (once === null) throw new FrontServicesError(`frontServices: ${need} comes to no sum`);
  return { sum: `${from}${dollarWords(once)}`, per: 'one time', plus: month === null ? null : `then ${dollarWords(month)} / month`, ...asks };
}

/**
 * WHAT THE CARD'S SECOND BOX SAYS, and the server keeps: what is charged once the request is approved, and when. The first month and the
 * catch-up are charged together. Null where no price is set, and for a question: there is no card step then.
 */
export function chargeWords(need: FrontNeed, answers: FrontAnswers): string | null {
  const { once, month, hour, later, quote } = frontDeal(need, answers);
  if (quote) return null;
  const card = 'If Alex approves my request, charge this card';
  const until = 'until I cancel. I can cancel online at any time.';
  if (hour !== null) return `${card} ${dollarWords(hour)} for each hour he works, with a one-hour minimum. He asks me before he goes past one hour.`;
  if (month !== null && later && once !== null) return `${card} ${dollarWords(once)} that day, then ${dollarWords(month)} every month from the day my copy is running ${until}`;
  if (month !== null) return `${card} ${dollarWords(month + (once ?? 0))} that day, then ${dollarWords(month)} every month ${until}`;
  return once === null || once === 0 ? null : `${card} ${dollarWords(once)} once, before he starts.`;
}

/** THE DEAL IN ONE LINE, as the letter says it. */
export function dealWords(need: FrontNeed, answers: FrontAnswers): string {
  const { once, month, hour, later, quote } = frontDeal(need, answers);
  const onceWords = once === null ? '' : `${dollarWords(once)} once`;
  const monthWords = month === null ? '' : `${dollarWords(month)} a month`;
  const sums = hour !== null ? BY_HOUR
    : later ? `${onceWords}, then ${monthWords} from the day the copy is running`
    : monthWords === '' ? onceWords
    : onceWords === '' ? monthWords
    : `${monthWords}, and ${onceWords} for catch-up`;
  if (sums === '') return 'No price: it is a question.';
  return quote ? `No price is set. It starts from ${sums}.` : `${sums}.`;
}

/** The answers to How did you find me? */
export const FRONT_FOUND = ['Instagram', 'TikTok', 'YouTube', 'Reddit', 'GitHub', 'Google', 'A friend'] as const;

// ── THE CHECK ────────────────────────────────────────────────────────────────

/** What the check answers: proposalCheck's own shape, each answer kept a word or a list. */
export interface FrontCheck extends ProposalCheck {
  readonly answers: Record<string, string | string[]>;
}

/**
 * THE ONE CHECK of a request's answers, in the shape proposalCheck answers in (src/lib/proposalNeeds.ts), so the route refuses by it as
 * it refuses by that: held, the questions left with nothing picked; empty, the boxes left with nothing typed; wrong, what the form never
 * sends — a key the answers lead to no question for, an answer not offered, an answer twice, one that stands alone beside another, a box
 * over its length, a month after this one or before January two years back; and the answers to keep, a list's in its own order. It fills
 * in no answer the request leaves out.
 */
export function frontCheck(request: { readonly need: FrontNeed; readonly answers: Readonly<Record<string, unknown>>; readonly today: string }): FrontCheck {
  const { need, answers, today } = request;
  const asked = frontQuestions(need, answers);
  const { year } = dayOf(today);
  const [first, last] = [monthOf(year - 2, 1), today.slice(0, 7)];
  const held: string[] = [];
  const empty: string[] = [];
  const wrong: string[] = Object.keys(answers).filter((key) => !asked.some((question) => question.key === key)).map((key) => `answers: no question asks "${key}"`);
  const kept: FrontCheck['answers'] = {};

  for (const question of asked) {
    const { key, words, kind, alone, answers: offered } = question;
    const given = answers[key];
    const refuse = (why: string): void => { wrong.push(`${words}: ${why}`); };

    if (isBox(question)) {
      if (given !== undefined && typeof given !== 'string') refuse('not words');
      else if (given === undefined || given.trim() === '') { if (!question.optional) empty.push(words); }
      else if (given.trim().length > LONGEST[question.kind]) refuse(`more than ${LONGEST[question.kind]} characters`);
      else kept[key] = given.trim();
    } else if (given === undefined || given === '' || (kind !== 'one' && Array.isArray(given) && given.length === 0)) {
      held.push(words);
    } else if (kind === 'one') {
      if (typeof given !== 'string') refuse('not one of its answers');
      else if (!offered.includes(given)) refuse(`"${given}" is not one of its answers`);
      else kept[key] = given;
    } else if (!Array.isArray(given) || wordsIn(given).length !== given.length) {
      refuse('an answer it does not offer');
    } else {
      const picked = wordsIn(given);
      const strange = picked.find((answer) => (kind === 'months' ? !/^\d{4}-(?:0[1-9]|1[0-2])$/.test(answer) : !offered.includes(answer)));
      if (strange !== undefined) refuse(kind === 'months' ? `"${strange}" is not a month` : 'an answer it does not offer');
      else if (new Set(picked).size !== picked.length) refuse('an answer twice');
      else if (alone !== undefined && picked.length > 1 && picked.includes(alone)) refuse(`"${alone}" stands alone`);
      else if (kind === 'months' && picked.some((month) => month > last)) refuse('a month after this one');
      else if (kind === 'months' && picked.some((month) => month < first)) refuse(`a month before January ${year - 2}`);
      else kept[key] = kind === 'months' ? [...picked].sort() : offered.filter((answer) => picked.includes(answer));
    }
  }
  return { held, empty, wrong, answers: kept };
}
