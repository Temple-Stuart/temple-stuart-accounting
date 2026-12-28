# Temple Stuart — the Financial Software section under the castle hero (PLANS-CASTLE-01) · Handoff

Drawn from the screen grabs Alex sent on 2026-12-28. It replaces what the guest landing draws for Financial Software: the panel with the question, the three switches and the two toggles, and the one plan under it (HOME-TRIM-02, 2026-11-15; HOME-PLANS-05, 2026-11-16). The section's own page, `/financial-software`, and `/pricing` are no part of it.

**What he showed is five things.** The act's name, What We Do, is small gold capitals between two short rules. Three drawings stand in a row, a house, a street and a ship, each with its name, one line and a pill: Personal is always in, and the two others are added and taken away by their pill. Your plan is a navy panel under a gold rule: its name, its count, three lines and the one ask. Two toggles under it open the four plans side by side and every tool. And the look is the hero's: navy, gold and the serif.

## Files in this handoff

| File | What it is |
|---|---|
| `design-refs/plans-castle-01/Section-Reference.html` | **The spec.** Open it in a browser from inside the repo: it reads three files under `public/brand/`. It opens as the section opens: Personal alone, both parts shut. Press Add and Remove, the two toggles and Choose plan. A state can also be asked for in the address, `#business,trading,plans,tools`, any of the four names. Every value in its stylesheet is the design, and its markup is the section as it opens. |
| `design-refs/plans-castle-01/README.md` | This file. |
| `public/brand/plans-personal.webp` | The house: 432 × 260, lossless WebP, 160,308 bytes, no metadata. |
| `public/brand/plans-business.webp` | The street with the clock tower: 432 × 260, lossless WebP, 155,582 bytes, no metadata. |
| `public/brand/plans-trading.webp` | The ship: 432 × 260, lossless WebP, 134,540 bytes, no metadata. |

The three drawings are cut from the larger picture Alex supplied with the grabs: each centred on a canvas of one size, standing 10px above its foot, with the paper taken out so that it stands on any ground. Use them as files. Never redraw, trace, crop, recolour, enlarge or re-encode them.

## What changes

**The act's name** (`src/components/landing/Landing.tsx`, the heading over the section)
- What We Do keeps its element, its place, its box and `data-act-heading`. Its look is the eyebrow: small gold capitals in Inter, with a 48px rule before them and one after.
- Its box keeps its rule but for one value: 27px stand over the eyebrow, where the box holds `clamp(52px, 6.6vw, 96px)` today.

**The section** (`src/components/landing/HowToSection.tsx`: its short view, the one the home page draws)
- Its name, Financial Software, centred, in Source Serif 4. One line under it.
- Three drawings in a row with a hairline between them. Under each: its name in the serif, one line, and a pill. Personal's pill says how many tools every plan holds and takes no press. Business's and Trading's are buttons: white with a gold line and a plus while off, Add and the count; navy with a minus while on, Remove and the count.
- Your plan, a navy panel under a 3px gold rule: Your plan in small pale-gold capitals, the plan's name in the serif, its count, a rule, its three lines with a gold dash before each, then the ask, a pale-gold button with an arrow, and the price slot's words.
- Two toggles under the panel, side by side with a hairline between: Compare all four plans, then View all 25 tools. Each has a caret. An open one is gold and its caret is turned.
- Compare plans, while the first is open: the heading with the price slot's words at its right, then four cards, two a row. A card is its count in small gold capitals with a rule after it, its name in the serif, one sentence, and a foot: Choose plan with an arrow, or, on the plan that is yours, Your plan with a gold dot. The one that is yours is navy under a gold rule.
- All 25 tools, while the second is open: the heading with a navy pill at its right that says how many your plan holds, then the six families, each its name in small gold capitals over its tools. A tool in your plan is a navy pill; one that is not is a hairline pill with quiet words.
- Gone from the home page: the question over the switches, each plan's role, who it is for and its two sentences, the ticks and the rings, and the violet, gold and teal of the three modules. Nothing links away from the section.

**Not changed:** the section's whole view on `/financial-software`; `/pricing`; the hero and the top bar; every section under this one; the footer.

## Strings

