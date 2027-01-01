/**
 * dashboardPages — THE DASHBOARD'S PAGES, PURE (DASH-09, 2027-01-02): /home and the four pages under it — the statements, and a page for
 * each book: Personal, Business, Trading. This file names them, says where each one stands, reads which of them an address is, and carries the
 * dates of one to another.
 *
 * AN ADDRESS IS READ WHOLE (homePageOf). One that is none of the five is no page: null — never the Dashboard, and never the page it looks
 * most like. One slash more, or a capital, is another address.
 *
 * THE DATES GO ALONG (homePageWith): the two params of the page's dates, each when the address holds it, and nothing else of the address.
 *
 * THE SIDE MENU READS THIS FILE, and the menu is on every page of the app (src/components/shell/Rail.tsx). So it imports the address of
 * /home and its name, and nothing more. The books' words and the two params are typed here a second time for that reason: their first
 * stand in files that bring much more with them (src/lib/operations/ledger.ts BOOK_WORDS, src/lib/home/homeDates.ts HOME_DATE_PARAMS),
 * and a test holds each to its first (dash09.test.ts).
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React.
 */
import { ANSWERS_HOME } from '@/lib/answers';
import { HOME_NAME } from '@/lib/home/homeName';

/** The three books that have a page, in the menu's order. */
export const HOME_BOOKS = ['personal', 'business', 'trading'] as const;
export type HomeBook = (typeof HOME_BOOKS)[number];

/** Every page, in the menu's order: the Dashboard, the statements, then a page for each book. */
export const HOME_PAGES = ['dashboard', 'statements', ...HOME_BOOKS] as const;
export type HomePage = (typeof HOME_PAGES)[number];

/** Each page's name: its row of the menu, and the title of its band. */
export const HOME_PAGE_NAMES: Readonly<Record<HomePage, string>> = {
  dashboard: HOME_NAME,
  statements: 'Statements',
  personal: 'Personal',
  business: 'Business',
  trading: 'Trading',
};

/** Over the books' rows of the menu. */
export const BOOKS_MENU_WORDS = 'Books';

/** Where a page stands: the Dashboard at /home itself, every other under it by its own key. */
export const homePagePath = (page: HomePage): string => (page === 'dashboard' ? ANSWERS_HOME : `${ANSWERS_HOME}/${page}`);

/** The page at an address, read whole — null for any other address, and for none. */
export function homePageOf(pathname: string | null): HomePage | null {
  const page = HOME_PAGES.find((one) => homePagePath(one) === pathname);
  return page === undefined ? null : page;
}

/** The two params of the page's dates, in their order. */
export const DATE_PARAMS = ['from', 'to'] as const;

/** A page's address with the dates of `search`: each of the two params when it is there, and nothing else of it. */
export function homePageWith(page: HomePage, search: string): string {
  const asked = new URLSearchParams(search);
  const carried = new URLSearchParams();
  for (const name of DATE_PARAMS) {
    const value = asked.get(name);
    if (value !== null) carried.set(name, value);
  }
  const dates = carried.toString();
  return dates === '' ? homePagePath(page) : `${homePagePath(page)}?${dates}`;
}
