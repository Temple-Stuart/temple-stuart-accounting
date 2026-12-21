/**
 * HOST-04 (Alex, 2026-12-18) — THE JOIN SECTION'S WORDS: a stop page's first section says each item of the stop whose row
 * hands a hosted event (src/lib/liveStops.ts liveJoinsOf), and this leaf is every word of an entry. PURE: no prisma, nothing
 * of next, no react and no clock — the day and the item are arguments. Nothing is worked out twice: an item's TYPE, its name
 * and its clock are the journal's own words for the same item (src/lib/liveStopWords.ts liveWordItemOf); the mode's chip and
 * the closed words are the hosting rules' own (src/lib/operations/hostedEvents.ts HOST_WORDS, STATE_WORDS); a day's label is
 * the trip post's (src/lib/tripPostWords.ts dayLabel); a clock in words is the live page's (liveClockWords); an amount is the
 * one money formatter's (src/lib/books/functionalCurrency.ts functionalMoneyWords).
 *
 *   liveJoinItemOf(day, item)   { date, kind, name, when, mode, lines } — an item whose row hands no event is refused by name
 *     when    the day's label, then JOIN and the item's clock; the label alone when the item has no clock
 *     mode    the mode as it is said — BLOG-04 (Alex, 2026-12-21): for an event that already happened (the reader's `past`), its state's own words in its place, STATE_WORDS.past — CARDS-01 (2026-12-21): a card draws it at its foot, for such an event alone (src/components/trip/LivePlaces.tsx)
 *     lines   in this order, each a key, a label and a text, each only when it has something to say — CARDS-01 (Alex, 2026-12-21): these four, in this order, under these labels:
 *               invite   "Invitation text"   the invite exactly as held, nothing trimmed; none when it holds no character that is not white space
 *               rsvpBy   "RSVP by"           closed: the state's own words; else its date's label, JOIN and its clock in words; none with no time to answer by — BLOG-04 (2026-12-21): and none for an event that already happened
 *               going    "Spots / Going"     on every entry (HOST-05c, 2026-12-20): liveJoinGoingWords, those going and the spots left, or Full; never those who applied — BLOG-04 (2026-12-21): for an event that already happened, those going alone, the count: no spots left, no Full
 *               cost     "Expected Cost"     "About $18.00 each", the row's budgetCents in the money formatter's words; none when it is null or not above 0
 *             CARDS-01 (2026-12-21) — UNTIL THEN six: invite, mode, spots, going, rsvpBy and cost, under "The invite", "Who can come", "Spots", "Going", "Answer by" and "Cost" — the mode's line a sentence a mode, on every entry, and the spots' line the number, none with no spots
 *
 * An entry says of an event what the reader handed and no more — nothing of a guest, no id, no address, no instant; one count, those going, never those who applied (HOST-05c, 2026-12-20: "no count" until then).
 */

import type { LiveDayItem, LiveStopDay } from './liveStops';
import { liveClockWords, liveWordItemOf } from './liveStopWords';
import { dayLabel } from './tripPostWords';
import { JOIN } from './tripPostPageWords';
import { functionalMoneyWords } from './books/functionalCurrency';
import { HOST_WORDS, STATE_WORDS } from './operations/hostedEvents'; // CARDS-01 (2026-12-21): and type HostMode — the mode's words' key — until then

export class LiveJoinWordsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LiveJoinWordsError';
  }
}

/** The lines an entry may draw under its head, in the order it draws them. */
export const LIVE_JOIN_LINE_KEYS = ['invite', 'rsvpBy', 'going', 'cost'] as const; // CARDS-01 (Alex, 2026-12-21): the four, in this order — ['invite', 'mode', 'spots', 'going', 'rsvpBy', 'cost'] until then // HOST-05c (2026-12-20): 'going', after 'spots' — the five without it until then
export type LiveJoinLineKey = (typeof LIVE_JOIN_LINE_KEYS)[number];

/** Each line's label — typed here, once. */
export const LIVE_JOIN_LABELS: Readonly<Record<LiveJoinLineKey, string>> = { invite: 'Invitation text', rsvpBy: 'RSVP by', going: 'Spots / Going', cost: 'Expected Cost' }; // CARDS-01 (Alex, 2026-12-21): the four labels — { invite: 'The invite', mode: 'Who can come', spots: 'Spots', going: 'Going', rsvpBy: 'Answer by', cost: 'Cost' } until then // HOST-05c (2026-12-20): going: 'Going'

