# Temple Stuart — Design System

The app speaks **one visual language on every page** — the compact Bloomberg skin
shipped on the landing. `src/lib/ds.ts` is the single source of truth: named class
constants extracted verbatim from the landing (no new hex, no new colors). Import
from `ds.ts` instead of copy-pasting Tailwind strings.

## Principles
- **Dark panel base.** `bg-panel` page → `bg-panel-surface` cards → `bg-white/5`
  insets. Light surfaces are legacy debt, migrated tab-by-tab (FD-3 roadmap).
- **Token-only.** Every value resolves to an existing token (`bg-panel*`,
  `brand-*`, white opacities). Adding a hex is a design change, not a DS change.
- **Codification, not invention.** Each constant cites its landing origin.

## The system (`src/lib/ds.ts`)

| Group | Constant | What / origin |
|---|---|---|
| **SURFACE** | `page` / `card` / `inset` / `hover` | the dark panel stack (HomeClient page, COMPACT-1 strips, trip cards) |
| | `HERO_BG` | the hero radial glow, verbatim `Landing.tsx` const |
| **TYPE** | `display` / `heading` / `body` / `microLabel` | hero scale → deck heading → body → mono micro-label |
| **TEXT** | `primary/body/secondary/muted/faint` | the `white` → `white/70` → `/60` → `/50` → `/40` ladder, with usage rules |
| **CONTROL** | `input` / `label` / `primaryButton` / `ghostButton` | the `travelSection` field/label/button consts + hero CTAs |
| | `toggleChip(active)` / `CHECKBOX` | the LandingBookingSection toggle idiom + FD-1i checkbox |
| **DATA** | `list` / `row` / `numeral` / `columnHeader` / `traceLine` | COMPACT-1 list rows, FD-3-2 tables, FD-1o cost trace |
| **LAYOUT** | `strip` / `snapRail` / `snapItem` / `stack` | the section strip, scroll-snap rail, vertical stack |

## The guest home page (FRONT-PAGE-01, 2026-12-28)
The home page of a visitor who is not signed in has a design of its own, whole, and it is no part of the system above. Its
spec is `design-refs/front-dash-01/` since FRONT-DASH-01 (Alex, design canvas, 2027-01-02): `Front-Page-Reference.html` is
the page, in every state, and the README beside it says how its hero and its Financial Software section behave, with every
figure of the sample account. The README in `design-refs/service-pay-01/`, the spec from SERVICE-PAY-01 (2026-12-29) until
then, still rules how the services behave; and the one in `design-refs/front-page-01/` still rules every other part, but for
its sections The software panel and The sample account, whose place the new README takes. The page stands in
`src/components/front-page/`, one file for each part of it, and `GuestLanding` mounts it.

Its stylesheet is `src/components/front-page/front-page.css`, the reference's own block, byte for byte. Every class opens with
`fp-` and every colour with `--fp-`, so no other page wears it: `globals.css` holds no rule of it, `src/lib/ds.ts` holds no
class of it, and nothing in it is a token of the app. A change to its look is made in the reference first and carried across.

The Financial Software section holds one window, `.fp-win`, which draws the app's own Dashboard for a sample account
(FRONT-DASH-01, 2027-01-02). It wears the app frame's ink, gray and hairline at the frame's own values: `--fp-ink`,
`--fp-gray` and `--fp-hair` are `--fr-ink`, `--fr-gray` and `--fr-line` of `src/components/shell/frame.css`, and they are set
on `.fp-win` alone, so they are no colours of the page and stand in no row of the table below. What the window holds is
sized by the window's own width, not the screen's: `container-type: inline-size`, and the sheet's `@container` blocks. Every
figure in it is worked from one table, the 22 accounts of `src/lib/sampleDashboard.ts`, which the README lists by month.

Its words are typed once, in `src/lib/frontPage.ts`, and those of its five services, with their questions and fees, in
`src/lib/frontServices.ts`. The terms those services stand on are `src/lib/serviceTerms.ts`, drawn at `/terms/services`. A
word that has a home elsewhere is read there. The window's words are the signed-in Dashboard's own; `src/lib/sampleDashboard.ts`
types each once, so that the page does not load the ledger with them, and the test holds each to its home.

Its colours, as the stylesheet's first block sets them:

