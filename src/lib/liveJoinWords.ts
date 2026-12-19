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
 *     mode    the mode as it is said
 *     lines   in this order, each a key, a label and a text, each only when it has something to say:
 *               invite   "The invite"     the invite exactly as held, nothing trimmed; none when it holds no character that is not white space
 *               mode     "Who can come"   a sentence a mode
 *               spots    "Spots"          the number; none with no spots
 *               rsvpBy   "Answer by"      closed: the state's own words; else its date's label, JOIN and its clock in words; none with no time to answer by
 *               cost     "Cost"           "About $18.00 each", the row's budgetCents in the money formatter's words; none when it is null or not above 0
 *
 * An entry says of an event what the reader handed and no more — nothing of a guest, no count, no id, no address, no instant.
 */

import type { LiveDayItem, LiveStopDay } from './liveStops';
import { liveClockWords, liveWordItemOf } from './liveStopWords';
import { dayLabel } from './tripPostWords';
import { JOIN } from './tripPostPageWords';
import { functionalMoneyWords } from './books/functionalCurrency';
import { HOST_WORDS, STATE_WORDS, type HostMode } from './operations/hostedEvents';

export class LiveJoinWordsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LiveJoinWordsError';
  }
}

/** The lines an entry may draw under its head, in the order it draws them. */
export const LIVE_JOIN_LINE_KEYS = ['invite', 'mode', 'spots', 'rsvpBy', 'cost'] as const;
export type LiveJoinLineKey = (typeof LIVE_JOIN_LINE_KEYS)[number];

/** Each line's label — typed here, once. */
export const LIVE_JOIN_LABELS: Readonly<Record<LiveJoinLineKey, string>> = { invite: 'The invite', mode: 'Who can come', spots: 'Spots', rsvpBy: 'Answer by', cost: 'Cost' };

/** Who can come, a sentence a mode — typed here, once. */
export const LIVE_JOIN_MODE_WORDS: Readonly<Record<HostMode, string>> = {
  idea: 'Just an idea so far. Would you come?',
  open: 'Anyone can come',
  rsvp: 'Anyone, but I need a count',
  apply: 'Ask to come. I answer each one.',
};

/** What it costs each, the row's budgetCents in the one money formatter's words: 1800 → "About $18.00 each". */
export const liveJoinCostWords = (cents: number): string => `About ${functionalMoneyWords(cents)} each`;

/** A line under an entry's head: which of the five it is, its label and its text. */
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
  lines.push(line('mode', LIVE_JOIN_MODE_WORDS[host.mode]));
  if (host.spots !== null) lines.push(line('spots', String(host.spots)));
  if (host.closed) lines.push(line('rsvpBy', STATE_WORDS.closed));
  else if (host.rsvpBy !== null) lines.push(line('rsvpBy', `${dayLabel(host.rsvpBy.date)}${JOIN}${liveClockWords(host.rsvpBy.time)}`));
  if (item.row.budgetCents !== null && item.row.budgetCents > 0) lines.push(line('cost', liveJoinCostWords(item.row.budgetCents)));
  return { date: day.date, kind: said.kind, name: said.name, when: said.when === null ? label : `${label}${JOIN}${said.when}`, mode: HOST_WORDS[host.mode], lines };
}
