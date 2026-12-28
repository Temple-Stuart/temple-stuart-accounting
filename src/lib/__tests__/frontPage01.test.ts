/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE, AS DRAWN.
 *
 * The spec is a file: design-refs/front-page-01/Front-Page-Reference.html is the page, in every state, and the README beside it says how
 * it behaves. The parts stand in src/components/front-page/, under the reference's own stylesheet; their words are src/lib/frontPage.ts's
 * and src/lib/frontServices.ts's, the sample account src/lib/sampleAccount.ts's, the forms' state src/hooks/useFrontRequest.ts's, and the
 * build's law src/lib/frontPageLaw.ts's.
 *
 *   P1  THE HANDOFF — the six files by size and sha256; the reference holds one block named rest and seventeen states; front-page.css is
 *       its block, byte for byte; every class in it is fp, opens with fp-, or is one of the ts-tm- names the travel panels wear, and no
 *       rule stands outside them but html:has(.fp); this page alone loads the stylesheet and the two faces, and no other file wears one of
 *       its classes; DESIGN.md's table is the stylesheet's colours;
 *   P2  THE PAGE, RENDERED — each part's view, in the reference's state, is the reference's markup, element for element, attributes in any
 *       order: the page at rest part by part, then whole, then each state. The four trips are read off the reference; the travel card is
 *       drawn with stand-in modes whose panels are its bracketed lines;
 *   P3  THE WORDS — every word drawn is a leaf's, and no part types one; no state draws a number of tools; nothing on the page says what
 *       the strip is, and the strip is empty and hidden from a screen reader; the four picture credits are in the foot;
 *   P4  THE PANEL — the three lists hold the registry's tools and no other, 25 in all, each once; an order that lacks one, or holds one too
 *       many, throws by name; what is picked names the plan in all four cases, in both views; an announced price stands in place of
 *       Pricing at launch; a press adds, a second takes out, and a tab or the cross goes back to the sample;
 *   P5  THE SAMPLE — the README's figures and changes for each account and range, to the cent and the hundredth; the same points twice;
 *       the marks for a day in January and for one in December; the point under a pointer;
 *   P6  THE FEES — the 35 pairs of Bookkeeping's answers, the 31 sets of modules, and the other two, against the README's table written out
 *       here; the last module cannot be dropped;
 *   P7  THE REQUEST — each service's first answers pass the check, and each kind of wrong answer is refused by name; the route, walked with
 *       a stand-in database and a stand-in limiter: the honeypot answers ok and writes nothing, the limit comes before the parse, each of
 *       the four is stored with its need and its answers, a fifth word is refused, and the six older kinds are stored as before; the forms'
 *       state sends that route one request, with no fee in it, and shows its refusal in its own words;
 *   P8  THE CRM — a row of each of the four reads its title and its answers in words; a stray key throws; an older row reads as it did;
 *   P9  THE DOORS — the six anchors stand once each, and every link to an anchor lands on one of them; the travel card has six tabs, each
 *       shut until it is asked for and open from then on; the three things that ask for a tab by themselves open theirs; the card as it
 *       waits is the card at rest, with the live searches' own tabs; the searches come by themselves, after the page; an old link to a step
 *       goes on to its page, and the foot's Compare plans shows the panel;
 *   P10 THE LAW — over the tree it says nothing; over each of its nine breaks, made by hand, it says that one thing.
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
import { FRONT_FOOT, FRONT_MODULES, FRONT_SOFTWARE, FRONT_TABS, FrontPageError, frontPlan, frontTab, frontTools } from '../frontPage';
import { firstAnswers, frontCheck, frontFeeWords, frontService, FRONT_SERVICES, FrontServicesError, pressAnswer, type FrontAnswers } from '../frontServices';
import { FRONT_PICTURES, frontPageLaw } from '../frontPageLaw';
import { SAMPLE_RANGES, sampleMarks, samplePointAt, samplePoints, sampleView, type SampleRange } from '../sampleAccount';
import { FRONT_NEEDS, SERVICE_NEEDS, SERVICE_QUESTIONS, needCheckWords, proposalCheck, startAnswers, type Answers, type FrontNeed, type ServiceNeed } from '../proposalNeeds';
import { CrmLawError, needWords, proposalRowsOf, type ProposalInput } from '../crm/crm';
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
import { CORE_START, PROPOSALS_API, proposalBody, type CoreAnswers } from '@/hooks/useProposalForm';
import { FRONT_REQUEST_START, useFrontRequest, type FrontRequest } from '@/hooks/useFrontRequest';
import GuestTripStrip from '@/components/landing/GuestTripStrip';
import type { BookingBoxProps } from '@/components/landing/LandingBookingSection';
import FrontPage from '@/components/front-page/FrontPage';
import FrontAbout from '@/components/front-page/FrontAbout';
import { FrontBarView } from '@/components/front-page/FrontBar';
import FrontFooter, { FrontFooterView } from '@/components/front-page/FrontFooter';
import { FrontHeroView } from '@/components/front-page/FrontHero';
import FrontServices, { FrontServicesView } from '@/components/front-page/FrontServices';
import FrontSoftware, { FrontSoftwareView, type FrontPanelView } from '@/components/front-page/FrontSoftware';
import { FRONT_ROW_START, FrontStoryView } from '@/components/front-page/FrontStory';
import { FrontTravelAtRest, FrontTravelBox, FrontTravelView } from '@/components/front-page/FrontTravel';

Object.assign(globalThis, { React });

