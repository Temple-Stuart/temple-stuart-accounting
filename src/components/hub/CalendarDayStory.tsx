'use client';

/**
 * CalendarDayStory (DAYS-02, 2026-12-07) — THE DAY'S PARAGRAPH UNDER THE CALENDAR: on /calendar, under the grid, the card for the day
 * the page picked (today at first, then the day of any event or day opened — HubCalendar's onPickDay), for a day of one of the owner's
 * live stops: the day and its place, its week's title box, the day's paragraph box, whether the day is published or drafted, and
 * Write (Rewrite) and Publish. It speaks to DAYS-01's owner-only route alone (src/app/api/operations/stop-days/route.ts):
 *   · ON MOUNT, AND WHENEVER THE DAY CHANGES, it asks GET ?day=<day> with SAME — redirect 'manual' and the page's own cookies. Only a
 *     200 JSON answer it can read, holding the day, draws the card; a 5xx can reach the owner alone, past the gate, so it draws the
 *     card with its own words (wordsOf); a 404 (a day of no live stop, or anyone not the owner), a redirect, a 401, any other answer
 *     and a read that never reached the server draw nothing (dayDrawOf).
 *   · CAL-EDIT (2026-12-07): AND WHENEVER THE PAGE'S `reads` CHANGES — a Time row written from its calendar panel — it asks again. A
 *     read of the day it already draws replaces only what the read draws, keeping the boxes, the request out and the said line, so
 *     nothing typed is lost (againOf); any other read is the card (cardOf).
 *   · IT NEVER DRAWS ON THE SERVER: it draws nothing until its read answers.
 *   · THE BOXES OPEN ON THE NEWEST WORDS, item by item (dayStoryOf): the paragraph on the newest words for the day, the title on the
 *     newest for its week — the published words when their instant is as new as the draft's or newer, else the draft's
 *     (StopSummaryPanel.tsx newestBox's rule, SUMMARY-03); the one list's when one list holds the item; none when neither does.
 *   · WRITE sends POST { stop } — DAYS-01's one paid call, behind its gate and its AI caps: every recorded day of the stop not yet
 *     published, with the week titles. This day's box and its week's box take the new draft's words when it holds them, and keep their
 *     own when it does not (boxesAfterWrite).
 *   · PUBLISH sends PATCH { stop, days, weeks }: the published lists with this day's paragraph and its week's title in their place,
 *     each left out when its box is empty, the words as typed (publishBodyOf) — then it reads GET again and draws that answer.
 *   · A refusal says writeAnswerOf's words; a 200 whose draft cannot be read says so with its status.
 * Every word is src/lib/liveStopWords.ts's, src/lib/tripPostWords.ts's or src/lib/tripPostPageWords.ts's; every text is a React text
 * child. Its state is React state: it stores nothing in the browser, writes nothing to the address, and reads no clock — the page
 * hands it the day.
 */
import { useEffect, useState } from 'react';
import { labelClass } from '@/components/hub/EventDetailPanel';
import { JSON_BODY, SAME, instantOf, readableAt, send, wordsOf, writeAnswerOf, type Reply } from '@/components/trip/StopSummaryPanel';
import { dayLabel } from '@/lib/tripPostWords';
import { JOIN, dayOfWords } from '@/lib/tripPostPageWords';
import {
  LIVE_DAY_STORY_LABEL, LIVE_DAYS_NOTHING_RECORDED, LIVE_SUMMARY_NOT_PUBLISHED, LIVE_SUMMARY_PUBLISH, LIVE_SUMMARY_REWRITE, LIVE_SUMMARY_WRITE,
  liveSummaryDraftWords, liveSummaryNoWords, liveSummaryPublishedWords, liveWeekTitleBoxWords, liveWeekWords,
} from '@/lib/liveStopWords';

/** The route the card speaks to — DAYS-01's, owner-only. */
export const DAYS_ROUTE = '/api/operations/stop-days';
/** Read: GET ?day=<day>. */
export const dayReadUrl = (day: string): string => `${DAYS_ROUTE}?day=${encodeURIComponent(day)}`;
export const dayReadInit: RequestInit = { ...SAME };
/** Write: POST { stop }. */
export const dayWriteInit = (stopId: string): RequestInit => ({ ...SAME, method: 'POST', headers: JSON_BODY, body: JSON.stringify({ stop: stopId }) });

