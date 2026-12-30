# SERVICE-PAY-01: the services, their forms and the card step

`Front-Page-Reference.html` beside this file is the guest home page, whole, in the place of the one in `design-refs/front-page-01/`: the same page, with its services set again. Its first block, `data-state="rest"`, is the page as it opens; each block under it shows the one part that differs in another state. The stylesheet between `FRONT PAGE · START` and `FRONT PAGE · END` is the design's own. Everything that is not said here stands as `design-refs/front-page-01/README.md` says it: the other parts, the sample account, the travel card, the addresses, the type and the pictures. Every name and answer in the reference is made up.

What changed on the page, and nothing else: the services section and its states, one sentence in About Me, and the 44 pixels kept between the two columns of the software and the services sections at every width where they stand side by side. The services section opens on its heading and its five rows alone: the sentence that stood under the heading is gone, and so are the prices the rows showed.

## The five services

One row each, its name and the plus. Pressing a row opens its form under it, where its price is, and shuts the one before.

| Key kept | Row | Price |
|---|---|---|
| `books` | Bookkeeping | by transactions a month: Up to 50 $195, 51–100 $250, 101–200 $325, 201–300 $400, 301–400 $475; and $25 a month for each account from the fifth to the eighth. Catch-up is charged once: the months picked, each at 20% less than the monthly price |
| `full` | Full setup | $1,950 once |
| `partial` | Partial setup | $900 once for the first part and $350 for each one after it, so all four are $1,950 |
| `upkeep` | Maintenance | $99 a month, or $95 an hour |
| `ask` | Not sure yet? Ask me | none: its fee reads Free |

A setup for a business adds the $99 a month plan, which starts the day the copy runs. So does Travel booking alone for the visitor's customers.

**No price is set**, the fee reads From, and the button asks for one, when the answers hold any of these: Over 400 transactions; 9 or more accounts; Not a US business; Inventory, Foreign accounts, Crypto or trading, or More than one business; for catch-up, books that are All of it, but it's wrong, or statements that are Some are missing or Not sure; for a setup, My customers too (Travel booking alone aside) or Somewhere else; for maintenance, A change.

## The questions, by key

A question is drawn, needed and sent only while the answers lead to it. An answer that stands alone clears the others. What is marked is picked as the form opens; everything else waits.

| Service | Questions, in order |
|---|---|
| `books` | `need` (Monthly bookkeeping, marked), `volume` (Up to 50, marked), `accounts` (1–4, marked); unless `need` is Monthly bookkeeping: `months` (marked by the rule below), `state`, `papers`, `due`; then `kept`, `tax`, `also` (None of these stands alone), `note` (optional) |
| `full` | `goal`, `who`, `where`, `domain`, `have` (None yet stands alone), `start` |
| `partial` | `parts` (Travel booking, marked; the last one never goes), then as `full`, with `have` holding the accounts the picked parts need |
| `upkeep` | `plan` ($99 a month, marked), `work`; for Something broke, `bad`; then `site`; for anything but Keep it updated, `what` |
| `ask` | `story` |

- **The months** offered are this year's up to this month and all of last year's, from the day the page is handed. January to April, last year's twelve are marked; from May, this year's so far.
- **Who asks**: Name and Email always, both needed. Business name, needed, for `books`, and for a setup unless `who` is Just me. Website or Instagram, optional, for `books` and the setups. Phone or WhatsApp, optional, always. They are shared by the forms.
- **What is missing**: the button, pressed with questions left, sends nothing. Each question left says Please answer, the fee says how many, and the first of them takes the focus.
- A line under a question's words says what the picked answer means, where there is something to say.

## The three steps

