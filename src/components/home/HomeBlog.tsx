'use client';

/**
 * REELS-01 (Alex, 2026-12-22) — THE BOX ON HOME WHERE THE OWNER KEEPS A STOP'S REEL SERIES. Mounted third and last in /home's
 * main (src/components/answers/AnswersClient.tsx), in its own Suspense boundary, for the owner alone (isAdmin, the profile
 * read's verdict — src/lib/admin.ts isAdminUser, the route's own gate). In a root of class ts-live, one card in the house's
 * card look: the title; the label "Segment" over a select of the owner's live stops (their place and dates, as GET words
 * them); the label "The reel series" over a box holding the picked stop's saved text — line N is Day N; the purple pill,
 * "Save"; under it the saved days as links in the Instagram pill's look, "Day N", each opening its reel's kept address in a
 * tab of its own (rel noopener noreferrer). NO FRAME ON HOME: the reels are drawn on the stop's page alone.
 *
 * BLOGHOME-01 (Alex, 2026-12-22) — AND WHERE THE OWNER WRITES AND PUBLISHES THE PICKED STOP'S THREE SUMMARIES: right under the
 * select, before the reel series' label, the owner's panel (src/components/trip/StopSummaryPanel.tsx — mounted on the stop's
 * page until then), its three rows written and published as that file rules. It is handed the picked stop's id and KEYED BY
 * IT, so a change of stop mounts it anew — one stop's boxes, words or request never show under another — and it is drawn only
 * where a stop is picked. It asks its own route (/api/operations/stop-summary) and keeps its own state; this file hands it
 * the id and nothing else. Its look is the rules it already wears (src/app/globals.css `.ts-live .ts-live-summary…`), which
 * this card's root, a .ts-live, brings: no rule is added for Home.
 *
 * This file itself asks /api/operations/stop-reels — GET on mount, PUT { stop, text } on Save — and nothing else (BLOGHOME-01:
 * the panel's requests are the panel's own); every rule is the route's (src/lib/stopReels.ts). Reading and a failed read are
 * said in words, never an empty card; Save is off while it writes; each refusal is printed under the box in the house's red
 * words, every line's together; a saved series says "Saved.". Its words are src/lib/home/homeBlog.ts's, typed there once.
 *
 * DASH-09 (2027-01-02) — THE BOX IS THE DASHBOARD'S ALONE. /home has four pages under it, and the client that mounts this file draws them
 * all (src/app/home/layout.tsx). So what this file exports reads the address: at the Dashboard's own it draws the box (BlogBox, which is
 * what this file exported until then), and at any other it draws nothing, so that no other page asks the route for it.
 */

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { homePageOf } from '@/lib/home/dashboardPages';
import {
  HOME_BLOG_NO_STOPS, HOME_BLOG_READING, HOME_BLOG_SAVE, HOME_BLOG_SAVED, HOME_BLOG_SEGMENT_LABEL, HOME_BLOG_SERIES_LABEL, HOME_BLOG_TITLE,
  homeBlogReadFailedWords, homeBlogSaveFailedWords, homeBlogSaveOf, homeBlogStopWords, homeBlogStopsOf, type HomeBlogStop,
} from '@/lib/home/homeBlog';
import { liveReelDayWords } from '@/lib/liveStopWords';
import StopSummaryPanel from '@/components/trip/StopSummaryPanel'; // BLOGHOME-01 (Alex, 2026-12-22): the owner's panel — its component alone

/** The one route the box asks. */
export const HOME_BLOG_ROUTE = '/api/operations/stop-reels';

/** What a save said: nothing yet, saved, or every refusal. */
export type HomeBlogSaid = { kind: 'none' } | { kind: 'saved' } | { kind: 'refused'; refusals: string[] };

/** The box's state: reading, a failed read, or the stops read — the picked one, the text in the box, a save out, what it said. */
export type HomeBlogState =
  | { kind: 'reading' }
  | { kind: 'failed'; words: string }
  | { kind: 'ready'; stops: HomeBlogStop[]; picked: string | null; text: string; saving: boolean; said: HomeBlogSaid };

