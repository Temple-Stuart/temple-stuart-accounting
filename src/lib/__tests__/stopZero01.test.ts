/**
 * STOP0-01 (Alex, 2026-11-08 15:11 + 16:18; board K tags 7-8) — Stop 0: Alex's letter in his own words and a short dated
 * timeline, a section between the events and MY TRIP; and one line at the foot of the events band that links to it.
 * HOME-BRIEF-02 (Alex's home page brief, 2026-11-10 16:27): the section is ABOUT US now — his finalized text in one
 * column under the heading "About Us"; the letter and the timeline went. T1, T3 and T4 hold the new content; T2 retired
 * with the timeline; T5 is as it was. The events band's line and its "Read my story ↓" link went the same day (Part 6):
 * T6 retired with the link, and T1 and T4 no longer hold the band's three words.
 * HOME-ABOUT-01 (Alex, 2026-11-12 21:43 Manila: "ok last but not least , mock up that about me section"; the boards approved
 * at 21:53): the section is drawn as design-refs/home-about-01/Section-Reference.html draws it — its classes the reference's
 * behind the house prefix, the place line drawn as two parts (the stop, then the place), each quote as its two curly marks
 * and its words, each part numbered, and the dates no longer italic. T1 (the words) and T5 (the mount) are as they were; T3
 * (the rendered markup) and T4 (the source's opening tag and quote) are re-pointed, each change named where it stands. The
 * port, the reference's markup and the helpers are held in src/lib/__tests__/homeAbout01.test.ts. HOME-TRIM-01 (Alex's brief of 2026-11-14; built 2026-11-15): the section left the home page for /about, where it stands whole, and the About Us band stands in its seat. T1, T3 and T4 are as they were; T5 is re-pointed, and says what it held until then. HOME-ABOUT-02 (Alex's brief, 2026-11-15 22:40 Manila; built 2026-11-15): the second quote is Alex's new words, his change of 22:57 Manila — T1 holds them and says on their line what it held until then; T3, T4 and T5 are as they were (T3 and T4 read the quotes from the leaf).
 *
 *   T1 the words — src/lib/stopZeroWords.ts exports exactly the ruled list; the anchor, the place, the dates and the three
 *      sections (heading, paragraphs, quote) are Alex's text, exact and in order; the heading is "About Us";
 *   T2 RETIRED (HOME-BRIEF-02, 2026-11-10) — it held the timeline, which is gone;
 *   T3 the section, rendered — id="stop-0" once, the h2, the stop and the place, the dates (upright since HOME-ABOUT-01;
 *      "in italics" until then), then the three sections in order, each its number, its h3, its paragraphs and its quote
 *      LAST; twenty paragraphs, three quotes; the whole markup equal to that and nothing else (no grid, no card, no timeline,
 *      no list);
 *   T4 the source — the section and the band type none of the words (they import them, whitespace collapsed so a word
 *      broken across lines is still found) and never retype the anchor; the section has no state, no fetch, no clock and
 *      no hex; the leaf is pure and imports nothing; nothing of the old story is left in either. HOME-ABOUT-01: the
 *      section's opening tag wears the port's class, and its quote is drawn as its marks and its words;
 *   T5 Landing — HOME-TRIM-01 (Alex's brief of 2026-11-14; built 2026-11-15): mounts the section NOWHERE and imports it nowhere. The About Us band stands in its seat (AboutBand.tsx: mounted once, directly between the travel block and the MY TRIP mount, nothing but a comment between each, its import on the ExperiencesSection import's line — src/lib/__tests__/homeTrim01.test.ts holds the band itself), and /about's page mounts the section, once. Until then: "mounts the section once, directly between the DONE-FOR-YOU section and the MY TRIP mount (nothing but a
 *      comment between each — HOME-ORDER-01, 2026-11-10: Alex's order; directly under the experiences mount until then),
 *      and its import shares a line with the ExperiencesSection import";
 *   T6 RETIRED (HOME-BRIEF-02, 2026-11-10) — it held the events band's link to "#stop-0"; the link is gone.
 * Source is read through code() only (the reader law). No line number, no line count, no clock, no live call.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { code } from '../sourceText';
import * as stopZeroWords from '../stopZeroWords';
import { STOP_ZERO_ANCHOR, STOP_ZERO_DATES, STOP_ZERO_PLACE, STOP_ZERO_STORY } from '../stopZeroWords';
import { ABOUT_US_HEADING } from '../homeActWords';
import StopZeroSection from '@/components/landing/StopZeroSection';

Object.assign(globalThis, { React });

const WORDS = 'src/lib/stopZeroWords.ts';
const SECTION = 'src/components/landing/StopZeroSection.tsx';
const EXPERIENCES_SECTION = 'src/components/landing/ExperiencesSection.tsx';
const LANDING = 'src/components/landing/Landing.tsx';

const EXPERIENCES_MOUNT = '<ExperiencesSection today={today} />';
const STOP_ZERO_MOUNT = '<StopZeroSection />'; const ABOUT_BAND_MOUNT = '<AboutBand />'; // HOME-TRIM-01 (2026-11-15): the About Us band, in the letter's seat on the home page — the letter's mount is counted ZERO times there now, and once on /about's page
const MY_TRIP_MOUNT = '<WasHereSection today={today} live={live} />'; // HOME-LIVE-01 (2026-12-05): re-pointed — the mount hands Our Story the live stops too, live={live}, a required prop (src/lib/liveStopCards.ts FrontDoorLive). Until then: '<WasHereSection today={today} />'
// HOME-FINISH-02 (2026-11-10): the section carries its anchor now — '<section className="w-full border-b border-border bg-bg-terminal">' until then.
// HOME-SERVICES-01 (2026-11-12): the DONE-FOR-YOU section is its own component (ServicesSection.tsx), so the page finds it by its mount. Until then:
// const DONE_FOR_YOU_OPEN = '<section id={SERVICES_ANCHOR} className="w-full border-b border-border bg-bg-terminal">'; // HOME-ORDER-01 (2026-11-10): Stop 0's upper neighbour — until HOME-FINISH-02
const DONE_FOR_YOU_OPEN = '<ServicesSection view="short" />'; // HOME-TRIM-03 (2026-11-15), ruling a: Landing mounts the section with view="short" — '<ServicesSection />' until then
const GUEST_STRIP_MOUNT = '<GuestTripStrip onRequireAuth={onRequireAuth} />'; // HOME-FINISH-02 (2026-11-10): Stop 0's upper neighbour now
/** code() blanks a JSX comment's words and keeps its braces. */
const ONLY_COMMENTS = /^\s*(\{\s*\}\s*)*$/;

