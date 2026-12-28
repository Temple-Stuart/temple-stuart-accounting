/**
 * HOME-ORDER-01 (Alex, 2026-11-10 16:27: "What We Do → About Us → Our Story") — the home page's blocks stand in Alex's
 * order, under two headings. A MOVE of existing JSX: every block whole, with the comment above it; nothing copied.
 *
 *   T1 the eleven, each once, in the order: hero · the header laid over it · "What We Do" · the how-to · DONE-FOR-YOU · the
 *      travel block · the booking box (the experiences inside it) · the guest's strip · Stop 0 (HOME-TRIM-01, 2026-11-15: the About Us band, AboutBand.tsx, in that place now; Stop 0, the letter, until then — it stands on /about) · MY TRIP · footer —
 *      HERO-CREST-01 (Alex, design canvas, 2026-11-11): the top bar lies OVER the hero, inside its band, so the band opens first
 *      and the header follows it (header · hero until then: a cream bar above a solid band);
 *      HERO-CASTLE-01 (2026-12-27): the top bar stands ABOVE the hero again, white, and first in the list — header · hero; the castle design
 *      lays no bar over its picture, so the band holds the picture and one <section> and the header is no part of it;
 *      HOME-FINISH-02 (Alex, 2026-11-10 20:56): PLAN → BUILD → EXPLORE, and (Part 5) the door to the 14 steps left the page
 *      — twelve with it, between MY TRIP and the footer, until then. Before HOME-FINISH-02 eleven, in the order header · hero · the
 *      travel block · the booking box (the experiences
 *      inside it, its Events panel — HOME-BRIEF-04: a band of their own, under the travel block, until then) · the guest's
 *      strip · the how-to · DONE-FOR-YOU · Stop 0 · MY TRIP · the door · footer (HOME-BRIEF-04, 2026-11-10: the plans
 *      mount left the page — the how-to is the Software Plans and sits in its seat, with its door; twelve until then.
 *      HOME-BRIEF-03, 2026-11-10: the how-to joined, between the plans and the services section — eleven until then);
 *   T2 "What We Do" — HOME-FINISH-02: the h2 that carries data-act-heading stands ALONE in the page's container, in
 *      gold and one size up, directly above the how-to — HOME-PLANS-04 (Alex's brief, 2026-11-12): it keeps its element,
 *      its place and data-act-heading and wears the eyebrow, the reference's box and heading (.ts-fs-heading, .ts-fs-eyebrow,
 *      design-refs/home-plans-04/Section-Reference.html), in place of "in gold and one size up" — and, since Alex's note on
 *      the built page (2026-11-12), HOME-FINISH-02's "in gold and one size up" again, About Us's type, in the reference's
 *      box (.ts-fs-heading);
 *      the travel block opens at its pillar's heading — its eyebrow row,
 *      label and headline left with Part 4 (until HOME-FINISH-02: the travel section's FIRST child, in the page's purple
 *      heading classes, above the id row, the block's own label and headline following). HERO-CREST-01 (2026-11-11): "under
 *      the hero" is under the band's own close — the band is a <div> holding the crest, the header and one <section>;
 *   T3 the two headings come from the leaf (src/lib/homeActWords.ts — pure, no directive); Landing.tsx and
 *      WasHereSection.tsx import them and type neither; the trip log's h2 renders the leaf's word;
 *   T4 id={DEMO_ANCHOR} still renders once in Landing — on the third pillar's heading (HOME-FINISH-02; on the travel
 *      block's eyebrow row until then).
 * HOME-TRAVEL-01 (Alex's brief, 2026-11-12; the board approved at 20:26): the travel block is the reference's cream band (.ts-tm) with the page
 * container inside it (.ts-tm__inner), its heading in .ts-tm__title; the guest's strip left the page's list — it is the trip card under the booking
 * box, inside the travel block (LandingBookingSection.tsx). T1, T2 and T4 are re-pointed, each with a dated note; ten places, eleven until then.
 * Source is read through code() only (the reader law). No line number, no clock, no live call.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import { OUR_STORY_HEADING, WHAT_WE_DO_HEADING } from '../homeActWords';

const LANDING = 'src/components/landing/Landing.tsx';
const TRIP = 'src/components/landing/WasHereSection.tsx';
const LEAF = 'src/lib/homeActWords.ts';

// HOME-FINISH-02 (2026-11-10), Part 4: the travel section wears its own top and bottom padding (py-10) — the eyebrow row's pt-6 and the foot row's
// pb-2 gave them until then, and both rows left. Until then: '<section aria-label="Live demo — travel" className="max-w-7xl mx-auto px-4 lg:px-8 border-b border-border">'.
// HOME-TRAVEL-01 (Alex, 2026-11-12): the reference's cream band, its page container inside it — until then the section was itself the container:
// '<section aria-label="Live demo — travel" className="max-w-7xl mx-auto px-4 lg:px-8 py-10 border-b border-border">'.
const TRAVEL_OPEN = '<section aria-label="Live demo — travel" className="ts-tm">';
const TRAVEL_INNER = '<div className="ts-tm__inner">';
// HOME-PLANS-04 (Alex's brief, 2026-11-12 14:07 Manila), in the brief's own words: "What We Do" keeps its element, its place and data-act-heading.
// Only its look changes: the eyebrow. — the reference's heading box behind the house prefix. Until then (HOME-FINISH-02, Alex, 2026-11-10 20:56: the
// heading in gold, one size up, alone in the page's container):
// HEADING '<h2 className="text-3xl sm:text-4xl font-medium tracking-tight text-brand-gold" data-act-heading>{WHAT_WE_DO_HEADING}</h2>'
// in HEADING_BOX '<div className="max-w-7xl mx-auto px-4 lg:px-8 pt-10">'. Before that it was the travel section's first child:
// '<h2 className="pt-8 text-2xl sm:text-3xl font-medium tracking-tight text-brand-purple" data-act-heading>{WHAT_WE_DO_HEADING}</h2>'.
// AFTER THE BUILD (Alex's note on the built page, 2026-11-12: "i like how about us and What We do were the same.  About us is better size...
// IMO..."): the heading wears the act headings' type again — HOME-FINISH-02's HEADING, above — in HOME-PLANS-04's box. Until then (HOME-PLANS-04):
// HEADING '<h2 className="ts-fs-eyebrow" data-act-heading>{WHAT_WE_DO_HEADING}</h2>'. PLANS-CASTLE-01 (2026-12-28): the heading wears the new short view's own eyebrow now, ts-plans-eyebrow, in the same box. Until then: the act headings' type again, text-3xl sm:text-4xl font-medium tracking-tight text-brand-gold.
const HEADING = '<h2 className="ts-plans-eyebrow" data-act-heading>{WHAT_WE_DO_HEADING}</h2>';
const HEADING_BOX = '<div className="ts-fs-heading">';
// HOME-TRIM-02 (Alex's brief, 2026-11-14 19:11 Manila; built 2026-11-15), ruling a: Landing mounts the section with view="short" — '<HowToSection onRequireAuth={onRequireAuth} />' until then.
const HOW_TO = '<HowToSection view="short" onRequireAuth={onRequireAuth} />';
// HERO-CREST-01 (Alex, design canvas, 2026-11-11): the hero is the reference's band (design-refs/hero-crest-01/Hero-Reference.html) — a <div> that
// holds the crest, the top bar and ONE <section>, the copy. It opens here and ends at that section's close and its own. Until then the hero was
// itself the <section> — '<section className="bg-brand-purple text-white pb-14 pt-12">' — and ended at the first '</section>' after its opening tag.
const HERO_OPEN = '<div className="ts-hero">';
const HERO_CLOSE = '        </section>\n      </div>';
// HOME-FINISH-02 (2026-11-10), Part 4: the anchor sits on the third pillar's heading. Until then this constant was ID_ROW, the eyebrow row:
// '<div id={DEMO_ANCHOR} className="flex items-baseline justify-between gap-3 pt-6">'.
// HOME-TRAVEL-01 (2026-11-12): in the reference's .ts-tm__title — '<h2 id={DEMO_ANCHOR} className="text-2xl sm:text-3xl font-medium tracking-tight
// text-brand-purple">{EXPLORE_PILLAR.heading}</h2>' until then.
const ID_HEAD = '<h2 id={DEMO_ANCHOR} className="ts-tm__title">{EXPLORE_PILLAR.heading}</h2>';
/**
 * The twelve, in Alex's order. HOME-FINISH-02 (Alex, 2026-11-10 20:56): PLAN → BUILD → EXPLORE — the how-to and DONE-FOR-YOU moved above the travel
 * block, and "What We Do" joined the list as a place of its own (until then the eleven ran: the travel block · the booking box · the guest's strip ·
 * the how-to · DONE-FOR-YOU). HOME-BRIEF-04 (Alex, 2026-11-10 19:00): the plans mount left — ['the plans', "<PlansSection door={{ kind: 'button',
 * onClick: () => onRequireAuth() }} />"] stood between the guest's strip and the how-to — and the how-to, '<HowToSection />' until then, is
 * handed the door. (HOME-BRIEF-03, 2026-11-10: the how-to joined — eleven before it, twelve with it.)
 */
