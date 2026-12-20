/**
 * HOST-05c (Alex, 2026-12-20) — THE JOIN BUTTON: what each entry of a stop page's join section (src/components/trip/LiveStopView.tsx)
 * draws under its lines, once its button (src/components/trip/LiveJoinButton.tsx) has asked the guests' route
 * (src/app/api/operations/hosted-events/guests/route.ts) from the visitor's browser — and every word it draws, typed here, once.
 * PURE: it imports types alone (./operations/hostedEvents, ./liveStops), so the button's browser code carries no other module —
 * no prisma, nothing of next, no react and no clock.
 *
 *   joinFactsOf(item)          what an entry hands its button — its row's event's id, its mode, and whether it was closed or full
 *                              when the page was read; an item whose row hands no event is thrown by name, as liveJoinItemOf throws
 *   joinPendingOf(facts)       before the route answers: the mode's own button — join, or apply for an Apply event — drawn disabled
 *   joinActOf(facts, answer)   once it answers, the first that holds, in this order:
 *     signed-out                 the sign-in link alone
 *     gone                       JOIN_WORDS.gone
 *     failed                     JOIN_WORDS.failed
 *     hosting                    JOIN_WORDS.hosting
 *     in or accepted             JOIN_WORDS.in, with JOIN_WORDS.leave
 *     applied                    JOIN_WORDS.applied, with JOIN_WORDS.takeBack — both move leave
 *     declined                   JOIN_WORDS.declined
 *     closed                     JOIN_WORDS.closed
 *     full, and not Apply        JOIN_WORDS.full
 *     else                       the mode's button
 *   joinFailedWords(request, status)   the console's line when a read or a move fails: never the address
 *
 * Nothing of a guest but the visitor's own answer, and nothing of the event the page does not already show: its id, its mode,
 * and whether it was closed or full, each as the page's own read handed it (src/lib/liveStops.ts LiveStopHost).
 */

import type { GuestMove, GuestStatus, HostMode } from './operations/hostedEvents';
import type { LiveDayItem } from './liveStops';

export class JoinActError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'JoinActError';
  }
}

/** What an entry hands its button: its event's id, its mode, and whether it was closed or full when the page was read. */
export interface JoinFacts { eventId: string; mode: HostMode; closed: boolean; full: boolean }

/** What the guests' route answered, read once: the visitor is signed out; the event is no longer one a page hands; the read
 *  failed; or the visitor's own answer — whether they host the event, and their status, or null with none. */
export type JoinAnswer = { kind: 'signed-out' } | { kind: 'gone' } | { kind: 'mine'; hosting: boolean; status: GuestStatus | null } | { kind: 'failed' };

/** What an entry draws under its lines: a line said, or none; a button — its move and its label — or none; and the sign-in link, or not. */
export interface JoinAct { said: string | null; button: { move: GuestMove; label: string } | null; signIn: boolean }

const IM_IN = 'I’m in';
/** Each mode's own button — typed here, once. */
export const JOIN_BUTTON_WORDS: Readonly<Record<HostMode, string>> = { idea: 'I’d come', open: IM_IN, rsvp: IM_IN, apply: 'Ask to come' };

/** Every other word the button draws — typed here, once. */
export const JOIN_WORDS = {
  signIn: 'Sign in to join',
  hosting: 'You’re hosting this.',
  in: 'You’re in.',
  applied: 'You asked. Waiting on an answer.',
  declined: 'Not this time.',
  closed: 'Answers are closed.',
  full: 'Full.',
  gone: 'This one isn’t open any more.',
  failed: 'Couldn’t check — refresh to try again.',
  leave: 'Leave',
  takeBack: 'Take it back',
} as const;

/** The facts of an item whose row hands an event. An item whose row hands none has no button: thrown by name. */
export function joinFactsOf(item: LiveDayItem): JoinFacts {
  const host = item.row.host;
  if (host === null) throw new JoinActError(`joinFactsOf: the ${item.row.kind} on ${item.row.day} hands no hosted event — only an item whose row hands one has a button`);
  return { eventId: host.id, mode: host.mode, closed: host.closed, full: host.full };
}

/** The mode's own button: join — or apply, for an Apply event — under the mode's own words. */
const modeButton = (mode: HostMode): JoinAct['button'] => ({ move: mode === 'apply' ? 'apply' : 'join', label: JOIN_BUTTON_WORDS[mode] });

/** Before the route answers: the mode's own button, which the entry draws disabled. */
export const joinPendingOf = (facts: JoinFacts): JoinAct => ({ said: null, button: modeButton(facts.mode), signIn: false });

/** What the entry draws for the route's answer — the first that holds, in the order the header gives. */
export function joinActOf(facts: JoinFacts, answer: JoinAnswer): JoinAct {
  const said = (words: string): JoinAct => ({ said: words, button: null, signIn: false });
  if (answer.kind === 'signed-out') return { said: null, button: null, signIn: true };
  if (answer.kind === 'gone') return said(JOIN_WORDS.gone);
  if (answer.kind === 'failed') return said(JOIN_WORDS.failed);
  if (answer.hosting) return said(JOIN_WORDS.hosting);
  if (answer.status === 'in' || answer.status === 'accepted') return { said: JOIN_WORDS.in, button: { move: 'leave', label: JOIN_WORDS.leave }, signIn: false };
  if (answer.status === 'applied') return { said: JOIN_WORDS.applied, button: { move: 'leave', label: JOIN_WORDS.takeBack }, signIn: false };
  if (answer.status === 'declined') return said(JOIN_WORDS.declined);
  if (facts.closed) return said(JOIN_WORDS.closed);
  if (facts.full && facts.mode !== 'apply') return said(JOIN_WORDS.full);
  return { said: null, button: modeButton(facts.mode), signIn: false };
}

/** The console's line when the button's read or move fails: which of the two, and the status the route answered — or that the
 *  request never reached it. Never the address. */
export const joinFailedWords = (request: 'read' | 'move', status: number | null): string =>
  `join button: the ${request} failed — ${status === null ? 'it never reached the guests’ route' : `the guests’ route answered ${status}`}`;
