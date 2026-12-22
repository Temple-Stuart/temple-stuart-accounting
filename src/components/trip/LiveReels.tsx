'use client';

/**
 * REELS-01 (Alex, 2026-12-22) — A LIVE STOP'S REEL SERIES, the last section of its post (src/components/trip/LiveStopView.tsx
 * draws it, after what it costs and before the pager, only when the stop holds a reel). Each day that holds a reel is one tile,
 * in day order: its label, "Day N" (liveReelDayWords), in the house's small kind label, then Instagram's own embed frame. The
 * tiles stand in the Join me row's own rail — src/components/trip/LivePlaces.tsx Row: its two arrows, the list moving by its
 * own width, its arrow keys — exported there and used here, never copied.
 *
 * THE AUTHORITY — Meta for Developers, "Embed Button" and "oEmbed": a public reel may be embedded; the frame Instagram's own
 * embed code draws is the reel's address followed by embed/ (src/lib/stopReels.ts reelFrameOf).
 *
 * THE FRAME: 326 px wide and 631 px tall — Instagram's card is a 53 px head, a box 1.25 × its width (407.5 px) and a 170 px
 * foot; 326 px is the least width Instagram's embed takes — with the house's 14 px corner and hairline, nothing drawn over it.
 * Inside it one iframe as wide and as tall: src the frame's address, loading lazy, a title "Day N on Instagram"
 * (liveReelFrameTitle), no border, scrolling off, allowFullScreen. NO sandbox attribute — Instagram's own embed frame carries
 * none, and one cannot be tested from here. NO script of Instagram's anywhere: a frame only, and the stop page's policy
 * (next.config.ts, its /my-trip/:id rule) names the one host it may frame.
 *
 * THE WIDTHS (src/app/globals.css, the .ts-live-reels rules): a tile keeps its width (flex: 0 0 326px) and the row's arrows keep
 * theirs (flex: 0 0 44px) — scoped to this row, so the rail's own rules and the Join me row do not change. On a touch screen the
 * arrows are not drawn (the rail's own rule), so a 390 px phone shows one whole tile and the edge of the next; the list scrolls
 * sideways inside itself, and the page never does.
 */

import { Row } from './LivePlaces';
import { liveReelDayWords, liveReelFrameTitle } from '@/lib/liveStopWords';
import { reelFrameOf, type StopReel } from '@/lib/stopReels';

/** The frame's size in px: the least width Instagram's embed takes, and the height of its card at that width. */
export const REEL_FRAME_WIDTH = 326;
export const REEL_FRAME_HEIGHT = 631;

export default function LiveReels({ reels, label, earlier, later }: {
  /** The stop's saved reels, in day order (src/lib/stopReelsRead.ts). */
  reels: StopReel[];
  /** The list's name for a screen reader. */
  label: string;
  /** The two arrows, named for a screen reader — the Join me row's own words. */
  earlier: string;
  later: string;
}) {
  return (
    <div className="ts-live-reels" data-live-reels>
      <Row label={label} hidden={false} earlier={earlier} later={later}>
        {reels.map((reel) => (
          <li key={reel.day} className="ts-live-reels__tile" data-live-reel={reel.day}>
            <p className="ts-post-chip__kind">{liveReelDayWords(reel.day)}</p>
            <div className="ts-live-reels__frame">
              <iframe
                src={reelFrameOf(reel.url)}
                width={REEL_FRAME_WIDTH}
                height={REEL_FRAME_HEIGHT}
                loading="lazy"
                title={liveReelFrameTitle(reel.day)}
                className="ts-live-reels__embed"
                scrolling="no"
                allowFullScreen
              />
            </div>
          </li>
        ))}
      </Row>
    </div>
  );
}
