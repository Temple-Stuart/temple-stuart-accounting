'use client';

/**
 * StopPlacesPanel (PLACES-02, Alex, 2026-12-07) — THE OWNER'S PLACES PANEL on a live stop's page, right under his summary panel
 * (LiveStopView.tsx): every place he marked went, one short line each — why I went, how it went, what I got done — written by
 * Claude when he taps Write (Rewrite once a draft exists), in boxes he may edit, put live when he taps Publish. It is built the way
 * StopSummaryPanel.tsx is, and reads that file's request pieces (SAME, JSON_BODY, send, wordsOf, writeAnswerOf). It speaks to
 * PLACES-01's owner-only route alone (src/app/api/operations/stop-places/route.ts), and only he sees it:
 *   · ON MOUNT it asks GET ?stop=<id> with redirect 'manual' and the page's own cookies (placesReadInit). Only a 200 JSON answer
 *     draws the panel; a redirect, a 401 or a 404 — the answers for anyone who is not the owner — draw nothing, and so does any
 *     other answer, and a read that never reached the server; a 5xx can reach the owner alone, past the gate, so it draws the panel
 *     with its own words (placesPanelOf, as panelOf).
 *   · IT NEVER DRAWS ON THE SERVER: it draws nothing until its read answers, so the page kept for everyone holds none of it.
 *   · THE BOXES OPEN ON THE NEWEST LINES — the published lines when they are as new as the draft or newer, else the draft's
 *     (newestLines, SUMMARY-03's rule); a Rewrite fills them with its new draft, and a Publish leaves them as published.
 *   · WRITE sends POST { stop } (placesWriteInit) — disabled while no place is marked went and while a request is out. PUBLISH
 *     sends PATCH { stop, lines } (placesPublishInit): each place's three boxes — an empty box as null, anything else exactly as
 *     typed — and nothing else of a line: the route takes every fact from its own draft.
 *   · EVERY REFUSAL says its own words, read by its status (writeAnswerOf and wordsOf — the owner's ruling, 2026-12-06).
 * It reads and writes nothing but that route, and stores nothing in the browser. Every word is src/lib/liveStopWords.ts's; every text
 * is a React text child, never HTML.
 */

import { useEffect, useState } from 'react';
import { PLACE_LINE_MAX, placeLinesOf, placeWhenWords, type PlaceLine } from '@/lib/stopPlaces';
import {
  LIVE_NOTES_LABEL, LIVE_PLACES_LABEL, LIVE_PLACES_SUMS_UP, LIVE_SUMMARY_NOTE, LIVE_SUMMARY_NOT_PUBLISHED, LIVE_SUMMARY_PUBLISH, LIVE_SUMMARY_REWRITE,
  LIVE_SUMMARY_WRITE, LIVE_WHAT_LABEL, LIVE_WHY_WENT_LABEL, livePlacesCountWords, liveSummaryDraftWords, liveSummaryNoWords, liveSummaryPublishedWords,
} from '@/lib/liveStopWords';
import { JSON_BODY, SAME, send, wordsOf, writeAnswerOf, type Reply } from './StopSummaryPanel';

/** The route the panel speaks to — PLACES-01's, owner-only. */
export const PLACES_ROUTE = '/api/operations/stop-places';

export const placesReadUrl = (stopId: string): string => `${PLACES_ROUTE}?stop=${encodeURIComponent(stopId)}`;
export const placesReadInit: RequestInit = { ...SAME };
/** Write: POST { stop }. */
export const placesWriteInit = (stopId: string): RequestInit => ({ ...SAME, method: 'POST', headers: JSON_BODY, body: JSON.stringify({ stop: stopId }) });

/** A place's three lines, as a line holds them or a box sends them: null, or words. */
type LineKey = 'why' | 'how' | 'what';
/** Each line's key and its column word, in their order. */
const FIELDS: readonly (readonly [LineKey, string])[] = [['why', LIVE_WHY_WENT_LABEL], ['how', LIVE_NOTES_LABEL], ['what', LIVE_WHAT_LABEL]];

/** One place's boxes: the line it opened on — its facts draw its when-line — and its three boxes, as typed. */
export interface PlaceBox {
  readonly line: PlaceLine;
  readonly why: string;
  readonly how: string;
  readonly what: string;
}

/** A line's words in its box: no line is an empty box. */
const boxText = (line: string | null): string => (line === null ? '' : line);
/** A box's words as sent: an empty box is no line, null; anything else exactly as typed. */
export const sentLine = (box: string): string | null => (box === '' ? null : box);
/** A place's boxes, opened on its lines. */
export const boxOfLine = (line: PlaceLine): PlaceBox => ({ line, why: boxText(line.why), how: boxText(line.how), what: boxText(line.what) });