const MOUNTS: ReadonlyArray<readonly [string, string]> = [
  // HERO-CREST-01 (Alex, design canvas, 2026-11-11): THE TOP BAR LIES OVER THE HERO — the band opens, then the header, glass, inside it. Until then
  // the two stood the other way round, a cream bar above a solid band: ['the header', '<LandingHeader onRequireLogin={onRequireLogin}
  // onRequireAuth={onRequireAuth} />'] then ['the hero', '<section className="bg-brand-purple text-white pb-14 pt-12">']. The bar's CREATE FREE
  // ACCOUNT button left it by Alex's ruling, and the mount's onRequireAuth with it.
  // HERO-CASTLE-01 (2026-12-27): re-pointed — THE TOP BAR STANDS ABOVE THE HERO: the header first, as typed, without glass, then the band. Until then
  // these two entries were ['the hero', HERO_OPEN] then ['the header, laid over it', '<LandingHeader glass onRequireLogin={onRequireLogin} />'].
  ['the header, above the hero', '<LandingHeader onRequireLogin={onRequireLogin} />'],
  ['the hero', HERO_OPEN],
  ['What We Do', HEADING],
  ['the how-to', HOW_TO], // HOME-BRIEF-03 (Alex, 2026-11-10): the services display; HOME-BRIEF-04: the Software Plans itself, in the plans' seat; HOME-FINISH-02: first under "What We Do"
  // HOME-SERVICES-01 (2026-11-12): DONE-FOR-YOU is the Professional Services section, its own component (ServicesSection.tsx), mounted here.
  // Until then this entry was ['DONE-FOR-YOU', '<section id={SERVICES_ANCHOR} className="w-full border-b border-border bg-bg-terminal">'] —
  // HOME-FINISH-02 (2026-11-10): the section carries its anchor — '<section className="w-full border-b border-border bg-bg-terminal">' until then.
  ['DONE-FOR-YOU', '<ServicesSection view="short" />'], // HOME-TRIM-03 (2026-11-15), ruling a: Landing mounts the section with view="short" — '<ServicesSection />' until then
  ['the travel block', TRAVEL_OPEN],
  // HOME-BRIEF-04 (Alex, 2026-11-10 19:00 · 19:03): the purple band is gone — the experiences are the booking box's Events panel, inside the travel
  // block. Until then this entry was ['the experiences', '<ExperiencesSection today={today} />'], a block of its own between the travel block and the strip.
  // HOME-TRAVEL-01 (Alex, 2026-11-12): the booking mount is handed the server's day, for the trip card it renders under the box — and THE GUEST'S
  // STRIP LEFT THIS LIST: it is that card, inside the travel block. Until then ["the guest's strip", '<GuestTripStrip onRequireAuth={onRequireAuth} />']
  // stood here, between the booking box and Stop 0, and the box's mount read '<LandingBookingSection onRequireAuth={onRequireAuth} events={…} />'.
  ['the booking box, the experiences inside it, the trip under it', '<LandingBookingSection onRequireAuth={onRequireAuth} today={today} events={<ExperiencesSection today={today} />} />'],
  ['About Us, the band', '<AboutBand />'], // HOME-TRIM-01 (2026-11-15): the letter left this page for /about and one band stands in its seat — until then this entry was ['Stop 0', '<StopZeroSection />']
  ['MY TRIP', '<WasHereSection today={today} live={live} />'], // HOME-LIVE-01 (2026-12-05): re-pointed — the mount hands Our Story the live stops too, live={live}, a required prop (src/lib/liveStopCards.ts FrontDoorLive). Until then: '<WasHereSection today={today} />'
  // HOME-FINISH-02 (2026-11-10), Part 5: the door left the page — until then ['the door', '<section aria-label="How it all connects" className="max-w-7xl mx-auto px-4 lg:px-8 py-9 border-b border-border">'] stood here, and the list held twelve.
  ['the footer', '<LandingFooter live={live} />'], // FOOTER-03 (2026-12-09): handed the read the page already holds — '<LandingFooter />' until then
];
/** code() blanks a JSX comment's words and keeps its braces. */
const ONLY_COMMENTS = /^\s*(\{\s*\}\s*)*$/;
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** Whitespace collapsed, so a word broken across lines is still found. */
const flat = (s: string): string => s.replace(/\s+/g, ' ');

