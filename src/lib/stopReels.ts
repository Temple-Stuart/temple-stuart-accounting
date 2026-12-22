/**
 * REELS-01 (Alex, 2026-12-22) — A LIVE STOP'S REEL SERIES: THE RULES, PURE. No database, no clock, no console. Every rule of a
 * reel's address and of a stop's series stands here and only here: the route that keeps a series
 * (src/app/api/operations/stop-reels/route.ts), the read (src/lib/stopReelsRead.ts), the stop page's row
 * (src/components/trip/LiveReels.tsx) and the box on Home (src/components/home/HomeBlog.tsx) all use these.
 *
 * THE AUTHORITY — Meta for Developers, "Embed Button" and "oEmbed": a public reel may be embedded, and the frame Instagram's own
 * embed code draws is the reel's address followed by embed/ (reelFrameOf).
 *
 * A REEL'S ADDRESS (reelAddressOf), read from one pasted line, trimmed: https alone; the host instagram.com or www.instagram.com
 *   alone; the path /reel/<code>/, /reels/<code>/, /p/<code>/, /<name>/reel/<code>/ or /<name>/p/<code>/, its closing slash
 *   optional; <code> five to sixty-four of A–Z a–z 0–9 _ and -; a <name> one to thirty of A–Z a–z 0–9 . and _ (an account's
 *   name); a query and a fragment dropped. It is kept as https://www.instagram.com/reel/<code>/ — the one form the table's CHECK
 *   trip_stop_reels_url_shape holds (REEL_KEPT_SHAPE is that CHECK's pattern). A share link — an Instagram address whose path
 *   begins /share/, as a phone's share button gives it — is refused in its own words (reelShareWords); an address under
 *   Instagram's own explore section — a path beginning /explore/: explore is never an account's name, so /explore/reel/<code>/
 *   is not /<name>/reel/<code>/ — is not a reel's address; nor is any other line that is not empty (reelNotAddressWords).
 * THE SERIES (reelSeriesOf), read from the whole text: line N is Day N; an empty line is a day with no reel; closing empty lines
 *   are dropped; more than REEL_SERIES_MAX_CHARACTERS characters, or more than REEL_SERIES_MAX_LINES lines once the closing
 *   empty lines are dropped, is refused (413 at the route) before any line is read; one reel on two lines is refused naming
 *   both lines; a line past the stop's own number of days is refused. Every refusal of a text is answered together, in line
 *   order — a line's own address first, then its day, then the line it repeats — and then nothing is saved.
 * THE FRAME'S ADDRESS (reelFrameOf): the kept address and embed/.
 * THE TEXT A SAVED SERIES SHOWS IN THE BOX (reelSeriesText): its addresses by day, an empty line for a day with none — read back
 *   by reelSeriesOf, it is the same series.
 */

/** A rule this file holds, broken by what it was handed: the caller fails loud, never draws or keeps a guess. */
export class StopReelsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StopReelsError';
  }
}

/** The kept form, and nothing else — the pattern of the table's CHECK trip_stop_reels_url_shape, character for character. */
export const REEL_KEPT_SHAPE = /^https:\/\/www\.instagram\.com\/reel\/[A-Za-z0-9_-]{5,64}\/$/;

/** The most lines a series may hold once its closing empty lines are dropped — one a day, the table's day_range at most. */
export const REEL_SERIES_MAX_LINES = 400;

/** The most characters a series' text may hold, as it is sent. */
export const REEL_SERIES_MAX_CHARACTERS = 60000;