/** A day's paragraph and a week's title, as the route answers them. */
export interface DayItem {
  readonly date: string;
  readonly story: string;
}
export interface WeekItem {
  readonly n: number;
  readonly title: string;
}
/** A draft, or the published words: the paragraphs, the titles and their instant. */
export interface DayLists {
  readonly days: readonly DayItem[];
  readonly weeks: readonly WeekItem[];
  readonly at: string;
}
/** GET's answer, read whole. */
export interface DayAnswer {
  readonly stop: string;
  readonly place: string;
  readonly days: readonly { readonly date: string; readonly n: number }[];
  readonly weeks: readonly { readonly n: number; readonly first: string; readonly last: string }[];
  readonly draft: DayLists | null;
  readonly published: DayLists | null;
  readonly recorded: readonly string[];
  readonly ask: { readonly dates: readonly string[]; readonly weeks: readonly number[] };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string';
const isWhole = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value);

/** Every item of a list, each read by one reader — or undefined when the value is not an array, or an item cannot be read. */
function allOf<T>(value: unknown, itemOf: (item: unknown) => T | undefined): T[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items: T[] = [];
  for (const item of value) {
    const read = itemOf(item);
    if (read === undefined) return undefined;
    items.push(read);
  }
  return items;
}
function dayItemOf(value: unknown): DayItem | undefined {
  if (!isRecord(value)) return undefined;
  const { date, story } = value;
  return isText(date) && isText(story) ? { date, story } : undefined;
}
function weekItemOf(value: unknown): WeekItem | undefined {
  if (!isRecord(value)) return undefined;
  const { n, title } = value;
  return isWhole(n) && isText(title) ? { n, title } : undefined;
}
function stopDayOf(value: unknown): DayAnswer['days'][number] | undefined {
  if (!isRecord(value)) return undefined;
  const { date, n } = value;
  return isText(date) && isWhole(n) ? { date, n } : undefined;
}
function stopWeekOf(value: unknown): DayAnswer['weeks'][number] | undefined {
  if (!isRecord(value)) return undefined;
  const { n, first, last } = value;
  return isWhole(n) && isText(first) && isText(last) ? { n, first, last } : undefined;
}
const textOf = (value: unknown): string | undefined => (isText(value) ? value : undefined);
const wholeOf = (value: unknown): number | undefined => (isWhole(value) ? value : undefined);

/** A draft or the published words as the route answers them — or undefined when the answer does not hold them, or their instant cannot be read. */
export function listsOf(value: unknown): DayLists | undefined {
  if (!isRecord(value)) return undefined;
  const { days, weeks, at } = value;
  const dayItems = allOf(days, dayItemOf);
  const weekItems = allOf(weeks, weekItemOf);
  return readableAt(at) && dayItems !== undefined && weekItems !== undefined ? { days: dayItems, weeks: weekItems, at } : undefined;
}

/** GET's answer — or undefined when any part of it cannot be read. */
export function dayAnswerOf(body: Readonly<Record<string, unknown>>): DayAnswer | undefined {
  const { stop, place, days, weeks, draft, published, recorded, ask } = body;
  if (!isText(stop) || !isText(place) || !isRecord(ask)) return undefined;
  const stopDays = allOf(days, stopDayOf);
  const stopWeeks = allOf(weeks, stopWeekOf);
  const draftLists = draft === null ? null : listsOf(draft);
  const publishedLists = published === null ? null : listsOf(published);
  const recordedDates = allOf(recorded, textOf);
  const askedDates = allOf(ask.dates, textOf);
  const askedWeeks = allOf(ask.weeks, wholeOf);
  if (stopDays === undefined || stopWeeks === undefined || draftLists === undefined || publishedLists === undefined) return undefined;
  if (recordedDates === undefined || askedDates === undefined || askedWeeks === undefined) return undefined;
  return { stop, place, days: stopDays, weeks: stopWeeks, draft: draftLists, published: publishedLists, recorded: recordedDates, ask: { dates: askedDates, weeks: askedWeeks } };
}

/** One item's words in one list, with the list's instant — or null when the list does not hold the item. */
type Held = { readonly words: string; readonly at: string } | null;
const storyHeld = (lists: DayLists | null, date: string): Held => {
  if (lists === null) return null;
  const item = lists.days.find((d) => d.date === date);
  return item === undefined ? null : { words: item.story, at: lists.at };
};
const titleHeld = (lists: DayLists | null, n: number): Held => {
  if (lists === null) return null;
  const item = lists.weeks.find((w) => w.n === n);
  return item === undefined ? null : { words: item.title, at: lists.at };
};

