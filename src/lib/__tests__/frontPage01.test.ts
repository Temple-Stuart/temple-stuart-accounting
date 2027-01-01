/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE, AS DRAWN.
 *
 * The spec is a file: design-refs/front-dash-01/Front-Page-Reference.html is the page, in every state (FRONT-DASH-01, Alex, design canvas,
 * 2027-01-02; design-refs/service-pay-01/ held it until then). The README beside it says how the hero and the software section behave,
 * with every figure of the sample account by month; the one in design-refs/service-pay-01/ how the services do; and the one in
 * design-refs/front-page-01/ how every other part does. The parts stand in src/components/front-page/, under the reference's own
 * stylesheet; their words are src/lib/frontPage.ts's and src/lib/frontServices.ts's, the sample account src/lib/sampleDashboard.ts's
 * (src/lib/sampleAccount.ts's until FRONT-DASH-01), the forms' state src/hooks/useFrontRequest.ts's, and the build's law
 * src/lib/frontPageLaw.ts's.
 *
 * SERVICE-PAY-01 (Alex, design canvas, 2026-12-29): seventeen of the states are that step's, the services'. P6, P7 and P8, which held the
 * four forms that step replaced, moved to src/lib/__tests__/servicePay01.test.ts, said anew. The other parts keep the numbers they had.
 * FRONT-DASH-01 (2027-01-02): the reference and its thirty-one states are this step's, and the two older references stay on file.
 *
 *   P1  THE HANDOFF — the ten files by size and sha256 (FRONT-DASH-01, 2027-01-02: its two beside the eight); the reference holds one
 *       block named rest and thirty-one states; front-page.css is its block, byte for byte; every class in it is fp, opens with fp-, or
 *       is one of the ts-tm- names the travel panels wear, and no rule stands outside them but html:has(.fp); a container block's rules
 *       are read as a media block's, and a movement by its name, which opens with fp- too; this page alone loads the stylesheet and the
 *       two faces, and no other file wears one of its classes; DESIGN.md's table is the stylesheet's colours;
 *   P2  THE PAGE, RENDERED — each part's view, in the reference's state, is the reference's markup, element for element, attributes in any
 *       order: the page at rest part by part, then whole, then each of the thirty-one states (FRONT-DASH-01, 2027-01-02), and the three
 *       pictures the reference does not draw, from the parts of the five it does. The four trips are read off the reference; the travel
 *       card is drawn with stand-in modes whose panels are its bracketed lines;
 *   P3  THE WORDS — every word drawn is a leaf's, and none of the eleven parts types one; every picture is drawn, which is each of the
 *       four plans with each of its books in view, eight in all; no state draws a number of tools; nothing on the page says what the
 *       strip is, and the strip is empty and hidden from a screen reader; the four picture credits are in the foot;
 *   P4  THE PLAN — the three lists hold the registry's tools and no other, 25 in all, each once; an order that lacks one, or holds one too
 *       many, throws by name; what is in the plan names it in all four cases, in both lists; an announced price stands in place of
 *       Pricing at launch. THE PRESSES, run by hand over the README's table (FRONT-DASH-01, 2027-01-02; two tabs and a range until then):
 *       a pick adds and takes out, and goes back to the picture; a place that waits and the statement's own buttons add and never take
 *       out; taking out the book in view leaves Personal, and taking out another leaves the one in view; the plan's two lists change the
 *       same plan and stay open;
 *   P5  THE SAMPLE, said anew (FRONT-DASH-01, 2027-01-02; a line chart's figures and marks until then) — THE STATEMENTS: each row is the
 *       README's own accounts added up here, by month and for the year. THE SUMS: each number is its statement's last row; the ring is its
 *       book's costs, and its shares add to 100; net worth rose by what the books in the plan made, to the cent. THE LINE: 121 points wide
 *       and 73 on a phone, between its lowest mark and its highest, ending where net worth does, the same twice; another day moves the
 *       year alone; the three refusals. THE WORDS: each is the one the signed-in Dashboard prints in that place, read from its home, so a
 *       rename there is caught here;
 *   P9  THE DOORS — the six anchors stand once each, and every link to an anchor lands on one of them; the travel card has six tabs, each
 *       shut until it is asked for and open from then on; the three things that ask for a tab by themselves open theirs; the card as it
 *       waits is the card at rest, with the live searches' own tabs; the searches come by themselves, after the page; an old link to a step
 *       goes on to its page; and the plan is asked for through one function, which brings the window into view when its top is above the
 *       screen or fewer than 260 pixels of it would show, while a tab or the cross never moves the page;
 *   P10 THE LAW — over the tree it says nothing; over each of its breaks, made by hand, it says that one thing.
 *
 * Source is read through code() and comments() only (the reader law, src/lib/sourceText.ts), and the pictures' bytes through photoBytes()
 * (src/lib/photoSize.ts). rejoin() puts a file's two halves back together and is used where the file itself is the subject: the handoff,
 * the stylesheet and DESIGN.md. Every name, address and answer here is made up for the test, and every trip is the reference's. No clock, no
 * live call, no database. What a browser must show cannot be held here — the page beside the reference at each width, the slides as they
 * turn, the row as it scrolls, the searches as they arrive. That is in the PR.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code as readCode, comments as readComments, rejoin } from '../sourceText';
import { photoBytes, webpSize } from '../photoSize';
import * as pageWords from '../frontPage';
import * as serviceWords from '../frontServices';
import { FRONT_FOOT, FRONT_MODULES, FRONT_SERVICE_WORDS, FRONT_SOFTWARE, FRONT_TABS, FrontPageError, frontPlan, frontTab, frontTools } from '../frontPage';
import { chargeWords, firstAnswers, frontFeeWords, frontQuestions, frontService, FRONT_SERVICES, monthYears, type FrontAnswers } from '../frontServices';
import { FRONT_PICTURES, frontPageLaw } from '../frontPageLaw';
import { SAMPLE_ACCOUNT_WORDS, SAMPLE_BOOKS, SAMPLE_CHART_WORDS, SampleDashboardError, sampleDashboard, type SampleBook, type SampleDashboard, type SampleDashboardErrorCode, type SamplePlace, type SamplePlot } from '../sampleDashboard';
import { FUNCTIONAL_CURRENCY, functionalMoneyWords } from '../books/functionalCurrency';
import { NET_WORTH_WORDS, BALANCE_SHEET_TITLE } from '../home/balanceSheetCard';
import { HOME_NAME } from '../home/homeName';
import { BOOK_PICK_WORDS, NET_PROFIT_WORDS, NET_SAVINGS_WORDS, NET_TRADING_WORDS, REPORT_STATEMENTS, REPORT_TITLE, REVENUE_WORDS, TOTAL_EXPENSES_WORDS, TRADING_INCOME_WORDS, TREND_HEAD_WORDS } from '../home/homeReport';
import { CASH_FLOW_TITLE, COST_GROUPS, INCOME_WORDS, PNL_TITLE } from '../home/homeStatements';
import { MARGIN_WORDS, MOST_PARTS, OTHER_PART_WORDS, RING, RING_ROUND, SAVED_WORDS, SPENDING_TITLE, TOP_CARDS, TOP_KEYS, TRADING_SPENDING_TITLE, costADayWords, ringArcsOf, winRateWords } from '../home/homeTop';
import { ACCOUNT_HEAD_WORDS, TOTAL_WORD } from '../home/statementCard';
import { ALL_DAYS_WORDS, BEAD, HALO, MARK_GAP, WORDS_DROP, WORTH_WINDOWS, chartDayWords, markWords } from '../home/worthChart';
import { LOCATION_WORDS } from '../operations/locationClass';
import { FIND_TOOL_WORDS, SHORTCUTS_WORDS, SHORTCUT_TOOLS } from '../shellFrame';
import { FRONT_NEEDS, needCheckWords, type FrontNeed } from '../proposalNeeds';
import { DECK_STEP_IDS, PIPELINE_PATH } from '@/components/landing/pipelineWords';
import type { HowToChoice } from '../howTo';
import type { LiveStopCard } from '../liveStopCards';
import { MODULES, PLANS, type ModuleId } from '../offer/plans';
import { plansCastleView } from '../plansCastle';
import type { ToolName } from '../problemSheet';
import { TOOL_REGISTRY } from '../toolRegistry';
import { liveStopCostRows } from '../tripPostWords';
import { LIVE_STOP_IMAGES } from '../wasHere';
import { LIVE_COST_HEADS, LIVE_STOPS_UNREAD, stayWords, titlePlace } from '../wasHereWords';
import type { Experience } from '../experiences';
import type { ToggleMode } from '@/components/ui/ToggleStrip';
import { frontRequestStart, type FrontForm, type FrontRequest, type FrontTyped } from '@/hooks/useFrontRequest';
import GuestTripStrip from '@/components/landing/GuestTripStrip';
import type { BookingBoxProps } from '@/components/landing/LandingBookingSection';
import FrontPage from '@/components/front-page/FrontPage';
import FrontAbout from '@/components/front-page/FrontAbout';
import FrontDash from '@/components/front-page/FrontDash';
import { FrontBarView } from '@/components/front-page/FrontBar';
import { FrontCardView, type FrontCardViewProps } from '@/components/front-page/FrontCard';
import FrontFooter, { FrontFooterView } from '@/components/front-page/FrontFooter';
import { FrontHeroView } from '@/components/front-page/FrontHero';
import { FrontServicesView } from '@/components/front-page/FrontServices';
import FrontSoftware, { FrontSoftwareView, type FrontPlanView, type FrontWindowView } from '@/components/front-page/FrontSoftware';
import { FRONT_ROW_START, FrontStoryView } from '@/components/front-page/FrontStory';
import { FrontTravelAtRest, FrontTravelBox, FrontTravelView } from '@/components/front-page/FrontTravel';

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const FOLDER = 'design-refs/front-dash-01';
const REFERENCE = `${FOLDER}/Front-Page-Reference.html`;
/** This step's README: what each press does, and every figure of the sample account by month. */
const DASH_README = `${FOLDER}/README.md`;
/** The two older ones, which stay on file: the services', and the first, whose README still says how every part but the hero, the software section and the services behaves. */
const SERVICES = 'design-refs/service-pay-01';
const OLDER = 'design-refs/front-page-01';
const README = `${OLDER}/README.md`;
const PARTS = 'src/components/front-page';
const SHEET = `${PARTS}/front-page.css`;
const TRAVEL = `${PARTS}/FrontTravel.tsx`;
const SOFTWARE = `${PARTS}/FrontSoftware.tsx`;
const DASH = `${PARTS}/FrontDash.tsx`;
const SAMPLE_LEAF = 'src/lib/sampleDashboard.ts';
const GUEST = 'src/components/landing/GuestLanding.tsx';
const HOOK = 'src/hooks/useFrontRequest.ts';
const CARD = `${PARTS}/FrontCard.tsx`;
const ADD_ROUTE = 'src/app/api/proposals/add/route.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const DESIGN = 'DESIGN.md';
const DESIGN_HEADING = '## The guest home page (FRONT-PAGE-01, 2026-12-28)';
const MIGRATION = '20261229190000_service_pay_01_orders';
/** The day the reference is drawn for. The sample account's year is the one before its day's, so the reference's picture says 2025. */
const TODAY = '2026-12-28';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** Each file is split once: nothing here writes a file, so what the reader gave it would give again. */
const kept = (read: (file: string) => string): ((file: string) => string) => {
  const held = new Map<string, string>();
  return (file) => { if (!held.has(file)) held.set(file, read(file)); return held.get(file) as string; };
};
const code = kept(readCode);
const comments = kept(readComments);
/** A whole file, through the reader: its two halves put back together are the file (sourceText.ts rejoin). */
const whole = kept((file) => rejoin(code(file), comments(file)));
const sha256 = (data: string | Uint8Array): string => (typeof data === 'string' ? createHash('sha256').update(data, 'utf8') : createHash('sha256').update(data)).digest('hex');
/** One thing found exactly once in a text, and something else put in its place. */
function once(text: string, find: string, put: string): string {
  assert.equal(count(text, find), 1, `found once: ${find}`);
  return text.split(find).join(put);
}
/** Every .ts / .tsx file under src that is not a test. */
const srcFiles = (dir = 'src'): string[] => readdirSync(resolve(ROOT, dir)).flatMap((name) => {
  const rel = join(dir, name);
  if (statSync(resolve(ROOT, rel)).isDirectory()) return name === '__tests__' ? [] : srcFiles(rel);
  return /\.tsx?$/.test(name) ? [rel] : [];
});
const nothing = (): void => undefined;

// ── markup, read as pieces ───────────────────────────────────────────────────

const VOID = new Set(['img', 'input', 'br']);
const unescaped = (s: string): string => s.replace(/&#x27;/g, '\'').replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
/**
 * A run of markup as pieces, in document order: each opening tag with its attributes sorted, each closing tag, each run of text as it
 * stands. A note is dropped, and so is a run of blanks that holds a line break: the reference breaks its lines inside its tags, and such a
 * run only lays the file out.
 */
function piecesOf(html: string): string[] {
  const out: string[] = [];
  for (const [all, close, tag, rest] of html.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:[^>"]|"[^"]*")*)>|[^<]+/g)) {
    if (all.startsWith('<!--')) continue;
    if (tag === undefined) { if (!/^\s*\n\s*$/.test(all)) out.push(`#${unescaped(all)}`); continue; }
    const attrs = [...rest.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map(([, name, value]) => (value === undefined ? name : `${name}="${unescaped(value)}"`)).sort();
    out.push(close === '/' ? `</${tag}>` : `<${[tag, ...attrs].join(' ')}>`);
  }
  return out;
}
const tagOf = (piece: string): string | undefined => /^<([\w-]+)/.exec(piece)?.[1];
/** An attribute's value on an opening tag, or null. */
const attrOf = (piece: string, name: string): string | null => new RegExp(` ${name}="([^"]*)"`).exec(piece)?.[1] ?? null;
/** The element that opens at a place, whole. */
function elementAt(pieces: readonly string[], from: number): string[] {
  for (let i = from, depth = 0; i < pieces.length; i += 1) {
    if (pieces[i].startsWith('</')) depth -= 1;
    else if (pieces[i].startsWith('<') && !VOID.has(tagOf(pieces[i]) as string)) depth += 1;
    if (depth === 0) return pieces.slice(from, i + 1);
  }
  return assert.fail(`${pieces[from]} closes`);
}
/** Every element of a tag that carries an attribute, each whole. */
const elementsOf = (pieces: readonly string[], tag: string, attr = ''): string[][] => pieces.flatMap((piece, i) => (tagOf(piece) === tag && (attr === '' || piece.slice(1, -1).includes(` ${attr}`)) ? [elementAt(pieces, i)] : []));
/** The first of them. */
function elementOf(pieces: readonly string[], tag: string, attr = ''): string[] {
  const [first] = elementsOf(pieces, tag, attr);
  assert.ok(first, `a ${tag} with ${attr} stands there`);
  return first;
}
const inside = (element: readonly string[]): string[] => element.slice(1, -1);
/** The runs of text in a stretch, and the same as one line. */
const runsOf = (pieces: readonly string[]): string[] => pieces.filter((piece) => piece.startsWith('#')).map((piece) => piece.slice(1));
const wordsOf = (pieces: readonly string[]): string => runsOf(pieces).join('');
const drawn = (node: React.ReactElement): string[] => piecesOf(renderToStaticMarkup(node));

const PAGE = piecesOf(whole(REFERENCE));
const REST = elementOf(PAGE, 'div', 'data-state="rest"');
const STATES = [
  'bar-open', 'hero-2', 'hero-3', 'dash-business', 'dash-trading', 'dash-both', 'dash-both-business', 'panel-build', 'panel-build-both', 'panel-compare',
  'service-books-open', 'service-books-both', 'service-books-missing', 'service-books-quote', 'service-books-catch-up', 'service-full-business', 'service-partial-four', 'service-upkeep-broke',
  'service-sending', 'service-refused', 'service-card', 'service-card-whole', 'service-card-refused', 'service-card-failed', 'service-sent', 'service-sent-quote', 'service-sent-ask',
  'travel-flights-open', 'story-costs', 'story-unread', 'foot-credits',
] as const;
/** What a state's block holds. */
const stateOf = (name: (typeof STATES)[number]): string[] => inside(elementOf(PAGE, 'div', `data-state="${name}"`));

// ── the made-up trips and the stand-in searches, read off the reference ──────

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The last day of a stay, read back from its words: they end in a day and a year, and in a month too when it is not the first day's. */
function lastDayOf(from: string, words: string): string {
  const said = /–\s?(?:([A-Z][a-z]{2}) )?(\d{1,2}), (\d{4})$/.exec(words);
  assert.ok(said, `${words} ends in a day`);
  const month = said[1] === undefined ? from.slice(5, 7) : String(MONTHS.indexOf(said[1]) + 1).padStart(2, '0');
  return `${said[3]}-${month}-${said[2].padStart(2, '0')}`;
}
const centsOf = (words: string): number | null => (words === '—' ? null : Number(words.replace(/[$,.]/g, '')));
/** The reference's four trips, as the page is handed them: the first drawn is the newest, and the loader hands the oldest first. */
const TRIPS: LiveStopCard[] = elementsOf(REST, 'article', 'class="fp-post"').map((post, i, all): LiveStopCard => {
  const picture = post.find((piece) => tagOf(piece) === 'img') as string;
  const from = attrOf(elementOf(post, 'time')[0], 'dateTime') as string;
  const [city, region] = wordsOf(elementOf(post, 'h3')).split(', ');
  const lines = elementsOf(elementOf(post, 'tbody'), 'tr').map((row) => elementsOf(row, 'td').map((cell) => centsOf(wordsOf(cell)))).map(([budgetCents, actualCents]) => ({ budgetCents, actualCents }));
  return {
    id: attrOf(post[0], 'data-stop') as string,
    number: all.length - i,
    place: { city, region: region ?? null, country: wordsOf(elementOf(post, 'p')) },
    from,
    to: lastDayOf(from, wordsOf(elementOf(post, 'time'))),
    state: i === 0 ? 'now' : 'past',
    costs: { stay: lines[0], ground: lines[1], flightIn: lines[2] },
    image: { src: attrOf(picture, 'src') as string, alt: attrOf(picture, 'alt') as string, credit: 'made up' },
  };
}).reverse();

/** The live searches, stood in for: the reference's tabs, each with the bracketed line the reference draws in its panel. */
const MODES: ToggleMode[] = elementsOf(REST, 'button', 'data-tab=').map((tab) => {
  const key = attrOf(tab[0], 'data-tab') as string;
  const line = wordsOf(elementOf(REST, 'div', `data-panel="${key}"`));
  assert.match(line, /^\[ .+ \]$/, `${key}: the reference's panel holds one bracketed line`);
  return { key, label: wordsOf(tab), panel: React.createElement('p', null, line) };
});

// ── the parts, drawn in a state ──────────────────────────────────────────────

const bar = (open: boolean): string[] => drawn(React.createElement(FrontBarView, { open, onBurger: nothing, onShut: nothing, onLogin: nothing, onCreate: nothing }));
const hero = (slide: number, playing: boolean): string[] => drawn(React.createElement(FrontHeroView, { slide, playing, onSlide: nothing, onPlay: nothing }));
const BOTH: HowToChoice = { business: true, trade: true };
const ALONE: HowToChoice = { business: false, trade: false };
const FOUR: readonly HowToChoice[] = [ALONE, { business: true, trade: false }, { business: false, trade: true }, BOTH];
/** A plan as the section holds it: its books, in the plans' order. */
const booksOf = ({ business, trade }: HowToChoice): ModuleId[] => MODULES.filter((module) => module === 'personal' || (module === 'business' ? business : trade));
/** The eight pictures: each of the four plans with each of its books in view. */
const EIGHT: readonly (readonly [plan: HowToChoice, book: ModuleId])[] = FOUR.flatMap((plan) => booksOf(plan).map((book) => [plan, book] as const));
const software = (view: FrontWindowView, plan: HowToChoice = ALONE, book: ModuleId = 'personal'): string[] => drawn(React.createElement(FrontSoftwareView, {
  view, plan: booksOf(plan), book, today: TODAY, onView: nothing, onAsk: nothing, onPick: nothing, onShow: nothing, onRow: nothing, onJoin: nothing,
}));
/** The section's one window, whole: the picture, or the plan. */
const windowOf = (pieces: readonly string[]): string[] => elementOf(pieces, 'div', 'class="fp-win"');
const FORMS: FrontRequest = { ...frontRequestStart(TODAY), press: nothing, type: nothing, write: nothing, send: () => [], back: nothing, card: async () => undefined, find: async () => undefined, again: nothing };
const services = (open: FrontNeed | null, over: Partial<FrontRequest> = {}): string[] => drawn(React.createElement(FrontServicesView, { open, onOpen: nothing, request: { ...FORMS, ...over }, today: TODAY }));
/** One service's form as it opens, with some of its answers given; and the same at another step. */
const answered = (need: FrontNeed, given: FrontAnswers, over: Partial<FrontForm> = {}): Pick<FrontRequest, 'forms'> => ({ forms: { ...FORMS.forms, [need]: { ...FORMS.forms[need], answers: { ...FORMS.forms[need].answers, ...given }, ...over } } });
/** A request that is in: its form is sent. */
const SENT: Partial<FrontForm> = { step: 'sent', kept: { id: 'made-up', seal: 'made-up', body: '' } };
/** The answers the reference's states show beside the ones a form opens on. */
const GIVEN = {
  both: {
    need: 'Both', volume: '51–100', months: ['2026-01', '2026-02', '2026-03'], state: 'Nothing yet', papers: 'Yes', due: 'My tax return', kept: 'QuickBooks', tax: 'LLC, one owner', also: ['None of these'],
  },
  quote: { tax: 'Not a US business' },
  catchUp: { need: 'Catch-up only', volume: '51–100', months: ['2026-01', '2026-02', '2026-03'] },
  business: { who: 'My business', where: 'United States' },
  four: { parts: ['Travel booking', 'Banking & books', 'Budgeting & planning', 'Trading'] },
  broke: { plan: '$95 an hour', work: 'Something broke' },
} satisfies Readonly<Record<string, FrontAnswers>>;
const PERSON: FrontTyped = { name: 'Sample Person', email: 'sample@example.com', business: 'Sample Studio', web: '', phone: '', website: '' };
/** What Stripe says of a card number that stops short, as the reference words it. */
const INCOMPLETE = 'Your card number is incomplete.';
/** The card step for the first of those deals, with nothing given yet. Stripe draws in its three boxes, and there is no Stripe here. */
const cardStep = (over: Partial<FrontCardViewProps> = {}): string[] => drawn(React.createElement(FrontCardView, {
  service: frontService('books'), answers: { ...firstAnswers('books', TODAY), ...GIVEN.both }, failed: false, boxes: { number: { current: null }, expiry: { current: null }, cvc: { current: null } },
  zip: '', onZip: nothing, agreed: [false, false], onAgree: nothing, error: null, ready: false, sending: false, onSubmit: nothing, onBack: nothing, ...over,
}));
const boxOf = (modes: readonly ToggleMode[], activeKey: string, opened: readonly string[]): React.ReactElement => React.createElement(FrontTravelBox, { modes, activeKey, opened, onActiveChange: nothing, onOpen: nothing, bare: 'events', boxRef: null });
const travel = (activeKey: string, opened: readonly string[]): string[] => drawn(React.createElement(FrontTravelView, null, boxOf(MODES, activeKey, opened)));
type StoryProps = React.ComponentProps<typeof FrontStoryView>;
const story = (over: Partial<StoryProps> = {}): string[] => drawn(React.createElement(FrontStoryView, { live: { read: true, cards: TRIPS }, ends: FRONT_ROW_START, onStep: nothing, onScroll: nothing, costs: null, onCosts: nothing, all: false, onAll: nothing, ...over }));
const foot = (credits: boolean): string[] => drawn(React.createElement(FrontFooterView, { credits, onCredits: nothing, onCompare: nothing }));
const page = (): string[] => drawn(React.createElement(FrontPage, { onRequireAuth: nothing, onRequireLogin: nothing, today: TODAY, live: { read: true, cards: TRIPS }, fonts: 'faces' }));

/** The refusal the reference draws under a form, in the route's own words. */
const REFUSAL = 'Too many submissions — please try again later.';
const rowOf = (pieces: string[], need: FrontNeed): string[] => elementOf(pieces, 'div', `data-service="${need}"`);
const feeUnder = (pieces: string[], need: FrontNeed): string[] => elementOf(rowOf(pieces, need), 'div', 'class="fp-fee"');

/** Each state of the reference, as the parts draw it. */
const DRAWN: Readonly<Record<(typeof STATES)[number], () => string[]>> = {
  'bar-open': () => bar(true),
  'hero-2': () => elementOf(hero(1, false), 'div', 'class="fp-wrap fp-hero__in"'),
  'hero-3': () => elementOf(hero(2, false), 'div', 'class="fp-wrap fp-hero__in"'),
  'dash-business': () => windowOf(software('dashboard', FOUR[1], 'business')),
  'dash-trading': () => windowOf(software('dashboard', FOUR[2], 'trading')),
  'dash-both': () => windowOf(software('dashboard', BOTH, 'trading')),
  'dash-both-business': () => windowOf(software('dashboard', BOTH, 'business')),
  'panel-build': () => windowOf(software('build', ALONE)),
  'panel-build-both': () => windowOf(software('build', BOTH)),
  'panel-compare': () => windowOf(software('compare', FOUR[1])),
  'service-books-open': () => rowOf(services('books'), 'books'),
  'service-books-both': () => rowOf(services('books', { ...answered('books', GIVEN.both), who: PERSON }), 'books'),
  'service-books-missing': () => rowOf(services('books', answered('books', {}, { pressed: true })), 'books'),
  'service-books-quote': () => feeUnder(services('books', answered('books', GIVEN.quote)), 'books'),
  'service-books-catch-up': () => feeUnder(services('books', answered('books', GIVEN.catchUp)), 'books'),
  'service-full-business': () => rowOf(services('full', answered('full', GIVEN.business)), 'full'),
  'service-partial-four': () => feeUnder(services('partial', answered('partial', GIVEN.four)), 'partial'),
  'service-upkeep-broke': () => rowOf(services('upkeep', answered('upkeep', GIVEN.broke)), 'upkeep'),
  'service-sending': () => feeUnder(services('full', { sending: 'full' }), 'full'),
  'service-refused': () => feeUnder(services('full', { error: { need: 'full', words: REFUSAL } }), 'full'),
  'service-card': () => cardStep(),
  'service-card-whole': () => cardStep({ zip: '10001', agreed: [true, true], ready: true }),
  'service-card-refused': () => cardStep({ error: INCOMPLETE }),
  'service-card-failed': () => cardStep({ failed: true }),
  'service-sent': () => feeUnder(services('full', answered('full', {}, SENT)), 'full'),
  'service-sent-quote': () => feeUnder(services('books', answered('books', GIVEN.quote, SENT)), 'books'),
  'service-sent-ask': () => feeUnder(services('ask', answered('ask', {}, { ...SENT, found: 'Reddit' })), 'ask'),
  'travel-flights-open': () => elementOf(travel('flights', ['flights']), 'div', 'class="fp-find"'),
  'story-costs': () => elementsOf(story({ costs: 'test-island-2026-11' }), 'article').slice(0, 2).flat(),
  'story-unread': () => inside(elementOf(story({ live: { read: false } }), 'div', 'class="fp-wrap"')),
  'foot-credits': () => [...elementOf(foot(true), 'div', 'class="fp-foot__end"'), ...elementOf(foot(true), 'p', 'class="fp-credits"')],
};

// ── a part run by hand ───────────────────────────────────────────────────────

/** React as every part reads its hooks from it: the one module (sheetgroups01.test.ts's way in). */
const req = createRequire(resolve(ROOT, 'package.json'));
const react = req('react') as Record<string, unknown>;
const HOOKS = ['useState', 'useRef', 'useCallback', 'useMemo', 'useEffect'] as const;
/** The live searches' own section. Its modes are drawn as its file is read, so it is read here, once React stands where a drawn file looks for it. */
const { default: LandingBookingSection } = req('./src/components/landing/LandingBookingSection.tsx') as typeof import('@/components/landing/LandingBookingSection');
/**
 * A part, or a hook, run by hand: its state is kept here from one draw to the next, and its effects are listed and run only when a test
 * runs one. React's own hooks are put back after every draw. FRONT-DASH-01 (2027-01-02): due says, effect by effect, whether React would
 * run it after the last draw: it names nothing to go on, or something it goes on is not what it was at the draw before.
 */
function byHand<T>(part: () => T): { readonly now: () => T; readonly effects: readonly (() => unknown)[]; readonly due: readonly boolean[] } {
  const held: unknown[] = [];
  const effects: (() => unknown)[] = [];
  const due: boolean[] = [];
  let before: (readonly unknown[] | undefined)[] = [];
  const real = Object.fromEntries(HOOKS.map((name) => [name, react[name]]));
  const now = (): T => {
    let at = 0;
    const seat = (first: () => unknown): number => { at += 1; if (at > held.length) held.push(first()); return at - 1; };
    const goesOn: (readonly unknown[] | undefined)[] = [];
    effects.length = 0;
    Object.assign(react, {
      useState: (first: unknown) => {
        const i = seat(() => (typeof first === 'function' ? (first as () => unknown)() : first));
        return [held[i], (next: unknown) => { held[i] = typeof next === 'function' ? (next as (was: unknown) => unknown)(held[i]) : next; }];
      },
      useRef: (first: unknown) => held[seat(() => ({ current: first }))],
      useCallback: (same: unknown) => same,
      useMemo: (make: () => unknown) => make(),
      useEffect: (effect: () => unknown, on?: readonly unknown[]) => { effects.push(effect); goesOn.push(on); },
    });
    try { return part(); } finally {
      Object.assign(react, real);
      due.length = 0;
      due.push(...goesOn.map((on, i) => { const was = before[i]; return on === undefined || was === undefined || on.some((value, k) => !Object.is(value, was[k])); }));
      before = goesOn;
    }
  };
  return { now, effects, due };
}
/** The props a drawn tree hands one of its parts, which it holds once. */
function propsOf<P>(tree: unknown, part: unknown): P {
  const all = (node: unknown): React.ReactElement<{ children?: unknown }>[] => (Array.isArray(node) ? node.flatMap(all) : React.isValidElement<{ children?: unknown }>(node) ? [node, ...all(node.props.children)] : []);
  const found = all(tree).filter((element) => element.type === part);
  assert.equal(found.length, 1, 'the part stands in the tree, once');
  return found[0].props as P;
}
/** A drawn tree with every part in it drawn too, down to its tags, in the page's order. None of the parts drawn so keeps a state of its own. */
function tagsOf(node: unknown): React.ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) return node.flatMap(tagsOf);
  if (!React.isValidElement<Record<string, unknown>>(node)) return [];
  if (typeof node.type === 'function') return tagsOf((node.type as (props: unknown) => unknown)(node.props));
  return [node, ...tagsOf(node.props.children)];
}
/** What a drawn tag says: its own text, with that of everything in it. */
function textOf(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (!React.isValidElement<Record<string, unknown>>(node)) return '';
  return typeof node.type === 'function' ? textOf((node.type as (props: unknown) => unknown)(node.props)) : textOf(node.props.children);
}
/** The buttons in a block of a drawn tree, the block by its class: what each says, or is named for a screen reader when it says nothing, and its press. */
function buttonsIn(tree: unknown, block: string): (readonly [said: string, press: () => void])[] {
  const blocks = tagsOf(tree).filter((tag) => String(tag.props.className ?? '').split(' ').includes(block));
  assert.equal(blocks.length, 1, `${block} stands in the tree, once`);
  return tagsOf(blocks[0]).filter((tag) => tag.type === 'button').map((tag) => [textOf(tag.props.children) || String(tag.props['aria-label']), tag.props.onClick as () => void] as const);
}
/** Each element of a drawn tree that carries a key, by the class of the tag it is drawn as: a part's key is its own tag's. */
function keyedIn(node: unknown, key: string | null = null): (readonly [className: string, key: string])[] {
  if (Array.isArray(node)) return node.flatMap((child) => keyedIn(child));
  if (!React.isValidElement<Record<string, unknown>>(node)) return [];
  const own = node.key ?? key;
  if (typeof node.type === 'function') return keyedIn((node.type as (props: unknown) => unknown)(node.props), own);
  return [...(own === null ? [] : [[String(node.props.className ?? ''), own] as const]), ...keyedIn(node.props.children)];
}
/** Something run with a stand-in window and document, taken away after it. */
function inWindow(window: object, run: () => void): void {
  const listener = { addEventListener: nothing, removeEventListener: nothing };
  Object.assign(globalThis, { window: { ...listener, ...window }, document: listener });
  try { run(); } finally { Reflect.deleteProperty(globalThis, 'window'); Reflect.deleteProperty(globalThis, 'document'); }
}

