# SERVICE-PAY-02: approving a request

What the platform owner does with a request from the guest home page: charge the card that was saved with it, email a price, or decline. `Requests-Reference.html` draws the block in every state, one block under each `data-state`. This file says what each press does, and holds every word a client reads. Where the two differ, stop and say so.

The people and the numbers in the reference are made up.

## The block

It is headed Requests and stands first on `/crm`, over the CRM's own tables. The platform owner alone sees it. For anyone else nothing is drawn.

One card for each request that has an order (`service_orders`), newest first. A request whose order is `replaced`, `declined` or `closed` is not in it; the Proposals table under it still holds every request as it came in. With none to show: No requests yet. Where the app has no way to send mail, over the cards, in red: Emails are off, for you and for your clients. In Vercel, check that SERVICES_EMAIL, RESEND_API_KEY and EMAIL_FROM are set, then redeploy.

A card holds the name, the business where there is one, the email, the phone and the site; the price; the service, the day it came in and how they found the site; every other answer, each under its question's own words, folded away once the request no longer waits for the owner; and one line that says how it stands, with what can be pressed.

It is drawn with the app's own classes: `SURFACE.card`, `CONTROL.primaryButton`, `CONTROL.ghostButton` and `CONTROL.input` of `src/lib/ds.ts`. The reference's sizes and colors are those classes' values. The first thing that can be pressed is the solid button and the rest are outlined; Close is always outlined.

**Every press that charges or emails asks once.** The line becomes the question, with a yes and Not yet. Close, Take the link back and Check with Stripe do not ask. One card asks at a time. While something is on its way, nothing else can be pressed. After any answer the block reads the requests again.

## How a request stands

| `state` | What it means | The line | What can be pressed |
|---|---|---|---|
| `open`, its price set | no card was saved | They stopped at the card step, so there is no card to charge. | Email a pay link, Decline |
| `open`, `quote` | its answers have no set price | They asked for a price. | two boxes and Email this price, Decline |
| `open`, by the hour | no card was saved | They stopped at the card step. Send a price, or decline. | the same |
| `open`, a question | `ask` | Write back from your email, or send a price. | two boxes and Email this price, Close |
| `ready` | a card is saved | {card} | Approve and charge {due}, Decline |
| `ready`, by the hour | a card is saved | {card}. Nothing is charged until you enter your hours. | Approve, Decline |
| `charging` | sent to Stripe, and no answer is kept | This went to Stripe, and no answer came back yet. It may or may not have gone through. Nothing more is charged until you check. | Check with Stripe |
| `refused` | the bank refused the first charge | The bank refused the card: {reason}. Nothing was charged. | Email a pay link, Decline |
| `linked`, the first payment | a pay link is out | You emailed a pay link on {day}. It isn’t paid yet. | Open the link; Email it again, or the two boxes and Email this price where the owner set the price; Decline |
| `linked`, the plan or hours | the same, later on | You emailed a pay link for {month} a month on {day}. It isn’t paid yet. Or: for {sum} on {day}. | Open the link, Email it again, Take the link back |
| `paid` | paid once | Paid {sum} on {day}. | Close |
| `paid`, a plan to start | a setup is paid for | the same | It’s running: start {month} a month, Close |
| the same, the plan refused | | The bank refused {month}: {reason}. The plan has not started. | the same, and Email a pay link before Close |
| `active` | the monthly plan runs | Paid {sum} on {day}. The next {month} is on {day}. | nothing |
| `active`, canceled | it ends with the month paid for | They canceled. It’s paid through {day}. | nothing |
| `active`, past due | the bank refused a month | The bank refused the last monthly payment. | nothing |
| `hourly` | approved, by the hour | Approved on {day}. After a charge: Paid {sum} on {day}. | one box and Charge {sum}, Close |
| `hourly`, refused | the bank refused the hours | The bank refused {sum}: {reason}. Nothing was charged. | the same, and Email a pay link before Close |
| `ended` | the plan is over | This plan ended on {day}. | Close |

