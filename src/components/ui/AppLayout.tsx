'use client';

/**
 * AppLayout — THE ONE WRAPPER OF A SIGNED-IN PAGE, AND SINCE FRAME-01 (Alex, 2026-12-29) THE FRAME ROUND IT. What it draws: the
 * bar of a phone and the account's box and panel (ShellBar.tsx), the side menu (src/components/shell/Rail.tsx), and in the
 * column beside it the band that says the page's name (src/components/shell/PageBand.tsx), then the context bars and the page.
 * The root wears the frame's class (src/components/shell/frame.css), under which the names every tab draws its colours from
 * say the design's.
 *
 * THE BAND'S WORDS are not the page's to type: they are read from the address — or, on the cockpit, from the section the page
 * says is open — by the rule the side menu marks its rows with (Rail.tsx activeToolOf, src/lib/shellFrame.ts bandOf). A page
 * with no name there has no band.
 *
 * WHILE THE VIEWER IS BEING CHECKED THE FRAME STANDS ALREADY, so walking from page to page does not blink. What is drawn then
 * is the registry's and the page's own and nothing of the viewer's: a bar that names nobody, a menu that says nothing is
 * locked, the band, and a word that it is loading where the page goes. Nobody is sent away until the asking is done; a visitor
 * who turns out not to be signed in is then drawn nothing and sent to the front door, as before. (An empty window with that
 * word alone in it stood here until this step.) A page that is itself still asking who the viewer is says so, `pending`.
 */