/** The card drawn: the state, and what the select, the box and Save do — BLOGHOME-01 (Alex, 2026-12-22): and, under the select, the owner's panel for the picked stop, keyed by its id; pure but for that one piece, which asks and keeps its own (pure, until then). */
export function HomeBlogView({ state, onPick, onText, onSave }: {
  state: HomeBlogState;
  onPick: (id: string) => void;
  onText: (text: string) => void;
  onSave: () => void;
}) {
  const picked = state.kind === 'ready' && state.picked !== null ? state.stops.find((stop) => stop.id === state.picked) : undefined;
  return (
    <div className="ts-live" data-home-blog={state.kind}>
      <div className="ts-post-card ts-post-card--stack" data-home-blog-card>
        <h3 className="ts-post-card__title">{HOME_BLOG_TITLE}</h3>
        {state.kind === 'reading' && <p className="ts-live-summary__state" role="status">{HOME_BLOG_READING}</p>}
        {state.kind === 'failed' && <p className="ts-live-summary__said" role="alert">{state.words}</p>}
        {state.kind === 'ready' && picked === undefined && <p className="ts-live-summary__state">{HOME_BLOG_NO_STOPS}</p>}
        {state.kind === 'ready' && picked !== undefined && (
          <>
            <label className="ts-post-card__label ts-post-card__label--more" htmlFor="home-blog-segment">{HOME_BLOG_SEGMENT_LABEL}</label>
            <select id="home-blog-segment" className="ts-live-summary__box" value={picked.id} disabled={state.saving} onChange={(event) => onPick(event.target.value)} data-home-blog-segment>
              {state.stops.map((stop) => <option key={stop.id} value={stop.id}>{homeBlogStopWords(stop)}</option>)}
            </select>
            {/* BLOGHOME-01 (Alex, 2026-12-22): the picked stop's three summaries, written and published here — the owner's panel, keyed by the stop, so a change of stop mounts it anew */}
            <StopSummaryPanel key={picked.id} stopId={picked.id} />
            <label className="ts-post-card__label ts-post-card__label--more" htmlFor="home-blog-series">{HOME_BLOG_SERIES_LABEL}</label>
            <textarea id="home-blog-series" className="ts-live-summary__box ts-live-summary__box--text" rows={8} spellCheck={false} readOnly={state.saving} value={state.text} onChange={(event) => onText(event.target.value)} data-home-blog-series />
            {state.said.kind === 'refused' && state.said.refusals.map((words, i) => <p key={`${i} ${words}`} className="ts-live-summary__said" role="alert" data-home-blog-refused>{words}</p>)}
            <div className="ts-live-summary__buttons">
              <button type="button" className="ts-live-summary__button ts-live-summary__button--primary" disabled={state.saving} onClick={onSave} data-home-blog-save>{HOME_BLOG_SAVE}</button>
            </div>
            {state.said.kind === 'saved' && <p className="ts-live-summary__state" role="status" data-home-blog-saved>{HOME_BLOG_SAVED}</p>}
            {picked.reels.length > 0 && (
              <div className="ts-live-summary__buttons" data-home-blog-days>
                {picked.reels.map((reel) => (
                  <a key={reel.day} href={reel.url} className="ts-live-events__instagram" target="_blank" rel="noopener noreferrer" data-home-blog-day={reel.day}>
                    <span className="ts-live-events__instagram-mark" aria-hidden="true" />
                    <span className="ts-live-events__instagram-tag">{liveReelDayWords(reel.day)}</span>
                  </a>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** A request's answer: its status and its JSON — or the words of why there is none. */
async function ask(init: RequestInit): Promise<{ ok: true; status: number; body: unknown } | { ok: false; words: string }> {
  let response: Response;
  try {
    response = await fetch(HOME_BLOG_ROUTE, { ...init, credentials: 'same-origin', cache: 'no-store' });
  } catch (error) {
    return { ok: false, words: `network — ${error instanceof Error ? error.message : String(error)}` };
  }
  try {
    return { ok: true, status: response.status, body: await response.json() };
  } catch {
    return { ok: false, words: `HTTP ${response.status}, and its answer is not JSON` };
  }
}

/** The box itself: it asks for the owner's stops when it is mounted, and keeps what was read. */
function BlogBox() {
  const [state, setState] = useState<HomeBlogState>({ kind: 'reading' });

  useEffect(() => {
    let live = true;
    void ask({ method: 'GET' }).then((reply) => {
      if (!live) return;
      if (!reply.ok) return setState({ kind: 'failed', words: homeBlogReadFailedWords(reply.words) });
      const read = homeBlogStopsOf(reply.status, reply.body);
      if (!read.ok) return setState({ kind: 'failed', words: read.words });
      // the first stop picked, its saved text in the box; none read — nothing picked, and the card says so
      const first = read.stops.length > 0 ? read.stops[0] : null;
      setState({ kind: 'ready', stops: read.stops, picked: first === null ? null : first.id, text: first === null ? '' : first.text, saving: false, said: { kind: 'none' } });
    });
    return () => {
      live = false;
    };
  }, []);

  const onPick = (id: string): void => setState((now) => {
    if (now.kind !== 'ready' || now.saving) return now;
    const stop = now.stops.find((s) => s.id === id);
    return stop === undefined ? now : { ...now, picked: stop.id, text: stop.text, said: { kind: 'none' } };
  });
  const onText = (text: string): void => setState((now) => (now.kind === 'ready' && !now.saving ? { ...now, text, said: { kind: 'none' } } : now));
  const onSave = (): void => {
    if (state.kind !== 'ready' || state.saving || state.picked === null) return;
    const { picked, text } = state;
    setState({ ...state, saving: true, said: { kind: 'none' } });
    void ask({ method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stop: picked, text }) }).then((reply) => {
      setState((now) => {
        if (now.kind !== 'ready') return now;
        if (!reply.ok) return { ...now, saving: false, said: { kind: 'refused', refusals: [homeBlogSaveFailedWords(reply.words)] } };
        const saved = homeBlogSaveOf(reply.status, reply.body);
        if (!saved.ok) return { ...now, saving: false, said: { kind: 'refused', refusals: saved.refusals } };
        const stops = now.stops.map((stop) => (stop.id === saved.stop.id ? saved.stop : stop));
        return { ...now, stops, text: now.picked === saved.stop.id ? saved.stop.text : now.text, saving: false, said: { kind: 'saved' } };
      });
    });
  };

  return <HomeBlogView state={state} onPick={onPick} onText={onText} onSave={onSave} />;
}

/** DASH-09 (2027-01-02): the box on the Dashboard, and nothing on any other page — one that is not mounted asks for nothing. */
export default function HomeBlog() {
  return homePageOf(usePathname()) === 'dashboard' ? <BlogBox /> : null;
}
