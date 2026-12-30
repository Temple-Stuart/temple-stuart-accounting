'use client';

/**
 * NAV-01b → SHELL-02: the ONE menu behind the shell bar. Three parts (COMPARE-01,
 * Alex, 2026-12-11 — two until then):
 *
 *   ACCOUNT — Pricing, Contact, Export my data, Manage subscription. These moved
 *   here when HomeClient's marketing header was deleted (SHELL-02). They render
 *   for EVERY signed-in viewer, not just an admin: the export must reach every
 *   authed user and billing must reach every subscriber (the two rationales the
 *   old header carried verbatim at HomeClient.tsx:57-63 and :171-179). Putting
 *   them behind the admin gate would have hidden billing from every customer.
 *
 *   THE READS — the registry's family reads (src/lib/toolRegistry.ts FAMILY_READS:
 *   every family's, in the registry's order, never retyped): the pages that read
 *   across a family and belong to no single tool. They render for EVERY signed-in
 *   viewer, after Manage subscription and never inside the owner part: this menu
 *   is their door (the reachability law counts each as a utilities menu door). The
 *   rail drew them under each family until COMPARE-01. STATEMENTS-02 (2026-12-20): none is left — Income went with INCOME-01, Net worth
 *   with WORTH-01 (its figure your balance sheet on /home, which holds each book's three statements); the part draws what the map holds.
 *
 *   OWNER UTILITIES — src/lib/shellMenu.ts, admin only, as before.
 *
 * A plain <details> so it needs no state and works before hydration. Errors from
 * the two actions render inside the menu — fail-loud, never an alert().
 *
 * DASH-02 (Alex, 2026-12-27) — A CIRCLE OPENS IT. The summary's old word and its caret left: the summary is a
 * circle now, 44px, named Account for a screen reader (src/lib/shellBar.ts ACCOUNT_MENU_NAME), holding the letters it
 * is handed and nothing else — handed none, it is drawn empty. The fold pushes itself to the right end of the bar's row.
 * The list keeps its class and its three parts, between two new ends, each drawn only when it is handed:
 *   · first, the viewer's label — the one the bar was given, which is the circle's tooltip too;
 *   · last, under a rule, whatever the bar hands down as children. The bar hands its sign-out, and the words of a
 *     failed one over it; this file types no sign-out of its own (the shell law keeps that to ShellBar.tsx) and
 *     imports no icon.
 * The three new props are optional, so the menu drawn alone is the list it was.
 *
 * FRAME-01 (Alex, 2026-12-29) — THE INSIDE OF THE ACCOUNT PANEL. The fold, its circle and the heading over the first part left
 * this file: the bar opens a panel of the frame's (ShellBar.tsx, src/components/shell/FrameDialog.tsx) and draws this list in
 * it, under the panel's own title, so there is nothing here to open or shut. First, when it is handed one, the viewer's label
 * with the letters before it; then one list, its three parts in the order they had — the account, the reads, the owner's
 * pages — and last what it is handed, the bar's sign-out. Each row wears the frame's row, a failure the frame's failure. One
 * more optional prop, onNavigate, is called by every link to a page of the app, so the bar can shut its panel behind it.
 */
import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { OWNER_UTILITIES } from '@/lib/shellMenu';
import { FAMILIES, FAMILY_READS } from '@/lib/toolRegistry';
import { useExportDownload } from '@/lib/useExportDownload';

/** A row of the list, and the words of an action that failed under its row (FRAME-01, 2026-12-29: the frame's, src/components/shell/frame.css). */
const ROW = 'fr-list__row';
const FAILED = 'fr-list__failed';

export default function UtilitiesMenu({ isAdmin = false, initials = '', who = '', onNavigate, children }: { isAdmin?: boolean; initials?: string; who?: string; onNavigate?: () => void; children?: ReactNode }) {
  // EXPORT-1b: the same hook the old header used — one copy of the behaviour.
  const { busy: exportBusy, error: exportError, run: runExport } = useExportDownload();
  // PR-PRICE-3: the Stripe billing portal, moved from the deleted header verbatim.
  const [manageBusy, setManageBusy] = useState(false);
  const [manageError, setManageError] = useState('');
  const openBillingPortal = async () => {
    setManageError('');
    setManageBusy(true);
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || 'Could not open the billing portal');
      window.location.href = data.url;
    } catch (err) {
      setManageError(err instanceof Error ? err.message : 'Could not open the billing portal');
      setManageBusy(false);
    }
  };

  return (
    <div data-utilities-menu>
      {who !== '' && (
        <p className="fr-who" data-account-who>
          <span className="fr-avatar" aria-hidden="true">{initials}</span>
          <span>{who}</span>
        </p>
      )}
      <ul>
        <li>
          <Link href="/how-pricing-works" onClick={onNavigate} className={ROW}>Pricing</Link>
        </li>
        <li>
          <a href="mailto:astuart@templestuart.com" className={ROW}>Contact</a>
        </li>
        <li>
          <button
            type="button" onClick={runExport} disabled={exportBusy} className={ROW}
            title="Download every financial + travel table you own — one CSV per table, zipped. Never paywalled."
          >
            {exportBusy ? 'Preparing export…' : 'Export my data'}
          </button>
          {exportError && (
            <p role="alert" className={FAILED}>{exportError}</p>
          )}
        </li>
        <li>
          <button
            type="button" onClick={openBillingPortal} disabled={manageBusy} className={ROW}
            title="Open the Stripe billing portal — view, update, or cancel your subscriptions."
          >
            {manageBusy ? 'Opening portal…' : 'Manage subscription'}
          </button>
          {manageError && (
            <p role="alert" className={FAILED}>{manageError}</p>
          )}
        </li>
        {/* COMPARE-01 (Alex, 2026-12-11): THE READS — every family's, from the registry, for every signed-in viewer; never inside the owner part below. */}
        {FAMILIES.flatMap((family) => FAMILY_READS[family] ?? []).map((read) => {
          // A family read is an href by the registry's own law (registryLaw: FAMILY_READS entries are routes).
          const href = read.href as string;
          return (
            <li key={href}>
              <Link href={href} onClick={onNavigate} className={ROW} data-menu-read={href}>{read.label}</Link>
            </li>
          );
        })}
        {isAdmin && (
          <>
            <li className="fr-list__name">Owner</li>
            {OWNER_UTILITIES.map((u) => (
              <li key={u.href}>
                <Link href={u.href} onClick={onNavigate} title={u.why} className={ROW}>{u.label}</Link>
              </li>
            ))}
          </>
        )}
        {children !== undefined && <li data-account-foot>{children}</li>}
      </ul>
    </div>
  );
}