/**
 * One item's newest words — SUMMARY-03's rule (StopSummaryPanel.tsx newestBox), item by item: when both lists hold it, the published
 * words when their instant is as new as the draft's or newer (instantOf), else the draft's; when one list holds it, that one's words;
 * when neither does, none. Pure.
 */
export function newestWords(draft: Held, published: Held): string | null {
  if (published !== null && draft !== null) return instantOf(published.at) >= instantOf(draft.at) ? published.words : draft.words;
  if (published !== null) return published.words;
  return draft === null ? null : draft.words;
}

/** The day's own facts: its n among the stop's days and their count, its week, whether it holds a record, the words its two boxes open on, and whether it has its boxes. */
export interface DayStoryFacts {
  readonly n: number;
  readonly count: number;
  readonly week: { readonly n: number; readonly first: string; readonly last: string };
  readonly recorded: boolean;
  readonly story: string | null;
  readonly title: string | null;
  readonly boxes: boolean;
}

/**
 * The day's facts, from GET's answer — pure: the paragraph box opens on the newest words for the date, the title box on the newest for
 * its week (newestWords). The day has its boxes when it holds a record or a list holds words for it or its week. Undefined when the
 * answer does not hold the day, or no week of it holds the day.
 */
export function dayStoryOf(answer: DayAnswer, day: string): DayStoryFacts | undefined {
  const own = answer.days.find((d) => d.date === day);
  const week = answer.weeks.find((w) => w.first <= day && day <= w.last);
  if (own === undefined || week === undefined) return undefined;
  const story = newestWords(storyHeld(answer.draft, day), storyHeld(answer.published, day));
  const title = newestWords(titleHeld(answer.draft, week.n), titleHeld(answer.published, week.n));
  const recorded = answer.recorded.includes(day);
  return { n: own.n, count: answer.days.length, week, recorded, story, title, boxes: recorded || story !== null || title !== null };
}

/** What a read draws: nothing; the day's card; or the card with its words alone (a 5xx). */
export type DayDraw = { readonly draw: 'nothing' } | { readonly draw: 'day'; readonly answer: DayAnswer } | { readonly draw: 'words'; readonly words: string };
const DRAW_NOTHING: DayDraw = { draw: 'nothing' };

/** Only a 200 JSON answer it can read, holding the day, draws the card; a 5xx draws the card with its own words; every other reply draws nothing. */
export function dayDrawOf(reply: Reply, day: string): DayDraw {
  if (reply.kind !== 'answered') return DRAW_NOTHING;
  const { status, body } = reply;
  if (status === 200) {
    const answer = body === null ? undefined : dayAnswerOf(body);
    return answer === undefined || dayStoryOf(answer, day) === undefined ? DRAW_NOTHING : { draw: 'day', answer };
  }
  if (status >= 500) return { draw: 'words', words: wordsOf(status, body) };
  return DRAW_NOTHING;
}

/** The two boxes' words. */
export interface DayBoxes {
  readonly story: string;
  readonly title: string;
}

/** A write's new draft fills this day's box and its week's box when it holds their words; each keeps its own when it does not. Pure. */
export function boxesAfterWrite(draft: DayLists, day: string, week: number, own: DayBoxes): DayBoxes {
  const story = draft.days.find((d) => d.date === day);
  const title = draft.weeks.find((w) => w.n === week);
  return { story: story === undefined ? own.story : story.story, title: title === undefined ? own.title : title.title };
}

/** What Publish sends. */
export interface DayPublish {
  readonly stop: string;
  readonly days: readonly DayItem[];
  readonly weeks: readonly WeekItem[];
}

/**
 * Publish's body — pure: the published days, with this day's item replaced by { date, story: its box } in date order, or left out
 * when the box is the empty string; the published weeks, with this week's item replaced by { n, title: its box } in order, or left
 * out when that box is empty. Every other published item is sent as it is, and the words as typed, never trimmed.
 */
export function publishBodyOf(answer: DayAnswer, day: string, week: number, boxes: DayBoxes): DayPublish {
  const days = (answer.published === null ? [] : answer.published.days).filter((d) => d.date !== day);
  const weeks = (answer.published === null ? [] : answer.published.weeks).filter((w) => w.n !== week);
  if (boxes.story !== '') days.push({ date: day, story: boxes.story });
  if (boxes.title !== '') weeks.push({ n: week, title: boxes.title });
  return { stop: answer.stop, days: days.sort((a, b) => a.date.localeCompare(b.date)), weeks: weeks.sort((a, b) => a.n - b.n) };
}
/** Publish: PATCH { stop, days, weeks }. */
export const dayPublishInit = (body: DayPublish): RequestInit => ({ ...SAME, method: 'PATCH', headers: JSON_BODY, body: JSON.stringify(body) });

