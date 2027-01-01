/**
 * THE PAGES UNDER /home (DASH-09, 2027-01-02): the statements, and a page for each book: Personal, Business, Trading
 * (src/lib/home/dashboardPages.ts). Each is one mark at the top, which the browser is scrolled to when the page is opened. What a reader
 * sees is drawn by the one client the layout over them mounts (layout.tsx), by the address.
 *
 * AN ADDRESS THAT IS NONE OF THE PAGES IS NOT FOUND. It is never drawn as the Dashboard, nor as the page it looks most like: a slash more,
 * a capital, a name of no page — each is no page of these.
 *
 * Auth: nothing is read here but the address. It stands under /home, a protected path (src/middleware.ts), and every read the client makes
 * is gated in its own route.
 */
import { notFound } from 'next/navigation';
import { ANSWERS_HOME } from '@/lib/answers';
import { homePageOf } from '@/lib/home/dashboardPages';

export const dynamic = 'force-dynamic';

export default async function HomeUnderPage({ params }: { readonly params: Promise<{ readonly page: string }> }) {
  const page = homePageOf(`${ANSWERS_HOME}/${(await params).page}`);
  if (page === null) notFound();
  return <div data-home-page={page} />;
}
