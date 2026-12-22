'use client';

/**
 * StopSummaryPanel (SUMMARY-02, Alex, 2026-12-06) — THE OWNER'S PANEL: a stop's three summaries — the line under the title (every
 * WHY), The focus (every WHAT) and The life (every NOTES) — each written by Claude when he taps Write (Rewrite once a draft exists),
 * its draft in boxes he may edit, put live when he taps Publish. BLOGHOME-01 (Alex, 2026-12-22): IT STANDS ON HOME'S "Your blog" CARD,
 * for the stop picked there, keyed by it (src/components/home/HomeBlog.tsx) — on a live stop's page, under its head (LiveStopView.tsx),
 * until then. It speaks to SUMMARY-01's owner-only route alone (src/app/api/operations/stop-summary/route.ts), and only he sees it:
 *   · ON MOUNT it asks GET ?stop=<id> with redirect 'manual' and the page's own cookies (summaryReadInit). A 200 JSON answer draws
 *     its rows. BLOGHOME-01 (2026-12-22): EVERY OTHER REPLY IS SAID — the box with its words in its rows' place (panelOf). Until
 *     then, where visitors read, a redirect, a 401, a 404, any other answer and a read that never arrived drew nothing; a 5xx, its message.
 *   · IT NEVER DRAWS ON THE SERVER: it draws nothing until its read answers — BLOGHOME-01 (2026-12-22): the one state that draws nothing.
 *   · WRITE sends POST { stop, kind } (writeInit) — disabled while nothing is typed and while a request is out. PUBLISH sends PATCH
 *     { stop, kind, title, text } with the boxes' words — a why's text alone, as the route takes it (publishInit).
 *   · SUMMARY-03 (Alex, 2026-12-07): THE BOXES OPEN ON THE NEWEST WORDS — a row's published words when they are as new as its draft
 *     or newer, else its draft's (newestBox, boxesOf); a Rewrite fills them with its new draft, and a Publish leaves them as published.
 *   · EVERY REFUSAL says its own words in its row, read by its status, each from its one field (wordsOf, writeAnswerOf) — the owner's
 *     ruling, 2026-12-06: 429 and 404 the body's `error`; 400, 409, 413, 502 and a 5xx its `message`; a redirect or a 401, signed
 *     out, by name; an answer that is no JSON, or that lacks its status's field, "the route answered N with no words" — never another
 *     field in its place; a request that never reached the server, by name. BLOGHOME-01 (2026-12-22): the read's are said the same way.
 * It reads and writes nothing but that route, and stores nothing in the browser. Every word is src/lib/liveStopWords.ts's; every text
 * is a React text child, never HTML.
 */

import { useEffect, useState } from 'react';
import type { SummaryKind } from '@/lib/stopSummary';
import {
  LIVE_FOCUS_LABEL, LIVE_LIFE_LABEL, LIVE_SUMMARY_NOTE, LIVE_SUMMARY_NOT_PUBLISHED, LIVE_SUMMARY_PUBLISH, LIVE_SUMMARY_REWRITE, LIVE_SUMMARY_SIGNED_OUT,
  LIVE_SUMMARY_SUMS_UP, LIVE_SUMMARY_TEXT_BOX, LIVE_SUMMARY_TITLE_BOX, LIVE_SUMMARY_UNREACHED, LIVE_SUMMARY_WHY_LABEL, LIVE_SUMMARY_WRITE,
  liveSummaryCountWords, liveSummaryDraftWords, liveSummaryNoWords, liveSummaryPublishedWords,
} from '@/lib/liveStopWords';

/** The route the panel speaks to — SUMMARY-01's, owner-only. */
export const SUMMARY_ROUTE = '/api/operations/stop-summary';
/** The panel's rows, in its order: the line under the title, then the two cards. */
export const PANEL_KINDS = ['why', 'focus', 'life'] as const satisfies readonly SummaryKind[];
const LABELS: Readonly<Record<SummaryKind, string>> = { why: LIVE_SUMMARY_WHY_LABEL, focus: LIVE_FOCUS_LABEL, life: LIVE_LIFE_LABEL };

/** Every request the panel makes: no redirect followed — a visitor's redirect stays a redirect — and the page's own cookies. */
export const SAME = { redirect: 'manual', credentials: 'same-origin' } as const;
export const JSON_BODY = { 'Content-Type': 'application/json' } as const;