/** The boxes' classes: CorrectEventForm.tsx's INPUT at the body's size — a paragraph cannot be read at 11px. CAL-EDIT (2026-12-07): BOX, STATE, PUBLISH_BUTTON and SAID are exported — a Time row's box (TimeRowBox.tsx) wears them. */
export const BOX = 'w-full rounded border border-border bg-white px-2 py-1.5 text-sm text-text-primary outline-none focus:border-brand-purple';
export const STATE = 'font-mono text-xs text-text-faint';
/** Write wears EventDetailPanel.tsx's button classes, and Publish's disabled look (CAL-EDIT, 2026-12-07 — none until then); Publish, MatchReviewSection.tsx's primary classes. */
const WRITE_BUTTON = 'rounded border border-border px-3 py-1.5 text-xs text-text-muted hover:bg-bg-row disabled:opacity-50';
export const PUBLISH_BUTTON = 'rounded bg-brand-purple px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50';
export const SAID = 'text-xs text-status-danger';
/** The card, in the event panel's own look: its card (EventDetailPanel.tsx) at the panel's width. */
const CARD = 'mt-4 max-w-lg rounded-lg border border-border p-3';
/** The head, laid out as EventDetailPanel.tsx's Row lays a row out. */
const HEAD = 'flex items-start justify-between gap-3 border-b border-border py-2 last:border-0';

/** The card drawn with a 5xx's own words alone. Pure. */
export function DayStoryWordsView({ words }: { words: string }) {
  return (
    <section data-calendar-day-story className={CARD}>
      <p className={SAID} role="alert">{words}</p>
    </section>
  );
}

