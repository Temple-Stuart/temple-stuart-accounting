/**
 * HOME-LIVE-01 (Alex, 2026-12-05) — THE FRONT DOOR'S READ, AND THE ONE CATCH.
 *
 * `/` (a guest's render alone) and /about list the live stops in Our Story's row. They read them HERE and nowhere else:
 * loadFrontDoorLive awaits BLOG-LIVE-01's one loader (src/lib/liveStopsLoad.ts loadLiveStops — the one account, the Time sheet's
 * own two functions, kept 60 seconds under one fixed key) and hands over the cards' facts (src/lib/liveStopCards.ts): ten
 * things a stop (HOME-LIVE-02, 2026-12-06 — this line said twelve, the count before BLOG-LIVE-01b's sixteen), and nothing else of a stop or a row. No query, no route, no env variable and no paid call is added; nothing is
 * written. loadFrontDoorLive takes NO parameter, and nothing of a request is named in this file.
 *
 * HARD GATE 2 (Alex, 2026-12-05) — "THE ONE CATCH — FALLBACK LOGIC, RULED." When that read throws, the front door still draws —
 * PASTLIVE-01 (2026-12-08), re-ruled (Alex: "Yes, line only"): the line alone, that my trip could not be read, with no card, no dot and no typed stand-in (the typed stops and a line that the newest stops could not be read, until then). The throw is caught in ONE place — frontDoorLiveOf,
 * below — logged with console.error, error and all, and SAID on the page ({ read: false } is what the page draws that line from):
 * never silent, never a made-up card. The whole of the work stands inside the one try — the loader's import, its read, and the
 * cards made from its answer — so whatever throws on the way to the cards is said the same way. A trip's own page
 * (/my-trip/<id>) still fails loud, as BLOG-LIVE-01 ruled for a live stop's — PASTLIVE-01 (2026-12-08): every trip page is one now: it reaches the loader itself and catches nothing.
 *
 * The loader is imported ON DEMAND, inside the read: a signed-in arrival at `/`, which is sent on before any landing is drawn,
 * never loads it — and neither does a test that hands frontDoorLiveOf a loader of its own.
 */

import { LIVE_STOP_IMAGES, WAS_HERE, stopImagesOf } from './wasHere'; // PASTLIVE-01 (2026-12-08): and the typed rows' photos, through the one map
import { liveStopCardsOf, type FrontDoorLive } from './liveStopCards';
import type { LiveStopsAnswer } from './liveStops';

/** The read, with its loader handed in: the cards of what it answers; or, when anything on the way throws, the error logged and { read: false }. THE ONE CATCH (HARD GATE 2, 2026-12-05). */
export async function frontDoorLiveOf(load: () => Promise<Pick<LiveStopsAnswer, 'stops'>>): Promise<FrontDoorLive> {
  try {
    const answer = await load();
    return { read: true, cards: liveStopCardsOf(answer.stops, stopImagesOf(WAS_HERE, LIVE_STOP_IMAGES)) }; // PASTLIVE-01 (2026-12-08): every stop's photo by its id — LIVE_STOP_IMAGES alone until then
  } catch (error) {
    console.error('front door: the live stops could not be read —', error);
    return { read: false };
  }
}

/** The front door's live stops — the one loader's answer as cards, or that it could not be read. It takes nothing. */
export function loadFrontDoorLive(): Promise<FrontDoorLive> {
  return frontDoorLiveOf(async () => (await import('./liveStopsLoad')).loadLiveStops());
}
