/**
 * DAYS-01 (Alex, 2026-12-07) — A LIVE STOP'S DAYS IN ITS OWNER'S VOICE: THE ENTRIES, THE ASK, THE PROMPT AND THE READERS.
 *
 * One paragraph a day and a title a week. A day is written for when it holds an ENTRY: a row of the stop that holds a record,
 * marked went or skipped (src/lib/liveStops.ts liveRowFilled) — a day row on its day, or (DAYCOST-01, 2026-12-07) a cost row on
 * the one day it happens (liveDayItemsOf: a flight on the day it lands, any other on the day it starts); its days' rows alone,
 * never a cost row, until then. Claude writes the paragraphs and the titles from those entries when the owner asks
 * (src/app/api/operations/stop-days/route.ts); what comes back is kept as a draft, and only what he publishes is published.
 *
 *   daysEntriesOf(stop)                  every day that holds an entry, in day order, each with its entries in the order of
 *                                        the day's items (liveDayItemsOf) — the order the page draws its chips. A day row's
 *                                        entry is its day, its when (dayLabel, the row's when-line, its vendor when it has one —
 *                                        built as summaryEntriesOf builds its lines, src/lib/stopSummary.ts) and the row's WENT,
 *                                        WHY, NOTES and WHAT. A cost row's (DAYCOST-01, 2026-12-07): its when is dayLabel, the
 *                                        page's cost word (liveCostName), the row's label, its clock in words — a flight's, its
 *                                        end — and its vendor, each one present; its WENT, WHY, NOTES and WHAT the same.
 *   DayStory, WeekTitle                  the kept words: { date, story } and { n, title }.
 *   DAY_STORY_MAX, WEEK_TITLE_MAX         a paragraph's and a title's most characters: SUMMARY_TEXT_MAX and SUMMARY_TITLE_MAX,
 *                                        imported.
 *   DAYS_MAX_ASK                         the most days one write asks for.
 *   daysAskOf(stop, days, titles)        what a write asks for: every day with an entry and no published paragraph, and every
 *                                        week with no published title that holds a day with a published paragraph or one
 *                                        asked for.
 *   daysUserMessage(stop, ask, entries)  the place, the stop's dates, what is asked, then a block for each day asked for or
 *                                        holding entries in an asked week.
 *   daysInputRefusal(ask, message)       more days than one write asks for, or more characters than it reads — by name.
 *   daysSystemPrompt()                   the voice: the five lines it shares with summarySystemPrompt, read from
 *                                        src/lib/stopSummary.ts, and its own three.
 *   DAYS_FORM                            AIFORM-01 (2026-12-07): the form a write's answer is filled in on (src/lib/ai/answerForm.ts),
 *                                        write_days — built from the parser's own keys.
 *   parseDays(value, ask)                the form's value read as the asked days' paragraphs and the asked weeks' titles, in order —
 *                                        or a refusal by name. AIFORM-01 (2026-12-07): the reply's text, parsed as JSON, until then.
 *   dayStoriesOf, weekTitlesOf           a publish's two lists, each date a day and each n a week of the stop read now — or
 *                                        a refusal by name.
 *   storedDaysOf, storedWeeksOf          a stored list read back — or a refusal by name.
 *
 * PURE: no client, no database, no clock, no env — the stop is an argument. Nothing is ever repaired or cut.
 */
import { liveDayItemsOf, liveRowFilled, type LiveStop, type LiveStopCost, type LiveStopRow } from './liveStops';
import { dayLabel } from './tripPostWords';
import { JOIN } from './tripPostPageWords';
import { liveCostName, liveDatesWords, liveRowLabel, liveRowWhenWords, liveSpanWords } from './liveStopWords';
import { titlePlace } from './wasHereWords';
import { SUMMARY_MAX_INPUT, SUMMARY_TEXT_MAX, SUMMARY_TITLE_MAX, VOICE_GUARD, VOICE_NEVER_ADD, VOICE_PLAIN_WORDS, VOICE_SPEAKER, VOICE_TOPICS } from './stopSummary';
import type { AnswerForm } from './ai/answerForm';