Once something was paid, the card also holds Open in Stripe, the client's page there (`https://dashboard.stripe.com/customers/` and the customer's id).

A press the state does not offer is refused by the server too, by the same rule. So is one whose sum is not the sum due: the page sends the sum the owner saw.

**What is due.** Before the first payment: the sum charged once and the first month, but for a plan that starts later, whose month is not due yet. After it, for a plan that starts later: its month. For hours: the hours, at the hourly price. For a link that is out: what the link is for.

**The two boxes** take whole dollars, from 1 to 100,000, and at least one is filled. For a setup, Once must be, and a month starts later: the day the owner says the copy is running. For everything else a month starts at once. A price sent is the order's price from then on, and the boxes hold it while its link is out.

**The hours box** takes 1 to 40, in quarters.

**After a charge.** Paid: the first goes to `active` with a month in it and to `paid` without; the plan to `active`; hours to `hourly`. Refused: the first to `refused`, the plan to `paid`, hours to `hourly`. Never charged: the first back to `ready`, the plan to `paid`, hours to `hourly`.

## The words

- {card}: Visa ending 4242. Stripe's names in words: visa Visa, mastercard Mastercard, amex American Express, discover Discover, diners Diners Club, jcb JCB, unionpay UnionPay; any other, Card.
- Money: $2,650, and cents only where there are some: $118.75.
- Hours: 1 hour, 2 hours, 1.25 hours.
- Days, on the page: `instantDayWords` of `src/lib/operations/work.ts`. In a letter: `formatEndedOn` of `src/lib/lapse.ts`.
- {reason}: Stripe's decline code, or its error code where there is no other, with spaces for the underscores.
- The price at the top right: $250 / month, + $2,400 once; $1,950 one time, then $99 / month; $468 one time; $95 / hour; From $325 / month, asked for a price; $425 / month, your price; No price.

**The questions before a press**

- Charge {due} to the {card} now, then {month} every month?
- Charge {due} to the {card} now?
- Charge {due} to the {card} now? The {month} a month starts when you say the copy is running.
- Charge {sum} to the {card} for {hours}? Past one hour it goes on: Past one hour, they must have said yes first.
- Approve {name} and email them? Nothing is charged now.
- Email {name} a pay link for {due} today, then {month} every month?
- Email {name} a pay link for {due}? For a plan that starts later it goes on: The {month} a month starts when you say the copy is running.
- Where a link is out already, after either: The link before it stops working.
- Decline {name} and email them? Where a card is saved it goes on: Their card is not charged.

Where the first payment came by a link, the {card} is the card they paid with. The yes reads Yes, charge it; Yes, approve; Yes, email it; or Yes, decline.

**When it cannot**, in red under the line:

- the cancel page is off: Not charged. Your terms say a client can cancel online, and that page is off in Stripe. Open Settings, Billing, Customer portal: activate the link, let customers cancel at the end of the period, and save. For a link it opens Not sent.
- the request changed since the page was read: This request has changed. Reload the page.
- Stripe did not take it: Not charged. Stripe said: {its words}. For a link: Not sent. Stripe said: {its words}
- no answer to a charge: Stripe didn’t answer. Press Check with Stripe. To a link: Not sent. Stripe didn’t answer. Try again.
- checked too soon: Give it two minutes, then check.
- checked, and Stripe never charged it: It never went through, so nothing was charged.
- a price that is not one: That price can’t be sent. Use whole dollars, and for a setup fill in Once.
- the link was paid already: They had already paid this link, so nothing else was done. Where the client's letter did not go out, the sentence for that follows it.
- a link not taken back: The link is still open. Stripe didn’t take it back. Try again.
- not declined: Not declined. Stripe didn’t answer. Try again.
- the letter did not go out: The email to {email} did not go out. Write to them yourself. With a link that was made: The email to {email} did not go out. Open the link and send it yourself.
- no answer from the app: No answer came back. Reload the page before you press again.

