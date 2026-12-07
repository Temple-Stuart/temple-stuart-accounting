/**
 * PLACES-01 (Alex, 2026-12-07) — A LIVE STOP'S PLACES, ONE SHORT LINE EACH: THE PLACES, THE PROMPT AND THE READERS.
 *
 * A place is one he went to: a day row of the stop (its days' rows, never a cost row) that has a vendor and is marked went
 * (liveRowWent). Claude writes three short lines for each — why I went, how it went, what I got done there — from that row's
 * own WHY, NOTES and WHAT, when the owner asks (src/app/api/operations/stop-places/route.ts); what comes back is kept as a
 * draft, and only what he publishes is published.
 *
 *   placesEntriesOf(stop)            every place, in day order, each day's rows in the order the stop's page draws them: the
 *                                    row's facts as it holds them, and its when — dayLabel, the row's when-line, the vendor —
 *                                    built as summaryEntriesOf builds its lines (src/lib/stopSummary.ts).
 *   PLACES_MAX_ENTRIES               the most places one write reads; more is refused by name (placesInputRefusal), and so is
 *                                    a message whose places run over SUMMARY_MAX_INPUT characters. Nothing is ever cut.
 *   PLACE_LINE_MAX                   the most characters of one line.
 *   placesSystemPrompt()             the voice: the five lines it shares with summarySystemPrompt, typed once in
 *                                    stopSummary.ts, and its own three.
 *   placesUserMessage(stop, places)  the place, the stop's dates, how many places, then each place as one block.
 *   parsePlaces(reply, places)       each place's three lines, in order — or a refusal by name; never repaired, never cut.
 *   placeTextsOf(value, count)       a publish's lines, held to the parser's limits — or a refusal by name.
 *   placeLineOf(facts, text)         a kept line: a place's facts, with its three lines and nothing else of the text.
 *   placeLinesOf(value)              a stored value read back — or a refusal by name.
 *   placeDayWords(facts)             PLACES-02 (2026-12-07): a place's day and hours — the page's link to its day;
 *   placeWhenWords(facts)            and with its vendor after them — an entry's when, built here once.
 *
 * PURE: no client, no database, no clock, no env — the stop is an argument.
 */
import type { LiveStop, LiveStopRow } from './liveStops';
import { dayLabel } from './tripPostWords';
import { JOIN } from './tripPostPageWords';
import { liveDatesWords, liveRowWent, liveRowWhenWords } from './liveStopWords';
import { titlePlace } from './wasHereWords';
import { SUMMARY_MAX_INPUT, VOICE_GUARD, VOICE_NEVER_ADD, VOICE_PLAIN_WORDS, VOICE_SPEAKER, VOICE_TOPICS } from './stopSummary';

/** A place's facts, as its row holds them: what a kept line carries beside its three lines. */
export type PlaceFacts = {
  day: string;
  start: string | null;
  end: string | null;
  kind: string;
  items: string | null;
  vendor: string;
  stars: number | null;
};

/** One place: its facts, its when, and the three things its row says — its WHY, NOTES and WHAT, each null when it holds none. */
export type PlaceEntry = PlaceFacts & {
  when: string;
  why: string | null;
  notes: string | null;
  what: string | null;
};

/** A place's three lines — why I went, how it went, what I got done there — each null or words. */
export type PlaceText = {
  why: string | null;
  how: string | null;
  what: string | null;
};

/** A kept line — what draft_lines and lines hold, one for each place: its facts and its three lines. */
export type PlaceLine = PlaceFacts & PlaceText;

/** PLACES-02 (Alex, 2026-12-07): a place's day and hours — dayLabel(day), JOIN, its when-line (liveRowWhenWords): the page's link to its day. */
export function placeDayWords(facts: PlaceFacts): string {
  return [dayLabel(facts.day), liveRowWhenWords(facts)].join(JOIN);
}

/** PLACES-02 (Alex, 2026-12-07): a place's whole when — placeDayWords, JOIN, its vendor: an entry's when, and the editor's line over its boxes. */
export function placeWhenWords(facts: PlaceFacts): string {
  return [placeDayWords(facts), facts.vendor].join(JOIN);
}

/** A row's place: none unless it has a vendor and is marked went. */
function entryOfRow(row: LiveStopRow): PlaceEntry[] {
  const vendor = row.vendor;
  if (vendor === null || !liveRowWent(row)) return [];
  const facts: PlaceFacts = { day: row.day, start: row.start, end: row.end, kind: row.kind, items: row.items, vendor, stars: row.stars };
  return [{
    ...facts,
    when: placeWhenWords(facts),
    why: row.why, notes: row.notes, what: row.what,
  }];
}

/** Every place of the stop: its days alone, in order, each day's rows as the page draws them — never a cost row. */
export function placesEntriesOf(stop: Pick<LiveStop, 'days'>): PlaceEntry[] {
  return stop.days.flatMap((day) => day.rows.flatMap(entryOfRow));
}

/** The most places one write reads. */
export const PLACES_MAX_ENTRIES = 50;
/** The most characters of one line. */
export const PLACE_LINE_MAX = 160;

