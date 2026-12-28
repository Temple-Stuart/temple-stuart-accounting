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
 */
import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ACCOUNT_MENU_NAME } from '@/lib/shellBar';
import { OWNER_UTILITIES } from '@/lib/shellMenu';
import { FAMILIES, FAMILY_READS } from '@/lib/toolRegistry';
import { useExportDownload } from '@/lib/useExportDownload';

const ITEM = 'block w-full rounded px-3 py-2 text-left text-xs text-text-primary hover:bg-bg-row disabled:opacity-60';
const CIRCLE = 'flex h-11 w-11 cursor-pointer select-none list-none items-center justify-center rounded-full border border-[color:var(--ts-dash-line)] bg-[var(--ts-dash-head)] font-[family-name:var(--font-serif)] text-base font-medium leading-none [&::-webkit-details-marker]:hidden';
const WHO = 'truncate px-3 pb-1 pt-2 text-xs text-text-muted';
const FOOT = 'mt-1 border-t border-border pt-1 [&>[role=alert]]:block [&>[role=alert]]:px-3 [&>[role=alert]]:pb-1';

export default function UtilitiesMenu({ isAdmin = false, initials = '', who = '', children }: { isAdmin?: boolean; initials?: string; who?: string; children?: ReactNode }) {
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
    <details className="relative ml-auto self-center" data-utilities-menu>
      <summary className={CIRCLE} aria-label={ACCOUNT_MENU_NAME} title={who === '' ? undefined : who} data-account-circle={initials}>
        {initials}
      </summary>
      <ul className="absolute right-0 z-40 mt-2 w-64 rounded-lg border border-border bg-white p-1 shadow-sm">
        {who !== '' && <li className={WHO} data-account-who>{who}</li>}
        <li className="px-3 pb-1 pt-2 font-mono text-[9px] uppercase tracking-wider text-text-faint">Account</li>
        <li>
          <Link href="/how-pricing-works" className={ITEM}>Pricing</Link>
        </li>
        <li>
          <a href="mailto:astuart@templestuart.com" className={ITEM}>Contact</a>
        </li>
        <li>
          <button
            type="button" onClick={runExport} disabled={exportBusy} className={ITEM}
            title="Download every financial + travel table you own — one CSV per table, zipped. Never paywalled."
          >
            {exportBusy ? 'Preparing export…' : 'Export my data'}
          </button>
          {exportError && (
            <p role="alert" className="px-3 pb-1 text-[10px] text-rose-600">{exportError}</p>
          )}
        </li>
        <li>
          <button
            type="button" onClick={openBillingPortal} disabled={manageBusy} className={ITEM}
            title="Open the Stripe billing portal — view, update, or cancel your subscriptions."
          >
            {manageBusy ? 'Opening portal…' : 'Manage subscription'}
          </button>
          {manageError && (
            <p role="alert" className="px-3 pb-1 text-[10px] text-rose-600">{manageError}</p>
          )}
        </li>
        {/* COMPARE-01 (Alex, 2026-12-11): THE READS — every family's, from the registry, for every signed-in viewer; never inside the owner part below. */}
        {FAMILIES.flatMap((family) => FAMILY_READS[family] ?? []).map((read) => {
          // A family read is an href by the registry's own law (registryLaw: FAMILY_READS entries are routes).
          const href = read.href as string;
          return (
            <li key={href}>
              <Link href={href} className={ITEM} data-menu-read={href}>{read.label}</Link>
            </li>
          );
        })}
        {isAdmin && (
          <>
            <li className="mt-1 border-t border-border px-3 pb-1 pt-2 font-mono text-[9px] uppercase tracking-wider text-text-faint">Owner</li>
            {OWNER_UTILITIES.map((u) => (
              <li key={u.href}>
                <Link href={u.href} title={u.why} className={ITEM}>{u.label}</Link>
              </li>
            ))}
          </>
        )}
        {children !== undefined && <li className={FOOT} data-account-foot>{children}</li>}
      </ul>
    </details>
  );
}