| | |
|---|---|
| Unchanged, read from where they live | `What We Do` (`WHAT_WE_DO_HEADING`, `src/lib/homeActWords.ts`) · `Financial Software` (`PLAN_PILLAR.heading`, the same file) · the three names, from the plans' own names (`planMapView`'s `base` and `switches`, `src/lib/howTo.ts`): Business and Trading are what each switch adds, without its plus · `Your plan` (`YOUR_PLAN`) · `<n> of <total> tools` (`toolCountWords`) · `Join early access` and `Pricing announced at launch` (each plan's price slot, `src/lib/offer/plans.ts`) · `Compare all four plans` (`COMPARE_PLANS_TOGGLE_WORDS`) · `All <total> tools` (`allToolsWords`) · the six families and their tools (`PROBLEM_SHEET`, `src/lib/problemSheet.ts`) · `In this plan` and `Not in this plan` (`PLAN_MARKS`) · the choices' label, `What you run · add any` (`WHAT_YOU_RUN_LABEL`) · the section's label, `Software plans` |
| New: the line under the name | `Every plan includes Personal. Add Business, Trading, or both.` |
| New: the line under each drawing | `Banking, budgets and travel` · `Invoices, payroll and contracts` · `Brokerage and trade log` |
| New: the pills | `<n> tools included` · `Add <n> tools` · `Remove <n> tools` |
| New: Personal's three lines | `See all your accounts together` · `Plan your days and what they cost` · `Keep bookings and receipts together` |
| New: Personal + Business's | `Track personal and business spending` · `Send invoices and manage payroll` · `Match payments to your books` |
| New: Personal + Trading's | `See cash and positions together` · `Trace each entry to its source` · `Keep your books and trade log in sync` |
| New: Personal + Business + Trading's | `See cash, invoices and positions together` · `Trace each entry to its source` · `Keep your books and trade log in sync` |
| New: each plan's sentence on its card | `Track spending, build a budget and plan your trips.` · `Add invoicing, contracts and payroll to your personal tools.` · `Add brokerage accounts and a trade log to your personal tools.` · `Manage personal finances, business books and trades together.` |
| New: the rest | `View all <total> tools` · `Compare plans` · `Choose plan` · `<n> tools` (a card's count) · `<n> included` (the tools' count) · `Entity Filings`, this section's name for the tool the sheet calls `Ent Filings` |
| Counted, never typed | 13, 10 and 2 (the tools each choice brings) · 13, 23, 15 and 25 (the tools each plan holds) · 25 (the sheet's) |
| No longer drawn on the home page; each stays in its leaf | `PLANS_SUBHEAD`, `PLANS_HEADLINE`, each plan's role, audience, positioning, relationship and benefits: the whole view and `/pricing` still read them · `See all <total> tools` (`seeAllToolsWords`): read by no page now |

Every new word is typed once, in one new leaf. The plan that holds every tool says its count as the others do here, `25 of 25 tools`, where the whole view says `All 25 tools`. The tool keeps the sheet's name, `Ent Filings`, in the code and on every other page.

## Tokens

New with this design. Three.

| Token | Value | Used for |
|---|---|---|
| `plans-gold` | `242 215 158` | on the navy: the ask, the small capitals, the dashes, the picked card's foot; at 0.42 on the ground, the pill that says what is included |
| `plans-gold-rule` | `#BB9862` | the rule over your plan and over the picked card; an Add pill's line; the two rules beside What We Do |
| `plans-line` | `210 200 178` | every hairline on the ground; at 0.6 the hairlines on the navy |

In the app already, read at these values. Add none of them twice.

| Token | Value | Used for |
|---|---|---|
| `bg` | `250 248 243` | the section's ground |
| `border` | `221 214 232` | the hairline at the section's foot, as the page's other sections have it |
| `castle-navy` | `11 23 54` | the ink; at 0.84 the second ink; at 0.62 a tool that is not in the plan; a pressed pill under the pointer |
| `castle-sky` | `#0F2233` | the navy: your plan, a pressed pill, the picked card, a tool in the plan |
| `fs-white` | `255 255 255` | a card and an Add pill; words on the navy; at 0.36 the rule inside your plan |
| `fs-gold-text` | `#8A6408` | gold on the ground: the small capitals, the signs, the carets, the arrows, an open toggle, the focus ring |
| `fs-gold-deep` | `#6B4E00` | the words on the gold wash |

`plans-gold` and `plans-line` are channels because each is read through `rgb()`, solid and at an alpha. No hex is typed in the stylesheet outside `:root`, and every `rgb()` in it reads a token.

Type: **Source Serif 4** at 400, with its optical-size axis, for the section's name, the three names, the plan's name, the two headings and the cards' names. **Inter** at 400, 600 and 700 for everything else. Both are loaded by `src/app/layout.tsx` already.

## Geometry

**The frame.** The section's inner box is 1104px wide at most, centred, with 32px sides (20px up to 560px). The act's box over it is the app's own, 1280px.

**561px and up**
- The eyebrow: 11px / 700 / 0.24em capitals (12px from 1024px), 16px from each rule; the rules 48 × 1.
- The name: `clamp(32px, 4.73vw, 44px)` / 1.14 / −0.012em. The line under it: `clamp(13.5px, 1.76vw, 15.5px)`, 10px down.
- The three choices: three equal columns, 22px under the line (28px from 1024px), a hairline between them that starts 16px down. A drawing is 86.5% of its column and never wider than 240px, so its file is never stretched. Its name `clamp(24px, 3.13vw, 30px)`; its line `clamp(12px, 1.56vw, 13.5px)`; its pill 35px tall (38px from 1024px), 13px / 700 (13.5px from 1024px), 17px sides (19px), fully round.
- Your plan, from 769px: one row of four columns with 20px between (30px from 1024px): the name's block, 144px wide at least and no wider than its words; a 1px rule; the three lines, never wrapped; the ask at the right edge with the price slot's words under it. Padding 24px 22px (26px 32px 27px from 1024px). The name 20.5px (26px); the count 12.5px (13.5px); a line 12px / 15px (14px / 17px) with a 10 × 1.5 dash; the ask 174 × 45 at least (208 × 48), 13px / 700 (14px).
- Your plan, up to 768px: two rows. The name's block and the three lines stand side by side, 0.56 to 1, with the rule between; the ask is a row of its own under them, as wide as the room it has, 44px tall, with the price slot's words at its right. Padding 20px 28px 21px.
- The toggles: 52px tall, 28px sides, 12.5px / 700 (13.5px from 1024px), a 10 × 6 caret 10px after the words, a hairline between the two.
- A part's head: its heading 23.5px (26px from 1024px) at the left, its note or its count at the right. A hairline stands over each part.
- The cards: two a row, 15px apart, 186px tall at least (176px from 1024px), 4px corners, 19px 18px 4px inside (22px 22px 4px). The count 10.5px / 700 / 0.18em capitals; the name 20.5px (22px); the sentence 13.5px / 21px (14.5px / 22px); the foot 44px tall under a hairline.
- The tools: three families a row with 40px between them; from 1024px all six in one row with 20px between. A family's name 10.5px / 700 / 0.14em, centred. A tool 33px tall (34px), fully round, 12.5px / 600 (13px), 7px under the one before.

**Up to 560px**
- The three choices stand one under another with a hairline between. Each is a row: its drawing at the left, 124px wide, and its name (24px), its line (13px) and its pill (44px tall) at the right.
- Your plan is one column: the name's block, a rule, the three lines (14px / 18px), then the ask, 48px tall and as wide as the panel, with the price slot's words centred under it.
- The toggles keep one row with 14px sides. Under 384px they stand one under the other, 44px tall each, with no hairline between.
- One card a row. Two families a row; a tool 36px tall.

## Behaviour

- What you run is two switches, Business and Trading; Personal is always in. They are the section's two booleans, as today. A pill is a `button` with `data-module`, described by the name over it (`aria-describedby`). Its words say what a press does, Add or Remove, so it carries no `aria-pressed`; while its choice is in, it also wears `plans-choice__pill--on` and draws a minus.
- Your plan follows the switches: its name's parts, its count and its three lines. The name's block is a polite live region, read whole (`aria-live`, `aria-atomic`), so that a press of a pill or of Choose plan is heard as the plan it gives. Its ask is the door the page hands in: a button that calls it, or a link where the door is a link.
- Each toggle is a `button` with `aria-expanded` and `aria-controls`, which names its part by the id it has today: `fs-all-plans`, `fs-all-tools`. Both are shut at first, and either can be open with the other; with both open, the plans stand over the tools. An open toggle also wears `plans-toggle--open`.
- A part is in the page only while its toggle is open. The reference holds both in its markup, hidden, and its script takes a shut one out of the page; the app draws a shut part not at all, as it does today.
- Choose plan sets the two switches to that card's plan. The card becomes the navy one and says Your plan; the part stays open. Each Choose plan is described by its card's name.
- The ids are fixed, never generated: `fs-all-plans` and `fs-all-tools` for the two parts, `fs-run-business` and `fs-run-trading` for the two names a pill is described by, and `fs-card-` with the plan's id for each card's name.
- State lives in React alone: the two switches and the two toggles, four booleans, as today. Nothing is stored and nothing is written to the address; a reload starts at Personal with both parts shut.
- A class says each state, never an attribute: `plans-choice__pill--on`, `plans-toggle--open`, `plans-card--picked`, `plans-tool--in`. The stylesheet reads no `[aria-…]`, no `[hidden]` and no `[data-…]`: the home page's other sections are styled by those attributes, and their own tests keep every other stylesheet off them.
- Each tool says whether it is in your plan in words that only a screen reader meets (`plans-tool__state`).
- The three drawings are decorative: `alt=""`. Each name under them says what it is.

## In the reference but not in the screen grabs

The grabs show the section about 760px wide: Personal alone; Personal + Business with the plans open; all three with both parts open. These were worked out in the reference and are proposals until Alex has seen them built:
1. **From 1024px:** one size up; the six families in one row; the plan's name on one line wherever it fits.
2. **Up to 560px:** the phone layout, and the toggles one under the other under 384px.
3. **Where your plan turns from one row to two:** 768px. The grabs show both arrangements at about one width; one row needs 769px to keep the three lines unwrapped.
4. **Personal + Trading's three lines.** No grab shows that plan picked. They are the all-three plan's lines without the invoices.
5. **A tool that is not in your plan**, and the count beside the tools' heading when your plan does not hold every tool. Every tool in the grabs is in.
6. **The pointer and the keyboard:** a pill's line turns gold under the pointer and a pressed pill turns to the ink; the ask turns white; a toggle and Choose plan turn gold; the focus ring is 2px gold, 2px out, and pale gold inside your plan.
7. **The faces are the site's own.** The grabs were drawn by the faces of the machine they were taken on. The sizes here are set so that each line of words measures what it measures in the grabs.
8. **Eight colours are the app's own tokens**, not new ones: the ground, the ink, the navy, white, the two golds for words and the foot's hairline. The grabs' values lie within a few steps of them. No eye will tell them apart, and the app holds three new tokens for it, not ten.

## Checked

The reference was rendered in Chromium (no other engine) at twenty-two widths, 1920, 1440, 1366, 1280, 1100, 1024, 1023, 900, 800, 769, 768, 700, 600, 561, 560, 430, 390, 384, 383, 360, 340 and 320px, in each of its sixteen states (the four plans, each part open and shut): 352 pages.

At every one: no sideways scroll and nothing past an edge; no part of the plan's name breaks inside; a drawing is never wider than 240px and keeps its shape; the ask, each toggle and each card's foot are 44px tall or more; a shut part is not in the page. From 769px your plan is one row, none of its three lines wraps, and the ask stands at the right edge. From 561px to 768px the ask stands under the plan. Up to 560px the plan is one column and every pill is 44px tall. From 384px the two toggles keep one row. The cards stand two a row above 560px, the two of a row equal in height; the families three a row, six from 1024px and two up to 560px; and the count beside the tools' heading says what the navy pills count: 13, 15, 23 or 25.

Pressed once at 1440px: Add and Remove turn the plan through its four states; each toggle opens and shuts its own part, either with the other; Choose plan sets both switches, and its part stays open.

Against the grab taken at about 768px (Personal + Business, the plans open): forty-eight lines of words and the three drawings stand within 2px of where the grab has them.

A build of the section from this file (a dry run: nothing committed) was rendered under the app's own compiled stylesheet, with its base styles (Tailwind's preflight 3.4), beside this file at thirteen widths in the sixteen states: 18,200 boxes, each in the same place, of the same size, colour, ground and type. Its markup was this file's, tag for tag and word for word, in all sixteen.

Contrast. On the ground the lowest is a tool that is not in the plan, 4.91 (the ink is 16.63; the second ink 10.49; gold words 5.06). On a card, gold words are 5.37. On the gold wash, 6.49. On the navy, white is 16.19 and the pale gold 11.56. On the ask, 12.60. Not words: an Add pill's line is 2.54 against the ground; the pill is told by its words and its white fill.

Not checked: any engine but Chromium, a real phone, a screen reader, the faces as `next/font` serves them (the renders used the same faces from local files), and the pointer's and the keyboard's states by eye.

Five things to know when porting:
- **A shut part is not in the page.** `.plans-compare` and `.plans-tools` are given no `display` at all. No class may give either a `display` of its own.
- **A drawing sets its own width.** The app's base styles cap every image at its box's width; `.plans-choice__art` sets its width and `max-width: none`. Keep both, and keep the `width` and `height` attributes on the `<img>`, so that the page does not jump while a drawing loads.
- **The serif needs its optical-size axis**, as in the hero. Without it the large sizes draw the text cut, heavier and wider than the grabs.
- **Four classes are computed, and no other:** the pressed pill's, the open toggle's, the picked card's and the in-plan tool's.
- **The stylesheet is laid out to be ported line for line.** Its lines 35 to 201 are the design, 167 lines: `:root` stands above them and THIS PAGE'S OWN below them, and neither is ported. The port differs in three ways and no fourth: every class and every custom property takes the house prefix (`.plans` → `.ts-plans`, `var(--plans-gold)` → `var(--ts-plans-gold)`, `var(--bg)` → `var(--ts-bg)`); `'Inter', sans-serif` and `'Source Serif 4', serif` are the site's own `var(--font-sans)` and `var(--font-serif)`; and each line stands two spaces to the left. One value of the app's own stylesheet changes beside the port: the top padding of the act heading's box (`.ts-fs-heading`), 27px.
