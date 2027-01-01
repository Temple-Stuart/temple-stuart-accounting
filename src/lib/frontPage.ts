/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE WORDS OF THE GUEST HOME PAGE, and what its window says of the plans. The spec is
 * design-refs/front-dash-01/Front-Page-Reference.html since FRONT-DASH-01 (Alex, design canvas, 2027-01-02), with its README beside it
 * (design-refs/service-pay-01/ from SERVICE-PAY-01, 2026-12-29, until then). The README of design-refs/service-pay-01/ still says how the
 * services behave, and that of design-refs/front-page-01/ how every other part does, but for its two sections on the software panel and
 * the sample account: the words are the design. The parts that draw them stand in src/components/front-page/, and type none of their own.
 *
 * TYPED HERE, ONCE: every word of the reference that has no other home. The five services' words (four until SERVICE-PAY-01, 2026-12-29)
 * are src/lib/frontServices.ts's, with the labels of who asks, and the sample account's src/lib/sampleDashboard.ts's (FRONT-DASH-01,
 * 2027-01-02; src/lib/sampleAccount.ts's until then), with the words of the Dashboard it is drawn as.
 *
 * READ, NOT TYPED: the three headlines (src/lib/brandLines.ts); the first two sections' names and the door to the story
 * (src/lib/homeActWords.ts); Compare plans, and Personal's and Business's names and lines, through plansCastleView
 * (src/lib/plansCastle.ts); the plan's own name, its price slot and its button (src/lib/offer/plans.ts); See the plan
 * (src/lib/wasHereWords.ts); the social accounts, the code and its licence (src/lib/footerWords.ts); the pages' addresses; the
 * sections' anchors (src/lib/homeAnchors.ts); the gold crest (src/lib/brandLockup.ts). Two of them end in an arrow at home, which this
 * page does not draw.
 *
 * THE TOOLS are the registry's, by module, through plansCastleView, under its labels. The order they are drawn in is typed here. If the
 * order and the registry's list differ by one name, this file throws and names it, so no list here can hold a tool the registry
 * does not, or lose one it does.
 *
 * NO COUNT: nothing here says how many tools a plan holds.
 *
 * PURE: no React, no clock, no fetch.
 */

import { PIPELINE_PATH } from '@/components/landing/pipelineWords';
import { COMPANY_LINE } from './brandLines';
import { BAR_MARK_SRC } from './brandLockup';
import { CODE_URL, FOOTER_SOCIALS, LICENSE_URL } from './footerWords';
import { FRONT_WHO, type FrontTerms } from './frontServices';
import { ABOUT_US_DOOR, BUILD_PILLAR, PLAN_PILLAR } from './homeActWords';
import { DEMO_ANCHOR, MY_TRIP_ANCHOR, SERVICES_ANCHOR } from './homeAnchors';
import { ABOUT_PATH } from './homePages';
import { planFor, priceLine, type HowToChoice } from './howTo';
import { MODULES, PLANS, priceSlot, type ModuleId, type Plan } from './offer/plans';
import { COMPARE_PLANS_HEADING, plansCastleView, type PlansCastleView } from './plansCastle';
import type { ToolName } from './problemSheet';
import { SEE_THE_PLAN } from './wasHereWords';

export class FrontPageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FrontPageError';
  }
}

/** A link: its words and where it goes; and whether it leaves the site, in a new tab. */
export interface FrontLink {
  readonly words: string;
  readonly href: string;
  readonly leaves?: true;
}

const ARROW = ' →';
/** Words that end in an arrow at home, without it: refused by name when they do not. */
function withoutArrow(words: string): string {
  if (!words.endsWith(ARROW)) throw new FrontPageError(`frontPage: ${words} ends in no arrow — its home says it without one now, so read it as it is`);
  return words.slice(0, -ARROW.length);
}

// ── THE SECTIONS ─────────────────────────────────────────────────────────────

/** Where each of the page's own links lands: the ids its sections carry. modules is the software section's own literal, and top and about are this page's. */
export const FRONT_IDS = { top: 'top', modules: 'modules', services: SERVICES_ANCHOR, travel: DEMO_ANCHOR, about: 'about', story: MY_TRIP_ANCHOR } as const;
const at = (id: string): string => `#${id}`;