/** One entry: a row that holds a record — a day row, or a cost row on the day it happens (DAYCOST-01, 2026-12-07; a day row alone until then) — its day, its line, and its WENT, WHY, NOTES and WHAT as the row holds them. */
export type DayEntry = {
  day: string;
  when: string;
  went: string | null;
  why: string | null;
  notes: string | null;
  what: string | null;
};

/** A day that holds entries: its date and its entries, in the order the page draws its rows. */
export type DayEntries = { date: string; entries: DayEntry[] };

/** A row's entry on its day: none unless it holds a record. */
function entryOfRow(day: string, row: LiveStopRow): DayEntry[] {
  if (!liveRowFilled(row)) return [];
  return [{
    day,
    when: [dayLabel(day), liveRowWhenWords(row), ...(row.vendor === null ? [] : [row.vendor])].join(JOIN),
    went: row.went, why: row.why, notes: row.notes, what: row.what,
  }];
}

/**
 * DAYCOST-01 (2026-12-07): a cost row's entry on the day it happens (src/lib/liveStops.ts liveDayItemsOf) — none unless it holds a
 * record. Its when: the day's label, the page's own cost word (liveCostName), the row's label (liveRowLabel), its clock in words — its
 * start, a flight's end (liveSpanWords) — and its vendor, each one present, joined by JOIN. Its WENT, WHY, NOTES and WHAT as the row
 * holds them.
 */
function entryOfCost(day: string, cost: LiveStopCost): DayEntry[] {
  const row = cost.row;
  if (!liveRowFilled(row)) return [];
  const clock = cost.role === 'flight' ? liveSpanWords(null, row.end) : liveSpanWords(row.start, null);
  return [{
    day,
    when: [dayLabel(day), liveCostName(cost), liveRowLabel(row), ...(clock === null ? [] : [clock]), ...(row.vendor === null ? [] : [row.vendor])].join(JOIN),
    went: row.went, why: row.why, notes: row.notes, what: row.what,
  }];
}

/** Every day of the stop that holds an entry, in day order, each its entries in the order of its items (liveDayItemsOf) — DAYCOST-01 (2026-12-07): its own rows' and the cost rows' that happen on it, each cost row on its one day; "its days alone, never a cost row" until then. A day with none is left out. */
export function daysEntriesOf(stop: Pick<LiveStop, 'days' | 'costs'>): DayEntries[] {
  return stop.days.flatMap((day) => {
    const entries = liveDayItemsOf(stop, day).flatMap((item) => (item.cost === null ? entryOfRow(day.date, item.row) : entryOfCost(day.date, item.cost)));
    return entries.length === 0 ? [] : [{ date: day.date, entries }];
  });
}

/** The kept words: a day's paragraph, and a week's title by the week's number. */
export type DayStory = { date: string; story: string };
export type WeekTitle = { n: number; title: string };

/** A paragraph's and a title's most characters — the summaries' text's and title's (src/lib/stopSummary.ts). */
export const DAY_STORY_MAX = SUMMARY_TEXT_MAX;
export const WEEK_TITLE_MAX = SUMMARY_TITLE_MAX;
/** The most days one write asks for. */
export const DAYS_MAX_ASK = 31;

/** What one write asks for: the dates to tell and the weeks to title, each in order. */
export type DaysAsk = { dates: string[]; weeks: number[] };