/** The card drawn — pure: the day, its answer and facts, the boxes' words, whether a request is out, the said line, and what each control does. */
export function DayStoryView({ day, answer, facts, boxes, busy, said, onWrite, onPublish, onEdit }: {
  day: string;
  answer: DayAnswer;
  facts: DayStoryFacts;
  boxes: DayBoxes;
  busy: boolean;
  said: string | null;
  onWrite: () => void;
  onPublish: () => void;
  onEdit: (boxes: DayBoxes) => void;
}) {
  const weekWords = liveWeekWords(facts.week);
  const published = answer.published !== null && answer.published.days.some((d) => d.date === day) ? answer.published : null;
  const drafted = answer.draft !== null && answer.draft.days.some((d) => d.date === day) ? answer.draft : null;
  const rewrite = answer.draft !== null && (answer.draft.days.some((d) => d.date === day) || answer.draft.weeks.some((w) => w.n === facts.week.n));
  const asked = answer.ask.dates.length > 0 || answer.ask.weeks.length > 0;
  return (
    <section data-calendar-day-story className={CARD}>
      <div className={HEAD}>
        <span className={labelClass}>{dayLabel(day) + JOIN + dayOfWords(facts.n, facts.count)}</span>
        <span className={labelClass}>{answer.place}</span>
      </div>
      {!facts.boxes ? (
        <div className="mt-3">
          <p className={STATE}>{LIVE_DAYS_NOTHING_RECORDED}</p>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="space-y-1">
            <p className={labelClass}>{weekWords}</p>
            <input data-calendar-week-title aria-label={liveWeekTitleBoxWords(weekWords)} className={BOX} value={boxes.title} onChange={(event) => onEdit({ story: boxes.story, title: event.target.value })} />
          </div>
          <div className="space-y-1">
            <p className={labelClass}>{LIVE_DAY_STORY_LABEL}</p>
            <textarea data-calendar-day-paragraph rows={6} aria-label={LIVE_DAY_STORY_LABEL} className={BOX} value={boxes.story} onChange={(event) => onEdit({ story: event.target.value, title: boxes.title })} />
          </div>
          <div className="space-y-0.5">
            <p className={STATE}>{published === null ? LIVE_SUMMARY_NOT_PUBLISHED : liveSummaryPublishedWords(published.at)}</p>
            {drafted !== null && <p className={STATE}>{liveSummaryDraftWords(drafted.at)}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" data-calendar-day-write className={WRITE_BUTTON} disabled={busy || !asked} onClick={onWrite}>{rewrite ? LIVE_SUMMARY_REWRITE : LIVE_SUMMARY_WRITE}</button>
            <button type="button" data-calendar-day-publish className={PUBLISH_BUTTON} disabled={busy || !facts.boxes} onClick={onPublish}>{LIVE_SUMMARY_PUBLISH}</button>
          </div>
          {said !== null && <p className={SAID} role="alert">{said}</p>}
        </div>
      )}
    </section>
  );
}

/** The card's state, for the day it answers: what its read drew, the boxes' words, whether a request is out, and the said line. */
export interface Card {
  readonly day: string;
  readonly draw: DayDraw;
  readonly boxes: DayBoxes;
  readonly busy: boolean;
  readonly said: string | null;
}
const NO_WORDS: DayBoxes = { story: '', title: '' };

/** A read's card for its day: what it draws, and its boxes opened on the day's newest words — empty where there are none. */
function cardOf(day: string, reply: Reply): Card {
  const draw = dayDrawOf(reply, day);
  const facts = draw.draw === 'day' ? dayStoryOf(draw.answer, day) : undefined;
  const boxes = facts === undefined ? NO_WORDS : { story: facts.story === null ? '' : facts.story, title: facts.title === null ? '' : facts.title };
  return { day, draw, boxes, busy: false, said: null };
}

/**
 * CAL-EDIT (2026-12-07): a read's card, landing on the card there is — pure. A read of the day the card already draws, while it draws the day,
 * replaces only what the read draws, and keeps the boxes, the request out and the said line: nothing typed in the paragraph or the title is lost.
 * Any other read is the card (cardOf).
 */
export function againOf(now: Card | null, read: Card): Card {
  if (now === null || now.day !== read.day || now.draw.draw !== 'day') return read;
  return { ...now, draw: read.draw };
}

/** CAL-EDIT (2026-12-07): `reads` — the page's count of Time rows written from the calendar (0 unless handed); each change reads the day again. */
export default function CalendarDayStory({ day, reads = 0 }: { day: string; reads?: number }) {
  const [card, setCard] = useState<Card | null>(null);

  useEffect(() => {
    let current = true;
    void send(dayReadUrl(day), dayReadInit).then((reply) => {
      if (current) setCard((now) => againOf(now, cardOf(day, reply)));
    });
    return () => {
      current = false;
    };
  }, [day, reads]);

  if (card === null || card.day !== day || card.draw.draw === 'nothing') return null;
  if (card.draw.draw === 'words') return <DayStoryWordsView words={card.draw.words} />;
  const { answer } = card.draw;
  const facts = dayStoryOf(answer, day);
  if (facts === undefined) return null;

  /** A change to the card of this day — none once another day is picked. */
  const update = (change: (now: Card) => Card): void => setCard((now) => (now === null || now.day !== day ? now : change(now)));

  const write = (): void => {
    update((now) => ({ ...now, busy: true, said: null }));
    void send(DAYS_ROUTE, dayWriteInit(answer.stop)).then((reply) => {
      const written = writeAnswerOf(reply);
      const draft = written.ok ? listsOf(written.body.draft) : undefined;
      update((now) => {
        if (!written.ok) return { ...now, busy: false, said: written.words };
        if (draft === undefined) return { ...now, busy: false, said: liveSummaryNoWords(200) };
        if (now.draw.draw !== 'day') return { ...now, busy: false };
        return { ...now, draw: { draw: 'day', answer: { ...now.draw.answer, draft } }, boxes: boxesAfterWrite(draft, day, facts.week.n, now.boxes), busy: false, said: null };
      });
    });
  };

  const publish = (): void => {
    const body = publishBodyOf(answer, day, facts.week.n, card.boxes);
    update((now) => ({ ...now, busy: true, said: null }));
    void send(DAYS_ROUTE, dayPublishInit(body)).then((reply) => {
      const published = writeAnswerOf(reply);
      if (!published.ok) {
        update((now) => ({ ...now, busy: false, said: published.words }));
        return;
      }
      void send(dayReadUrl(day), dayReadInit).then((again) => update(() => cardOf(day, again)));
    });
  };

  return (
    <DayStoryView day={day} answer={answer} facts={facts} boxes={card.boxes} busy={card.busy} said={card.said}
      onWrite={write} onPublish={publish} onEdit={(boxes) => update((now) => ({ ...now, boxes }))} />
  );
}
