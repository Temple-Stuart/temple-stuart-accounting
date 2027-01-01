/**
 * ONE HOST OVER THE DASHBOARD'S PAGES (DASH-09, 2027-01-02): /home and the four pages under it — the statements, and a page for each
 * book: Personal, Business, Trading (src/lib/home/dashboardPages.ts). The client that draws them (AnswersClient.tsx) is mounted here, once,
 * and not by any of the pages. So it stays mounted while a reader walks from one page to another, and the books it has read are not asked
 * for again: each page is the same client, drawing by the address.
 *
 * ITS CHILDREN COME FIRST: a page of these is one mark and nothing more (page.tsx, [page]/page.tsx). The browser is scrolled to what a
 * page draws when it is opened, so the mark stands at the top, before the client.
 *
 * Auth: nothing is read here — no row, no cookie, no variable of the environment. Every address under /home is a protected path, as /home
 * is: the middleware (src/middleware.ts) sends a visitor who is not signed in away before any of this is drawn, and every read the client
 * makes is gated in its own route.
 */
import type { ReactNode } from 'react';
import AnswersClient from '@/components/answers/AnswersClient';

export const dynamic = 'force-dynamic';

export default function HomeLayout({ children }: { readonly children: ReactNode }) {
  return (
    <>
      {children}
      <AnswersClient />
    </>
  );
}