// ── P1 · THE HANDOFF ─────────────────────────────────────────────────────────

/** The ten files, as the three handoffs gave them: FRONT-DASH-01's two (2027-01-02), beside the eight. */
const HANDOFF: readonly (readonly [file: string, bytes: number, sha: string])[] = [
  [REFERENCE, 268268, 'c9024d4b15383bd157b58e31a4a12f82da422d7fcd0cf99fe7c9440f0ed962ab'],
  [DASH_README, 12538, '316139e40861977fcaa86d9bfa5f8b8bb7d764f89682c8036ce91f84cdc7edb7'],
  [`${SERVICES}/Front-Page-Reference.html`, 161379, '6dc1964e042e94f417e2d09609c790c5a99a979e95d13fcd8685cf0265280b19'],
  [`${SERVICES}/README.md`, 9306, 'a0504c2c9b2f2d5e6aede877c25c8a038c359ca791ffd446bdbacfebd734dd00'],
  [`${OLDER}/Front-Page-Reference.html`, 95971, '71847bfd181b365b99397eb458cc965dc4577de496f063161adbcda287afe155'],
  [README, 9207, '5d6b2878f89c43e69dcfc00f1902f1cf24230bcd8ed5e7ae4654c49cdcf492fd'],
  ['public/brand/front/mount-stuart.webp', 244594, 'd13b5479b59a620ad1aaafb9c05318af9cda503ca641e5627a4b141a8eaec623'],
  ['public/brand/front/marble-hall.webp', 390396, '2a756cc205c2260d29bf86b59ffe354ec6c38e4318c8f76f30329e05be2c47b2'],
  ['public/brand/front/rothesay.webp', 265412, 'dd0f1e33365f8c748e3cfb449cb45ef4f2f7f99a37c3d0f601fcfac063d77923'],
  ['public/brand/front/financial-district.webp', 179982, '00ef08d1ce4a31f5219a570b4b586fda711530ed48840464e9e515c468d729ab'],
];
/**
 * A stylesheet's selectors, one by one, its code alone; a media block's rules are read as the sheet's own. FRONT-DASH-01 (2027-01-02): so
 * are a container block's; and a movement is read by its head, which names it, and none of its frames is: its block is passed over whole.
 */