/** React's escaping of text: the ampersand, then the apostrophe. */
const asHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#x27;');
const count = (hay: string, needle: string) => hay.split(needle).length - 1;

// ── T1 · THE WORDS ───────────────────────────────────────────────────────────

test('T1 the words module exports exactly the ruled list, and every word is Alex\'s text — exact and in order (HOME-BRIEF-02, 2026-11-10)', () => {
  // HOME-BRIEF-02 (2026-11-10): the old story's exports are gone — STOP_ZERO_EYEBROW, STOP_ZERO_HEADLINE, STOP_ZERO_LETTER, STOP_ZERO_QUOTE,
  // STOP_ZERO_SIGNATURE, STOP_ZERO_TIMELINE_LABEL, FIRST_COMMIT_ON and stopZeroTimeline — and three new ones hold his finalized text, typed
  // here a second time so that a changed word fails by name.
  // The events band's three — EVENTS_STORY_LABEL, EVENTS_STORY_LINE, READ_MY_STORY — went with its paragraph and link (HOME-BRIEF-02, Part 6).
  assert.deepEqual(Object.keys(stopZeroWords).sort(), ['STOP_ZERO_ANCHOR', 'STOP_ZERO_DATES', 'STOP_ZERO_PLACE', 'STOP_ZERO_STORY']);
  assert.equal(STOP_ZERO_ANCHOR, 'stop-0');
  assert.equal(ABOUT_US_HEADING, 'About Us');
  assert.equal(STOP_ZERO_PLACE, 'Stop 0 | Los Angeles, California 🇺🇸');
  assert.equal(STOP_ZERO_DATES, 'January to June 2026');
  assert.deepEqual(STOP_ZERO_STORY, [
    {
      heading: 'Why I Built Temple Stuart',
      paragraphs: [
        "I've wanted to travel the world, build businesses, and work for myself for as long as I can remember.",
        "I've been reading travel blogs since 2003, exploring everything from natural wonders to festivals, sporting events, and destinations around the world.",
        "There's no shortage of people telling you where to go, what to see, and which links to click.",
        'But I kept wondering how to actually build a life that could afford those experiences.',
      ],
      quote: '“Everyone was showing me the life they were living. I wanted to understand how to build one of my own.”',
    },
    {
      heading: 'The Idea Behind Temple Stuart',
      paragraphs: [
        'I wanted to understand what living at home actually cost me, what I could afford elsewhere, and how to build a business that could finance it all.',
        "And I realized these weren't just travel problems.",
        "Whether you're managing personal finances, running a business, trading stocks, or planning a trip, you should be able to plan ahead, budget for it, and compare those plans with what actually happened.",
        'So I decided to build Temple Stuart.',
        "I cashed in my retirement savings to go all in. On New Year's Eve, instead of going out drinking and talking about my goals, I stayed home and started working on them.",
        'For the next six months, I focused on building connected bookkeeping, trading, and travel systems, all tied to a calendar.',
        'I wanted to separate personal, business, and trading finances, distinguish personal travel from business travel, and use actual financial records to make more informed plans and budgets.',
      ],
      quote: "“That's what I set out to build with Temple Stuart. One connected system for managing your money, planning your future, and measuring the outcomes of your decisions.”", // HOME-ABOUT-02 (Alex's brief, 2026-11-15 22:40 Manila; his change of 22:57 Manila — its ruling c: "QUOTE 2 IS ALEX'S CHANGE OF 2026-11-15 22:57 MANILA."): his new first sentence. Until then this line held quote: '“One connected system for managing your money, planning your future, and measuring the outcomes of your decisions.”'
    },
    {
      heading: 'Our Story Is Still Being Written',
      paragraphs: [
        'By June 30, my financial records had shown me something interesting.',
        'I could spend less money traveling the world than I was spending just to pay rent in Los Angeles.',
        "Unfortunately, my system wasn't quite ready. The travel booking platform couldn't handle my first trip, the trading algorithm wasn't ready for daily use, and bookkeeping still needed work.",
        'But I left anyway.',
        "I wanted to test what I'd built, learn from firsthand experience, and improve the system based on what actually worked.",
        "Besides, I'd rather spend my money living the life I wanted than sitting around watching other people live theirs.",
        "Every destination after Los Angeles is another chapter in the story of Temple Stuart. I'll be documenting what I planned, what I spent, what worked, what didn't, and how those experiences influence the business I'm building.",
        'Maybe you want to travel the world, start a business, manage your investments, or simply understand your finances better.',
        'Whatever your goal, I want Temple Stuart to help you make more informed decisions about how to get there.',
      ],
      quote: "“I don't just want to sell the dream. I want to guide people into living it for themselves.”",
    },
  ]);
  assert.deepEqual(STOP_ZERO_STORY.map((part) => part.paragraphs.length), [4, 7, 9], 'four, seven and nine paragraphs');
  for (const part of STOP_ZERO_STORY) assert.match(part.quote, /^“[^“”]+”$/, 'a quote is one line inside its own marks');
});