/** Publish: PATCH { stop, lines } — each place's three boxes, in the draft's order, and nothing else of a line. */
export function placesPublishInit(stopId: string, boxes: readonly PlaceBox[]): RequestInit {
  const lines = boxes.map((box) => ({ why: sentLine(box.why), how: sentLine(box.how), what: sentLine(box.what) }));
  return { ...SAME, method: 'PATCH', headers: JSON_BODY, body: JSON.stringify({ stop: stopId, lines }) };
}

/** GET's answer: how many places the stop holds now, its draft and its published lines, each with its instant. */
export interface PlacesRow {
  readonly entries: number;
  readonly draft: { readonly lines: readonly PlaceLine[]; readonly at: string } | null;
  readonly published: { readonly lines: readonly PlaceLine[]; readonly at: string } | null;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
/** An instant as the route answers it — a string Date.parse reads; one that cannot be read refuses the answer. */
const readableAt = (at: unknown): at is string => typeof at === 'string' && Number.isFinite(Date.parse(at));
/** A draft or published lines as the route answers them — { lines, at }, the lines read by placeLinesOf — or undefined. */
export function linesAtOf(value: unknown): { lines: PlaceLine[]; at: string } | undefined {
  if (!isRecord(value)) return undefined;
  const read = placeLinesOf(value.lines);
  return read.ok && readableAt(value.at) ? { lines: read.lines, at: value.at } : undefined;
}

/** GET's answer, read: entries a number, draft and published each null or { lines, at } — or undefined. */
export function placesRowOf(body: Readonly<Record<string, unknown>>): PlacesRow | undefined {
  if (typeof body.entries !== 'number') return undefined;
  const draft = body.draft === null ? null : linesAtOf(body.draft);
  const published = body.published === null ? null : linesAtOf(body.published);
  return draft === undefined || published === undefined ? undefined : { entries: body.entries, draft, published };
}

/** What the mount draws: nothing; the row; or the panel with its words alone (a 5xx, or a 200 whose row cannot be read). */
export type PlacesDraw = { readonly draw: 'nothing' } | { readonly draw: 'row'; readonly row: PlacesRow } | { readonly draw: 'words'; readonly words: string };

/** As panelOf: only a 200 JSON answer draws the row; a 5xx draws the panel with its own words; every other reply draws nothing. */
export function placesPanelOf(reply: Reply): PlacesDraw {
  if (reply.kind !== 'answered') return { draw: 'nothing' };
  const { status, body } = reply;
  if (status === 200) {
    if (body === null) return { draw: 'nothing' };
    const row = placesRowOf(body);
    return row === undefined ? { draw: 'words', words: liveSummaryNoWords(status) } : { draw: 'row', row };
  }
  if (status >= 500) return { draw: 'words', words: wordsOf(status, body) };
  return { draw: 'nothing' };
}

/** An instant newestLines weighs: Date.parse's. One that cannot be read is refused by name, never weighed. */
const instantOf = (at: string): number => {
  const ms = Date.parse(at);
  if (!Number.isFinite(ms)) throw new Error(`newestLines: the instant ${JSON.stringify(at)} cannot be read`);
  return ms;
};

/**
 * The lines the boxes open on — SUMMARY-03's rule (StopSummaryPanel.tsx newestBox): the published lines when they are as new as the
 * draft or newer (the same instant goes to the published lines), else the draft's; the ones the row holds when it holds one; null
 * when it holds neither. Pure.
 */
export function newestLines(row: PlacesRow): readonly PlaceLine[] | null {
  const { draft, published } = row;
  if (published !== null && draft !== null) return instantOf(published.at) >= instantOf(draft.at) ? published.lines : draft.lines;
  if (published !== null) return published.lines;
  return draft === null ? null : draft.lines;
}

/** Each line's boxes — none while there are no lines. Pure. */
export const boxesOf = (lines: readonly PlaceLine[] | null): readonly PlaceBox[] | null => (lines === null ? null : lines.map(boxOfLine));

/** The panel drawn — pure: its row, the boxes as typed, whether a request is out, the words a refusal said, and what each control does. */
export function PlacesPanelView({ draw, boxes, busy, said, onWrite, onPublish, onEdit }: {
  draw: Exclude<PlacesDraw, { draw: 'nothing' }>;
  boxes: readonly PlaceBox[] | null;
  busy: boolean;
  said: string | null;
  onWrite: () => void;
  onPublish: () => void;
  onEdit: (at: number, box: PlaceBox) => void;
}) {
  return (
    <section className="ts-live-summary" data-live-places-panel aria-label={LIVE_PLACES_LABEL}>
      <p className="ts-live-summary__note">{LIVE_SUMMARY_NOTE}</p>
      {draw.draw === 'words' ? <p className="ts-live-summary__said" role="alert">{draw.words}</p> : (
        <div className="ts-live-summary__row">
          <p className="ts-live-summary__label">{LIVE_PLACES_LABEL}</p>
          <p className="ts-live-summary__sums">{LIVE_PLACES_SUMS_UP}</p>
          <p className="ts-live-summary__state">{livePlacesCountWords(draw.row.entries)}</p>
          <p className="ts-live-summary__state">{draw.row.published === null ? LIVE_SUMMARY_NOT_PUBLISHED : liveSummaryPublishedWords(draw.row.published.at)}</p>
          {draw.row.draft !== null && <p className="ts-live-summary__state">{liveSummaryDraftWords(draw.row.draft.at)}</p>}
          {boxes !== null && boxes.map((box, at) => (
            <div key={at} className="ts-live-places-edit">
              <p className="ts-live-places-edit__when">{placeWhenWords(box.line)}</p>
              {FIELDS.map(([key, label]) => (
                <label key={key} className="ts-live-places-edit__field">
                  <span className="ts-live-summary__label">{label}</span>
                  <textarea className="ts-live-summary__box ts-live-summary__box--text" rows={2} maxLength={PLACE_LINE_MAX} value={box[key]} onChange={(event) => onEdit(at, { ...box, [key]: event.target.value })} />
                </label>
              ))}
            </div>
          ))}
          <div className="ts-live-summary__buttons">
            <button type="button" className={boxes === null ? 'ts-live-summary__button ts-live-summary__button--primary' : 'ts-live-summary__button'} disabled={draw.row.entries === 0 || busy} onClick={onWrite}>{draw.row.draft === null ? LIVE_SUMMARY_WRITE : LIVE_SUMMARY_REWRITE}</button>
            {boxes !== null && <button type="button" className="ts-live-summary__button ts-live-summary__button--primary" disabled={busy} onClick={onPublish}>{LIVE_SUMMARY_PUBLISH}</button>}
          </div>
          {said !== null && <p className="ts-live-summary__said" role="alert">{said}</p>}
        </div>
      )}
    </section>
  );
}

export default function StopPlacesPanel({ stopId }: { stopId: string }) {
  const [draw, setDraw] = useState<PlacesDraw>({ draw: 'nothing' });
  const [boxes, setBoxes] = useState<readonly PlaceBox[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void send(placesReadUrl(stopId), placesReadInit).then((reply) => {
      if (!mounted) return;
      const next = placesPanelOf(reply);
      setDraw(next);
      if (next.draw === 'row') setBoxes(boxesOf(newestLines(next.row)));
    });
    return () => {
      mounted = false;
    };
  }, [stopId]);

