'use client';

/**
 * TimeGuests (EVENTGUESTS-01, Alex, 2026-12-24) — WHO ANSWERED A ROW'S HOSTED EVENT, in the opened event's box on /calendar
 * (TimeRowBox.tsx draws it under the invite of a row that holds an event).
 *
 * Handed the event's id, its spots and the time sheet's own count of those going, it asks the answers' route
 * (src/app/api/operations/hosted-events/answers/route.ts — the event's host alone is answered) once an event, no redirect followed; an
 * answer to another event's ask is dropped. It draws a head — Going, and how many of how many: the list's own count once it is read, the
 * time sheet's until then and when it was not — then a row a guest, in the order handed: their bubble, their name, and how they stand
 * (src/lib/operations/eventPeople.ts STANDING_WORDS). An answer that is not the route's shape, a standing outside the five included, any
 * other status, or none → not read: said under the head, with a line on the console, never the address. It writes nothing.
 */
import { useEffect, useState } from 'react';
import { STATE } from '@/components/hub/CalendarDayStory';
import { labelClass } from '@/components/hub/EventDetailPanel';
import PersonBubble from '@/components/shared/PersonBubble';
import { STANDING_WORDS, isGoing, type EventGuest } from '@/lib/operations/eventPeople';

/** The answers' route. */
const ANSWERS = '/api/operations/hosted-events/answers';
const GOING_LABEL = 'Going';
/** What is said when the answers could not be read. */
export const GUESTS_FAILED_WORDS = 'Who answered could not be read — close this and open it again.';
/** The console's line for it: the status the route answered, or that it was never reached — never the address. */
const failedLine = (status: number | null): string => `who answered: the read failed — ${status === null ? 'it never reached the answers’ route' : `the answers’ route answered ${status}`}`;

const HEAD = 'flex items-center justify-between gap-3 border-b border-border py-2';
const ROW = 'flex items-center justify-between gap-3 border-b border-border py-1.5 last:border-0';
const FACE = 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-purple-wash object-cover text-xs font-semibold text-brand-purple';
/** A standing's pill: one who is coming, and any other. */
const COMING = 'rounded-full bg-brand-purple-wash px-2.5 py-0.5 text-xs font-semibold text-brand-purple';
const NOT_COMING = 'rounded-full border border-border px-2.5 py-0.5 text-xs text-text-muted';

/** What the route answered, read once: the guests; or the read failed. */
export type GuestsAnswer = { readonly kind: 'guests'; readonly guests: readonly EventGuest[] } | { readonly kind: 'failed' };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isGuest = (value: unknown): value is EventGuest => isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string' && typeof value.letter === 'string'
  && (value.picture === null || typeof value.picture === 'string') && typeof value.status === 'string' && Object.hasOwn(STANDING_WORDS, value.status);

/** The one GET: everyone who answered the event. */
export async function guestsReadOf(eventId: string): Promise<GuestsAnswer> {
  let status: number | null = null;
  try {
    const res = await fetch(`${ANSWERS}?event=${encodeURIComponent(eventId)}`, { redirect: 'manual' });
    status = res.status;
    const body: unknown = res.ok ? await res.json() : null;
    if (isRecord(body) && Array.isArray(body.guests) && body.guests.every(isGuest)) return { kind: 'guests', guests: body.guests };
  } catch {
    // never reached, or an answer that is no JSON: not read, said below
  }
  console.error(failedLine(status));
  return { kind: 'failed' };
}

/** The head and the rows, drawn — pure. `answer` is null until the route answers. */
export function TimeGuestsDrawn({ spots, going, answer }: { spots: number | null; going: number; answer: GuestsAnswer | null }) {
  const guests = answer !== null && answer.kind === 'guests' ? answer.guests : null;
  const count = guests === null ? going : guests.filter(isGoing).length;
  return (
    <div data-time-guests>
      <div className={HEAD}>
        <span className={labelClass}>{GOING_LABEL}</span>
        <span className="text-right text-sm text-text-primary">{spots === null ? String(count) : `${count} of ${spots}`}</span>
      </div>
      {guests !== null && guests.map((guest) => (
        <div key={guest.id} className={ROW}>
          <span className="flex min-w-0 items-center gap-2">
            <PersonBubble letter={guest.letter} picture={guest.picture} className={FACE} />
            <span className="truncate text-sm text-text-primary">{guest.name}</span>
          </span>
          <span className={isGoing(guest) ? COMING : NOT_COMING}>{STANDING_WORDS[guest.status]}</span>
        </div>
      ))}
      {answer !== null && answer.kind === 'failed' && <p className={STATE} role="alert">{GUESTS_FAILED_WORDS}</p>}
    </div>
  );
}

export default function TimeGuests({ eventId, spots, going }: { eventId: string; spots: number | null; going: number }) {
  const [held, setHeld] = useState<{ readonly eventId: string; readonly answer: GuestsAnswer } | null>(null);
  useEffect(() => {
    let latest = true;
    void guestsReadOf(eventId).then((answer) => {
      if (latest) setHeld({ eventId, answer });
    });
    return () => {
      latest = false;
    };
  }, [eventId]);
  return <TimeGuestsDrawn spots={spots} going={going} answer={held !== null && held.eventId === eventId ? held.answer : null} />;
}
