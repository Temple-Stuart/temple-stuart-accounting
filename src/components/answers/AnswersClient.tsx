'use client';

/**
 * STATEMENTS-02 (Alex, 2026-12-20) — /home is the shell's page holding EACH BOOK'S THREE
 * STATEMENTS under the one Dates bar (DATES-01, Alex, 2026-12-20 — home/HomeDatesBar.tsx):
 * for each Business book its P&L, its cash flow and its balance sheet; then yours (then
 * ONE TRUTH, the page's checks of itself, until TRUTHOFF-01, 2026-12-21) — all in one component, home/HomeStatements.tsx,
 * which holds the page's reads. Until then: PERSONAL — Homebase next to Travel
 * (home/HomeCompareCards.tsx, COMPARE-01, Alex, 2026-12-11 — its files kept, unmounted;
 * your P&L's two Life sections hold it now), the Business book's PROFIT AND LOSS
 * (home/HomeStatementCard.tsx, STATEMENTS-01, Alex, 2026-12-20; THE MONTH, the Business
 * month card, home/HomeMonthCards.tsx, until then), the BALANCE SHEETS and ONE TRUTH
 * (home/HomeBalanceSheets.tsx, home/HomeChecks.tsx, WORTH-01, Alex, 2026-12-20), each
 * mounted here with its own reads. What the page holds: the one shell (ShellBar, its
 * menu holding the family reads, + THE RAIL — Home its first entry, then each family's
 * tools), the checkout banner, the profile alert, then the dates bar (first in the main
 * since DATES-01) and the statements (since STATEMENTS-02), then — for the owner alone — the blog box, where a stop's
 * reel series is kept (REELS-01, Alex, 2026-12-22: home/HomeBlog.tsx) — each once, each in its
 * Suspense boundary, nothing else
 * in the main. HOME-CLEAR-01 (Alex, 2026-12-10) left the month cards alone here (THE
 * ANSWERS, Net worth, the Day card, the two tables and THE SHEET left then; the
 * rail drew the family reads until COMPARE-01). The sections that left keep their
 * own files, unmounted: the answers' leaf and routes (src/lib/answers.ts), the day
 * card (day/DayCard.tsx), the DAY table (home/HomeLedger.tsx), the MONTH table
 * (home/HomeMonth.tsx) and the sheet (shell/TheSheet.tsx).
 *
 * DASH-01 (Alex, 2026-12-27) — THE PAGE IS NAMED DASHBOARD, AND IT IS WIDER: the rail's
 * first row prints the name (src/lib/home/homeName.ts HOME_NAME; Home until then), the
 * address /home as it was; the main is 1,440px wide at most (max-w-[1440px] — max-w-7xl,
 * 1,280px, until then). Each book's three statements stand in ONE card now, one at a
 * time behind three buttons (home/HomeStatements.tsx) — three cards in two columns under
 * a chip, until then. The main's three mounts and their boundaries are as they were.
 *
 * DASH-03 (Alex, 2026-12-27) — THE PAGE OPENS WITH ITS BANNER: between the checkout banner
 * and the row of the rail and the main, a band the whole window's width
 * (home/HomeBanner.tsx) — the page's name, and under it the days the page reads and the
 * books' currency. It stands OUTSIDE the main, whose three mounts are as they were, in a
 * boundary of its own (it reads the address). The dates bar's picks are one list
 * (home/HomeDatesBar.tsx); its mount did not change.
 *
 * FRAME-01 (Alex, 2026-12-29) — THE PAGE STANDS IN THE FRAME, AND THE DATES STAND IN ITS BAND.
 * The shell over the page is the signed-in frame (shell/frame.css): the side menu, the bar of
 * a phone, the account in a panel. The dates bar left the main: it is one button in the
 * band the banner draws (home/HomeBanner.tsx, home/HomeDatesBar.tsx), in a boundary of its
 * own inside the banner's, so the main holds two — the statements, then the owner's blog
 * box, their mounts as they were. The bar and the menu name the viewer by the one read the
 * page makes and by nothing until it has answered: the address the page used to be handed
 * from the signed cookie left with its prop (src/app/home/page.tsx).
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
// DATES-01 (Alex, 2026-12-20): ONE DATES BAR, first on /home — a From box, the word between, a To box, the days words and the four picks; the statements read its one pair (STATEMENTS-02, Alex, 2026-12-20; both Personal cards until then). FRAME-01 (Alex, 2026-12-29): one button in the banner's band now, its picks and its boxes in a panel.
import HomeDatesBar from '@/components/home/HomeDatesBar';
// STATEMENTS-02 (Alex, 2026-12-20): EACH BOOK'S THREE STATEMENTS under the Dates bar — every Business book's P&L, cash flow and balance sheet, then yours (then One truth, until TRUTHOFF-01, 2026-12-21): one component holding the page's reads. The compare cards (COMPARE-01, Alex, 2026-12-11: PERSONAL — Homebase next to Travel) were imported on this line until then; their files stay, unmounted.
import HomeStatements from '@/components/home/HomeStatements';
// STATEMENTS-02 (Alex, 2026-12-20): the statement card (STATEMENTS-01; the month cards, MONTHCARDS-01, before it), the balance sheets and the checks (WORTH-01) were imported on these lines, each mounted in its own boundary with its own reads — pure views now, drawn by HomeStatements (the checks until TRUTHOFF-01, 2026-12-21: their file left with One truth).
// REELS-01 (Alex, 2026-12-22): THE BOX WHERE THE OWNER KEEPS A STOP'S REEL SERIES — third and last on /home, for the owner alone (its words src/lib/home/homeBlog.ts).
import HomeBlog from '@/components/home/HomeBlog';
// DASH-03 (Alex, 2026-12-27): THE DASHBOARD'S BANNER — the page's name, the days it reads and the books' currency, on a band above the rail and the main (the words src/lib/home/homeBanner.ts).
import HomeBanner from '@/components/home/HomeBanner';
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

interface MeAnswer { user: { id: string; name: string; isAdmin?: boolean; entitledCategories?: string[] } }
/** The viewer's facts — the server's admin verdict, the entitlement keys and, since FRAME-01 (2026-12-29), the name, from /api/auth/me alone. */
interface ViewerFacts { isAdmin: boolean; entitledKeys: readonly string[]; name: string }

