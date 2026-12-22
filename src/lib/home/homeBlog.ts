/**
 * homeBlog — THE BOX ON HOME WHERE THE OWNER KEEPS A STOP'S REEL SERIES, PURE (REELS-01, Alex, 2026-12-22): its words, typed
 * once and here alone, and its two readers — of GET /api/operations/stop-reels's answer, and of PUT's. No fetch, no clock,
 * no console: the component (src/components/home/HomeBlog.tsx) asks and draws; this file says what an answer holds, and
 * refuses by name an answer it cannot read — the box then says so in words, never draws an empty card or a guess.
 *
 * The rules of a reel's address and of a series are src/lib/stopReels.ts's; the route keeps them. A day's link reads "Day N"
 * (src/lib/liveStopWords.ts liveReelDayWords — the stop page's tile says the same).
 */
import { REEL_KEPT_SHAPE, type StopReel } from '@/lib/stopReels';

export const HOME_BLOG_TITLE = 'Your blog';
export const HOME_BLOG_SEGMENT_LABEL = 'Segment';
export const HOME_BLOG_SERIES_LABEL = 'The reel series';
export const HOME_BLOG_SAVE = 'Save';
export const HOME_BLOG_SAVED = 'Saved.';
export const HOME_BLOG_READING = 'Reading your stops…';
export const HOME_BLOG_NO_STOPS = 'The sheet holds no live stop yet.';

/** A read that failed, with what it said. */
export function homeBlogReadFailedWords(detail: string): string {
  return `Your stops could not be read — ${detail}.`;
}

/** A save that failed with no refusal of a line: its status and what it said. */
export function homeBlogSaveFailedWords(detail: string): string {
  return `Not saved — ${detail}.`;
}

/** One of the owner's live stops as the box holds it: as the route answers it. */
export interface HomeBlogStop {
  id: string;
  /** Its place and its dates, in the words the stop page's head prints them. */
  place: string;
  dates: string;
  /** Its number of days. */
  days: number;
  /** Its saved series as the box shows it. */
  text: string;
  /** Its saved reels by day — the box's links. */
  reels: StopReel[];
}

/** An option of the select: the stop's place and its dates. */
export function homeBlogStopWords(stop: Pick<HomeBlogStop, 'place' | 'dates'>): string {
  return `${stop.place} · ${stop.dates}`;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** One stop of an answer, or why it is not one. */
function stopOf(value: unknown, at: string): { ok: true; stop: HomeBlogStop } | { ok: false; why: string } {
  if (!isRecord(value)) return { ok: false, why: `${at} is not a stop` };
  const { id, place, dates, days, text, reels } = value;
  if (typeof id !== 'string' || typeof place !== 'string' || typeof dates !== 'string' || typeof text !== 'string') return { ok: false, why: `${at} lacks its id, place, dates or text` };
  if (typeof days !== 'number' || !Number.isInteger(days) || days < 0) return { ok: false, why: `${at}'s days are not a whole number` };
  if (!Array.isArray(reels)) return { ok: false, why: `${at}'s reels are not a list` };
  const kept: StopReel[] = [];
  for (const reel of reels) {
    if (!isRecord(reel) || typeof reel.day !== 'number' || !Number.isInteger(reel.day) || reel.day < 1 || typeof reel.url !== 'string' || !REEL_KEPT_SHAPE.test(reel.url)) return { ok: false, why: `${at} holds a reel without a day and a kept address` };
    if (kept.length > 0 && reel.day <= kept[kept.length - 1].day) return { ok: false, why: `${at}'s reels are not in day order` };
    kept.push({ day: reel.day, url: reel.url });
  }
  return { ok: true, stop: { id, place, dates, days, text, reels: kept } };
}

/** An answer's own words of why it failed, when it holds them: " · <error>". */
const errorOf = (answer: unknown): string => (isRecord(answer) && typeof answer.error === 'string' ? ` · ${answer.error}` : '');

/** GET's answer, by its status: { stops }, the owner's live stops — or the words of why it cannot be read. */
export function homeBlogStopsOf(status: number, answer: unknown): { ok: true; stops: HomeBlogStop[] } | { ok: false; words: string } {
  if (status !== 200) return { ok: false, words: homeBlogReadFailedWords(`HTTP ${status}${errorOf(answer)}`) };
  if (!isRecord(answer) || !Array.isArray(answer.stops)) return { ok: false, words: homeBlogReadFailedWords('the answer holds no list of stops') };
  const stops: HomeBlogStop[] = [];
  for (const [i, value] of answer.stops.entries()) {
    const read = stopOf(value, `stop ${i + 1}`);
    if (!read.ok) return { ok: false, words: homeBlogReadFailedWords(read.why) };
    stops.push(read.stop);
  }
  return { ok: true, stops };
}

/** PUT's answer, by its status: the stop as kept — or the words to print under the box, every refusal of a line in its own. */
export function homeBlogSaveOf(status: number, answer: unknown): { ok: true; stop: HomeBlogStop } | { ok: false; refusals: string[] } {
  if (status === 200) {
    const read = isRecord(answer) ? stopOf(answer.stop, 'the stop saved') : { ok: false as const, why: 'the answer is not an object' };
    return read.ok ? { ok: true, stop: read.stop } : { ok: false, refusals: [homeBlogSaveFailedWords(`its answer could not be read: ${read.why}`)] };
  }
  if (isRecord(answer) && Array.isArray(answer.refusals) && answer.refusals.length > 0 && answer.refusals.every((words) => typeof words === 'string')) return { ok: false, refusals: answer.refusals as string[] };
  return { ok: false, refusals: [homeBlogSaveFailedWords(`HTTP ${status}${errorOf(answer)}`)] };
}