export const summaryReadUrl = (stopId: string): string => `${SUMMARY_ROUTE}?stop=${encodeURIComponent(stopId)}`;
export const summaryReadInit: RequestInit = { ...SAME };
/** Write: POST { stop, kind }. */
export const writeInit = (stopId: string, kind: SummaryKind): RequestInit => ({ ...SAME, method: 'POST', headers: JSON_BODY, body: JSON.stringify({ stop: stopId, kind }) });
/** Publish: PATCH { stop, kind, title, text } with the boxes' words — a why has no title box, and sends its text alone. */
export function publishInit(stopId: string, kind: SummaryKind, box: Box): RequestInit {
  const body = kind === 'why' ? { stop: stopId, kind, text: box.text } : { stop: stopId, kind, title: box.title, text: box.text };
  return { ...SAME, method: 'PATCH', headers: JSON_BODY, body: JSON.stringify(body) };
}

/** What a request came back with, read once: it never reached the server; it was redirected; or it answered — its body when that is a JSON object, else null. */
export type Reply =
  | { readonly kind: 'unreached' }
  | { readonly kind: 'redirected' }
  | { readonly kind: 'answered'; readonly status: number; readonly body: Readonly<Record<string, unknown>> | null };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** One request to the route, read once into a Reply — the only place the panel calls fetch. */
export async function send(url: string, init: RequestInit): Promise<Reply> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    // a request that never reached the server — said by name where a write is answered and, BLOGHOME-01 (2026-12-22), on the mount too (there it drew nothing until then)
    return { kind: 'unreached' };
  }
  if (res.type === 'opaqueredirect') return { kind: 'redirected' };
  const type = res.headers.get('content-type');
  if (type === null || !type.includes('application/json')) return { kind: 'answered', status: res.status, body: null };
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    // an answer that could not be read is no JSON — said as such, with its status
    return { kind: 'answered', status: res.status, body: null };
  }
  return { kind: 'answered', status: res.status, body: isRecord(body) ? body : null };
}

/** The one field a status's refusal keeps its words in — the owner's ruling, 2026-12-06 — or none. */
function fieldOf(status: number): 'error' | 'message' | null {
  switch (status) {
    case 404:
    case 429:
      return 'error';
    case 400:
    case 409:
    case 413:
    case 502:
      return 'message';
    default:
      return status >= 500 ? 'message' : null;
  }
}

/** A refusal's own words, from its status's one field; an answer that is no JSON, or that lacks that field, says so with its status. */
export function wordsOf(status: number, body: Readonly<Record<string, unknown>> | null): string {
  const field = fieldOf(status);
  if (field === null || body === null) return liveSummaryNoWords(status);
  const said = body[field];
  return typeof said === 'string' ? said : liveSummaryNoWords(status);
}

/**
 * A row as GET answers it: how many entries the stop holds now, its draft and its published words (a why's title null), each with its
 * instant. SUMMARY-03 (2026-12-07): the published words beside their instant — when it was published, alone, until then.
 */
export interface PanelRow {
  readonly entries: number;
  readonly draft: { readonly title: string | null; readonly text: string; readonly at: string } | null;
  readonly published: { readonly title: string | null; readonly text: string; readonly at: string } | null;
}
export type PanelRows = Readonly<Record<SummaryKind, PanelRow>>;

/** An instant as the route answers it — a string Date.parse reads (SUMMARY-03, 2026-12-07); one that cannot be read refuses the answer. */
export const readableAt = (at: unknown): at is string => typeof at === 'string' && Number.isFinite(Date.parse(at));
/** A draft as the route answers it — or undefined when the answer does not hold one, or its instant cannot be read. */
function draftOf(value: unknown): NonNullable<PanelRow['draft']> | undefined {
  if (!isRecord(value)) return undefined;
  const { title, text, at } = value;
  return typeof text === 'string' && readableAt(at) && (title === null || typeof title === 'string') ? { title, text, at } : undefined;
}
/** Published words as the route answers them — title, text and instant (SUMMARY-03, 2026-12-07; the instant alone until then) — or undefined when the answer does not hold them, or its instant cannot be read. */
function publishedOf(value: unknown): NonNullable<PanelRow['published']> | undefined {
  if (!isRecord(value)) return undefined;
  const { title, text, at } = value;
  return typeof text === 'string' && readableAt(at) && (title === null || typeof title === 'string') ? { title, text, at } : undefined;
}
function rowOf(value: unknown): PanelRow | undefined {
  if (!isRecord(value) || typeof value.entries !== 'number') return undefined;
  const draft = value.draft === null ? null : draftOf(value.draft);
  const published = value.published === null ? null : publishedOf(value.published);
  return draft === undefined || published === undefined ? undefined : { entries: value.entries, draft, published };
}
/** The three rows of GET's answer — or undefined when it does not hold all three. */
export function rowsOf(body: Readonly<Record<string, unknown>>): PanelRows | undefined {
  const why = rowOf(body.why);
  const focus = rowOf(body.focus);
  const life = rowOf(body.life);
  return why === undefined || focus === undefined || life === undefined ? undefined : { why, focus, life };
}

