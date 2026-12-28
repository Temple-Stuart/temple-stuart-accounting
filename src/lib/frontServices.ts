/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE FOUR SERVICES of the guest home page: their words, their questions, their fees
 * and the one check of a request. The spec is design-refs/front-page-01/: the words are the reference's, the fees and the keys the
 * README's table. Each word is typed here, once; the page (src/components/front-page/FrontServices.tsx), the form's state
 * (src/hooks/useFrontRequest.ts), the request route (src/app/api/proposals/route.ts) and the CRM (src/lib/crm/crm.ts) read them.
 *
 * THE KEYS are the table's own words for a request, FRONT_NEEDS of src/lib/proposalNeeds.ts. The services are typed by them, so a
 * service too many or too few stops the type-check, and src/lib/frontPageLaw.ts holds the two lists equal at build.
 *
 * EVERY QUESTION OPENS ON ITS FIRST ANSWER. A pick-one takes the answer pressed. The one pick-any, the modules, adds it or drops it,
 * keeps the list's order, and never lets the last one go.
 *
 * THE FEE is worked out from the answers, here, and nowhere else. It is drawn beside the form and never sent: a visitor's word is not
 * taken for a price.
 *
 * REFUSED BY NAME, never passed through: a question or an answer this list does not hold.
 *
 * PURE: its one import is a type. No React, no clock, no fetch.
 */

import type { FrontNeed, ProposalCheck } from './proposalNeeds';

export class FrontServicesError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FrontServicesError';
  }
}

// ── THE LIST ─────────────────────────────────────────────────────────────────

export interface FrontQuestion {
  readonly key: string;
  readonly words: string;
  /** Pick any, or pick one. */
  readonly many: boolean;
  readonly answers: readonly string[];
}

export interface FrontService {
  readonly need: FrontNeed;
  readonly name: string;
  /** The fee as the row says it. */
  readonly rowFee: string;
  /** What it is, over the form; and what it is not, under it. */
  readonly line: string;
  readonly scope: string;
  readonly questions: readonly FrontQuestion[];
}

const NOT_SURE = 'Not sure';
const FULL_NAME = 'Full setup';
const PARTIAL_NAME = 'Partial setup';
/** Asked by both setups, in the same words. */
const PROVIDERS: FrontQuestion = { key: 'providers', words: 'Are your provider accounts approved?', many: false, answers: ['Yes', 'Waiting for approval', 'I need guidance'] };
const VOLUME: FrontQuestion = { key: 'volume', words: 'Average transactions per month over the last three months', many: false, answers: ['Up to 100', '101–200', '201–300', '301–400', NOT_SURE] };
const ACCOUNTS: FrontQuestion = { key: 'accounts', words: 'How many bank and card accounts?', many: false, answers: ['1–3', '4', '5', '6', '7', '8', NOT_SURE] };
const MODULES: FrontQuestion = { key: 'modules', words: 'Which modules do you need? Select all that apply.', many: true, answers: ['Travel booking', 'Banking & books', 'Budgeting & planning', 'Invoicing & payments', 'Trading'] };