/** Every day with an entry and no published paragraph; every week with no published title that holds a day with a published paragraph or one asked for. DAYCOST-01 (2026-12-07): it reads the stop's costs too, so a day whose only entry is a cost row's is asked while unpublished; 'days' and 'weeks' alone until then. */
export function daysAskOf(stop: Pick<LiveStop, 'days' | 'weeks' | 'costs'>, publishedDays: readonly DayStory[], publishedTitles: readonly WeekTitle[]): DaysAsk {
  const told = new Set(publishedDays.map((day) => day.date));
  const titled = new Set(publishedTitles.map((week) => week.n));
  const dates = daysEntriesOf(stop).map((day) => day.date).filter((date) => !told.has(date));
  const asked = new Set(dates);
  const weeks = stop.weeks
    .filter((week) => !titled.has(week.n) && stop.days.some((day) => week.first <= day.date && day.date <= week.last && (told.has(day.date) || asked.has(day.date))))
    .map((week) => week.n);
  return { dates, weeks };
}

/** What a block says where its row holds nothing. */
const NONE_SAID = '(none)';
const said = (text: string | null): string => (text === null ? NONE_SAID : text);

/** The number of the week that holds a date — a date in no week of the stop is refused by name. */
function weekOf(stop: Pick<LiveStop, 'weeks'>, date: string): number {
  const week = stop.weeks.find((w) => w.first <= date && date <= w.last);
  if (week === undefined) throw new Error(`stopDays: ${date} is in no week of the stop`);
  return week.n;
}

/** A day's block: its date, its day and its week, then each entry numbered from 1 — its when, WENT, WHY, NOTES and WHAT — a blank line between entries. */
function dayBlock(stop: Pick<LiveStop, 'weeks'>, day: DayEntries): string {
  const head = [day.date, dayLabel(day.date), `Week ${weekOf(stop, day.date)}`].join(JOIN);
  const entries = day.entries.map((entry, i) => [`${i + 1}. ${entry.when}`, `WENT: ${said(entry.went)}`, `WHY: ${said(entry.why)}`, `NOTES: ${said(entry.notes)}`, `WHAT: ${said(entry.what)}`].join('\n'));
  return [head, entries.join('\n\n')].join('\n');
}

/** The place, the stop's dates, what is asked ("none" when nothing), a blank line, then a block for each day asked for or holding entries in an asked week — in date order, once each, a blank line between blocks. */
export function daysUserMessage(stop: Pick<LiveStop, 'place' | 'from' | 'to' | 'weeks'>, ask: DaysAsk, entries: readonly DayEntries[]): string {
  const askedDates = new Set(ask.dates);
  const askedWeeks = new Set(ask.weeks);
  const blocks = entries.filter((day) => askedDates.has(day.date) || askedWeeks.has(weekOf(stop, day.date))).map((day) => dayBlock(stop, day));
  return [
    `Place: ${titlePlace(stop.place)}`,
    `Dates: ${liveDatesWords(stop)}`,
    `Paragraphs for: ${ask.dates.length === 0 ? 'none' : ask.dates.join(', ')}`,
    `Titles for weeks: ${ask.weeks.length === 0 ? 'none' : ask.weeks.join(', ')}`,
    '',
    blocks.join('\n\n'),
  ].join('\n');
}

/** Null when one write may ask this; otherwise why not, by name. Nothing is ever cut. */
export function daysInputRefusal(ask: DaysAsk, message: string): string | null {
  if (ask.dates.length > DAYS_MAX_ASK) return `the write asks for ${ask.dates.length} days, more than the ${DAYS_MAX_ASK} one write asks for — nothing is cut`;
  if (message.length > SUMMARY_MAX_INPUT) return `the message holds ${message.length} characters, more than the ${SUMMARY_MAX_INPUT} one write reads — nothing is cut`;
  return null;
}

/** The parser's keys — a reply's, a day's and a week's: what parseDays holds the form's value to, and what DAYS_FORM is built from. */
const REPLY_KEYS = ['days', 'weeks'] as const;
const DAY_KEYS = ['date', 'story'] as const;
const WEEK_KEYS = ['n', 'title'] as const;

