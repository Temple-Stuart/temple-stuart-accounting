'use client';

/**
 * LiveJoinButton (HOST-05c, Alex, 2026-12-20) — THE JOIN BUTTON under each entry of a stop page's join section (LiveStopView.tsx).
 * Handed the entry's facts (src/lib/liveJoinAct.ts JoinFacts: its event's id, its mode, and whether it was closed or full when the
 * page was read), it asks the guests' route (src/app/api/operations/hosted-events/guests/route.ts) from the visitor's browser —
 * the one component that names it — and draws what src/lib/liveJoinAct.ts says for the answer. Every word is that leaf's: none is
 * typed here.
 *   · ON MOUNT, ONE GET ?event=<id>, no redirect followed and the page's own cookies: a redirect (the middleware's, for a visitor
 *     with no cookie — src/middleware.ts) or a 401 → signed out; a 404 → gone; any other answer that is not OK, an OK answer that
 *     is not { hosting, status }, or a request that never reached the route → failed, its line on the console (never the address);
 *     a 200 → whether they host the event, and their own status. Until it answers, the mode's own button, disabled.
 *   · A CLICK POSTs { event, move } and nothing else — no note: a 200 → their new status; a redirect or a 401 → signed out; a 400,
 *     a 409 or a 429 → the route's own message, beside the button; anything else → failed, its line on the console.
 * CARDS-01 (Alex, 2026-12-21): THE MARKUP, drawn by LiveJoinDrawn (below: pure — what the act says, handed in), side by side at a Join me
 * card's foot, which lays them out (src/components/trip/LivePlaces.tsx), in this order: the line said; the row, one ts-live-events__buttons
 * holding the sign-in link or the button — drawn only when it holds one — each with the site's gold crest before its words (src/lib/
 * brandLockup.ts BAR_MARK_SRC, alt "": it adds no words); the route's message. No data- attribute, no style attribute, and no class but five:
 * three the page already rules and wears — ts-live-summary__button and ts-live-summary__button--primary (the owner's panel's, globals.css)
 * and ts-live-words__text (an entry's lines') — and two of the card's (globals.css): the row's, ts-live-events__buttons, and the crest's,
 * ts-live-events__crest. UNTIL THEN: LiveJoinButton drew it, inside one ts-live-summary__buttons (the owner's panel's row) — the sign-in
 * link, the line said, the button, the route's message — with no crest, and no class but four: that row's and the three.
 * STOPPAGE-01 (Alex, 2026-12-21): THE ROW'S SECOND CELL is the card's — what it hands in beside the facts (`beside`: its WhatsApp button,
 * src/components/trip/LivePlaces.tsx, or null): drawn after the sign-in link or the button, and the row is drawn when it holds any of the
 * three — the second cell alone, full width, when the act draws neither. Handed null, the row is as it was, byte for byte. The requests
 * and the moves are as they were: `beside` is drawn, never read. EVENTGUESTS-01 (Alex, 2026-12-24): and each time it holds the visitor's own answer — the read's, and each move that lands — it says so with its event's id (`onMine`), for the card's going line (src/components/trip/LivePeople.tsx); never for a visitor signed out, an event gone, or a request that failed.
 */

import { useEffect, useState, type ReactElement } from 'react';
import { JOIN_WORDS, joinActOf, joinFailedWords, joinPendingOf, type JoinAct, type JoinAnswer, type JoinFacts } from '@/lib/liveJoinAct';
import { BAR_MARK_SRC } from '@/lib/brandLockup'; // CARDS-01 (2026-12-21): the site's gold crest — the top bar's and the footer's mark

/** The guests' route. */
const GUESTS = '/api/operations/hosted-events/guests';
/** Every request: no redirect followed — the middleware's redirect stays a redirect — and the page's own cookies. */
const SAME = { redirect: 'manual', credentials: 'same-origin' } as const;
/** CARDS-01 (Alex, 2026-12-21): the site's gold crest, left of the sign-in link's words and the button's — a plain <img>, as the top bar and the footer draw it (src/components/landing/LandingHeader.tsx, LandingFooter.tsx); alt "": it adds no words. */
function Crest() {
  return <img className="ts-live-events__crest" src={BAR_MARK_SRC} alt="" />; // eslint-disable-line @next/next/no-img-element
}

type Move = NonNullable<JoinAct['button']>['move'];
type Status = Extract<JoinAnswer, { kind: 'mine' }>['status'];
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** A body read as JSON — or undefined when it is none. */
async function bodyOf(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    // an answer that is no JSON is no answer: the caller says failed, with its line on the console
    return undefined;
  }
}