// ── T2 · THE TIMELINE — RETIRED ──────────────────────────────────────────────
// HOME-BRIEF-02 (Alex's home page brief, 2026-11-10): T2 held the timeline — six rows, the first commit's day and Stop 1 derived from the
// trip log, an empty log throwing. The timeline went with the old story (stopZeroTimeline, FIRST_COMMIT_ON and HOW I GOT HERE are no longer
// in src/lib/stopZeroWords.ts), so there is nothing left for it to hold. T3 holds that the section draws no list; T4 that the leaf derives
// nothing and imports nothing.

// ── T3 · THE SECTION, RENDERED ───────────────────────────────────────────────

test('T3 the section renders id="stop-0" once, the h2 "About Us", the stop and the place, the dates (upright — HOME-ABOUT-01), then the three sections — each its number, its h3, its paragraphs and its quote last — in one column, and nothing else (HOME-BRIEF-02, 2026-11-10; HOME-ABOUT-01, 2026-11-12)', () => {
  const html = renderToStaticMarkup(React.createElement(StopZeroSection));
  // HOME-ABOUT-01 (Alex, 2026-11-12 21:43 Manila; the boards approved at 21:53): the reference's markup, its classes behind the house prefix
  // (design-refs/home-about-01/Section-Reference.html). Until then: '<section id="stop-0" aria-label="About us" class="w-full border-b border-border
  // bg-bg-terminal"><div class="max-w-7xl mx-auto px-4 lg:px-8 py-10 lg:py-14">'.
  const head = `<section id="${STOP_ZERO_ANCHOR}" aria-label="About us" class="ts-about"><div class="ts-about__inner">`;
  // The place line, drawn as two parts — the stop, then the place — typed here a second time so that a changed split fails by name.
  const [STOP_WORD, PLACE_WORDS] = ['Stop 0', 'Los Angeles, California 🇺🇸'];
  assert.equal(`${STOP_WORD} | ${PLACE_WORDS}`, STOP_ZERO_PLACE, 'the two parts are the leaf\'s line, split at its " | "');
  const top = [
    // HOME-FINISH-02 (Alex, 2026-11-10 20:56): a section heading — gold, one size up ('mt-3 text-2xl sm:text-3xl font-medium tracking-tight text-brand-purple' until then).
    // HOME-ABOUT-01 (2026-11-12): the act headings' type without its 'mt-3', as What We Do's wears it — 'mt-3 text-3xl sm:text-4xl font-medium tracking-tight
    // text-brand-gold' until then.
    `<div class="ts-about__column"><h2 class="text-3xl sm:text-4xl font-medium tracking-tight text-brand-gold">${ABOUT_US_HEADING}</h2>`,
    // HOME-ABOUT-01 (2026-11-12): the stop, the place and the dates on one line that wraps. Until then: '<p class="mt-3 text-sm font-semibold text-text-primary">'
    // with the place line whole, then '<p class="mt-1 text-sm italic text-text-secondary">' — the dates in italics (HOME-BRIEF-02).
    `<div class="ts-about__meta"><span class="ts-about__stop">${STOP_WORD}</span><p class="ts-about__place">${asHtml(PLACE_WORDS)}</p><p class="ts-about__dates">${asHtml(STOP_ZERO_DATES)}</p></div></div>`,
  ].join('');
  // HOME-ABOUT-01 (2026-11-12): each part its number (01, 02, 03), its h3 and its paragraphs in the column, then its quote — its two curly marks and its
  // words. Until then: '<div class="mt-10"><h3 class="max-w-2xl text-lg font-semibold text-text-primary">', each paragraph '<p class="mt-4 max-w-2xl
  // text-base leading-relaxed text-text-primary">', and the quote whole, '<blockquote class="mt-6 max-w-2xl text-xl font-semibold leading-snug
  // text-brand-purple">…</blockquote></div>'.
  const parts = STOP_ZERO_STORY.map((part, i) => [
    `<div class="ts-about-part"><div class="ts-about__column"><p class="ts-about-part__number" aria-hidden="true">${['01', '02', '03'][i]}</p><h3 class="ts-about-part__title">${asHtml(part.heading)}</h3>`,
    ...part.paragraphs.map((p) => `<p class="ts-about-part__text">${asHtml(p)}</p>`),
    `</div><blockquote class="ts-about-part__quote"><span class="ts-about-part__mark">“</span>${asHtml(part.quote.slice(1, -1))}<span class="ts-about-part__mark">”</span></blockquote></div>`,
  ].join('')).join('');
  // The whole section, byte for byte: the act, its inner box, the heading, the stop, the place, the dates, the three sections — nothing else, nothing between.
  assert.equal(html, `${head}${top}${parts}</div></section>`);
  assert.equal(count(html, 'id="stop-0"'), 1, 'id="stop-0" once');
  assert.equal(count(html, '<h2'), 1, 'one h2');
  // HOME-ABOUT-01 (2026-11-12): the heading, the stop, the place, then the dates — upright. Until then: the heading, the place line whole, then the dates in
  // italics (/<h2 class="[^"]*">About Us<\/h2><p class="[^"]*">Stop 0 \| Los Angeles, California 🇺🇸<\/p><p class="[^"]*\bitalic\b[^"]*">January to June 2026<\/p>/).
  assert.match(html, /<h2 class="[^"]*">About Us<\/h2><div class="[^"]*"><span class="[^"]*">Stop 0<\/span><p class="[^"]*">Los Angeles, California 🇺🇸<\/p><p class="ts-about__dates">January to June 2026<\/p><\/div>/, 'the heading, the stop, the place, then the dates');
  assert.equal(count(html, 'italic'), 0, 'nothing is italic: the dates wear the trip cards\' date look (HOME-ABOUT-01 reverses HOME-BRIEF-02\'s "the dates in italics")');
  assert.deepEqual([...html.matchAll(/<h3 class="[^"]*">([^<]*)<\/h3>/g)].map((m) => m[1]), ['Why I Built Temple Stuart', 'The Idea Behind Temple Stuart', 'Our Story Is Still Being Written'], 'the three headings, in his order');
  // HOME-ABOUT-01 (2026-11-12): each paragraph's class is the port's. Until then: count(html, 'text-base leading-relaxed text-text-primary').
  assert.equal(count(html, '<p class="ts-about-part__text">'), 20, 'twenty paragraphs: four, seven, nine');
  assert.equal(count(html, '<blockquote'), 3, 'three quotes');
  assert.equal(count(html, '</blockquote></div>'), 3, 'each quote is the last thing in its section');
  for (const gone of ['<ol', '<li', 'grid', 'rounded-lg', 'HOW I GOT HERE', '— Alex', 'STOP 0', 'None of the blogs']) assert.equal(count(html, gone), 0, `no "${gone}" — no grid, no card, no timeline, nothing of the old story`);
});

// ── T4 · THE SOURCE ──────────────────────────────────────────────────────────

test('T4 the section and the band type none of the words; the section holds no state, no fetch, no clock and no hex; the leaf is pure and imports nothing; nothing of the old story is left (HOME-BRIEF-02, 2026-11-10)', () => {
  const section = code(SECTION);
  const band = code(EXPERIENCES_SECTION);
  // Whitespace collapsed, so a word retyped as JSX text broken across lines is still found.
  const flatSection = section.replace(/\s+/g, ' ');
  const flatBand = band.replace(/\s+/g, ' ');
  const words = [ABOUT_US_HEADING, STOP_ZERO_PLACE, STOP_ZERO_DATES, ...STOP_ZERO_STORY.flatMap((part) => [part.heading, ...part.paragraphs, part.quote])];
  assert.equal(words.length, 3 + 3 + 20 + 3, 'the heading, the place, the dates; three headings, twenty paragraphs, three quotes');
  for (const w of words) {
    assert.ok(!flatSection.includes(w), `StopZeroSection does not type "${w.slice(0, 40)}"`);
    assert.ok(!flatBand.includes(w), `ExperiencesSection does not type "${w.slice(0, 40)}"`);
  }
  assert.match(section, /import \{ ABOUT_US_HEADING \} from '@\/lib\/homeActWords';/, 'the heading, from the headings leaf');
  assert.match(section, /import \{ STOP_ZERO_ANCHOR, STOP_ZERO_DATES, STOP_ZERO_PLACE, STOP_ZERO_STORY \} from '@\/lib\/stopZeroWords';/, 'the text, from its leaf');
  // HOME-BRIEF-02 (Alex, 2026-11-10): the band's WHY EVENTS FIRST paragraph and its "Read my story ↓" link went — it reads this leaf no more, and links to Stop 0 nowhere.
  assert.doesNotMatch(band, /stopZeroWords|STOP_ZERO_ANCHOR|EVENTS_STORY_|READ_MY_STORY|EXP\.story/, 'the band reads nothing of Stop 0\'s leaf');
  for (const gone of ['WHY EVENTS FIRST', 'Read my story', 'In 5th grade']) assert.ok(!flatBand.includes(gone) && !code(WORDS).includes(gone), `"${gone}" is typed in neither the band nor the leaf`);
  assert.ok(!section.includes('stop-0') && !band.includes('stop-0'), 'the anchor is the leaf\'s, never retyped — in either file, in any form');
  // HOME-ABOUT-01 (2026-11-12): the section wears the port's class (src/app/globals.css .ts-about). Until then: className="w-full border-b border-border bg-bg-terminal".
  assert.match(section, /<section id=\{STOP_ZERO_ANCHOR\} aria-label="About us" className=\{STOP\.section\}>/, 'the section takes its id from the leaf');
  assert.match(section, /\n {2}section: 'ts-about',\n/, 'the section\'s class is the port\'s, and only that');
  assert.match(section, /<h2 className=\{STOP\.h2\}>\{ABOUT_US_HEADING\}<\/h2>/, 'the h2 is the headings leaf\'s');
  // HOME-ABOUT-01 (2026-11-12): the quote is drawn as its two curly marks and its words (quoteParts). Until then: <blockquote className={STOP.quote}>{part.quote}</blockquote>.
  assert.match(section, /<blockquote className=\{STOP\.quote\}><span className=\{STOP\.mark\}>\{quote\.open\}<\/span>\{quote\.words\}<span className=\{STOP\.mark\}>\{quote\.close\}<\/span><\/blockquote>\s*<\/div>/, 'the quote is the last thing its section draws');
  assert.match(section, /const quote = quoteParts\(part\.quote\);/, 'its marks and words are the leaf\'s quote, split');
  assert.doesNotMatch(section, /\buse(State|Effect|Reducer|Ref|Router|SearchParams)\b|\bfetch\s*\(|new Date\(|Date\.now\(|toLocale|\bIntl\.|localStorage|sessionStorage|document\.cookie/, 'no state, no fetch, no clock, no storage');
  assert.doesNotMatch(section, /#[0-9a-fA-F]{3,8}\b/, 'zero new hex');
  assert.doesNotMatch(section, /stopZeroTimeline|WAS_HERE|<ol\b|<li\b|\bgrid\b|STOP\.card/, 'no timeline, no list, no grid, no card');
  const leaf = code(WORDS);
  assert.doesNotMatch(leaf, /from 'react'|\bfetch\s*\(|new Date\(|Date\.now\(|toLocale|\bIntl\.|process\.env/, 'the leaf is pure');
  assert.doesNotMatch(leaf, /\bimport\b|\brequire\(/, 'the leaf imports nothing — the timeline\'s three imports went with it');
  assert.doesNotMatch(leaf, /STOP_ZERO_(EYEBROW|HEADLINE|LETTER|QUOTE|SIGNATURE|TIMELINE_LABEL)|FIRST_COMMIT_ON|stopZeroTimeline/, 'the old story\'s exports are gone');
});

// ── T5 · LANDING ─────────────────────────────────────────────────────────────

test('T5 Landing mounts the letter NOWHERE and imports it nowhere (HOME-TRIM-01, 2026-11-15): the About Us band stands in its seat, directly between the travel block and MY TRIP, its import on the ExperiencesSection import\'s line; /about\'s page mounts the letter, once. (Until then: "T5 Landing mounts the section once, directly between the travel block and MY TRIP (HOME-TRAVEL-01, 2026-11-12: the guest\'s strip is a card inside the travel block; HOME-FINISH-02, 2026-11-10: directly under the guest\'s strip until then), and its import rides the ExperiencesSection import\'s line")', () => {
  const landing = code(LANDING);
  assert.equal(count(landing, STOP_ZERO_MOUNT) + count(landing, '<StopZeroSection') + count(landing, 'StopZeroSection'), 0, 'the letter is mounted nowhere on the home page, and its file is named nowhere in the page\'s code'); // HOME-TRIM-01 (2026-11-15): until then assert.equal(count(landing, STOP_ZERO_MOUNT), 1, 'mounted once')
  assert.equal(count(landing, ABOUT_BAND_MOUNT), 1, 'the About Us band, mounted once'); assert.equal(count(landing, '<AboutBand'), 1, 'and no second mount of it, however it is written'); // until then: assert.equal(count(landing, '<StopZeroSection'), 1)
  // HOME-ORDER-01 (2026-11-10): Alex's order — Stop 0 sits directly under the DONE-FOR-YOU section now, still directly above MY TRIP (HOME-TRIM-01, 2026-11-15: that held until then; the About Us band stands above MY TRIP now, and Stop 0, the letter, on /about). Until then it sat
  // directly under the experiences mount ('the experiences → stop 0: a comment between, nothing else').
  // HOME-FINISH-02 (Alex, 2026-11-10 20:56): PLAN → BUILD → EXPLORE — DONE-FOR-YOU moved above the travel block, so Stop 0 sits directly under the
  // guest's strip now. Until then: 'experiences → … → DONE-FOR-YOU → stop 0 → my trip', with "DONE-FOR-YOU's </section> → stop 0: a comment between".
  const experiences = landing.indexOf(EXPERIENCES_MOUNT);
  assert.equal(count(landing, DONE_FOR_YOU_OPEN), 1, 'the DONE-FOR-YOU section, once');
  const doneForYou = landing.indexOf(DONE_FOR_YOU_OPEN);
  // HOME-TRAVEL-01 (Alex, 2026-11-12): the guest's strip is the trip card under the booking box, INSIDE the travel block (LandingBookingSection.tsx
  // renders it), so Stop 0's upper neighbour is the travel block's close. Until then: count(landing, GUEST_STRIP_MOUNT) === 1 ('the guest's strip, once'),
  // 'DONE-FOR-YOU → experiences → the guest's strip → stop 0 → my trip' and "the guest's strip → stop 0: a comment between, nothing else". HOME-TRIM-01 (2026-11-15): Stop 0, the letter, left the page; the About Us band took its seat, under the travel block's close and over MY TRIP ("so Stop 0's upper neighbour is the travel block's close" until then).
  assert.equal(count(landing, GUEST_STRIP_MOUNT), 0, 'the guest\'s strip has no mount of its own on the page');
  const travelEnd = landing.indexOf('</section>', experiences) + '</section>'.length;
  const band = landing.indexOf(ABOUT_BAND_MOUNT); // HOME-TRIM-01 (2026-11-15): const stopZero = landing.indexOf(STOP_ZERO_MOUNT) until then
  const myTrip = landing.indexOf(MY_TRIP_MOUNT);
  assert.ok(doneForYou > -1 && experiences > doneForYou && travelEnd > experiences && band > travelEnd && myTrip > band, 'DONE-FOR-YOU → experiences (the trip card under them) → the About Us band → my trip'); // HOME-TRIM-01 (2026-11-15): '… → stop 0 → my trip' until then, on stopZero
  assert.match(landing.slice(travelEnd, band), ONLY_COMMENTS, "the travel block's </section> → the About Us band: a comment between, nothing else"); // until then: "the travel block's </section> → stop 0: a comment between, nothing else"
  assert.match(landing.slice(band + ABOUT_BAND_MOUNT.length, myTrip), ONLY_COMMENTS, 'the About Us band → my trip: a comment between, nothing else'); // until then: 'stop 0 → my trip: a comment between, nothing else'
  const imports = landing.split('\n').filter((l) => l.includes("import AboutBand from './AboutBand';")); // HOME-TRIM-01 (2026-11-15): "import StopZeroSection from './StopZeroSection';" until then
  assert.equal(imports.length, 1, 'imported once'); assert.equal(count(code('src/app/about/page.tsx'), STOP_ZERO_MOUNT), 1, 'and the letter is mounted once, by /about\'s page');
  assert.match(imports[0], /^import ExperiencesSection from '\.\/ExperiencesSection'; import AboutBand from '\.\/AboutBand';\s*$/, 'the band\'s import shares the ExperiencesSection import\'s line, where the letter\'s stood'); // HOME-TRIM-01 (2026-11-15): until then the pattern had import StopZeroSection from './StopZeroSection' in the second import's place, and the message read: the import shares the ExperiencesSection import's line
});

// ── T6 · THE EVENTS BAND — RETIRED ───────────────────────────────────────────
// HOME-BRIEF-02 (Alex's home page brief, 2026-11-10): T6 held the events band's one link to "#stop-0" — "Read my story ↓", in the ruled line
// directly before the closing line, on an event chip, a season chip and the refused view. That paragraph and its link left the band, and
// their three words left src/lib/stopZeroWords.ts, so there is nothing left for it to hold. T4 holds that the band reads nothing of this leaf.
