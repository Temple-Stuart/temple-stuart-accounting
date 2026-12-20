'use client';

/**
 * COMPARE-01 (Alex, 2026-12-11) — /home is the shell's page holding PERSONAL —
 * Homebase next to Travel (home/HomeCompareCards.tsx, the Time sheet's own figures):
 * both cards read the one Dates bar at the top of Home (DATES-01, Alex, 2026-12-20 —
 * home/HomeDatesBar.tsx; each over its own dates until then) — and, under it, the
 * Business book's PROFIT AND LOSS over the same dates (STATEMENTS-01, Alex, 2026-12-20 —
 * home/HomeStatementCard.tsx; THE MONTH, the Business month card on its own ?date=,
 * home/HomeMonthCards.tsx, until then) — and, under it, the BALANCE SHEETS from the books
 * and ONE TRUTH, the page's checks of itself (WORTH-01, Alex, 2026-12-20 —
 * home/HomeBalanceSheets.tsx, home/HomeChecks.tsx). What the page holds: the one shell
 * (ShellBar, its menu holding the family reads, + THE RAIL — Home its first entry, then
 * each family's tools), the checkout banner, the profile alert, then the dates bar (first
 * in the main since DATES-01), the compare cards, the statement card (the month cards
 * until STATEMENTS-01), the balance sheets and the checks (since WORTH-01) — each once,
 * each in its Suspense boundary, nothing else
 * in the main. HOME-CLEAR-01 (Alex, 2026-12-10) left the month cards alone here (THE
 * ANSWERS, Net worth, the Day card, the two tables and THE SHEET left then; the
 * rail drew the family reads until COMPARE-01). The sections that left keep their
 * own files, unmounted: the answers' leaf and routes (src/lib/answers.ts), the day
 * card (day/DayCard.tsx), the DAY table (home/HomeLedger.tsx), the MONTH table
 * (home/HomeMonth.tsx) and the sheet (shell/TheSheet.tsx).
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
import { signOutFlow } from '@/lib/auth/signOutFlow';
// DATES-01 (Alex, 2026-12-20): ONE DATES BAR, first on /home — a From box, the word between, a To box, the days words and the four picks; both Personal cards read its one pair.
import HomeDatesBar from '@/components/home/HomeDatesBar';
// COMPARE-01 (Alex, 2026-12-11): PERSONAL at the top of /home — Homebase next to Travel, the Time sheet's own figures. DATES-01 (Alex, 2026-12-20): both cards read the one Dates bar at the top of Home (each over its own dates until then).
import HomeCompareCards from '@/components/home/HomeCompareCards';
// STATEMENTS-01 (Alex, 2026-12-20): BUSINESS under the compare cards — the Business book's profit and loss over the one Dates bar's dates, in the month cards' place (MONTHCARDS-01, Alex, 2026-12-10: THE MONTH, the Budget report's own figures; HOME-CLEAR-01: alone on the page; COMPARE-01, Alex, 2026-12-11: under the compare cards, the Business card alone — until then).
import HomeStatementCard from '@/components/home/HomeStatementCard';
// WORTH-01 (Alex, 2026-12-20): THE BALANCE SHEETS under the statement card — the LLC's and the owner's, from the books, through two days of the one Dates bar — then ONE TRUTH, the page's checks of itself.
import HomeBalanceSheets from '@/components/home/HomeBalanceSheets';
import HomeChecks from '@/components/home/HomeChecks';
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
  // AUTH-03 (2026-12-20): the words beside the sign-out button when the server could not sign out.
  const [signOutError, setSignOutError] = useState<string | null>(null);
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

  // AUTH-03 (2026-12-20): sign-out clears the cookie on the server first (src/lib/auth/signOutFlow.ts) — the logout POST,
  // then next-auth's signOut or home. A failed POST stops there: said in the console and beside the button, which stays pressable.
  const handleSignOut = async () => {
    const outcome = await signOutFlow({
      logout: () => fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }),
      signOut,
      goHome: () => router.push('/'),
      hasSession: Boolean(session),
    });
    if ('failed' in outcome) {
      console.error('Sign-out failed —', outcome.failed);
      setSignOutError("Couldn't sign out. Try again.");
    }
  };

  return (
    <div className="min-h-screen bg-bg-terminal flex flex-col">
      <ShellBar userLabel={viewer.split('@')[0]} isAdmin={isAdmin} onSignOut={handleSignOut} signOutError={signOutError} />
      {/* SELL-02: a purchase lands here (checkout-entitlement success_url) — the unlock banner reads ?unlocked=. */}
      <CheckoutResultBanner />
      <div className="flex flex-1 flex-col sm:flex-row">
      <Rail entitledKeys={facts?.entitledKeys} isAdmin={isAdmin} />
      <main className="max-w-7xl mx-auto w-full min-w-0 px-4 lg:px-8 py-6 sm:py-8">
        {profileError && (
          <p role="alert" className="mb-4 font-mono text-[10px] text-rose-700">Profile read failed — {profileError}. Utilities hidden.</p>
        )}
        {/* DATES-01 (Alex, 2026-12-20): ONE DATES BAR — a From box, the word between, a To box, the days words and the four picks
            (home/HomeDatesBar.tsx, the leaf src/lib/home/homeDates.ts). Both Personal cards and the Business statement
            card read its one pair (STATEMENTS-01, Alex, 2026-12-20; the Business month card kept its own ?date= until
            then). It reads ?from= and ?to= from the URL, so it sits in a boundary
            for useSearchParams. The shell's own component: no registry row. First on the page. */}
        <div className="mb-4 sm:mb-6" data-home-dates-mount>
          <Suspense>
            <HomeDatesBar />
          </Suspense>
        </div>
        {/* COMPARE-01 (Alex, 2026-12-11): PERSONAL — Homebase next to Travel, the Fixed rows on both: the Time sheet's
            own figures through the Time tab's one read (home/HomeCompareCards.tsx, the leaf src/lib/home/compareCards.ts).
            DATES-01 (Alex, 2026-12-20): both cards read the one Dates bar at the top of Home — the pair it reads from the
            URL, so it sits in a boundary for useSearchParams; each card over its own dates, from four params of its own,
            and first on the page until then. The shell's own component: no registry row. */}
        <div className="mb-6 sm:mb-8" data-home-compare-cards-mount>
          <Suspense>
            <HomeCompareCards />
          </Suspense>
        </div>
        {/* STATEMENTS-01 (Alex, 2026-12-20): BUSINESS — the Business book's profit and loss over the one Dates bar's
            dates: Budget from the Time tab's own read, Actual from the books' income statement (home/HomeStatementCard.tsx,
            the leaf src/lib/home/statementCard.ts). It reads the bar's pair from the URL, so it sits in a boundary for
            useSearchParams. The shell's own component: no registry row. It takes the month cards' place, third, under
            the compare cards — the home month law pins the mounts: each once, each in its boundary, the only components
            in this main, in this order. Until then THE MONTH stood here (MONTHCARDS-01, Alex, 2026-12-10 — the Budget
            report's own figures through Budget's one read, home/HomeMonthCards.tsx, on its own ?date=; HOME-CLEAR-01,
            2026-12-10: the month cards alone, Personal then Business; COMPARE-01, Alex, 2026-12-11: the Business card
            alone, under the compare cards; DATES-01, Alex, 2026-12-20: the dates bar, then the compare cards, then the
            month cards). */}
        <div className="mb-6 sm:mb-8" data-home-statement-card-mount>
          <Suspense>
            <HomeStatementCard />
          </Suspense>
        </div>
        {/* WORTH-01 (Alex, 2026-12-20): THE BALANCE SHEETS — the LLC's (one card per Business book) and the owner's (the
            LLC and Trading each one line), from the books, through two days of the one Dates bar — the day before its
            first day, and its last day or today, whichever is earlier (home/HomeBalanceSheets.tsx, the leaf
            src/lib/home/balanceSheetCard.ts). It reads the bar's pair from the URL, so it sits in a boundary for
            useSearchParams. The shell's own component: no registry row. Fourth, under the statement card — the home
            month law pins the mounts: each once, each in its boundary, the only components in this main, in this
            order. */}
        <div className="mb-6 sm:mb-8" data-home-balance-sheets-mount>
          <Suspense>
            <HomeBalanceSheets />
          </Suspense>
        </div>
        {/* WORTH-01 (Alex, 2026-12-20): ONE TRUTH, the page's checks of itself — each tied chart row's books met with its
            bank accounts' saved balances, the bank accounts no book is tied to, the asset and liability accounts under
            zero, and whether each book's sheet balances (home/HomeChecks.tsx, the leaf src/lib/home/balanceSheetCard.ts).
            It reads the bar's pair from the URL, so it sits in a boundary for useSearchParams. The shell's own component:
            no registry row. Fifth and last. */}
        <div className="mb-6 sm:mb-8" data-home-checks-mount>
          <Suspense>
            <HomeChecks />
          </Suspense>
        </div>
      </main>
      </div>
    </div>
  );
}