// CARDS-01 (2026-12-21): LIVE_JOIN_MODE_WORDS — who can come, a sentence a mode, the mode's line's text — went with that line: nothing else read it

/** What it costs each, the row's budgetCents in the one money formatter's words: 1800 → "About $18.00 each". */
export const liveJoinCostWords = (cents: number): string => `About ${functionalMoneyWords(cents)} each`;
/** HOST-05c (2026-12-20): THE GOING LINE — those going (in and accepted) and the spots left, or Full, each as the reader counted it (src/lib/liveStops.ts LiveStopHost: going, spotsLeft, full — nothing worked out here): full → "Full · {going} of {spots}"; no one going → "No one yet", then " · {left} left" when there are spots; else "{going}", or "{going} of {spots} · {left} left" when there are spots — " · " the page's JOIN. Never those who applied. Set on the blank line that stood here. */ export function liveJoinGoingWords(host: Pick<NonNullable<LiveDayItem['row']['host']>, 'spots' | 'going' | 'spotsLeft' | 'full'>): string { if (host.full) return `${STATE_WORDS.full}${JOIN}${host.going} of ${host.spots}`; const going = host.going === 0 ? 'No one yet' : host.spotsLeft === null ? String(host.going) : `${host.going} of ${host.spots}`; return host.spotsLeft === null ? going : `${going}${JOIN}${host.spotsLeft} left`; }
/** A line under an entry's head: which of the four it is, its label and its text (CARDS-01, 2026-12-21: of the six until then; HOST-05c, 2026-12-20: of the five until then). */
export interface LiveJoinLine { key: LiveJoinLineKey; label: string; text: string }

/** An entry of the section: its day's date, its TYPE, its name, when it is, its mode as it is said, and its lines. */
export interface LiveJoinItem { date: string; kind: string; name: string; when: string; mode: string; lines: LiveJoinLine[] }

/**
 * An item of a day whose row hands a hosted event, in the section's words. Its TYPE, its name and its clock are read from the
 * journal's own words for the item — never worked out again. An item whose row hands no event is no entry: thrown by name.
 */
export function liveJoinItemOf(day: Pick<LiveStopDay, 'date'>, item: LiveDayItem): LiveJoinItem {
  const host = item.row.host;
  if (host === null) throw new LiveJoinWordsError(`liveJoinItemOf: the ${item.row.kind} on ${day.date} hands no hosted event — only an item whose row hands one is an entry`);
  const said = liveWordItemOf(item);
  const label = dayLabel(day.date);
  const line = (key: LiveJoinLineKey, text: string): LiveJoinLine => ({ key, label: LIVE_JOIN_LABELS[key], text });
  const lines: LiveJoinLine[] = [];
  if (host.invite !== null && /\S/.test(host.invite)) lines.push(line('invite', host.invite));
  if (!host.past && host.closed) lines.push(line('rsvpBy', STATE_WORDS.closed)); // BLOG-04 (2026-12-21): no rsvpBy line on an event gone by (host.past) — `!host.past && ` new here and on the next line · CARDS-01 (2026-12-21): second, after the invite — after the mode's line, the spots' and the going line until then
  else if (!host.past && host.rsvpBy !== null) lines.push(line('rsvpBy', `${dayLabel(host.rsvpBy.date)}${JOIN}${liveClockWords(host.rsvpBy.time)}`));
  lines.push(line('going', host.past ? String(host.going) : liveJoinGoingWords(host))); // CARDS-01 (2026-12-21): third, after the rsvpBy line, the spots said in it — the mode's line (`line('mode', LIVE_JOIN_MODE_WORDS[host.mode])`) and the spots' own (`if (host.spots !== null) line('spots', String(host.spots))`) before it until then, and it before the rsvpBy line // HOST-05c (2026-12-20): every entry's going line · BLOG-04 (2026-12-21): an event that already happened says those going alone, the count — liveJoinGoingWords(host) on every entry until then
  if (item.row.budgetCents !== null && item.row.budgetCents > 0) lines.push(line('cost', liveJoinCostWords(item.row.budgetCents)));
  return { date: day.date, kind: said.kind, name: said.name, when: said.when === null ? label : `${label}${JOIN}${said.when}`, mode: host.past ? STATE_WORDS.past : HOST_WORDS[host.mode], lines }; // BLOG-04 (2026-12-21): an event that already happened says its state where its mode stands — HOST_WORDS[host.mode] on every entry until then
}