/** What the mount draws: nothing — BLOGHOME-01 (2026-12-22): before its read answers, and only then (for every reply but a 200 and a 5xx too, until then); the rows; or the box with its words alone (a read that holds no rows — panelOf). */
export type PanelDraw = { readonly draw: 'nothing' } | { readonly draw: 'rows'; readonly rows: PanelRows } | { readonly draw: 'words'; readonly words: string };

/**
 * BLOGHOME-01 (Alex, 2026-12-22): THE READ IS SAID — never 'nothing'. The reply is read as a write's is (writeAnswerOf). Not a 200 JSON
 * answer: the box with those words — no connection and signed out (a redirect, a 401) by name; any other status the route's own words,
 * from its one field (wordsOf — a 404's `error`, a 5xx's `message`); a status with no field, or a body without it, "the route answered N
 * with no words". A 200: its rows — or, when they cannot be read, the same for 200. Until then (SUMMARY-02's rule 5, where visitors read): a 200 drew the rows, a 5xx its message, every other reply nothing.
 */
export function panelOf(reply: Reply): Exclude<PanelDraw, { draw: 'nothing' }> {
  const answer = writeAnswerOf(reply);
  if (!answer.ok) return { draw: 'words', words: answer.words };
  const rows = rowsOf(answer.body);
  return rows === undefined ? { draw: 'words', words: liveSummaryNoWords(200) } : { draw: 'rows', rows };
}

/** A write's answer: the route's body on a 200 — or the words its row shows, by the owner's ruling. */
export type WriteAnswer = { readonly ok: true; readonly body: Readonly<Record<string, unknown>> } | { readonly ok: false; readonly words: string };

export function writeAnswerOf(reply: Reply): WriteAnswer {
  if (reply.kind === 'unreached') return { ok: false, words: LIVE_SUMMARY_UNREACHED };
  if (reply.kind === 'redirected' || reply.status === 401) return { ok: false, words: LIVE_SUMMARY_SIGNED_OUT };
  if (reply.status === 200 && reply.body !== null) return { ok: true, body: reply.body };
  return { ok: false, words: wordsOf(reply.status, reply.body) };
}

/** A row's two boxes — the title null for a why, which has no title box. */
export interface Box {
  readonly title: string | null;
  readonly text: string;
}
type Boxes = Readonly<Record<SummaryKind, Box | null>>;
type Said = Readonly<Record<SummaryKind, string | null>>;
const NOTHING_SAID: Said = { why: null, focus: null, life: null };
const boxOf = (draft: PanelRow['draft']): Box | null => (draft === null ? null : { title: draft.title, text: draft.text });

/** An instant newestBox weighs: Date.parse's. One that cannot be read is refused by name, never weighed. */
export const instantOf = (at: string): number => {
  const ms = Date.parse(at);
  if (!Number.isFinite(ms)) throw new Error(`newestBox: the instant ${JSON.stringify(at)} cannot be read`);
  return ms;
};

/**
 * SUMMARY-03 (Alex, 2026-12-07): a row's newest words, the ones its boxes open on — its published title and text when they are as new
 * as its draft or newer (the same instant goes to the published words), else its draft's; the one it holds when it holds one; null
 * when it holds neither. One rule, by the two instants; pure.
 */
export function newestBox(row: PanelRow): Box | null {
  const { draft, published } = row;
  if (published !== null && draft !== null) return instantOf(published.at) >= instantOf(draft.at) ? { title: published.title, text: published.text } : { title: draft.title, text: draft.text };
  if (published !== null) return { title: published.title, text: published.text };
  return boxOf(draft);
}

/** SUMMARY-03 (Alex, 2026-12-07): each kind's newest words — the boxes the panel opens on. Pure. */
export function boxesOf(rows: PanelRows): Boxes {
  return { why: newestBox(rows.why), focus: newestBox(rows.focus), life: newestBox(rows.life) };
}

