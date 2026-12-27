# Temple Stuart — The share card (OG-CASTLE-01) · Handoff

Picked by Alex in chat, 2026-12-28, the first of two drawn for him. It replaces the picture a shared templestuart.com link shows: the crest on the violet ground, which code drew at build (OG-CREST-01, 2026-11-12).

## Files in this handoff

| File | What it is |
|---|---|
| `public/brand/share-card.jpg` | **The card.** 1200 × 630, JPEG, 239,351 bytes, sha256 `a6d1af89660936f9ca2fc63f60aafcd6683ad1d5268666ae58b6df397bb77a34`. Use it as a file. Never redraw, resize, recompress or edit it. |
| `design-refs/og-castle-01/README.md` | This record. |

There is no reference page: the card is a picture, and the picture is the spec.

## What the card shows

- **The castle picture, whole, along the card's foot.** It is the castle hero's picture (HERO-CASTLE-01) at the card's width, so 1200 × 391, its left edge and its foot on the card's. Its top 102px fade into the band's own colour, castle-sky `#0F2233`, which fills the card above it. This is the phone hero's composition (design-refs/hero-castle-01/README.md: the words stand in the sky and the castle under them).
- **The crest and the name at the top left.** It is the top bar's lockup (design-refs/hero-castle-01/Hero-Reference.html, `.brand`: the mark 30 × 44 beside a 27px name, 12px apart, Source Serif 4, weight 500, letter-spacing -0.01em), every measure times 96 / 27: the mark 107 × 156 with its top left at 56, 44; the name, Temple Stuart, at 96px; 43px between them. On the card the lockup's ink runs from x 57 to 744 and from y 45 to 198.
- **Both are the crest's gold, `#F2CB6A`**: the one ink of `public/brand/temple-stuart-crest-gold.png` (design-refs/hero-crest-01/README.md), which is the mark drawn here. The name wears the same value.
- Nothing else: no line of the company's, no button, no second mark.

## How it was made

Outside the repo, once; nothing in the repo rebuilds it.

1. The ground: the cleaned castle picture the hero's WebP was cut from (2076 × 677, before WebP), scaled to 1200 wide and laid on a 1200 × 630 frame of `#0F2233` as above.
2. The lockup: set over the ground by a browser (Chromium), Source Serif 4 from its own font file, at the measures above.
3. The frame was saved at 1200 × 630 and written once as a JPEG: quality 90, no chroma subsampling (4:4:4), baseline, optimised Huffman tables, a JFIF header and no other metadata (no EXIF, no colour profile).

The card is that file. It decodes, pixel for pixel, to the frame Alex picked.

## Why a finished file, and why this weight

- next/og (0.7.2, the version Next 15.5.25 carries) drew the old card. It does not read the hero's WebP (tried: it fails), and it writes PNG and nothing else. This frame as a PNG is 1,050,950 bytes.
- Chat apps leave a preview picture out when it is too heavy. WhatsApp's own developer page asks for a picture under 600KB; site builders' support pages put the limit that works near 300 KB. The card OG-CREST-01 drew weighs 702,481 bytes as its route writes it. This one weighs 239,351.
- So the card is a JPEG, kept under 300,000 bytes, and the route hands it out unchanged.

## The route

`src/app/opengraph-image.tsx` keeps its address, `/opengraph-image`, which `src/middleware.ts` already lists as public; nothing there changes. On the default runtime it reads `public/brand/share-card.jpg` from disk and answers with those bytes and `Content-Type: image/jpeg`. Its `size` is 1200 × 630, its `contentType` is `image/jpeg`, and its `alt` is the line under Strings. It imports nothing from next/og and draws nothing.

Tried in a throwaway app on Next 15.5.25 with a route written this way: the build lists `/opengraph-image` as static; a GET answers 200 with `image/jpeg` and the file's bytes exactly; and the page's `og:image:type`, `og:image:alt`, width and height come from the route's exports.

## Strings

| Where | Words |
|---|---|
| the route's `alt`, and the image entry in `src/app/layout.tsx` | The Temple Stuart crest and name over a castle by the water at night |

The page's three titles do not change.

## Not checked

How any real app draws the card (WhatsApp, iMessage, X, LinkedIn, Slack). An app that already fetched the old card may go on showing it for a while: each keeps its own copy.