/** An Instagram address: https, the host alone (never a look-alike: the host ends at the path, the query, the fragment or the line's end), then its path. */
const INSTAGRAM = /^https:\/\/(?:www\.)?instagram\.com(\/[^?#]*)?(?:\?[^#]*)?(?:#.*)?$/;

/** The three paths of a reel's own: /reel/<code>, /reels/<code> and /p/<code>, the closing slash optional. */
const REEL_PATH = /^\/(?:reel|reels|p)\/([A-Za-z0-9_-]{5,64})\/?$/;

/** The two paths under an account's name: /<name>/reel/<code> and /<name>/p/<code>, the closing slash optional. */
const NAMED_REEL_PATH = /^\/[A-Za-z0-9._]{1,30}\/(?:reel|p)\/([A-Za-z0-9_-]{5,64})\/?$/;

/** A SHARE LINK: an Instagram address whose path begins /share/ (what a phone's share button gives). */
const SHARE_PATH = /^\/share\//;

/** Instagram's own explore section: a path beginning /explore/ — never a reel's own address, and explore never an account's name. */
const EXPLORE_PATH = /^\/explore(?:\/|$)/;

/** One line read: a reel's kept address, or why it is not one. */
export type ReelAddress = { ok: true; url: string } | { ok: false; share: boolean };

/** One pasted line (it is trimmed here) — a reel's kept address, or refused. */
export function reelAddressOf(line: string): ReelAddress {
  const address = INSTAGRAM.exec(line.trim());
  if (address === null || address[1] === undefined) return { ok: false, share: false };
  const path = address[1];
  if (SHARE_PATH.test(path)) return { ok: false, share: true };
  if (EXPLORE_PATH.test(path)) return { ok: false, share: false };
  const reel = REEL_PATH.exec(path) ?? NAMED_REEL_PATH.exec(path);
  if (reel === null) return { ok: false, share: false };
  return { ok: true, url: `https://www.instagram.com/reel/${reel[1]}/` };
}

/** A share link's own words. */
export function reelShareWords(line: number): string {
  return `Line ${line} is a phone share link. Open the reel in a browser and copy the address from the address bar.`;
}

/** Any other line that is not empty is refused in these words. */
export function reelNotAddressWords(line: number): string {
  return `Line ${line} is not a reel's address.`;
}

/** A line past the stop's own number of days. */
export function reelNoDayWords(days: number, line: number): string {
  return `This stop has ${days} ${days === 1 ? 'day' : 'days'}. Line ${line} has no day.`;
}

/** One reel on two lines: the later line names the first. */
export function reelTwiceWords(first: number, line: number): string {
  return `Line ${line} is the same reel as line ${first}.`;
}

/** A text of too many lines. */
export function reelTooManyLinesWords(lines: number): string {
  return `The series holds ${lines} lines. A series holds at most ${REEL_SERIES_MAX_LINES}, one a day.`;
}

/** A text of too many characters. */
export function reelTooLongWords(characters: number): string {
  return `The series holds ${characters} characters. A series holds at most ${REEL_SERIES_MAX_CHARACTERS}.`;
}

/** A saved day's reel: its day (1 for the stop's first) and its kept address. */
export interface StopReel {
  day: number;
  url: string;
}

/** A whole text read: the series, or every refusal — 413 when the text is too long to read, else 400. */
export type ReelSeries = { ok: true; reels: StopReel[] } | { ok: false; status: 400 | 413; refusals: string[] };

/** The series a text holds for a stop of `days` days — or every refusal, in line order, and nothing kept. */
export function reelSeriesOf(text: string, days: number): ReelSeries {
  if (!Number.isInteger(days) || days < 0) throw new StopReelsError(`reelSeriesOf: a stop's days are a whole number, never ${days}`);
  if (text.length > REEL_SERIES_MAX_CHARACTERS) return { ok: false, status: 413, refusals: [reelTooLongWords(text.length)] };
  const lines = text.split('\n').map((line) => line.trim());
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  if (lines.length > REEL_SERIES_MAX_LINES) return { ok: false, status: 413, refusals: [reelTooManyLinesWords(lines.length)] };
  const refusals: string[] = [];
  const reels: StopReel[] = [];
  const firstLineOf = new Map<string, number>();
  lines.forEach((line, i) => {
    const n = i + 1;
    if (line === '') return;
    const address = reelAddressOf(line);
    if (!address.ok) refusals.push(address.share ? reelShareWords(n) : reelNotAddressWords(n));
    if (n > days) refusals.push(reelNoDayWords(days, n));
    if (!address.ok) return;
    const first = firstLineOf.get(address.url);
    if (first !== undefined) {
      refusals.push(reelTwiceWords(first, n));
      return;
    }
    firstLineOf.set(address.url, n);
    reels.push({ day: n, url: address.url });
  });
  return refusals.length > 0 ? { ok: false, status: 400, refusals } : { ok: true, reels };
}

/** The address of a kept reel's embed frame: the kept address and embed/. Anything not in the kept form is refused, loud. */
export function reelFrameOf(url: string): string {
  if (!REEL_KEPT_SHAPE.test(url)) throw new StopReelsError(`reelFrameOf: ${JSON.stringify(url)} is not a kept reel's address`);
  return `${url}embed/`;
}

/** A saved series as the box shows it: its addresses by day, an empty line for a day with none. The days ascend, each once, from 1; every address is kept. */
export function reelSeriesText(reels: readonly StopReel[]): string {
  const lines: string[] = [];
  for (const reel of reels) {
    if (!Number.isInteger(reel.day) || reel.day <= lines.length) throw new StopReelsError(`reelSeriesText: day ${reel.day} does not follow day ${lines.length}`);
    if (!REEL_KEPT_SHAPE.test(reel.url)) throw new StopReelsError(`reelSeriesText: day ${reel.day}'s ${JSON.stringify(reel.url)} is not a kept reel's address`);
    while (lines.length < reel.day - 1) lines.push('');
    lines.push(reel.url);
  }
  return lines.join('\n');
}
