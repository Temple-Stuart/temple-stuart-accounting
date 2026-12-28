# FRONT-PAGE-01: the guest home page

The design of `/` for a visitor who is not signed in. `Front-Page-Reference.html` beside this file is the page: its first block, `data-state="rest"`, is the whole page as it opens, and each block under it shows the one part that differs in another state. The markup, the classes and the words are the design. Its line breaks stand inside the tags, before the closing bracket, so they add no space to the page. The stylesheet between `FRONT PAGE · START` and `FRONT PAGE · END` is the design's own, already named for the site: every class opens with `fp-`, every colour with `--fp-`, and nothing in it reaches another page. The trips in the reference are made up; the figures in the panel are a sample account and say so.

## The parts, top to bottom

| Part | Reads | Behaviour |
|---|---|---|
| Bar | nothing | Five links to the page's own sections. Log in opens the sign-in box, Create free account the sign-up box. Up to 959px wide the links fold under the two-line button; a press on a link, on the button again, or Escape shuts them, and the sign-up button, which the bar has no room for there, stands last in the open list. |
| Hero | `COMPANY_LINE` for its three headlines | Three slides, one every 6.5 seconds. The three marks pick a slide and stop the show; the last button pauses and plays it. A visitor who asks for less motion gets a still page from the first moment: no slide moves until pressed. |
| Strip | nothing | Eight pixels of woven pattern in CSS. It carries no words, no label and no title, and is hidden from screen readers. Nothing on the page names it. |
| Software | the tool registry, through the plan leaf; the page's day | See The software panel. |
| Services | the four services below | See The four services. |
| Travel | the live searches the site mounts today | See The travel card. |
| About Me | typed words | One link, to `/about`. |
| My Story | the live trips `/` already reads | Newest first. The two arrows move the row by one card and go quiet at each end. Trip costs opens that card's table and shuts the one before. View all posts lays every card out in a grid. A trip still to come says See the plan. When the read failed, one line says so and no card is drawn. |
| Footer | the social links and the code's addresses from their homes | Compare plans opens the panel's Compare view and brings the panel into view if it is off the screen. Image credits opens one paragraph under the last row. |

## The software panel

- It opens on the sample account. The three tabs on the left pick whose sample is drawn; the four ranges redraw it. Moving a pointer along the line reads the amount and the change at that point; leaving puts the last one back.
- Build your plan and Compare plans change what the same panel shows. No box opens over the page.
- Build a plan: Personal is always in. Business and Trading are buttons; pressed, their tools unfold under them and their name joins the plan's name at the foot. Pressed again, they leave.
- Compare: every tool of the three, all unfolded, with Add or Remove beside Business and Trading. The two views share one state.
- The × goes back to the sample. A tab on the left does too.
- No count is drawn anywhere: no number of tools beside a name, in a button or in a heading.
- The tools' names are the registry's. The order they are drawn in is typed once, and the page stops by name if that list and the registry ever differ.
- The price line says Pricing at launch while the plan's price slot is unannounced; the day a price is set it says that price instead. The button's words are the slot's own.

## The sample account

| | Figure | Ends at | Half a year | A year | Foot |
|---|---|---|---|---|---|
| Personal | Net worth | $84,260.42 | +30.22% | +44.48% | Cash on hand, $23,910.12 |
| Business | Cash balance | $52,183.56 | +9.30% | +17.10% | Invoices outstanding, $3,876.00 |
| Trading | Portfolio value | $39,259.04 | +4.06% | +11.84% | Available cash, $4,186.57 |

The line is 366 daily points, the same on every render. A base runs from the year's start (the end divided by 1 + the year's change) in a straight line to the half-year's (the end divided by 1 + the half's change) 183 days before the end, then to the end by `half + (end − half) × (1 − back/183)^1.12`, `back` being the days left. Each day's drift is `drift × 0.93 + n`, where `n` is the next draw of `seed = seed × 48271 mod 2147483647`, over 2147483647, less 0.5; the point is `base × (1 + drift × wobble)`, except on the first day, the half-year's and the last, which stand on the base (the draw is made on those days too). Seeds 7, 21 and 33; wobbles 0.026, 0.030 and 0.034.