/**
 * AIFORM-01 (2026-12-07): the form a write's answer is filled in on, forced (src/lib/ai/answerForm.ts formCall) — built from the parser's own
 * keys: "days", a list of { date, story }, and "weeks", a list of { n, title }; every key required, no other allowed. Its name is typed here
 * once, and the answer line reads it.
 */
export const DAYS_FORM: AnswerForm = {
  name: 'write_days',
  description: 'The paragraphs for the days asked for and the titles for the weeks asked for, each in the order asked.',
  input_schema: {
    type: 'object',
    properties: {
      [REPLY_KEYS[0]]: { type: 'array', items: { type: 'object', properties: { [DAY_KEYS[0]]: { type: 'string' }, [DAY_KEYS[1]]: { type: 'string' } }, required: [...DAY_KEYS], additionalProperties: false } },
      [REPLY_KEYS[1]]: { type: 'array', items: { type: 'object', properties: { [WEEK_KEYS[0]]: { type: 'integer' }, [WEEK_KEYS[1]]: { type: 'string' } }, required: [...WEEK_KEYS], additionalProperties: false } },
    },
    required: [...REPLY_KEYS],
    additionalProperties: false,
  },
};

/** The days' own three lines: the shape, what each reads, the answer — AIFORM-01 (2026-12-07): the answer fills in DAYS_FORM, by its name ("Answer with JSON only" and its shape until then). */
const DAYS_SHAPE = 'For each day asked for, write one paragraph that tells that day in order, in one to eight sentences, under 900 characters. For each week asked for, write a title of two to eight words.';
const DAYS_SOURCE = "A day's paragraph uses only that day's own entries. A week's title uses only the entries of that week's days. A row marked skipped did not go as planned: say only what its own entry says about it.";
const DAYS_ANSWER = `Answer by filling in the form ${DAYS_FORM.name}: one item in "days" for each day asked for and one in "weeks" for each week asked for, in the order asked.`;

/** The voice, in summarySystemPrompt's order: who speaks, the words, the shape, what each reads, what is never added, what is spoken of, the guard, the answer. */
export function daysSystemPrompt(): string {
  return [VOICE_SPEAKER, VOICE_PLAIN_WORDS, DAYS_SHAPE, DAYS_SOURCE, VOICE_NEVER_ADD, VOICE_TOPICS, VOICE_GUARD, DAYS_ANSWER].join('\n');
}

/** The asked days' paragraphs and the asked weeks' titles, or why not, by name. */
export type DaysWords = { ok: true; days: DayStory[]; weeks: WeekTitle[] } | { ok: false; why: string };
/** A list of paragraphs or of titles, or why not, by name. */
export type DayStories = { ok: true; days: DayStory[] } | { ok: false; why: string };
export type WeekTitles = { ok: true; weeks: WeekTitle[] } | { ok: false; why: string };

type Held<T> = { ok: true; value: T } | { ok: false; why: string };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const keysOf = (value: Record<string, unknown>): string => Object.keys(value).sort().join(', ');
/** It holds these keys and no other. */
const holdsAlone = (value: Record<string, unknown>, keys: readonly string[]): boolean => keysOf(value) === [...keys].sort().join(', ');

/** Words: not blank, at most `max` characters. Never trimmed, never cut. */
function wordsOf(value: unknown, name: string, max: number): Held<string> {
  if (typeof value !== 'string') return { ok: false, why: `${name} is not words` };
  if (value.trim() === '') return { ok: false, why: `${name} is blank` };
  if (value.length > max) return { ok: false, why: `${name} is ${value.length} characters, more than ${max}` };
  return { ok: true, value };
}

/**
 * The form's value (DAYS_FORM, as formAnswerOf hands it — AIFORM-01, 2026-12-07: the reply's text, parsed as JSON, until then), read as
 * {"days": [...], "weeks": [...]} and nothing else — one item for each asked day and week, in the order asked — or refused by name. Never
 * parsed, never repaired, never cut.
 */