test('T1 the ten, each once, in Alex\'s order (HOME-FINISH-02: plan → build → explore; the door left the page; HERO-CREST-01: the header lies over the hero — until HERO-CASTLE-01, 2026-12-27: it stands above the hero, first; HOME-TRAVEL-01: the guest\'s trip is a card in the travel block): header · hero · "What We Do" · the how-to · DONE-FOR-YOU · travel · the booking box with the experiences inside it and the trip under it · About Us (the band — HOME-TRIM-01, 2026-11-15: Stop 0, the letter, until then; it stands on /about) · MY TRIP · footer', () => {
  const landing = code(LANDING);
  assert.equal(MOUNTS.length, 10); // HOME-TRAVEL-01 (2026-11-12): eleven until then — the guest's strip had a place of its own
  assert.equal(count(landing, '<GuestTripStrip'), 0, 'the guest\'s trip has no place of its own on the page — the booking box renders it');
  assert.equal(count(landing, 'aria-label="How it all connects"'), 0, 'the door to the 14 steps is not on this page');
  assert.equal(count(landing, 'PlansSection'), 0, 'the plans are mounted nowhere on this page — /pricing keeps them');
  assert.equal(count(landing, '<ExperiencesSection'), 1, 'the experiences are mounted once — in the booking box, never as a band of their own'); assert.equal(count(landing, 'StopZeroSection'), 0, 'the letter is mounted nowhere on this page, and named nowhere in its code — /about holds it (HOME-TRIM-01, 2026-11-15)');
  for (const [name, mount] of MOUNTS) assert.equal(count(landing, mount), 1, `${name}: mounted exactly once`);
  const at = MOUNTS.map(([, mount]) => landing.indexOf(mount));
  assert.deepEqual(at, [...at].sort((a, b) => a - b), MOUNTS.map(([name]) => name).join(' → '));
  assert.equal(new Set(at).size, 10, 'ten places'); // HOME-TRAVEL-01 (2026-11-12): 'eleven places' until then
});

