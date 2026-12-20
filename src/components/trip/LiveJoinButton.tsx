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
 * The markup, in this order, inside one ts-live-summary__buttons: the sign-in link, the line said, the button, the route's message.
 * No data- attribute, no style attribute, and no class but four the page already rules and wears: ts-live-summary__buttons,
 * ts-live-summary__button and ts-live-summary__button--primary (the owner's panel's, globals.css) and ts-live-words__text (an
 * entry's lines').
 */

import { useEffect, useState } from 'react';
import { JOIN_WORDS, joinActOf, joinFailedWords, joinPendingOf, type JoinAct, type JoinAnswer, type JoinFacts } from '@/lib/liveJoinAct';

/** The guests' route. */
const GUESTS = '/api/operations/hosted-events/guests';
/** Every request: no redirect followed — the middleware's redirect stays a redirect — and the page's own cookies. */
const SAME = { redirect: 'manual', credentials: 'same-origin' } as const;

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

export default function LiveJoinButton(facts: JoinFacts) {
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

  const act = answer === null ? joinPendingOf(facts) : joinActOf(facts, answer);
  const button = act.button;
  const press = (move: Move): void => {
    setBusy(true);
    setMessage(null);
    void joinMoveOf(eventId, move).then((moved) => {
      setBusy(false);
      if ('message' in moved) setMessage(moved.message);
      else setAnswer(moved.answer);
    });
  };

  return (
    <div className="ts-live-summary__buttons">
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      {act.signIn && <a className="ts-live-summary__button ts-live-summary__button--primary" href="/">{JOIN_WORDS.signIn}</a>}
      {act.said !== null && <span className="ts-live-words__text">{act.said}</span>}
      {button !== null && <button type="button" className={button.move === 'leave' ? 'ts-live-summary__button' : 'ts-live-summary__button ts-live-summary__button--primary'} disabled={answer === null || busy} onClick={() => press(button.move)}>{button.label}</button>}
      {message !== null && <span className="ts-live-words__text" role="status">{message}</span>}
    </div>
  );
}