const BY_NEED: Readonly<Record<FrontNeed, Omit<FrontService, 'need'>>> = {
  books: {
    name: 'Bookkeeping',
    rowFee: 'From $350 / month',
    line: 'Monthly bookkeeping for one business with up to 400 transactions and eight accounts. I reconcile your accounts and prepare a profit and loss statement and balance sheet.',
    scope: 'For one business with cash-basis books. Count each posted bank or card entry once. Payroll, tax filing and historical cleanup are separate from the monthly service.',
    questions: [VOLUME, ACCOUNTS, { key: 'current', words: 'Are your books up to date?', many: false, answers: ['Yes', 'Behind', NOT_SURE] }],
  },
  full: {
    name: FULL_NAME,
    rowFee: '$2,500 / project',
    line: 'I install the complete Temple Stuart system in your cloud account, configure every supported connection you use and test everything with you.',
    scope: 'One private installation. You cover hosting and third-party fees. Setup uses existing Temple Stuart features and connections. Custom development and data migration are excluded.',
    questions: [PROVIDERS, { key: 'start', words: 'When would you like to start?', many: false, answers: ['As soon as possible', 'In 2–4 weeks', 'Later'] }],
  },
  partial: {
    name: PARTIAL_NAME,
    rowFee: 'From $1,500 / project',
    line: 'Choose the parts of Temple Stuart you want to use. I’ll set them up and test their supported connections.',
    scope: 'The first module is $1,500. Each additional module is $250. All five qualify for full setup at $2,500. Hosting and provider fees are separate.',
    questions: [MODULES, PROVIDERS],
  },
  upkeep: {
    name: 'Maintenance',
    rowFee: '$150 / hour',
    line: 'Available only for installations I set up for you. I can install updates, restore existing connections and troubleshoot issues.',
    scope: 'Scheduled maintenance covers existing features. I’ll confirm the work, cost and timing with you before I start.',
    questions: [
      { key: 'which', words: 'Which installation needs work?', many: false, answers: [FULL_NAME, PARTIAL_NAME] },
      { key: 'work', words: 'What do you need?', many: false, answers: ['Software update', 'Reconnect a provider', 'Troubleshooting'] },
    ],
  },
};

/** The four, in the order of their rows. */
export const FRONT_SERVICES: readonly FrontService[] = (Object.keys(BY_NEED) as FrontNeed[]).map((need) => ({ need, ...BY_NEED[need] }));

/** One of the four, by its key. */
export function frontService(need: FrontNeed): FrontService {
  return { need, ...BY_NEED[need] };
}

// ── THE ANSWERS ──────────────────────────────────────────────────────────────

/** A service's answers, each under its question's key: the one picked, or the ones picked, in the list's order. */
export type FrontAnswers = Readonly<Record<string, string | readonly string[]>>;

/** As the form opens: every question on its first answer. */
export function firstAnswers(need: FrontNeed): FrontAnswers {
  return Object.fromEntries(BY_NEED[need].questions.map((q) => [q.key, q.many ? [q.answers[0]] : q.answers[0]]));
}

/** One press on an answer. */
export function pressAnswer(need: FrontNeed, answers: FrontAnswers, key: string, answer: string): FrontAnswers {
  const question = BY_NEED[need].questions.find((q) => q.key === key);
  if (question === undefined) throw new FrontServicesError(`frontServices: ${need} asks no question under ${key}`);
  if (!question.answers.includes(answer)) throw new FrontServicesError(`frontServices: ${question.words} — ${answer} is not one of its answers`);
  if (!question.many) return { ...answers, [key]: answer };
  const now = pickedOf(answers, key);
  const next = question.answers.filter((offered) => (offered === answer ? !now.includes(offered) : now.includes(offered)));
  return next.length === 0 ? answers : { ...answers, [key]: next };
}

/** What is picked under a question's key, as a list: refused by name when nothing is kept there. */
export function pickedOf(answers: FrontAnswers, key: string): readonly string[] {
  const kept = answers[key];
  if (kept === undefined) throw new FrontServicesError(`frontServices: no answer is kept under ${key}`);
  return typeof kept === 'string' ? [kept] : kept;
}

// ── THE FEE ──────────────────────────────────────────────────────────────────

/** What a set of answers costs: the dollars; whether that is the price, or only where it starts; and the words under it. */
export interface FrontFee {
  readonly dollars: number;
  readonly firm: boolean;
  readonly note: string;
}

const BOOKS_MONTH = 350;
const BOOKS_ACCOUNT = 50;
const SETUP = 2500;
const FIRST_MODULE = 1500;
const NEXT_MODULE = 250;
const UPKEEP_HOUR = 150;

/** Bookkeeping's price is set for the first volume alone, by the number of accounts: the first answer holds up to three, and each one after it is one account more. */
function booksFee(answers: FrontAnswers): Pick<FrontFee, 'dollars' | 'firm'> {
  const [volume] = pickedOf(answers, VOLUME.key);
  const [accounts] = pickedOf(answers, ACCOUNTS.key);
  if (volume !== VOLUME.answers[0] || accounts === NOT_SURE) return { dollars: BOOKS_MONTH, firm: false };
  return { dollars: BOOKS_MONTH + BOOKS_ACCOUNT * ACCOUNTS.answers.indexOf(accounts), firm: true };
}

