'use client';

/**
 * HomePageLink — THE ONE LINK TO A PAGE OF THE DASHBOARD'S (DASH-09, 2027-01-02): to /home, or to one of the four pages under it
 * (src/lib/home/dashboardPages.ts). The side menu's rows are made of it, and so are the numbers of the Dashboard that open a book's page and
 * the square button that opens the statements' (Rail.tsx, HomeTop.tsx, HomeReport.tsx).
 *
 * THE DATES GO ALONG. A page keeps its dates in its address, and a link from it to another of these pages carries the two of them
 * (homePageWith). The address is read when the link is about to be used — when a pointer comes to it, when one goes down on it, and when
 * it takes the focus — and never when it is drawn: the side menu is on every page of the app, and some of those are built ahead, where
 * there is no address to read. So this file asks the window at those three moments, and uses neither hook of the router that would read
 * the address at the draw. Until one of them comes, the link is to the page alone.
 *
 * FROM ANOTHER PAGE OF THE APP NO DATES ARE CARRIED: its address is none of these pages, so it holds no dates of theirs, and two params of
 * the same names there would be something else's.
 *
 * IN THE MENU (inMenu) it says which page the reader is on, and is one of the rows the menu's keys walk.
 *
 * The look is the frame's stylesheet, by the class it is handed: no color and no size is typed here. The shell's own component: no registry row.
 */
import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { homePageOf, homePageWith, type HomePage } from '@/lib/home/dashboardPages';

interface Props {
  readonly page: HomePage;
  readonly className?: string;
  readonly children: ReactNode;
  /** Its name for a screen reader, when what it holds says none. */
  readonly label?: string;
  readonly title?: string;
  /** What a press does beside going there. */
  readonly onPress?: () => void;
  /** Whether it is a row of the side menu. */
  readonly inMenu?: boolean;
}

export default function HomePageLink({ page, className, children, label, title, onPress, inMenu = false }: Props) {
  const here = homePageOf(usePathname());
  const [search, setSearch] = useState('');
  /** The address as it stands now: its dates are a page's of these when it is one of them, and nobody's otherwise. */
  const read = (): void => setSearch(here === null ? '' : window.location.search);

  return (
    <Link
      href={homePageWith(page, search)}
      onPointerEnter={read}
      onPointerDown={read}
      onFocus={read}
      onClick={onPress}
      aria-label={label}
      aria-current={inMenu && here === page ? 'page' : undefined}
      title={title}
      className={className}
      data-menu-row={inMenu ? true : undefined}
      data-home-page-link={page}
    >
      {children}
    </Link>
  );
}
