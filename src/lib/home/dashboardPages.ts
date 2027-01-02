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
 * DASH-10 (2027-01-02) — A SIXTH PAGE: your travel (TRAVEL_PAGE), so five stand under /home, and an address that is none of the six is no
 * page. It is no book's: it holds no card of statements (StatementsPage is every page that does), and its row of the menu stands under the
 * books' name, after them (BOOKS_MENU_PAGES), by words of its own (homeMenuNameOf) — the band over the page still titles it by its name.
 *
 * THIS FILE IS PURE: no database, no network, no clock, no environment, no React.
 */
import { ANSWERS_HOME } from '@/lib/answers';
import { HOME_NAME } from '@/lib/home/homeName';

/** The three books that have a page, in the menu's order. */
export const HOME_BOOKS = ['personal', 'business', 'trading'] as const;
export type HomeBook = (typeof HOME_BOOKS)[number];

/** DASH-10 (2027-01-02): the page of your travel. It is no book's. */
export const TRAVEL_PAGE = 'travel';

/** Every page, in the menu's order: the Dashboard, the statements, then a page for each book. DASH-10 (2027-01-02): and last, after the books, your travel's. */
export const HOME_PAGES = ['dashboard', 'statements', ...HOME_BOOKS, TRAVEL_PAGE] as const;
export type HomePage = (typeof HOME_PAGES)[number];

/** DASH-10 (2027-01-02): a page that holds the card of statements: every one but your travel's. */
export type StatementsPage = Exclude<HomePage, typeof TRAVEL_PAGE>;

/** Each page's name: its row of the menu, and the title of its band. DASH-10 (2027-01-02): a row of the menu is named by homeMenuNameOf, which says this name for every page but one. */
export const HOME_PAGE_NAMES: Readonly<Record<HomePage, string>> = {
  dashboard: HOME_NAME,
  statements: 'Statements',
  personal: 'Personal',
  business: 'Business',
  trading: 'Trading',
  travel: 'Travel',
};

/** Over the books' rows of the menu. */
export const BOOKS_MENU_WORDS = 'Books';

/** DASH-10 (2027-01-02): the pages under the books' name in the menu, in their order: each book's, then your travel's. */
export const BOOKS_MENU_PAGES = [...HOME_BOOKS, TRAVEL_PAGE] as const;

/** DASH-10 (2027-01-02): the row of your travel's page in the menu. */
export const TRAVEL_MENU_WORDS = 'Travel report';

/** DASH-10 (2027-01-02): a page's row of the menu: its own words for your travel's, and its name for every other. */
export const homeMenuNameOf = (page: HomePage): string => (page === TRAVEL_PAGE ? TRAVEL_MENU_WORDS : HOME_PAGE_NAMES[page]);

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
