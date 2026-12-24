'use client';

/**
 * PersonBubble (EVENTGUESTS-01, Alex, 2026-12-24) — A PERSON'S BUBBLE: their picture, or their name's first letter.
 *
 * Handed what this app hands of a person (src/lib/operations/eventPeople.ts EventPerson): the letter, and this app's own address for the
 * picture or null. With a picture, the picture; with none, or once the picture did not load, the letter — ruled (Alex, 2026-12-24). Both
 * wear the look handed in, `className`, so a card and a panel each draw it their own way. The name stands beside it in words, so it adds
 * none for a screen reader. It asks nothing and keeps nothing but whether its picture was lost.
 */
import { useState } from 'react';

export default function PersonBubble({ letter, picture, className }: { letter: string; picture: string | null; className: string }) {
  const [lost, setLost] = useState(false);
  if (picture === null || lost) return <span className={className} aria-hidden="true">{letter}</span>;
  return <img className={className} src={picture} alt="" onError={() => setLost(true)} />; // eslint-disable-line @next/next/no-img-element
}