const TRAVEL_NAME = 'Travel Booking';
const ABOUT_NAME = 'About Me';
const STORY_NAME = 'My Story';

export const FRONT_BRAND = { name: 'Temple Stuart', home: 'Temple Stuart home', href: at(FRONT_IDS.top), crest: '/brand/temple-stuart-crest.png', goldCrest: BAR_MARK_SRC } as const;

export const FRONT_BAR = {
  label: 'Main navigation',
  links: [
    { words: 'Software', href: at(FRONT_IDS.modules) },
    { words: 'Services', href: at(FRONT_IDS.services) },
    { words: TRAVEL_NAME, href: at(FRONT_IDS.travel) },
    { words: ABOUT_NAME, href: at(FRONT_IDS.about) },
    { words: STORY_NAME, href: at(FRONT_IDS.story) },
  ] satisfies readonly FrontLink[],
  login: 'Log in',
  create: 'Create free account',
  menu: 'Menu',
} as const;

// ── THE HERO ─────────────────────────────────────────────────────────────────

/** One slide: its headline, whose last word stands alone in italics; a door; and its picture, with where it was taken. FRONT-DASH-01 (2027-01-02): two lines stood between the headline and the door until then. */
export interface FrontSlide {
  readonly start: string;
  readonly last: string;
  readonly door: FrontLink;
  readonly picture: { readonly src: string; readonly alt: string; readonly position: string };
  /** The place, which names the slide's mark too; and the rest of it, which a small screen leaves out. */
  readonly place: string;
  readonly where: string;
}

const SLIDES: readonly Omit<FrontSlide, 'start' | 'last'>[] = [
  {
    door: { words: 'Explore software', href: at(FRONT_IDS.modules) },
    picture: { src: '/brand/front/mount-stuart.webp', alt: 'Mount Stuart House, seen across the front lawn', position: '62% 60%' },
    place: 'Mount Stuart House',
    where: ', Isle of Bute',
  },
  {
    door: { words: 'Explore services', href: at(FRONT_IDS.services) },
    picture: { src: '/brand/front/marble-hall.webp', alt: 'The star-painted ceiling of the Marble Hall at Mount Stuart', position: '50% 42%' },
    place: 'The Marble Hall',
    where: ', Mount Stuart',
  },
  {
    door: { words: 'Book travel', href: at(FRONT_IDS.travel) },
    picture: { src: '/brand/front/rothesay.webp', alt: 'The round walls and towers of Rothesay Castle', position: '50% 38%' },
    place: 'Rothesay Castle',
    where: ', Isle of Bute',
  },
];

/** The slides, each under its line of the company's three: as many slides as lines, and a line of more than one word, or it throws by name. */
export function frontSlides(headlines: readonly string[] = COMPANY_LINE): readonly FrontSlide[] {
  if (headlines.length !== SLIDES.length) throw new FrontPageError(`frontPage: ${headlines.length} headlines and ${SLIDES.length} slides — each slide draws one`);
  return SLIDES.map((slide, i) => {
    const cut = headlines[i].lastIndexOf(' ') + 1;
    if (cut === 0) throw new FrontPageError(`frontPage: the headline ${headlines[i]} is one word, and its last stands on a line of its own`);
    return { start: headlines[i].slice(0, cut), last: headlines[i].slice(cut), ...slide };
  });
}
export const FRONT_SLIDES = frontSlides();
export const FRONT_HERO = { pause: 'Pause slideshow', play: 'Play slideshow' } as const;

// ── THE SOFTWARE SECTION ─────────────────────────────────────────────────────

/**
 * The section's own words: its name; what a screen reader hears for the three picks over the window; the two buttons; and the plan's, in
 * the same window. FRONT-DASH-01 (2027-01-02): picks is new, back said the sample account until then, and the two sentences, the name
 * of the three tabs, the sample's tag and the name of its ranges are gone with what they stood on.
 */
