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
 *
 * FRAME-01 (Alex, 2026-12-29) — THE BAND IS THE FRAME'S. The view this file drew, its picture and its classes left: every
 * signed-in page has a band now (src/components/shell/PageBand.tsx), and this file says the Dashboard's words to it — the
 * name, and the line's phrases (src/lib/home/homeBanner.ts homeBannerLine) — and hands it what it is handed, the button that
 * opens the dates (HomeDatesBar.tsx). It reads what it read, and before the day is known the line is still the currency alone.
 *
 * DASH-08 (2027-01-01): two buttons stand on each side of what it is handed (HomeBandButtons.tsx): one hides the page's amounts, one exports its
 * statements. What they turn is held apart from both (homePicks.ts), so this file still reads no storage.
 *
 * DASH-09 (2027-01-02): THE BAND IS TITLED BY THE PAGE AT THE ADDRESS. /home has four pages under it, and one client draws them all
 * (src/app/home/layout.tsx), so the name is each page's own (src/lib/home/dashboardPages.ts HOME_PAGE_NAMES — the Dashboard's is still
 * HOME_NAME, read there). An address that is none of the pages has no band: nothing is drawn, and no page's name stands over another's.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { ExportReport, HideAmounts } from '@/components/home/HomeBandButtons';
import PageBand from '@/components/shell/PageBand';
import { HOME_PAGE_NAMES, homePageOf } from '@/lib/home/dashboardPages';
import { homeBannerLine } from '@/lib/home/homeBanner';
import { homeDatePairOf, homeDatesOf } from '@/lib/home/homeDates';
import { localToday } from '@/lib/localToday';

export default function HomeBanner({ children }: { children?: ReactNode }) {
  const page = homePageOf(usePathname());
  const search = useSearchParams();
  const [today, setToday] = useState<string | null>(null);

  // The browser's today, read on mount — never during the server render (the dates bar's own rule).
  useEffect(() => {
    setToday(localToday());
  }, []);

  // DASH-09 (2027-01-02): an address that is none of the pages has no band.
  if (page === null) return null;
  // The span the page reads, by the one rule; none before the day is known, none when the dates read nothing.
  const span = today === null ? null : homeDatesOf(homeDatePairOf(search), today).read;
  return <PageBand title={HOME_PAGE_NAMES[page]} line={homeBannerLine(span)}><HideAmounts />{children}<ExportReport /></PageBand>;
}