export function parseDays(value: unknown, ask: DaysAsk): DaysWords {
  if (!isRecord(value)) return { ok: false, why: 'the reply is not a JSON object' };
  if (!holdsAlone(value, REPLY_KEYS)) return { ok: false, why: `the reply holds [${keysOf(value)}], not "days" and "weeks" alone` };
  const { days, weeks } = value;
  if (!Array.isArray(days)) return { ok: false, why: '"days" is not an array' };
  if (days.length !== ask.dates.length) return { ok: false, why: `"days" holds ${days.length} items, not one for each of the ${ask.dates.length} days asked for` };
  if (!Array.isArray(weeks)) return { ok: false, why: '"weeks" is not an array' };
  if (weeks.length !== ask.weeks.length) return { ok: false, why: `"weeks" holds ${weeks.length} items, not one for each of the ${ask.weeks.length} weeks asked for` };
  const stories: DayStory[] = [];
  for (let i = 0; i < ask.dates.length; i += 1) {
    const name = `day ${i + 1}`;
    const item: unknown = days[i];
    if (!isRecord(item)) return { ok: false, why: `${name} is not an object` };
    if (!holdsAlone(item, DAY_KEYS)) return { ok: false, why: `${name} holds [${keysOf(item)}], not date and story alone` };
    if (item.date !== ask.dates[i]) return { ok: false, why: `${name}'s date is ${JSON.stringify(item.date)}, not ${ask.dates[i]}, the date asked in its place` };
    const story = wordsOf(item.story, `${name}'s story`, DAY_STORY_MAX);
    if (!story.ok) return story;
    stories.push({ date: ask.dates[i], story: story.value });
  }
  const titles: WeekTitle[] = [];
  for (let i = 0; i < ask.weeks.length; i += 1) {
    const name = `week ${i + 1}`;
    const item: unknown = weeks[i];
    if (!isRecord(item)) return { ok: false, why: `${name} is not an object` };
    if (!holdsAlone(item, WEEK_KEYS)) return { ok: false, why: `${name} holds [${keysOf(item)}], not n and title alone` };
    if (item.n !== ask.weeks[i]) return { ok: false, why: `${name}'s n is ${JSON.stringify(item.n)}, not ${ask.weeks[i]}, the week asked in its place` };
    const title = wordsOf(item.title, `${name}'s title`, WEEK_TITLE_MAX);
    if (!title.ok) return title;
    titles.push({ n: ask.weeks[i], title: title.value });
  }
  return { ok: true, days: stories, weeks: titles };
}

/** A list of { date, story } alone: each date one `dateRefusal` passes (null) and after the one before it, each story as parseDays holds it — or refused by name. */
function storiesOf(value: unknown, list: string, itemWord: string, dateRefusal: (date: unknown, item: string) => string | null): DayStories {
  if (!Array.isArray(value)) return { ok: false, why: `${list} are not an array` };
  const days: DayStory[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const item: unknown = value[i];
    const itemName = `${itemWord} ${i + 1}`;
    if (!isRecord(item)) return { ok: false, why: `${itemName} is not an object` };
    if (!holdsAlone(item, DAY_KEYS)) return { ok: false, why: `${itemName} holds [${keysOf(item)}], not date and story alone` };
    const { date } = item;
    const refused = dateRefusal(date, itemName);
    if (refused !== null) return { ok: false, why: refused };
    if (typeof date !== 'string') return { ok: false, why: `${itemName}'s date is not words` };
    if (i > 0 && date <= days[i - 1].date) return { ok: false, why: `${itemName}'s date ${date} does not come after ${days[i - 1].date}` };
    const story = wordsOf(item.story, `${itemName}'s story`, DAY_STORY_MAX);
    if (!story.ok) return story;
    days.push({ date, story: story.value });
  }
  return { ok: true, days };
}