What that gives, for a check: 1M +8.99%, +2.45%, −1.69%; 3M +12.49%, +4.14%, +6.34%, in the table's order. The ranges are the last 31, 92, 184 and 366 points.

The words under the line count back from the day the page was handed: seven months for 6M, three for 3M, every third month for 1Y, and four dates ten days apart for 1M.

## The four services

One row each. Pressing a row opens its form under it and shuts the one before. Every question opens on its first answer. A pick-one takes the answer pressed; the one pick-any (the modules) adds or drops it, keeps the list's order, and never lets the last one go. Name, Email and Business are shared by the four forms and all three are needed.

| Key kept | Row | Questions and their keys | Fee |
|---|---|---|---|
| `books` | Bookkeeping, From $350 / month | `volume`, `accounts`, `current` | $350 a month for up to 100 transactions and up to three accounts; $50 more for each account from the fourth to the eighth, so $400 to $600. Any other answer to `volume`, or Not sure to `accounts`, has no set price: From $350, and the button asks for a quote. |
| `full` | Full setup, $2,500 / project | `providers`, `start` | $2,500 |
| `partial` | Partial setup, From $1,500 / project | `modules`, `providers` | $1,500 for the first module and $250 for each one more; all five are $2,500 |
| `upkeep` | Maintenance, $150 / hour | `which`, `work` | $150 an hour |

The words of every question, answer, line, note and scope are in the reference, in `data-state="rest"`: all four forms stand in the page, shut. The button says Send request where the price is set and Request a quote where it is not; Sending… while it is on its way. A refusal is shown in the route's own words. Sent, the form gives way to Request sent and one line, with Send another request under it. No card is asked for and no payment is taken on this page.

## The travel card

Six tabs, in the order Events, Flights, Hotels, Getting around, Things to do, Visa. The two the site marks as coming soon are named in the note under the card and have no tab. Each tab shows a title, a line and one button. The button opens that tab's own live search under it, exactly the panel the site mounts today, and the button goes; the tab stays open for the rest of the visit. Anything that already asks for a tab by itself (a link to `#events`, Stay near it, Search flights in the trip) opens it and brings it into view. The guest's trip stands under the card, as today.

The searches load after the page, as they do today, so the page itself opens light. Until they are in, the card stands as it opens, in the same markup, so nothing on the page moves when they arrive.

The panels keep their own markup and rules. `.fp-trav` hands them this page's colours by setting the variables they already read.

## Addresses

The sections carry the ids the site's links already use: `modules`, `services`, `demo`, `my-trip`, with `events` inside the travel card, and one new one, `about`; the bar carries `top`, where the crest links go. An old `/#deck-NN` link still goes on to `/how-it-works`.

## Type

Inter and Newsreader, both with their optical sizes, loaded by this page alone. The headline, the names, the quote and the trips' titles are Newsreader; everything else is Inter.

## Pictures

| File | Size | Picture | Credit |
|---|---|---|---|
| `mount-stuart.webp` | 1920 × 866 | Mount Stuart House | User:Colin, Wikimedia Commons, CC BY-SA 4.0 |
| `marble-hall.webp` | 1600 × 1075 | The Marble Hall's ceiling | User:Colin, Wikimedia Commons, CC BY-SA 4.0 |
| `rothesay.webp` | 1600 × 1209 | Rothesay Castle | Ellievking1, Wikimedia Commons, CC BY-SA 4.0 |
| `financial-district.webp` | 1000 × 1450 | Financial District, New York | Kevin Bessat, Unsplash |

The first three are shared alike: they were resized and recompressed, and nothing else was done to them, and the footer's Image credits names their makers, links the licence and says they were resized. It stays on the page as long as they do.

## Words read from their homes, not typed again

The three headlines (`COMPANY_LINE`), Financial Software and Professional Services (`PLAN_PILLAR`, `BUILD_PILLAR`), Compare plans (`COMPARE_PLANS_HEADING`), Personal's and Business's names and lines (`plansCastleView`), Read my story and See the plan (`ABOUT_US_DOOR`, `SEE_THE_PLAN`, each without its arrow), the unread line, Budget and Actual, the trips' dates and costs, the social links, the code's and the licence's addresses, and the gold crest's path.
