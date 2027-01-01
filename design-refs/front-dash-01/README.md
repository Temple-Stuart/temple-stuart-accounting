# FRONT-DASH-01: the Dashboard on the home page

`Front-Page-Reference.html` beside this file is the guest home page, whole, in the place of the one in `design-refs/service-pay-01/`: the same page, with its hero and its Financial Software section set again. Its first block, `data-state="rest"`, is the page as it opens; each block under it shows the one part that differs in another state. The stylesheet between `FRONT PAGE · START` and `FRONT PAGE · END` is the design's own.

What changed on the page, and nothing else:

- **The hero.** A slide is its headline and its button. The two lines that stood between them are gone from all three.
- **Financial Software.** The two sentences, the three tabs and the sample chart are gone. In their place: the section's name, a row with three picks and the two buttons, and under it one window as wide as the page. The window opens on the app's own Dashboard, drawn for a sample account.

The README in `design-refs/service-pay-01/` still says how the services behave, and the one in `design-refs/front-page-01/` how every other part does, but for its sections The software panel and The sample account, whose place this file takes.

## What the window shows

Personal alone at first: the Dashboard with two numbers, Personal savings and Travel spend, and two dashed places that wait, Add Business and Add Trading. A book that is added fills its place with its number, raises net worth by what it holds, and puts its own ring and its own income statement in view. Travel comes with Personal, so it is never added.

| State | Plan | In view |
|---|---|---|
| `rest` | Personal | Personal |
| `dash-business` | Personal + Business | Business |
| `dash-trading` | Personal + Trading | Trading |
| `dash-both` | Personal + Business + Trading | Trading |
| `dash-both-business` | Personal + Business + Trading | Business |
| `panel-build`, `panel-build-both`, `panel-compare` | as they are named | the plan, in the same window |

The ring and the statement are those of the book in view, whatever the plan; the four places and net worth are those of the plan, whatever is in view. So the five pictures above hold every part of the eight there are.

## What a press does

| Pressed | The plan | In view | The window |
|---|---|---|---|
| Personal, over the window | stays | Personal | shows the Dashboard |
| Business or Trading, over the window | added, or taken out | the one added; when one is taken out, Personal if it was in view, and no change if it was not | shows the Dashboard |
| Add Business or Add Trading, in the picture | added | the one added | stays |
| Personal, Business or Trading, in the statement | added when it is not in | the one pressed | stays |
| Business or Trading, in Build a plan or Compare | added, or taken out | as over the window | stays on the plan |
| Build your plan, Compare plans, and the foot's Compare plans | stays | stays | shows the plan, and is brought into view when its top is above the screen or fewer than 260 pixels of it would show |
| the cross of the plan | stays | stays | shows the Dashboard |

There is one plan and one book in view. Everything that is pressed changes those, so what is added in one place is added in all of them.

The side menu, the dates, 1M 3M 6M All, the three names beside Financial statements and the small arrows are drawn and cannot be pressed. They are not buttons, and the side menu, the spans and the three names are hidden from a screen reader.

What comes with a press fades in and rises seven pixels over 0.42 seconds. For a visitor who asks for less motion it does not move.

## The sample account

One made-up person, over the last whole year before the day the page is handed, January to December: on any day of 2027 the picture says Jan 1 – Dec 31, 2026. The day moves nothing else. The reference is drawn for December 28, 2026, so it says 2025.

By month, in dollars:

| Book | Heading | Account | Jan | Feb | Mar | Apr | May | Jun | Jul | Aug | Sep | Oct | Nov | Dec |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Personal | Income | Salary | 5,400.00 | 5,400.00 | 5,400.00 | 5,400.00 | 5,400.00 | 5,400.00 | 5,400.00 | 5,400.00 | 5,400.00 | 5,400.00 | 5,400.00 | 5,400.00 |
| Personal | Homebase | Rent | 1,450.00 | 1,450.00 | 1,450.00 | 1,450.00 | 1,450.00 | 1,450.00 | 1,450.00 | 1,450.00 | 1,450.00 | 1,450.00 | 1,450.00 | 1,450.00 |
| Personal | Homebase | Groceries | 392.18 | 371.42 | 405.66 | 382.90 | 214.35 | 398.77 | 96.20 | 187.54 | 411.08 | 389.61 | 243.12 | 428.97 |
| Personal | Homebase | Dining | 264.50 | 241.75 | 288.20 | 251.10 | 142.60 | 276.45 | 61.40 | 118.90 | 297.35 | 262.80 | 171.95 | 342.25 |
| Personal | Homebase | Phone & internet | 95.00 | 95.00 | 95.00 | 95.00 | 95.00 | 95.00 | 95.00 | 95.00 | 95.00 | 95.00 | 95.00 | 95.00 |
| Personal | Travel | Flights | 0.00 | 418.60 | 0.00 | 0.00 | 512.30 | 0.00 | 1,284.90 | 386.00 | 0.00 | 0.00 | 742.40 | 642.00 |
| Personal | Travel | Hotels | 0.00 | 612.00 | 0.00 | 0.00 | 1,148.50 | 0.00 | 2,116.00 | 1,094.25 | 0.00 | 0.00 | 868.00 | 380.00 |
| Personal | Travel | Food on trips | 0.00 | 241.35 | 0.00 | 0.00 | 486.20 | 0.00 | 942.15 | 431.80 | 0.00 | 0.00 | 384.60 | 219.20 |
| Personal | Travel | Activities | 0.00 | 126.00 | 0.00 | 0.00 | 310.00 | 0.00 | 548.25 | 212.50 | 0.00 | 0.00 | 196.85 | 100.00 |
| Personal | Travel | Getting around | 0.00 | 88.40 | 0.00 | 0.00 | 164.75 | 0.00 | 268.30 | 121.60 | 0.00 | 0.00 | 109.40 | 60.00 |
| Business | Revenue | Client work | 3,350.00 | 3,600.00 | 4,275.00 | 3,860.00 | 4,520.00 | 5,250.00 | 4,190.00 | 4,875.00 | 5,470.00 | 5,950.00 | 5,785.00 | 6,040.00 |
| Business | Revenue | Sponsorships | 500.00 | 600.00 | 700.00 | 600.00 | 800.00 | 900.00 | 700.00 | 800.00 | 950.00 | 1,100.00 | 1,100.00 | 1,200.00 |
| Business | Cost of revenue | Contractors | 700.00 | 780.00 | 920.00 | 830.00 | 980.00 | 1,130.00 | 900.00 | 1,040.00 | 1,180.00 | 1,285.00 | 1,245.00 | 1,310.00 |
| Business | Cost of revenue | Hosting & APIs | 112.40 | 123.15 | 148.20 | 135.75 | 162.60 | 188.90 | 149.35 | 174.80 | 196.25 | 213.40 | 207.10 | 220.65 |
| Business | Operating costs | Advertising | 420.00 | 380.00 | 465.00 | 410.00 | 520.00 | 590.00 | 375.00 | 480.00 | 610.00 | 640.00 | 585.00 | 690.00 |
| Business | Operating costs | Software | 428.20 | 428.20 | 431.60 | 431.60 | 436.75 | 436.75 | 436.75 | 441.95 | 441.95 | 446.50 | 446.50 | 452.35 |
| Business | Operating costs | Insurance | 142.00 | 142.00 | 142.00 | 142.00 | 142.00 | 142.00 | 142.00 | 142.00 | 142.00 | 142.00 | 142.00 | 142.00 |
| Business | Operating costs | Bank fees | 21.50 | 18.65 | 24.30 | 22.10 | 26.40 | 31.20 | 19.80 | 25.60 | 33.40 | 35.15 | 32.80 | 36.90 |
| Trading | Trading income | Options | 980.50 | 644.25 | 1,198.75 | 836.40 | 572.10 | 1,475.60 | 998.35 | 708.20 | 1,304.90 | 1,082.75 | 867.30 | 1,186.85 |
| Trading | Trading income | Stocks | 260.00 | 220.00 | 320.00 | 260.00 | 170.00 | 360.00 | 280.00 | 260.00 | 340.00 | 300.00 | 260.00 | 290.00 |
| Trading | Losses & fees | Options losses | 902.30 | 1,104.40 | 658.60 | 926.85 | 874.20 | 798.45 | 738.70 | 1,018.65 | 694.25 | 932.40 | 614.55 | 722.90 |
| Trading | Losses & fees | Commissions & fees | 84.00 | 88.00 | 84.00 | 87.00 | 84.00 | 93.00 | 86.00 | 86.00 | 92.00 | 89.00 | 84.00 | 90.00 |

98 travel days. 87 trades closed, 54 of them won. On the last day Personal holds $84,260.42 of net worth, Business $52,183.56 and Trading $39,259.04.

Everything else is worked out from these:

- **A statement** has a row for each heading, the accounts under it added up; Trading income stands open, with its two accounts under it. Where a book has two headings of costs, Total expenses follows. The last row is what came in less what was spent, by month and for the year: Net savings, Net profit, Net trading P&L. A month below nothing is red.
- **The four numbers** are the last rows' totals, and Travel's. Under them: Net savings as a part of income, Net profit as a part of revenue, the trades won of those closed, and Travel's total by its days. The small line is the running total by month, from nothing.
- **The ring** has the book's accounts of costs, largest first: four parts at most, the last of them Other. Trading's is named Losses & fees.
- **Net worth** is what the books in the plan hold together. It rose over the year by what those same books made, to the cent, and its share is of where it began.
- **The line** has thirty steps to a month. Each month runs from what the last one left to what its books add, and drifts on the way: for each step `seed = seed × 48271 mod 2147483647`, the drift is the one before it × 0.86 + seed / 2147483647 − 0.5, and the drift the month ends on is taken off evenly over its steps, so a month ends on its books. The drift starts from nothing each month; the seed goes on. One whole drift is worth $420 for Personal, $360 for Business and $520 for Trading, whose seeds are 7, 21 and 33, and each step is rounded to the cent. A plan's line is its books' lines added. The wide chart draws every third step, the phone's every fifth.

| Plan | Net worth | Up by | Marks beside the chart |
|---|---|---|---|
| Personal | $84,260.42 | $24,402.65 (40.8%) | $56k to $91k, every $7k |
| Personal + Business | $136,443.98 | $63,729.20 (87.6%) | $60k to $140k, every $20k |
| Personal + Trading | $123,519.46 | $28,545.35 (30.1%) | $88k to $128k, every $8k |
| Personal + Business + Trading | $175,703.02 | $67,871.90 (62.9%) | $100k to $180k, every $20k |

| Number | Reads | Under it |
|---|---|---|
| Personal savings | $24,402.65 | 38% saved |
| Business profit | $39,326.55 | 59% margin |
| Trading P&L | +$4,142.70 | 62% win rate, 87 trades |
| Travel spend | $15,216.30 | $155.27 / day |

## The shapes

A place in a path is written to one decimal, with no zero after it (`8.3`, `34`), and a line is straight from one place to the next: `M0 34L8.3 29.8…`.

| Shape | Its box | How it is laid |
|---|---|---|
| The small line beside a number | `0 0 100 36` | thirteen running totals, from nothing, evenly from 0 to 100; the highest at 2, the lowest at 34; the ground under it closes with `L100 36L0 36Z` |
| The small line in a row, where the months give way | `0 0 82 24` | the twelve months evenly from 1 to 81; the highest at 3; at 21 the lowest, when it is below zero, and zero when no month is |
| Net worth, wide | `0 0 614 138` | from 51 to 603 across, from 14 down to 106; 121 points; the twelve months |
| Net worth, on a phone | `0 0 310 150` | from 44 to 299 across, from 14 down to 118; 73 points; every other month from January |
| The ring | `0 0 160 160` | circles of radius 67 and a stroke of 18, each `pathLength` 100, from the top round; a part opens where the shares before it end, and is as long as its own share of 100 less a hair of 0.7, both to three decimals |

Both charts: the highest mark stands at the top of the box and the lowest at its foot. The marks' words end 9 before the box, the months stand 22 under it, each at the middle of its month, and the last point has a dot of radius 5 in a pale round of 9. Both are in the page at once; the stylesheet shows the one that fits.

## The widths

The window sizes what it holds by its own width, not the screen's (`container-type: inline-size`), widest first:

| The window is at most | What changes |
|---|---|
| 1256 | closer |
| 1156 | no side menu |
| 1020 | a closer table, a smaller ring |
| 950 | a small line in the place of each row's twelve months; the plan in one list |
| 880 | no ring, and no names beside Financial statements |
| 760 | closer |
| 640 | the numbers two by two |
| 520 | a phone: no dates, a taller chart with every other month, the statement's three books across the whole width |
| 340, 300 | closer still |

Up to 959 pixels of screen the two buttons stand under the window, not over it.

## The words

Everything the picture says is what the signed-in Dashboard says in the same place: its name, Shortcuts and the three tools under it, Find a tool, the four numbers' names and the words under them, Net worth and its spans, Spending, Losses & fees, Other, Financial statements and the three names beside it, Account, Trend, Total, the headings and the last rows of the statements. Two are this page's own: Sample account, and Sample net worth over time, which a screen reader hears for the chart.

The cross of the plan now says Back to the dashboard. The three picks are named Your plan for a screen reader, and the statement's three books are named Book.