| Colour | Value | Used for |
|---|---|---|
| `--fp-navy` | `#0a1e37` | the text, the buttons, the picked answer and the open tab; a pick that is in the plan; in the window, the side menu's Dashboard, the plus of a place that waits for a book, and the statement and the book that are shown |
| `--fp-night` | `#0a2038` | the ground of About Me |
| `--fp-deep` | `#061729` | the ground of the foot, and of the hero under its picture |
| `--fp-body` | `#435165` | the paragraphs and the tools' names |
| `--fp-quiet` | `#5b6979` | the small words: a tag, a date, a shut tab, what a service does not cover |
| `--fp-line` | `#dce0e4` | the hairlines on white |
| `--fp-rule` | `#c8d2d9` | the hairlines between the services |
| `--fp-pale` | `#f1f4f6` | the ground of the services, and of the foot of a plan |
| `--fp-wash` | `#e7eef5` | the span that is picked over net worth, and a round sign |
| `--fp-white` | `#ffffff` | the page, the cards, and the words on the dark grounds |
| `--fp-gold` | `#e6d6a8` | the headings on the dark grounds |
| `--fp-ring` | `#c79a4b` | the ring around what has the keyboard's focus |
| `--fp-green` | `#067a62` | in the window, a share that is up under a number and what net worth rose by; Add and Remove; a request sent |
| `--fp-plaid-r` | `#a01e27` | the woven strip under the hero, with the three below |
| `--fp-plaid-g` | `#1d5a41` | the same strip |
| `--fp-plaid-k` | `#11161c` | the same strip |
| `--fp-plaid-w` | `#efeae0` | the same strip |

FRONT-DASH-01 (2027-01-02) re-said what `--fp-navy`, `--fp-wash` and `--fp-green` are used for. No colour was added, taken
out or changed.

Its two faces are Newsreader, for the headline, the names, the quote and the trips' titles, and Inter for the rest, both with
their optical sizes. This page alone loads them (`src/components/front-page/frontFonts.ts`), through `next/font`.

`src/lib/__tests__/frontPage01.test.ts` holds the stylesheet to the reference, this table to the stylesheet, every part, in
every state, to the reference's markup, and the sample account to the README's table of accounts;
`src/lib/__tests__/servicePay01.test.ts` holds what the services ask, cost and send to the README. `src/lib/frontPageLaw.ts`
is its law at build.

## The home page's Financial Software section, under the castle hero (PLANS-CASTLE-01, 2026-12-28)
The approved design (`design-refs/plans-castle-01/`) replaces what the home page's Financial Software section drew until
now, its short view: the panel with the question, its three choices and two toggles, and the one plan the choices
picked (HOME-TRIM-02 and HOME-PLANS-05; `design-refs/home-trim-02/` and `design-refs/home-plans-05/` stay, as the
record). It is redrawn in the navy, the gold and the serif of the castle hero above it. The name of the act, What We Do,
is a small eyebrow in gold with a short rule on either side. Under the section's name and one line stand three drawings
(`public/brand/plans-personal.webp`, `plans-business.webp` and `plans-trading.webp`, each 432 by 260) to pick what you
run: Personal is always in, and a pill under each of the other two adds it or takes it out. Then your plan, on the
navy, with its three lines and the ask; then two toggles, each opening its part below — the four plans as cards, and
the tools, family by family. The design brings three colours. They are tokens, typed once in `src/app/globals.css`
`:root` as `--ts-<token>`, named and valued as the first table under Tokens in the README of the handoff:

| Token | Value | Used for |
|---|---|---|
| `plans-gold` | `242 215 158` | on the navy: the ask, the small capitals, the dashes, the picked card's foot; at 0.42 on the ground, the pill that says what is included |
| `plans-gold-rule` | `#BB9862` | the rule over your plan and over the picked card; an Add pill's line; the two rules beside What We Do |
| `plans-line` | `210 200 178` | every hairline on the ground; at 0.6 the hairlines on the navy |

That table is the handoff's own, word for word. The design also reads seven tokens the app held already, each at the
value it had: `bg` (`250 248 243`), `border` (`221 214 232`), `castle-navy` (`11 23 54`), `castle-sky` (`#0F2233`),
`fs-white` (`255 255 255`), `fs-gold-text` (`#8A6408`) and `fs-gold-deep` (`#6B4E00`). None of the seven is declared a
second time, no hex is typed in the component or in the port, and every `rgb()` in the port reads a token.

