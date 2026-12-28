'use client';

/**
 * NAV-01b: the slim top bar of the AppLayout shell — the Sidebar's replacement.
 * ONE map: the brand link returns to the cockpit (the family navigation), the
 * utilities menu is the door to the owner pages, and sign-out stays. No second
 * set of module links: the families are the navigation (NAV-01a).
 *
 * DASH-02 (Alex, 2026-12-27) — THE BAR IN THE NEW DESIGN, ON EVERY SIGNED-IN PAGE. The note above is kept as the record
 * of the bar this was; what the file holds now is this. The header wears the public bar's own look, by five of its
 * classes (globals.css: ts-bar, ts-brand, ts-brand__mark, ts-brand__name, ts-bar__link) and Tailwind's own, and no rule
 * is added for it. One row, 60px tall and 72px from lg, holds three things in order:
 *   · THE BRAND — the crest on white and the name in the serif, linking to the root, which sends a signed-in viewer on
 *     to the Dashboard. It carries no tooltip: the map it once named left that address.
 *   · THE PAGES — one page is named, the Dashboard, by its leaf's name (src/lib/home/homeName.ts) and its address
 *     (src/lib/answers.ts ANSWERS_HOME). While that address is the one open, read whole from the pathname as the rail
 *     reads it, the link is said to be the current page and wears a fine line of gold along the bar's lower edge.
 *     Under sm this row is hidden: at that width the rail is a drawer, and its list names the Dashboard first.
 *   · THE MENU — the row's last, pushed to the right: a single circle carrying the viewer's letters
 *     (src/lib/shellBar.ts accountInitialsOf, from the one label this bar is handed) opens the one menu, which is
 *     handed that label too. The sign-out stays typed here, by the shell law, and is handed down to be drawn as the menu's
 *     last part: the failure words when there are some, then the same button calling the same handler.
 * THE LAYER: the header is on layer 40 by Tailwind's important form, on purpose. The public bar's own rule sets a lower
 * layer and is read after Tailwind's classes, so a plain class would lose to it; and the open menu has to draw over a
 * page's sticking heads (layers 10 to 30) and under its sheets and dialogs (50 and above).
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { ANSWERS_HOME } from '@/lib/answers';
import { HOME_NAME } from '@/lib/home/homeName';
import { SHELL_PAGES_NAME, accountInitialsOf } from '@/lib/shellBar';
import UtilitiesMenu from './UtilitiesMenu';

interface Props {
  userLabel: string;
  isAdmin: boolean;
  onSignOut: () => void;
  /** AUTH-03 (2026-12-20): the words when the server could not sign out, shown beside the button; null when there are none. */
  signOutError: string | null;
}

const SHELL_CREST_SRC = '/brand/temple-stuart-crest.png';
const SHELL_NAME = 'Temple Stuart';
const ROW = 'mx-auto flex h-[60px] max-w-[1800px] items-stretch gap-3 px-4 lg:h-[72px] lg:gap-4 lg:px-6 xl:gap-7 xl:px-8';
const LAYER = '!z-40';
const HERE = 'shadow-[inset_0_-2px_0_var(--ts-fs-gold-text)]';
const SIGN_OUT = 'flex w-full items-center gap-1.5 rounded px-3 py-2 text-left text-xs text-text-primary hover:bg-bg-row';

export default function ShellBar({ userLabel, isAdmin, onSignOut, signOutError }: Props) {
  const onHome = usePathname() === ANSWERS_HOME;
  return (
    <header className={`ts-bar ${LAYER}`} data-shell-bar>
      <div className={ROW}>
        <Link href="/" className="ts-brand">
          <img className="ts-brand__mark" src={SHELL_CREST_SRC} alt="" />{/* eslint-disable-line @next/next/no-img-element */}
          <span className="ts-brand__name">{SHELL_NAME}</span>
        </Link>
        <nav aria-label={SHELL_PAGES_NAME} className="hidden items-stretch sm:flex xl:ml-3">
          <Link href={ANSWERS_HOME} className={onHome ? `ts-bar__link ${HERE}` : 'ts-bar__link'} aria-current={onHome ? 'page' : undefined} data-shell-page={ANSWERS_HOME}>{HOME_NAME}</Link>
        </nav>
        {/* SHELL-02: the menu renders for every signed-in viewer — its ACCOUNT
            section (export, billing) must reach every customer; the owner
            section inside stays admin-only. */}
        <UtilitiesMenu isAdmin={isAdmin} initials={accountInitialsOf(userLabel)} who={userLabel}>
          {signOutError && <span role="alert" className="text-xs text-rose-700">{signOutError}</span>}
          <button type="button" onClick={onSignOut} className={SIGN_OUT} title="Sign out">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </UtilitiesMenu>
      </div>
    </header>
  );
}