export const FRONT_SOFTWARE = {
  name: PLAN_PILLAR.heading,
  picks: 'Your plan',
  build: 'Build your plan',
  compare: COMPARE_PLANS_HEADING,
  back: 'Back to the dashboard',
  buildTab: 'Build a plan',
  compareTab: 'Compare',
  included: 'Included',
  add: (name: string): string => `Add ${name}`,
  remove: (name: string): string => `Remove ${name}`,
} as const;

/** The three modules, as the plan says them in the window: a name, a line and the tools. FRONT-DASH-01 (2027-01-02): the three picks over the window wear the names too; a panel beside the section said them until then. */
export interface FrontModule {
  readonly module: ModuleId;
  readonly name: string;
  readonly line: string;
  readonly tools: readonly string[];
}

/** The order each module's tools are drawn in, by the sheet's own names. The words drawn are the plans' labels for them. */
const TOOL_ORDER: Readonly<Record<ModuleId, readonly ToolName[]>> = {
  personal: ['Calendar', 'Tasks', 'Time', 'Banking', 'Budget', 'Expenses', 'Mileage', 'Travel', 'Fixed Assets', 'Retirement', 'Debt', 'Bookkeeping', 'Tax'],
  business: ['CRM', 'Contracts', 'Invoicing', 'Payments', 'Bill Pay', 'Payroll', 'Sales Tax', 'Ent Filings', 'Compliance', 'FP&A'],
  trading: ['Brokerage', 'Trade Log'],
};
/** Trading's line, which this page says in its own words. */
const TRADING_LINE = 'Brokerage accounts and a trade log';

const EVERYTHING = plansCastleView({ business: true, trade: true });

/** Each module's tools, the registry's, in the order typed above. One the order leaves out, holds twice, or holds though the registry does not, throws and is named. */
export function frontTools(order: Readonly<Record<ModuleId, readonly ToolName[]>> = TOOL_ORDER, families: PlansCastleView['families'] = EVERYTHING.families): Readonly<Record<ModuleId, readonly string[]>> {
  const tools = families.flatMap((family) => family.tools);
  const listOf = (module: ModuleId): readonly string[] => {
    const held = tools.filter((tool) => tool.module === module);
    const drawn = order[module];
    const missing = held.map((tool) => tool.name).filter((name) => !drawn.includes(name));
    const extra = drawn.filter((name, i) => !held.some((tool) => tool.name === name) || drawn.indexOf(name) !== i);
    if (missing.length + extra.length > 0) {
      throw new FrontPageError(
        `frontPage: the order of ${module}'s tools and the registry's list differ` +
          `${missing.length > 0 ? ` — the order leaves out ${missing.join(', ')}` : ''}${extra.length > 0 ? ` — the order holds ${extra.join(', ')}, which the registry does not, or holds once` : ''}`,
      );
    }
    return [...held].sort((a, b) => drawn.indexOf(a.name) - drawn.indexOf(b.name)).map((tool) => tool.label);
  };
  return { personal: listOf('personal'), business: listOf('business'), trading: listOf('trading') };
}

/** The three, in the plans' own order. A module the plans' view does not name throws. */
export const FRONT_MODULES: readonly FrontModule[] = ((): readonly FrontModule[] => {
  const tools = frontTools();
  const choices = [EVERYTHING.personal, ...EVERYTHING.adds];
  return MODULES.map((module) => {
    const choice = choices.find((held) => held.module === module);
    if (choice === undefined) throw new FrontPageError(`frontPage: the plans' view names no ${module}`);
    return { module, name: choice.name, line: module === 'trading' ? TRADING_LINE : choice.line, tools: tools[module] };
  });
})();

/** What stands where a price will, while none is set. */
const PRICING_AT_LAUNCH = 'Pricing at launch';

/** The plan a choice makes: its name, its price line and its button's words. The plans are handed in by a test alone. */
export function frontPlan(choice: HowToChoice, plans: readonly Plan[] = PLANS): { readonly name: string; readonly price: string; readonly button: string } {
  const plan = planFor(choice, plans);
  const slot = priceSlot(plan);
  return { name: plan.name, price: slot.kind === 'unannounced' ? PRICING_AT_LAUNCH : priceLine(slot), button: slot.cta };
}