1. **The form.** Its button reads Continue to payment where a price is set, Ask for a price where none is, and Send for a question. Pressed, the request is kept at once, before any card is asked for.
2. **The card**, where a price is set: in the fee's place, with the questions still over it. Card number, MM / YY and CVC are Stripe's own boxes; ZIP is the page's. Two boxes to tick, neither ticked: the terms, whose link opens their part of `/terms/services` in a new tab, and the charge. Submit for review waits for all of it. Back returns to the form. A change to any answer does too. If Stripe's script does not load, or the site has no key for it, the step says so and that the request is in.
3. **Sent.** What happens next, How did you find me? (optional, kept at a press), and Change my request, which opens the form as it was left. A request sent again takes the place of the one before it; one sent again word for word is not sent twice.

## What the second box says

| The answers come to | The sentence |
|---|---|
| a sum each month | If Alex approves my request, charge this card $250 that day, then $250 every month until I cancel. I can cancel online at any time. |
| a sum each month, and catch-up | If Alex approves my request, charge this card $850 that day, then $250 every month until I cancel. I can cancel online at any time. |
| a sum once | If Alex approves my request, charge this card $1,950 once, before he starts. |
| a setup for a business | If Alex approves my request, charge this card $1,950 that day, then $99 every month from the day my copy is running until I cancel. I can cancel online at any time. |
| the hour | If Alex approves my request, charge this card $95 for each hour he works, with a one-hour minimum. He asks me before he goes past one hour. |

The sum charged that day is the first month and the catch-up together. The sentence is worked out from the answers in one place; the browser draws it, sends it back when both boxes are ticked, and the server keeps it only when it is word for word its own.

## The service terms, `/terms/services`

A page in the look of `/terms`. Its words are these, and no others:

**Service Terms**. Last updated: December 29, 2026

These are the terms for the work I do for you: bookkeeping, setups and maintenance. I’m Alex Stuart, and I work as Temple Stuart LLC. The site’s Terms of Service apply too. Where the two differ about this work, these apply.

### Every service (`#all`)

- **Paying.** Nothing is charged until I approve your request. Then I charge the card you saved the amount you agreed to. A monthly plan is charged again each month until you cancel.
- **Canceling.** You can cancel a monthly plan online at any time. I finish the month you’ve paid for, and you aren’t charged again.
- **Your first month.** If you’re not happy with the first month of a monthly plan, tell me before the second charge and I’ll refund it.
- **When I’m waiting on you.** If I wait 30 days for something I need from you, the work and the billing both pause until I have it.
- **Mistakes.** I fix my own mistakes free. If something has to be redone because of a change on your side, it’s $95 an hour, and I ask you first.
- **The most I could owe you.** If something goes wrong, the most I could owe you is what you paid me in the last three months.
- **What I’m not.** I’m a CPA candidate, not a licensed CPA. I don’t file taxes, run payroll, or give tax, legal or investment advice.

### Bookkeeping (`#bookkeeping`)

- **What’s included.** Cash-basis books for one business: every account matched to its statement, and a profit and loss statement and a balance sheet each month.
- **Your price.** Your price is set by your transactions a month and how many accounts you have. If you go over your level two months in a row, your price moves up one level. I email you 30 days before it changes.
- **Catch-up.** Past months are charged once, before I start on them.

### Setups (`#setups`)

- **Time.** A setup includes up to 20 hours of my time. After that I stop, unless you agree to more at $95 an hour.
- **Your accounts.** You open, own and pay for your hosting and provider accounts.
- **Using it in a business.** That needs the $99 a month plan, which starts the day your copy is running.

### Maintenance (`#maintenance`)

- **The plan.** $99 a month covers one hour of my time each month and your business license. More time is $95 an hour, and I ask you first.
- **By the hour.** $95 an hour, with a one-hour minimum.

Questions? Email me at astuart@templestuart.com.

## The words that changed elsewhere

- About Me, its first paragraph: after `the founder of Temple Stuart.`, the sentence `I’m a CPA candidate, not a licensed CPA.`
- The Privacy page, under Payment Information: a heading, Service Requests, and one paragraph: `When you send a request for bookkeeping, a setup or maintenance, or ask a question, we store what you typed so we can reply, even if you stop at the card step. If you save a card, Stripe stores it. We keep Stripe’s reference to it, its brand and last four digits, and the charge you agreed to and when.` Its date is December 29, 2026.