/** A list of { n, title } alone: each n one `nRefusal` passes (null) and after the one before it, each title as parseDays holds it — or refused by name. */
function titlesOf(value: unknown, list: string, itemWord: string, nRefusal: (n: unknown, item: string) => string | null): WeekTitles {
  if (!Array.isArray(value)) return { ok: false, why: `${list} are not an array` };
  const weeks: WeekTitle[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const item: unknown = value[i];
    const itemName = `${itemWord} ${i + 1}`;
    if (!isRecord(item)) return { ok: false, why: `${itemName} is not an object` };
    if (!holdsAlone(item, WEEK_KEYS)) return { ok: false, why: `${itemName} holds [${keysOf(item)}], not n and title alone` };
    const { n } = item;
    const refused = nRefusal(n, itemName);
    if (refused !== null) return { ok: false, why: refused };
    if (typeof n !== 'number') return { ok: false, why: `${itemName}'s n is not a number` };
    if (i > 0 && n <= weeks[i - 1].n) return { ok: false, why: `${itemName}'s n ${n} does not come after ${weeks[i - 1].n}` };
    const title = wordsOf(item.title, `${itemName}'s title`, WEEK_TITLE_MAX);
    if (!title.ok) return title;
    weeks.push({ n, title: title.value });
  }
  return { ok: true, weeks };
}

/** A publish's paragraphs: an array, possibly empty, of { date, story } alone — each date a day of the stop read now, strictly ascending, each story as parseDays holds it — or refused by name. */
export function dayStoriesOf(value: unknown, stop: Pick<LiveStop, 'days'>): DayStories {
  const ofStop = new Set(stop.days.map((day) => day.date));
  return storiesOf(value, 'the days', 'day', (date, item) => (typeof date === 'string' && ofStop.has(date) ? null : `${item}'s date ${JSON.stringify(date)} is not a day of the stop`));
}

/** A publish's titles: an array, possibly empty, of { n, title } alone — each n a week of the stop read now, strictly ascending, each title as parseDays holds it — or refused by name. */
export function weekTitlesOf(value: unknown, stop: Pick<LiveStop, 'weeks'>): WeekTitles {
  const ofStop = new Set(stop.weeks.map((week) => week.n));
  return titlesOf(value, 'the weeks', 'week', (n, item) => (typeof n === 'number' && ofStop.has(n) ? null : `${item}'s n ${JSON.stringify(n)} is not a week of the stop`));
}

/** The most items a stored list holds — as the CHECKs (trip_stop_days) hold them. */
export const STORED_DAYS_MAX = 400;
export const STORED_WEEKS_MAX = 60;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A stored list of paragraphs read back: 0 to STORED_DAYS_MAX items of { date, story } alone, dates YYYY-MM-DD strictly ascending, stories as parseDays holds them — or refused by name. */
export function storedDaysOf(value: unknown): DayStories {
  if (Array.isArray(value) && value.length > STORED_DAYS_MAX) return { ok: false, why: `the stored days hold ${value.length} items, more than ${STORED_DAYS_MAX}` };
  return storiesOf(value, 'the stored days', 'stored day', (date, item) => (typeof date === 'string' && ISO_DATE.test(date) ? null : `${item}'s date ${JSON.stringify(date)} is not YYYY-MM-DD`));
}

/** A stored list of titles read back: 0 to STORED_WEEKS_MAX items of { n, title } alone, n whole numbers from 1 strictly ascending, titles as parseDays holds them — or refused by name. */
export function storedWeeksOf(value: unknown): WeekTitles {
  if (Array.isArray(value) && value.length > STORED_WEEKS_MAX) return { ok: false, why: `the stored weeks hold ${value.length} items, more than ${STORED_WEEKS_MAX}` };
  return titlesOf(value, 'the stored weeks', 'stored week', (n, item) => (typeof n === 'number' && Number.isInteger(n) && n >= 1 ? null : `${item}'s n ${JSON.stringify(n)} is not a whole number from 1`));
}