/** What a place's block says where its row holds nothing. */
const NONE_SAID = '(none)';
const said = (text: string | null): string => (text === null ? NONE_SAID : text);

/** The places as the user message holds them: each one block — "n. when", then its WHY, NOTES and WHAT — a blank line between. */
export function placesEntryBlocks(entries: readonly PlaceEntry[]): string {
  return entries.map((entry, i) => [`${i + 1}. ${entry.when}`, `WHY: ${said(entry.why)}`, `NOTES: ${said(entry.notes)}`, `WHAT: ${said(entry.what)}`].join('\n')).join('\n\n');
}

/** Null when one write may read these places; otherwise why not, by name. The places are never cut. */
export function placesInputRefusal(entries: readonly PlaceEntry[]): string | null {
  if (entries.length > PLACES_MAX_ENTRIES) return `the stop holds ${entries.length} places, more than the ${PLACES_MAX_ENTRIES} one write reads — nothing is cut`;
  const characters = placesEntryBlocks(entries).length;
  return characters > SUMMARY_MAX_INPUT ? `the places hold ${characters} characters, more than the ${SUMMARY_MAX_INPUT} one write reads — nothing is cut` : null;
}

/** The places' own three lines: the shape, what each line reads, the answer. */
const PLACES_SHAPE = 'For each place, write three lines, each one short sentence under 100 characters: why, why I went; how, how it went; what, what I got done there.';
const PLACES_SOURCE = "Use only what that place's own entry says: its WHY, NOTES and WHAT. A line the entry does not say is null.";
const PLACES_ANSWER = 'Answer with JSON only: {"places": [{"n": 1, "why": "..." or null, "how": "..." or null, "what": "..." or null}]}, one item for each entry, in the entries\' order.';

/** The voice, in summarySystemPrompt's order: who speaks, the words, the shape, what each line reads, what is never added, what is spoken of, the guard, the answer. */
export function placesSystemPrompt(): string {
  return [VOICE_SPEAKER, VOICE_PLAIN_WORDS, PLACES_SHAPE, PLACES_SOURCE, VOICE_NEVER_ADD, VOICE_TOPICS, VOICE_GUARD, PLACES_ANSWER].join('\n');
}

/** The place, the stop's dates, how many places, then each place's block. */
export function placesUserMessage(stop: Pick<LiveStop, 'place' | 'from' | 'to'>, entries: readonly PlaceEntry[]): string {
  return [`Place: ${titlePlace(stop.place)}`, `Dates: ${liveDatesWords(stop)}`, `Places: ${entries.length}`, '', placesEntryBlocks(entries)].join('\n');
}

/** A place's lines, or why not, by name. */
export type PlaceTexts = { ok: true; texts: PlaceText[] } | { ok: false; why: string };
/** Stored lines read back, or why not, by name. */
export type PlaceLines = { ok: true; lines: PlaceLine[] } | { ok: false; why: string };

type Held<T> = { ok: true; value: T } | { ok: false; why: string };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const keysOf = (value: Record<string, unknown>): string => Object.keys(value).sort().join(', ');
/** It holds these keys and no other. */
const holdsAlone = (value: Record<string, unknown>, keys: readonly string[]): boolean => keysOf(value) === [...keys].sort().join(', ');

/** One line: null, or words — not blank, at most PLACE_LINE_MAX characters. Never trimmed, never cut. */
function lineOf(value: unknown, name: string): Held<string | null> {
  if (value === null) return { ok: true, value: null };
  if (typeof value !== 'string') return { ok: false, why: `${name} is neither null nor words` };
  if (value.trim() === '') return { ok: false, why: `${name} is blank` };
  if (value.length > PLACE_LINE_MAX) return { ok: false, why: `${name} is ${value.length} characters, more than ${PLACE_LINE_MAX}` };
  return { ok: true, value };
}

/** A place's three lines from an object that holds them, each held by lineOf — or why not, by name. */
function textOf(item: Record<string, unknown>, name: string): Held<PlaceText> {
  const why = lineOf(item.why, `${name}'s why`);
  if (!why.ok) return why;
  const how = lineOf(item.how, `${name}'s how`);
  if (!how.ok) return how;
  const what = lineOf(item.what, `${name}'s what`);
  if (!what.ok) return what;
  return { ok: true, value: { why: why.value, how: how.value, what: what.value } };
}

const ANSWER_WORDS = '{"places": [{"n", "why", "how", "what"}, …]}';
const REPLY_KEYS = ['places'] as const;
const ITEM_KEYS = ['n', 'why', 'how', 'what'] as const;
const TEXT_KEYS = ['why', 'how', 'what'] as const;

