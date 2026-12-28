'use client';

/**
 * HomeBanner — THE DASHBOARD'S BANNER (DASH-03, Alex, 2026-12-27): under the top bar, above the rail and the page, a band the
 * whole window's width in the hero's navy with a thin gold line under it. In it the page's name in the serif
 * (src/lib/home/homeName.ts HOME_NAME — read, never typed) and, under the name in gold, one line: the days the page reads and
 * the books' currency (src/lib/home/homeBanner.ts homeBannerLine). At the band's right the public hero's picture, cut to its
 * box and fading into the navy.
 *
 * WHAT IT READS: the address (?from=&to=, through useSearchParams — so the page mounts it in a boundary) and the browser's
 * today, read on mount (localToday) as the dates bar reads it, never during the server render. Nothing else: no route, no
 * storage. It writes nothing.
 *
 * BEFORE THE DAY IS KNOWN, and when the dates read nothing, the line holds the currency alone — no span is made up. So the
 * band is drawn at once and keeps its height when the span arrives.
 *
 * THE PICTURE is an element, never a background, and its box clips it on purpose: without the clip the whole picture is drawn
 * across the band. The box is hidden from a screen reader; the fade lies over the picture.
 *
 * The shell's own component: no registry row. Tailwind utilities only, each colour a token — globals.css holds no rule of
 * the band's.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { HOME_BANNER_PICTURE_SRC, homeBannerLine } from '@/lib/home/homeBanner';
import { homeDatePairOf, homeDatesOf } from '@/lib/home/homeDates';
import { HOME_NAME } from '@/lib/home/homeName';
import { localToday } from '@/lib/localToday';

/** The band: the hero's navy, a gold line under it; what leaves its box is cut. */
const BAND = 'relative overflow-hidden border-b border-[color:var(--ts-castle-gold)] bg-[var(--ts-castle-sky)]';
/** The picture's box, at the band's right — it clips the picture. */
const ART = 'absolute inset-y-0 right-0 w-[46%] overflow-hidden';
/** The picture: wider than its box, held to the right, raised a little above its middle. */
const PICTURE = 'absolute right-0 top-1/2 min-h-full w-[176.5%] max-w-none -translate-y-[46.5%] object-cover object-right';
/** The fade, over the picture: the navy at the box's left edge, clear by 42%. */
const FADE = 'absolute inset-0 bg-[linear-gradient(90deg,var(--ts-castle-sky)_0%,color-mix(in_srgb,var(--ts-castle-sky)_84%,transparent)_14%,transparent_42%)]';
/** The words' column: the top bar's own width and gutters. */
const WORDS = 'relative mx-auto max-w-[1800px] px-4 py-[clamp(18px,2.2vw,30px)] lg:px-6 xl:px-8';
/** The page's name, in the serif. */
const TITLE = 'font-[family-name:var(--font-serif)] text-[clamp(28px,3.3vw,46px)] font-[480] leading-[1.1] text-[color:var(--ts-hero-ink)]';
/** The line under the name, in gold. */
const LINE = 'mt-[clamp(6px,0.7vw,10px)] text-[clamp(12px,1vw,14px)] leading-[1.4] tracking-[0.02em] text-[color:var(--ts-castle-gold)]';

/** The band, drawn: the picture in its box with the fade over it, then the name and the line. Pure: no state, no read. */
export function HomeBannerView({ title, line }: { title: string; line: string }) {
  return (
    <div className={BAND} data-home-banner>
      <div className={ART} aria-hidden="true">
        <img className={PICTURE} src={HOME_BANNER_PICTURE_SRC} alt="" />{/* eslint-disable-line @next/next/no-img-element */}
        <div className={FADE} />
      </div>
      <div className={WORDS}>
        <h1 className={TITLE}>{title}</h1>
        <p className={LINE} data-home-banner-line>{line}</p>
      </div>
    </div>
  );
}

export default function HomeBanner() {
  const search = useSearchParams();
  const [today, setToday] = useState<string | null>(null);

  // The browser's today, read on mount — never during the server render (the dates bar's own rule).
  useEffect(() => {
    setToday(localToday());
  }, []);

  // The span the page reads, by the one rule; none before the day is known, none when the dates read nothing.
  const span = today === null ? null : homeDatesOf(homeDatePairOf(search), today).read;
  return <HomeBannerView title={HOME_NAME} line={homeBannerLine(span)} />;
}