The short view (`HowToShortView`, `src/components/landing/HowToSection.tsx`) is drawn by the stylesheet of the
reference, its lines 35 to 201, ported line for line into `globals.css` under the `ts-` prefix (`.ts-plans`,
`.ts-plans-choice`, `.ts-plans-yours`, `.ts-plans-toggle`, `.ts-plans-card`, `.ts-plans-tool`, …) with three
differences, which the note over the port names. It stands as section 9, under the notes of the two blocks it replaces,
whose rules are gone. Its words and its counts are those of `src/lib/plansCastle.ts`: every new word is typed once
there, and every count is counted from the sheet. `src/lib/__tests__/plansCastle01.test.ts` holds the port equal to
`design-refs/plans-castle-01/Section-Reference.html`, the tokens to the two tables of the README, this table to the
same values, and the section, in each of its sixteen states, to the markup that the reference's own script paints.

The section's own page, `/financial-software`, keeps the look of HOME-PLANS-04: it mounts the whole view, which this
design does not touch, and the section headed The Financial Software section (HOME-PLANS-04, 2026-11-12), below, is
still its spec.

## The castle hero and the white top bar (HERO-CASTLE-01, 2026-12-27)
The approved castle design (`design-refs/hero-castle-01/`) replaces what the two designs under this section drew on the
guest landing and in the top bar: the violet band with the crest art, its subline and its gold pills; the glass pill of a
bar laid over that band; and the one panel that all four names opened. The band is now one picture
(`public/brand/hero-castle.webp`), and on it stand the crest in gold, the headline and the two asks. Every mount draws
the same bar, white, set above the band and never over it, and each of its four names opens a list of its own. The
design brings three colours. They are tokens, typed once in `src/app/globals.css` `:root` as `--ts-<token>`, named and
valued as the table in the README of the handoff:

| Token | Value | Used for |
|---|---|---|
| `castle-navy` | `11 23 54` | the bar's ink, and at an alpha its lines, its second ink and every shadow; the GitHub pill's ink |
| `castle-sky` | `#0F2233` | the band's own colour, under the picture |
| `castle-gold` | `#E6B655` | on the picture: the arrow, the GitHub pill, the focus ring |

That table is the handoff's own, word for word. The design also reads four tokens the app held already, each at the value
it had: `hero-ink` (`#FAF8F4`), `hero-gold` (`#F6C95C`), `fs-white` (`255 255 255`) and `fs-gold-text` (`#8A6408`). No
hex is typed in a component or in the port, and every `rgb()` in the port reads a token.

The hero (`Landing.tsx`) and the bar (`LandingHeader.tsx`) are drawn by the stylesheet of the reference, its lines 34 to
283, ported line for line to the foot of `globals.css` under the `ts-` prefix (`.ts-hero`, `.ts-bar`, `.ts-drop`,
`.ts-menu`, …) with four differences, which the note over the port names. `src/lib/__tests__/heroCastle01.test.ts` holds
the port equal to `design-refs/hero-castle-01/Hero-Reference.html`, the tokens to the two tables of the README, this
table to the same values, and the band and the bar, in each state, to the markup of the reference. The two notes over
the older ports stand above this one as their record; their rules are gone.

The serif is new to the site: Source Serif 4, loaded by `src/app/layout.tsx` through `next/font/google` with its
optical-size axis and read as `var(--font-serif)`. It draws the name in the bar at 500 and the headline at 480.

Five of the nineteen tokens of the crest design (the table under this section) have no reader left and stay declared:
`hero-orchid`, `hero-well`, `hero-rim-gold`, `glass-fill` and `glass-line`.

## The guest hero and the top bar (HERO-CREST-01, 2026-11-11)
The approved crest design (`design-refs/hero-crest-01/`) is a design change: it brings its own colours. They are
tokens — typed once in `src/app/globals.css` `:root` as `--ts-<token>`, mapped in `tailwind.config.ts` as the `hero`
and `glass` families — named and valued as the handoff's table. No hex is typed in a component.

| Token | Value | Used for |
|---|---|---|
| `hero-violet-1` … `-4` | `#6A33E0` · `#4D1FBC` · `#32118A` · `#210A5E` | the ground's sweep; the filled bar uses 1–3 |
| `hero-bloom` | `162 107 255` | the light behind the crest |
| `hero-orchid` | `217 70 239` | the warm corner, bottom right |
| `hero-ink` · `hero-ink-soft` · `hero-ink-nav` | `#FAF8F4` · `#E4E0F2` · `#E8E4F5` | headline, wordmark, menu rows · subline · the bar's links |
| `hero-gold` | `#F6C95C` | the headline's third sentence, link hover, focus ring |
| `hero-gold-1` … `-3` | `255 236 178` · `248 203 90` · `236 178 62` | the gold pills |
| `hero-on-gold` | `#2A0F5C` | ink on the gold pills |
| `hero-well` · `hero-rim-gold` · `hero-rim-lilac` | `#210B5C` · `#F8CB5A` · `#B9A2FF` | the secondary button's fill and rim |
| `glass-fill` · `glass-line` | `rgb(255 255 255 / 0.10)` · `rgb(255 255 255 / 0.22)` | the bar over the hero |