test('T2 "What We Do" (HOME-FINISH-02; HOME-PLANS-04: its box; About Us\'s type again since Alex\'s note on the built page): the data-act-heading h2 stands alone in its box, directly above the how-to; the travel block opens at its pillar\'s heading; its old label and headline are gone (PLANS-CASTLE-01, 2026-12-28: the h2 wears the new short view\'s own eyebrow, ts-plans-eyebrow, in the same box; About Us\'s type until then)', () => {
  const landing = code(LANDING);
  assert.equal(count(landing, HEADING), 1, 'the heading, once, as ruled');
  assert.equal(count(landing, 'data-act-heading'), 1, 'one act heading in this file');
  // HOME-FINISH-02 (Alex, 2026-11-10 20:56): the heading left the travel section. Until then: 'the section opens → the heading → the id row', with
  // nothing between the section's opening tag and the heading, and a comment between the heading and the id row.
  const alone = `${HEADING_BOX}\n        ${HEADING}\n      </div>`;
  assert.equal(count(landing, alone), 1, 'alone in its box — the reference\'s, ts-fs-heading (the page\'s container, max-w-7xl mx-auto px-4 lg:px-8 pt-10, until HOME-PLANS-04)');
  // HERO-CREST-01 (2026-11-11): the hero's end is the band's own close (HERO_CLOSE). Until then: `const hero = landing.indexOf('<section
  // className="bg-brand-purple text-white pb-14 pt-12">')`, and the hero ended at `landing.indexOf('</section>', hero)`.
  const hero = landing.indexOf(HERO_OPEN);
  const heroEnd = landing.indexOf(HERO_CLOSE, hero);
  const box = landing.indexOf(alone);
  const howTo = landing.indexOf(HOW_TO);
  assert.ok(hero > -1 && heroEnd > hero && box > heroEnd && howTo > box, 'under the hero, above the how-to');
  assert.equal(count(landing.slice(hero, heroEnd + HERO_CLOSE.length), '<section'), 1, 'the band holds one <section> — the copy — and closes right after it');
  assert.match(landing.slice(box + alone.length, howTo), ONLY_COMMENTS, 'the heading → the how-to: comments between, nothing else');
  assert.match(landing.slice(heroEnd + HERO_CLOSE.length, box), ONLY_COMMENTS, 'the hero → the heading: comments between, nothing else');
  const travel = landing.indexOf(TRAVEL_OPEN);
  const idHead = landing.indexOf(ID_HEAD);
  assert.ok(travel > howTo && idHead > travel, 'the travel block stands below the how-to');
  // HOME-TRAVEL-01 (2026-11-12): the page container opens inside the band, then the heading — until then the heading followed the section's
  // opening tag with only a comment between.
  const inner = landing.indexOf(TRAVEL_INNER, travel);
  assert.ok(inner > travel && inner < idHead, 'the page container, inside the band, above the heading');
  assert.match(landing.slice(travel + TRAVEL_OPEN.length, inner), ONLY_COMMENTS, 'the travel section → its page container: a comment between, nothing else');
  assert.match(landing.slice(inner + TRAVEL_INNER.length, idHead), ONLY_COMMENTS, 'the travel section opens at its pillar\'s heading: a comment between, nothing else');
  // HOME-FINISH-02 (Alex, 2026-11-10 20:56), Part 4: the block's own label and headline left the page. Until then they stood under the id row,
  // inside the travel section — the label '>TRAVEL BOOKING &amp; EXPERIENCES</p>' (HOME-BRIEF-02: 'LIVE DEMO — TRAVEL' before that) and the
  // headline 'Search &amp; book travel — free today, no account needed.', each counted once: 'the label, then the headline, inside the travel section'.
  const travelEnd = landing.indexOf('</section>', travel);
  assert.ok(!landing.slice(travel, travelEnd).includes('data-act-heading'), 'the act heading is no longer in the travel section');
  assert.equal(count(landing.slice(travel, travelEnd), '<h2'), 1, 'one h2 in the travel section — the pillar\'s');
  assert.equal(count(landing, 'TRAVEL BOOKING &amp; EXPERIENCES'), 0, 'the label left');
  assert.equal(count(landing, 'LIVE DEMO — TRAVEL'), 0, 'the old label is rendered nowhere');
  assert.equal(count(landing, 'Search &amp; book travel'), 0, 'the headline left');
});