import { useRouter, usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { useEffect, useState } from 'react';
import ShellBar from '@/components/ui/ShellBar';
// ACCOUNTS-01: the rail is on every signed-in page. AppLayout is where most rooms
// mount their shell, so mounting it here gives them all the same navigation — its
// open/collapsed state lives above the pages (RailState), so walking does not reset it.
import Rail, { activeToolOf } from '@/components/shell/Rail';
import PageBand from '@/components/shell/PageBand';
import { signOutFlow } from '@/lib/auth/signOutFlow';
import { bandOf } from '@/lib/shellFrame';

export interface LedgerMetrics {
  balance: number;
  expYtd: number;
  revYtd: number;
  net: number;
  bizExpYtd: number;
  persExpYtd: number;
  bizPercent: number;
  committed: number;
  total: number;
  donePercent: number;
  currentMonth: number;
  priorMonth: number;
  momChange: number;
  deductible: number;
}

export interface EngineMetrics {
  totalEstimatedTax: number;
  quarterlyDue: number;
  effectiveRate: number;
  totalDeductions: number;
  selfEmploymentTax: number;
  federalIncomeTax: number;
  stateTax: number;
  safeHarborPercent: number;
  remainingDue: number;
  brackets?: { rate: number; taxableInRange: number; tax: number }[];
}

export interface AppLayoutProps {
  children: React.ReactNode;
  ledgerMetrics?: LedgerMetrics | null;
  engineMetrics?: EngineMetrics | null;
  onOpenTaxSettings?: () => void;
  bookkeepingBar?: React.ReactNode;
  /**
   * SHELL-02: the reading-column shape ShellFrame used to give /accounts and
   * /step/<slug> — a narrower centred main with page padding. The rooms that
   * carry their own full-bleed chrome (the cockpit tabs, Books, Travel) leave it
   * off and keep the wide 1800px main. This is the ONE thing AppLayout lacked
   * that ShellFrame had, so it was added here rather than keeping two wrappers.
   * FRAME-01 (Alex, 2026-12-29): this main wears the frame's page class, its width
   * and its gutters the stylesheet's (max-w-7xl and paddings of its own until then).
   */
  page?: boolean;
  /**
   * TIMEWIDE-01 (Alex, 2026-11-24): a `page` that takes the window's width — the
   * page's own gutter and padding, and no cap. Read only together with `page`;
   * without it this prop does nothing. A `page` main stops at max-w-7xl (1,216 px
   * of content from lg), and the time sheet's table is wider than that at its
   * narrowest (96rem), so /time passes it. CAL-FILL (Alex, 2026-12-04): /calendar passes it too, its grid filling the window from the rail to the edge — /time and /calendar pass it, and no other page does (/time alone until then). COALEVELS-01 (2026-11-27): the wide page's padding is its OWN — px-3 py-2, so the sheet starts right under the bar; the page's (px-4 lg:px-8 py-6 sm:py-8) until then.
   */
  wide?: boolean;
  /**
   * SHELL-02: does the CHILD bring its own rail? The cockpit does — ModuleLauncher
   * mounts the rail in SELECT mode (:589), where a step switches tab in place
   * instead of navigating. One shell, one rail: when the child has one, this
   * wrapper does not add a second.
   */
  rail?: boolean;
  /**
   * FRAME-01 (Alex, 2026-12-29): the cockpit's open section, once the cockpit has said it.
   * The band is named by that section's tool then, since one address can open several.
   */
  section?: string;
  /** FRAME-01 (Alex, 2026-12-29): said by a page that is still asking who the viewer is — the frame waits with it. */
  pending?: boolean;
}

interface CookieUser {
  email: string;
  name: string;
  /** /api/auth/me → isAdmin (src/lib/admin.ts, ADMIN_USER_ID in the env); gates the utilities menu. */
  isAdmin?: boolean;
  /** /api/auth/me → entitledCategories; the rail's lock chip reads these (no second request). */
  entitledCategories?: string[];
}

// FD-4: routes that RENDER for guests despite mounting AppLayout. EMPTY since
// PR-PRICE-3: '/pricing' (the only entry) no longer mounts AppLayout — it
// renders THE OFFER under LandingHeader/LandingFooter (SELL-02), and the deck's
// buy flow (GuestLanding onBuyModule / the ?module= door) owns the guest
// resume PricingClient used to. The mechanism stays for the next
// guest-renderable AppLayout consumer.
const GUEST_OK_PATHS: string[] = [];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtDollars(cents: number | undefined): string {
  if (cents == null) return '\u2014';
  const dollars = Math.abs(cents) / 100;
  return '$' + dollars.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function fmtPct(n: number | undefined): string {
  if (n == null) return '\u2014';
  return n.toFixed(1) + '%';
}

function fmtMom(n: number | undefined): string {
  if (n == null || n === 0) return '\u2014';
  const prefix = n < 0 ? '\u25BC' : '\u25B2';
  return prefix + Math.abs(n) + '%';
}

/** What stands in the page's place while the viewer is being checked: a turning ring and the word for it (FRAME-01, 2026-12-29: alone on an empty window until then). */
function Waiting() {
  return (
    <div role="status" className="flex flex-1 items-center justify-center gap-3 p-8" data-shell-waiting>
      <div className="w-5 h-5 border-2 border-brand-purple border-t-transparent rounded-full animate-spin" />
      <span className="text-text-muted font-mono text-terminal-base">Loading...</span>
    </div>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function AppLayout({ children, ledgerMetrics, engineMetrics, onOpenTaxSettings, bookkeepingBar, page = false, wide = false, rail = true, section, pending = false }: AppLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [cookieUser, setCookieUser] = useState<CookieUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  // SHELL-02: ShellFrame DECLARED a failed profile read under the bar; AppLayout
  // swallowed it in a bare catch. Folding the two wrappers keeps the louder
  // behaviour — a viewer whose profile could not be read is told, and the
  // utilities menu is hidden rather than guessed at.
  const [profileError, setProfileError] = useState<string | null>(null);
  // AUTH-03 (2026-12-20): the words beside the sign-out button when the server could not sign out.
  const [signOutError, setSignOutError] = useState<string | null>(null);

  // ─── Auth ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    const checkCookieAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.user) setCookieUser(data.user);
        } else if (res.status !== 401) {
          // 401 is "not signed in" — the guard below handles it. Anything else
          // is a failure the viewer is told about, never swallowed.
          setProfileError(`HTTP ${res.status}`);
        }
      } catch (e) {
        setProfileError(`network — ${e instanceof Error ? e.message : String(e)}`);
      } finally {
        setCheckingAuth(false);
      }
    };
    checkCookieAuth();
  }, []);

  // FRAME-01 (2026-12-29): while anyone is still asking who the viewer is, nobody is sent away and nothing of theirs is said.
  const waiting = pending || status === 'loading' || checkingAuth;
  const isAuthenticated = session?.user || cookieUser;
  const currentUser = waiting ? null : session?.user || cookieUser;
  // FD-4: same match shape as the middleware allowlist (middleware.ts:115).
  const guestOk = GUEST_OK_PATHS.some(p => pathname === p || pathname?.startsWith(p + '/'));

  useEffect(() => {
    if (!waiting && !isAuthenticated && !guestOk) {
      router.push('/');
    }
  }, [waiting, isAuthenticated, guestOk, router]);

  // ─── Auth Guards ───────────────────────────────────────────────────────────

  if (!waiting && !isAuthenticated && !guestOk) {
    return null;
  }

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

  // ─── Active State Detection ────────────────────────────────────────────────

  const userLabel = currentUser?.name || currentUser?.email?.split('@')[0] || '';
  // FRAME-01 (2026-12-29): the band over the page — by the section the cockpit says is open, else by the address.
  const band = bandOf(activeToolOf(pathname, section), pathname);

  // ─── Render ────────────────────────────────────────────────────────────────
  // NAV-01b: ONE shell — the slim ShellBar (brand → the map, utilities, sign out)
  // replaces the Sidebar; the prop-driven context bars (Travel search, bookkeeping,
  // ledger, engine) stay at the top of the content column — page {children} unchanged.
  // FRAME-01 (2026-12-29): the band stands over those bars; while the viewer is being checked the side menu is drawn even
  // where the page brings its own, since the page is not drawn yet to bring it.

  return (
    <div className="fr min-h-screen flex flex-col">
      <ShellBar
        userLabel={userLabel}
        isAdmin={Boolean((currentUser as { isAdmin?: boolean } | null | undefined)?.isAdmin)}
        onSignOut={handleSignOut}
        signOutError={signOutError}
      />

      <div className="flex flex-1 min-w-0 flex-col sm:flex-row">
      {(rail || waiting) && (
        <Rail
          entitledKeys={(currentUser as CookieUser | null | undefined)?.entitledCategories}
          isAdmin={Boolean((currentUser as { isAdmin?: boolean } | null | undefined)?.isAdmin)}
        />
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        {band && <PageBand title={band.title} line={band.line} />}
        {waiting ? <Waiting /> : <>
        {/* ROW 3 — Bookkeeping Cockpit Bar (same pattern as Travel) */}
        {bookkeepingBar && (
          <div className="bg-brand-purple border-t border-white/[.06]">
            <div className="max-w-[1600px] mx-auto px-4 lg:px-6 py-4">
              {bookkeepingBar}
            </div>
          </div>
        )}

        {/* Ledger Metrics Bar */}
        {ledgerMetrics && (
          <div className="bg-bg-row border-b border-border">
            <div className="max-w-[1800px] mx-auto flex items-center px-6 py-2 text-xs">
              <span className="text-text-faint uppercase tracking-wider text-[10px] font-medium mr-3">Ledger</span>

              <span className="text-text-muted mr-1">BAL</span>
              <span className={`font-semibold ${ledgerMetrics.balance >= 0 ? 'text-brand-green' : 'text-brand-red'}`}>{fmtDollars(ledgerMetrics.balance)}</span>
              <span className="mx-2 w-px h-3 bg-border" />

              <span className="text-text-muted mr-1">EXP</span>
              <span className="text-brand-red font-medium">{fmtDollars(ledgerMetrics.expYtd)}</span>
              <span className="mx-2 w-px h-3 bg-border" />

              <span className="text-text-muted mr-1">REV</span>
              <span className="text-brand-green font-medium">{fmtDollars(ledgerMetrics.revYtd)}</span>
              <span className="mx-2 w-px h-3 bg-border" />

              <span className="text-text-muted mr-1">NET</span>
              <span className={`font-semibold ${ledgerMetrics.net >= 0 ? 'text-brand-green' : 'text-brand-red'}`}>{fmtDollars(ledgerMetrics.net)}</span>
              <span className="mx-2 w-px h-3 bg-border" />

              <span className="text-text-muted mr-1">BIZ</span>
              <span className="text-brand-purple font-medium">{fmtPct(ledgerMetrics.bizPercent)}</span>
              <span className="mx-2 w-px h-3 bg-border" />

              <span className="text-text-muted mr-1">DONE</span>
              <span className={`font-medium ${ledgerMetrics.donePercent > 80 ? 'text-brand-green' : ledgerMetrics.donePercent < 50 ? 'text-amber-600' : 'text-amber-500'}`}>{fmtPct(ledgerMetrics.donePercent)}</span>
              <span className="mx-2 w-px h-3 bg-border" />

              <span className="text-text-muted mr-1">{'\u0394'}</span>
              <span className={`font-medium ${ledgerMetrics.momChange <= 0 ? 'text-brand-green' : 'text-brand-red'}`}>{fmtMom(ledgerMetrics.momChange)}</span>
            </div>
          </div>
        )}

        {/* Engine / Tax Metrics Bar */}
        {engineMetrics && (
          <div className="bg-white border-b border-border">
            <div className="max-w-[1800px] mx-auto flex items-center px-6 py-2 text-xs">
              <span className="text-text-faint uppercase tracking-wider text-[10px] font-medium mr-3">Tax Engine</span>

              <span className="text-text-muted mr-1">EST TAX</span>
              <span className="text-amber-600 font-semibold">{fmtDollars(engineMetrics.totalEstimatedTax)}</span>
              <span className="mx-2 w-px h-3 bg-border" />

              <span className="text-text-muted mr-1">Q DUE</span>
              <span className="text-amber-600 font-medium">{fmtDollars(engineMetrics.quarterlyDue)}</span>
              <span className="mx-2 w-px h-3 bg-border" />

              <span className="text-text-muted mr-1">EFF</span>
              <span className="text-text-secondary font-medium">{fmtPct(engineMetrics.effectiveRate)}</span>
              <span className="mx-2 w-px h-3 bg-border" />

              <span className="text-text-muted mr-1">DEDUCT</span>
              <span className="text-brand-green font-medium">{fmtDollars(engineMetrics.totalDeductions)}</span>
              <span className="mx-2 w-px h-3 bg-border" />

              <span className="text-text-muted mr-1">SAFE</span>
              <span className={`font-medium ${engineMetrics.safeHarborPercent >= 100 ? 'text-brand-green' : 'text-brand-red'}`}>{fmtPct(engineMetrics.safeHarborPercent)}</span>

              {onOpenTaxSettings && (
                <>
                  <span className="mx-2 w-px h-3 bg-border" />
                  <button onClick={onOpenTaxSettings} className="text-text-faint hover:text-text-primary transition-colors" title="Tax Settings">{'\u2699'}</button>
                </>
              )}

              <span className="ml-auto text-text-faint text-[10px] uppercase tracking-wider">Estimate</span>
            </div>
          </div>
        )}

        <main className={page && wide ? 'w-full min-w-0 px-3 py-2' : page ? 'fr-page' : 'max-w-[1800px] mx-auto w-full'}>
          {profileError && (
            <p role="alert" className="mb-4 font-mono text-[10px] text-rose-700">Profile read failed — {profileError}. Utilities hidden.</p>
          )}
          {children}
        </main>
        </>}
      </div>
      </div>
    </div>
  );
}