## What each press does

1. **Approve and charge**, and **start the plan**. The order is claimed (`charging`) and the ledger says `sent`, in one transaction, before Stripe is asked. Then Stripe is asked once. Then the answer is kept, `paid`, `refused` or `void`, in one transaction. Then the letter. Where no answer came, nothing is guessed: the order stays `charging`.
2. **Approve**, by the hour. The order is `hourly`, and the client is emailed. Stripe is not asked.
3. **Charge {sum}**. As the first, for the hours.
4. **Email a pay link**, **Email this price**, **Email it again**. A link is made, kept with the order (`linked`), and emailed.
5. **Take the link back**. The order stands as before it. Nobody is emailed.
   Before a link's place is taken, by a new one, by this press or by Decline, it is shut at Stripe, and Stripe is asked whether it was paid. If it was, that payment is kept, the client is emailed, and nothing else is done.
6. **Check with Stripe**. Two minutes after it was sent at the earliest. It reads what Stripe holds for that charge and never sends it again. Paid, and the client is emailed then; refused; or never made, which frees the order to be charged again.
7. **Decline**. A card that is on a customer at Stripe is taken off it; the card and the sentence that was agreed to leave the order; and the client is emailed.
8. **Close**. The card leaves the block. Nobody is emailed.

## At Stripe

| Product id | Its name on the client's receipt | Used for |
|---|---|---|
| `service-books-month` | Bookkeeping | a month of books |
| `service-books-once` | Catch-up bookkeeping | catch-up |
| `service-full-once` | Full setup | |
| `service-partial-once` | Partial setup | |
| `service-plan-month` | Maintenance plan | the monthly plan of a setup, and Maintenance |
| `service-hours` | Maintenance by the hour | hours |
| `service-other-month`, `service-other-once` | Professional services | a price sent for a question, or for work its service has no product for |

On the pay page, by its button: By paying you agree to the service terms at templestuart.com/terms/services.

On a link that was used or shut: This link is no longer open. Reply to my email and I’ll send you a new one.

After paying: Thank you. Check your email for what comes next.

## The letters to a client

Plain text and html, from the address the app sends from, with replies going to `SERVICES_EMAIL`: the address of the services, not the owner's sign-in address. Each closes Alex.

Each opens Hi {first name}, the first word of the name they typed, where that word is letters alone (an apostrophe and a hyphen among them) and 30 characters at the most. Otherwise it opens Hi, and no more: a name can hold a web address, and this one is signed Alex.

**A card was saved.** Sent by the card step itself, once for a request, before the owner has looked. Subject: I got your request