test('T3 the two headings come from the leaf — pure, no directive; Landing.tsx and WasHereSection.tsx import them and type neither; the trip log\'s h2 renders the leaf\'s word', () => {
  assert.equal(WHAT_WE_DO_HEADING, 'What We Do');
  assert.equal(OUR_STORY_HEADING, 'Our Story');
  const leaf = code(LEAF);
  assert.match(leaf, /^export const WHAT_WE_DO_HEADING = 'What We Do';$/m);
  assert.match(leaf, /^export const OUR_STORY_HEADING = 'Our Story';$/m);
  assert.doesNotMatch(leaf, /\bimport\b|\brequire\(|['"]use client['"]|['"]use server['"]/, 'the leaf imports nothing and carries no directive');
  const landing = code(LANDING);
  const trip = code(TRIP);
  assert.match(landing, /^import \{ WHAT_WE_DO_HEADING \} from '@\/lib\/homeActWords';$/m);
  assert.match(trip, /^import \{ OUR_STORY_HEADING \} from '@\/lib\/homeActWords';$/m);
  assert.match(trip, /^export const MY_TRIP_HEADLINE = OUR_STORY_HEADING;\s*$/m, 'the trip log\'s headline is the leaf\'s word');
  assert.equal(count(trip, '<h2 className={TRIP.h2}>{MY_TRIP_HEADLINE}</h2>'), 1, 'and its h2 renders it');
  for (const [file, source] of [[LANDING, landing], [TRIP, trip]] as const) {
    for (const words of [WHAT_WE_DO_HEADING, OUR_STORY_HEADING]) assert.ok(!flat(source).includes(words), `${file} does not type "${words}"`);
  }
});

test('T4 id={DEMO_ANCHOR} still renders once in Landing — on the third pillar\'s heading (HOME-FINISH-02; the eyebrow row until then), inside the travel section', () => {
  const landing = code(LANDING);
  assert.equal(count(landing, 'id={DEMO_ANCHOR}'), 1, 'the anchor, once');
  assert.equal(count(landing, ID_HEAD), 1, 'on the pillar\'s heading');
  const travel = landing.indexOf(TRAVEL_OPEN);
  const idHead = landing.indexOf(ID_HEAD);
  assert.ok(travel > -1 && idHead > travel && idHead < landing.indexOf('</section>', travel), 'inside the travel section');
  assert.match(landing, /^import \{ DEMO_ANCHOR \} from '@\/lib\/homeAnchors';/m, 'from its one home');
});