function selectorsOf(css: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (let i = 0; i < css.length; i += 1) {
    if (css[i] === '}') from = i + 1;
    if (css[i] !== '{') continue;
    const head = css.slice(from, i).trim();
    if (head.startsWith('@keyframes ')) {
      out.push(head);
      for (let open = 1; open > 0;) {
        i += 1;
        assert.ok(i < css.length, `${head} closes`);
        if (css[i] === '{') open += 1;
        if (css[i] === '}') open -= 1;
      }
    } else if (!/^@(?:media|container) /.test(head)) {
      out.push(...head.split(/,(?![^(]*\))/).map((selector) => selector.trim()));
      i = css.indexOf('}', i);
    }
    from = i + 1;
  }
  return out;
}

test('P1 the handoff: the ten files, by size and sha256, each picture the size the README gives it; the reference holds one block named rest and thirty-one states', () => {
  for (const [file, bytes, sha] of HANDOFF) {
    assert.equal(statSync(resolve(ROOT, file)).size, bytes, `${file}: its size`);
    assert.equal(sha256(file.endsWith('.webp') ? photoBytes(file) : whole(file)), sha, `${file}: its bytes`);
    if (!file.endsWith('.webp')) continue;
    const size = webpSize(photoBytes(file));
    assert.ok(size.ok && whole(README).includes(`| \`${file.split('/').pop()}\` | ${size.width} × ${size.height} |`), `${file}: the README's row gives its size`);
  }
  assert.equal(HANDOFF.length, 10, 'ten files');
  assert.deepEqual(PAGE.map((piece) => attrOf(piece, 'data-state')).filter((name) => name !== null), ['rest', ...STATES], 'the page at rest, then its thirty-one states');
  assert.deepEqual([STATES.length, STATES.filter((name) => name.startsWith('service-')).length], [31, 17], 'seventeen of them the services\'');
});