/** The panel drawn — pure: its rows, the boxes' words, the row whose request is out, each row's words, and what each button does. */
export function SummaryPanelView({ draw, boxes, busy, said, onWrite, onPublish, onEdit }: {
  draw: Exclude<PanelDraw, { draw: 'nothing' }>;
  boxes: Boxes;
  busy: SummaryKind | null;
  said: Said;
  onWrite: (kind: SummaryKind) => void;
  onPublish: (kind: SummaryKind) => void;
  onEdit: (kind: SummaryKind, box: Box) => void;
}) {
  return (
    <section className="ts-live-summary" data-live-summary-panel aria-label={LIVE_SUMMARY_NOTE}>
      <p className="ts-live-summary__note">{LIVE_SUMMARY_NOTE}</p>
      {draw.draw === 'words' ? <p className="ts-live-summary__said" role="alert">{draw.words}</p> : PANEL_KINDS.map((kind) => {
        const row = draw.rows[kind];
        const box = boxes[kind];
        const words = said[kind];
        return (
          <div key={kind} className="ts-live-summary__row" data-live-summary-row={kind}>
            <p className="ts-live-summary__label">{LABELS[kind]}</p>
            <p className="ts-live-summary__sums">{LIVE_SUMMARY_SUMS_UP[kind]}</p>
            <p className="ts-live-summary__state">{liveSummaryCountWords(row.entries)}</p>
            <p className="ts-live-summary__state">{row.published === null ? LIVE_SUMMARY_NOT_PUBLISHED : liveSummaryPublishedWords(row.published.at)}</p>
            {row.draft !== null && <p className="ts-live-summary__state">{liveSummaryDraftWords(row.draft.at)}</p>}
            {box !== null && box.title !== null && <input className="ts-live-summary__box" aria-label={LIVE_SUMMARY_TITLE_BOX} value={box.title} onChange={(event) => onEdit(kind, { title: event.target.value, text: box.text })} />}
            {box !== null && <textarea className="ts-live-summary__box ts-live-summary__box--text" aria-label={LIVE_SUMMARY_TEXT_BOX} rows={5} value={box.text} onChange={(event) => onEdit(kind, { title: box.title, text: event.target.value })} />}
            <div className="ts-live-summary__buttons">
              <button type="button" className={box === null ? 'ts-live-summary__button ts-live-summary__button--primary' : 'ts-live-summary__button'} data-live-summary-write={kind} disabled={row.entries === 0 || busy !== null} onClick={() => onWrite(kind)}>{row.draft === null ? LIVE_SUMMARY_WRITE : LIVE_SUMMARY_REWRITE}</button>
              {box !== null && <button type="button" className="ts-live-summary__button ts-live-summary__button--primary" data-live-summary-publish={kind} disabled={busy !== null} onClick={() => onPublish(kind)}>{LIVE_SUMMARY_PUBLISH}</button>}
            </div>
            {words !== null && <p className="ts-live-summary__said" role="alert">{words}</p>}
          </div>
        );
      })}
    </section>
  );
}

export default function StopSummaryPanel({ stopId }: { stopId: string }) {
  const [draw, setDraw] = useState<PanelDraw>({ draw: 'nothing' });
  const [boxes, setBoxes] = useState<Boxes>({ why: null, focus: null, life: null });
  const [busy, setBusy] = useState<SummaryKind | null>(null);
  const [said, setSaid] = useState<Said>(NOTHING_SAID);

  useEffect(() => {
    let mounted = true;
    void send(summaryReadUrl(stopId), summaryReadInit).then((reply) => {
      if (!mounted) return;
      const next = panelOf(reply);
      setDraw(next);
      if (next.draw === 'rows') setBoxes(boxesOf(next.rows)); // SUMMARY-03 (2026-12-07): each row's newest words; its draft's (boxOf) until then
    });
    return () => {
      mounted = false;
    };
  }, [stopId]);

  if (draw.draw === 'nothing') return null;

  const say = (kind: SummaryKind, words: string | null): void => setSaid((now) => ({ ...now, [kind]: words }));
  const setRow = (kind: SummaryKind, change: Partial<PanelRow>): void =>
    setDraw((now) => (now.draw === 'rows' ? { draw: 'rows', rows: { ...now.rows, [kind]: { ...now.rows[kind], ...change } } } : now));

  const write = (kind: SummaryKind): void => {
    setBusy(kind);
    say(kind, null);
    void send(SUMMARY_ROUTE, writeInit(stopId, kind)).then((reply) => {
      const answer = writeAnswerOf(reply);
      const draft = answer.ok ? draftOf(answer.body.draft) : undefined;
      if (!answer.ok) say(kind, answer.words);
      else if (draft === undefined) say(kind, liveSummaryNoWords(200));
      else {
        setRow(kind, { draft });
        setBoxes((now) => ({ ...now, [kind]: boxOf(draft) }));
      }
      setBusy(null);
    });
  };

  const publish = (kind: SummaryKind): void => {
    const box = boxes[kind];
    if (box === null) return;
    setBusy(kind);
    say(kind, null);
    void send(SUMMARY_ROUTE, publishInit(stopId, kind, box)).then((reply) => {
      const answer = writeAnswerOf(reply);
      const published = answer.ok ? publishedOf(answer.body.published) : undefined;
      if (!answer.ok) say(kind, answer.words);
      else if (published === undefined) say(kind, liveSummaryNoWords(200));
      else setRow(kind, { published });
      setBusy(null);
    });
  };

  return <SummaryPanelView draw={draw} boxes={boxes} busy={busy} said={said} onWrite={write} onPublish={publish} onEdit={(kind, box) => setBoxes((now) => ({ ...now, [kind]: box }))} />;
}