const ROOT = process.cwd();
const FOLDER = 'design-refs/front-page-01';
const README = `${FOLDER}/README.md`;
const REFERENCE = `${FOLDER}/Front-Page-Reference.html`;
const PARTS = 'src/components/front-page';
const SHEET = `${PARTS}/front-page.css`;
const TRAVEL = `${PARTS}/FrontTravel.tsx`;
const SOFTWARE = `${PARTS}/FrontSoftware.tsx`;
const GUEST = 'src/components/landing/GuestLanding.tsx';
const HOOK = 'src/hooks/useFrontRequest.ts';
const LAW = 'scripts/assert-tool-registry.ts';
const DESIGN = 'DESIGN.md';
const DESIGN_HEADING = '## The guest home page (FRONT-PAGE-01, 2026-12-28)';
const MIGRATION = '20261228170000_front_page_01_needs';
/** The day this step was drawn: a December, as the reference's marks are. */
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
  'bar-open', 'hero-2', 'hero-3', 'panel-build', 'panel-build-both', 'panel-compare', 'service-books-open', 'service-books-quote', 'service-partial-five',
  'service-sending', 'service-refused', 'service-sent', 'service-sent-quote', 'travel-flights-open', 'story-costs', 'story-unread', 'foot-credits',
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
const software = (view: FrontPanelView, choice: HowToChoice, module: ModuleId = 'personal', range: SampleRange = '6M'): string[] => drawn(React.createElement(FrontSoftwareView, {
  view, choice, module, range, point: null, today: TODAY, onView: nothing, onModule: nothing, onAdd: nothing, onJoin: nothing, onRange: nothing, onPoint: nothing,
}));
const FORMS: FrontRequest = { ...FRONT_REQUEST_START, press: nothing, write: nothing, send: nothing, again: nothing };
const services = (open: FrontNeed | null, over: Partial<FrontRequest> = {}): string[] => drawn(React.createElement(FrontServicesView, { open, onOpen: nothing, request: { ...FORMS, ...over } }));
/** The forms' answers with some of one service's given. */
const answered = (need: FrontNeed, given: FrontAnswers): Pick<FrontRequest, 'answers'> => ({ answers: { ...FORMS.answers, [need]: { ...FORMS.answers[need], ...given } } });
const boxOf = (modes: readonly ToggleMode[], activeKey: string, opened: readonly string[]): React.ReactElement => React.createElement(FrontTravelBox, { modes, activeKey, opened, onActiveChange: nothing, onOpen: nothing, bare: 'events', boxRef: null });
const travel = (activeKey: string, opened: readonly string[]): string[] => drawn(React.createElement(FrontTravelView, null, boxOf(MODES, activeKey, opened)));
type StoryProps = React.ComponentProps<typeof FrontStoryView>;
const story = (over: Partial<StoryProps> = {}): string[] => drawn(React.createElement(FrontStoryView, { live: { read: true, cards: TRIPS }, ends: FRONT_ROW_START, onStep: nothing, onScroll: nothing, costs: null, onCosts: nothing, all: false, onAll: nothing, ...over }));
const foot = (credits: boolean): string[] => drawn(React.createElement(FrontFooterView, { credits, onCredits: nothing, onCompare: nothing }));
const page = (): string[] => drawn(React.createElement(FrontPage, { onRequireAuth: nothing, onRequireLogin: nothing, today: TODAY, live: { read: true, cards: TRIPS }, fonts: 'faces' }));

/** The refusal the reference draws under a form, in the route's own words. */
const REFUSAL = 'Too many submissions — please try again later.';
const BOTH: HowToChoice = { business: true, trade: true };
const ALONE: HowToChoice = { business: false, trade: false };
const FOUR: readonly HowToChoice[] = [ALONE, { business: true, trade: false }, { business: false, trade: true }, BOTH];
const feeUnder = (pieces: string[], need: FrontNeed): string[] => elementOf(elementOf(pieces, 'div', `data-service="${need}"`), 'div', 'class="fp-fee"');