test('P1 the stylesheet: front-page.css is the reference\'s block, byte for byte; every class is fp, opens with fp-, or is one of the ts-tm- names the travel panels wear; no rule stands outside them but html:has(.fp); a container block is read as a media block is, and a movement by its name, which opens with fp- too', () => {
  const [start, end] = ['/* FRONT PAGE · START */\n', '/* FRONT PAGE · END */\n'];
  const page = whole(REFERENCE);
  assert.deepEqual([count(page, start), count(page, end)], [1, 1], 'the reference marks its block, once');
  assert.equal(whole(SHEET), page.slice(page.indexOf(start) + start.length, page.indexOf(end)), 'the stylesheet is that block');
  // THE READER, over a sheet made up here: a container block's rules are the sheet's own, and a movement gives its name and none of its frames
  assert.deepEqual(
    selectorsOf('@keyframes fp-made-up { from { opacity: 0; } 50% { opacity: 1; } }\n@container (max-width: 9px) { .fp-a, .fp-b:is(.fp-c, .fp-d) { top: 0; } }\n@media (max-width: 9px) { .fp-e { top: 0; } }\n.fp-f { top: 0; }'),
    ['@keyframes fp-made-up', '.fp-a', '.fp-b:is(.fp-c, .fp-d)', '.fp-e', '.fp-f'],
  );
  const selectors = selectorsOf(code(SHEET));
  assert.ok(selectors.length > 300, 'and it is read whole');
  for (const selector of selectors) assert.ok(selector === 'html:has(.fp)' || /^\.fp(?:-[a-z]|[ :]|$)/.test(selector) || /^@keyframes fp-[a-z][a-z-]*$/.test(selector), `${selector} stands under this page's own class`);
  const moves = selectors.flatMap((selector) => (selector.startsWith('@keyframes ') ? [selector.slice('@keyframes '.length)] : []));
  assert.ok(moves.length > 0, 'the sheet names a movement');
  for (const [, named] of code(SHEET).matchAll(/animation: ([a-z-]+) /g)) assert.ok(named === 'none' || moves.includes(named), `the movement ${named} is one the sheet holds`);
  assert.equal(count(code(SHEET), '@container '), 10, 'and its ten container blocks are read, each as the sheet\'s own');
  const classes = [...new Set(selectors.flatMap((selector) => [...selector.matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1])))];
  const travelPanels = classes.filter((name) => name !== 'fp' && !name.startsWith('fp-'));
  assert.deepEqual(travelPanels.filter((name) => !name.startsWith('ts-tm-')), [], 'every other class is one of the travel panels\'');
  const others = srcFiles().filter((file) => !file.startsWith(`${PARTS}/`));
  for (const name of travelPanels) assert.ok(others.some((file) => code(file).includes(name)), `${name} is worn by a travel panel`);
  // THIS PAGE ALONE: what loads the sheet and the faces, and who wears a class of theirs
  assert.deepEqual(others.filter((file) => code(file).includes('front-page.css')), [GUEST], 'GuestLanding loads the stylesheet, and nothing else does');
  assert.deepEqual(srcFiles().filter((file) => code(file).includes('frontFonts')), [GUEST], 'and the two faces');
  assert.deepEqual(others.filter((file) => /['"`\s]fp-[a-z]/.test(code(file))), [], 'no other file wears a class of this page');
  assert.ok(!code('src/app/globals.css').includes('.fp'), 'globals.css holds no rule of it');
});

test('P1 DESIGN.md: its section stands directly above the last step\'s, and its table is the stylesheet\'s colours, each at its value, in the sheet\'s order', () => {
  const doc = whole(DESIGN);
  assert.equal(count(doc, `\n${DESIGN_HEADING}\n`), 1, 'the section, once');
  const from = doc.indexOf(DESIGN_HEADING);
  const next = doc.indexOf('\n## ', from) + 1;
  assert.ok(doc.slice(next).startsWith('## The home page\'s Financial Software section, under the castle hero (PLANS-CASTLE-01, 2026-12-28)\n'), 'above the last step\'s');
  const rows = [...doc.slice(from, next).matchAll(/^\| `(--fp-[a-z-]+)` \| `(#[0-9a-f]{6})` \| [^|]+ \|$/gm)].map((m) => [m[1], m[2]]);
  const block = code(SHEET).slice(code(SHEET).indexOf('.fp {'), code(SHEET).indexOf('}'));
  assert.deepEqual(rows, [...block.matchAll(/(--fp-[a-z-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]), 'one row a colour');
  assert.equal(rows.length, 17);
});

// ── P2 · THE PAGE, RENDERED ──────────────────────────────────────────────────

test('P2 the page at rest, part by part: each part is the reference\'s markup, element for element, attributes in any order', () => {
  const main = inside(elementOf(REST, 'main'));
  const parts: readonly (readonly [name: string, mine: string[], theirs: string[]])[] = [
    ['the bar', bar(false), elementOf(REST, 'header')],
    ['the slides', hero(0, true), elementOf(main, 'section', 'class="fp-hero"')],
    ['the software', software('dashboard'), elementOf(main, 'section', 'id="modules"')],
    ['the services', services(null), elementOf(main, 'section', 'id="services"')],
    ['the travel', travel('events', []), elementOf(main, 'section', 'id="demo"')],
    ['about', drawn(React.createElement(FrontAbout)), elementOf(main, 'section', 'id="about"')],
    ['the story', story(), elementOf(main, 'section', 'id="my-trip"')],
    ['the foot', foot(false), elementOf(REST, 'footer')],
  ];
  for (const [name, mine, theirs] of parts) assert.deepEqual(mine, theirs, name);
  assert.deepEqual(main.length, parts.slice(1, -1).reduce((sum, [, , theirs]) => sum + theirs.length, 0) + 2, 'and the reference\'s page holds nothing else but the strip');
});

test('P2 the page whole, as the server draws it: the reference\'s at rest, in the page\'s faces, with nothing yet in the six panels', () => {
  const theirs = ['<div class="fp faces">', ...REST.slice(1)].filter((piece, i, all) => {
    const [before, after] = [all[i - 1], all[i + 1]];
    return !(/^#\[ .+ \]$/.test(piece) || (piece === '<p>' && /^#\[ .+ \]$/.test(after)) || (piece === '</p>' && /^#\[ .+ \]$/.test(before)));
  });
  assert.equal(REST.length - theirs.length, 3 * MODES.length, 'the six bracketed lines aside');
  assert.deepEqual(page(), theirs);
});

test('P2 each of the thirty-one states: the part that differs is the reference\'s block, element for element; and the three pictures it does not draw are the parts of the five it does', () => {
  for (const name of STATES) assert.deepEqual(DRAWN[name](), stateOf(name), name);
  // THE EIGHT PICTURES (FRONT-DASH-01, 2027-01-02). The four places and net worth are the plan's, whatever is in view; the ring and the
  // statement's rows are those of the book in view, whatever the plan. So the reference's five hold every part of the eight.
  const FIVE: readonly (readonly [plan: HowToChoice, book: ModuleId, theirs: string[]])[] = [
    [ALONE, 'personal', windowOf(REST)], [FOUR[1], 'business', stateOf('dash-business')], [FOUR[2], 'trading', stateOf('dash-trading')], [BOTH, 'trading', stateOf('dash-both')], [BOTH, 'business', stateOf('dash-both-business')],
  ];
  const ofPlan = (picture: readonly string[]): string[] => [...elementOf(picture, 'ul', 'class="fp-numbers"'), ...elementOf(picture, 'div', 'class="fp-block fp-graph"')];
  const ofBook = (picture: readonly string[]): string[] => [...elementOf(picture, 'div', 'class="fp-block fp-graph fp-graph--spent"'), ...elementOf(picture, 'table')];
  assert.equal(EIGHT.length, 8, 'eight pictures');
  let unseen = 0;
  for (const [plan, book] of EIGHT) {
    const mine = windowOf(software('dashboard', plan, book));
    const [samePlan] = FIVE.filter(([theirPlan]) => theirPlan === plan);
    const [sameBook] = FIVE.filter(([, theirBook]) => theirBook === book);
    const said = `${frontPlan(plan).name}, with ${book} in view`;
    assert.deepEqual(ofPlan(mine), ofPlan(samePlan[2]), `${said}: the plan's places and its net worth`);
    assert.deepEqual(ofBook(mine), ofBook(sameBook[2]), `${said}: the book's ring and its statement`);
    // the statement's three books: the one in view is pressed, and a plus stands before one that is not in the plan
    const books = elementsOf(elementOf(mine, 'div', 'class="fp-switch"'), 'button');
    assert.deepEqual(books.map((button) => [wordsOf(button), attrOf(button[0], 'aria-pressed'), elementsOf(button, 'svg').length]), FRONT_MODULES.map(({ module, name }) => [name, String(module === book), booksOf(plan).includes(module) ? 0 : 1]), `${said}: the statement's books`);
    if (!FIVE.some(([theirPlan, theirBook]) => theirPlan === plan && theirBook === book)) unseen += 1;
  }
  assert.equal(unseen, 3, 'three of the eight are in no state of the reference');
});

test('P2 the trips, as the page is handed them: drawn newest first from a list it leaves as it was; one still to come says See the plan; one with no picture draws none', () => {
  const handed = TRIPS.map((trip) => trip.id);
  const drawnIds = (pieces: string[]): (string | null)[] => elementsOf(pieces, 'article').map((post) => attrOf(post[0], 'data-stop'));
  assert.deepEqual(drawnIds(story()), [...handed].reverse(), 'the newest first');
  assert.deepEqual(TRIPS.map((trip) => trip.id), handed, 'and the list handed in is not moved');
  const [first] = elementsOf(story(), 'article').slice(-1);
  const [ahead] = elementsOf(story({ live: { read: true, cards: [{ ...TRIPS[0], state: 'next' }] } }), 'article');
  assert.deepEqual(ahead, first.map((piece) => (piece === '#Read the post' ? '#See the plan' : piece)), 'the same card, and its link\'s words');
  const [bare] = elementsOf(story({ live: { read: true, cards: [{ ...TRIPS[0], image: null }] } }), 'article');
  assert.deepEqual(bare, first.filter((piece) => tagOf(piece) !== 'img'), 'the same card, and no picture');
});

// ── P3 · THE WORDS ───────────────────────────────────────────────────────────

/** Every state drawn: the reference's, each of the eight pictures, the plan in each of its two lists under each of the four plans, each travel tab, a trip to come, every card out. */
const EVERY = (): string[][] => [
  page(), ...STATES.map((name) => DRAWN[name]()), hero(0, true), hero(1, true), hero(2, true),
  ...EIGHT.map(([plan, book]) => software('dashboard', plan, book)),
  ...FOUR.flatMap((plan) => [software('build', plan), software('compare', plan)]),
  ...MODES.flatMap((mode) => [travel(mode.key, []), travel(mode.key, [mode.key])]),
  story({ all: true }), story({ live: { read: true, cards: [{ ...TRIPS[0], state: 'next' }] } }),
];
const stringsIn = (value: unknown): string[] => (typeof value === 'string' ? [value] : Array.isArray(value) ? value.flatMap(stringsIn) : typeof value === 'object' && value !== null ? Object.values(value).flatMap(stringsIn) : []);
/** What a visitor reads or hears of a stretch: its text, and the words its tags carry. */
const saidIn = (pieces: readonly string[]): string[] => [...runsOf(pieces), ...pieces.filter((piece) => !piece.startsWith('#')).flatMap((piece) => ['aria-label', 'alt', 'title', 'placeholder'].flatMap((name) => attrOf(piece, name) ?? []))].filter((words) => words.trim() !== '');
const LETTER = /[\p{L}\p{N}]/u;
/** A picture as the sample's leaf answers it, and the words it is handed: everything but its shapes and its keys. */
const pictureOf = (plan: HowToChoice, book: ModuleId, day = TODAY): SampleDashboard => sampleDashboard(booksOf(plan), book, day);
const pictureWords = ({ name, menu, line, dates, places, worth, ring, report }: SampleDashboard): string[] => [
  name, menu.group, ...menu.tools.map((tool) => tool.name), menu.find, menu.who, menu.initial, line, dates,
  ...places.flatMap((place) => (place.kind === 'empty' ? [place.name] : [place.name, place.value, ...(place.under.figure === null ? [] : [place.under.figure]), place.under.words])),
  worth.name, ...worth.spans.map((span) => span.words), worth.total, worth.change, worth.label, ...worth.plots.flatMap((plot) => [...plot.steps, ...plot.months].map((mark) => mark.words)),
  ring.title, ring.pick, ring.total.words, ring.total.amount, ...ring.parts.flatMap((part) => [part.name, part.amount, part.share]),
  report.title, ...report.kinds.map((kind) => kind.words), report.pick, ...report.books.map((held) => held.name), report.name, report.heads.account, ...report.heads.months, report.heads.trend, report.heads.total,
  ...report.rows.flatMap((row) => [row.name, ...row.months.map((month) => month.words), row.total.words]),
];
/** Every set of answers a state shows: each service's first ones, and the ones the reference gives beside them. */
const DEALS: readonly (readonly [FrontNeed, FrontAnswers])[] = [
  ...FRONT_NEEDS.map((need) => [need, firstAnswers(need, TODAY)] as const),
  ...([['books', GIVEN.both], ['books', GIVEN.quote], ['books', GIVEN.catchUp], ['full', GIVEN.business], ['partial', GIVEN.four], ['upkeep', GIVEN.broke]] as const).map(([need, given]) => [need, { ...firstAnswers(need, TODAY), ...given }] as const),
];
/** The words a part types itself: a run between its tags, and a word put in a tag or drawn from an expression as it stands. */
function typedIn(file: string): string[] {
  const out: string[] = [];
  const keep = (node: ts.Node | undefined): void => {
    if (node === undefined) return;
    if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) { if (LETTER.test(node.getText())) out.push(node.getText()); return; }
    if (ts.isConditionalExpression(node)) { keep(node.whenTrue); keep(node.whenFalse); }
    if (ts.isBinaryExpression(node)) keep(node.right);
    if (ts.isParenthesizedExpression(node)) keep(node.expression);
  };
  const visit = (node: ts.Node): void => {
    if (ts.isJsxText(node) && LETTER.test(node.text)) out.push(node.text.trim());
    if (ts.isJsxExpression(node) && !ts.isJsxAttribute(node.parent)) keep(node.expression);
    if (ts.isJsxAttribute(node) && /^(?:aria-label|alt|title|placeholder)$/.test(node.name.getText())) keep(node.initializer !== undefined && ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer);
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(file, code(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  return out;
}

test('P3 the words: every word drawn, in every state, is a leaf\'s, and no part types one; no state draws a number of tools', () => {
  const files = readdirSync(resolve(ROOT, PARTS)).filter((name) => name.endsWith('.tsx'));
  assert.equal(files.length, 11, 'eleven parts');
  for (const name of files) assert.deepEqual(typedIn(`${PARTS}/${name}`), [], `${name} types no word`);
  // the leaves' own words, and what they make of what they are handed
  const leaves = new Set([
    ...stringsIn(Object.values(pageWords)), ...stringsIn(Object.values(serviceWords)), ...FOUR.flatMap((choice) => stringsIn(frontPlan(choice))),
    ...FRONT_MODULES.flatMap(({ name }) => [FRONT_SOFTWARE.add(name), FRONT_SOFTWARE.remove(name)]),
    ...EIGHT.flatMap(([plan, book]) => pictureWords(pictureOf(plan, book))),
    ...DEALS.flatMap(([need, answers]) => stringsIn([frontQuestions(need, answers), frontFeeWords(need, answers), chargeWords(need, answers)])), FRONT_SERVICE_WORDS.left(6),
    ...monthYears(TODAY).flatMap(({ year, months }) => [String(year), ...months.map(({ name }) => name)]), ...Object.values(PERSON), INCOMPLETE,
    ...TRIPS.flatMap((trip) => [stayWords({ start: trip.from, end: trip.to }), titlePlace(trip.place), ...liveStopCostRows(trip).flatMap(stringsIn), ...stringsIn([trip.place.country, trip.image?.alt])]),
    ...stringsIn(LIVE_COST_HEADS), LIVE_STOPS_UNREAD, REFUSAL, ...MODES.map((mode) => wordsOf(drawn(mode.panel as React.ReactElement))),
  ]);
  const longest = [...leaves].filter((words) => words !== '').sort((a, b) => b.length - a.length);
  for (const pieces of EVERY()) {
    for (const words of saidIn(pieces)) {
      assert.ok(leaves.has(words.trim()) || !LETTER.test(longest.reduce((left, leaf) => left.split(leaf).join(''), words)), `a leaf's words: ${words}`);
      assert.doesNotMatch(words, /\d+\s+(?:\w+\s+)?tools?\b/i, 'no number of tools');
    }
  }
  // in the plan, no figure at all: not beside a name, not in a button, not in a heading
  for (const view of ['build', 'compare'] as const) {
    for (const choice of FOUR) for (const words of saidIn(elementOf(software(view, choice), 'div', 'class="fp-plan"'))) assert.doesNotMatch(words, /\d/, `${view}: ${words}`);
  }
  // THE EIGHT PICTURES (FRONT-DASH-01, 2027-01-02): each says the words it is handed, all of them and no other, but for the page's own name over the side menu and the words of a place that waits
  for (const [plan, book] of EIGHT) {
    const own = [pageWords.FRONT_BRAND.name, ...FRONT_MODULES.filter(({ module }) => !booksOf(plan).includes(module)).map(({ name }) => FRONT_SOFTWARE.add(name))];
    const said = saidIn(elementOf(software('dashboard', plan, book), 'div', 'class="fp-dash"')).map((words) => words.trim());
    assert.deepEqual([...new Set(said)].sort(), [...new Set([...pictureWords(pictureOf(plan, book)), ...own])].sort(), `${frontPlan(plan).name}, with ${book} in view`);
  }
});

test('P3 the strip and the credits: the strip stands under the slides, empty and hidden from a screen reader, and nothing on the page says what it is; the foot credits each picture the README lists, and the trips\'', () => {
  const pieces = page();
  const at = pieces.indexOf('<div aria-hidden="true" class="fp-plaid">');
  assert.deepEqual(pieces.slice(at - 1, at + 3), ['</section>', '<div aria-hidden="true" class="fp-plaid">', '</div>', '<section aria-label="Financial Software" class="fp-soft" id="modules">'], 'between the slides and the software, and nothing in it');
  assert.equal(pieces.filter((piece) => piece.includes('fp-plaid')).length, 1, 'once');
  for (const drawnPieces of EVERY()) {
    for (const words of saidIn(drawnPieces)) if (words !== 'Plaid') assert.doesNotMatch(words, /plaid|woven|weave|pattern/i, `nothing says it: ${words}`); // SERVICE-PAY-01 (2026-12-29): re-pointed — the word alone is a provider a setup asks about, and says nothing of the strip
    assert.deepEqual(drawnPieces.filter((piece) => attrOf(piece, 'title') !== null), [], 'and nothing on the page carries a title');
  }
  const credits = wordsOf(elementOf(foot(true), 'p', 'class="fp-credits"'));
  const listed = [...whole(README).matchAll(/^\| `[\w-]+\.webp` \| [^|]+ \| ([^|]+) \| ([^|]+) \|$/gm)].map((m) => m[2]);
  assert.equal(listed.length, 4, 'the README lists four pictures');
  for (const credit of listed) assert.ok(credits.includes(credit), `the foot names ${credit}`);
  assert.equal(count(credits, ', resized.'), 2, 'the two makers whose pictures are shared alike, and what was done to them');
  assert.equal(FRONT_FOOT.pictures.length, 4, 'four credits');
  assert.ok(credits.includes('Travel photographs: Alex Stuart.') && Object.values(LIVE_STOP_IMAGES).every((image) => image.credit === 'Photo: Alex Stuart'), 'and the trips\' own pictures are the maker\'s it names');
});

// ── P4 · THE PLAN ────────────────────────────────────────────────────────────

const PRICED = PLANS.map((plan) => ({ ...plan, price: { ...plan.price, monthly: 41, billingNote: 'a month, made up' } }));

test('P4 the plan\'s tools: the three lists hold the registry\'s tools and no other, 25 in all, each once; an order that lacks one, or holds one too many, throws by name', () => {
  const families = plansCastleView(BOTH).families;
  const tools = families.flatMap((family) => family.tools);
  assert.deepEqual(tools.map((tool) => tool.name).sort(), TOOL_REGISTRY.map((tool) => tool.name).sort(), 'the plans\' leaf holds the registry\'s tools');
  assert.deepEqual(FRONT_MODULES.map((held) => held.module), [...MODULES], 'the three modules, in the plans\' order');
  for (const { module, tools: listed } of FRONT_MODULES) assert.deepEqual([...listed].sort(), tools.filter((tool) => tool.module === module).map((tool) => tool.label).sort(), `${module}: the registry's, each once`);
  assert.deepEqual([FRONT_MODULES.flatMap((held) => held.tools).length, TOOL_REGISTRY.length], [25, 25], '25 in all');
  // the order, made by hand from the registry's list: as it is, short of one, with one too many, with one twice; and a registry that gained one
  const order = Object.fromEntries(MODULES.map((module) => [module, tools.filter((tool) => tool.module === module).map((tool) => tool.name)])) as Record<ModuleId, ToolName[]>;
  assert.doesNotThrow(() => frontTools(order));
  const refused = (over: Partial<typeof order>, says: RegExp, held = families): void => assert.throws(() => frontTools({ ...order, ...over }, held), (e: unknown) => e instanceof FrontPageError && says.test(e.message), String(says));
  refused({ personal: order.personal.filter((name) => name !== 'Budget') }, /personal's tools .* the order leaves out Budget$/);
  refused({ trading: [...order.trading, 'CRM'] }, /trading's tools .* the order holds CRM/);
  refused({ business: [...order.business, 'Payroll'] }, /business's tools .* the order holds Payroll/);
  const [first, ...rest] = families;
  refused({}, /business's tools .* the order leaves out Made Up$/, [{ ...first, tools: [...first.tools, { ...first.tools[0], name: 'Made Up' as ToolName, label: 'Made Up', module: 'business' }] }, ...rest]);
});

test('P4 the plan: what is in it names it, in all four cases and in both lists; an announced price stands in place of Pricing at launch, and the button\'s words are the slot\'s; the picks over the window say which books are in', () => {
  const names = ['Personal', 'Personal + Business', 'Personal + Trading', 'Personal + Business + Trading'];
  FOUR.forEach((choice, i) => {
    assert.deepEqual(frontPlan(choice), { name: names[i], price: 'Pricing at launch', button: 'Join early access' });
    assert.deepEqual(frontPlan(choice, PRICED), { name: names[i], price: '$41 a month, made up', button: `Choose ${names[i]}` }, `${names[i]}: with a price`);
    for (const view of ['build', 'compare'] as const) assert.deepEqual(runsOf(elementOf(software(view, choice), 'div', 'class="fp-plan__foot"')), [names[i], 'Pricing at launch', 'Join early access'], `${names[i]}: drawn so in ${view}`);
    // each tool is unfolded where it is in, and in Compare every tool is
    const open = (view: FrontPlanView): string[] => elementsOf(software(view, choice), 'div', 'data-module=').filter((row) => elementsOf(row, 'div', 'class="fp-grow fp-open"').length === 1).map((row) => attrOf(row[0], 'data-module') as string);
    assert.deepEqual([open('build'), open('compare')], [booksOf(choice), [...MODULES]]);
    // the three picks, in every view of the window: pressed for a book that is in, with the tick the reference draws for Personal, and its plus for one that is not
    const [tick, plus] = elementsOf(REST, 'button', 'class="fp-pick"').slice(0, 2).map((pick) => attrOf(elementOf(pick, 'path')[0], 'd'));
    for (const view of ['dashboard', 'build', 'compare'] as const) {
      const picks = elementsOf(software(view, choice), 'button', 'class="fp-pick"');
      assert.deepEqual(picks.map((pick) => [wordsOf(pick), attrOf(pick[0], 'aria-pressed'), attrOf(elementOf(pick, 'path')[0], 'd')]), FRONT_MODULES.map(({ module, name }) => [name, String(booksOf(choice).includes(module)), booksOf(choice).includes(module) ? tick : plus]), `${names[i]}: its picks, in ${view}`);
    }
  });
  assert.ok(code(SOFTWARE).includes('const { name, price, button } = frontPlan(choice);'), 'the plan reads its foot from the plans\' leaf');
});

/** The README's table of what a press does, row for row as it stands there. */
const PRESSES = {
  personal: '| Personal, over the window | stays | Personal | shows the Dashboard |',
  pick: '| Business or Trading, over the window | added, or taken out | the one added; when one is taken out, Personal if it was in view, and no change if it was not | shows the Dashboard |',
  place: '| Add Business or Add Trading, in the picture | added | the one added | stays |',
  statement: '| Personal, Business or Trading, in the statement | added when it is not in | the one pressed | stays |',
  list: '| Business or Trading, in Build a plan or Compare | added, or taken out | as over the window | stays on the plan |',
  ask: '| Build your plan, Compare plans, and the foot\'s Compare plans | stays | stays | shows the plan, and is brought into view when its top is above the screen or fewer than 260 pixels of it would show |',
  cross: '| the cross of the plan | stays | stays | shows the Dashboard |',
} as const;

test('P4 the presses, run by hand over the README\'s table: a pick adds and takes out, and goes back to the picture; a place that waits and the statement\'s own buttons add and never take out; taking out the book in view leaves Personal, and taking out another leaves the one in view; the plan\'s two lists change the same plan and stay open', () => {
  for (const row of Object.values(PRESSES)) assert.equal(count(whole(DASH_README), `\n${row}\n`), 1, `the README's row: ${row}`);
  let view: FrontWindowView = 'dashboard';
  const run = byHand(() => FrontSoftware({ view, onView: (next) => { view = next; }, onAsk: (plan) => { view = plan; }, today: TODAY, onRequireAuth: nothing }));
  const held = (): React.ComponentProps<typeof FrontSoftwareView> => propsOf(run.now(), FrontSoftwareView);
  /** The plan, the book in view, and what the window shows. */
  const at = (): [readonly ModuleId[], ModuleId, FrontWindowView] => [held().plan, held().book, view];
  /** The one button of a block that says some words, pressed as a visitor presses it. */
  const press = (block: string, words: string): void => {
    const found = buttonsIn(run.now(), block).filter(([said]) => said === words);
    assert.equal(found.length, 1, `${block} holds one button that says ${words}`);
    found[0][1]();
  };
  const [personal, business, trading] = FRONT_MODULES;
  const ALL: readonly ModuleId[] = ['personal', 'business', 'trading'];
  assert.deepEqual(at(), [['personal'], 'personal', 'dashboard'], 'as it opens: Personal alone, in view, in the picture');

  // A PICK, OVER THE WINDOW
  press('fp-picks', business.name);
  assert.deepEqual(at(), [['personal', 'business'], 'business', 'dashboard'], PRESSES.pick);
  press('fp-picks', trading.name);
  assert.deepEqual(at(), [ALL, 'trading', 'dashboard'], 'a second book is added beside the first, and comes into view');
  press('fp-picks', business.name);
  assert.deepEqual(at(), [['personal', 'trading'], 'trading', 'dashboard'], 'taking out a book that is not in view leaves the one in view');
  press('fp-picks', trading.name);
  assert.deepEqual(at(), [['personal'], 'personal', 'dashboard'], 'taking out the book in view leaves Personal');
  press('fp-picks', trading.name);
  press('fp-picks', business.name);
  assert.deepEqual(at(), [ALL, 'business', 'dashboard'], 'added the other way round, the plan is still in the plans\' own order');
  press('fp-picks', personal.name);
  assert.deepEqual(at(), [ALL, 'personal', 'dashboard'], PRESSES.personal);
  press('fp-picks', business.name);
  press('fp-picks', trading.name);
  assert.deepEqual(at(), [['personal'], 'personal', 'dashboard'], 'and with Personal in view, the other two are taken out from under it');

  // A PLACE THAT WAITS, IN THE PICTURE
  assert.deepEqual(buttonsIn(run.now(), 'fp-numbers').map(([said]) => said), [FRONT_SOFTWARE.add(business.name), FRONT_SOFTWARE.add(trading.name)], 'two places wait');
  press('fp-numbers', FRONT_SOFTWARE.add(trading.name));
  assert.deepEqual(at(), [['personal', 'trading'], 'trading', 'dashboard'], PRESSES.place);
  assert.deepEqual(buttonsIn(run.now(), 'fp-numbers').map(([said]) => said), [FRONT_SOFTWARE.add(business.name)], 'and its place holds a number now, which is no button: it cannot be taken out there');

  // THE STATEMENT'S THREE BOOKS
  press('fp-switch', trading.name);
  assert.deepEqual(at(), [['personal', 'trading'], 'trading', 'dashboard'], 'the book in view, pressed again, is not taken out');
  press('fp-switch', personal.name);
  assert.deepEqual(at(), [['personal', 'trading'], 'personal', 'dashboard'], 'Personal comes into view, and Trading stays in the plan');
  press('fp-switch', business.name);
  assert.deepEqual(at(), [ALL, 'business', 'dashboard'], PRESSES.statement);
  press('fp-switch', trading.name);
  assert.deepEqual(at(), [ALL, 'trading', 'dashboard'], 'one that is in comes into view, and nothing is taken out');

  // THE PLAN, IN THE SAME WINDOW: its two lists change the same plan, and the window stays on the plan
  press('fp-acts', FRONT_SOFTWARE.build);
  assert.deepEqual(at(), [ALL, 'trading', 'build'], PRESSES.ask);
  press('fp-plan__list', `${business.name}${business.line}`);
  assert.deepEqual(at(), [['personal', 'trading'], 'trading', 'build'], PRESSES.list);
  press('fp-tabs', FRONT_SOFTWARE.compareTab);
  assert.deepEqual(at(), [['personal', 'trading'], 'trading', 'compare'], 'the other list holds the same plan');
  press('fp-plan__list', FRONT_SOFTWARE.remove(trading.name));
  assert.deepEqual(at(), [['personal'], 'personal', 'compare'], 'taken out while in view, as over the window');
  press('fp-plan__list', FRONT_SOFTWARE.add(business.name));
  assert.deepEqual(at(), [['personal', 'business'], 'business', 'compare'], 'and added, as over the window');
  press('fp-tabs', FRONT_SOFTWARE.buildTab);
  assert.deepEqual(at(), [['personal', 'business'], 'business', 'build'], 'a tab changes the list and nothing else');

  // THE CROSS, AND A PICK WHILE THE PLAN IS OPEN
  press('fp-plan__top', FRONT_SOFTWARE.back);
  assert.deepEqual(at(), [['personal', 'business'], 'business', 'dashboard'], PRESSES.cross);
  assert.deepEqual(elementOf(drawn(run.now() as React.ReactElement), 'div', 'class="fp-win"'), stateOf('dash-business'), 'and the picture it goes back to is the reference\'s, for what was added in the plan');
  press('fp-acts', FRONT_SOFTWARE.compare);
  assert.deepEqual(at(), [['personal', 'business'], 'business', 'compare'], 'Compare plans shows the plan in its other list');
  press('fp-picks', trading.name);
  assert.deepEqual(at(), [ALL, 'trading', 'dashboard'], 'a pick goes back to the picture');
  press('fp-acts', FRONT_SOFTWARE.build);
  press('fp-picks', personal.name);
  assert.deepEqual(at(), [ALL, 'personal', 'dashboard'], 'and so does Personal\'s, which changes no plan');
  assert.equal(count(code(SOFTWARE), 'useState'), 2, 'one state holds the plan and the book in view: the section calls for state once, beside its import');

  // WHAT CHANGES WITH A PRESS IS A NEW ELEMENT, BY ITS KEY, so it comes in as the stylesheet says: React keeps an element whose key it had, and makes one whose key is new
  const coming = (plan: HowToChoice, book: ModuleId): Record<string, string> => {
    const tree = React.createElement(FrontDash, { picture: pictureOf(plan, book), onAdd: nothing, onBook: nothing });
    const keyed = keyedIn(tree).filter(([className]) => className.split(' ').includes('fp-come'));
    assert.equal(keyed.length, tagsOf(tree).filter((tag) => String(tag.props.className ?? '').split(' ').includes('fp-come')).length, 'every block that comes in carries a key');
    return Object.fromEntries(keyed);
  };
  const [worthClass, ringClass, tableClass, numberClass] = ['fp-come', 'fp-spent fp-come', 'fp-books fp-come', (book: ModuleId): string => `fp-block fp-number fp-number--${book} fp-come`];
  assert.deepEqual(Object.keys(coming(ALONE, 'personal')).sort(), [tableClass, worthClass, ringClass].sort(), 'Personal alone: net worth, the ring and the statement, and no number, for Personal\'s and Travel\'s were there from the start');
  assert.deepEqual(Object.keys(coming(BOTH, 'trading')).sort(), [tableClass, worthClass, numberClass('business'), numberClass('trading'), ringClass].sort(), 'with both added, their two numbers too');
  for (const [plan, book] of EIGHT) {
    for (const [other, inView] of EIGHT) {
      const [mine, theirs] = [coming(plan, book), coming(other, inView)];
      assert.equal(mine[worthClass] === theirs[worthClass], plan === other, 'net worth is new when the plan is another, and kept when it is the same');
      assert.equal(mine[ringClass] === theirs[ringClass], book === inView, 'the ring is new when another book is in view, and kept when the same one is');
      assert.equal(mine[tableClass] === theirs[tableClass], book === inView, 'and so is the statement');
    }
    // a number that is added: its place had another key while it waited
    const waiting = keyedIn(React.createElement(FrontDash, { picture: pictureOf(ALONE, 'personal'), onAdd: nothing, onBook: nothing })).map(([, key]) => key);
    for (const added of booksOf(plan).slice(1)) assert.ok(!waiting.includes(coming(plan, book)[numberClass(added)]), `${added}'s number is no element the picture held while its place waited`);
  }
});

// ── P5 · THE SAMPLE ──────────────────────────────────────────────────────────

/** The README's table of accounts, row for row: each account's book and heading, and its twelve months in whole cents. */
const ACCOUNTS: readonly { readonly book: string; readonly heading: string; readonly name: string; readonly months: readonly number[] }[] =
  [...whole(DASH_README).matchAll(/^\| (Personal|Business|Trading) \| ([^|]+) \| ([^|]+) \|((?: [\d,]+\.\d\d \|){12})$/gm)].map(([, book, heading, name, months]) => ({
    book, heading, name, months: months.split('|').slice(0, -1).map((said) => Number(said.replace(/[ ,.]/g, ''))),
  }));
/** The README's line of counts: the days on the road, the trades closed and those of them won, and what each book holds on the last day. */
const COUNTS = ((): { readonly days: number; readonly closed: number; readonly won: number; readonly holds: Readonly<Record<SampleBook, number>> } => {
  const said = /^(\d+) travel days\. (\d+) trades closed, (\d+) of them won\. On the last day Personal holds \$([\d,]+\.\d\d) of net worth, Business \$([\d,]+\.\d\d) and Trading \$([\d,]+\.\d\d)\.$/m.exec(whole(DASH_README));
  assert.ok(said, 'the README gives the two counts and what each book holds');
  const [days, closed, won, personal, business, trading] = said.slice(1).map((figure) => Number(figure.replace(/[,.]/g, '')));
  return { days, closed, won, holds: { personal, business, trading } };
})();
/**
 * Each book's statement, as the README says it: what comes in, what is spent, and its last row; Trading income stands open, its
 * accounts under it. The names are the README's table's own.
 */
const STATEMENTS: Readonly<Record<SampleBook, { readonly book: string; readonly comesIn: string; readonly spent: readonly string[]; readonly net: string; readonly open: boolean }>> = {
  personal: { book: 'Personal', comesIn: 'Income', spent: ['Homebase', 'Travel'], net: 'Net savings', open: false },
  business: { book: 'Business', comesIn: 'Revenue', spent: ['Cost of revenue', 'Operating costs'], net: 'Net profit', open: false },
  trading: { book: 'Trading', comesIn: 'Trading income', spent: ['Losses & fees'], net: 'Net trading P&L', open: true },
};
const sum = (figures: readonly number[]): number => figures.reduce((all, cents) => all + cents, 0);
/** Rows of twelve months added up, month by month. */
const addedUp = (rows: readonly (readonly number[])[]): number[] => MONTHS.map((_, at) => sum(rows.map((months) => months[at])));
const accountsOf = (book: SampleBook, heading: string): typeof ACCOUNTS => ACCOUNTS.filter((account) => account.book === STATEMENTS[book].book && account.heading === heading);
/** A heading of a book, its accounts added up by month; what a book spent; and what it made: what came in less that. */
const headingOf = (book: SampleBook, heading: string): number[] => addedUp(accountsOf(book, heading).map(({ months }) => months));
const spentBy = (book: SampleBook): number[] => addedUp(STATEMENTS[book].spent.map((heading) => headingOf(book, heading)));
const madeBy = (book: SampleBook): number[] => headingOf(book, STATEMENTS[book].comesIn).map((cents, at) => cents - spentBy(book)[at]);
/** A place in a path, as the README writes it: to one decimal, with no zero after it; and a line, straight from one place to the next. */
const placeOf = (n: number): string => String(Math.round(n * 10) / 10);
const pathOf = (places: readonly (readonly [x: number, y: number])[]): string => places.map(([x, y], at) => `${at === 0 ? 'M' : 'L'}${placeOf(x)} ${placeOf(y)}`).join('');
/** The places a path goes through, and whether it is straight lines alone. */
const placesOf = (path: string): number[][] => [...path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
const straight = (path: string): boolean => /^M-?[\d.]+ -?[\d.]+(?:L-?[\d.]+ -?[\d.]+)+$/.test(path);
/** A part of a whole, to the nearest whole share of a hundred. */
const shareOf = (part: number, of: number): string => `${Math.round((part * 100) / of)}%`;
type SampleNumber = Extract<SamplePlace, { kind: 'number' }>;
/** The numbers among a picture's four places. */
const numbersOf = (picture: SampleDashboard): SampleNumber[] => picture.places.flatMap((place) => (place.kind === 'number' ? [place] : []));

test('P5 the statements: each row is the README\'s own accounts added up here, by month and for the year; Trading income stands open over its two accounts; Total expenses follows two headings of costs; a month below nothing is marked, and each row\'s small line is laid as the README says', () => {
  assert.equal(ACCOUNTS.length, 22, 'the README lists 22 accounts');
  assert.deepEqual([...new Set(ACCOUNTS.map(({ book }) => book))], SAMPLE_BOOKS.map((book) => STATEMENTS[book].book), 'under the three books, in the plans\' order');
  assert.deepEqual([...SAMPLE_BOOKS], [...MODULES], 'which are the plans\' own three');
  for (const book of SAMPLE_BOOKS) {
    const { comesIn, spent, net, open } = STATEMENTS[book];
    assert.deepEqual([...new Set(ACCOUNTS.filter((account) => account.book === STATEMENTS[book].book).map(({ heading }) => heading))], [comesIn, ...spent], `${book}: the README's headings, in its order`);
    const expected: (readonly [kind: string, name: string, months: readonly number[]])[] = [
      [open ? 'open' : 'heading', comesIn, headingOf(book, comesIn)],
      ...(open ? accountsOf(book, comesIn).map(({ name, months }) => ['account', name, months] as const) : []),
      ...spent.map((heading) => ['heading', heading, headingOf(book, heading)] as const),
      ...(spent.length > 1 ? [['sum', 'Total expenses', spentBy(book)] as const] : []),
      ['net', net, madeBy(book)],
    ];
    const { rows, trendBox } = pictureOf(BOTH, book).report;
    assert.deepEqual(
      rows.map(({ kind, name, months, total }) => [kind, name, months.map(({ words }) => words), total.words]),
      expected.map(([kind, name, months]) => [kind, name, months.map((cents) => functionalMoneyWords(cents)), functionalMoneyWords(sum(months))]),
      `${book}: its rows, by month and for the year`,
    );
    assert.deepEqual(rows.map(({ months, total }) => [months.map(({ below }) => below), total.below]), expected.map(([, , months]) => [months.map((cents) => cents < 0), sum(months) < 0]), `${book}: what is below nothing, and nothing else`);
    // each row's small line: the twelve months evenly from 1 to 81; the highest at 3; at 21 the lowest when it is below zero, and zero when no month is
    assert.equal(trendBox, '0 0 82 24');
    assert.deepEqual(rows.map(({ trend }) => trend), expected.map(([, , months]) => {
      const [highest, lowest] = [Math.max(...months), Math.min(0, ...months)];
      return pathOf(months.map((cents, at) => [1 + (at * 80) / 11, 3 + ((highest - cents) * 18) / (highest - lowest)]));
    }), `${book}: its rows' small lines`);
    // the statement is the book's in view, whatever the plan
    for (const [plan, inView] of EIGHT) if (inView === book) assert.deepEqual(pictureOf(plan, book).report.rows, rows, `${book}: the same rows under ${frontPlan(plan).name}`);
  }
  // THE MONTHS BELOW NOTHING, which only a last row has: the picture draws each in red, and nothing else
  const below = (book: SampleBook): string[] => madeBy(book).flatMap((cents, at) => (cents < 0 ? [MONTHS[at]] : []));
  assert.deepEqual(SAMPLE_BOOKS.map(below), [['Jul'], [], ['Feb', 'May', 'Aug']], 'Personal in one month, Business in none, Trading in three');
  for (const book of SAMPLE_BOOKS) {
    const red = elementsOf(software('dashboard', BOTH, book), 'td', 'class="fp-below"').map((cell) => wordsOf(cell));
    assert.deepEqual(red, below(book).map((month) => functionalMoneyWords(madeBy(book)[MONTHS.indexOf(month)])), `${book}: drawn in red`);
  }
});

/** The README's table of plans, by the plan's name: what it holds, what it rose by, and the marks beside its chart, in thousands of dollars. */
function planRowOf(plan: HowToChoice): { readonly total: string; readonly change: string; readonly lowest: number; readonly highest: number; readonly step: number } {
  const row = new RegExp(`^\\| ${frontPlan(plan).name.replace(/\+/g, '\\+')} \\| (\\$[\\d,]+\\.\\d\\d) \\| (\\$[\\d,]+\\.\\d\\d \\(\\d+\\.\\d%\\)) \\| \\$(\\d+)k to \\$(\\d+)k, every \\$(\\d+)k \\|$`, 'm').exec(whole(DASH_README));
  assert.ok(row, `the README's row for ${frontPlan(plan).name}`);
  return { total: row[1], change: row[2], lowest: Number(row[3]), highest: Number(row[4]), step: Number(row[5]) };
}

test('P5 the sums: each number is its statement\'s last row, and Travel\'s its heading; under them a part of what came in, the trades won of those closed, and Travel by its days; the small line is the running total; the ring is its book\'s costs, four parts at most, and its shares add to 100; net worth is what the plan\'s books hold, and rose by what they made, to the cent', () => {
  const readme = whole(DASH_README);
  const lastRow = (book: SampleBook): string => pictureOf(BOTH, book).report.rows.slice(-1)[0].total.words;
  const travel = headingOf('personal', 'Travel');
  const income = (book: SampleBook): number => sum(headingOf(book, STATEMENTS[book].comesIn));
  const made = (book: SampleBook): number => sum(madeBy(book));
  // THE FOUR NUMBERS, with every book in the plan
  const numbers = numbersOf(pictureOf(BOTH, 'personal'));
  assert.deepEqual(numbers.map(({ key }) => key), [...TOP_KEYS], 'four numbers, in the signed-in Dashboard\'s order');
  assert.deepEqual(numbers.map(({ value }) => value), [lastRow('personal'), lastRow('business'), `+${lastRow('trading')}`, functionalMoneyWords(sum(travel))], 'each its statement\'s last row, Trading\'s with its plus, and Travel its heading');
  assert.deepEqual(numbers.map(({ value }) => value), [functionalMoneyWords(made('personal')), functionalMoneyWords(made('business')), `+${functionalMoneyWords(made('trading'))}`, pictureOf(ALONE, 'personal').report.rows[2].total.words], 'which are the README\'s accounts, added up here');
  assert.deepEqual(numbers.map(({ under }) => under), [
    { figure: shareOf(made('personal'), income('personal')), up: true, words: SAVED_WORDS },
    { figure: shareOf(made('business'), income('business')), up: true, words: MARGIN_WORDS },
    { figure: shareOf(COUNTS.won, COUNTS.closed), up: false, words: winRateWords(COUNTS.closed) },
    { figure: null, up: false, words: costADayWords(Math.round(sum(travel) / COUNTS.days)) },
  ], 'a part of income, a part of revenue, the trades won of those closed, and Travel by its days');
  for (const { name, value, under } of numbers) assert.equal(count(readme, `\n| ${name} | ${value} | ${[...(under.figure === null ? [] : [under.figure]), under.words].join(' ')} |\n`), 1, `${name}: the README's row`);
  // the small line beside each: thirteen running totals from nothing, evenly from 0 to 100, the highest at 2 and the lowest at 34, and the ground under it
  const running = (months: readonly number[]): number[] => months.reduce((line, cents) => [...line, line[line.length - 1] + cents], [0]);
  assert.deepEqual(numbers.map(({ box, line, area }) => [box, line, area]), [madeBy('personal'), madeBy('business'), madeBy('trading'), travel].map((months) => {
    const line = running(months);
    const [highest, lowest] = [Math.max(...line), Math.min(...line)];
    const path = pathOf(line.map((cents, at) => [(at * 100) / 12, 2 + ((highest - cents) * 32) / (highest - lowest)]));
    return ['0 0 100 36', path, `${path}L100 36L0 36Z`];
  }), 'the running total by month');
  // a number that was added comes in; Personal's and Travel's were there from the start; and a book that is not in the plan has a place that waits
  for (const plan of FOUR) {
    assert.deepEqual(pictureOf(plan, 'personal').places.map((place) => (place.kind === 'empty' ? `waits for ${place.book}` : `${place.key}${place.comes ? ', which comes in' : ''}`)), [
      'personal', plan.business ? 'business, which comes in' : 'waits for business', plan.trade ? 'trading, which comes in' : 'waits for trading', 'travel',
    ], frontPlan(plan).name);
    assert.deepEqual(numbersOf(pictureOf(plan, 'personal')), numbers.filter(({ key }) => key === 'personal' || key === 'travel' || booksOf(plan).includes(key)), `${frontPlan(plan).name}: the same numbers, whatever else is in the plan`);
  }

  // THE RING of each book: its accounts of costs, the largest first; four parts at most, the last of them the others as one
  for (const book of SAMPLE_BOOKS) {
    const { ring } = pictureOf(BOTH, book);
    const costs = STATEMENTS[book].spent.flatMap((heading) => accountsOf(book, heading)).map(({ name, months }) => ({ name, cents: sum(months) })).sort((a, b) => b.cents - a.cents);
    const parts = costs.length > MOST_PARTS ? [...costs.slice(0, MOST_PARTS - 1), { name: OTHER_PART_WORDS, cents: sum(costs.slice(MOST_PARTS - 1).map(({ cents }) => cents)) }] : costs;
    const all = sum(spentBy(book));
    assert.equal(sum(parts.map(({ cents }) => cents)), all, `${book}: the parts are the book's costs, whole`);
    assert.deepEqual(ring.parts.map(({ name, amount, share }) => [name, amount, share]), parts.map(({ name, cents }) => [name, functionalMoneyWords(cents), shareOf(cents, all)]), `${book}: its parts`);
    assert.equal(sum(ring.parts.map(({ share }) => Number(share.slice(0, -1)))), 100, `${book}: its shares add to 100`);
    assert.equal(ring.total.amount, functionalMoneyWords(all), `${book}: its middle says the book's costs`);
    // its shape is the signed-in ring's: the same box, the same round, and each arc where that ring's own rule puts it
    assert.deepEqual([ring.box, ring.middle, ring.radius, ring.stroke, ring.round, ring.turn], [`0 0 ${RING.box} ${RING.box}`, RING.box / 2, RING.round, RING.wide, RING_ROUND, `rotate(-90 ${RING.box / 2} ${RING.box / 2})`]);
    const arcs = ringArcsOf(ring.parts.map(({ name, amount, share }, at) => ({ key: name, name, cents: parts[at].cents, amount, share })));
    assert.deepEqual(ring.parts.map(({ dash, offset }) => [dash, offset]), arcs.map((arc) => [`${arc?.length} ${RING_ROUND}`, String(-(arc?.opens ?? Number.NaN) + 0)]), `${book}: its arcs`);
    for (const [plan, inView] of EIGHT) if (inView === book) assert.deepEqual(pictureOf(plan, book).ring, ring, `${book}: the same ring under ${frontPlan(plan).name}`);
  }
  assert.ok(readme.includes('circles of radius 67 and a stroke of 18, each `pathLength` 100, from the top round; a part opens where the shares before it end, and is as long as its own share of 100 less a hair of 0.7, both to three decimals'), 'as the README lays it');

  // NET WORTH of each plan: what its books hold together; it rose by what those same books made, to the cent, and its share is of where it began
  for (const plan of FOUR) {
    const { worth } = pictureOf(plan, 'personal');
    const holds = sum(booksOf(plan).map((book) => COUNTS.holds[book]));
    const rose = sum(booksOf(plan).map(made));
    const tenths = Math.round((rose * 1000) / (holds - rose));
    assert.deepEqual([worth.total, worth.change], [functionalMoneyWords(holds), `${functionalMoneyWords(rose)} (${Math.floor(tenths / 10)}.${tenths % 10}%)`], frontPlan(plan).name);
    assert.deepEqual([worth.total, worth.change], [planRowOf(plan).total, planRowOf(plan).change], `${frontPlan(plan).name}: the README's row`);
    assert.equal(worth.key, booksOf(plan).join(' '), 'and its key is the plan\'s, so a press that changes the plan draws it anew');
    for (const book of booksOf(plan)) assert.deepEqual(pictureOf(plan, book).worth, worth, `${frontPlan(plan).name}: the same net worth with ${book} in view`);
  }
});

/** The README's two rooms for net worth's chart, row for row: the box, the room the line stands in, how many points it has, and which months it names. */
const ROOMS = Object.fromEntries([...whole(DASH_README).matchAll(/^\| Net worth, (wide|on a phone) \| `(0 0 \d+ \d+)` \| from (\d+) to (\d+) across, from (\d+) down to (\d+); (\d+) points; (the twelve months|every other month from January) \|$/gm)].map(([, size, box, left, right, top, foot, points, months]) => [
  size === 'wide' ? 'wide' : 'phone', { box, left: Number(left), right: Number(right), top: Number(top), foot: Number(foot), points: Number(points), every: months === 'the twelve months' ? 1 : 2 },
])) as Readonly<Record<SamplePlot['size'], { readonly box: string; readonly left: number; readonly right: number; readonly top: number; readonly foot: number; readonly points: number; readonly every: number }>>;

test('P5 the line: 121 points wide and 73 on a phone, between its lowest mark and its highest, ending where net worth does; the marks are the README\'s, worded as the signed-in chart words them; the same twice; another day moves the year alone; the three refusals', () => {
  const readme = whole(DASH_README);
  assert.deepEqual([ROOMS.wide?.points, ROOMS.phone?.points], [121, 73], 'the README\'s two rooms');
  assert.ok(readme.includes(`The marks' words end ${MARK_GAP} before the box, the months stand ${WORDS_DROP} under it, each at the middle of its month, and the last point has a dot of radius ${BEAD} in a pale round of ${HALO}.`), 'and its distances are the signed-in chart\'s own');
  for (const plan of FOUR) {
    const said = frontPlan(plan).name;
    const { worth } = pictureOf(plan, 'personal');
    const { lowest, highest, step } = planRowOf(plan);
    const [holds, rose] = [sum(booksOf(plan).map((book) => COUNTS.holds[book])), sum(booksOf(plan).flatMap(madeBy))];
    const marks = Array.from({ length: (highest - lowest) / step + 1 }, (_, at) => highest - at * step);
    assert.deepEqual(worth.plots.map(({ size }) => size), ['wide', 'phone'], `${said}: both rooms are in the page at once`);
    for (const plot of worth.plots) {
      const { box, left, right, top, foot, points, every } = ROOMS[plot.size];
      /** How far down a figure stands, in whole cents, between the highest mark at the top of the box and the lowest at its foot. */
      const down = (cents: number): number => top + ((highest * 100000 - cents) * (foot - top)) / ((highest - lowest) * 100000);
      const where = `${said}, ${plot.size}`;
      assert.equal(plot.box, box, where);
      // THE MARKS: the README's, the highest first, evenly from the top of the box to its foot; their words the signed-in chart's
      assert.deepEqual(plot.steps.map(({ words }) => words), marks.map((thousands) => `$${thousands}k`), `${where}: the README's marks`);
      assert.deepEqual(plot.steps.map(({ words }) => words), marks.map((thousands) => markWords(thousands * 100000, step * 100000)), `${where}: worded as the signed-in chart words a mark`);
      assert.deepEqual(plot.steps.map(({ x, y }) => [x, y]), marks.map((thousands) => [placeOf(left - MARK_GAP), placeOf(down(thousands * 100000))]), `${where}: where the marks' words stand`);
      assert.deepEqual([plot.marks, plot.foot], [marks.slice(0, -1).map((thousands) => `M${left} ${placeOf(down(thousands * 100000))}H${right}`).join(''), `M${left} ${foot}H${right}`], `${where}: a rule at each mark, and the foot`);
      // THE LINE
      const places = placesOf(plot.line);
      assert.ok(straight(plot.line), `${where}: straight from one place to the next`);
      assert.equal(places.length, points, `${where}: its points`);
      assert.deepEqual([places[0][0], places[places.length - 1][0]], [left, right], `${where}: from the left of the box to its right`);
      assert.ok(places.every(([x], at) => at === 0 || x > places[at - 1][0]), `${where}: each point after the last`);
      assert.ok(places.every(([, y]) => y >= top && y <= foot), `${where}: between its highest mark and its lowest`);
      assert.deepEqual([places[0][1], places[places.length - 1][1]], [Number(placeOf(down(holds - rose))), Number(placeOf(down(holds)))], `${where}: from where the year began to where net worth ends`);
      assert.deepEqual(plot.last, { x: placeOf(right), y: placeOf(down(holds)), halo: HALO, bead: BEAD }, `${where}: its last point`);
      assert.equal(plot.area, `${plot.line}L${right} ${foot}L${left} ${foot}Z`, `${where}: the ground under it`);
      // THE MONTHS under it, each at the middle of its month
      assert.deepEqual(plot.months, MONTHS.flatMap((words, at) => (at % every === 0 ? [{ x: placeOf(left + ((at + 0.5) * (right - left)) / 12), y: placeOf(foot + WORDS_DROP), words }] : [])), `${where}: its months`);
    }
    // THE TWO ROOMS DRAW ONE LINE, of thirty steps to a month: the wide one every third step and the phone's every fifth, so every fifteenth is in both, as high in the one as in the other to a place's rounding
    const [wide, phone] = worth.plots.map((plot) => placesOf(plot.line).map(([, y]) => (y - ROOMS[plot.size].top) / (ROOMS[plot.size].foot - ROOMS[plot.size].top)));
    assert.deepEqual([wide.length, phone.length], [(12 * 30) / 3 + 1, (12 * 30) / 5 + 1], `${said}: the year's steps, and the day before them`);
    for (let step = 0; step <= 12 * 30; step += 15) assert.ok(Math.abs(wide[step / 3] - phone[step / 5]) < 0.0012, `${said}: step ${step} stands as high in both rooms`);
    assert.deepEqual(pictureOf(plan, 'personal'), pictureOf(plan, 'personal'), `${said}: the same twice`);
  }

  // ANOTHER DAY MOVES THE YEAR ALONE: the year before its own
  const here = pictureOf(BOTH, 'business');
  const there = pictureOf(BOTH, 'business', '2031-02-03');
  assert.deepEqual([here.dates, there.dates], ['Jan 1 – Dec 31, 2025', 'Jan 1 – Dec 31, 2030']);
  assert.deepEqual({ ...there, dates: here.dates }, here, 'and nothing else of the picture');
  assert.ok(readme.includes('on any day of 2027 the picture says Jan 1 – Dec 31, 2026') && readme.includes('The reference is drawn for December 28, 2026, so it says 2025.'), 'as the README says');
  assert.deepEqual(['2027-01-01', '2027-06-30', '2027-12-31', '2028-02-29'].map((day) => pictureOf(ALONE, 'personal', day).dates), ['Jan 1 – Dec 31, 2026', 'Jan 1 – Dec 31, 2026', 'Jan 1 – Dec 31, 2026', 'Jan 1 – Dec 31, 2027'], 'the first day of a year, a day in it, its last, and a leap day');
  assert.equal(here.dates, stayWords({ start: '2025-01-01', end: '2025-12-31' }), 'in the house\'s own words for a stay');

  // THE THREE REFUSALS, each by name
  const refused = (name: SampleDashboardErrorCode, ask: () => unknown, says: RegExp): void => assert.throws(ask, (e: unknown) => e instanceof SampleDashboardError && e.code === name && says.test(e.message), `${name}: ${says}`);
  refused('not-in-plan', () => sampleDashboard(['personal'], 'business', TODAY), /^SAMPLE DASHBOARD: business is in view and is not in the plan \[personal\]$/);
  refused('not-in-plan', () => sampleDashboard(['personal', 'business'], 'trading', TODAY), /trading is in view and is not in the plan \[personal, business\]$/);
  refused('plan-out-of-order', () => sampleDashboard(['personal', 'trading', 'business'], 'personal', TODAY), /the plan \[personal, trading, business\] is out of order/);
  refused('plan-out-of-order', () => sampleDashboard(['business'], 'business', TODAY), /the plan \[business\] is out of order: personal first/);
  refused('plan-out-of-order', () => sampleDashboard(['personal', 'business', 'business'], 'personal', TODAY), /each once$/);
  refused('plan-out-of-order', () => sampleDashboard([], 'personal', TODAY), /the plan \[\] is out of order/);
  for (const day of ['', 'a day', '2026-02-29', '2026-13-01', '2026-00-10', '2026-04-31', '2026-4-5', '2026-12-28T00:00:00Z']) refused('no-day', () => sampleDashboard(['personal'], 'personal', day), /is no day \(YYYY-MM-DD\)/);
});

test('P5 the words: each is the one the signed-in Dashboard prints in that place, read from its home; two are this page\'s own; and the page stays light: the leaf imports homeName alone from the signed-in folder, and reads no clock and no chance', () => {
  const all = pictureOf(BOTH, 'personal');
  const alone = pictureOf(ALONE, 'personal');
  /** The app's own word for each book: the ring's pick of the signed-in Dashboard. */
  const bookWords = SAMPLE_BOOKS.map((book) => [book, TOP_CARDS[book].pick]);
  // ITS NAME AND THE SIDE MENU (homeName.ts, shellFrame.ts)
  assert.deepEqual([all.name, all.menu.group, all.menu.tools.map(({ name }) => name), all.menu.find], [HOME_NAME, SHORTCUTS_WORDS, [...SHORTCUT_TOOLS], FIND_TOOL_WORDS]);
  // THE TWO THAT ARE THIS PAGE'S OWN, and the line under the name: whose account, and the books' currency
  assert.deepEqual([SAMPLE_ACCOUNT_WORDS, SAMPLE_CHART_WORDS], ['Sample account', 'Sample net worth over time']);
  assert.ok(whole(DASH_README).includes(`Two are this page's own: ${SAMPLE_ACCOUNT_WORDS}, and ${SAMPLE_CHART_WORDS}, which a screen reader hears for the chart.`), 'as the README names them');
  assert.deepEqual([all.menu.who, all.menu.initial, all.line, all.worth.label], [SAMPLE_ACCOUNT_WORDS, SAMPLE_ACCOUNT_WORDS[0], `${SAMPLE_ACCOUNT_WORDS} · ${FUNCTIONAL_CURRENCY}`, SAMPLE_CHART_WORDS]);
  // THE FOUR NUMBERS AND WHAT STANDS UNDER THEM (homeTop.ts)
  assert.deepEqual(numbersOf(all).map(({ key, name }) => [key, name]), TOP_KEYS.map((key) => [key, TOP_CARDS[key].name]));
  assert.deepEqual(numbersOf(all).map(({ under }) => under.words), [SAVED_WORDS, MARGIN_WORDS, winRateWords(COUNTS.closed), costADayWords(Math.round(sum(headingOf('personal', 'Travel')) / COUNTS.days))]);
  // THE THREE BOOKS, wherever they are named: a place that waits, the ring's pick, the statement's books; and they are the plans' own names, so Add Business says the book it adds
  assert.deepEqual(alone.places.flatMap((place) => (place.kind === 'empty' ? [[place.book, place.name]] : [])), bookWords.slice(1));
  assert.deepEqual(SAMPLE_BOOKS.map((book) => [book, pictureOf(BOTH, book).ring.pick]), bookWords);
  assert.deepEqual(all.report.books.map(({ book, name }) => [book, name]), bookWords);
  assert.deepEqual(FRONT_MODULES.map(({ module, name }) => [module, name]), bookWords);
  // NET WORTH AND ITS SPANS (balanceSheetCard.ts, worthChart.ts), the last of them picked
  assert.deepEqual([all.worth.name, all.worth.spans], [NET_WORTH_WORDS, [...WORTH_WINDOWS.map(({ words }) => ({ words, on: false })), { words: ALL_DAYS_WORDS, on: true }]]);
  // THE MONTHS' THREE LETTERS, over the statement and under the chart (worthChart.ts)
  const months = MONTHS.map((_, at) => chartDayWords(`2025-${String(at + 1).padStart(2, '0')}-01`, false).replace(/ 1$/, ''));
  assert.deepEqual([all.report.heads.months, all.worth.plots[0].months.map(({ words }) => words)], [months, months]);
  // THE RING (homeTop.ts), and the word in its middle (statementCard.ts)
  assert.deepEqual(SAMPLE_BOOKS.map((book) => pictureOf(BOTH, book).ring.title), [SPENDING_TITLE, SPENDING_TITLE, TRADING_SPENDING_TITLE]);
  assert.deepEqual([all.ring.parts.slice(-1)[0].name, all.ring.total.words], [OTHER_PART_WORDS, TOTAL_WORD]);
  // THE STATEMENTS' CARD (homeReport.ts), its three statements each by its own leaf's title (homeStatements.ts, balanceSheetCard.ts), and its heads (statementCard.ts, homeReport.ts)
  const statements = [PNL_TITLE, BALANCE_SHEET_TITLE, CASH_FLOW_TITLE];
  assert.deepEqual(REPORT_STATEMENTS.map(({ title }) => title), statements, 'the card\'s three, in its order');
  assert.deepEqual([all.report.title, all.report.kinds, all.report.name, all.report.pick], [REPORT_TITLE, statements.map((words, at) => ({ words, on: at === 0 })), PNL_TITLE, BOOK_PICK_WORDS]);
  assert.deepEqual(all.report.heads, { account: ACCOUNT_HEAD_WORDS, months, trend: TREND_HEAD_WORDS, total: TOTAL_WORD });
  // THE HEADINGS AND THE LAST ROWS (homeStatements.ts, locationClass.ts, homeReport.ts), which are the README's own names
  const headed = (book: SampleBook): string[] => pictureOf(BOTH, book).report.rows.filter(({ kind }) => kind !== 'account').map(({ name }) => name);
  const home: Readonly<Record<SampleBook, string[]>> = {
    personal: [INCOME_WORDS, LOCATION_WORDS.homebase, LOCATION_WORDS.travel, TOTAL_EXPENSES_WORDS, NET_SAVINGS_WORDS],
    business: [REVENUE_WORDS, COST_GROUPS[0].name, COST_GROUPS[1].name, TOTAL_EXPENSES_WORDS, NET_PROFIT_WORDS],
    trading: [TRADING_INCOME_WORDS, TRADING_SPENDING_TITLE, NET_TRADING_WORDS],
  };
  for (const book of SAMPLE_BOOKS) {
    const { comesIn, spent, net } = STATEMENTS[book];
    assert.deepEqual(headed(book), home[book], `${book}: the signed-in statement's names`);
    assert.deepEqual(home[book].filter((name) => name !== TOTAL_EXPENSES_WORDS), [comesIn, ...spent, net], `${book}: and the README's`);
  }
  // THE DATES, in the house's words for a stay; and money in the books' one formatter
  assert.equal(all.dates, stayWords({ start: '2025-01-01', end: '2025-12-31' }));
  assert.equal(all.worth.total, functionalMoneyWords(sum(SAMPLE_BOOKS.map((book) => COUNTS.holds[book]))));

  // THE PAGE STAYS LIGHT: the signed-in folder brings the ledger with it, but for the one file that imports nothing
  const leaf = code(SAMPLE_LEAF);
  assert.deepEqual([...leaf.matchAll(/^import .+ from '([^']+)';$/gm)].map((found) => found[1]), ['./books/functionalCurrency', './home/homeName', './wasHereWords'], 'the leaf imports three files, and of src/lib/home homeName alone');
  assert.equal(count(leaf, 'import'), 3, 'and nothing else, by any other way');
  assert.doesNotMatch(code('src/lib/home/homeName.ts'), /\bimport\b|\brequire\b/, 'which imports nothing itself');
  assert.doesNotMatch(leaf, /\bDate\b|\bperformance\b|\bMath\s*\.\s*random\b|\bcrypto\b|from 'react/, 'no React, no clock, no chance');
  for (const name of readdirSync(resolve(ROOT, PARTS)).filter((file) => file.endsWith('.tsx'))) assert.doesNotMatch(code(`${PARTS}/${name}`), /lib\/home\//, `${name} imports nothing of the signed-in Dashboard's`);
  assert.deepEqual(srcFiles().filter((file) => code(file).includes('sampleDashboard\'')), [SOFTWARE, DASH].sort(), 'and the leaf is read by the section, which asks it for the picture, and by the picture, for its types');
});

// ── P9 · THE DOORS ───────────────────────────────────────────────────────────

test('P9 the anchors: top, modules, services, demo, about and my-trip stand once each, and every link of the bar, the slides and the foot to an anchor lands on one of them', () => {
  const ids = page().flatMap((piece) => attrOf(piece, 'id') ?? []);
  const anchors = ['top', 'modules', 'services', 'demo', 'about', 'my-trip'];
  assert.equal(new Set(ids).size, ids.length, 'no id stands twice');
  assert.deepEqual(ids.filter((id) => anchors.includes(id)), anchors, 'the six, in the page\'s order');
  const linked = [bar(true), hero(0, true), hero(1, true), hero(2, true), foot(true)].flat().flatMap((piece) => attrOf(piece, 'href') ?? []).filter((href) => href.startsWith('#')).map((href) => href.slice(1));
  assert.deepEqual([...new Set(linked)].sort(), [...anchors].sort(), 'and each of the six is linked to');
});

test('P9 the travel card: six tabs, and none for a search marked as coming soon; a tab is shut until its button is pressed and open from then on; a search it has no words for throws by name', () => {
  const soon: ToggleMode[] = [{ key: 'made-up', label: 'Made up', badge: 'Soon', panel: null }];
  const card = (activeKey: string, opened: readonly string[]): string[] => drawn(boxOf([...MODES, ...soon], activeKey, opened));
  const tabs = (pieces: string[]): (string | null)[] => elementsOf(pieces, 'button', 'data-tab=').map((tab) => attrOf(tab[0], 'data-tab'));
  /** The panels that show, and whether the button does. */
  const showing = (pieces: string[]): [string[], number] => [elementsOf(pieces, 'div', 'data-panel=').filter((panel) => attrOf(panel[0], 'hidden') === null).map((panel) => attrOf(panel[0], 'data-panel') as string), elementsOf(pieces, 'button', 'class="fp-btn"').length];
  assert.deepEqual(tabs(card('events', [])), FRONT_TABS.map((tab) => tab.key), 'six tabs');
  for (const { key, title, line, button } of FRONT_TABS) {
    assert.deepEqual([showing(card(key, [])), wordsOf(elementOf(card(key, []), 'div', 'class="fp-find__body"'))], [[[], 1], `${title}${line}${button}`], `${key}: shut, and its button`);
    assert.deepEqual([showing(card(key, [key])), wordsOf(elementOf(card(key, [key]), 'div', 'class="fp-find__body"'))], [[[key], 0], `${title}${line}`], `${key}: open, and the button gone`);
    assert.equal(elementsOf(card(key, []), 'div', 'data-panel=').length, 6, `${key}: every panel is in the page, shown or not`);
  }
  assert.throws(() => drawn(boxOf([...MODES, { key: 'made-up', label: 'Made up', panel: null }], 'events', [])), (e: unknown) => e instanceof FrontPageError && e.message.includes('made-up'), 'a live search with no words');
  assert.throws(() => frontTab('made-up'), FrontPageError);
  assert.throws(() => drawn(boxOf(MODES, 'made-up', [])), /made-up is none of the card's tabs/, 'an open tab that is none of the card\'s');

  // THE SECTION THAT HOLDS THE TABS, run by hand: a press on a tab picks it; its button opens it, for good; three things open theirs by themselves
  const run = byHand(() => LandingBookingSection({ onRequireAuth: nothing, today: TODAY, events: null, Box: FrontTravelBox }));
  const box = (): BookingBoxProps => propsOf(run.now(), FrontTravelBox);
  const strip = (): React.ComponentProps<typeof GuestTripStrip> => propsOf(run.now(), GuestTripStrip);
  const at = (): [string, readonly string[]] => [box().activeKey, box().opened];
  assert.deepEqual(at(), ['events', []], 'as it opens: Events picked, and shut');
  box().onActiveChange('visa');
  assert.deepEqual(at(), ['visa', []], 'a press on a tab only picks it');
  box().onOpen('visa');
  box().onActiveChange('hotels');
  assert.deepEqual(at(), ['hotels', ['visa']], 'its button opens it, and it stays open');
  strip().onSearchFlights();
  assert.deepEqual(at(), ['flights', ['visa', 'flights']], 'the trip\'s Search flights');
  strip().onStayNear({ countryCode: 'ZZ', country: 'Exampleland', city: 'Sample Bay', title: 'A made-up event' } as unknown as Experience);
  assert.deepEqual(at(), ['hotels', ['visa', 'flights', 'hotels']], 'Stay near it');
  strip().onSearchFlights();
  assert.deepEqual(at(), ['flights', ['visa', 'flights', 'hotels']], 'asked for twice, kept once');
  inWindow({ location: { hash: '#services' } }, () => { run.effects[0](); });
  assert.deepEqual(at(), ['flights', ['visa', 'flights', 'hotels']], 'an arrival at another anchor opens nothing');
  inWindow({ location: { hash: '#events' } }, () => { run.effects[0](); });
  assert.deepEqual(at(), ['events', ['visa', 'flights', 'hotels', 'events']], 'an arrival at the events anchor opens Events');
  assert.deepEqual(box().modes.filter((mode) => mode.badge === undefined).map(({ key, label }) => [key, label]), FRONT_TABS.map(({ key, label }) => [key, label]), 'the live searches\' own keys and labels, in their order, are the page\'s six');
});

test('P9 the wait: until the searches are in, the card stands as the reference draws it at rest; they come by themselves, in the browser, and no part imports them straight', () => {
  const rest = elementOf(REST, 'div', 'class="fp-find"');
  const empty = rest.filter((piece, i) => { const near = [rest[i - 1], piece, rest[i + 1]]; return !(/^#\[/.test(piece) || (piece === '<p>' && /^#\[/.test(near[2])) || (piece === '</p>' && /^#\[/.test(near[0]))); });
  assert.deepEqual(drawn(React.createElement(FrontTravelAtRest)), empty, 'the card at rest, and nothing in its panels');
  const files = readdirSync(resolve(ROOT, PARTS)).map((name) => `${PARTS}/${name}`);
  assert.deepEqual(files.filter((file) => code(file).includes('landing/LandingBookingSection')), [TRAVEL], 'one file of the page names the searches\'');
  const src = code(TRAVEL);
  assert.equal(count(src, 'landing/LandingBookingSection'), 2, 'twice');
  assert.equal(count(src, 'import type { BookingBoxProps } from \'@/components/landing/LandingBookingSection\';'), 1, 'once as a type');
  assert.equal(count(src, 'const LandingBookingSection = dynamic(() => import(\'@/components/landing/LandingBookingSection\'), { ssr: false, loading: () => <FrontTravelAtRest /> });'), 1, 'once by itself, after the page, with the card at rest in its place');
  assert.equal(count(src, 'events={<ExperiencesSection today={today} />} Box={FrontTravelBox}'), 1, 'handed the events and the card');
});

test('P9 the page: an old link to a step goes on to its page with its hash, and no other hash does; Build your plan, Compare plans and the foot\'s Compare plans ask through one function, which shows the plan and brings the window into view when its top is above the screen or fewer than 260 pixels of it would show; a tab or the cross never moves the page', () => {
  const run = byHand(() => FrontPage({ onRequireAuth: nothing, onRequireLogin: nothing, today: TODAY, live: { read: false }, fonts: '' }));
  run.now();
  const went = (hash: string): string[] => {
    const to: string[] = [];
    inWindow({ location: { hash, replace: (next: string) => { to.push(next); } } }, () => { run.effects[0](); });
    return to;
  };
  for (const id of DECK_STEP_IDS) assert.deepEqual(went(`#${id}`), [`${PIPELINE_PATH}#${id}`], id);
  for (const hash of ['', '#modules', '#events', '#deck-99']) assert.deepEqual(went(hash), [], hash === '' ? 'no hash' : hash);
  // THE WINDOW (FRONT-DASH-01, 2027-01-02; a panel until then, brought into view for the foot alone and only when it was wholly off the screen)
  const section = (): { view: FrontWindowView; win: { current: unknown }; onAsk: (plan: FrontPlanView) => void; onView: (view: FrontWindowView) => void } => propsOf(run.now(), FrontSoftware);
  assert.equal(section().view, 'dashboard');
  assert.doesNotThrow(() => inWindow({ innerHeight: 900 }, () => { run.effects[1](); }), 'as the page opens, it goes nowhere');
  /**
   * A press, the one draw that follows it, and how many times the page then goes to its window, which stands between two heights on a
   * screen 900 high. React runs the effect only when what it goes on is new, which is what due says of that draw.
   */
  const after = (press: () => void, top: number, bottom: number): number => {
    let brought = 0;
    press();
    const { win } = section();
    win.current = { getBoundingClientRect: () => ({ top, bottom }), scrollIntoView: () => { brought += 1; } };
    if (run.due[1]) inWindow({ innerHeight: 900 }, () => { run.effects[1](); });
    return brought;
  };
  const build = (): void => section().onAsk('build');
  const compare = (): void => section().onAsk('compare');
  const foot = (): void => propsOf<{ onCompare: () => void }>(run.now(), FrontFooter).onCompare();
  assert.deepEqual([after(foot, -1200, -600), after(foot, 100, 700), after(foot, 950, 1500)], [1, 0, 1], 'the foot\'s Compare plans: above the screen, on it, under it');
  assert.equal(section().view, 'compare');
  assert.deepEqual([after(build, -1200, -600), after(build, 100, 700), after(build, 950, 1500)], [1, 0, 1], 'Build your plan, the same');
  assert.equal(section().view, 'build');
  assert.deepEqual([after(compare, -1200, -600), after(compare, 100, 700), after(compare, 950, 1500)], [1, 0, 1], 'and Compare plans');
  assert.equal(section().view, 'compare');
  assert.deepEqual([after(build, -40, 716), after(build, -1, 755)], [1, 1], 'a window whose top is above the screen is brought into view, however much of it shows');
  assert.deepEqual([after(compare, 641, 1397), after(compare, 640, 1396), after(compare, 0, 756)], [1, 0, 0], 'one of which 259 pixels would show is, and one of which 260 would is not; nor is one whose top is the screen\'s');
  // A TAB OR THE CROSS INSIDE THE WINDOW changes what it shows, and the page stays where it is, wherever the window stands
  assert.deepEqual([after(() => section().onView('build'), -1200, -600), after(() => section().onView('compare'), 950, 1500), after(() => section().onView('dashboard'), -40, 716)], [0, 0, 0], 'a tab, the other tab, and the cross');
  assert.equal(section().view, 'dashboard');
  assert.equal(after(foot, -40, 716), 1, 'and the next time the plan is asked for, the page goes to it again');
});

// ── P10 · THE LAW ────────────────────────────────────────────────────────────

type Tree = Parameters<typeof frontPageLaw>[0];
/** The tree as the build hands it over. */
const TREE = (): Tree => ({
  files: srcFiles().map((file) => ({ file, src: code(file) })),
  migrations: readdirSync(resolve(ROOT, 'prisma/migrations')).filter((name) => statSync(resolve(ROOT, 'prisma/migrations', name)).isDirectory()).map((dir) => ({ dir, sql: whole(`prisma/migrations/${dir}/migration.sql`) })),
  services: FRONT_SERVICES.map((service) => service.need),
  sizeOf: (picture) => { const file = resolve(ROOT, `public${picture}`); return existsSync(file) ? statSync(file).size : null; },
});
/** The tree with one file changed. */
const changed = (tree: Tree, file: string, find: string, put: string): Tree => ({ ...tree, files: tree.files.map((held) => (held.file === file ? { file, src: once(held.src, find, put) } : held)) });

test('P10 the law: over the tree it says nothing; over each of its breaks, made by hand, it says that one thing; the build hands it the tree', () => {
  const tree = TREE();
  assert.deepEqual(frontPageLaw(tree), []);
  const check = needCheckWords(tree.migrations);
  assert.deepEqual([check?.dir, check?.words?.slice(-5)], [MIGRATION, [...FRONT_NEEDS]], 'the CHECK in force is SERVICE-PAY-01\'s'); // SERVICE-PAY-01 (2026-12-29): re-pointed — five words, the fifth its own
  const [picture] = FRONT_PICTURES;
  const breaks: readonly (readonly [what: string, broken: Tree, says: RegExp])[] = [
    ['1 the page is not mounted', changed(tree, GUEST, '<FrontPage', '<Other'), /GuestLanding\.tsx mounts <FrontPage> 0 times — once$/],
    ['1 or is mounted twice', changed(tree, GUEST, '<FrontPage', '<FrontPage /><FrontPage'), /GuestLanding\.tsx mounts <FrontPage> 2 times — once$/],
    ['2 the page before it is mounted', { ...tree, files: [...tree.files, { file: 'src/made-up.tsx', src: 'const old = <Landing today="" />;' }] }, /^src\/made-up\.tsx mounts the page of src\/components\/landing\/Landing\.tsx/],
    ['3 the software section loses its anchor', changed(tree, SOFTWARE, '<section id="modules"', '<section id="software"'), /FrontSoftware\.tsx writes no <section id="modules"/],
    ['4 the searches are not handed the events', changed(tree, TRAVEL, '<ExperiencesSection today={today}', '<Other'), /FrontTravel\.tsx mounts <ExperiencesSection today=\{today\}> 0 times — once$/],
    ['5 a part sends a request', changed(tree, `${PARTS}/FrontAbout.tsx`, 'export default', 'void fetch(\'/api/made-up\');\nexport default'), /FrontAbout\.tsx sends a request/],
    ['5 or reads the clock', changed(tree, `${PARTS}/FrontAbout.tsx`, 'export default', 'const now = new Date();\nexport default'), /FrontAbout\.tsx reads the clock/],
    ['6 the forms send to another address', changed(tree, HOOK, 'post(need, PROPOSALS_API,', 'post(need, \'/api/made-up\','), /useFrontRequest\.ts sends to \['\/api\/made-up', FRONT_ADD_API, FRONT_ADD_API\] — to PROPOSALS_API .* and to FRONT_ADD_API/],
    ['6 or from a second place', changed(tree, HOOK, 'export function useFrontRequest', 'const other = () => fetch(PROPOSALS_API);\nexport function useFrontRequest'), /useFrontRequest\.ts fetches \[PROPOSALS_API, address\] — once/],
    ['6 or the second address is another\'s', changed(tree, HOOK, 'const FRONT_ADD_API = `${PROPOSALS_API}/add`;', 'const FRONT_ADD_API = \'/api/made-up\';'), /useFrontRequest\.ts sends to \[PROPOSALS_API, FRONT_ADD_API, FRONT_ADD_API\] — .*, \/add under it, and nowhere else$/],
    ['7 the services\' keys are not the table\'s', { ...tree, services: ['books', 'full', 'partial'] }, /^the services' keys are \[books, full, partial\] — the table keeps \[books, full, partial, upkeep, ask\]/],
    ['8 the CHECK in force lacks one of the five', { ...tree, migrations: tree.migrations.map((held) => (held.dir === MIGRATION ? { ...held, sql: held.sql.replace(', \'ask\'', '') } : held)) }, /does not hold ask/],
    ['9 a picture is not on file', { ...tree, sizeOf: (address) => (address === picture ? null : tree.sizeOf(address)) }, new RegExp(`^public${picture} is not on file`)],
    ['9 or is too heavy', { ...tree, sizeOf: (address) => (address === picture ? 400 * 1024 + 1 : tree.sizeOf(address)) }, new RegExp(`^public${picture} is 409601 bytes — at most 409600$`)],
    // SERVICE-PAY-01's two rules (2026-12-29)
    ['10 another part names Stripe', changed(tree, `${PARTS}/FrontAbout.tsx`, 'export default', 'const other = \'Stripe\';\nexport default'), /FrontAbout\.tsx names Stripe — only .*FrontCard\.tsx does$/],
    ['10 the card step loads its script from another address', changed(tree, CARD, 'https://js.stripe.com/v3', 'https://js.stripe.com/basil/stripe.js'), /FrontCard\.tsx and the two travel checkouts load Stripe's script from \[https:\/\/js\.stripe\.com\/basil\/stripe\.js, https:\/\/js\.stripe\.com\/v3, https:\/\/js\.stripe\.com\/v3\] — one address/],
    ['10 or a checkout moves away from it', changed(tree, 'src/components/trips/CheckoutPanel.tsx', '\'https://js.stripe.com/v3\'', '\'https://js.stripe.com/v4\''), /load Stripe's script from \[https:\/\/js\.stripe\.com\/v3, https:\/\/js\.stripe\.com\/v4, https:\/\/js\.stripe\.com\/v3\] — one address/],
    ['10 or it draws a second tag of it', changed(tree, CARD, '<FrontCardView', '<Script src={STRIPE_JS_SRC} /><FrontCardView'), /one address, once each, through next\/script$/],
    ['10 it calls loadStripe', changed(tree, CARD, 'export default', 'void loadStripe(\'\');\nexport default'), /FrontCard\.tsx takes more than types from Stripe's packages/],
    ['10 or takes code from a package of Stripe\'s', changed(tree, CARD, 'import Script from', 'import { Elements } from \'@stripe/react-stripe-js\';\nimport Script from'), /FrontCard\.tsx takes more than types from Stripe's packages/],
    ['11 the new route imports Stripe', changed(tree, ADD_ROUTE, 'import { prisma }', 'import { getStripe } from \'@/lib/stripe\';\nimport { prisma }'), /proposals\/add\/route\.ts names Stripe — no server code of a request does/],
    ['11 or the leaf under it does', changed(tree, 'src/lib/frontRequests.ts', 'import { createHmac }', 'import Stripe from \'stripe\';\nimport { createHmac }'), /frontRequests\.ts names Stripe — no server code of a request does/],
    ['11 or the route is gone', { ...tree, files: tree.files.filter((held) => held.file !== ADD_ROUTE) }, /proposals\/add\/route\.ts is not on file$/],
    // SERVICE-PAY-02's rule (2026-12-29)
    ['12 the flow of an order takes code from Stripe\'s package', changed(tree, 'src/lib/orders/orderFlow.ts', 'import type Stripe from \'stripe\';', 'import Stripe from \'stripe\';'), /^src\/lib\/orders\/orderFlow\.ts asks Stripe itself — for an order only src\/lib\/orders\/orderStripe\.ts does/],
    ['12 or calls it', changed(tree, 'src/lib/orders/orderFlow.ts', 'const stripe = stripeClient();\n  let cancel', 'const stripe = stripeClient();\n  void stripe.refunds.create({});\n  let cancel'), /orderFlow\.ts asks Stripe itself/],
    ['12 or the route makes a client of its own', changed(tree, 'src/app/api/crm/orders/route.ts', 'import { prisma }', 'import { getStripe } from \'@/lib/stripe\';\nimport { prisma }'), /^src\/app\/api\/crm\/orders\/route\.ts asks Stripe itself/],
    ['12 or the one file is gone', { ...tree, files: tree.files.filter((held) => held.file !== 'src/lib/orders/orderStripe.ts') }, /^src\/lib\/orders\/orderStripe\.ts is not on file$/],
  ];
  for (const [what, broken, says] of breaks) {
    const said = frontPageLaw(broken);
    assert.equal(said.length, 1, `${what}: one refusal, not ${JSON.stringify(said)}`);
    assert.match(said[0], says, what);
  }
  assert.deepEqual([...new Set(FRONT_PICTURES)].length, 7, 'the two crests, the three slides, the services\' and the travel\'s');
  // the script: one clause, on the line that stood blank, with its two imports, handed the tree
  const line = code(LAW).split('\n')[11214];
  assert.ok(line.includes('frontPageLaw({ files: srcFiles, migrations: ALL_MIGRATIONS, services: FRONT_SERVICES.map((s) => s.need), sizeOf:'), 'the law script\'s line 11,215 hands it over');
  assert.equal(count(code(LAW), 'frontPageLaw('), 1, 'and nowhere else');
  assert.ok(comments(LAW).split('\n')[11214].includes('THE FRONT PAGE (FRONT-PAGE-01, Alex, design canvas, 2026-12-28)'), 'with its note'); // prose
});