export function frontFee(need: FrontNeed, answers: FrontAnswers): FrontFee {
  switch (need) {
    case 'books':
      return { ...booksFee(answers), note: 'Includes up to three accounts. Each additional account is $50 a month. I’ll confirm the fee after reviewing a sample month.' };
    case 'full':
      return { dollars: SETUP, firm: true, note: 'All modules and supported connections are included at one price. Includes testing and a walkthrough.' };
    case 'partial': {
      const picked = pickedOf(answers, MODULES.key);
      const every = picked.length === MODULES.answers.length;
      return {
        dollars: every ? SETUP : FIRST_MODULE + NEXT_MODULE * (picked.length - 1),
        firm: true,
        note: every ? 'All five modules, the same as full setup.' : `${picked.join(', ')}. I’ll configure and test the included connections.`,
      };
    }
    case 'upkeep':
      return { dollars: UPKEEP_HOUR, firm: true, note: 'One-hour minimum. I’ll review the current version, apply the update and test the affected tools.' };
  }
}

const FEE_PER: Readonly<Record<FrontNeed, string>> = { books: '/ month', full: 'one time', partial: 'one time', upkeep: '/ hour' };

/** Whole dollars, as the page writes them: $2,500. */
function dollarWords(dollars: number): string {
  return `$${String(dollars).replace(/\B(?=(?:\d{3})+$)/g, ',')}`;
}

/** The fee in words: the sum, what it is for, the note, the button that sends the request, and the line once it is sent. A price that is not set is where it starts, and the button asks for a quote. */
export function frontFeeWords(need: FrontNeed, answers: FrontAnswers): { readonly sum: string; readonly per: string; readonly note: string; readonly send: string; readonly sent: string } {
  const { dollars, firm, note } = frontFee(need, answers);
  return {
    sum: firm ? dollarWords(dollars) : `From ${dollarWords(dollars)}`,
    per: FEE_PER[need],
    note,
    send: firm ? 'Send request' : 'Request a quote',
    sent: firm ? 'I’ll check it and email you.' : 'I’ll check it and email you the fee.',
  };
}

// ── THE CHECK ────────────────────────────────────────────────────────────────

/**
 * THE ONE CHECK of a request's answers, in the shape proposalCheck answers in (src/lib/proposalNeeds.ts), so the route refuses by it as
 * it refuses by that: held, the questions left without an answer; wrong, what the form never sends — a key no question asks, an answer
 * not offered, an answer twice; and the answers to keep, a pick-any's in the list's order. None of the four asks for a text, so empty
 * is always empty. It reads the service's list and the answers and nothing else, and it fills in no answer the request leaves out.
 */
export function frontCheck(request: { readonly need: FrontNeed; readonly answers: Readonly<Record<string, unknown>> }): ProposalCheck {
  const { questions } = BY_NEED[request.need];
  const held: string[] = [];
  const wrong: string[] = [];
  const kept: Record<string, string | string[]> = {};
  for (const key of Object.keys(request.answers)) {
    if (!questions.some((q) => q.key === key)) wrong.push(`answers: no question asks "${key}"`);
  }
  for (const { key, words, many, answers: offered } of questions) {
    const given = request.answers[key];
    if (given === undefined || given === '' || (many && Array.isArray(given) && given.length === 0)) {
      held.push(words);
    } else if (many) {
      if (!Array.isArray(given) || given.some((answer) => !offered.includes(answer as string))) wrong.push(`${words}: an answer it does not offer`);
      else if (new Set(given).size !== given.length) wrong.push(`${words}: an answer twice`);
      else kept[key] = offered.filter((answer) => given.includes(answer));
    } else if (typeof given !== 'string' || !offered.includes(given)) {
      wrong.push(typeof given === 'string' ? `${words}: "${given}" is not one of its answers` : `${words}: not one of its answers`);
    } else {
      kept[key] = given;
    }
  }
  return { held, empty: [], wrong, answers: kept };
}