export default function AnswersClient() {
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
      const base = { isAdmin: me.data.user.isAdmin === true, entitledKeys: me.data.user.entitledCategories ?? [], name: me.data.user.name };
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
    <div className="fr min-h-screen flex flex-col">
      <ShellBar userLabel={facts === null ? '' : facts.name} isAdmin={isAdmin} onSignOut={handleSignOut} signOutError={signOutError} />
      {/* SELL-02: a purchase lands here (checkout-entitlement success_url) — the unlock banner reads ?unlocked=. */}
      <CheckoutResultBanner />
      {/* DASH-03 (Alex, 2026-12-27): THE DASHBOARD'S BANNER — a band the whole window's width, above the rail and the main:
          the page's name in the serif and, in gold, the days the page reads and the books' currency, the public hero's
          picture at its right (home/HomeBanner.tsx, the leaf src/lib/home/homeBanner.ts). It reads ?from= and ?to= from the
          URL, so it sits in a boundary for useSearchParams, and it writes nothing. It stands outside the main: the home
          month law lets the main hold its three and no other. The shell's own component: no registry row. */}
      {/* DATES-01 (Alex, 2026-12-20): ONE DATES BAR — a From box, the word between, a To box, the days words and the four picks
          (home/HomeDatesBar.tsx, the leaf src/lib/home/homeDates.ts). The statements read its one pair (STATEMENTS-02,
          Alex, 2026-12-20; both Personal cards and the Business statement card until then — STATEMENTS-01; the Business
          month card kept its own ?date= until that). It reads ?from= and ?to= from the URL, so it sits in a boundary
          for useSearchParams. The shell's own component: no registry row. First on the page. */}
      {/* FRAME-01 (Alex, 2026-12-29): the band is the frame's, over the page beside the side menu, with no picture in it; and the
          dates bar is what it is handed — one button at the band's right, in a boundary of its own inside the banner's. It
          stood first in the main until then, in a wrapper that left with it. It is still mounted once and still the first
          thing the page offers, before the main. */}
      <Suspense>
        <HomeBanner>
          <Suspense>
            <HomeDatesBar />
          </Suspense>
        </HomeBanner>
      </Suspense>
      <div className="flex flex-1 flex-col sm:flex-row">
      <Rail entitledKeys={facts?.entitledKeys} isAdmin={isAdmin} />
      <main className="fr-page">
        {profileError && (
          <p role="alert" className="mb-4 font-mono text-[10px] text-rose-700">Profile read failed — {profileError}. Utilities hidden.</p>
        )}
        {/* STATEMENTS-02 (Alex, 2026-12-20): EACH BOOK'S THREE STATEMENTS (TRUTHOFF-01, 2026-12-21: "AND ONE TRUTH" until
            then) — for each Business book its chip, its P&L and its cash flow beside its balance sheet; then the Personal
            section — your P&L beside your cash flow and your balance sheet, the last (then One truth, until TRUTHOFF-01)
            (home/HomeStatements.tsx, the leaves src/lib/home/homeStatements.ts and src/lib/home/balanceSheetCard.ts).
            It holds the page's three reads — the Time tab's, the books over the span,
            the balance sheets — and reads the bar's pair from the URL, so it sits in a boundary for useSearchParams. The
            shell's own component: no registry row. Second (and last until REELS-01, 2026-12-22) — the home month law pins the mounts: each once, each
            in its boundary, the only components in this main, in this order. Until then four stood here, each in its own
            boundary with its own reads: the compare cards (COMPARE-01, Alex, 2026-12-11 — PERSONAL, Homebase next to
            Travel; their files kept, unmounted), the statement card (STATEMENTS-01, Alex, 2026-12-20 — the Business book's
            profit and loss, in the month cards' place: MONTHCARDS-01, Alex, 2026-12-10), the balance sheets and the
            checks (WORTH-01, Alex, 2026-12-20) — pure views now, drawn by the one component. TRUTHOFF-01 (2026-12-21): the
            checks no longer — they left the page with One truth, their file deleted. DASH-01 (Alex, 2026-12-27): a book's
            section is its name beside a rule, then ONE card of three buttons — the income statement, the balance sheet, the
            cash flow — one statement at a time, the card's whole width (its chip, then three cards in two columns, until
            then). This mount, its wrapper and its boundary did not change. */}
        <div className="mb-6 sm:mb-8" data-home-statements-mount>
          <Suspense>
            <HomeStatements />
          </Suspense>
        </div>
        {/* REELS-01 (Alex, 2026-12-22): THE BOX WHERE THE OWNER KEEPS A STOP'S REEL SERIES — a select of the owner's live stops,
            a box holding the picked stop's series (line N is Day N), Save, and the saved days as links (home/HomeBlog.tsx;
            the rules src/lib/stopReels.ts, the route /api/operations/stop-reels). Third and last, and for the owner alone:
            isAdmin, the profile read's verdict (src/lib/admin.ts isAdminUser — the route's own gate answers anyone else a
            404). It reads nothing of the URL; it stands in its own Suspense boundary all the same — the home month law pins
            the three: each once, each in its boundary, the third for the owner alone. The shell's own component: no
            registry row. */}
        {isAdmin && (
          <div className="mb-6 sm:mb-8" data-home-blog-mount>
            <Suspense>
              <HomeBlog />
            </Suspense>
          </div>
        )}
      </main>
      </div>
    </div>
  );
}