> I got your bookkeeping request. I’ll check it and email you within one business day. Nothing is charged until I approve it.
>
> {if approved}
>
> The terms you agreed to: {the service's part of the terms page}
>
> If you need to change anything, reply to this email.

The request is named by its service: bookkeeping, full setup, partial setup or maintenance. {if approved} is the sentence they ticked, said to them:

- a month, or a month and once: If I approve it, I’ll charge your Visa ending 4242 $2,650 that day, then $250 every month until you cancel. You can cancel online at any time.
- once: If I approve it, I’ll charge your Visa ending 4242 $468 once, before I start.
- once, and a plan that starts later: If I approve it, I’ll charge your Visa ending 4242 $1,950 that day, then $99 every month from the day your copy is running until you cancel. You can cancel online at any time.
- by the hour: If I approve it, I’ll charge your Visa ending 4242 $95 for each hour I work, with a one-hour minimum. I’ll ask you before I go past one hour.

**The first charge went through.** Subject: You’re approved

> I’m glad to take this on. {charged}
>
> You can cancel online at any time: {cancel page} *(where a month is charged)*
>
> Next, I’ll email you a short list of what I need to start.

{charged} is one of:

- a month: I charged your Visa ending 4242 $195 today, for your first month. After this it’s $195 every month until you cancel.
- a month and once: I charged your Visa ending 4242 $2,650 today: $250 for your first month and $2,400 for catch-up. After this it’s $250 every month until you cancel. *(for the one-time work, not for catch-up, where the service is not bookkeeping)*
- once: I charged your Visa ending 4242 $600 today.
- once, and a plan that starts later: I charged your Visa ending 4242 $1,950 today. Your $99 a month plan starts the day your copy is running, and I’ll email you that day.

**Approved, by the hour.** Subject: You’re approved

> I’m glad to take this on. Nothing has been charged yet. Before I start, I’ll tell you how long I expect it to take. I charge your Mastercard ending 4444 $95 for each hour I work, with a one-hour minimum, and I’ll ask you before I go past one hour.

**A price.** Subject: Your price: $425 a month

> I looked at what you sent. I can take this on for $425 a month. If that works for you, pay here and I’ll start: {link}
>
> You can cancel online at any time. *(where there is a month)*
>
> If you have a question, reply to this email.

The price in words: $425 a month; $500 once; $900 once and $450 a month; $3,000 once, then $99 a month from the day your copy is running. The subject of the last stops at $99 a month.

**The bank refused the card.** Subject: Your card didn’t go through

> I’m glad to take this on, but your bank refused your Visa ending 4242, so nothing was charged. You can pay with another card here: {link}
>
> It’s {today}. You can cancel online at any time. *(the second sentence where there is a month)*

**No card was saved.** Subject: Your request is almost done

> Your request came in, but no card was saved with it. If you still want to go ahead, pay here and I’ll start: {link}
>
> It’s {today}. You can cancel online at any time. *(the second sentence where there is a month)*

{today}: $195 today, then $195 every month until you cancel; $600 today; or $1,950 today, then $99 a month from the day your copy is running.

**The plan started.** Subject: Your copy is running

> Your copy is running, so your $99 a month plan starts today. I charged your Visa ending 4242 $99. After this it’s $99 every month until you cancel.
>
> You can cancel online at any time: {cancel page}

**The plan or the hours, by a pay link.** Subject: Your card didn’t go through

> I couldn’t charge your card for {what}, so nothing was charged. You can pay with another card here: {link}

{what}: your $99 a month plan, or 1.25 hours of work.

**Hours were charged.** Subject: $190 for 2 hours of work

> I charged your Mastercard ending 4444 $190 today, for 2 hours of work. If anything looks off, reply to this email.

**A pay link was paid.** Subject: I got your payment

> Thank you. I got your {sum} today. *(for hours: today, for 2 hours of work)* After this it’s $425 every month until you cancel. *(where there is a month)* Your $99 a month plan starts the day your copy is running, and I’ll email you that day. *(where a plan starts later)*
>
> You can cancel online at any time: {cancel page} *(where there is a month)*
>
> Next, I’ll email you a short list of what I need to start. *(after the first payment alone)*

**Declined.** Subject: About your request

> Thank you for asking me. I can’t take this one on, so I wanted to tell you right away.
>
> Your card was not charged, and I’ve removed it from your request. *(where one was saved)*

## The letters to the owner

To `SERVICES_EMAIL`, where the letters of a new request and of a saved card go from now on too. From Stripe's own news, after it is kept. Each closes with the address of `/crm`.

- Paid: Bookkeeping, $425 (Sam Ortiz). They paid the link you sent. Where the client's own letter did not go out: The email to {email} did not go out. Write to them yourself. Where the link had been shut: They paid a link you had shut, so nothing changed in your CRM. Keep it or refund it in Stripe.
- Canceled: Bookkeeping (Maya Torres). It’s paid through January 30, 2027, and it ends that day.
- Kept: Bookkeeping (Maya Torres). They changed their mind, and the plan goes on.
- Card refused: Bookkeeping (Maya Torres). The bank refused this month’s payment.
- Ended: Bookkeeping (Maya Torres). The plan ended on January 30, 2027.
