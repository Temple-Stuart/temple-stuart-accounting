'use client';

/**
 * HOME-CLEAR-01 (Alex, 2026-12-10) — /home is the shell's page holding THE MONTH;
 * THE ANSWERS, Net worth, the Day card, the two tables and THE SHEET left it.
 * What the page holds: the one shell (ShellBar + THE RAIL — Home its first entry,
 * then each family's tools and, under them, the family's reads), the checkout
 * banner, the profile alert, and the month cards (home/HomeMonthCards.tsx), first
 * and alone in the page. The sections that left keep their own files, unmounted:
 * the answers' leaf and routes (src/lib/answers.ts), the day card (day/DayCard.tsx),
 * the DAY table (home/HomeLedger.tsx), the MONTH table (home/HomeMonth.tsx) and the
 * sheet (shell/TheSheet.tsx). The reads the sheet doored sit on the rail.
 *
 * Until then (NAV-01c → SELL-04 → HOME-03 → HOME-LEDGER-01/02a → MONTHCARDS-01):
 * four answer cards in ANSWER_ROWS order with Net worth as a read below them, each
 * card's state decided from the viewer's facts first; the day card between THE
 * ANSWERS and THE SHEET; the DAY and the MONTH tables under the card; the sheet.
 *
 * HOME-03 (Alex, 2026-10-27): a signed-in `/` lands here (src/app/page.tsx), and
 * dayCard.ts DAY_CARD_PATH is '/home' — left as it is (HOME-CLEAR-01 rules no
 * change to it).
 *
 * Fail loud (HYG-01): the one read — /api/auth/me, for the utilities menu and
 * the rail's lock chips — prints its failure under the bar, never a guess. No
 * retry, no fallback, no placeholder. The shell is the one shell (NAV-01b →
 * SHELL-01). Mobile: the cards stack; ≥10px.
 */
import { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import ShellBar from '@/components/ui/ShellBar';
import Rail from '@/components/shell/Rail';
// MONTHCARDS-01 (Alex, 2026-12-10): THE MONTH at the top of /home — Personal and Business, budget against the books, the Budget report's own figures. HOME-CLEAR-01 (Alex, 2026-12-10): alone on the page (before THE ANSWERS until then).
import HomeMonthCards from '@/components/home/HomeMonthCards';
import CheckoutResultBanner from '@/components/CheckoutResultBanner';

type Read<T> = { status: 'reading' } | { status: 'failed'; message: string } | { status: 'ok'; data: T };

/** One cookie-gated GET. A non-2xx answer or a network failure is a declared failure — never retried, never defaulted. */
async function readJson<T>(endpoint: string): Promise<Read<T>> {
  try {
    const res = await fetch(endpoint, { cache: 'no-store' });
    if (!res.ok) {
      let detail = '';
      try {
        const body = (await res.json()) as { error?: unknown };
        if (typeof body.error === 'string') detail = body.error;
      } catch {
        detail = 'no error body';
      }
      return { status: 'failed', message: `HTTP ${res.status}${detail ? ` · ${detail}` : ''}` };
    }
    return { status: 'ok', data: (await res.json()) as T };
  } catch (e) {
    return { status: 'failed', message: `network — ${e instanceof Error ? e.message : String(e)}` };
  }
}

interface MeAnswer { user: { id: string; isAdmin?: boolean; entitledCategories?: string[] } }
/** The viewer's facts — the server's admin verdict and the entitlement keys, from /api/auth/me alone. */
interface ViewerFacts { isAdmin: boolean; entitledKeys: readonly string[] }

export default function AnswersClient({ viewer }: { viewer: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [isAdmin, setIsAdmin] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  // The viewer's facts — entitlement keys (the same /api/auth/me payload the cockpit's isTabLocked reads), handed to the
  // rail's lock chips. HOME-CLEAR-01 (Alex, 2026-12-10): nothing more — the linked accounts and entities were read for
  // the answer cards' states (SELL-04) until the cards left the page.
  const [facts, setFacts] = useState<ViewerFacts | null>(null);

  // The utilities menu is admin-only (the same /api/auth/me flag both headers read). A failed
  // profile read is declared, never swallowed: no menu, and the failure printed under the bar.
  useEffect(() => {
    let live = true;
    (async () => {
      const me = await readJson<MeAnswer>('/api/auth/me');
      if (!live) return;
      if (me.status !== 'ok') { if (me.status === 'failed') setProfileError(me.message); return; }
      setIsAdmin(Boolean(me.data.user.isAdmin));
      const base = { isAdmin: me.data.user.isAdmin === true, entitledKeys: me.data.user.entitledCategories ?? [] };
      setFacts(base);
    })();
    return () => { live = false; };
  }, []);

  const handleSignOut = async () => {
    document.cookie = 'userEmail=; path=/; max-age=0';
    if (session) {
      await signOut({ callbackUrl: '/' });
    } else {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/');
    }
  };

  return (
    <div className="min-h-screen bg-bg-terminal flex flex-col">
      <ShellBar userLabel={viewer.split('@')[0]} isAdmin={isAdmin} onSignOut={handleSignOut} />
      {/* SELL-02: a purchase lands here (checkout-entitlement success_url) — the unlock banner reads ?unlocked=. */}
      <CheckoutResultBanner />
      <div className="flex flex-1 flex-col sm:flex-row">
      <Rail entitledKeys={facts?.entitledKeys} isAdmin={isAdmin} />
      <main className="max-w-7xl mx-auto w-full min-w-0 px-4 lg:px-8 py-6 sm:py-8">
        {profileError && (
          <p role="alert" className="mb-4 font-mono text-[10px] text-rose-700">Profile read failed — {profileError}. Utilities hidden.</p>
        )}
        {/* MONTHCARDS-01 (Alex, 2026-12-10): THE MONTH — one card per book, Personal then Business, budget against the
            books: the Budget report's own figures through Budget's one read (home/HomeMonthCards.tsx, the leaf
            src/lib/home/monthCards.ts). It reads ?date= by the day card's own expression, so the boundary stays for
            useSearchParams. The shell's own component: no registry row. HOME-CLEAR-01 (Alex, 2026-12-10): first and
            alone on the page — the home month law pins this mount: once, in its boundary, the only component in this
            main (before the four answers, Net worth, the day card, the two tables and the sheet until then). */}
        <div className="mb-6 sm:mb-8" data-home-month-cards-mount>
          <Suspense>
            <HomeMonthCards />
          </Suspense>
        </div>
      </main>
      </div>
    </div>
  );
}