  if (draw.draw === 'nothing') return null;

  const setRow = (change: Partial<PlacesRow>): void => setDraw((now) => (now.draw === 'row' ? { draw: 'row', row: { ...now.row, ...change } } : now));

  const write = (): void => {
    setBusy(true);
    setSaid(null);
    void send(PLACES_ROUTE, placesWriteInit(stopId)).then((reply) => {
      const answer = writeAnswerOf(reply);
      const draft = answer.ok ? linesAtOf(answer.body.draft) : undefined;
      if (!answer.ok) setSaid(answer.words);
      else if (draft === undefined) setSaid(liveSummaryNoWords(200));
      else {
        setRow({ draft });
        setBoxes(boxesOf(draft.lines));
      }
      setBusy(false);
    });
  };

  const publish = (): void => {
    if (boxes === null) return;
    setBusy(true);
    setSaid(null);
    void send(PLACES_ROUTE, placesPublishInit(stopId, boxes)).then((reply) => {
      const answer = writeAnswerOf(reply);
      const published = answer.ok ? linesAtOf(answer.body.published) : undefined;
      if (!answer.ok) setSaid(answer.words);
      else if (published === undefined) setSaid(liveSummaryNoWords(200));
      else setRow({ published });
      setBusy(false);
    });
  };

  return <PlacesPanelView draw={draw} boxes={boxes} busy={busy} said={said} onWrite={write} onPublish={publish} onEdit={(at, box) => setBoxes((now) => (now === null ? now : now.map((one, i) => (i === at ? box : one))))} />;
}
