# Temple Stuart — the castle hero and the white top bar (HERO-CASTLE-01) · Handoff

Approved by Alex on the design canvas, 2026-12-27. It replaces the guest landing's violet hero and glass bar (HERO-CREST-01, 2026-11-11) and the bar's one panel of four columns (HOME-MENU-01, 2026-11-16).

**What he approved is three things.** The hero is the castle picture, with the crest, the headline and the two asks on it. The code's link is a flat gold pill under Create free account. And in the top bar each name opens its own list, and only its own.

## Files in this handoff

| File | What it is |
|---|---|
| `design-refs/hero-castle-01/Hero-Reference.html` | **The spec.** Open it in a browser from inside the repo: it reads three files under `public/brand/` and one under `public/logos/`. Top: the landing, the top bar and under it the hero. Below: the same bar on a plain page. From 1024px press any name with a caret. In a narrower window press the menu button, then any row. Every value in its stylesheet is the design. |
| `design-refs/hero-castle-01/README.md` | This file. |
| `public/brand/hero-castle.webp` | The castle picture: 2076 × 677, WebP, 345,430 bytes, no metadata. It is the picture Alex supplied with the bar, the words, the button and the crest that were drawn into it taken out, and the sky relaid where they stood. Use it as a file. Never redraw, trace, crop, recolour or re-encode it. |

Three files the reference reads are in the app already and are not in the zip:

| File | Drawn as |
|---|---|
| `public/brand/temple-stuart-crest-gold.png` | the hero's crest (164 × 241; the footer's mark too, `BAR_MARK_SRC`, `src/lib/brandLockup.ts`) |
| `public/brand/temple-stuart-crest.png` | the top bar's mark (164 × 241, on its own white ground, so it stands on the white bar with no edge) |
| `public/logos/github.svg` | GitHub's mark on the pill, through a mask, in the pill's ink |

## What changes

**The hero** (`src/components/landing/Landing.tsx`, the band under the bar)
- The band is one `<div>` holding the picture and one `<section>`, the copy. Ground: the castle picture, filling the band. From 1024px the band keeps the picture's own shape (2076 : 677), so the castle at the left and the oak at the right both show. The band's own colour under the picture is `castle-sky`.
- On it, centred, top to bottom: the gold crest; the headline, three sentences on three lines, in Source Serif 4; Create free account, as words and a gold arrow, no box; the code's link, Clone it on GitHub, as a flat gold pill with GitHub's mark before the words and the outward arrow after them.
- The subline is not drawn. Nothing else stands on the picture.
- The top bar is no longer laid over the band. It stands above it.

**The top bar** (`src/components/landing/LandingHeader.tsx`, nine mounts)
- White, with one hairline under it, the same on every page that mounts it. No pill, no glass, no violet fill.
- Left: the crest on white and the name, Temple Stuart, in Source Serif 4. Middle: the three names. Right: About Us · Pricing · a short rule · Log in.
- The names, Pricing and Log in are small capitals in Inter. Log in is words and a gold arrow, no pill, in both of its modes (a button where the page has a login to open, a link to `/` where it has none).

**Each name's own list** (from 1024px)
- Each of the four names is a button with a caret. It stands in an item of its own with the one list it opens.
- The list hangs from the bar's lower edge, under its name: its left edge 24px left of the name's. About Us stands at the right, so its list hangs from its right edge instead.
- Only one list is open at a time. A name opens its own list and closes the one that is open. Pressed again, it closes its own.
- The open name carries a 2px gold rule on the bar's lower edge, and its caret turns.
- A list holds what its column held in the panel, in the same order, with the same destinations: a plan with who it is for under it; a service with its kind at its right; the code's link with the outward arrow; a foot link last, where the column has one. The column's heading is not drawn: the list hangs under its own name.

**Under 1024px**
- The bar: the crest, the name, the menu button (44 × 44), which draws a cross while the menu is open.
- The menu is a white sheet under the bar, as wide as the window. Its rows are the four names, each with a caret, then Pricing, then Log in with its arrow. A row opens its own list under it and closes the one that is open. There is no rule between the lists and Pricing: every row carries its own line.
- The hero is the phone composition: the crest, the headline and the two asks stand in the sky, and the castle stands under them. The picture keeps its own shape, 1124px wide at least, with its left edge and its foot on the band's; its top 96px fade into the band's colour.

## Strings

