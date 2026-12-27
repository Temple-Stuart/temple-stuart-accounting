/**
 * OG-CREST-01 (Alex, 2026-11-12) — THE LINK PREVIEW: "Connect, Create, Control", AND THE HERO'S CREST.
 *
 * Alex sent a screenshot of the card iMessage drew for a templestuart.com link — "Founder's Back Office" under a flat
 * aubergine card of the company line — with a crop of the live hero, and wrote: "can instead of founders back office... i
 * want it to say : Connect, Create, Control and for the image it shows... instead of the connect yur world. Create your
 * freedom. Control your future... I wanna see like this image from the hero?"
 *
 *   T1 the titles — layout.tsx's three end "Connect, Create, Control" and "Back Office" is in neither file; the image's
 *      alt says what the picture shows, in the same words in both files (the route's own is og:image:alt, as served);
 *   OG-CASTLE-01 (2026-12-28): T2, T3 and T4 left this file. They held the card OG-CREST-01 drew — T2 the crest file read from disk and drawn whole as one image, T3 the violet ground on its tokens, T4 the drawn PNG's pixels — and the castle card replaced it: a finished picture the route hands out. What stands now is held by ogCastle01.test.ts — K1 the card byte for byte, K2 the card by its own header, K3 the route's code, K4 the route, run.
 *
 * Source is read through code() only (the reader law). OG-CASTLE-01 (2026-12-28): no test in this file draws or runs anything now — T4 drew the image here until that step. No live call, no database, no clock.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';

const LAYOUT = 'src/app/layout.tsx';
const PREVIEW = 'src/app/opengraph-image.tsx';
// OG-CASTLE-01 (2026-12-28): re-pointed — the castle card's words, as the route and layout.tsx say them. Until that step this held the crest card's: 'The Temple Stuart crest: a gold lion on a shield, on a violet ground'.
const ALT = 'The Temple Stuart crest and name over a castle by the water at night';

const count = (text: string, part: string): number => text.split(part).length - 1;

// ── T1 · THE TITLES ──────────────────────────────────────────────────────────

test('T1 the three titles end "Connect, Create, Control", "Back Office" is in neither file, and the image\'s alt says what it shows — the same words in both', () => {
  const layout = code(LAYOUT);
  const preview = code(PREVIEW);
  assert.equal(count(layout, 'title: "Temple Stuart | Connect, Create, Control",'), 1, 'the page\'s title');
  assert.equal(count(layout, 'title: "Temple Stuart — Connect, Create, Control",'), 2, 'Open Graph\'s and Twitter\'s');
  assert.equal(count(layout, 'title:'), 3, 'no fourth title');
  for (const [file, text] of [[LAYOUT, layout], [PREVIEW, preview]]) assert.doesNotMatch(text, /Back Office/i, `${file}: "Founder's Back Office" left the link preview`);
  assert.equal(count(preview, `export const alt = '${ALT}';`), 1, 'the image\'s own alt — og:image:alt, as served');
  assert.equal(count(layout, `alt: "${ALT}",`), 1, 'layout.tsx\'s image entry says the same');
});
