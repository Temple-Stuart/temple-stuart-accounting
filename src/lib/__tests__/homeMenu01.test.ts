/**
 * HOME-MENU-01 (Alex: the boards, 2026-11-14 20:01 and, corrected, 20:41 Manila; the destinations, 2026-11-16 00:52 Manila; built 2026-11-16) —
 * THE TOP BAR'S MENU: FOUR NAMES OPEN ONE PANEL OF THE SITE'S DESTINATIONS; ON A PHONE, FOUR ROWS THAT EACH OPEN A LIST.
 *
 * Alex approved the menu's two boards on the design canvas with the home page's, on 2026-11-14 at 20:01 Manila, and the corrected set at
 * 20:41. On 2026-11-16 at 00:52 Manila he chose each item's destination from the table that is the README's "Where each item goes",
 * answering "Yes, use these (Recommended)". The spec is a file: design-refs/home-menu-01/Menu-Reference.html, with its README beside it.
 * The bar is src/components/landing/LandingHeader.tsx — its four names (the three pillars and About Us) open one panel from 1024px, and
 * under 1024px the phone menu's first four rows open their lists; its words and destinations are one list, BAR_MENU; its stylesheet is
 * the reference's second, at the foot of src/app/globals.css. What is held here:
 *
 *   T1 the handoff — the README and the reference, byte for byte (sha256) and by size, the folder holds the two; the reference's first
 *      stylesheet is design-refs/hero-crest-01's, byte for byte, and so is everything on its page but the two bars;
 *   T2 the block — the port's new block IS the reference's second stylesheet, declaration by declaration and in order, behind the house
 *      prefix, its mono the site's; it reads five tokens, each in :root already, and adds none; nothing follows it;
 *   T3 the render — the bar's view, with its state, is the reference's two bars as the reference's own script paints them, token for
 *      token: closed, with the panel open, with the phone menu open, and with each list open in turn — but for the house prefix, the
 *      fixed ids and the mark's path;
 *   T4 the words — every word and destination in BAR_MENU, each read from its home where the home is light, or held equal to it where
 *      it is copied; the one new word typed once;
 *   T5 the graph — every module the bar reaches, as TypeScript's own parser reads its imports, listed, so that no heavy home can join it unseen;
 *   T6 the state — the panel and the lists closed at first; which press opens and which closes each, and what it leaves as it was; the
 *      default export's wiring of its three states into the view; Escape and the press outside, the one effect run for real against a
 *      stand-in document, its listeners added and taken away as they were; nothing stored;
 *   T7 the rulings — each quoted, exact, where it is built, under the brief's stamp; the notes it made false re-said, dated, and every
 *      comment line it wrote held as written; no cited line moved, and the guest law's re-said line as its seeds proved it; the approvals
 *      quoted nowhere new; a census of the brief's quotes in every source file of the change, each file's count held.
 *
 * HERO-CASTLE-01 (Alex, design canvas, 2026-12-27): the castle hero gives each name its own list, so the one panel is gone and the bar's rules
 * are the castle design's. THREE BLOCKS OF THIS FILE WENT WHOLE, each left with no check that still stood: T2 (the menu's block of the port), T3
 * (the bar rendered beside this reference's two bars) and T6 (the panel's state). Their entries above stand as the record of what they held, and
 * src/lib/__tests__/heroCastle01.test.ts holds their successors: C3 the port, C5 the bar rendered, C6 the state. The helpers those three alone
 * used went with them. T1, T4 and T5 hold what they held; T7 holds the brief's quotes and the notes that still stand, re-hashed where a note
 * kept its words beside a new neighbour, and names by date each one that left with what it described.
 *
 * Source is read through code() and comments() only (the reader law); rejoin() where the whole file is the subject (the digests, the two
 * references). No clock, no live call. What a browser must show — the bar beside the reference at 1440, 1280, 1024, 768 and 390, on the
 * landing and on /about; every link reaching its destination; no new request; the keyboard; no sideways scroll; the open menu inside the
 * hero — cannot be held here; it is in the PR.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { code, comments, rejoin } from '../sourceText';
import { closureOf } from './importReader';
import { ABOUT_US_HEADING, BUILD_PILLAR, EXPLORE_PILLAR, OUR_STORY_HEADING, PLAN_PILLAR } from '../homeActWords';
import { DEMO_ANCHOR, EVENTS_ANCHOR, MY_TRIP_ANCHOR } from '../homeAnchors';
import { ABOUT_PATH, FINANCIAL_SOFTWARE_PATH } from '../homePages';
import { SERVICES, SERVICE_KINDS, proposalFormHref } from '../proposalNeeds';
import { PLANS } from '../offer/plans';
import { COMPARE_PLANS_PATH, COMPARE_PLANS_WORDS } from '../howTo';
import { CODE_URL, FOOTER_RECORD_LINKS } from '../footerWords';
import { PIPELINE_PATH } from '@/components/landing/pipelineWords';
import { BAR_MENU, BAR_PRICING } from '@/components/landing/LandingHeader';

const ROOT = process.cwd();
const FOLDER = 'design-refs/home-menu-01';
const README = `${FOLDER}/README.md`;
const REFERENCE = `${FOLDER}/Menu-Reference.html`;
const HERO_REFERENCE = 'design-refs/hero-crest-01/Hero-Reference.html';
const THIS = 'src/lib/__tests__/homeMenu01.test.ts';
const HEADER = 'src/components/landing/LandingHeader.tsx';
const GLOBALS = 'src/app/globals.css';
const LANDING = 'src/components/landing/Landing.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
const SEEDS = 'scripts/proofs/guest01.seeds.ts';
const ANCHORS = 'src/lib/homeAnchors.ts';
const FOOTER_WORDS = 'src/lib/footerWords.ts';
const PIPELINE_WORDS = 'src/components/landing/pipelineWords.ts';
const SERVICES_SECTION = 'src/components/landing/ServicesSection.tsx';
const HOW_TO = 'src/components/landing/HowToSection.tsx';
const FS_PAGE = 'src/app/financial-software/page.tsx';
const LEAF = 'src/lib/howTo.ts';
const SERVICES_LEAF = 'src/lib/proposalNeeds.ts';
const PAGES_LEAF = 'src/lib/homePages.ts';
const ABOUT_PAGE = 'src/app/about/page.tsx';
const STEPS_PAGE = 'src/app/how-it-works/page.tsx';
const STRIP = 'src/components/trips/travelStripModes.tsx';
const tests = (name: string): string => `src/lib/__tests__/${name}.test.ts`;

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
const sha256 = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex');
const whole = (file: string): string => rejoin(code(file), comments(file));
const size = (file: string): number => statSync(resolve(ROOT, file)).size;
/** A file's comments as prose: each line's comment leader gone, whitespace collapsed — a sentence that wraps is one sentence. */
const prose = (file: string): string => flat(comments(file).split('\n').map((line) => line.replace(/^\s*(\/\*\*?|\*\/|\*|\/\/|\{\/\*)?\s?/, '')).join(' '));
/** Every .ts / .tsx file under src that is not a test. */
const srcFiles = (dir = 'src'): string[] => readdirSync(resolve(ROOT, dir)).flatMap((name) => {
  const rel = join(dir, name);
  if (statSync(resolve(ROOT, rel)).isDirectory()) return name === '__tests__' ? [] : srcFiles(rel);
  return /\.tsx?$/.test(name) ? [rel] : [];
});

// ── the stylesheets, read as lists of declarations ───────────────────────────
// HERO-CASTLE-01 (2026-12-27): the declarations reader, the comment stripper, the prefixer and the block's finder went with T2, which alone used them.

/** A page's stylesheets, as written: what stands between each <style> and its </style>. */
const stylesOf = (html: string): string[] => html.split('<style>').slice(1).map((part) => part.slice(0, part.indexOf('</style>')));

// ── the reference's two bars, as its script paints them ─────────────────────
// HERO-CASTLE-01 (2026-12-27): the script's painting, the markup's tokens and the view's render went with T3 and T6, which alone used them.

/** The reference's two bars, as written: the glass one over the hero, then the filled one on the plain page. */
const referenceBars = (): string[] => [...whole(REFERENCE).matchAll(/<header class="bar bar--(?:overlay|solid)">[\s\S]*?<\/header>/g)].map((m) => m[0]);

// ── THE BRIEF, EXACT ─────────────────────────────────────────────────────────

/** The thirteen rulings, exactly as the brief words them (ruling l). */
const RULING = {
  a: 'FOUR NAMES OPEN ONE PANEL. From 1024px the three pillar names and About Us, which stands first in the account group, are buttons of type button. Each carries the reference\'s caret, aria-expanded, and aria-controls naming the panel, ts-bar-mega. Any of the four opens it; a second press of the same name closes it, and a press of another leaves it open. All four say the panel\'s state. It closes on a press of any link in it, on Escape, and on a press outside it and the four names. Escape sends focus back to the name that opened it when focus was inside. Under 1024px the panel is never drawn.',
  b: 'ON A PHONE THE NAMES ARE ROWS THAT OPEN LISTS. Under 1024px the menu, BAR_MENU_ID as today, opens on the same four names as rows, before the rule, Pricing and Log in. Each row is a button with its caret, aria-expanded, and aria-controls naming its list: ts-bar-menu-fs, -ps, -tm and -about. A row opens its list and closes the one open, and an open row closes its own; all start closed. One list at a time keeps the open menu inside the hero, which clips what overflows it. The menu still closes on a link, on Log in, on Escape and on its button, and Escape sends focus back to the button when focus was inside. While it is open the button draws the board\'s cross, and its two bars while closed.',
  c: 'THE MENU\'S STATE LIVES IN REACT ALONE: the phone menu\'s, as today; the panel\'s, which name opened it or none; the lists\', which one is open or none. It is kept in no storage and in no URL. The panel and the four lists are always in the markup, hidden while closed, as the menu is today. For the tests, the stateful bar draws a pure view of itself with its state, so each open state renders on the server; the audit names that view\'s shape, the smallest by the pins it moves.',
  d: 'THE FOUR COLUMNS ARE ONE EXPORTED LIST, BAR_MENU, where BAR_PRODUCT_LINKS stands, in the reference\'s order. Each column holds its key, its name, its links and its foot link or none. A link holds its words and its destination, and also a plan\'s audience, a service\'s kind, or the code\'s new tab. The panel draws the list as four columns and the phone menu as four lists. A destination on the site is a next/link Link, as the bar\'s are now; the code\'s is a plain anchor with target _blank and rel noopener noreferrer, as the footer\'s is. BAR_PRODUCT_LINKS goes with its last reader. BAR_PRICING stays in LandingHeader.tsx and the About Us column draws it; if its line moves, the law\'s GUEST_ROUTES row re-cites it, newest first, as FOOTER-02 re-cited it.',
  e: 'A WORD WHOSE HOME IS LIGHT IS READ THERE: the four names and Our Story from src/lib/homeActWords.ts; EVENTS_ANCHOR, DEMO_ANCHOR and MY_TRIP_ANCHOR from src/lib/homeAnchors.ts; FINANCIAL_SOFTWARE_PATH and ABOUT_PATH from src/lib/homePages.ts; PIPELINE_PATH from src/components/landing/pipelineWords.ts; the six services, their kinds and proposalFormHref from src/lib/proposalNeeds.ts.',
  f: 'A WORD WHOSE HOME IS HEAVY IS COPIED ONCE, AND HELD. The bar is a client component on every page that mounts it. src/lib/offer/plans.ts, src/lib/howTo.ts and src/lib/footerWords.ts pull in the tool registry, the offer and the trip rows: read from them, the menu\'s words would add about 126 KB minified, 35 KB gzipped, to each of those pages, where the light homes weigh about 6 KB in all (esbuild 0.25.12, measured 2026-11-16). travelStripModes.tsx pulls in the five search forms, and the booking-flow freeze pins it. So the four plans\' names and audiences, the compare link\'s words and path, the record\'s two labels with CODE_URL, and the six travel labels are typed once more, in LandingHeader.tsx. homeMenu01 holds each copy equal to its home, through the home\'s export where it has one, and the travel labels by their keys in the strip\'s code.',
  g: 'ONE WORD IS NEW: "Look up your booking →", the travel column\'s foot link, to /booking/manage. The words and the path are typed once, in LandingHeader.tsx. The guest law\'s check that LandingHeader.tsx never links /booking/manage (scripts/assert-tool-registry.ts:10382) is re-said in place to hold exactly this one link. The lookup box stays the door, mounted where it is. The guest proof\'s seed guest01-z4 plants a second link, and guest01:334 is re-said to match.',
  h: 'HIS NEWER CHOICE SUPERSEDES TWO OLDER RULINGS. GUEST-01\'s door ruling (Alex, 17:04, as the law quotes it) is re-said as ruling g says. HERO-CREST-01\'s "remove github, the icon is enough, we dont need it 2x" took the bar\'s own GitHub link; now the About Us column draws the footer\'s code link again, in a new tab. Both quotes stay where they stand, and each place that holds them is re-said beside them, dated.',
  i: 'THE MENU\'S RULES FOLLOW THE BAR\'S OWN at the foot of src/app/globals.css: from 1024px to 1279px they override some of its values, at the same specificity. Every class takes the house prefix, and the mono is var(--font-mono), as in the port\'s second difference. The note that nothing may follow the HERO-CREST-01 block is re-said in place. heroCrest01 T3\'s line that nothing follows the port is re-said: this block follows it, and homeMenu01 holds the block line for line. No token is added: the five it reads are in :root already (the README\'s table).',
  j: 'NOTES THE MENU MAKES FALSE ARE RE-SAID WHERE THEY STAND, dated. That covers every sentence that says the bar\'s names land on sections, that the bar reads MODULES_ANCHOR or SERVICES_ANCHOR, that the phone menu repeats the bar\'s links, or that the bar links neither GitHub nor /booking/manage. MODULES_ANCHOR stays, with no reader under src; heroCrest01 T10 still holds it equal to the how-to\'s id. Apart from BAR_PRICING\'s (ruling d), a line that a test or a law cites by its number stays on that number, and Landing.tsx keeps its 815 lines.',
  k: 'OTHER BRIEFS\' CENSUSES STAND UNEDITED: homeTrim01\'s, homeTrim02\'s, homeTrim03\'s and homePages01\'s, and homeAbout02\'s and homePlans05\'s when they land. A new note goes beside their quotes, never inside one. The 2026-11-14 approvals are named by their times and their words are quoted nowhere new.',
  l: 'HOME-MENU-01 IS QUOTED WITH THESE TIMES: 2026-11-14 20:01 and 20:41 Manila for the boards, and 2026-11-16 00:52 Manila for the destinations. Every ruling above is quoted exactly as worded, and its wording keeps it out of every other census.',
  m: 'NOTHING BUT THE BAR CHANGES ON ANY PAGE: not the hero, the home page\'s sections, the footer, the pages the menu opens, or the lookup box. Their files change only where ruling j re-says a note.',
} as const;
/** His answer, 2026-11-16 00:52 Manila, choosing each item's destination from the README's table. */
const ANSWER = 'Yes, use these (Recommended)';
/** His leave, 2026-11-16 13:28 Manila, at the rebase onto HOME-PLANS-05 and HOME-PHONE-01: to re-say in place, dated, the two assertions of theirs this
 * change makes false, each saying what it held until then, and any other sentence of theirs the menu makes false the same way, touching nothing
 * else of theirs. */
const LEAVE = 'Yes, re-say in place (Recommended)';
/** The brief's stamp, as every quote of it here and in the tree stands under. */
const STAMP = 'HOME-MENU-01 (Alex: the boards, 2026-11-14 20:01 and, corrected, 20:41 Manila; the destinations, 2026-11-16 00:52 Manila; built 2026-11-16)';

// ── T1 · THE HANDOFF ─────────────────────────────────────────────────────────

/** The two files as handed over (home-menu-01-handoff.zip): bytes and sha256 of each, as the brief gives them. */
const HANDOFF: ReadonlyArray<readonly [file: string, bytes: number, sha: string]> = [
  [README, 13295, '0ad3cdc5881b6cc9a87f49298a15eaf581dcc555927669abe83778c6e4e617d2'],
  [REFERENCE, 42849, '183456e38a004e9fdc4bfdb2573382ceba47ae1a27a563edd894b72945d9668f'],
];
/** A page's body, its script left out, with each of its bars stood in for by one token. */
const bodyBesideBars = (html: string): string => html.slice(html.indexOf('<body>'), html.indexOf('<script>') > -1 ? html.indexOf('<script>') : html.indexOf('</body>')).replace(/<header class="bar[^"]*">[\s\S]*?<\/header>/g, '<header/>');

test('T1 the handoff is in the tree — the README and the reference, byte for byte (sha256) and by size, the folder holds the two; the reference\'s first stylesheet is design-refs/hero-crest-01\'s, byte for byte, and so is everything on its page but the two bars', () => {
  for (const [file, bytes, sha] of HANDOFF) {
    assert.equal(size(file), bytes, `${file}: ${bytes} bytes, as the brief gives it`);
    assert.equal(sha256(whole(file)), sha, `${file}: byte for byte (sha256), as the brief gives it`);
  }
  assert.deepEqual(readdirSync(resolve(ROOT, FOLDER)).sort(), ['Menu-Reference.html', 'README.md'], 'the folder holds the two files and nothing else');
  const [first, second, ...more] = stylesOf(whole(REFERENCE));
  assert.equal(more.length, 0, 'the reference has two stylesheets');
  const hero = stylesOf(whole(HERO_REFERENCE));
  assert.equal(hero.length, 1, 'hero-crest-01\'s has one');
  assert.equal(first, hero[0], 'the first stylesheet is design-refs/hero-crest-01\'s, byte for byte — on main already, as its port');
  assert.ok(second.includes('HOME-MENU-01 · NEW WITH THIS CHANGE: the top bar\'s menu. The only rules to port.'), 'the second is what this change adds');
  assert.equal(bodyBesideBars(whole(REFERENCE)), bodyBesideBars(whole(HERO_REFERENCE)), 'everything on the page but the two bars is hero-crest-01\'s, byte for byte');
  assert.equal(referenceBars().length, 2, 'two bars: the glass one over the hero, the filled one on the plain page');
});

// HERO-CASTLE-01 (2026-12-27): T2, the menu's block of the old port held to this reference's second stylesheet, declaration by declaration, with its five tokens and nothing after it — replaced by the castle hero; heroCastle01 C3 holds what stands now

// HERO-CASTLE-01 (2026-12-27): T3, the bar's view held to this reference's two bars as its script painted them, glass or filled, with the one panel open from each name — replaced by the castle hero; heroCastle01 C5 holds what stands now

// ── T4 · THE WORDS AND THE DESTINATIONS ──────────────────────────────────────

/** The six travel labels, by their keys, as the strip's code types them (src/components/trips/travelStripModes.tsx — frozen by the booking flow). */
const stripLabel = (key: string): string => {
  const labels = [...new Set([...code(STRIP).matchAll(new RegExp(`\\{ key: '${key}', label: '([^']+)'`, 'g'))].map((m) => m[1]))];
  assert.equal(labels.length, 1, `the strip types one label for ${key}`);
  return labels[0];
};

test('T4 BAR_MENU, every word and destination: the four names, Our Story, the anchors, the pages\' paths, the 14 steps\' path and the services read from their light homes; the plans, the compare link, the record\'s two labels with CODE_URL and the six travel labels copied once and held equal to theirs; the one new word typed once', () => {
  const [fs, ps, tm, about] = BAR_MENU;
  assert.deepEqual(BAR_MENU.map((c) => c.key), ['fs', 'ps', 'tm', 'about'], 'four columns, in the reference\'s order');
  // ruling e: read where the home is light
  assert.deepEqual(BAR_MENU.map((c) => c.name), [PLAN_PILLAR.heading, BUILD_PILLAR.heading, EXPLORE_PILLAR.heading, ABOUT_US_HEADING], 'the four names: the pillars\' headings and About Us');
  assert.deepEqual(fs.links.map((l) => l.href), Array(4).fill(FINANCIAL_SOFTWARE_PATH), 'the four plans open /financial-software');
  assert.deepEqual(ps.links.map((l) => [l.label, l.href, l.kind]), SERVICES.map((s) => [s.title, proposalFormHref(s.need), s.kind]), 'each service: its title, the form with it picked, its kind');
  assert.deepEqual(ps.links.map((l) => l.kind), [SERVICE_KINDS.project, SERVICE_KINDS.monthly, SERVICE_KINDS.project, SERVICE_KINDS.project, SERVICE_KINDS.monthly, null], 'Project or Monthly; Something else has none');
  assert.deepEqual(tm.links.map((l) => l.href), [`/#${EVENTS_ANCHOR}`, ...Array(5).fill(`/#${DEMO_ANCHOR}`)], 'Events to /#events, the five tabs to /#demo');
  assert.deepEqual(about.links.map((l) => [l.label, l.href]), [[ABOUT_US_HEADING, ABOUT_PATH], [OUR_STORY_HEADING, `/#${MY_TRIP_ANCHOR}`], [FOOTER_RECORD_LINKS[0].label, PIPELINE_PATH], [BAR_PRICING.label, BAR_PRICING.href], [FOOTER_RECORD_LINKS[1].label, CODE_URL]], 'About Us, Our Story, the 14 steps, Pricing, the code');
  assert.equal(FOOTER_RECORD_LINKS[0].href, PIPELINE_PATH, 'the record\'s first link is the 14 steps\' path, as the menu\'s is');
  assert.deepEqual(BAR_MENU.flatMap((c) => c.links).filter((l) => l.newTab).map((l) => l.href), [CODE_URL], 'one link leaves the site, in a new tab: the code');
  // ruling f: copied once, and held equal to the home, through the home's export where it has one
  assert.deepEqual(fs.links.map((l) => [l.label, l.audience]), PLANS.map((p) => [p.name, p.audience]), 'the four plans\' names and audiences are PLANS\'');
  assert.deepEqual(fs.more, { label: COMPARE_PLANS_WORDS, href: COMPARE_PLANS_PATH }, 'the compare link is the how-to\'s');
  assert.deepEqual([about.links[2].label, about.links[4].label, about.links[4].href], [FOOTER_RECORD_LINKS[0].label, FOOTER_RECORD_LINKS[1].label, CODE_URL], 'the record\'s two labels and CODE_URL');
  assert.deepEqual(tm.links.map((l) => l.label), ['events', 'flights', 'hotels', 'transit', 'activities', 'visa'].map(stripLabel), 'the six travel labels are the strip\'s, by their keys');
  // ruling g: the one new word, its path beside it, typed once
  assert.deepEqual(tm.more, { label: 'Look up your booking →', href: '/booking/manage' }, 'the travel column\'s foot link');
  assert.deepEqual([ps.more, about.more], [null, null], 'the other two columns have none');
  const header = code(HEADER);
  for (const word of ['Personal', 'Personal + Business', 'Personal + Trading', 'Personal + Business + Trading', 'For students, creators and nomads.', 'For founders, freelancers and small business owners.', 'For traders running their own money.', 'For founder-traders.', 'Compare all four plans →', '/pricing', 'Events', 'Flights', 'Hotels', 'Getting around', 'Things to do', 'Visa', 'How It All Connects: The 14 Steps', 'Built in Public: The Code', CODE_URL, 'Look up your booking →', '/booking/manage', '/how-pricing-works']) {
    assert.equal(count(header, `'${word}'`), 1, `"${word}" is typed once in the bar`);
  }
  for (const name of new Set(['Financial Software', 'Professional Services', 'Travel Marketplace', 'About Us', 'Our Story', ...SERVICES.map((s) => s.title), ...Object.values(SERVICE_KINDS), '/financial-software', '/about', '/how-it-works', '/work-with-me'])) assert.ok(!header.includes(name), `"${name}" is read from its home, not typed in the bar`);
  assert.equal((header.match(/\bBAR_LOOKUP\b/g) ?? []).length, 2, 'BAR_LOOKUP is named twice — its declaration and the travel column\'s foot link: nothing else draws it (ruling g)');
  // ruling d: a destination on the site is a next/link Link, the code's a plain anchor in a new tab. next/link draws an anchor's markup, so the render
  // cannot hold this; the code does: two plain anchors, the code's (the panel's and the list's), and eleven Links — the mark, Pricing and Log in in the
  // bar; the panel's three kinds of link and its foot link; the list's link and its foot link; Pricing and Log in in the phone menu
  // HERO-CASTLE-01 (2026-12-27): the two counts stand as they were, with a name's own list where the panel stood — the code's link is drawn in the About Us list and in the phone menu's, and the three kinds of Link and the foot link are a list's.
  const anchors = header.match(/<a\b[^>]*>/g) ?? [];
  assert.equal(anchors.length, 2, 'two plain anchors in the bar');
  for (const a of anchors) assert.ok(a.includes('href={link.href} target="_blank" rel="noopener noreferrer"'), `${a}: the code's link, in a new tab`);
  assert.equal(count(header, '<Link '), 11, 'and eleven next/link Links');
  // Pricing's word is drawn from BAR_PRICING wherever the bar draws it, never typed as text (the markup is the same either way, so the code holds it)
  assert.equal(count(header, '{BAR_PRICING.label}'), 2, 'the bar\'s Pricing and the phone menu\'s draw BAR_PRICING.label');
  assert.doesNotMatch(header, />\s*Pricing\s*</, 'and no Pricing typed as JSX text');
  assert.doesNotMatch(header, /#(modules|services|demo|events|my-trip|stop-0)\b/, 'no section id typed: the menu builds its fragments from the anchors');
  assert.doesNotMatch(header, /from '@\/lib\/(offer\/plans|howTo|footerWords)'|from '@\/components\/trips\/travelStripModes'/, 'and no heavy home is imported (ruling f)');
});

// ── T5 · THE GRAPH ───────────────────────────────────────────────────────────

/** The bar's import closure — homePages01.test.ts's reader, shared with it in ./importReader.ts (TypeScript's own parser reads each file's imports:
 * declarations wherever they stand, import(), require(), re-exports; a module named by anything but a literal is returned as such and refused by
 * the closed list below). Until the review of HOME-MENU-01 (2026-11-16) this test read imports with a pattern of its own, and then with a copy. */
const graphOf = (entry: string): { files: string[]; packages: string[] } => closureOf([entry]);

test('T5 the bar\'s import graph, listed: eight modules under src and two packages — the light homes it reads, and none of the heavy ones (rulings e and f)', () => {
  const { files, packages } = graphOf(HEADER);
  assert.deepEqual(files, [
    'src/components/landing/LandingHeader.tsx',
    'src/components/landing/pipelineWords.ts',
    'src/lib/brandLockup.ts',
    'src/lib/homeActWords.ts',
    'src/lib/homeAnchors.ts',
    'src/lib/homePages.ts',
    'src/lib/proposalNeeds.ts',
    'src/lib/stopZeroWords.ts',
  ], 'the bar reaches these eight modules and nothing else — five until HOME-MENU-01 (2026-11-16): the three it adds are homePages.ts, pipelineWords.ts and proposalNeeds.ts, each a pure leaf');
  assert.deepEqual(packages, ['next/link', 'react'], 'and two packages');
  for (const heavy of ['src/lib/offer/plans.ts', 'src/lib/howTo.ts', 'src/lib/footerWords.ts', 'src/components/trips/travelStripModes.tsx', 'src/lib/toolRegistry.ts', 'src/lib/offer.ts', 'src/lib/experiences.ts']) assert.ok(!files.includes(heavy), `${heavy} stays out of the bar`);
});

// HERO-CASTLE-01 (2026-12-27): T6, the panel's state: any of the four names opening the one panel, all four saying it was open, the name pressed last closing it, and the one effect run against the panel's id — replaced by the castle hero; heroCastle01 C6 holds what stands now

// ── T7 · THE RULINGS ─────────────────────────────────────────────────────────

test('T7 each ruling is quoted, exact, where it is built, under the brief\'s stamp; the notes the menu made false are re-said in place, dated; no cited line moved; in every source file of the change a quote that follows a sentence of his for twelve characters is his words from there, and each file\'s count of his quotes is held', () => {
  const quoted = (file: string, words: string): boolean => prose(file).includes(`"${flat(words)}"`);
  // where each is built: in the bar — the names, the rows, the state, the list, the light homes, the copies, the new word, the code's link,
  // the notes and nothing else changing; in globals.css the block; in this file, HOME-MENU-01 (Alex: the boards, 2026-11-14 20:01 and,
  // corrected, 20:41 Manila; the destinations, 2026-11-16 00:52 Manila; built 2026-11-16), ruling k: "OTHER BRIEFS' CENSUSES STAND UNEDITED: homeTrim01's, homeTrim02's, homeTrim03's and homePages01's, and homeAbout02's and homePlans05's when they land. A new note goes beside their quotes, never inside one. The 2026-11-14 approvals are named by their times and their words are quoted nowhere new."
  // and ruling l: "HOME-MENU-01 IS QUOTED WITH THESE TIMES: 2026-11-14 20:01 and 20:41 Manila for the boards, and 2026-11-16 00:52 Manila for the destinations. Every ruling above is quoted exactly as worded, and its wording keeps it out of every other census."
  const BUILT: ReadonlyArray<readonly [file: string, words: readonly string[]]> = [
    [HEADER, [RULING.a, RULING.b, RULING.c, RULING.d, RULING.e, RULING.f, RULING.g, RULING.h, RULING.j, RULING.m, ANSWER]],
    [GLOBALS, [RULING.i]],
    [THIS, [RULING.k, RULING.l, ANSWER]],
  ];
  for (const [file, words] of BUILT) {
    const said = prose(file);
    assert.ok(said.includes(STAMP), `${file} names the brief, its times and the build's day`);
    for (const w of words) {
      assert.ok(quoted(file, w), `${file} quotes "${w.slice(0, 40)}…", exact`);
      const at = said.indexOf(`"${flat(w)}"`);
      const under = said.slice(said.lastIndexOf('HOME-MENU-01', at), at);
      assert.ok(under.includes('2026-11-14 20:01') && under.includes('2026-11-16 00:52') && under.includes('built 2026-11-16'), `${file}: "${w.slice(0, 30)}…" stands under the brief's stamp`);
    }
  }
  // the law and the seeds cite rulings d, g and h by their letters, beside the words they re-say
  assert.match(prose(LAW), /HOME-MENU-01 \(2026-11-16\), rulings g and h: still the door; the header links it exactly once since then/, 'the law, beside the 17:04 door');
  assert.match(code(LAW), /why: 'LandingHeader\.tsx:\d+ \(HOME-MENU-01, 2026-11-16: was :90; FOOTER-02, 2026-11-12: was :89; HERO-CREST-01, 2026-11-11: was :52 — BAR_PRICING, drawn in the bar, in its phone menu and in the About Us column of its menu, in the panel and in the list\)/, 'GUEST_ROUTES re-cites BAR_PRICING, newest first (ruling d)');
  // ruling j: the notes that went false, re-said in place and dated — each re-said phrase stands, and main's sentence is gone where it differs
  const RESAID: ReadonlyArray<readonly [file: string, now: RegExp, gone: RegExp | null]> = [
    [HEADER, /Log in \(HOME-MENU-01, 2026-11-16: the three names with a caret each, then About Us with its own, first in the account group, before Pricing/, /Travel Marketplace · Pricing · Log in\. Its/],
    [HEADER, /ported to the foot of src\/app\/globals\.css \(and, since HOME-MENU-01, 2026-11-16, design-refs\/home-menu-01's second stylesheet after them: the menu's\)/, null],
    [HEADER, /THE THREE LINKS were the home page's three pillars until HOME-MENU-01 \(2026-11-16\)/, /THE THREE LINKS are the home page's three pillars/],
    [HEADER, /UNDER 1024px the bar's row folds into a menu behind one 44px button — the menu repeated the three links, Pricing and Log in until HOME-MENU-01 \(2026-11-16\); since then its first four rows are the four names/, /UNDER 1024px the links fold into a menu behind one 44px button\. Open or closed is React state/],
    [HEADER, /No pillar name and no id is typed here \(the menu's other words are BAR_MENU's, below, the heavy homes' copied once: ruling f\)\. Its links are absolute/, /No name and no id is typed here/],
    [HEADER, /The bar's own link to the code was "GitHub ↗" until HERO-CREST-01 \(2026-11-11\) took it out, by his words the note above quotes; from then until HOME-MENU-01 \(2026-11-16\) the bar linked no code/, null],
    [HEADER, /HOME-MENU-01 \(2026-11-16\), his newer choice, beside it: the menu's About Us column draws the footer's code link again/, null],
    [HEADER, /Until then this place held BAR_PRODUCT_LINKS/, /HERO-CREST-01: the bar's three product links — the home page's three pillars\. Each is its pillar's heading/],
    [HEADER, /HOME-MENU-01 \(2026-11-16\): five more fixed ids, for the same reason/, null],
    [HEADER, /THE OPEN MENU — under 1024px, a dark glass panel under the bar: the four names as rows/, /THE OPEN MENU — the README's first proposal/],
    [LANDING, /as its third product link, BAR_PRODUCT_LINKS — until HOME-MENU-01, 2026-11-16: since then from its menu's Travel Marketplace column/, /as its third product link, BAR_PRODUCT_LINKS\), but an/],
    [LANDING, /left the bar by his rulings of the same day \(LandingHeader\.tsx; HOME-MENU-01, 2026-11-16: the code's link came back, in the bar's menu's About Us column, in a new tab\)/, /left the bar by his rulings of the same day \(LandingHeader\.tsx\);/],
    [ANCHORS, /SERVICES_ANCHOR the bar's and its section's \(HOME-MENU-01, 2026-11-16: since then MODULES_ANCHOR is read by nothing under src but this file/, null],
    [ANCHORS, /linked the three pillars — \/#modules, \/#services, \/#demo — from every page that mounts it until HOME-MENU-01 \(2026-11-16: since then its names open the menu, and the menu's links read EVENTS_ANCHOR, DEMO_ANCHOR and MY_TRIP_ANCHOR here\), and it may not retype an id/, /links the three pillars — \/#modules, \/#services, \/#demo — from every page that mounts it, and may not retype an id/],
    [ANCHORS, /the bar alone reads it now; HOME-MENU-01, 2026-11-16: nothing under src reads it now but this file/, /the bar alone reads it now\)\./],
    [ANCHORS, /WHAT THE BAR PAYS FOR READING IT HERE \(its anchors since HOME-MENU-01, 2026-11-16/, /WHAT THE BAR PAYS FOR READING IT HERE:/],
    [FOOTER_WORDS, /every section keeps its id\. HOME-MENU-01 \(2026-11-16\): the bar read the first two until then/, null],
    [FOOTER_WORDS, /the bar still does \(until HOME-MENU-01, 2026-11-16: its names open the menu now/, /the bar still does\.(?! \()/],
    [FOOTER_WORDS, /it left the top bar\. HOME-MENU-01 \(2026-11-16\): the bar's menu opens it again, in a new tab/, null],
    [PIPELINE_WORDS, /nothing reads them anywhere else \(HOME-MENU-01, 2026-11-16: but the top bar's menu, which links PIPELINE_PATH/, /nothing reads them anywhere else:/],
    [PIPELINE_WORDS, /HOME-MENU-01 \(2026-11-16\): and the top bar's menu \(LandingHeader\.tsx\);/, null],
    [SERVICES_SECTION, /Professional Services lands on \(until HOME-MENU-01, 2026-11-16: the bar's Professional Services opens its menu now/, /Professional Services lands on\. \(HOME-PAGES-01/],
    [HOW_TO, /bar's first link land on \(the top bar's first link until HOME-MENU-01, 2026-11-16: its first name opens the menu now, and lands nowhere\)/, /bar's first link land on\. \(HOME-PAGES-01/],
    [GLOBALS, /nothing may follow the hero's block \(but HOME-MENU-01's, 2026-11-16: the menu's rules follow the bar's own\), the/, /nothing may follow the hero's block, the/],
    [GLOBALS, /and nothing may follow the hero's \(but HOME-MENU-01's, 2026-11-16: the menu's rules follow the bar's own\)\. \(The brief, written/, /and nothing may follow the hero's\. \(The brief, written/],
    [GLOBALS, /because nothing may follow the hero's \(but HOME-MENU-01's, 2026-11-16: the menu's rules follow the bar's own\) and the Financial Software port/, /because nothing may follow the hero's and the Financial Software port/],
    [GLOBALS, /which stays last \(HOME-MENU-01, 2026-11-16: but for the menu's block, which follows it\):/, /which stays last: the Financial Software section's port/],
    [GLOBALS, /NOTHING FOLLOWS THIS BLOCK BUT THE MENU'S, AND NOTHING ABOVE IT NAMES ITS CLASSES \(HOME-MENU-01, 2026-11-16, its ruling i/, /NOTHING FOLLOWS THIS BLOCK, AND NOTHING ABOVE IT NAMES ITS CLASSES: a rule/],
    // HERO-CASTLE-01 (2026-12-27): globals.css, the open phone menu's inline note among the old block's rules, which HOME-MENU-01 re-said — it left with those rules, replaced by the castle hero; heroCastle01 C3 holds the port that stands now
    [GLOBALS, /the open menu's panel is hero-well at 86%, typed as the reference types it; HOME-MENU-01, 2026-11-16: and the top bar's menu's panel, \.ts-mega__panel, is hero-well at 95%/, null],
    [LAW, /LandingHeader carries no link to it\. \(HOME-MENU-01, 2026-11-16, its rulings g and h, beside the 17:04 ruling/, null],
    [LAW, /never a header link\. \(HOME-MENU-01, 2026-11-16, rulings g and h: it is still the door/, null],
    [SEEDS, /HOME-MENU-01, 2026-11-16: since then a second header link, typed or drawn from BAR_LOOKUP again, or the header's one link with other words or in another column/, null],
    [SEEDS, /The door \(Alex's ruling 17:04\): the lookup under the home page's booking section\. HOME-MENU-01 \(2026-11-16\), ruling h, beside it/, null],
    [tests('heroCrest01'), /nothing follows it in the file but the menu's block \(HOME-MENU-01, 2026-11-16/, /nothing follows it in the file and nothing above/],
    [tests('heroCrest01'), /T10 #modules has one home — MODULES_ANCHOR, read by the bar until HOME-MENU-01 \(2026-11-16\) and by nothing under src since/, /MODULES_ANCHOR, read by the bar \(and by the footer/],
    [tests('homePages01'), /HOME-MENU-01 \(2026-11-16\) adds one more reader: the top bar \(LandingHeader\.tsx\)/, null],
    [tests('homePages01'), /they land where they did \(until HOME-MENU-01, 2026-11-16, rulings d and e/, null],
    [tests('footer01'), /it left the top bar \(until HOME-MENU-01, 2026-11-16: the bar's menu opens it again, in a new tab/, null],
    [tests('footer01'), /the top bar's first link \(until HOME-MENU-01, 2026-11-16: its names open its menu now\) and the checkout's cancel link still land on it/, null],
    [tests('footer02'), /stays last \(but for the menu's block after it, since HOME-MENU-01, 2026-11-16\)/, null],
    [tests('howTo01'), /and the top bar's first link, until HOME-MENU-01, 2026-11-16: its first name opens the menu now/, /\/modules and the top bar's first link land on it/],
    [tests('guest01'), /the door still \(HOME-MENU-01, 2026-11-16, ruling h, beside it: the header carries one link to \/booking\/manage since then/, null],
    [tests('guest01'), /HOME-MENU-01 \(2026-11-16\), rulings g and h: line 334, above, re-said — the header links \/booking\/manage exactly once/, null],
    [tests('heroCrest01'), /ported to the foot of src\/app\/globals\.css \(and the bar's menu, since HOME-MENU-01, 2026-11-16, by design-refs\/home-menu-01's second stylesheet after it/, null],
    [tests('heroCrest01'), /HOME-MENU-01 \(2026-11-16\), ruling h, beside the quote below: it took the bar's own GitHub link, which stays gone/, null],
    [tests('homeServices01'), /\.ts-menu:not\(\[hidden\]\), HERO-CREST-01; and its lists', \.ts-menu__sub:not\(\[hidden\]\), since HOME-MENU-01, 2026-11-16/, null],
    // at the rebase onto HOME-PLANS-05 and HOME-PHONE-01 (2026-11-16): what the menu made false that the first round left, or that those briefs said
    // anew — the Financial Software port's seat, its page's door and the leaf's NEVER TYPED (HOME-PLANS-05's files: Alex's leave, 13:28 Manila), and
    // three notes in tests this change had re-said already
    [GLOBALS, /It stands here, above the hero's block, because nothing may follow that one \(but HOME-MENU-01's, 2026-11-16: the menu's rules follow the bar's own\); it names none of the hero's classes/, null],
    [FS_PAGE, /which opens the map's grid in place \(and, since HOME-MENU-01, 2026-11-16, the four plans in the top bar's menu, each a link here: BAR_MENU, in src\/components\/landing\/LandingHeader\.tsx — from HOME-PLANS-05 until then the footer's column was its one door\)/, null],
    [LEAF, /a plan's name or its audience line — read from PLANS \(src\/lib\/offer\/plans\.ts; HOME-MENU-01, 2026-11-16: but for the top bar's menu, which types the four plans' names and audiences once more, in src\/components\/landing\/LandingHeader\.tsx, held equal to PLANS by homeMenu01 — never typed anywhere until then\)/, null],
    [tests('footer02'), /T6 the words — every word from its home, and none typed twice in the footer's own files \(HOME-MENU-01, 2026-11-16: the bar types the record's two labels and the code's URL once more, among its menu's copies, which homeMenu01 holds equal — none typed twice in all of src until then\)/, /and none typed twice: the columns' from footerWords\.ts/],
    [tests('footer02'), /THE COLUMNS' WORDS — typed once, in footerWords\.ts; the footer types none of them \(HOME-MENU-01, 2026-11-16: the bar types two of them once more, the record's two labels/, null],
    [tests('heroCrest01'), /The port: everything in globals\.css from the hero's first rule to the end of the file \(HOME-MENU-01, 2026-11-16: and so the menu's block with it, which follows the port to the end of the file and which T3 sets apart/, null],
    // and the rebase's completeness critic: lists of a page's doors and a leaf's readers that the menu lengthens, which the first round left
    [SERVICES_LEAF, /read them \(HOME-MENU-01, 2026-11-16: and the top bar's menu, src\/components\/landing\/LandingHeader\.tsx — its Professional Services column, each service's title and kind, to proposalFormHref; those four alone until then\)/, null],
    [LEAF, /TYPED HERE, ONCE: the section's words \(HOME-MENU-01, 2026-11-16: but the compare link's, which the top bar's menu types once more, in src\/components\/landing\/LandingHeader\.tsx, held equal to COMPARE_PLANS_WORDS by homeMenu01 — once, here, until then\)/, null],
    [ABOUT_PAGE, /Since HOME-MENU-01 \(2026-11-16\) the About Us column of the top bar's menu opens it too, on every page that mounts the bar \(BAR_MENU, in src\/components\/landing\/LandingHeader\.tsx\) — the footer's link and the band's button alone until then\./, null],
    [STEPS_PAGE, /the footer's THE RECORD links here too\. HOME-MENU-01 \(2026-11-16\): and the top bar's menu, from its About Us column, by PIPELINE_PATH \(BAR_MENU, in src\/components\/landing\/LandingHeader\.tsx\)\./, null],
    [PAGES_LEAF, /Stop 0 \| Los Angeles\. \(HOME-MENU-01, 2026-11-16: and the top bar's menu reads two of the paths, FINANCIAL_SOFTWARE_PATH for its four plans and ABOUT_PATH for About Us, in src\/components\/landing\/LandingHeader\.tsx — the footer's words alone read them until then\.\)/, null],
    [FOOTER_WORDS, /and the footer is each one's door \(HOME-MENU-01, 2026-11-16: and, for \/financial-software and \/about, the top bar's menu too — the footer alone until then\)\. The brief's step 4/, null],
  ];
  for (const [file, now, gone] of RESAID) {
    assert.match(prose(file), now, `${file}: its note re-said, dated`);
    if (gone) assert.doesNotMatch(prose(file), gone, `${file}: and main's sentence is gone`);
  }
  // THE WORDS THIS CHANGE WROTE. Every run of comment lines HOME-MENU-01 added or re-said in the files it touched stands exactly as written: read as
  // prose (the reader law's comments, flattened; DESIGN.md as text), found by its first words — and which occurrence of them — and held by its length
  // and sha256. A note made false, undated or misquoted fails here by name, with its words as they now stand; a later brief that re-says one of these
  // lines re-hashes it here, beside a dated note. (From the review of HOME-MENU-01, 2026-11-16, whose hunters changed words inside these notes that no
  // phrase above reached: a count, a column, a ruling's letter, a date.)
  // Rebased onto main at 5e789e1 (HOME-PLANS-05 and HOME-PHONE-01, landed 2026-11-16), four runs are held anew, as the merge leaves them: in
  // homePages01, the T8 entry and the note on who reads the leaf, lines those briefs re-said too, which carry their words beside this change's; in
  // footer02, the T3 note on the port's seat, and the note under it, whose neighbours they re-said. The other eighty-one stand as written. And six
  // runs join them, the notes the rebase's sweep found the menu makes false: the Financial Software port's seat in globals.css, its page's door,
  // the leaf's NEVER TYPED (src/app/financial-software/page.tsx and src/lib/howTo.ts join the table's files), footer02's T6 entry and its note on
  // the columns' words, and heroCrest01's port helper. Then six more, which its completeness critic found the first round had left: the services'
  // leaf's readers, the leaf's TYPED HERE, ONCE, the doors of /about and /how-it-works, the pages' leaf's readers and the footer's words' door
  // (src/lib/proposalNeeds.ts, src/lib/homePages.ts, src/app/about/page.tsx and src/app/how-it-works/page.tsx join the table's files).
  const WRITTEN: ReadonlyArray<readonly [file: string, opens: string, nth: number, length: number, before: number, after: number, sha: string]> = [
    ["src/components/landing/LandingHeader.tsx", "mark and the wordmark · Financial Software | Pro", 0, 304, 16, 16, 'd6ecfcfbb85acf567e2b1c9255eb697e9afa78df581017f20282d005a4adfd31'],
    ["src/components/landing/LandingHeader.tsx", "reference's own, ported to the foot of src/app/g", 0, 199, 16, 16, '709d3094b6f4c6ae2224193c8af57a34ce38b384e9d9a8f75838226057f6d480'],
    ["src/components/landing/LandingHeader.tsx", "· THE THREE LINKS were the home page's three pil", 0, 759, 16, 16, '8ebbbcae517b43f32d7dc660f3e1ea5f6b30ab9603f16d0897c733ab93a1f6dc'],
    ["src/components/landing/LandingHeader.tsx", "· UNDER 1024px the bar's row folds into a menu b", 0, 462, 16, 16, 'f0655a8096609aed013ed49f464b2fe5ec80dbcb3e2788af83e88af1acf6bed8'],
    ["src/components/landing/LandingHeader.tsx", "signed-out cockpit tabs mount none: this link wa", 0, 312, 16, 16, 'aeac2ea0c16e7a2ec80044017bb13281ddc2d1b89008f5c25bca3b138895c9f7'],
    ["src/components/landing/LandingHeader.tsx", "Pricing keeps its page — /how-pricing-works (the", 0, 296, 16, 16, '09de29eb18b43d67d6371565e27879211199ad3a0e1d860c3995da1fb30a3eb5'],
    ["src/components/landing/LandingHeader.tsx", "THE COPIES. HOME-MENU-01 (Alex: the boards, 2026", 0, 1527, 16, 16, '5aaa02b386169c7ca64ca4a70770845f9b32c30d238a57dcc39fa71d0c416f13'],
    ["src/components/landing/LandingHeader.tsx", "The code, which leaves the site. HOME-MENU-01 (A", 0, 1545, 16, 16, '99e7d34298b120818b808a65782bd0baa9841b69f3364c41499d79ba66af6f89'],
    ["src/components/landing/LandingHeader.tsx", "The four columns' keys, in the reference's order", 0, 2142, 16, 16, '95f9af0f196b3cf23ca35217aa18625f9aeb6b1753e7a8b1f3b0f707047ae328'], // HERO-CASTLE-01 (2026-12-27): re-hashed — the note stands as written; this step's dated note follows it (12f664dc26c9… until then)
    ["src/components/landing/LandingHeader.tsx", "aria-controls and id; the fixed id gave none in ", 0, 282, 16, 16, 'cb25c00e91c5e12f4d000138583eb7ac3612780bce4ab751e4407d40137aea9b'], // HERO-CASTLE-01 (2026-12-27): re-hashed — the note stands as written; the panel's id's note, which followed it, left, and this step's dated note follows it (55605fd01614… until then)
    // HERO-CASTLE-01 (2026-12-27): LandingHeader.tsx, the note on the panel's one fixed id, BAR_MEGA_ID — it left with the id, replaced by the castle hero; heroCastle01 C5 holds the lists' ids that stand now
    // HERO-CASTLE-01 (2026-12-27): LandingHeader.tsx, the note on the bar's two props, glass and the login opener — it left with glass, replaced by the castle hero; heroCastle01 C7 holds the one prop that stands now
    ["src/components/landing/LandingHeader.tsx", "THE VIEW — the bar drawn from its state, pure, s", 0, 1936, 16, 16, 'ec2f4cc52ef910e19cf1e8ef0225f97fe714d6d7d56406b9d1b008c98b5fffe1'], // HERO-CASTLE-01 (2026-12-27): re-hashed — the note stands as written; this step's dated notes stand before it and after it (01d8629bb50f… until then)
    ["src/components/landing/LandingHeader.tsx", "closed, its two bars; open, the cross the 390 bo", 0, 71, 16, 16, '51bdb89889f319b8a9c93eae7c2f38228bb99eb19071484c835a596ecbe26d09'], // HERO-CASTLE-01 (2026-12-27): re-hashed — the note stands as written; the panel's note, which followed it, left, and the open menu's note follows it (9714593e9295… until then)
    // HERO-CASTLE-01 (2026-12-27): LandingHeader.tsx, the note on the panel, the four columns drawn from 1024px — it left with the panel, replaced by the castle hero; heroCastle01 C5 holds each name's own list, which stands now
    ["src/components/landing/LandingHeader.tsx", "THE BAR — its state, and the view drawn with it.", 0, 2015, 16, 0, '4aa44863fe008e6bcf50e4cffcc19f1d0c320dbfd659109e2e78525dd8d29e3e'], // HERO-CASTLE-01 (2026-12-27): re-hashed — the note stands as written; this step's dated note stands before it (b8fb2814369d… until then)
    ["src/app/globals.css", "without its token: the open menu's panel is hero", 0, 236, 16, 16, '8a07b7d07ba3b0eeb5626520251fb5f9f2ecd7c6fd0c6518dce7fb2751734c62'],
    ["src/app/globals.css", "above the chip strip's rules, the HOME-SERVICES-", 0, 198, 16, 16, '78152c1d578892a81cc051b35399190e0ed8a3b62e34ab608c2b27683b721086'],
    ["src/app/globals.css", "each of those ports runs from its own first rule", 0, 196, 16, 16, 'aae5d739d5ab1d1317be390ecf0f54d83289459ddeca51497f2d22a0daefc578'],
    ["src/app/globals.css", "section's block and the hero's, because nothing ", 0, 191, 16, 16, 'c19b78db731c76c82933f40daed651cd3845a5e4bfe3d9ca57ed2f00183d0dd1'],
    ["src/app/globals.css", "follow that one (but HOME-MENU-01's, 2026-11-16:", 0, 189, 16, 16, 'c8f15d07e18513e28f10f41265ff71a9348a5b271eac2233e42e5f69292142f1'],
    ["src/app/globals.css", "last (HOME-MENU-01, 2026-11-16: but for the menu", 0, 192, 16, 16, 'a5e7b134092f1034506eb5366ed3331bf0e741a910f306641dde5978a6eb8ad2'],
    ["src/app/globals.css", "NOTHING FOLLOWS THIS BLOCK BUT THE MENU'S, AND N", 0, 246, 16, 16, '287102f29bccca3144d02bdcaea526f17928930bb6cca356ffec613f541a7845'],
    ["src/app/globals.css", "file as the port, and fails on any of these (the", 0, 175, 16, 16, '00d6075bd26a6638461a237535b0858ade1b43d7b7ccd01f6b06edc11897aad5'],
    // HERO-CASTLE-01 (2026-12-27): globals.css, the open phone menu's inline note among the old block's rules — it left with those rules, replaced by the castle hero; heroCastle01 C3 holds the port that stands now
    ["src/app/globals.css", "── HOME-MENU-01 (Alex: the boards, 2026-11-14 20", 0, 2708, 16, 16, '3b38a5a86550fe58c6b2b2966f4819a4f06dd573c35d105048c32397ce434215'], // HERO-CASTLE-01 (2026-12-27): re-hashed — the note stands as written; the block's header, moved up whole between HERO-CREST-01's header and this step's — its run is the header alone, 2,708 characters with sixteen after it, where it ran 3,480 to the end of the file's comments with the notes among its rules, which left with the rules (53a139e326c9… until then)
    ["src/components/landing/Landing.tsx", "ACCOUNT\" left the bar by his rulings of the same", 0, 209, 16, 16, 'b50b8c1824d2ab050a91770b796eb1bc432bedaf88c24606d873c55645e1d2d9'],
    ["src/components/landing/Landing.tsx", "today (the nav's Live-demo link retired, Landing", 0, 369, 16, 16, '1cf79ebad0adb45a723ff7ddc1667eaa334d91086a234622d0933537fb7dc549'],
    ["scripts/assert-tool-registry.ts", "goes to /booking/manage. LandingHeader carries n", 0, 395, 16, 16, '29bd50000df068fbc399e27804567764b0a517c802259acc09989adedc861c28'],
    ["scripts/assert-tool-registry.ts", "THE DOOR (Alex's ruling 17:04): the lookup under", 0, 305, 16, 16, '7cd7a6a6b30dab025ae3a0a006b960ae89a420afc51842fec83f32d8fb6d2eea'],
    ["scripts/assert-tool-registry.ts", "HOME-FINISH-02 (Alex, 2026-11-10 20:56): NOTHING", 0, 664, 16, 16, '44a5c01eb4d4820ac0cfb1405a65094cb2a64a99e69c616b2e74c20614cfe333'],
    ["scripts/proofs/guest01.seeds.ts", "above the booking section, asking on load, or th", 0, 283, 16, 16, 'd6c1d44207325d27d28b1306c0ee6f71e7b593c43d528a1c447818746eb25f56'],
    ["scripts/proofs/guest01.seeds.ts", "The door (Alex's ruling 17:04): the lookup under", 0, 274, 16, 16, '1544b104f59ef1b8277088a79a16fb89b76843b922204e65501352e2e66aa1dd'],
    ["scripts/proofs/guest01.seeds.ts", "HOME-MENU-01 (2026-11-16), rulings g and h: the ", 0, 401, 16, 16, '4343626801cb27afb6312e4a97f2a2e7cadb53a7c419bd2eb79163364cbf1114'],
    ["scripts/proofs/guest01.seeds.ts", "HOME-MENU-01 (2026-11-16), ruling g: the one lin", 0, 643, 16, 16, '1387cd3a01d4ea28b25c47402cb62d15cc162e72fcb158d5cb0890ec910d7913'],
    ["src/lib/homeAnchors.ts", "/about — with no fragment), so MODULES_ANCHOR is", 0, 287, 16, 16, '75550f15dc39acebade2808f9dc0d5adf110e193244fdd3e1decba9db970752c'],
    ["src/lib/homeAnchors.ts", "The top bar (LandingHeader.tsx) linked the three", 0, 384, 16, 16, 'b75d871182945bb8ef9b6ffc2925f3a7019f1d930a26cf2cd35b44be9a6b28dd'],
    ["src/lib/homeAnchors.ts", "bar both read it, so it is typed once for both (", 0, 311, 16, 16, '99e8272f92602fd94a1d50ff9a7ff4003fc55ca6b0c197e0e731aa682cddef7f'],
    ["src/lib/homeAnchors.ts", "holds it; src/lib/__tests__/heroCrest01.test.ts ", 0, 448, 16, 16, '4b113471573c1d8ad2612208e76b550ee467cdc31d0db5a0f29687a4e5cc332e'],
    ["src/lib/footerWords.ts", "door (HOME-MENU-01, 2026-11-16: and, for /financ", 0, 242, 16, 16, 'ce75c5af498831f7c17059bc8423344bedf7d9c84fc86698232a0ae22c9c0429'],
    ["src/lib/footerWords.ts", "still land on the home page's sections), and eve", 0, 287, 16, 16, '7811fbc7641619db6542f6a9b78d2b19a90853c62496d1ef108b3b1df17a9f3b'],
    ["src/lib/footerWords.ts", "HOME-PAGES-01 (2026-11-14): the footer reads it ", 0, 238, 16, 16, '8d4f163746d3d20190f3fe4b2576249b566b59e6f140afa064664a9c9715e742'],
    ["src/lib/footerWords.ts", "The code, built in public — the same URL the her", 0, 461, 16, 16, '765c179b804eb207cb7a0dc6f5ae740d7adae45b400475097e201e0d3d877ca1'],
    ["src/components/landing/pipelineWords.ts", "outside the deck lives here, and nothing reads t", 0, 169, 16, 16, '54c5a72eac801227174b9c65fb927fb2a2442eb9e518988f282ca6273022009d'],
    ["src/components/landing/pipelineWords.ts", "FOOTER-01 (2026-11-09): the footer's THE RECORD ", 0, 156, 16, 16, 'ae4cbc54e314dc88f0becf1e799bceda015148c99d00fb875607320357bf8a19'],
    ["src/components/landing/ServicesSection.tsx", "on (until HOME-MENU-01, 2026-11-16: the bar's Pr", 0, 302, 16, 16, 'cdf380743a956b0126cf3a5bf53ae02e1e143c3aaddd4b2ae6327f0722232f45'],
    ["src/components/landing/HowToSection.tsx", "bar's first link land on (the top bar's first li", 0, 231, 16, 16, 'e70e868e72fe4456f4e5099197ccfec95bb7df70e2fc085740c7330cdb83a3a8'],
    ["src/lib/__tests__/heroCrest01.test.ts", "to the foot of src/app/globals.css (and the bar'", 0, 183, 16, 16, '0c15a162bf5ac798fd6c9113508037f569c07dc778f4aa4dfe19fd9baa1c43a9'],
    ["src/lib/__tests__/heroCrest01.test.ts", "named in globals.css; no hex in it; every variab", 0, 281, 16, 16, '3ee84a1493a24f455749fa4905061b233fdb3f57e4f5dc5991ac8d74369feae9'],
    ["src/lib/__tests__/heroCrest01.test.ts", "T5 the bar's words and links — the four names th", 0, 493, 16, 16, 'f7ea0a593dcf0f46f698c5ed37085b867ba43c2040e52a7b6cff4293a9e821a8'],
    ["src/lib/__tests__/heroCrest01.test.ts", "where a login opener is given, a link to '/' whe", 0, 277, 16, 16, '557221038e9a0ee5b430c86ba5ed9e7a507386d6f3f39c4fafde22ec00ef51b5'],
    ["src/lib/__tests__/heroCrest01.test.ts", "calls the login opener (HOME-MENU-01, 2026-11-16", 0, 200, 16, 16, '2a0875d81a4fcba383caec3e056484bbb3e1142897d18ee9afb02ae4e46824c8'],
    ["src/lib/__tests__/heroCrest01.test.ts", "T10 #modules has one home — MODULES_ANCHOR, read", 0, 254, 16, 16, '85cbb9442655c206dd659d5409d3704af4a00a48a0a28c9e7168f96a9dda3a51'],
    ["src/lib/__tests__/heroCrest01.test.ts", "HOME-MENU-01 (2026-11-16), ruling d: BAR_MENU wh", 0, 93, 16, 16, '2f4169ffe9a02635a2dd6b91eb83a2536c225783a97faac5c114b6161dbe2f4b'],
    ["src/lib/__tests__/heroCrest01.test.ts", "The port: everything in globals.css from the her", 0, 275, 16, 16, '88c97cc4195e1d7cb42891e1a70a927a473b9ac7709778dce320a6ca8e2cc603'], // HERO-CASTLE-01 (2026-12-27): re-hashed — the note stands as written; the next helper's note left with heroCrest01's T3, and this step's dated note follows it (0b2db9d5f322… until then)
    // HERO-CASTLE-01 (2026-12-27): heroCrest01.test.ts, the note in its T3 on the menu's block after the port — it left with that test block, replaced by the castle hero; heroCastle01 C3 holds what stands now
    ["src/lib/__tests__/heroCrest01.test.ts", "HOME-MENU-01 (2026-11-16), rulings a, d and e: t", 0, 519, 16, 16, 'ae21809e195e5759215ff6ae152953a8509e5ec1532bc7149d2adb75a128bbd0'],
    ["src/lib/__tests__/heroCrest01.test.ts", "HOME-MENU-01 (2026-11-16), beside the note above", 0, 394, 16, 16, 'd9a15ef1e09d54d5aace6fc47efcc0adb28d59ef7ce8cb518ba161cedab1aaf6'],
    ["src/lib/__tests__/heroCrest01.test.ts", "HOME-MENU-01 (2026-11-16): the menu builds its t", 0, 318, 16, 16, '302d0374d041d0b7dc06d4876ab2f8118194ed1d4cc546cb00e6e38e1c89615a'],
    ["src/lib/__tests__/heroCrest01.test.ts", "gone, by Alex's ruling — and (HOME-MENU-01, 2026", 0, 326, 16, 16, '4296f2687bcc1676eeee9d43a4562c3504bd746251245e9f42f961a6e79dff6a'], // HERO-CASTLE-01 (2026-12-27): re-hashed — the note stands as written; this step's dated note follows it (738b91b1d27c… until then)
    // HERO-CASTLE-01 (2026-12-27): heroCrest01.test.ts, the note in its T6 on the menu's 23 destinations in the closed markup — it left with that test block, replaced by the castle hero; heroCastle01 C5 holds what stands now
    // HERO-CASTLE-01 (2026-12-27): heroCrest01.test.ts, the note in its T6 on the pill's row and the panel after it — it left with that test block, replaced by the castle hero; heroCastle01 C5 holds what stands now
    // HERO-CASTLE-01 (2026-12-27): heroCrest01.test.ts, the note in its T6 on the closed phone menu's rows — it left with that test block, replaced by the castle hero; heroCastle01 C5 holds what stands now
    // HERO-CASTLE-01 (2026-12-27): heroCrest01.test.ts, the note in its T6 on the phone menu's rule after the last list — it left with that test block and the rule, replaced by the castle hero; heroCastle01 C5 holds what stands now
    ["src/lib/__tests__/heroCrest01.test.ts", "HOME-MENU-01 (2026-11-16), ruling c: the panel's", 0, 187, 16, 16, '2eb0ac397004c40717d7ab6e42bf28ec1aa47c98ef52f8ace1caf879bca70fcf'], // HERO-CASTLE-01 (2026-12-27): re-hashed — the note stands as written; this step's dated note follows it (908e355d376f… until then)
    ["src/lib/__tests__/heroCrest01.test.ts", "imports these four lines and nothing else'. HOME", 0, 558, 16, 16, '52b28cce9b4d9460ae439e8d9ed52a8a71712aa53539100c153db94b13aa6783'],
    ["src/lib/__tests__/heroCrest01.test.ts", "HOME-MENU-01 (2026-11-16), rulings a and b: the ", 0, 688, 16, 16, '44cb4e2780ed63b7564ed5819f0a743512be3ec1b224a47615688f27e1bf3936'], // HERO-CASTLE-01 (2026-12-27): re-hashed — the note stands as written; this step's dated note follows it (b5b1ec6ebfb0… until then)
    ["src/lib/__tests__/heroCrest01.test.ts", "HOME-MENU-01 (2026-11-16), ruling j, beside the ", 0, 638, 16, 16, '92d77bb29f9866b2c51f2607793338f31cb624568a94fbe144d8c48dfa5080f7'],
    ["src/lib/__tests__/heroCrest01.test.ts", "HOME-MENU-01 (2026-11-16), ruling h, beside the ", 0, 211, 16, 0, 'a5a62c2c4e9563dd518d282ef256e423e7965be6122a66e5668873b1732abff7'],
    ["src/lib/__tests__/homePages01.test.ts", "pages, Travel Marketplace on /#demo; drawn so; t", 0, 211, 16, 16, '422b33c33505bf8d3deec4c58fde42a850389a04fd543188dedb06d77437c635'],
    ["src/lib/__tests__/homePages01.test.ts", "T8 the home page — HOME-TRIM-01 (2026-11-15) cha", 0, 1005, 16, 16, '44abb3c42d53b0c1533e032d1d358ce77dc31b30ef0d4153001e9be0cc3f37ac'],
    ["src/lib/__tests__/homePages01.test.ts", "HOME-MENU-01 (2026-11-16): the import reader — s", 0, 232, 16, 16, 'd6a1671067c6972824cdc492e1d6d5e86fe8bcf910de77bb72f374240ec3dbda'],
    ["src/lib/__tests__/homePages01.test.ts", "HOME-MENU-01 (2026-11-16), ruling d: BAR_PRODUCT", 0, 83, 16, 16, '56a90e714ea6dfbf66df5c3e756bd29d80de7a9da50e44ba53704230866f65a9'],
    ["src/lib/__tests__/homePages01.test.ts", "the brief's \"NOT IN THIS PR\" names \"The top bar ", 0, 419, 16, 16, 'c3e2d764542866fd888328091c7c26f22341f5c71337a84cd1d8a32a64237b55'],
    ["src/lib/__tests__/homePages01.test.ts", "who reads the leaf: the footer's words, the thre", 0, 817, 16, 16, '2e90a0983d292e30a209e860aa7623bfce12d4571a379d835714e92e4f880dd3'],
    ["src/lib/__tests__/footer01.test.ts", "then; it left the top bar (until HOME-MENU-01, 2", 0, 291, 16, 16, 'eba933c3d207526949eb2c7220911e9c767f64713a9467875107bb3d735ae146'],
    ["src/lib/__tests__/footer01.test.ts", "HOME-MENU-01 (2026-11-16): the bar's one link to", 0, 69, 16, 16, 'f1a723259710b332d72e0abe7fd073ea918ba80c899ff6933ecd25c9fc23fb0b'],
    ["src/lib/__tests__/footer01.test.ts", "the top bar's first link (until HOME-MENU-01, 20", 0, 135, 16, 16, '5ac4a7c8076f7afc6125a6ed26152f846f36a8a1c6341ae046f5263a8ce07439'],
    ["src/lib/__tests__/footer01.test.ts", "HOME-MENU-01 (2026-11-16), ruling h, beside the ", 0, 415, 16, 16, '98e754db2e7af191010dedcc52c2742df94181b1633e22d3d3668afa8ec51141'],
    ["src/lib/__tests__/footer02.test.ts", "HERO-CREST-01's header, which stays last (but fo", 0, 198, 16, 16, '2b142f261197fccb869b8817308e7242fc1c95286847f01f121204533749c11c'],
    ["src/lib/__tests__/footer02.test.ts", "T6 the words — every word from its home, and non", 0, 347, 16, 16, '7eaddb81dc1f90c9f5fbaebf27778c1297fc0624daefacc2591225420f960569'],
    ["src/lib/__tests__/footer02.test.ts", "The port: globals.css from the footer's first ru", 0, 178, 16, 16, '36f3be4830659dc810395da55c6b18ab98fbd454d1bbc4fd2437d3591b7ecaf6'],
    ["src/lib/__tests__/footer02.test.ts", "but for the menu's block after it (HOME-MENU-01,", 0, 60, 16, 16, 'a06b01dc6f09c765ea5db4b1eea8e496aa2c121cb30cd1dab1ef44be14a0c31f'],
    ["src/lib/__tests__/footer02.test.ts", "THE COLUMNS' WORDS — typed once, in footerWords.", 0, 257, 16, 16, '5f744dddd4f50b71208ece894106ec3b8605e4782f713a991f40349e2294bc1b'],
    ["src/lib/__tests__/howTo01.test.ts", "the act: its id (the checkout's cancel link and ", 0, 289, 16, 16, 'c1d95d7de8e44832ed37cc4de191efb3a5f0aa6217eda5891586c6abff06d972'],
    ["src/lib/__tests__/guest01.test.ts", "on the home page and on /booking/manage (Alex's ", 0, 246, 16, 16, '7a216bd654619ef2bb9d611dd73387564c3d0152d36049300a597c6b9ae782d8'],
    ["src/lib/__tests__/guest01.test.ts", "HOME-MENU-01 (2026-11-16), rulings g and h: line", 0, 326, 16, 16, 'aafb29ce690ab82f817df9123bea756b65fe49aeb8f3b20db0ddd15d33f818c0'],
    ["src/lib/__tests__/guest01.test.ts", "BOOK-DISCLOSE-01 (2026-11-08): the disclosure si", 0, 512, 16, 16, 'ba23e167823b90359d740ae0a23ebce9407b15438e3f7b42121830777de399b1'],
    ["src/lib/__tests__/homeServices01.test.ts", "(.ts-fs…: its switches by [aria-pressed], its pl", 0, 210, 16, 16, '80fac52dc801a47427b3f3e04b9006a6f195ecd74c3c95bad2b276ba3e6f9edb'],
    ["DESIGN.md", "gradients (`globals.css`, REPAINT-5); it changes", 0, 405, 16, 16, '11fb9a448a7f13cca086b22be59671095b23d0535878516c0eda3222a00d5ba2'],
    ["src/app/financial-software/page.tsx", "Its door: the footer's SERVICES column, \"Financi", 0, 854, 16, 16, 'c2560456d0b544ce5f93c7cfbe6baec5f2ad158f694c0006a1a23b8d79d90a0b'],
    ["src/lib/howTo.ts", "TYPED HERE, ONCE: the section's words (HOME-MENU", 0, 328, 16, 16, 'fdb5ad775fc5c7f7226225cb7f277b86483030db1baae52281c364c3cbe24f3f'],
    ["src/lib/howTo.ts", "· a plan's name or its audience line — read from", 0, 341, 16, 16, '47d5b91ae4ccb627777a451a27e1f52b9e960d23f86d82515cbb2b9de4002bfe'],
    ["src/lib/proposalNeeds.ts", "(src/lib/crm/crm.ts needWords) read them (HOME-M", 0, 305, 16, 16, '264abaf0ae0e58cc9139d1b28522fd7166278002baa61484dc1f291149470d18'],
    ["src/lib/homePages.ts", "Stop 0 | Los Angeles. (HOME-MENU-01, 2026-11-16:", 0, 261, 16, 16, '3c7d7f77f122965363857ee51b4f7b7577e29debf2b423dc0206a26a868f3c4b'],
    ["src/app/about/page.tsx", "(src/lib/footerWords.ts) — to the page's top, wi", 0, 342, 16, 16, '19c5fbbe3e4b3a8e9213b35c5f077d9d5c1f0372c389ff4a9cb217501e6cde93'],
    ["src/app/how-it-works/page.tsx", "(the deck's own hash effect then opens that step", 0, 265, 16, 16, '5728f44b576c2e4f0248a922a0cf661bf16f8b93ae11404b9f8989a88183a11f'],
  ];
  // HERO-CASTLE-01 (2026-12-27): eighty-eight — nine of the ninety-seven left with the code or the test blocks they described, each named in its place above, and ten are re-hashed beside a new neighbour.
  assert.equal(WRITTEN.length, 88, 'eighty-eight runs of comment lines, in twenty-four files (eighty-five in eighteen until the rebase, 2026-11-16; ninety-seven in twenty-four until HERO-CASTLE-01, 2026-12-27)');
  for (const [file, opens, nth, length, before, after, sha] of WRITTEN) {
    const said = file.endsWith('.md') ? flat(whole(file)) : prose(file);
    let at = -1;
    for (let k = 0; k <= nth; k += 1) { at = said.indexOf(opens, at + 1); if (at < 0) break; }
    assert.ok(at > -1, `${file}: a note HOME-MENU-01 wrote, opening "${opens}…", stands`);
    // the note, and up to sixteen characters on either side of it: nothing is set beside it unseen — and where fewer stood on a side, the file's
    // comments begin or end there still
    if (before < 16) assert.equal(at - before, 0, `${file}: nothing stands before the note HOME-MENU-01 wrote, opening "${opens}…", but what stood there`);
    if (after < 16) assert.equal(said.length, at + length + after, `${file}: nothing follows the note HOME-MENU-01 wrote, opening "${opens}…", but what followed it`);
    const now = said.slice(at - before, at + length + after);
    assert.equal(sha256(now), sha, `${file}: the note HOME-MENU-01 wrote, opening "${opens}…", stands as written, with what stands beside it — it reads now «${now}» (${sha256(now)})`);
  }
  assert.match(flat(whole('DESIGN.md')), /Since HOME-MENU-01 \(2026-11-16\) the bar's menu — the four names' carets, the panel and the phone menu's lists — is drawn by `design-refs\/home-menu-01\/`'s second stylesheet/, 'DESIGN.md: the bar\'s stylesheet, re-said');
  // the tests' titles it re-said, and the seed it re-named — strings, so read in the code
  const TITLES: ReadonlyArray<readonly [file: string, now: string]> = [
    [tests('heroCrest01'), "T5 the bar: four names that open its menu, each by its own name (the three pillars on their own sections until HOME-MENU-01, 2026-11-16)"],
    // HERO-CASTLE-01 (2026-12-27): heroCrest01's T6, its title's words on the phone menu and the hidden panel — the test block left, replaced by the castle hero; heroCastle01 C5 holds what stands now
    [tests('heroCrest01'), "read by the bar until HOME-MENU-01 (2026-11-16) and by nothing under src since"],
    [tests('homePages01'), "the top bar\\'s menu opens the pages\\' paths (HOME-MENU-01, 2026-11-16: its three links where they were, until then)"],
    [tests('footer01'), "the top bar linked GitHub no more, until HOME-MENU-01, 2026-11-16: its menu\\'s About Us column opens CODE_URL again, in a new tab"],
    [tests('footer02'), "which stays last but for the menu\\'s block (HOME-MENU-01, 2026-11-16)"],
    [tests('guest01'), "one header link, the menu’s travel column’s foot link (the door is still the home page’s lookup — HOME-MENU-01, 2026-11-16: no header link until then)"],
    [SEEDS, "name: 'guest01-z4 the header links /booking/manage a second time'"],
    [SEEDS, "name: 'guest01-z4c the header\\'s one lookup link moves to another column'"],
    [SEEDS, "name: 'guest01-z4d the header draws its one lookup link a second time, from BAR_LOOKUP'"],
    // HERO-CASTLE-01 (2026-12-27): heroCrest01's T3, its message that the menu's block follows the port with nothing between — the test block left, replaced by the castle hero; heroCastle01 C3 holds what stands now
    [tests('guest01'), "'Alex’s ruling 17:04, re-said by HOME-MENU-01 (2026-11-16): one header link, typed once'"],
    [tests('pipelinePage01'), "pipelineWords.ts\\'s code is untouched (HOME-MENU-01, 2026-11-16, re-said two of its notes)"],
  ];
  for (const [file, now] of TITLES) assert.ok(code(file).includes(now), `${file}: re-said — "${now.slice(0, 60)}…"`);
  // THEIR ASSERTIONS, RE-SAID AT THE REBASE. HOME-PLANS-05 and HOME-PHONE-01 landed on main (2026-11-16) holding two things this change makes false:
  // the compare link's words in one file's code (ruling f types them once more, in the bar; the next line's message, read after it, re-said with it),
  // and HERO-CREST-01's block the last in globals.css
  // (ruling i sets the menu's after it). Asked whether they may be re-said in place, dated, Alex answered, 2026-11-16 13:28 Manila: "Yes, re-say in
  // place (Recommended)". Each stays on its line; strings, so read in the code: the new words stand, and the old line is gone.
  const THEIRS_RESAID: ReadonlyArray<readonly [file: string, now: string, gone: string]> = [
    [tests('homePlans05'), "['src/components/landing/LandingHeader.tsx', LEAF], 'the words stand in two files\\' code under src but the tests: the leaf, and the top bar\\'s menu, which types the compare link\\'s words once more, held equal to COMPARE_PLANS_WORDS by homeMenu01 (HOME-MENU-01, 2026-11-16, its ruling f; re-said at its rebase with Alex\\'s leave, 2026-11-16 13:28 Manila", "[LEAF], 'the words stand in one file\\'s code under src but the tests');"],
    [tests('homePlans05'), "[LEAF], 'and the first toggle\\'s stand in the leaf alone: the menu types none (HOME-MENU-01, 2026-11-16, re-said with the line above at its rebase, with Alex\\'s leave, 2026-11-16 13:28 Manila", "[LEAF], 'and so do the first toggle\\'s');"],
    // HERO-CASTLE-01 (2026-12-27): homePhone01's line on the last headers of globals.css, as HOME-MENU-01 re-said it — this step re-pointed that line to the four that close the file now, the castle hero's last; homePhone01 T2 holds what stands now
  ];
  for (const [file, now, gone] of THEIRS_RESAID) {
    assert.ok(code(file).includes(now), `${file}: its assertion re-said in place, dated — "${now.slice(0, 60)}…"`);
    assert.ok(!code(file).includes(gone), `${file}: and its old line is gone — "${gone.slice(0, 60)}…"`);
  }
  // no cited line moved: the lines a test or a law cites by number, where they stood
  assert.equal(whole(LANDING).split('\n').length - 1, 815, 'Landing.tsx: 815 lines, as it was');
  assert.equal(whole(LAW).split('\n').length - 1, 11254, 'the law: 11,254 lines, as it was (homeTrim02 and homeTrim03 hold it)');
  assert.ok(comments(ANCHORS).split('\n')[27].includes("STOP_ZERO_ANCHOR its section's alone: no link lands on #stop-0 now, and the id stays."), 'homeAnchors.ts:28, which HOME-TRIM-01\'s ruling e cites, where it stood');
  assert.ok(comments(HEADER).split('\n')[52].includes('LANDING-V3 (spec :34-47) → THREE-TRIMS'), 'LandingHeader.tsx:53-54, which Landing.tsx:673 cites, where it stood');
  assert.ok(code(tests('guest01')).split('\n')[333].startsWith("  assert.equal((code(HEADER).match(/booking\\/manage/g) ?? []).length, 1,"), 'guest01:334, which ruling g cites, holds the re-said check');
  assert.ok(code(LAW).split('\n')[10381].startsWith("  { const bar = codeOf('src/components/landing/LandingHeader.tsx'); const links = (bar.match(/booking\\/manage/g) ?? []).length;"), 'the law\'s :10382, which ruling g cites, holds the re-said check');
  // the line itself, character for character, as guest01's seeds z4 to z4d proved it: a law is proven by its seeds (scripts/prove.ts), which run only
  // when the law is edited, so an edit to this line fails here first — re-prove the seeds, then re-hash (from the review of HOME-MENU-01, 2026-11-16,
  // whose hunters loosened its counts and its column and found no test that saw it). Each seed's expected words stand in it, and each plant is the one meant.
  const lawLine = whole(LAW).split('\n')[10381];
  assert.equal(sha256(lawLine), '3363fc4ad9168b20eff08c3973d414eddc33f93af2c1d3119c1d5611e28bd9dc', `the law's :10382, as its seeds proved it — now ${sha256(lawLine)}`);
  for (const expect of ['LandingHeader.tsx links /booking/manage', 'one link to /booking/manage is not the travel column', 'LandingHeader.tsx names BAR_LOOKUP']) {
    assert.ok(lawLine.includes(expect), `the law's :10382 says "${expect}"`);
    assert.ok(code(SEEDS).includes(`expect: '${expect}',`), `and a seed expects it`);
  }
  assert.ok(code(SEEDS).includes("replace: 'kind: service.kind })), more: BAR_LOOKUP },"), 'guest01-z4c plants the lookup in Professional Services\' column');
  assert.ok(code(SEEDS).includes("replace: '      { label: BAR_PRICING.label, href: BAR_PRICING.href },\\n      { label: BAR_LOOKUP.label, href: BAR_LOOKUP.href },\\n',"), 'guest01-z4d draws it a second time, from BAR_LOOKUP');
  // EVERY SOURCE FILE OF THE CHANGE: a straight mark followed by twelve or more characters of one of his sentences, from the sentence's start,
  // opens a quote of him — what stands from there to the closing mark is his words from that sentence on, to the end of the piece or to a full
  // stop, or this fails, naming the longest such part; a whole sentence of his shorter than that is read too, and counted. Each file's count is held.
  // (homeTrim03's census, at twelve characters: twenty until the review of HOME-MENU-01, 2026-11-16, which let a misquote parting at fifteen through.)
  const CHANGED = [THIS, HEADER, GLOBALS, LANDING, LAW, SEEDS, ANCHORS, FOOTER_WORDS, PIPELINE_WORDS, SERVICES_SECTION, HOW_TO, ...['heroCrest01', 'homePages01', 'footer01', 'footer02', 'howTo01', 'guest01', 'homeServices01', 'pipelinePage01', 'homePlans05', 'homePhone01'].map(tests), 'src/lib/__tests__/importReader.ts', 'DESIGN.md', FS_PAGE, LEAF, SERVICES_LEAF, PAGES_LEAF, ABOUT_PAGE, STEPS_PAGE];
  for (const file of CHANGED) assert.ok(existsSync(resolve(ROOT, file)), `${file} is in the tree`);
  // ruling k: the 2026-11-14 approvals are named by their times, and their words are quoted nowhere new. Their words are built here from their
  // parts, so this file does not hold them; in the comments and in the code of every file of the change they stand as often as before it — once,
  // in the code of homePages01.test.ts (HOME-PAGES-01's own APPROVAL), and nowhere else. (Until the review of HOME-MENU-01, 2026-11-16, this test
  // typed the words; then it looked for their stamps, which a stamp wrapped onto the next line passed.)
  const approvals = [['ALL', 'LOOKS', 'GOOD'].join(' '), ['yeet', 'yeet'].join(' ')];
  for (const file of CHANGED) {
    const held = approvals.map((words) => (file.endsWith('.md') ? [count(flat(whole(file)), words), 0] : [count(prose(file), words), count(flat(code(file)), words)]));
    // homePages01's own APPROVAL, in its code; and three comments that quote them and stood so on main before this change, in files that joined
    // the change's files at the rebase (2026-11-16) for one dated note each: the leaf's (HOME-TRIM-02's note, howTo.ts:720-721) and the services'
    // leaf's (HOME-TRIM-03's, proposalNeeds.ts:172), which quote both, and the pages' leaf's (HOME-PAGES-01's own, homePages.ts:5), which quotes one
    // — and in every other file of the change, none
    const before = file === tests('homePages01') ? [[0, 1], [0, 0]] : file === LEAF || file === SERVICES_LEAF ? [[1, 0], [1, 0]] : file === PAGES_LEAF ? [[1, 0], [0, 0]] : [[0, 0], [0, 0]];
    assert.deepEqual(held, before, `${file}: the approvals' words, in its comments and its code, as often as before this change`);
  }
  const HIS_WORDS = [...Object.values(RULING), ANSWER, LEAVE];
  assert.equal(HIS_WORDS.length, 15, 'his words: the thirteen rulings, his answer and his leave at the rebase (fourteen until then) — a ruling dropped from the table above fails here');
  const sentencesOf = (text: string): number[] => [0, ...[...text.matchAll(/[.!?] /g)].map((m) => (m.index as number) + 2)];
  const closesASentence = (text: string, n: number): boolean => n === text.length || (/[.!?]/.test(text[n - 1]) && text[n] === ' ');
  // ANOTHER BRIEF'S QUOTE THAT OPENS AS ONE OF HIS SENTENCES DOES. Rebased onto main at 5e789e1 (2026-11-16): HOME-PHONE-01's ruling a, its last
  // sentence, quoted in globals.css under that brief's stamp, opens on the seventeen characters that open a sentence of rulings a and b too, and
  // goes on in its own words. It is that brief's quote, not a misquote of his: named here whole, by its file and its words, held to stand there
  // once, and counted as none of his.
  const THEIRS: ReadonlyArray<readonly [file: string, words: string]> = [
    [GLOBALS, 'Under 1024px the row stands in for the name; from 1024px the row is never drawn and the name stands as it does today.'],
  ];
  for (const [file, words] of THEIRS) assert.equal(count(prose(file), `"${words}"`), 1, `${file}: another brief's quote, "${words.slice(0, 40)}…", stands there once, whole`);
  const census: Record<string, number> = {};
  for (const file of CHANGED) {
    const said = file.endsWith('.md') ? flat(whole(file)) : prose(file);
    for (let at = said.indexOf('"'); at > -1; at = said.indexOf('"', at + 1)) {
      const rest = said.slice(at + 1);
      let his = false;
      let parted = '';
      let longest = 0;
      for (const text of HIS_WORDS) {
        for (const from of sentencesOf(text)) {
          let n = 0;
          while (from + n < text.length && rest[n] === text[from + n]) n += 1;
          if (n > 0 && closesASentence(text, from + n) && rest[n] === '"') his = true;
          else if (n >= 12 && n > longest) { longest = n; parted = `a quote follows a sentence of the brief for ${n} characters ("${rest.slice(0, n)}"), then goes on "${rest.slice(n, n + 24)}…" where his words go on "${text.slice(from + n, from + n + 24)}…"`; }
        }
      }
      const theirs = THEIRS.some(([f, words]) => f === file && rest.startsWith(`${words}"`));
      assert.ok(his || theirs || parted === '', `${file}: ${parted}`);
      if (his) census[file] = (census[file] ?? 0) + 1;
    }
  }
  assert.deepEqual(census, {
    [THIS]: 4, // the header: his answer; rulings k and l (T7); his leave at the rebase (T7) — three until then
    [HEADER]: 11, // rulings a, b, c, d, e, f, g, h, j and m, and his answer
    [GLOBALS]: 1, // ruling i, over the block
  }, 'each file\'s quotes of him, counted — sixteen in three of the twenty-nine (fifteen in three of the twenty-one until the rebase): a quote that stood and no longer opens on his words leaves its file\'s count, and fails here');
});