/** The GET: the visitor's own answer to the event, read once. */
export async function joinReadOf(eventId: string): Promise<JoinAnswer> {
  let res: Response;
  try {
    res = await fetch(`${GUESTS}?event=${encodeURIComponent(eventId)}`, SAME);
  } catch {
    console.error(joinFailedWords('read', null));
    return { kind: 'failed' };
  }
  if (res.type === 'opaqueredirect' || res.status === 401) return { kind: 'signed-out' };
  if (res.status === 404) return { kind: 'gone' };
  const body = res.ok ? await bodyOf(res) : undefined;
  if (!isRecord(body) || typeof body.hosting !== 'boolean' || (body.status !== null && typeof body.status !== 'string')) {
    console.error(joinFailedWords('read', res.status));
    return { kind: 'failed' };
  }
  return { kind: 'mine', hosting: body.hosting, status: body.status as Status };
}

/** The POST: { event, move } and nothing else — the visitor's new answer, or the route's own message. */
export async function joinMoveOf(eventId: string, move: Move): Promise<{ answer: JoinAnswer } | { message: string }> {
  let res: Response;
  try {
    res = await fetch(GUESTS, { ...SAME, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: eventId, move }) });
  } catch {
    console.error(joinFailedWords('move', null));
    return { answer: { kind: 'failed' } };
  }
  if (res.type === 'opaqueredirect' || res.status === 401) return { answer: { kind: 'signed-out' } };
  const body = res.status === 200 || res.status === 400 || res.status === 409 || res.status === 429 ? await bodyOf(res) : undefined;
  if (res.status !== 200 && isRecord(body) && typeof body.message === 'string') return { message: body.message };
  if (res.status === 200 && isRecord(body) && typeof body.status === 'string') return { answer: { kind: 'mine', hosting: false, status: body.status as Status } };
  console.error(joinFailedWords('move', res.status));
  return { answer: { kind: 'failed' } };
}

/** CARDS-01 (Alex, 2026-12-21): what the button draws for an act — pure: the act, whether its button is disabled, the route's message
 *  and the press, each handed in by LiveJoinButton; nothing asked, nothing kept. The line said; the row — the sign-in link or the button,
 *  each the crest and then its words — only when it holds one; the route's message. Drawn inside one ts-live-summary__buttons (the owner's
 *  panel's row), in the order the sign-in link, the line said, the button, the message, by LiveJoinButton itself until then. STOPPAGE-01
 *  (Alex, 2026-12-21): and `beside`, the row's second cell — the card's WhatsApp button, or null — after the sign-in link or the button. */
export function LiveJoinDrawn({ act, disabled, message, onPress, beside }: { act: JoinAct; disabled: boolean; message: string | null; onPress: (move: Move) => void; beside: ReactElement | null }) {
  const button = act.button;
  return (
    <>
      {act.said !== null && <span className="ts-live-words__text">{act.said}</span>}
      {(act.signIn || button !== null || beside !== null) && (
        <div className="ts-live-events__buttons">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          {act.signIn && <a className="ts-live-summary__button ts-live-summary__button--primary" href="/"><Crest />{JOIN_WORDS.signIn}</a>}
          {button !== null && <button type="button" className={button.move === 'leave' ? 'ts-live-summary__button' : 'ts-live-summary__button ts-live-summary__button--primary'} disabled={disabled} onClick={() => onPress(button.move)}><Crest />{button.label}</button>}
          {beside}
        </div>
      )}
      {message !== null && <span className="ts-live-words__text" role="status">{message}</span>}
    </>
  );
}

export default function LiveJoinButton({ beside, onMine, ...facts }: JoinFacts & { beside: ReactElement | null; onMine: (eventId: string) => void }) { // STOPPAGE-01 (2026-12-21): and the row's second cell, handed through to the drawing — the four facts alone until then // EVENTGUESTS-01 (2026-12-24): and onMine, told of each answer of the visitor's own — the facts and the second cell until then
  const { eventId } = facts;
  const [answer, setAnswer] = useState<JoinAnswer | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void joinReadOf(eventId).then((read) => {
      if (mounted) setAnswer(read);
    });
    return () => {
      mounted = false;
    };
  }, [eventId]);
  useEffect(() => { if (answer !== null && answer.kind === 'mine') onMine(eventId); }, [answer, eventId, onMine]); // EVENTGUESTS-01 (2026-12-24): each answer of the visitor's own, as it is set — on the blank line that stood here
  const act = answer === null ? joinPendingOf(facts) : joinActOf(facts, answer);
  const press = (move: Move): void => {
    setBusy(true);
    setMessage(null);
    void joinMoveOf(eventId, move).then((moved) => {
      setBusy(false);
      if ('message' in moved) setMessage(moved.message);
      else setAnswer(moved.answer);
    });
  };

  return <LiveJoinDrawn act={act} disabled={answer === null || busy} message={message} onPress={press} beside={beside} />; // CARDS-01 (2026-12-21): the markup LiveJoinDrawn's — this piece's own, inside one ts-live-summary__buttons, until then
}
