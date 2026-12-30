/**
 * SERVICE-PAY-01 (Alex, design canvas, 2026-12-29) — THE SERVICE TERMS, /terms/services: the terms of the work itself, bookkeeping, setups
 * and maintenance, which the card step's first box links to. The words are design-refs/service-pay-01/README.md's, word for word, each
 * typed here, once; src/app/terms/services/page.tsx draws them.
 *
 * THE DAY is kept with a card that is saved: it says which terms were agreed to. A change to a word here takes a new day with it, in both
 * of its two forms, or a visitor would agree to one set of terms under the day of another.
 *
 * A LEAF with no import.
 */

export const SERVICE_TERMS_PATH = '/terms/services';

/** The day of these terms: as a request keeps it, and as the page says it. */
export const SERVICE_TERMS_DAY = '2026-12-29';

/** One part of the terms, under its id: the link of a card step opens its own. */
export interface ServiceTermsPart {
  readonly id: 'all' | 'bookkeeping' | 'setups' | 'maintenance';
  readonly name: string;
  readonly terms: readonly { readonly name: string; readonly words: string }[];
}

export const SERVICE_TERMS = {
  name: 'Service Terms',
  updated: 'Last updated: December 29, 2026',
  /** The first paragraph, around its one link. */
  intro: {
    before: 'These are the terms for the work I do for you: bookkeeping, setups and maintenance. I’m Alex Stuart, and I work as Temple Stuart LLC. The site’s ',
    link: { words: 'Terms of Service', href: '/terms' },
    after: ' apply too. Where the two differ about this work, these apply.',
  },
  parts: [
    {
      id: 'all',
      name: 'Every service',
      terms: [
        { name: 'Paying.', words: 'Nothing is charged until I approve your request. Then I charge the card you saved the amount you agreed to. A monthly plan is charged again each month until you cancel.' },
        { name: 'Canceling.', words: 'You can cancel a monthly plan online at any time. I finish the month you’ve paid for, and you aren’t charged again.' },
        { name: 'Your first month.', words: 'If you’re not happy with the first month of a monthly plan, tell me before the second charge and I’ll refund it.' },
        { name: 'When I’m waiting on you.', words: 'If I wait 30 days for something I need from you, the work and the billing both pause until I have it.' },
        { name: 'Mistakes.', words: 'I fix my own mistakes free. If something has to be redone because of a change on your side, it’s $95 an hour, and I ask you first.' },
        { name: 'The most I could owe you.', words: 'If something goes wrong, the most I could owe you is what you paid me in the last three months.' },
        { name: 'What I’m not.', words: 'I’m a CPA candidate, not a licensed CPA. I don’t file taxes, run payroll, or give tax, legal or investment advice.' },
      ],
    },
    {
      id: 'bookkeeping',
      name: 'Bookkeeping',
      terms: [
        { name: 'What’s included.', words: 'Cash-basis books for one business: every account matched to its statement, and a profit and loss statement and a balance sheet each month.' },
        { name: 'Your price.', words: 'Your price is set by your transactions a month and how many accounts you have. If you go over your level two months in a row, your price moves up one level. I email you 30 days before it changes.' },
        { name: 'Catch-up.', words: 'Past months are charged once, before I start on them.' },
      ],
    },
    {
      id: 'setups',
      name: 'Setups',
      terms: [
        { name: 'Time.', words: 'A setup includes up to 20 hours of my time. After that I stop, unless you agree to more at $95 an hour.' },
        { name: 'Your accounts.', words: 'You open, own and pay for your hosting and provider accounts.' },
        { name: 'Using it in a business.', words: 'That needs the $99 a month plan, which starts the day your copy is running.' },
      ],
    },
    {
      id: 'maintenance',
      name: 'Maintenance',
      terms: [
        { name: 'The plan.', words: '$99 a month covers one hour of my time each month and your business license. More time is $95 an hour, and I ask you first.' },
        { name: 'By the hour.', words: '$95 an hour, with a one-hour minimum.' },
      ],
    },
  ] satisfies readonly ServiceTermsPart[],
  /** The last line, around the address to write to. */
  questions: { before: 'Questions? Email me at ', email: 'astuart@templestuart.com', after: '.' },
} as const;