// ── THE SERVICES ─────────────────────────────────────────────────────────────

/** SERVICE-PAY-01 (Alex, design canvas, 2026-12-29): the section is its heading and its rows, with no sentence between them. */
export const FRONT_SERVICE_WORDS = {
  name: BUILD_PILLAR.heading,
  picture: { src: '/brand/front/financial-district.webp', alt: 'Stone and glass skyscrapers in New York’s Financial District' },
  who: FRONT_WHO,
  /** Beside the words of what may be left empty. */
  optional: '(optional)',
  /** The label of the field no visitor sees or fills. */
  trap: 'Website',
  /** Once the button is pressed with something missing: beside each question left, and under the fee. */
  miss: 'Please answer',
  left: (questions: number): string => (questions === 1 ? '1 question still needs an answer.' : `${questions} questions still need an answer.`),
  sending: 'Sending…',
  /** In the form's place once it is sent: with a card saved, where a price was asked for, and for a question. */
  sent: {
    card: { name: 'Request sent', line: 'I’ll check it and email you within one business day. Nothing is charged until I approve it. Then you’ll get a short start list with everything I need from you.' },
    quote: { name: 'Request sent', line: 'I’ll look at it and email you one fixed price within one business day. There’s nothing to pay yet.' },
    ask: { name: 'Message sent', line: 'I’ll reply within one business day.' },
  },
  found: 'How did you find me?',
  again: 'Change my request',
} as const;

/** The card step, in the fee's place. What the charge comes to is worked out from the answers (src/lib/frontServices.ts chargeWords). */
export const FRONT_CARD_WORDS = {
  by: 'Card details go to Stripe',
  /** In the empty boxes. The first three are Stripe's own, and it draws these words in them. */
  boxes: { number: 'Card number', expiry: 'MM / YY', cvc: 'CVC' },
  zip: 'ZIP',
  /** The first box to tick, around its link: each service's own part of the terms. */
  agree: 'I agree to the ',
  terms: { bookkeeping: 'bookkeeping terms', setups: 'setup terms', maintenance: 'maintenance terms' } satisfies Readonly<Record<FrontTerms, string>>,
  hold: 'Your card won’t be charged until I’ve reviewed your request.',
  submit: 'Submit for review',
  back: 'Back',
  /** When Stripe's script did not load, or the site has no key for it. The request was kept before this step, so the line is true. */
  failed: 'The card form didn’t load. I have your request, and I’ll email you within one business day.',
} as const;

// ── THE TRAVEL CARD ──────────────────────────────────────────────────────────

export const FRONT_TRAVEL = {
  name: TRAVEL_NAME,
  manage: { words: 'Manage a booking', href: '/booking/manage' },
  picture: { src: '/was-here/phuket-2026-10.jpg', alt: 'The sea from the green headlands of Phuket', place: 'Phuket, Thailand' },
  tabs: 'Travel searches',
  note: 'No software plan required. Travel insurance and connectivity are coming soon.',
} as const;

/** The live searches' tabs, in their order. The label is the search's own once the searches are in; until then this one stands in the same place. */
export const FRONT_TABS = [
  { key: 'events', label: 'Events', title: 'Find an event worth traveling for', line: 'Explore events by interest and build a trip around a date.', button: 'Find events' },
  { key: 'flights', label: 'Flights', title: 'Find a flight', line: 'Compare fares, routes and departure times for your next trip.', button: 'Find flights' },
  { key: 'hotels', label: 'Hotels', title: 'Find a hotel', line: 'Compare rooms and nightly prices for the dates of your stay.', button: 'Find hotels' },
  { key: 'transit', label: 'Getting around', title: 'Find a ride from the airport', line: 'Compare airport transfers and fast-track services where you land.', button: 'Find transfers' },
  { key: 'activities', label: 'Things to do', title: 'Find something to do', line: 'Browse tours and experiences in the city you are visiting.', button: 'Find tours' },
  { key: 'visa', label: 'Visa', title: 'Check your visa', line: 'See the rule for your passport, how long you can stay and where to apply.', button: 'Check visa rules' },
] as const;
export type FrontTab = (typeof FRONT_TABS)[number];
export type FrontTabKey = FrontTab['key'];