The hero (`Landing.tsx`) and the bar (`LandingHeader.tsx`) are drawn by the reference's own stylesheet, ported rule
for rule to the foot of `globals.css` under the `ts-` prefix (`.ts-hero`, `.ts-bar`, `.ts-pill-gold`, …) — not by
`ds.ts` constants. `src/lib/__tests__/heroCrest01.test.ts` holds the port equal to
`design-refs/hero-crest-01/Hero-Reference.html`, the tokens to the handoff README's table, and this table to the
same values. The hero and the bar are gradients and glass by this design, which comes after Direction C's ban on
gradients (`globals.css`, REPAINT-5); it changes no other surface. Since HOME-MENU-01 (2026-11-16) the bar's menu — the four names' carets, the panel and the phone menu's lists — is drawn by `design-refs/home-menu-01/`'s second stylesheet, ported after it at the foot of `globals.css` under the same prefix; it reads five of these tokens and adds none, and `src/lib/__tests__/homeMenu01.test.ts` holds it.

## The Financial Software section (HOME-PLANS-04, 2026-11-12)
The approved section (`design-refs/home-plans-04/`) — the map of the 25 tools, three plan cards and the all-three band,
under "What We Do" on the home page until HOME-TRIM-02 (2026-11-15), on /financial-software — its own page since HOME-PAGES-01 (2026-11-14) — alone since, where the home page draws its short view (`design-refs/home-trim-02/`, whose stylesheet reads no token and adds none), until HOME-PLANS-05 (2026-11-16), whose two toggles open the map's grid and the three cards with the band there again, each while it is open (`design-refs/home-plans-05/`, whose stylesheet reads five tokens the app holds — `fs-button-line`, `fs-white`, `hero-violet-3`, `hero-violet-2`, `fs-rule` — and adds none) — is a design change too. It reads fourteen tokens the app already holds (`bg`, `border`,
`gold` and the hero's violets, golds and inks) and brings seventeen: typed once in `src/app/globals.css` `:root` as
`--ts-<token>`, mapped in `tailwind.config.ts` as the `fs` family, named and valued as the handoff's table. No hex is typed
in a component, and none in the section's stylesheet.

| Token | Value | Used for |
|---|---|---|
| `fs-white` | `255 255 255` | cards, tools and switches; text on violet and teal; on the band at 0.08 and 0.5; the gold button's top light at 0.75 |
| `fs-teal` | `#0B7F73` | Trading: its fill and its ring; on white its word, line and ticks |
| `fs-teal-deep` | `#0B5F57` | Trading's switch label while off |
| `fs-teal-light` | `#8FE8DA` | Trading's word on the band |
| `fs-gold-text` | `#8A6408` | gold as small text: the eyebrow; on white Business's word, line and ticks |
| `fs-gold-deep` | `#6B4E00` | Business's switch label while off |
| `fs-ink` | `#2B2545` | body text |
| `fs-ink-soft` | `#4A4560` | the lede, explainers, family names, the price line |
| `fs-ink-muted` | `#6F6988` | tools not in the plan, roles, counts |
| `fs-line` | `#E9E4F2` | the panel's and the cards' border |
| `fs-rule` | `#EEEAF5` | the rules inside them |
| `fs-chip-line` | `#E4DFF0` | the border of a tool that is not in the plan |
| `fs-button-line` | `#CFC6EC` | the quiet button's border |
| `fs-band-muted` | `#D6CCF7` | the band's role and count |
| `fs-band-ring` | `230 220 255` | the band's rings, at 0.08 |
| `fs-shadow` | `33 10 94` | shadows on the cream: hero-violet-4 as channels |
| `fs-band-shadow` | `12 6 44` | the shadow under the band's gold button |