| | |
|---|---|
| Unchanged | the headline (`COMPANY_LINE`, `src/lib/brandLines.ts`) · `Create free account` · `Clone it on GitHub` · the four names · every word and destination in `BAR_MENU` (`src/components/landing/LandingHeader.tsx`) · `Pricing` · `Log in` · `Open menu` · `Close menu` |
| New, in the bar | `Temple Stuart`, in title case: the bar's own name. The footer keeps the capitals (`BAR_WORDMARK`). |
| Gone from the hero | the subline. `HERO_SUBLINE` stays in its leaf: it still ends the site's description (`SITE_DESCRIPTION`). |
| Gone from the bar | the four column headings inside the panel · the phone menu's rule |

## Tokens

New with this design. Three.

| Token | Value | Used for |
|---|---|---|
| `castle-navy` | `11 23 54` | the bar's ink, and at an alpha its lines, its second ink and every shadow; the GitHub pill's ink |
| `castle-sky` | `#0F2233` | the band's own colour, under the picture |
| `castle-gold` | `#E6B655` | on the picture: the arrow, the GitHub pill, the focus ring |

In the app already, read at these values. Add none of them twice.

| Token | Value | Used for |
|---|---|---|
| `hero-ink` | `#FAF8F4` | the headline, Create free account |
| `hero-gold` | `#F6C95C` | the GitHub pill under the pointer |
| `fs-white` | `255 255 255` | the bar, a name's list, the phone menu |
| `fs-gold-text` | `#8A6408` | gold on white: the arrows, the open name's rule, a foot link, a link under the pointer, the focus ring |

`castle-navy` is channels because it is always read through `rgb()`: solid as `rgb(var(--castle-navy))`, and at 0.07, 0.1, 0.2, 0.22, 0.4, 0.5 and 0.7. No hex is typed in the stylesheet outside `:root`, and every `rgb()` in it reads a token: the picture's fade is a mask, which reads its ink's alpha alone, so its ink is the navy too.

Type: **Source Serif 4** is new to the site: the bar's name at 500 and the headline at 480, with its optical-size axis, so a large size draws the display cut. Inter 500 and 600 and IBM Plex Mono 500 and 600 are loaded by `src/app/layout.tsx` already.

## Geometry

**1024px and up**
- Bar: 72px tall. Its row is the page container, 1280px with 32px sides. Mark 30 × 44. Name 27px. Names, Pricing and Log in 12px / 600 / 0.09em, each as tall as the bar. The three names 34px apart; the right group 26px apart; the rule 1 × 22.
- 1024px to 1279px: the same bar with 24px sides, tighter gaps, the name at 23px and the links at 11px.
- A list: 300px wide at least, 380px at most, 24px sides, 12px under its last row, the lower corners 14px. A row is 46px tall at least; a foot link 44px. Names 15px / 500; who a plan is for 13px; a kind in the mono, 10.5px capitals; a foot link in the mono, 12.5px.
- Band: `clamp(440px, 100vw × 677 / 2076, 760px)` tall at least. The picture covers it, centred (42% across from 1024px to 1279px).
- Crest `clamp(84px, 7.7vw, 150px)` tall. Headline `clamp(38px, 3.8vw, 72px)` / 1.02 / −0.012em. Create free account `clamp(12.5px, 0.93vw, 17px)`, 0.22em capitals, its arrow 24 × 14. The pill `clamp(36px, 2.7vw, 48px)` tall, its words `clamp(11.5px, 0.82vw, 14.5px)`, 0.14em capitals.

**Under 1024px**
- Bar: 60px tall, 16px sides. Mark 26 × 38. Name 23px.
- Menu: 16px sides. A name's row, Pricing and Log in 52px tall; a list's row 44px.
- Band: the copy starts 32px down, with 20px sides. Under it the band keeps `clamp(250px, 68vw, 300px)` for the castle.
- Crest 80px tall. Headline `min(37px, (100vw − 40px) / 9.4)`, so each sentence keeps its own line down to 340px wide. Create free account 13px, 44px tall. The pill 44px tall, its words 12px.

## Behaviour