/** The reply, read as {"places": [...]} and nothing else, one item for each place in its order — or refused by name. Never repaired, never cut. */
export function parsePlaces(reply: string, entries: readonly PlaceEntry[]): PlaceTexts {
  let value: unknown;
  try {
    value = JSON.parse(reply);
  } catch {
    return { ok: false, why: `the reply is not JSON — ${ANSWER_WORDS} and nothing around it` };
  }
  if (!isRecord(value)) return { ok: false, why: 'the reply is not a JSON object' };
  if (!holdsAlone(value, REPLY_KEYS)) return { ok: false, why: `the reply holds [${keysOf(value)}], not "places" alone` };
  const places = value.places;
  if (!Array.isArray(places)) return { ok: false, why: '"places" is not an array' };
  if (places.length !== entries.length) return { ok: false, why: `"places" holds ${places.length} items, not one for each of the ${entries.length} places` };
  const texts: PlaceText[] = [];
  for (let i = 0; i < entries.length; i += 1) {
    const n = i + 1;
    const item: unknown = places[i];
    if (!isRecord(item)) return { ok: false, why: `place ${n} is not an object` };
    if (!holdsAlone(item, ITEM_KEYS)) return { ok: false, why: `place ${n} holds [${keysOf(item)}], not n, why, how and what alone` };
    if (item.n !== n) return { ok: false, why: `place ${n}'s n is ${JSON.stringify(item.n)}, not ${n}` };
    const text = textOf(item, `place ${n}`);
    if (!text.ok) return text;
    const entry = entries[i];
    const saysNothing = entry.why === null && entry.notes === null && entry.what === null;
    if (saysNothing && (text.value.why !== null || text.value.how !== null || text.value.what !== null)) return { ok: false, why: `place ${n}'s entry holds no WHY, NOTES or WHAT, yet a line is written for it` };
    texts.push(text.value);
  }
  return { ok: true, texts };
}

/** A publish's lines: exactly count items, each { why, how, what } alone, each line as the parser holds it — or refused by name. */
export function placeTextsOf(value: unknown, count: number): PlaceTexts {
  if (!Array.isArray(value)) return { ok: false, why: 'the lines are not an array' };
  if (value.length !== count) return { ok: false, why: `the lines hold ${value.length} items, not one for each of the ${count} places` };
  const texts: PlaceText[] = [];
  for (let i = 0; i < count; i += 1) {
    const item: unknown = value[i];
    if (!isRecord(item)) return { ok: false, why: `place ${i + 1} is not an object` };
    if (!holdsAlone(item, TEXT_KEYS)) return { ok: false, why: `place ${i + 1} holds [${keysOf(item)}], not why, how and what alone` };
    const text = textOf(item, `place ${i + 1}`);
    if (!text.ok) return text;
    texts.push(text.value);
  }
  return { ok: true, texts };
}

/** A kept line: the facts, as given, with the text's three lines — nothing else of the text. */
export function placeLineOf(facts: PlaceFacts, text: PlaceText): PlaceLine {
  return { day: facts.day, start: facts.start, end: facts.end, kind: facts.kind, items: facts.items, vendor: facts.vendor, stars: facts.stars, why: text.why, how: text.how, what: text.what };
}

const LINE_KEYS = ['day', 'start', 'end', 'kind', 'items', 'vendor', 'stars', 'why', 'how', 'what'] as const;
const isText = (value: unknown): value is string => typeof value === 'string';
const isTextOrNull = (value: unknown): value is string | null => value === null || typeof value === 'string';
const isNumberOrNull = (value: unknown): value is number | null => value === null || typeof value === 'number';

/** A stored value read back: 1 to PLACES_MAX_ENTRIES lines, each exactly a place's facts — each of the type its entry gives it — and its three lines as the parser holds them; or refused by name. */
export function placeLinesOf(value: unknown): PlaceLines {
  if (!Array.isArray(value)) return { ok: false, why: 'the stored lines are not an array' };
  if (value.length < 1 || value.length > PLACES_MAX_ENTRIES) return { ok: false, why: `the stored lines hold ${value.length} items, not 1 to ${PLACES_MAX_ENTRIES}` };
  const lines: PlaceLine[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const name = `stored place ${i + 1}`;
    const item: unknown = value[i];
    if (!isRecord(item)) return { ok: false, why: `${name} is not an object` };
    if (!holdsAlone(item, LINE_KEYS)) return { ok: false, why: `${name} holds [${keysOf(item)}], not ${LINE_KEYS.join(', ')} alone` };
    const { day, start, end, kind, items, vendor, stars } = item;
    if (!isText(day)) return { ok: false, why: `${name}'s day is not words` };
    if (!isTextOrNull(start)) return { ok: false, why: `${name}'s start is neither null nor words` };
    if (!isTextOrNull(end)) return { ok: false, why: `${name}'s end is neither null nor words` };
    if (!isText(kind)) return { ok: false, why: `${name}'s kind is not words` };
    if (!isTextOrNull(items)) return { ok: false, why: `${name}'s items is neither null nor words` };
    if (!isText(vendor)) return { ok: false, why: `${name}'s vendor is not words` };
    if (!isNumberOrNull(stars)) return { ok: false, why: `${name}'s stars is neither null nor a number` };
    const text = textOf(item, name);
    if (!text.ok) return text;
    lines.push(placeLineOf({ day, start, end, kind, items, vendor, stars }, text.value));
  }
  return { ok: true, lines };
}