The section (`HowToSection.tsx`) and the heading box over it (`Landing.tsx`) are drawn by the reference's own stylesheet,
ported rule for rule to `globals.css` under the house prefix (`.ts-fs`, `.ts-fs-map`, `.ts-fs-plan`, …), above the hero's
block. One colour per module: Personal is the hero's violet, Business the hero's gold, Trading the new teal. It draws two
more gradients, both on the board (the brief's ruling g): the picked plan's gold button and the band.
`src/lib/__tests__/homePlans04.test.ts` holds the port equal to `design-refs/home-plans-04/Section-Reference.html` but for
the differences it names, the tokens to the handoff README's two tables, and this table to the same values. Since Alex's
notes on the built page (2026-11-12), "What We Do" wears the act headings' type (About Us's) in the reference's box, the map
draws no count, and the Personal pill says "Personal"; the table keeps the handoff's words, so `fs-gold-text`'s "the
eyebrow" names nothing on the page now.

## The Professional Services section (HOME-SERVICES-01, 2026-11-12)
The approved section (`design-refs/home-services-01/`) — the heading and one line, six service tiles, the picked service's
picture and words, how a proposal goes, the gold button — is a design change too. It reads twenty-one tokens the app
already holds (ten the app's — `bg`, `border`, `red`, the hero's violets and golds, `hero-on-gold` — and eleven of the
Financial Software section's `fs` family) and brings six: typed once in `src/app/globals.css` `:root` as `--ts-<token>`,
mapped in `tailwind.config.ts` as the `ps` family, named and valued as the handoff's table. No hex is typed in a component,
and none in the section's stylesheet. This PR's stylesheet reads nineteen of the twenty-one: `red` and `fs-gold-text` are the
form's (its error and its eyebrow), and come with it in HOME-SERVICES-02. HOME-SERVICES-02 (2026-11-16) brought them: the
port reads all twenty-one now, and adds none.

| Token | Value | Used for |
|---|---|---|
| `ps-field-line` | `#DCD5EC` | the border of a field and a pick; the steps' wire |
| `ps-wash` | `#F6F2FE` | the picked chip's fill; the thank-you's fill |
| `ps-art` | `#F3EFFC` | the picture's frame: its flat colour, under its gradients |
| `ps-art-1` | `#F8F5FE` | the frame's gradient, start |
| `ps-art-2` | `#ECE6FA` | the frame's gradient, end |
| `ps-art-ring` | `77 31 188` | the frame's rings, at 0.05: hero-violet-2 as channels |

The section (`ServicesSection.tsx`, which `Landing.tsx` mounts — whole until HOME-TRIM-03 (2026-11-15), and whole on `/professional-services` — its own page since HOME-PAGES-01 (2026-11-14) — alone since, where the home page draws its short view, `design-refs/home-trim-03/`, whose stylesheet reads three tokens the app holds and adds none) is drawn by the reference's own stylesheet, ported rule for
rule to `globals.css` under the house prefix (`.ts-ps`, `.ts-ps-tile`, `.ts-ps-stage`, …), above the Financial Software
section's block. The six pictures are files, `public/brand/services/<key>.svg`, one per door, drawn as they were handed
over. It draws two more gradients, both on the board (the brief's ruling f): the gold button — the Financial Software
section's — and the picture's frame. The form the reference draws in place was a later PR's (HOME-SERVICES-02), and so were
its rules: that PR (2026-11-16) draws it in the short view's panel, and ports its rules as the first stylesheet writes them. The
home page's short view is `design-refs/home-services-02/`'s since, whose second stylesheet reads one token the app holds and adds none. `src/lib/__tests__/homeServices01.test.ts` holds the port equal to
`design-refs/home-services-01/Section-Reference.html`, the tokens to the handoff README's three tables, and this table to the
same values.

## Shared primitives built on the system
- **`src/components/ui/ToggleStrip.tsx`** — the one-strip / N-chip / show-hide
  toggle (all panels mounted, in-flight results survive). Consumed by BOTH the
  landing (`LandingBookingSection`) and the app travel tab — the DS thesis proven.

## The white-opacity ladder (when to use which)
- `text-white` — primary content: headings, active values, first bullet.
- `text-white/70` — body / sub-copy.
- `text-white/60` — secondary: descriptors, explainers, meta.
- `text-white/50` — micro-labels, muted captions, chrome.
- `text-white/40` — faint: trace lines ("our cost:"), dashes.

## Roadmap
The travel tab is the DS reference implementation. The eight other tab bodies
(calendar, routines, projects, content, trade, books, tax, compliance) are cheap
installments that consume the same primitives — each swaps its light surface for
`SURFACE`/`CONTROL`/`DATA` constants, no new design decisions required.