/** Each state of the reference, as the parts draw it. */
const DRAWN: Readonly<Record<(typeof STATES)[number], () => string[]>> = {
  'bar-open': () => bar(true),
  'hero-2': () => elementOf(hero(1, false), 'div', 'class="fp-wrap fp-hero__in"'),
  'hero-3': () => elementOf(hero(2, false), 'div', 'class="fp-wrap fp-hero__in"'),
  'panel-build': () => elementOf(software('build', ALONE), 'div', 'class="fp-panel"'),
  'panel-build-both': () => elementOf(software('build', BOTH), 'div', 'class="fp-panel"'),
  'panel-compare': () => elementOf(software('compare', { business: true, trade: false }), 'div', 'class="fp-panel"'),
  'service-books-open': () => elementOf(services('books'), 'div', 'data-service="books"'),
  'service-books-quote': () => feeUnder(services('books', answered('books', { volume: '101–200' })), 'books'),
  'service-partial-five': () => feeUnder(services('partial', answered('partial', { modules: frontService('partial').questions[0].answers })), 'partial'),
  'service-sending': () => feeUnder(services('full', { sending: 'full' }), 'full'),
  'service-refused': () => feeUnder(services('full', { error: { need: 'full', words: REFUSAL } }), 'full'),
  'service-sent': () => feeUnder(services('full', { sent: ['full'] }), 'full'),
  'service-sent-quote': () => feeUnder(services('books', { sent: ['books'], ...answered('books', { volume: '301–400' }) }), 'books'),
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
 * runs one. React's own hooks are put back after every draw.
 */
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
/** The props a drawn tree hands one of its parts, which it holds once. */
function propsOf<P>(tree: unknown, part: unknown): P {
  const all = (node: unknown): React.ReactElement<{ children?: unknown }>[] => (Array.isArray(node) ? node.flatMap(all) : React.isValidElement<{ children?: unknown }>(node) ? [node, ...all(node.props.children)] : []);
  const found = all(tree).filter((element) => element.type === part);
  assert.equal(found.length, 1, 'the part stands in the tree, once');
  return found[0].props as P;
}
/** Something run with a stand-in window and document, taken away after it. */
function inWindow(window: object, run: () => void): void {
  const listener = { addEventListener: nothing, removeEventListener: nothing };
  Object.assign(globalThis, { window: { ...listener, ...window }, document: listener });
  try { run(); } finally { Reflect.deleteProperty(globalThis, 'window'); Reflect.deleteProperty(globalThis, 'document'); }
}

// ── P1 · THE HANDOFF ─────────────────────────────────────────────────────────

/** The six files, as the handoff gave them. */
const HANDOFF: readonly (readonly [file: string, bytes: number, sha: string])[] = [
  [REFERENCE, 95971, '71847bfd181b365b99397eb458cc965dc4577de496f063161adbcda287afe155'],
  [README, 9207, '5d6b2878f89c43e69dcfc00f1902f1cf24230bcd8ed5e7ae4654c49cdcf492fd'],
  ['public/brand/front/mount-stuart.webp', 244594, 'd13b5479b59a620ad1aaafb9c05318af9cda503ca641e5627a4b141a8eaec623'],
  ['public/brand/front/marble-hall.webp', 390396, '2a756cc205c2260d29bf86b59ffe354ec6c38e4318c8f76f30329e05be2c47b2'],
  ['public/brand/front/rothesay.webp', 265412, 'dd0f1e33365f8c748e3cfb449cb45ef4f2f7f99a37c3d0f601fcfac063d77923'],
  ['public/brand/front/financial-district.webp', 179982, '00ef08d1ce4a31f5219a570b4b586fda711530ed48840464e9e515c468d729ab'],
];
/** A stylesheet's selectors, one by one, its code alone; a media block's rules are read as the sheet's own. */
function selectorsOf(css: string): string[] {
  const out: string[] = [];
  let from = 0;
  for (let i = 0; i < css.length; i += 1) {
    if (css[i] === '}') from = i + 1;
    if (css[i] !== '{') continue;
    const head = css.slice(from, i).trim();
    if (!head.startsWith('@media ')) {
      out.push(...head.split(/,(?![^(]*\))/).map((selector) => selector.trim()));
      i = css.indexOf('}', i);
    }
    from = i + 1;
  }
  return out;
}

test('P1 the handoff: the six files, by size and sha256, each picture the size the README gives it; the reference holds one block named rest and seventeen states', () => {
  for (const [file, bytes, sha] of HANDOFF) {
    assert.equal(statSync(resolve(ROOT, file)).size, bytes, `${file}: its size`);
    assert.equal(sha256(file.endsWith('.webp') ? photoBytes(file) : whole(file)), sha, `${file}: its bytes`);
    if (!file.endsWith('.webp')) continue;
    const size = webpSize(photoBytes(file));
    assert.ok(size.ok && whole(README).includes(`| \`${file.split('/').pop()}\` | ${size.width} × ${size.height} |`), `${file}: the README's row gives its size`);
  }
  assert.deepEqual(PAGE.map((piece) => attrOf(piece, 'data-state')).filter((name) => name !== null), ['rest', ...STATES], 'the page at rest, then its seventeen states');
  assert.equal(STATES.length, 17);
});

test('P1 the stylesheet: front-page.css is the reference\'s block, byte for byte; every class is fp, opens with fp-, or is one of the ts-tm- names the travel panels wear; no rule stands outside them but html:has(.fp)', () => {
  const [start, end] = ['/* FRONT PAGE · START */\n', '/* FRONT PAGE · END */\n'];
  const page = whole(REFERENCE);
  assert.deepEqual([count(page, start), count(page, end)], [1, 1], 'the reference marks its block, once');
  assert.equal(whole(SHEET), page.slice(page.indexOf(start) + start.length, page.indexOf(end)), 'the stylesheet is that block');
  const selectors = selectorsOf(code(SHEET));
  assert.ok(selectors.length > 300, 'and it is read whole');
  for (const selector of selectors) assert.ok(selector === 'html:has(.fp)' || /^\.fp(?:-[a-z]|[ :]|$)/.test(selector), `${selector} stands under this page's own class`);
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
    ['the software', software('sample', ALONE), elementOf(main, 'section', 'id="modules"')],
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

test('P2 each of the seventeen states: the part that differs is the reference\'s block, element for element', () => {
  for (const name of STATES) assert.deepEqual(DRAWN[name](), stateOf(name), name);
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

/** Every state drawn: the reference's, the panel in each view under each choice, each account over each range, each travel tab, a trip to come, every card out. */
const EVERY = (): string[][] => [
  page(), ...STATES.map((name) => DRAWN[name]()), hero(0, true), hero(1, true), hero(2, true),
  ...FOUR.flatMap((choice) => [software('build', choice), software('compare', choice)]),
  ...MODULES.flatMap((module) => SAMPLE_RANGES.map((range) => software('sample', ALONE, module, range))),
  ...MODES.flatMap((mode) => [travel(mode.key, []), travel(mode.key, [mode.key])]),
  story({ all: true }), story({ live: { read: true, cards: [{ ...TRIPS[0], state: 'next' }] } }),
];
const stringsIn = (value: unknown): string[] => (typeof value === 'string' ? [value] : Array.isArray(value) ? value.flatMap(stringsIn) : typeof value === 'object' && value !== null ? Object.values(value).flatMap(stringsIn) : []);
/** What a visitor reads or hears of a stretch: its text, and the words its tags carry. */
const saidIn = (pieces: readonly string[]): string[] => [...runsOf(pieces), ...pieces.filter((piece) => !piece.startsWith('#')).flatMap((piece) => ['aria-label', 'alt', 'title', 'placeholder'].flatMap((name) => attrOf(piece, name) ?? []))].filter((words) => words.trim() !== '');
const LETTER = /[\p{L}\p{N}]/u;
/** The two sets of answers a state of the reference shows beside the first ones. */
const DRAWN_QUOTE: FrontAnswers = { ...firstAnswers('books'), volume: '101–200' };
const DRAWN_FIVE: FrontAnswers = { ...firstAnswers('partial'), modules: frontService('partial').questions[0].answers };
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
  assert.equal(files.length, 9, 'nine parts');
  for (const name of files) assert.deepEqual(typedIn(`${PARTS}/${name}`), [], `${name} types no word`);
  // the leaves' own words, and what they make of what they are handed
  const leaves = new Set([
    ...stringsIn(Object.values(pageWords)), ...stringsIn(Object.values(serviceWords)), ...FOUR.flatMap((choice) => stringsIn(frontPlan(choice))),
    ...FRONT_MODULES.flatMap(({ name }) => [FRONT_SOFTWARE.add(name), FRONT_SOFTWARE.remove(name)]), ...SAMPLE_RANGES,
    ...MODULES.flatMap((module) => SAMPLE_RANGES.flatMap((range) => stringsIn(sampleView(module, range, TODAY)))),
    ...FRONT_NEEDS.flatMap((need) => stringsIn(frontFeeWords(need, firstAnswers(need)))), ...stringsIn(frontFeeWords('books', DRAWN_QUOTE)), ...stringsIn(frontFeeWords('partial', DRAWN_FIVE)),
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
  // in the panel, no figure at all: not beside a name, not in a button, not in a heading
  for (const view of ['build', 'compare'] as const) {
    for (const choice of FOUR) for (const words of saidIn(elementOf(software(view, choice), 'div', 'class="fp-panel"'))) assert.doesNotMatch(words, /\d/, `${view}: ${words}`);
  }
});

test('P3 the strip and the credits: the strip stands under the slides, empty and hidden from a screen reader, and nothing on the page says what it is; the foot credits each picture the README lists, and the trips\'', () => {
  const pieces = page();
  const at = pieces.indexOf('<div aria-hidden="true" class="fp-plaid">');
  assert.deepEqual(pieces.slice(at - 1, at + 3), ['</section>', '<div aria-hidden="true" class="fp-plaid">', '</div>', '<section aria-label="Financial Software" class="fp-soft" id="modules">'], 'between the slides and the software, and nothing in it');
  assert.equal(pieces.filter((piece) => piece.includes('fp-plaid')).length, 1, 'once');
  for (const drawnPieces of EVERY()) {
    for (const words of saidIn(drawnPieces)) assert.doesNotMatch(words, /plaid|woven|weave|pattern/i, `nothing says it: ${words}`);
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

// ── P4 · THE PANEL ───────────────────────────────────────────────────────────

const PRICED = PLANS.map((plan) => ({ ...plan, price: { ...plan.price, monthly: 41, billingNote: 'a month, made up' } }));

test('P4 the panel: the three lists hold the registry\'s tools and no other, 25 in all, each once; an order that lacks one, or holds one too many, throws by name', () => {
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

test('P4 the plan: what is picked names it, in all four cases and in both views; an announced price stands in place of Pricing at launch, and the button\'s words are the slot\'s', () => {
  const names = ['Personal', 'Personal + Business', 'Personal + Trading', 'Personal + Business + Trading'];
  FOUR.forEach((choice, i) => {
    assert.deepEqual(frontPlan(choice), { name: names[i], price: 'Pricing at launch', button: 'Join early access' });
    assert.deepEqual(frontPlan(choice, PRICED), { name: names[i], price: '$41 a month, made up', button: `Choose ${names[i]}` }, `${names[i]}: with a price`);
    for (const view of ['build', 'compare'] as const) assert.deepEqual(runsOf(elementOf(software(view, choice), 'div', 'class="fp-plan__foot"')), [names[i], 'Pricing at launch', 'Join early access'], `${names[i]}: drawn so in ${view}`);
    // each tool is unfolded where it is in, and in Compare every tool is
    const open = (view: FrontPanelView): string[] => elementsOf(software(view, choice), 'div', 'data-module=').filter((row) => elementsOf(row, 'div', 'class="fp-grow fp-open"').length === 1).map((row) => attrOf(row[0], 'data-module') as string);
    assert.deepEqual([open('build'), open('compare')], [['personal', ...(choice.business ? ['business'] : []), ...(choice.trade ? ['trading'] : [])], [...MODULES]]);
  });
  assert.ok(code(SOFTWARE).includes('const { name, price, button } = frontPlan(choice);'), 'the panel reads its foot from the plan');
});

test('P4 the presses: Business and Trading are added and taken out, one state for the two views; a tab on the left and the cross go back to the sample, and a new range reads its last point', () => {
  let view: FrontPanelView = 'build';
  const run = byHand(() => FrontSoftware({ view, onView: (next) => { view = next; }, today: TODAY, onRequireAuth: nothing }));
  const now = (): React.ComponentProps<typeof FrontSoftwareView> => propsOf(run.now(), FrontSoftwareView);
  assert.deepEqual([now().choice, now().module, now().range, now().point], [ALONE, 'personal', '6M', null], 'as it opens');
  now().onAdd('business');
  now().onView('compare');
  assert.deepEqual([now().choice, now().view], [{ business: true, trade: false }, 'compare'], 'added in one view, and in the plan in the other');
  now().onAdd('trade');
  now().onAdd('business');
  assert.deepEqual(now().choice, { business: false, trade: true }, 'a second press takes it out');
  now().onPoint(3);
  now().onRange('1Y');
  assert.deepEqual([now().range, now().point], ['1Y', null], 'a new range, at its last point');
  now().onModule('trading');
  assert.deepEqual([now().module, now().view, now().choice], ['trading', 'sample', { business: false, trade: true }], 'a tab goes back to the sample, and the plan is kept');
  assert.equal(count(code(SOFTWARE), 'onClick={() => onView(\'sample\')}'), 1, 'and so does the cross');
});

// ── P5 · THE SAMPLE ──────────────────────────────────────────────────────────

/** The README's table, written out: what each account is called, where it ends, how far it rose over each range, and its foot. */
const SAMPLE: Readonly<Record<ModuleId, { figure: string; ends: string; changes: Readonly<Record<SampleRange, string>>; foot: [words: string, amount: string] }>> = {
  personal: { figure: 'Net worth', ends: '$84,260.42', changes: { '1M': '+8.99%', '3M': '+12.49%', '6M': '+30.22%', '1Y': '+44.48%' }, foot: ['Cash on hand', '$23,910.12'] },
  business: { figure: 'Cash balance', ends: '$52,183.56', changes: { '1M': '+2.45%', '3M': '+4.14%', '6M': '+9.30%', '1Y': '+17.10%' }, foot: ['Invoices outstanding', '$3,876.00'] },
  trading: { figure: 'Portfolio value', ends: '$39,259.04', changes: { '1M': '−1.69%', '3M': '+6.34%', '6M': '+4.06%', '1Y': '+11.84%' }, foot: ['Available cash', '$4,186.57'] },
};

test('P5 the sample account: the README\'s figures and changes for each account and range, to the cent and the hundredth; the same points twice', () => {
  for (const { module, name } of FRONT_MODULES) {
    const { figure, ends, changes, foot: [words, amount] } = SAMPLE[module];
    assert.ok(whole(README).includes(`| ${name} | ${figure} | ${ends} | ${changes['6M']} | ${changes['1Y']} | ${words}, ${amount} |`), `${module}: the README's row`);
    for (const range of SAMPLE_RANGES) {
      const view = sampleView(module, range, TODAY);
      assert.deepEqual([view.figure, view.amount, view.change, view.foot], [figure, ends, changes[range], { words, amount }], `${module} over ${range}`);
      assert.deepEqual(sampleView(module, range, TODAY), view, `${module} over ${range}: the same line twice`);
    }
    const points = samplePoints(module);
    assert.equal(points.length, 366);
    assert.deepEqual(samplePoints(module), points, `${module}: the same points twice`);
  }
  const said = (range: SampleRange): string => MODULES.map((module) => SAMPLE[module].changes[range]).join(', ');
  assert.ok(whole(README).includes(`1M ${said('1M')}; 3M ${said('3M')}, in the table's order`), 'and the README\'s check of the two shorter ranges');
});

test('P5 the marks and the pointer: the words under the line for a day in January and for one in December; the point under a pointer, from the first to the last', () => {
  assert.deepEqual(SAMPLE_RANGES.map((range) => sampleMarks(range, '2031-01-15')), [['Dec 16', 'Dec 26', 'Jan 5', 'Jan 15'], ['Nov', 'Dec', 'Jan'], ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan'], ['Jan', 'Apr', 'Jul', 'Oct', 'Jan']], 'a January, back over the year\'s end');
  assert.deepEqual(SAMPLE_RANGES.map((range) => sampleMarks(range, '2030-12-05')), [['Nov 5', 'Nov 15', 'Nov 25', 'Dec 5'], ['Oct', 'Nov', 'Dec'], ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], ['Dec', 'Mar', 'Jun', 'Sep', 'Dec']], 'a December');
  assert.deepEqual([samplePointAt('1M', 0), samplePointAt('1M', 0.5), samplePointAt('1M', 1), samplePointAt('1M', -2), samplePointAt('1M', 9)], [0, 15, 30, 0, 30], 'and no pointer reads past an end');
  const [first, last] = [sampleView('personal', '6M', TODAY, 0), sampleView('personal', '6M', TODAY, 183)];
  assert.deepEqual([first.change, last.change, last.amount], ['+0.00%', '+30.22%', '$84,260.42'], 'the change is counted from the range\'s first point');
  assert.deepEqual([last, sampleView('personal', '6M', TODAY)], [last, last], 'and with no pointer, the last is read');
  assert.throws(() => sampleView('personal', '6M', TODAY, 184), RangeError, 'a point the range does not hold is refused');
  assert.throws(() => sampleMarks('6M', 'a day'), 'and so is a day that is none');
});

// ── P6 · THE FEES ────────────────────────────────────────────────────────────

const SEND = 'Send request';
const QUOTE = 'Request a quote';
/** What a form says of its fee: the sum, what it is for, and its button. */
const feeOf = (need: FrontNeed, given: FrontAnswers): [string, string, string] => {
  const { sum, per, send } = frontFeeWords(need, { ...firstAnswers(need), ...given });
  return [sum, per, send];
};
const answersTo = (need: FrontNeed, key: string): readonly string[] => {
  const question = frontService(need).questions.find((q) => q.key === key);
  return question === undefined ? assert.fail(`${need} asks ${key}`) : question.answers;
};

test('P6 the fees, against the README\'s table: the 35 pairs of Bookkeeping\'s answers, the 31 sets of modules, and every answer of the other two', () => {
  const readme = whole(README);
  for (const words of ['$350 a month for up to 100 transactions and up to three accounts; $50 more for each account from the fourth to the eighth, so $400 to $600.', '$1,500 for the first module and $250 for each one more; all five are $2,500', '| $2,500 |', '| $150 an hour |']) assert.ok(readme.includes(words), `the README says ${words}`);
  // Bookkeeping: a set price for the first volume alone, by the number of accounts
  const SET: Readonly<Record<string, string>> = { '1–3': '$350', '4': '$400', '5': '$450', '6': '$500', '7': '$550', '8': '$600' };
  let pairs = 0;
  for (const volume of answersTo('books', 'volume')) {
    for (const accounts of answersTo('books', 'accounts')) {
      const set = volume === 'Up to 100' && accounts !== 'Not sure';
      assert.deepEqual(feeOf('books', { volume, accounts }), set ? [SET[accounts], '/ month', SEND] : ['From $350', '/ month', QUOTE], `${volume}, ${accounts}`);
      pairs += 1;
    }
  }
  assert.equal(pairs, 35);
  for (const current of answersTo('books', 'current')) assert.deepEqual(feeOf('books', { current }), ['$350', '/ month', SEND], `${current}: no price of its own`);
  // the modules: by how many
  const BY_COUNT = ['$1,500', '$1,750', '$2,000', '$2,250', '$2,500'];
  const modules = answersTo('partial', 'modules');
  const sets = Array.from({ length: 2 ** modules.length - 1 }, (_, i) => modules.filter((__, at) => ((i + 1) >> at) & 1));
  assert.deepEqual([sets.length, new Set(sets.map((set) => set.join())).size], [31, 31]);
  for (const set of sets) {
    assert.deepEqual(feeOf('partial', { modules: set }), [BY_COUNT[set.length - 1], 'one time', SEND], set.join(', '));
    assert.equal(frontFeeWords('partial', { ...firstAnswers('partial'), modules: set }).note.startsWith(set.length === 5 ? 'All five modules, the same as full setup.' : `${set.join(', ')}. `), true, `${set.join(', ')}: the note names what is picked`);
  }
  // the other two: one price, whatever is answered
  for (const need of ['full', 'upkeep'] as const) {
    const [one, two] = frontService(need).questions;
    for (const a of one.answers) for (const b of two.answers) assert.deepEqual(feeOf(need, { [one.key]: a, [two.key]: b }), need === 'full' ? ['$2,500', 'one time', SEND] : ['$150', '/ hour', SEND], `${need}: ${a}, ${b}`);
  }
});

test('P6 the presses: a pick-one takes the answer pressed; the modules are added or dropped in the list\'s order, and the last one cannot be dropped; what the list does not hold is refused by name', () => {
  const [first, second, third] = answersTo('partial', 'modules');
  const start = firstAnswers('partial');
  assert.deepEqual(start.modules, [first]);
  assert.deepEqual(pressAnswer('partial', start, 'modules', first), start, 'the last one stays');
  const three = pressAnswer('partial', pressAnswer('partial', start, 'modules', third), 'modules', second);
  assert.deepEqual(three.modules, [first, second, third], 'in the list\'s order, whatever the presses\'');
  assert.deepEqual(pressAnswer('partial', three, 'modules', first).modules, [second, third], 'a second press drops it');
  assert.equal(pressAnswer('books', firstAnswers('books'), 'accounts', '5').accounts, '5');
  for (const need of FRONT_NEEDS) for (const question of frontService(need).questions) assert.deepEqual(firstAnswers(need)[question.key], question.many ? [question.answers[0]] : question.answers[0], `${need}: ${question.key} opens on its first answer`);
  for (const [key, answer] of [['fee', '1'], ['modules', 'Everything']] as const) assert.throws(() => pressAnswer('partial', start, key, answer), (e: unknown) => e instanceof FrontServicesError && e.message.includes(key === 'fee' ? key : answer));
});

// ── P7 · THE REQUEST ─────────────────────────────────────────────────────────

test('P7 the check: each service\'s first answers pass it, and are kept as they are; each kind of wrong answer is refused, by its question\'s words', () => {
  for (const need of FRONT_NEEDS) {
    const answers = firstAnswers(need);
    assert.deepEqual(frontCheck({ need, answers }), { held: [], empty: [], wrong: [], answers }, `${need}: its first answers`);
    assert.deepEqual(frontCheck({ need, answers: {} }), { held: frontService(need).questions.map((q) => q.words), empty: [], wrong: [], answers: {} }, `${need}: none given, each one named`);
  }
  const modules = frontService('partial').questions[0].words;
  const accounts = frontService('books').questions[1].words;
  const given = (need: FrontNeed, over: Readonly<Record<string, unknown>>): [held: string[], wrong: string[]] => {
    const { held, empty, wrong } = frontCheck({ need, answers: { ...firstAnswers(need), ...over } });
    assert.deepEqual(empty, []);
    return [held, wrong];
  };
  const [one, two] = answersTo('partial', 'modules');
  assert.deepEqual(given('books', { fee: 1 }), [[], ['answers: no question asks "fee"']], 'a key no question asks');
  assert.deepEqual(given('books', { accounts: undefined }), [[accounts], []], 'a missing answer');
  assert.deepEqual(given('books', { accounts: '' }), [[accounts], []], 'an empty one');
  assert.deepEqual(given('partial', { modules: [] }), [[modules], []], 'an empty list');
  assert.deepEqual(given('books', { accounts: '9' }), [[], [`${accounts}: "9" is not one of its answers`]], 'an answer not offered');
  assert.deepEqual(given('partial', { modules: [one, 'Everything'] }), [[], [`${modules}: an answer it does not offer`]], 'one of a list');
  assert.deepEqual(given('partial', { modules: [one, two, one] }), [[], [`${modules}: an answer twice`]], 'a doubled one');
  for (const shape of [4, ['4'], null, { four: true }]) assert.deepEqual(given('books', { accounts: shape }), [[], [`${accounts}: not one of its answers`]], 'a shape no form sends');
  for (const shape of [one, 1, null, { one }]) assert.deepEqual(given('partial', { modules: shape }), [[], [`${modules}: an answer it does not offer`]], 'and a list that is none');
  assert.deepEqual(frontCheck({ need: 'partial', answers: { ...firstAnswers('partial'), modules: [two, one] } }).answers.modules, [one, two], 'a list is kept in its own order');
});

/** A row the route wrote, and a key it asked the limiter about. */
interface Written { data: Record<string, unknown>; select: Record<string, unknown> }
const rows: Written[] = [];
const asked: { key: string; options: unknown }[] = [];
let refusing = false;
/** The route's error as the limiter throws it: the route reads its class and the seconds it carries. */
class StandInLimit extends Error { readonly retryAfterSeconds = 60; }
/** The route, loaded over a stand-in database and a stand-in limiter: both are put where the loader keeps a module it has read, before the route is read. */
const route = ((): { POST: (request: Request) => Promise<Response> } => {
  const standIn = (file: string, exports: object): void => {
    const name = req.resolve(file);
    assert.equal(req.cache[name], undefined, `${file} has not been read yet`);
    req.cache[name] = { id: name, filename: name, loaded: true, exports } as unknown as NodeJS.Module;
  };
  standIn('./src/lib/prisma.ts', { prisma: { proposals: { create: async (written: Written) => { rows.push(written); return { id: `made-up-${rows.length}` }; } } } });
  standIn('./src/lib/rateLimit.ts', { RateLimitError: StandInLimit, rateLimit: async (key: string, options: unknown) => { asked.push({ key, options }); if (refusing) throw new StandInLimit(); } });
  return req('./src/app/api/proposals/route.ts') as { POST: (request: Request) => Promise<Response> };
})();
const ADDRESS = '192.0.2.7';
/** One request to the route: its answer, the rows it wrote, and what it asked the limiter. */
async function posted(body: unknown): Promise<{ status: number; answer: Record<string, unknown>; wrote: Written[]; limits: typeof asked }> {
  rows.length = 0;
  asked.length = 0;
  const secret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'made up for the test';
  try {
    const response = await route.POST(new Request(`https://example.com${PROPOSALS_API}`, { method: 'POST', headers: { 'x-forwarded-for': ADDRESS }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
    return { status: response.status, answer: await response.json() as Record<string, unknown>, wrote: [...rows], limits: [...asked] };
  } finally {
    if (secret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = secret;
  }
}
const WHO = { name: 'Ada Lovelace', email: 'ada@example.com', business: 'Analytical Engines' };
const bodyOf = (need: FrontNeed): Record<string, unknown> => ({ ...WHO, need, answers: firstAnswers(need), website: '' });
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
const CORE: CoreAnswers = { ...CORE_START, ...WHO, role: 'I decide' };

test('P7 the route: each of the four is stored with its need and its answers, and nothing of a fee; a wrong answer and a fifth word are refused by name; the six older kinds are stored as before', async () => {
  for (const need of FRONT_NEEDS) {
    const { status, answer, wrote, limits } = await posted({ ...bodyOf(need), fee: 1 });
    assert.deepEqual([status, answer, wrote.length], [200, { ok: true, id: 'made-up-1' }, 1], `${need}: taken, and one row written`);
    const { ipHash, ...data } = wrote[0].data;
    assert.deepEqual(data, { ...WHO, need, answers: firstAnswers(need), referralSource: null }, `${need}: its need and its answers, and no fee`);
    assert.match(String(ipHash), /^[0-9a-f]{64}$/, 'the address is kept as its hash');
    assert.deepEqual(limits, [{ key: `proposal:${ipHash}`, options: { limit: 5, windowSeconds: 3600 } }], 'five an hour an address, by its hash');
    assert.ok(!JSON.stringify([wrote, limits]).includes(ADDRESS), 'and never the address');
    // the four are checked by their own list, not by the older one
    const [question] = frontService(need).questions;
    const wrong = await posted({ ...bodyOf(need), answers: { ...firstAnswers(need), [question.key]: 'made up', fee: 1 } });
    assert.deepEqual([wrong.status, wrong.wrote, wrong.answer.error], [400, [], 'Invalid submission'], `${need}: a wrong answer is refused`);
    assert.deepEqual(wrong.answer.issues, frontCheck({ need, answers: { ...firstAnswers(need), [question.key]: 'made up', fee: 1 } }).wrong, `${need}: by name`);
    const none = await posted({ ...bodyOf(need), answers: {} });
    assert.deepEqual([none.status, none.wrote, none.answer.issues], [400, [], frontService(need).questions.map((q) => `${q.words}: required`)], `${need}: and so is a missing one`);
  }
  for (const word of ['retainer', 'close', 'Books']) {
    const { status, answer, wrote } = await posted({ ...bodyOf('books'), need: word });
    assert.deepEqual([status, wrote], [400, []], `${word}: refused`);
    assert.match(String((answer.issues as string[])[0]), /^need: Invalid enum value/, `${word}: by the field's name`);
  }
  for (const need of SERVICE_NEEDS) {
    const body = proposalBody(need, CORE, complete(need), '');
    const { status, wrote } = await posted(body);
    assert.deepEqual([status, wrote.length], [200, 1], `${need}: taken`);
    const { ipHash, ...data } = wrote[0].data;
    assert.deepEqual([typeof ipHash, data], ['string', { ...WHO, need, answers: proposalCheck(body).answers, referralSource: null }], `${need}: stored as before`);
  }
});

test('P7 the order: a filled honeypot answers ok and writes nothing, before the limit; the limit comes before the parse', async () => {
  const caught = await posted({ ...bodyOf('full'), website: 'https://example.com' });
  assert.deepEqual([caught.status, caught.answer, caught.wrote, caught.limits], [200, { ok: true }, [], []], 'the honeypot: ok, no row, and the limiter not asked');
  refusing = true;
  try {
    const { status, answer, wrote, limits } = await posted({ need: 'retainer' });
    assert.deepEqual([status, answer, wrote, limits.length], [429, { error: REFUSAL }, [], 1], 'over the limit: refused for that, though the body would not have parsed');
  } finally { refusing = false; }
  assert.equal((await posted({ need: 'retainer' })).status, 400, 'and under it, the parse refuses the same body');
  assert.equal((await posted('not a body')).status, 400);
});

test('P7 the forms\' state: it opens on the first answers, sends the route one request at a press, with no fee in it, and shows its refusal in its own words', async () => {
  const run = byHand(() => useFrontRequest());
  const real = globalThis.fetch;
  const sends: { to: unknown; init: RequestInit | undefined }[] = [];
  // the network, stood in for: what the hook sends is handed to the route
  globalThis.fetch = (async (to: unknown, init?: RequestInit) => {
    sends.push({ to, init });
    const { status, answer } = await posted(init?.body);
    return Response.json(answer, { status });
  }) as typeof fetch;
  const sent = async (need: FrontNeed): Promise<Written[]> => {
    run.now().send(need);
    assert.equal(run.now().sending, need, `${need}: on its way`);
    for (let i = 0; i < 100 && run.now().sending !== null; i += 1) await new Promise((done) => { setImmediate(done); });
    assert.equal(run.now().sending, null, `${need}: answered`);
    return [...rows];
  };
  try {
    assert.deepEqual(run.now().answers, Object.fromEntries(FRONT_NEEDS.map((need) => [need, firstAnswers(need)])));
    run.now().write('name', ` ${WHO.name} `);
    run.now().write('email', WHO.email);
    run.now().write('business', WHO.business);
    run.now().press('books', 'accounts', '5');
    assert.equal(sends.length, 0, 'nothing is sent before a press');
    const [row] = await sent('books');
    assert.deepEqual([sends.length, sends[0].to, sends[0].init?.method], [1, PROPOSALS_API, 'POST'], 'one request, to the one route');
    assert.deepEqual(JSON.parse(String(sends[0].init?.body)), { ...WHO, need: 'books', answers: { ...firstAnswers('books'), accounts: '5' }, website: '' }, 'the six the route reads, and no fee');
    assert.deepEqual([row.data.need, row.data.answers, run.now().sent, run.now().error], ['books', { ...firstAnswers('books'), accounts: '5' }, ['books'], null], 'stored, and said to be');
    run.now().again('books');
    assert.deepEqual([run.now().sent, run.now().answers.books.accounts], [[], '5'], 'and the form again, as it was left');
    refusing = true;
    await sent('full');
    refusing = false;
    assert.deepEqual([run.now().error, run.now().sent], [{ need: 'full', words: REFUSAL }, []], 'refused: in the route\'s own words, under its own form');
    run.now().write('email', 'nobody');
    await sent('full');
    assert.deepEqual(run.now().error, { need: 'full', words: 'Invalid submission (email: Invalid email)' }, 'the route\'s error, and its issues after it');
    run.now().write('email', WHO.email);
    await sent('full');
    assert.deepEqual([run.now().error, run.now().sent], [null, ['full']], 'and sent, the refusal goes');
  } finally { globalThis.fetch = real; refusing = false; }
  // which row is open is the section's: one at a time, and a second press shuts it
  const section = byHand(() => FrontServices());
  const open = (): React.ComponentProps<typeof FrontServicesView> => propsOf(section.now(), FrontServicesView);
  const seen = ['books', 'full', 'full'].map((need) => { open().onOpen(need as FrontNeed); return open().open; });
  assert.deepEqual(seen, ['books', 'full', null]);
});

// ── P8 · THE CRM ─────────────────────────────────────────────────────────────

const COLUMNS = { modules: null, start_window: null, budget_range: null, current_stack: null, hard_deadline: null, deadline_driver: null, links: null, team_size: null, referral_source: null, notes_from_them: null } as const;
const madeUp = (need: string, answers: unknown): ProposalInput => ({ id: `p-${need}`, created_at: '2031-02-03T10:00:00.000Z', ...WHO, need, ...COLUMNS, answers } as ProposalInput);

test('P8 the CRM: a row of each of the four reads its title and its answers in words, in the list\'s order; a stray key and a shape no form writes throw by name; an older row reads as it did', () => {
  assert.deepEqual(FRONT_NEEDS.map(needWords), ['Bookkeeping', 'Full setup', 'Partial setup', 'Maintenance']);
  const [one, two] = answersTo('partial', 'modules');
  for (const need of FRONT_NEEDS) {
    const answers: Record<string, unknown> = { ...firstAnswers(need), ...(need === 'partial' ? { modules: [one, two] } : {}) };
    // the database gives a row's keys in an order of its own
    const [row] = proposalRowsOf([madeUp(need, Object.fromEntries(Object.entries(answers).reverse()))]);
    assert.equal(row.need_words, frontService(need).name);
    assert.deepEqual(row.answers, frontService(need).questions.map((q) => ({ key: q.key, question: q.words, answer: q.many ? `${one} · ${two}` : answers[q.key] })), `${need}: each answer under its question's words, a list's joined as the CRM joins one`);
    assert.throws(() => proposalRowsOf([madeUp(need, { ...answers, fee: 1 })]), (e: unknown) => e instanceof CrmLawError && e.message.includes('"fee"') && e.message.includes(frontService(need).name), `${need}: a stray key`);
    const [question] = frontService(need).questions;
    for (const shape of [7, null, [], [7]]) assert.throws(() => proposalRowsOf([madeUp(need, { ...answers, [question.key]: shape })]), (e: unknown) => e instanceof CrmLawError && e.message.includes(question.words), `${need}: a shape no form writes`);
  }
  // an older row: the two shapes there were, each as it was read
  const [plain] = proposalRowsOf([{ ...madeUp('setup', null), modules: ['books'], start_window: 'now' }]);
  assert.deepEqual([plain.need_words, plain.modules, plain.start_window, plain.answers], ['Full setup', ['books'], 'now', null], 'a row from before the answers\' column');
  const kept = proposalCheck(proposalBody('bookkeeping', CORE, complete('bookkeeping'), '')).answers;
  const [later] = proposalRowsOf([madeUp('bookkeeping', kept)]);
  assert.deepEqual([later.need_words, later.answers?.map((answer) => answer.key).sort()], ['Bookkeeping', Object.keys(kept).sort()], 'a row of the older form');
  assert.throws(() => needWords('retainer'), (e: unknown) => e instanceof CrmLawError && e.message.includes('"retainer" is neither a door of the proposal form') && e.message.includes('nor a service of the guest home page (books, full, partial, upkeep)'));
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

test('P9 the page: an old link to a step goes on to its page with its hash, and no other hash does; the foot\'s Compare plans shows the panel\'s Compare, and brings the panel into view when it is off the screen', () => {
  const run = byHand(() => FrontPage({ onRequireAuth: nothing, onRequireLogin: nothing, today: TODAY, live: { read: false }, fonts: '' }));
  run.now();
  const went = (hash: string): string[] => {
    const to: string[] = [];
    inWindow({ location: { hash, replace: (next: string) => { to.push(next); } } }, () => { run.effects[0](); });
    return to;
  };
  for (const id of DECK_STEP_IDS) assert.deepEqual(went(`#${id}`), [`${PIPELINE_PATH}#${id}`], id);
  for (const hash of ['', '#modules', '#events', '#deck-99']) assert.deepEqual(went(hash), [], hash === '' ? 'no hash' : hash);
  const panel = (): { view: FrontPanelView; panel: { current: unknown } } => propsOf(run.now(), FrontSoftware);
  assert.equal(panel().view, 'sample');
  let brought = 0;
  const standAt = (top: number, bottom: number): number => {
    brought = 0;
    propsOf<{ onCompare: () => void }>(run.now(), FrontFooter).onCompare();
    panel().panel.current = { getBoundingClientRect: () => ({ top, bottom }), scrollIntoView: () => { brought += 1; } };
    inWindow({ innerHeight: 900 }, () => { run.effects[1](); });
    return brought;
  };
  assert.deepEqual([standAt(-1200, -600), standAt(100, 700), standAt(950, 1500)], [1, 0, 1], 'above the screen, on it, under it');
  assert.equal(panel().view, 'compare');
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

test('P10 the law: over the tree it says nothing; over each of its nine breaks, made by hand, it says that one thing; the build hands it the tree', () => {
  const tree = TREE();
  assert.deepEqual(frontPageLaw(tree), []);
  const check = needCheckWords(tree.migrations);
  assert.deepEqual([check?.dir, check?.words?.slice(-4)], [MIGRATION, [...FRONT_NEEDS]], 'the CHECK in force is this step\'s');
  const [picture] = FRONT_PICTURES;
  const breaks: readonly (readonly [what: string, broken: Tree, says: RegExp])[] = [
    ['1 the page is not mounted', changed(tree, GUEST, '<FrontPage', '<Other'), /GuestLanding\.tsx mounts <FrontPage> 0 times — once$/],
    ['1 or is mounted twice', changed(tree, GUEST, '<FrontPage', '<FrontPage /><FrontPage'), /GuestLanding\.tsx mounts <FrontPage> 2 times — once$/],
    ['2 the page before it is mounted', { ...tree, files: [...tree.files, { file: 'src/made-up.tsx', src: 'const old = <Landing today="" />;' }] }, /^src\/made-up\.tsx mounts the page of src\/components\/landing\/Landing\.tsx/],
    ['3 the software section loses its anchor', changed(tree, SOFTWARE, '<section id="modules"', '<section id="software"'), /FrontSoftware\.tsx writes no <section id="modules"/],
    ['4 the searches are not handed the events', changed(tree, TRAVEL, '<ExperiencesSection today={today}', '<Other'), /FrontTravel\.tsx mounts <ExperiencesSection today=\{today\}> 0 times — once$/],
    ['5 a part sends a request', changed(tree, `${PARTS}/FrontAbout.tsx`, 'export default', 'void fetch(\'/api/made-up\');\nexport default'), /FrontAbout\.tsx sends a request/],
    ['5 or reads the clock', changed(tree, `${PARTS}/FrontAbout.tsx`, 'export default', 'const now = new Date();\nexport default'), /FrontAbout\.tsx reads the clock/],
    ['6 the forms send to another address', changed(tree, HOOK, 'fetch(PROPOSALS_API,', 'fetch(\'/api/made-up\','), /useFrontRequest\.ts sends to \['\/api\/made-up'\] — once, to PROPOSALS_API/],
    ['7 the services\' keys are not the table\'s', { ...tree, services: ['books', 'full', 'partial'] }, /^the services' keys are \[books, full, partial\] — the table keeps \[books, full, partial, upkeep\]/],
    ['8 the CHECK in force lacks one of the four', { ...tree, migrations: tree.migrations.map((held) => (held.dir === MIGRATION ? { ...held, sql: held.sql.replace(', \'upkeep\'', '') } : held)) }, /does not hold upkeep/],
    ['9 a picture is not on file', { ...tree, sizeOf: (address) => (address === picture ? null : tree.sizeOf(address)) }, new RegExp(`^public${picture} is not on file`)],
    ['9 or is too heavy', { ...tree, sizeOf: (address) => (address === picture ? 400 * 1024 + 1 : tree.sizeOf(address)) }, new RegExp(`^public${picture} is 409601 bytes — at most 409600$`)],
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
