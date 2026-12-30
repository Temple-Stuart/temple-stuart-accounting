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
 *
 * FRAME-01 (Alex, 2026-12-29) — THE BAR IS THE PHONE'S, AND THE ACCOUNT IS A PANEL. The two notes above are the record of the
 * bars this was. The row over every page left with the page name in it: the side menu names the Dashboard
 * (src/components/shell/Rail.tsx) and a band names the page (src/components/shell/PageBand.tsx). The brand is a component of
 * its own now (src/components/shell/ShellBrand.tsx), since the side menu wears it too. What this file draws:
 *   · THE HEADER, seen on a phone alone (src/components/shell/frame.css): the brand, the viewer's letters on a round button,
 *     and the button that brings the side menu out.
 *   · THE ACCOUNT BOX, at the side menu's foot on every wider screen: the letters, the one label this bar is handed, and a
 *     word that says what the box is. While there is no label it holds neither letters nor label, and nothing stands in for them.
 *   · THE PANEL either of the two opens (src/components/shell/FrameDialog.tsx), with the one menu in it (UtilitiesMenu.tsx).
 * The one header of a signed-in page and its one sign-out stay in this file, by the shell law: the sign-out is handed to the
 * menu to be drawn last, the words of a failed one over it. Which panel is open, and whether the drawer is out, are the
 * provider's (src/components/shell/RailState.tsx), so the bar and the side menu cannot disagree.
 */
import { ChevronsUpDown, LogOut, Menu } from 'lucide-react';
import FrameDialog from '@/components/shell/FrameDialog';
import { useRailState } from '@/components/shell/RailState';
import ShellBrand from '@/components/shell/ShellBrand';
import { ACCOUNT_MENU_NAME, accountInitialsOf } from '@/lib/shellBar';
import { OPEN_MENU_WORDS } from '@/lib/shellFrame';
import UtilitiesMenu from './UtilitiesMenu';

interface Props {
  userLabel: string;
  isAdmin: boolean;
  onSignOut: () => void;
  /** AUTH-03 (2026-12-20): the words when the server could not sign out, shown beside the button; null when there are none. */
  signOutError: string | null;
}

export default function ShellBar({ userLabel, isAdmin, onSignOut, signOutError }: Props) {
  const { drawer, setDrawer, panel, setPanel } = useRailState();
  const initials = accountInitialsOf(userLabel);
  const openAccount = () => setPanel('account');
  return (
    <>
      <header className="fr-head" data-shell-bar>
        <ShellBrand />
        <button type="button" onClick={openAccount} aria-label={ACCOUNT_MENU_NAME} aria-haspopup="dialog" className="fr-head__who" data-account-circle={initials}>
          <span className="fr-avatar">{initials}</span>
        </button>
        <button type="button" onClick={() => setDrawer(true)} aria-label={OPEN_MENU_WORDS} aria-expanded={drawer} className="fr-head__menu" data-rail-drawer-toggle>
          <Menu aria-hidden="true" />
        </button>
      </header>
      <div className="fr-account">
        <button type="button" onClick={openAccount} title={userLabel === '' ? undefined : userLabel} aria-haspopup="dialog" className="fr-profile" data-account-box>
          <span className="fr-avatar" aria-hidden="true">{initials}</span>
          <span className="fr-profile__who">{userLabel}<small>{ACCOUNT_MENU_NAME}</small></span>
          <ChevronsUpDown aria-hidden="true" />
        </button>
      </div>
      <FrameDialog name="account" title={ACCOUNT_MENU_NAME} open={panel === 'account'} onClose={() => setPanel(null)}>
        {/* SHELL-02: the menu renders for every signed-in viewer — its ACCOUNT
            section (export, billing) must reach every customer; the owner
            section inside stays admin-only. */}
        <UtilitiesMenu isAdmin={isAdmin} initials={initials} who={userLabel} onNavigate={() => setPanel(null)}>
          {signOutError && <p role="alert" className="fr-list__failed">{signOutError}</p>}
          <button type="button" onClick={onSignOut} className="fr-list__row" title="Sign out">
            Sign out
            <LogOut aria-hidden="true" />
          </button>
        </UtilitiesMenu>
      </FrameDialog>
    </>
  );
}
