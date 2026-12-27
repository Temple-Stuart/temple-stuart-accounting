/**
 * HOME-LINES-01 (Alex, 2026-11-08 15:36 · 15:40 · 16:18) — Temple Stuart's two lines go live.
 *
 *   T1 the words — src/lib/brandLines.ts: the four exports, exact; SITE_DESCRIPTION is derived;
 *   T2 the hero — Landing.tsx imports COMPANY_LINE and HERO_SUBLINE and types none of their words;
 *      the h1 renders the three lines and the subline renders HERO_SUBLINE — HERO-CREST-01 (Alex, design canvas,
 *      2026-11-11): each line a <span>, the third gold by the stylesheet (the third in the wash until then);
 *      HERO-CASTLE-01 (2026-12-27): the import holds COMPANY_LINE alone and the hero draws no subline — the castle hero is the crest, the
 *      three sentences and the two asks; HERO_SUBLINE stays in the leaf (T1), read by SITE_DESCRIPTION, and Landing.tsx names it nowhere;
 *   T3 the experience line's home — HOME-FINISH-02 (Alex, 2026-11-10 20:56): it heads nothing on the home page now.
 *      The travel section opens at the pillar's heading ("Explore the World.") and its paragraph, then the booking box;
 *      the promise and the Events panel's two opening lines are gone — the panel opens at its chips' label. The line
 *      stays exported from the leaf (T1), with no reader. Until then —
 *      HOME-BRIEF-03 (Alex, 2026-11-10): the ONE travel-and-experiences header in
 *      Landing.tsx — an h2 holding EXPERIENCE_LINE on one line, then the PROMISE, then the travel sentence; the band
 *      (ExperiencesView, rendered) repeats no headline: its eyebrow, then SUBHEAD. (Until then the band rendered the
 *      line as its own h2, the third in the wash, then the PROMISE paragraph, then SUBHEAD.)
 *   T4 the page description — layout.tsx reads SITE_DESCRIPTION three times and types none (and the title, Alex's call
 *      since OG-CREST-01, 2026-11-12, is "Temple Stuart | Connect, Create, Control");
 *   T5 the link preview — OG-CREST-01 (Alex, 2026-11-12): opengraph-image.tsx draws the hero's crest and renders no line,
 *      and types none of their words (src/lib/__tests__/ogCrest01.test.ts holds what it draws). Until then it rendered
 *      COMPANY_LINE, the third in #eae7f2, no "Modules" (#eae7f2 was the hero's wash until HERO-CREST-01, 2026-11-11);
 *   T6 the retired line — no code under src/ carries it, and its two dead files are gone.
 *
 * Every text check reads code() — the comments that quote the retired line are history and stay.
 * No line number and no file length is pinned here. No live call, no database, no clock.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { code } from '../sourceText';
import { COMPANY_LINE, EXPERIENCE_LINE, HERO_SUBLINE, SITE_DESCRIPTION } from '../brandLines';
import { EXPERIENCES, EXPERIENCE_CATEGORIES } from '../experiences'; // EVENTS-05 (2026-11-11): the leaf's categories — the render below names the first one itself
import { EXPLORE_PILLAR } from '../homeActWords';
import { ExperiencesView, INTO_LABEL } from '@/components/landing/ExperiencesSection'; // EVENTS-05 (2026-11-11): DEFAULT_INTO left the section — no category is chosen for the visitor

Object.assign(globalThis, { React });

const WORDS = 'src/lib/brandLines.ts';
const LANDING = 'src/components/landing/Landing.tsx';
const EVENTS_PANEL = 'src/components/landing/ExperiencesSection.tsx';
const LAYOUT = 'src/app/layout.tsx';
const PREVIEW = 'src/app/opengraph-image.tsx';
const THIS_FILE = 'src/lib/__tests__/homeLines01.test.ts';
const DELETED = ['src/components/sections/HeroSection.tsx', 'src/app/api/og/home/route.tsx'];
const ROOT = resolve(__dirname, '../../..');

const asHtml = (s: string) => s.replace(/'/g, '&#x27;');
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ── T1 · THE WORDS ───────────────────────────────────────────────────────────

test('T1 the four exports are the exact words, and SITE_DESCRIPTION is the company line and the subline, derived', () => {
  assert.deepEqual([...COMPANY_LINE], ['Connect your world.', 'Create your freedom.', 'Control your future.']); // HOME-BRIEF-02 (Alex, 2026-11-10): lines two and three switched — ['Connect your world.', 'Control your future.', 'Create your freedom.'] until then
  assert.deepEqual([...EXPERIENCE_LINE], ['Plan your escape.', 'Build your income.', 'Explore the world.']);
  // HOME-BRIEF-02 (Alex, 2026-11-10): the hero's new sentence — 'One system for your money, your days and your books — so every number can be traced back to what actually happened.' until then.
  assert.equal(HERO_SUBLINE, "Whether you're managing your personal finances, running a business, managing investments, or planning a trip for business or pleasure — Temple Stuart brings your plans, budgets, and financial records together so you can see the whole picture.");
  assert.equal(SITE_DESCRIPTION, "Connect your world. Create your freedom. Control your future. Whether you're managing your personal finances, running a business, managing investments, or planning a trip for business or pleasure — Temple Stuart brings your plans, budgets, and financial records together so you can see the whole picture.");
  assert.match(code(WORDS), /export const SITE_DESCRIPTION = `\$\{COMPANY_LINE\.join\(' '\)\} \$\{HERO_SUBLINE\}`;/, 'derived, never retyped');
  assert.doesNotMatch(code(WORDS), /\bimport\b|\brequire\(/, 'pure, no imports — a leaf any runtime can read (the preview image read it on the edge until OG-CREST-01)');
});

// ── T2 · THE HERO ────────────────────────────────────────────────────────────

test('T2 the hero renders COMPANY_LINE and HERO_SUBLINE from src/lib/brandLines.ts and types none of their words (HERO-CASTLE-01, 2026-12-27: COMPANY_LINE alone — the castle hero draws no subline, and Landing.tsx names HERO_SUBLINE nowhere)', () => {
  const landing = code(LANDING);
  // HOME-BRIEF-04 (Alex, 2026-11-10 19:00): the line lost PlansSection — the home page's offer is the how-to, and /pricing mounts the plans. Until
  // then: /import PlansSection from '@\/components\/offer\/PlansSection'; import \{ COMPANY_LINE, HERO_SUBLINE \} from '@\/lib\/brandLines';/
  // ('the import rides an existing line — every line above :1807 stays').
  // HERO-CASTLE-01 (2026-12-27): re-pointed — COMPANY_LINE alone, the subline's name gone from the import with its paragraph. Until then:
  // /^import \{ COMPANY_LINE, HERO_SUBLINE \} from '@\/lib\/brandLines';/m ('the import, on the line it has always stood on — alone now').
  assert.match(landing, /^import \{ COMPANY_LINE \} from '@\/lib\/brandLines';/m, 'the import, on the line it has always stood on — COMPANY_LINE alone');
  assert.doesNotMatch(landing, /PlansSection/, 'the plans section is not imported here');
  // HERO-CREST-01 (Alex, design canvas, 2026-11-11): the hero as drawn (design-refs/hero-crest-01/Hero-Reference.html) — the three sentences are
  // three <span>s, which the stylesheet stacks and whose last it inks gold (.ts-hero__title span, src/app/globals.css); the subline wears its own
  // class. Until then the h1 was '<h1 className="text-4xl sm:text-6xl font-bold leading-tight tracking-tight mb-6 text-ts-white">' holding
  // {COMPANY_LINE[0]}<br />, {COMPANY_LINE[1]}<br /> and '<span className="text-brand-purple-wash">{COMPANY_LINE[2]}</span>' ('the h1 keeps its
  // class; the first two lines each break, the third wears the wash'), and the subline '<p className="mb-6 max-w-xl text-base text-white/70">'.
  assert.match(
    landing,
    /<h1 className="ts-hero__title" id="hero-title">\s*<span>\{COMPANY_LINE\[0\]\}<\/span>\s*<span>\{COMPANY_LINE\[1\]\}<\/span>\s*<span>\{COMPANY_LINE\[2\]\}<\/span>\s*<\/h1>/,
    'the h1 holds the three sentences in order, a <span> each — the third is the last child, the one the stylesheet inks gold',
  );
  // HERO-CASTLE-01 (2026-12-27): re-pointed — the hero draws no subline. Until then this line matched the paragraph that wore ts-hero__subline and
  // held {HERO_SUBLINE} ('the subline is HERO_SUBLINE'). heroCastle01 C4 holds the band as it stands now.
  assert.doesNotMatch(landing, /ts-hero__subline|HERO_SUBLINE/, 'the hero draws no subline: its class is worn nowhere and its name is read nowhere in Landing.tsx');
  for (const words of [...COMPANY_LINE, HERO_SUBLINE, 'Temple Stuart brings your plans']) { // HOME-BRIEF-02 (2026-11-10): the new subline's own words ('One system for your money' until then)
    assert.ok(!landing.includes(words), `Landing.tsx's code types "${words}" — it reads src/lib/brandLines.ts`);
  }
});

// ── T3 · THE EXPERIENCE LINE'S HOME ──────────────────────────────────────────

test('T3 (HOME-FINISH-02, 2026-11-10) the travel section opens at the pillar\'s heading and its paragraph, then the booking box — the experience line, the promise and the travel sentence are gone from Landing; the Events panel opens at its chips\' label — no headline and no opening lines of its own', () => {
  // HOME-FINISH-02 (Alex, 2026-11-10 20:56): "Purple title → Approved description → Existing functionality … No additional promotional headings or
  // explanatory paragraphs between these elements." Until then (HOME-BRIEF-03, Alex, 2026-11-10 18:09 · 18:15) this test held the ONE
  // travel-and-experiences header in Landing, in this order: the label '>TRAVEL BOOKING &amp; EXPERIENCES</p>'; the h2
  // '<h2 className="mt-3 text-2xl sm:text-3xl font-medium tracking-tight text-brand-purple">{EXPERIENCE_LINE.join(' ')}</h2>' (the line imported on
  // a line of its own from '@/lib/brandLines'); the promise '<p className="mt-2 text-lg font-semibold text-text-primary">{PROMISE}</p>' right
  // under it (PROMISE = 'Book the experience, not just the destination.', imported from './ExperiencesSection'); the travel sentence
  // 'Search &amp; book travel — free today, no account needed.' in '<p className="mt-2 text-sm text-text-secondary">'; then the booking box — and
  // the band's own first two children, EYEBROW then SUBHEAD, before the chips' label. (Before HOME-BRIEF-03 the band rendered the line itself: an h2
  // 'mt-3 text-3xl sm:text-5xl font-bold leading-tight tracking-tight text-ts-white' holding the three lines, the PROMISE under it, then SUBHEAD.)
  assert.equal(EXPERIENCE_LINE.join(' '), 'Plan your escape. Build your income. Explore the world.', 'the three sentences stand in the leaf (T1 holds its exports) — no reader on the home page now');
  // PILLAR-NAMES-01 (Alex, 2026-11-11: "Financial Software | Professional Services | Travel Marketplace — these will replace Plan your Escape /
  // Build your Income / Explore the World"): the third pillar's name, and no full stop — 'Explore the World.' until then. His paragraph is untouched,
  // and so is the experience line above: it is another thing, in sentence case, and still has no reader on the home page.
  assert.equal(EXPLORE_PILLAR.heading, 'Travel Marketplace');
  assert.deepEqual([...EXPLORE_PILLAR.paragraphs], ['Discover events and experiences worth traveling for, find flights and places to stay, and book the journey that gets you there.'], 'his paragraph, word for word');
  const landing = code(LANDING);
  assert.match(landing, /^import \{ EXPLORE_PILLAR \} from '@\/lib\/homeActWords';\s*$/m, 'the pillar\'s words, imported on a line of its own');
  for (const gone of ['EXPERIENCE_LINE', 'PROMISE', 'SAVE_TRIPS_LINE']) assert.ok(!landing.includes(gone), `Landing.tsx no longer reads ${gone}`);
  // HOME-TRAVEL-01 (Alex, 2026-11-12): the heading and its line wear the reference's .ts-tm__title and .ts-tm__lede, the pillars' size — until then
  // 'text-2xl sm:text-3xl font-medium tracking-tight text-brand-purple' and 'mt-3 max-w-3xl text-base text-text-secondary'; and the booking mount is
  // handed the server's day, for the trip card under the box — '<LandingBookingSection onRequireAuth={onRequireAuth} events={…} />' until then.
  const steps = [
    '<h2 id={DEMO_ANCHOR} className="ts-tm__title">{EXPLORE_PILLAR.heading}</h2>',
    '{EXPLORE_PILLAR.paragraphs.map((words) => <p key={words} className="ts-tm__lede">{words}</p>)}',
    '<LandingBookingSection onRequireAuth={onRequireAuth} today={today} events={<ExperiencesSection today={today} />} />', // HOME-BRIEF-04 (Alex, 2026-11-10 19:00): the booking box carries the catalog as its Events panel — '<LandingBookingSection onRequireAuth={onRequireAuth} />' until then
  ];
  for (const step of steps) assert.equal(landing.split(step).length - 1, 1, `${step} — once`);
  const at = steps.map((step) => landing.indexOf(step));
  assert.deepEqual(at, [...at].sort((a, b) => a - b), 'the heading → the paragraph → the booking box');
  assert.match(landing.slice(at[0] + steps[0].length, at[1]), /^\s*$/, 'the paragraph right under the heading');
  assert.match(landing.slice(at[1] + steps[1].length, at[2]), /^\s*$/, 'the booking box right under the paragraph — nothing between');
  for (const words of [...EXPERIENCE_LINE, EXPLORE_PILLAR.heading, ...EXPLORE_PILLAR.paragraphs, 'Book the experience, not just the destination.', 'TRAVEL BOOKING', 'EXPLORE TRAVEL', 'Search &amp; book travel', 'One trip holds everything', 'Create a free account to save your trips.', 'NO ACCOUNT NEEDED']) {
    assert.ok(!landing.includes(words), `Landing.tsx does not type "${words}"`);
  }
  // the Events panel: no headline of its own (HOME-BRIEF-03) and — HOME-FINISH-02 — no opening lines: its first child is the chips' label, with no
  // margin over it (until then: '<p class="[^"]*">EYEBROW</p><p class="[^"]*">SUBHEAD</p><p class="[^"]*">', the label wearing mt-8)
  const html = renderToStaticMarkup(React.createElement(ExperiencesView, { rows: EXPERIENCES, today: '2026-11-08', choice: { category: EXPERIENCE_CATEGORIES[0].id }, onPick: () => {} })); // EVENTS-05 (2026-11-11): the leaf's first category, named here — DEFAULT_INTO until then
  assert.equal((html.match(/<h2/g) ?? []).length, 0, 'the panel renders no h2');
  assert.ok(!html.includes('Book the experience, not just the destination.') && EXPERIENCE_LINE.every((line) => !html.includes(line)), 'neither the promise nor the experience line');
  // HOME-TRAVEL-01 (2026-11-12): the label in the reference's .ts-tm-label — until then 'font-mono text-xs lg:text-[10px] font-semibold uppercase
  // tracking-wider text-text-faint'.
  assert.match(html, new RegExp(`^<section id="events" aria-label="Book the experience"[^>]*><p class="ts-tm-label">${esc(asHtml(INTO_LABEL))}</p>`), 'the panel opens at the chips\' label; the id and the aria-label unchanged');
  for (const gone of ['THE BEST EXPERIENCES ON EARTH', 'Pick what you']) assert.ok(!html.includes(gone), `the panel no longer draws "${gone}…"`);
  const panel = code(EVENTS_PANEL);
  for (const gone of ['EYEBROW', 'SUBHEAD', 'PROMISE', 'EXP.eyebrow', 'EXP.sub', 'THE BEST EXPERIENCES ON EARTH', 'Book the experience, not just the destination.']) assert.ok(!panel.includes(gone), `${gone} left the panel's code with its last reader`);
});

// ── T4 · THE PAGE DESCRIPTION ────────────────────────────────────────────────

test('T4 layout.tsx reads SITE_DESCRIPTION for all three descriptions and types none', () => {
  const layout = code(LAYOUT);
  assert.match(layout, /import \{ SITE_DESCRIPTION \} from "@\/lib\/brandLines";/);
  assert.equal((layout.match(/description: SITE_DESCRIPTION,/g) ?? []).length, 3, 'the page, Open Graph and Twitter');
  assert.equal((layout.match(/description:/g) ?? []).length, 3, 'no fourth description');
  assert.doesNotMatch(layout, /description:\s*["'`]/, 'no description typed');
  assert.doesNotMatch(layout, /Nine modules/i);
  // OG-CREST-01 (Alex, 2026-11-12): "instead of founders back office... i want it to say : Connect, Create, Control" — his
  // call, made. Until then: /title: "Temple Stuart \| Founder's Back Office"/ ('the title is unchanged — Alex's call, not made').
  assert.match(layout, /title: "Temple Stuart \| Connect, Create, Control"/, 'the title — Alex\'s call, made (OG-CREST-01)');
});

// ── T5 · THE LINK PREVIEW ────────────────────────────────────────────────────

// OG-CREST-01 (Alex, 2026-11-12: "instead of the connect yur world. Create your freedom. Control your future... I wanna see
// like this image from the hero"): the preview is the hero's crest on the hero's ground, with no words — what it draws is
// src/lib/__tests__/ogCrest01.test.ts's. Until then T5 was 'opengraph-image.tsx renders COMPANY_LINE — the third in the
// lavender wash, the hero's own until HERO-CREST-01 — and no Modules stat': the import from '@/lib/brandLines',
// {COMPANY_LINE[k]} for k = 0, 1, 2, the third in a <span> wearing '#eae7f2', no "Modules", ">Plaid<" and ">Bank Sync<",
// and none of the line's words typed.
test('T5 opengraph-image.tsx renders no line — the company line left the link preview with OG-CREST-01 — and types none of the words', () => {
  const preview = code(PREVIEW);
  assert.doesNotMatch(preview, /brandLines|COMPANY_LINE|EXPERIENCE_LINE|HERO_SUBLINE|SITE_DESCRIPTION/, 'the preview reads no line');
  for (const words of [...COMPANY_LINE, ...EXPERIENCE_LINE, HERO_SUBLINE]) assert.ok(!preview.includes(words), `"${words.slice(0, 24)}" is not typed`);
  assert.ok(!preview.includes('Modules'), 'the "9 / Modules" stat stays gone');
});

// ── T6 · THE RETIRED LINE ────────────────────────────────────────────────────

test('T6 no code under src/ carries the retired line, and its two dead files are gone', () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const abs = join(dir, name);
      if (statSync(abs).isDirectory()) walk(abs);
      else if (/\.tsx?$/.test(name)) files.push(relative(ROOT, abs));
    }
  };
  walk(resolve(ROOT, 'src'));
  assert.ok(files.includes(LANDING) && files.includes(WORDS), 'the walk reaches the files it judges');
  const carriers = files
    .filter((f) => f !== THIS_FILE)
    .filter((f) => { const body = code(f); return body.includes('Track your money') || body.includes('Live smarter'); });
  assert.deepEqual(carriers, [], 'the retired line left every file that renders or serves it');
  for (const f of DELETED) assert.equal(existsSync(resolve(ROOT, f)), false, `${f} is deleted`);
  assert.equal(existsSync(resolve(ROOT, 'src/app/api/og/route.tsx')), true, 'the trip RSVP preview stays');
});