- From 1024px: a press of a name opens its list and closes the one that is open; a press of the open name closes it. A list closes on a press of any link in it, on Escape, and on a press outside it and the four names. Escape gives focus back to the name when focus was inside its list.
- Each name says whether its own list is open (`aria-expanded`) and names it (`aria-controls`). The four lists are always in the markup, hidden while closed.
- Under 1024px: the menu button opens and closes the menu and says which it is. A row opens its list and closes the one that is open; an open row closes its own. The menu closes on a press of any link in it, on Log in, and on Escape, which gives focus back to the menu button when focus was inside the menu. Closing the menu leaves its open list as it was.
- State lives in React alone: which name's list is open, whether the phone menu is open, which of its lists is open. Nothing is stored and nothing is written to the address.
- A list is hidden by its `hidden` attribute alone. An open name wears `bar__trigger--open` and an open row of the phone menu wears `menu__row--open`: the stylesheet reads those two classes and never `aria-expanded`, because the home page's other sections are styled by that attribute and their own tests keep every other stylesheet off it.
- The ids are fixed, never generated: a name's list is `list-<page>-<key>` in the reference (`fs`, `ps`, `tm`, `about`), the phone menu `menu-<page>` and its lists `menu-<page>-<key>`. The reference draws two bars, so `<page>` is `hero` or `plain`; the app mounts one bar a page and types one base for each.

## In the reference but not on the canvas

Alex approved seven boards: the hero at 1440; the bar at 1440 with each of the four lists open; the phone at 390; the phone's menu open with one list. These were worked out in the reference and are proposals until he has seen them built:
1. **The bar on a plain page:** the same white bar, over that page's own ground.
2. **Between the boards:** the 1024px to 1279px bar; the band from 391px to 1023px, which is the phone composition; the headline under 390px.
3. **The pointer and the keyboard:** a link turns gold on white under the pointer; the pill turns a lighter gold; the focus ring is 2px gold, 3px out.
4. **Four colours are the app's own tokens**, not the canvas's: the headline's ink `#FAF8F4` for `#F9FAFA`, gold on white `#8A6408` for `#9A6F12`, a list's second ink as the navy at 0.7 for `#55607A`, the pill under the pointer `#F6C95C` for `#F0C76E`; and the shadows are the navy at an alpha. No eye will tell them apart, and the app holds three new tokens for it, not seven.

## Checked

The reference was rendered in Chromium (no other engine) at 1920 × 1080, 1440 × 900, 1366 × 768, 1280 × 720, 1100 × 800, 1024 × 768, 1023 × 768, 768 × 1024, 430 × 932, 390 × 844, 360 × 740 and 340 × 700.

At every size: no sideways scroll; nothing but the picture past the window's edge; the bar on one row; the headline on three lines. From 1024px, at each size: each name pressed in turn shows its own list and no other; the list hangs from the bar's lower edge inside the window; every row is 44px tall or more; the open name pressed again closes it; Escape, a press outside and a press of a link each close it; Escape from inside a list gives focus back to its name. Under 1024px, at each size: the menu opens as a sheet under the bar; each row shows its own list and no other; every row is 44px or more; the two asks on the picture are 44px tall; Escape closes the menu. At 390 wide, also: Log in closes the menu, and Escape from inside the menu gives focus back to the menu button.

The same twelve sizes were rendered again under Tailwind's base styles (preflight 3.4, as the app loads it): all 444 boxes of the bar and the hero are the same to half a pixel.

Contrast: on white, the lowest is gold on white, 5.37 (the navy is 17.65; the second ink 6.59). On the pill, 9.40. On the picture the headline's ground gives 11 or more over 95% of the copy's box; the brightest speck of cloud gives 2.98.

Not checked: any engine but Chromium, a real phone, a screen reader, the fonts as `next/font` serves them (the renders used the same faces from local files).

Five things to know when porting:
- **A list and the menu are hidden by the `hidden` attribute.** `.drop` is given no `display` at all, and `.menu` and `.menu__sub` are given one only on `:not([hidden])`. No class may give any of the three a `display` of its own.
- **The picture is wider than the band under 1024px, by design.** The app's base styles cap every image at its container's width; `.hero__art` sets `max-width: none` to stand against that. Keep it.
- **The serif needs its optical-size axis.** Without it the headline draws the text cut, heavier and wider than the board.
- **Two classes are computed, and no other:** the open name's and the open row's. About Us's list hangs from the right because it stands in the bar's right group, not by a class of its own.
- **The stylesheet is laid out to be ported line for line.** Its lines 34 to 283 are the design, 250 lines: `:root` stands above them and THIS PAGE'S OWN below them, and neither is ported. The port differs in four ways and no fifth: every class and every custom property takes the house prefix; `'Inter', sans-serif`, `'IBM Plex Mono', monospace` and `'Source Serif 4', serif` are the site's own three faces; GitHub's mark is read from the app's root; and the three new colours go to the app's `:root`.