/** A live search's tab, by its key: one this page has no words for throws and is named. */
export function frontTab(key: string): FrontTab {
  const tab = FRONT_TABS.find((held) => held.key === key);
  if (tab === undefined) throw new FrontPageError(`frontPage: the travel card has no words for the live search ${key}`);
  return tab;
}

// ── ABOUT ME AND MY STORY ────────────────────────────────────────────────────

export const FRONT_ABOUT = {
  name: ABOUT_NAME,
  quote: '“Everyone was showing me the life they were living. I wanted to understand how to build one of my own.”',
  paragraphs: [
    'I’m Alex Stuart, an accountant and the founder of Temple Stuart. I’m a CPA candidate, not a licensed CPA. I built this software to find out if I could spend less traveling the world than I was paying in rent in Los Angeles.',
    'In June 2026, I left LA to test it.',
  ],
  door: { words: withoutArrow(ABOUT_US_DOOR), href: ABOUT_PATH },
} as const;

export const FRONT_STORY = {
  name: STORY_NAME,
  newer: 'Newer posts',
  older: 'Older posts',
  lede: 'What I planned, what I spent and what happened along the way.',
  post: 'Read the post',
  plan: withoutArrow(SEE_THE_PLAN),
  costs: 'Trip costs',
  currency: 'USD',
  all: 'View all posts',
} as const;

// ── THE FOOT ─────────────────────────────────────────────────────────────────

const LICENCE: FrontLink = { words: 'CC BY-SA 4.0', href: 'https://creativecommons.org/licenses/by-sa/4.0/', leaves: true };

export const FRONT_FOOT = {
  products: {
    name: 'Products',
    links: [
      { words: PLAN_PILLAR.heading, href: at(FRONT_IDS.modules) },
      { words: BUILD_PILLAR.heading, href: at(FRONT_IDS.services) },
      { words: TRAVEL_NAME, href: at(FRONT_IDS.travel) },
    ] satisfies readonly FrontLink[],
    compare: COMPARE_PLANS_HEADING,
  },
  company: {
    name: 'Company',
    links: [
      { words: ABOUT_NAME, href: at(FRONT_IDS.about) },
      { words: STORY_NAME, href: at(FRONT_IDS.story) },
      { words: 'How it works', href: PIPELINE_PATH },
      { words: 'Clone on GitHub', href: CODE_URL, leaves: true },
    ] satisfies readonly FrontLink[],
  },
  social: { name: 'Social', links: FOOTER_SOCIALS.map(({ name, href }): FrontLink => ({ words: name, href, leaves: true })) },
  law: 'Temple Stuart is not a CPA firm, tax preparer, or licensed financial advisor. All tax figures generated by this platform are estimates for informational purposes only and must be verified by a qualified tax professional before filing. Use of this software does not constitute tax advice.',
  owner: '© 2026 Temple Stuart, LLC',
  links: [
    { words: 'Pricing', href: '/how-pricing-works' },
    { words: 'Terms', href: '/terms' },
    { words: 'Privacy', href: '/privacy' },
    { words: 'License', href: LICENSE_URL, leaves: true },
    { words: 'Contact', href: 'mailto:astuart@templestuart.com' },
  ] satisfies readonly FrontLink[],
  credits: 'Image credits',
  /** Who made each picture. A picture shared alike names its licence, and says what was done to it. */
  pictures: [
    { maker: 'Mount Stuart House and the Marble Hall: User:Colin, Wikimedia Commons', licence: LICENCE },
    { maker: 'Rothesay Castle: Ellievking1, Wikimedia Commons', licence: LICENCE },
    { maker: 'Financial District, New York: Kevin Bessat, Unsplash', licence: null },
    { maker: 'Travel photographs: Alex Stuart', licence: null },
  ] satisfies readonly { readonly maker: string; readonly licence: FrontLink | null }[],
  resized: 'resized',
} as const;
