import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * OG-CASTLE-01 (Alex, 2026-12-28) — THE LINK PREVIEW IS THE CASTLE CARD, A FINISHED PICTURE THIS ROUTE HANDS OUT.
 *
 * THE CARD is one file, public/brand/share-card.jpg, 1200 × 630: the castle hero's picture along its foot, the band's
 * own colour above that, and the crest beside the company's name, the two in the crest's gold. Its record is
 * design-refs/og-castle-01/README.md: what it shows, how it was made, its size and its digest. It was made once,
 * outside the repo, and nothing here rebuilds it.
 *
 * THIS ROUTE reads that file and answers with its bytes, every one and unchanged, at the address the card has always
 * had, /opengraph-image. It draws nothing: no element, no colour, no layout.
 *
 * WHY A FILE. next/og, which drew the card until this step, writes PNG and no other kind, and it does not read the
 * hero's WebP: it can neither draw this picture nor write it light enough for the chat apps that drop a heavy one. The
 * weights are in the record.
 *
 * THE RUNTIME is Node.js, the default, and nothing here is dynamic, so the file is read once, at build: a card that is
 * missing or unreadable fails the build, never a request. There is no second source and no stand-in.
 *
 * THE WORDS. The company's name is part of the picture. The title printed with the card is layout.tsx's. The alt says
 * what the picture shows, in the same words as the image entry in layout.tsx.
 *
 * THE NOTE UNDER THIS ONE is OG-CREST-01's, as written: the record of the card that step drew. What it says is drawn
 * (the crest file, the violet ground, the bloom) is not drawn any more.
 */
/**
 * OG-CREST-01 (Alex, 2026-11-12) — THE LINK PREVIEW IS THE HERO'S CREST.
 *
 * Alex, with a screenshot of the card iMessage drew for a templestuart.com link and a crop of the live hero beside it:
 * "for the image it shows... instead of the connect yur world. Create your freedom. Control your future... I wanna see
 * like this image from the hero". The crop is the crest on the hero's violet ground and nothing else, so this card is
 * that and nothing else. It carries no words: the card's words are its title, which layout.tsx holds and the client
 * prints with the picture.
 *
 *   · THE CREST — public/brand/hero-crest-desktop.svg, the hero's own file from 1024px (design-refs/hero-crest-01/
 *     README.md: "Use them as files. Never redraw, trace, simplify or hand-edit them."), read whole and drawn as an <img>.
 *     Its canvas is 3600 × 2000 units with the crest centred on x = 1800. It is drawn CREST_W wide, centred, the plume's
 *     top PLUME_MARGIN below the frame's top; the frame's foot cuts the lowest feathers about where the hero's band cuts
 *     them at the approved 1440 × 900 artboard (≈ 1488 of the file's 2000 units here, ≈ 1495 there).
 *   · THE GROUND — .ts-hero's three layers (src/app/globals.css), each colour the value of its --ts-hero-* token, typed
 *     because ImageResponse reads no stylesheet; src/lib/__tests__/ogCrest01.test.ts holds each one to its token. The
 *     sweep is the hero's as written. The bloom sits on the crest's middle (the file's centre), its radii the hero's at
 *     1440 × 900 — min(48vw, 700px) × 62% of the 880px band = 691.2 × 545.6px, around a crest drawn 2628px wide — scaled
 *     with the crest. The orchid corner is the hero's at the frame's own size: min(46vw, 680px) is 46% of 1200px. Every
 *     alpha is written rgba(r, g, b, a): next/og (satori 0.15.2) takes rgb(r g b / a) without an error and draws the
 *     wrong colour.
 *
 * THE RUNTIME is Node.js, the default, so the crest is read from disk — Next's documented way to use a local file in a
 * generated image. Nothing here is dynamic, so the image is drawn once, at build: a crest that is missing or unreadable
 * fails the build, never a request. It ran on the edge until this change.
 *
 * UNTIL OG-CREST-01 this card was a flat #2d1b4e with a white "TS" box, "Temple Stuart / Founder's Back Office", the
 * company line's three sentences from src/lib/brandLines.ts (the third in the wash #eae7f2) and a "Plaid / Bank Sync"
 * stat — FOUNDERS-POSITIONING-AND-OG-TRUTH, then HOME-LINES-01 (2026-11-08).
 */

export const alt = 'The Temple Stuart crest and name over a castle by the water at night';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';

export default async function Image() {
  const card = await readFile(join(process.cwd(), 'public/brand/share-card.jpg'));
  return new Response(new Uint8Array(card), { headers: { 'Content-Type': contentType } });
}
