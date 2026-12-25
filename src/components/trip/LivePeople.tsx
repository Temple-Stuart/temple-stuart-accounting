'use client';

/**
 * LivePeople (EVENTGUESTS-01, Alex, 2026-12-24) — A JOIN ME CARD'S GOING LINE, AND WHO IS GOING UNDER IT (LivePlaces.tsx draws it on the
 * card of an event still ahead).
 *
 * Handed its event's id, the page's own words for the line (`text`), and how many times the card's join button has held the visitor's own
 * answer (`answers`). At 0 it asks nothing and draws the page's words alone: the page as it leaves the server, and as a signed-out visitor
 * keeps it. Each time that count moves — the button read the visitor's answer, or a move of theirs landed — it asks the people's route
 * (src/app/api/operations/hosted-events/people/route.ts) once, no redirect followed and the page's own cookies; an answer that lands after
 * a later ask went out is dropped. A redirect or a 401 (signed out) or a 404 (no page hands the event any more, or it began) → the page's
 * words alone. An answer that is not the route's shape, any other status, or none → failed: said under the page's words, with a line on
 * the console, never the address.
 *
 * It draws people as they are handed (src/lib/operations/eventPeople.ts EventFace, a type alone here): this piece holds no rule of hosting.
 */
import { useEffect, useState } from 'react';
import PersonBubble from '@/components/shared/PersonBubble';
import type { EventFace } from '@/lib/operations/eventPeople';

/** The people's route. */
const PEOPLE = '/api/operations/hosted-events/people';
/** What is said when who is going could not be read. */
export const PEOPLE_FAILED_WORDS = 'Couldn’t show who’s going — refresh to try again.';
/** The console's line for it: the status the route answered, or that it was never reached — never the address. */
const failedLine = (status: number | null): string => `who is going: the read failed — ${status === null ? 'it never reached the people’s route' : `the people’s route answered ${status}`}`;

/** What the route answered, read once: who is going; nobody to draw (signed out, or no such event for this visitor); or the read failed. */
export type PeopleAnswer = { readonly kind: 'face'; readonly face: EventFace } | { readonly kind: 'none' } | { readonly kind: 'failed' };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isPerson = (value: unknown): boolean => isRecord(value) && typeof value.id === 'string' && typeof value.name === 'string' && typeof value.letter === 'string' && (value.picture === null || typeof value.picture === 'string');
const isFace = (value: unknown): value is EventFace => isRecord(value) && typeof value.words === 'string' && typeof value.more === 'number' && Array.isArray(value.people) && value.people.every(isPerson);

/** The one GET: who is going to the event. */
export async function peopleReadOf(eventId: string): Promise<PeopleAnswer> {
  let status: number | null = null;
  try {
    const res = await fetch(`${PEOPLE}?event=${encodeURIComponent(eventId)}`, { redirect: 'manual', credentials: 'same-origin' });
    if (res.type === 'opaqueredirect' || res.status === 401 || res.status === 404) return { kind: 'none' };
    status = res.status;
    const body: unknown = res.ok ? await res.json() : null;
    if (isFace(body)) return { kind: 'face', face: body };
  } catch {
    // never reached, or an answer that is no JSON: failed, said below
  }
  console.error(failedLine(status));
  return { kind: 'failed' };
}

/** The line and the people, drawn — pure. */
export function LivePeopleDrawn({ text, answer }: { text: string; answer: PeopleAnswer | null }) {
  const face = answer !== null && answer.kind === 'face' ? answer.face : null;
  return (
    <>
      <p className="ts-live-words__text">{face === null ? text : face.words}</p>
      {face !== null && face.people.length > 0 && (
        <ul className="ts-live-events__people">
          {face.people.map((person) => (
            <li key={person.id} className="ts-live-events__person">
              <PersonBubble letter={person.letter} picture={person.picture} className="ts-live-events__face" />
              <span className="ts-live-events__who">{person.name}</span>
            </li>
          ))}
          {face.more > 0 && <li className="ts-live-events__person">{`+${face.more}`}</li>}
        </ul>
      )}
      {answer !== null && answer.kind === 'failed' && <p className="ts-live-words__text" role="status">{PEOPLE_FAILED_WORDS}</p>}
    </>
  );
}

export default function LivePeople({ eventId, text, answers }: { eventId: string; text: string; answers: number }) {
  const [held, setHeld] = useState<{ readonly eventId: string; readonly answer: PeopleAnswer } | null>(null);
  useEffect(() => {
    if (answers === 0) return;
    let latest = true;
    void peopleReadOf(eventId).then((answer) => {
      if (latest) setHeld({ eventId, answer });
    });
    return () => {
      latest = false;
    };
  }, [eventId, answers]);
  return <LivePeopleDrawn text={text} answer={answers > 0 && held !== null && held.eventId === eventId ? held.answer : null} />;
}
