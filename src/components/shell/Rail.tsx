'use client';

/**
 * NAV-25 — THE RAIL IS THE SHEET. SHELL-01 walked twelve invented "steps", so
 * nineteen of the twenty-five tools appeared nowhere and the app did not mirror
 * the home page. The steps layer is gone. The rail is the sheet: six family
 * headings in TOOL_REGISTRY's order, and under each, ITS tools in
 * TOOL_REGISTRY's order — twenty-five rows, every one of them a tool.
 *
 * Everything shown is DERIVED (src/lib/nav.ts): the families, the tools, each
 * tool's number (its position in the registry), status, gate and door. A tool
 * that is not built is a row with its status chip and NO LINK — never a
 * placeholder page. Nothing is retyped, reordered or renamed.
 *
 * The open tool shows the pages IT owns (the registry's own links) as sub-rows:
 * that is how /chart-of-accounts, /dashboard/tax-filing, /soc2, /shopping and
 * /hub/itinerary keep their doors — inside the tool they belong to, never as a
 * top-level row, and never pointing at another tool's screen (navLaw rule 7).
 * (TRIPS-01, 2026-09-29: Travel has no sub-row — its legacy pages are redirects.)
 *
 * COMPARE-01 (Alex, 2026-12-11) — NO FAMILY READS HERE: the pages that read across
 * a family and belong to no single tool (the registry's family reads) are drawn in
 * the menu behind the top bar now (ui/UtilitiesMenu.tsx, for every signed-in
 * viewer), and the reachability law counts them as utilities menu doors. The rail
 * drew them under each family's tools from HOME-CLEAR-01 (Alex, 2026-12-10) until
 * then; the sheet on /home carried them before that.
 *
 * DASH-01 (Alex, 2026-12-27) — THE FIRST ROW IS THE DASHBOARD: its words and its
 * title are the page's name, HOME_NAME (src/lib/home/homeName.ts), typed once
 * there and read here. The row said Home until then, under a title that named
 * what /home held — the month (the answers and the whole sheet until
 * HOME-CLEAR-01). Collapsed, the row is named by its title alone. Its address is
 * ANSWERS_HOME still, /home.
 *
 * Open / collapsed is REACT STATE ONLY — no localStorage, no sessionStorage, no
 * cookie. ACCOUNTS-01: that state is held by the provider the ROOT LAYOUT mounts
 * (src/components/shell/RailState.tsx), which client navigation never unmounts —
 * so a collapsed rail stays collapsed as you walk from one tool to another.
 *
 * Doors: on the cockpit a cockpit-hosted tool opens in place through the SAME
 * selectTab funnel (onSelectModule — the URL is written as today); off the
 * cockpit it is a plain link to COCKPIT_PATH.
 *
 * The lock chip is the client twin the cockpit uses (isTabLocked,
 * src/lib/categoryLock.ts) over the viewer's own entitlement keys, handed down
 * from the mount's /api/auth/me read — never a second read, never a guess: with
 * no keys yet, no chip is drawn.
 *
 * Keyboard: every row is a link or a button, so Tab reaches them all in order;
 * Up / Down move between tool rows (wrapping), Home / End jump, and on a phone
 * Escape closes the drawer and returns focus to its button.
 *
 * FRAME-01 (Alex, 2026-12-29) — THE SIDE MENU. What stands above is the record of the rail this was: the twenty-five rows,
 * their family headings, the pages under the open one and the chips left it, and the panel beside this file holds them now
 * (AllTools.tsx). What the file draws, in order: the brand, with a button beside it that sends a phone's drawer back; the
 * Dashboard; under the heading Shortcuts the everyday tools, each by its row of the registry (src/lib/shellFrame.ts
 * SHORTCUT_TOOLS), and the row that opens the panel; at its foot the public page, in a tab of its own, over the room the
 * account box stands in (src/components/ui/ShellBar.tsx); and the round button that narrows the menu, its words hidden.
 * Every row is a picture and its words. Folded, the stylesheet hides the words and the row is named by its title; open, it
 * carries no title. The page that is open is said on its own row: the Dashboard by its whole address, a tool by the same
 * rule as before (activeToolOf). A page of any other tool is said on no row — the band over the page names it.
 *
 * ONE MENU, NOT TWO: on a phone the same nav is the drawer. It stands off the edge until the bar's button brings it out,
 * over a shade, and a press on any row, on the brand, on Close or on the shade sends it back. Open or folded, and out or in,
 * are the provider's (RailState.tsx), and so is which panel is open.
 *
 * KEYS: K with the command key or Ctrl opens the panel from anywhere on the page, and the browser's own use of it is kept
 * from it; Escape sends the drawer back while it is out; Up, Down, Home and End move between the rows, round at both ends.
 * When the drawer comes out the menu takes the focus, and when it goes in what held the focus takes it back.
 *
 * DASH-09 (2027-01-02) — THE DASHBOARD'S PAGES. /home has four pages under it (src/lib/home/dashboardPages.ts), and each has a row here:
 * the Statements under the Dashboard, in the first group, and then, under the heading Books, a group made as the shortcuts' is, holding
 * the three books' pages. Each row is the one link to a page (src/components/home/HomePageLink.tsx): it carries the dates of the
 * page a reader is on, and says on its own row which page is open, by the whole address. So this file reads the Dashboard's address and
 * its name no more (ANSWERS_HOME and HOME_NAME, as the lines of DASH-01 above say): the pages' leaf holds both, and the row's words are
 * HOME_PAGE_NAMES. A page of these that is open is said by the link; a tool still by activeToolOf.
 *
 * DASH-10 (2027-01-02) — A ROW FOR YOUR TRAVEL. The books' group holds a fourth row, after Trading: the page of your travel, by the leaf's
 * own list (BOOKS_MENU_PAGES). A row's words are the leaf's for its row (homeMenuNameOf), in its span and in its title while the menu is
 * folded: HOME_PAGE_NAMES is read here no more, as the lines of DASH-09 above say it is.
 */
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BriefcaseBusiness, CalendarDays, ChartCandlestick, Clock3, ExternalLink, FileChartColumn, Globe, LayoutDashboard, PanelLeftClose, PanelLeftOpen, Plane, Search, SquareCheck, UserRound, X,
} from 'lucide-react';
import { BOOKS_MENU_PAGES, BOOKS_MENU_WORDS, homeMenuNameOf, type HomePage } from '@/lib/home/dashboardPages';
import { TOOL_GATE } from '@/lib/offer';
import { navFamilies, navToolByName, type NavTool } from '@/lib/nav';
import {
  CLOSE_WORDS, COLLAPSE_MENU_WORDS, EXPAND_MENU_WORDS, FIND_TOOL_KEY, FIND_TOOL_KEY_WORDS, FIND_TOOL_WORDS, HOMEPAGE_WORDS,
  PUBLIC_HOME_HREF, SHORTCUTS_WORDS, SHORTCUT_TOOLS, SIDE_MENU_NAME,
} from '@/lib/shellFrame';
import { COCKPIT_PRIMARY_TOOL } from '@/lib/toolRegistry';
import HomePageLink from '@/components/home/HomePageLink';
import AllTools from '@/components/shell/AllTools';
import { useRailState } from '@/components/shell/RailState';
import ShellBrand from '@/components/shell/ShellBrand';

interface Props {
  /** The cockpit's active section key (ModuleLauncher activeModule). Absent off the cockpit. */
  activeModule?: string;
  /** The cockpit's selectTab funnel — sets the section AND writes the URL. Absent off the cockpit (link mode). */
  onSelectModule?: (key: string) => void;
  /** The viewer's active entitlement keys (/api/auth/me entitledCategories), from the mount's own read. Undefined until it lands — no chip is drawn on a guess. */
  entitledKeys?: readonly string[];
  /** The server's admin verdict (/api/auth/me isAdmin) — the same bypass the cockpit's gate honours. */
  isAdmin?: boolean;
}

/** Each shortcut's picture. */
const SHORTCUT_PICTURES = { Calendar: CalendarDays, Tasks: SquareCheck, Time: Clock3 } as const;
/** DASH-09 (2027-01-02): the picture of each page of the Dashboard's. DASH-10 (2027-01-02): and of your travel's. */
const PAGE_PICTURES = { dashboard: LayoutDashboard, statements: FileChartColumn, personal: UserRound, business: BriefcaseBusiness, trading: ChartCandlestick, travel: Plane } as const;

/** The shortcuts, each its registry name and the page it opens. One that opens none is a mistake in the list, said by its name. */
const SHORTCUTS = SHORTCUT_TOOLS.map((shortcut) => {
  const { name, href } = navToolByName(shortcut, TOOL_GATE);
  if (href === null) throw new Error(`the side menu: ${name} opens no page, so it cannot be a shortcut`);
  return { name, href, Picture: SHORTCUT_PICTURES[shortcut] };
});

/** Segment-wise: the door equals the path, or is a proper prefix of it (a child is reached through its parent). */
function covers(href: string, pathname: string): boolean {
  const d = href.split('?')[0].split('/').filter(Boolean);
  const r = pathname.split('/').filter(Boolean);
  if (d.length === 0) return r.length === 0;
  if (d.length > r.length) return false;
  return d.every((seg, i) => seg === r[i]);
}

/**
 * The tool the viewer is in: the cockpit's own section first (its primary tool),
 * then the tool whose screen or owned page covers the path — the longest match
 * wins, so /agenda/42 resolves to Budget (its owned page /agenda) and not to
 * whatever else is shallower. Where several tools once shared a screen (/trading, /operations — both retired); the FIRST in registry
 * order is the one the rail marks, and both rows stay visible either way.
 */
export function activeToolOf(pathname: string | null, activeModule?: string): NavTool | null {
  const rows = navFamilies(TOOL_GATE).flatMap((f) => f.tools);
  if (activeModule) {
    const name = COCKPIT_PRIMARY_TOOL[activeModule];
    const byCockpit = name ? rows.find((t) => t.name === name) : undefined;
    if (byCockpit) return byCockpit;
  }
  if (!pathname) return null;
  let best: { tool: NavTool; depth: number } | null = null;
  for (const tool of rows) {
    const hrefs = [...(tool.href ? [tool.href] : []), ...tool.subRows.map((r) => r.door.href)];
    for (const href of hrefs) {
      if (!covers(href, pathname)) continue;
      const depth = href.split('?')[0].split('/').filter(Boolean).length;
      if (!best || depth > best.depth) best = { tool, depth };
    }
  }
  return best?.tool ?? null;
}

export default function Rail({ activeModule, onSelectModule, entitledKeys, isAdmin = false }: Props) {
  const pathname = usePathname();
  // Above the pages, so walking from one page to another does not open a folded menu again.
  const { open, setOpen, drawer, setDrawer, panel, setPanel } = useRailState();
  const menu = useRef<HTMLElement>(null);
  const active = activeToolOf(pathname, activeModule);
  const sendBack = () => setDrawer(false);
  const shutTools = () => setPanel(null);
  /** DASH-09 (2027-01-02): the row of a page of the Dashboard's — its picture, then its name; folded, it is named by its title. DASH-10 (2027-01-02): named by the leaf's words for its row. */
  const pageRow = (page: HomePage) => {
    const Picture = PAGE_PICTURES[page];
    return (
      <HomePageLink key={page} page={page} inMenu onPress={sendBack} title={open ? undefined : homeMenuNameOf(page)} className="fr-rail__row">
        <Picture aria-hidden="true" />
        <span>{homeMenuNameOf(page)}</span>
      </HomePageLink>
    );
  };

  // The page's two keys. The modifiers are read first: a browser that fills a form sends a key press that carries no key at all.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawer) setDrawer(false);
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== FIND_TOOL_KEY) return;
      e.preventDefault();
      setDrawer(false);
      setPanel('tools');
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer, setDrawer, setPanel]);

  // The drawer comes out and the menu takes the focus; it goes in, and what held the focus takes it back.
  useEffect(() => {
    if (!drawer) return;
    const held = document.activeElement as HTMLElement | null;
    menu.current?.focus();
    return () => held?.focus();
  }, [drawer]);

  // Up, Down, Home and End move between the menu's rows, round at both ends; from outside them, Down goes to the first and Up to the last.
  const onListKey = (e: React.KeyboardEvent<HTMLElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const rows = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-menu-row]'));
    if (rows.length === 0) return;
    e.preventDefault();
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const next =
      e.key === 'Home' ? 0
        : e.key === 'End' ? rows.length - 1
          : e.key === 'ArrowDown' ? (at + 1) % rows.length
            : (at <= 0 ? rows.length : at) - 1;
    rows[next].focus();
  };

  return (
    <>
      <nav
        ref={menu}
        tabIndex={-1}
        aria-label={SIDE_MENU_NAME}
        className="fr-rail"
        onKeyDown={onListKey}
        data-rail
        data-rail-open={open ? 'true' : 'false'}
        data-rail-drawer={drawer ? 'open' : 'shut'}
      >
        <div className="fr-rail__top">
          <ShellBrand onNavigate={sendBack} />
          <button type="button" onClick={sendBack} aria-label={CLOSE_WORDS} className="fr-rail__close"><X aria-hidden="true" /></button>
        </div>
        <ul className="fr-rail__group" data-rail-home>
          <li>{pageRow('dashboard')}</li>
          <li>{pageRow('statements')}</li>
        </ul>
        <div role="group" aria-label={BOOKS_MENU_WORDS} className="fr-rail__group">
          <h2 className="fr-rail__name">{BOOKS_MENU_WORDS}</h2>
          {BOOKS_MENU_PAGES.map(pageRow)}
        </div>
        <div role="group" aria-label={SHORTCUTS_WORDS} className="fr-rail__group">
          <h2 className="fr-rail__name">{SHORTCUTS_WORDS}</h2>
          {SHORTCUTS.map(({ name, href, Picture }) => (
            <Link key={name} href={href} onClick={sendBack} aria-current={active?.name === name ? 'page' : undefined} title={open ? undefined : name} className="fr-rail__row" data-menu-row data-menu-tool={name}>
              <Picture aria-hidden="true" />
              <span>{name}</span>
            </Link>
          ))}
          <button type="button" onClick={() => { sendBack(); setPanel('tools'); }} aria-haspopup="dialog" title={open ? undefined : FIND_TOOL_WORDS} className="fr-rail__row" data-menu-row data-menu-find-tool>
            <Search aria-hidden="true" />
            <span>{FIND_TOOL_WORDS}</span>
            <kbd>{FIND_TOOL_KEY_WORDS}</kbd>
          </button>
        </div>
        <div className="fr-rail__end">
          <a href={PUBLIC_HOME_HREF} target="_blank" rel="noopener" onClick={sendBack} title={open ? undefined : HOMEPAGE_WORDS} className="fr-rail__row" data-menu-row data-menu-homepage>
            <Globe aria-hidden="true" />
            <span>{HOMEPAGE_WORDS}</span>
            <ExternalLink aria-hidden="true" />
          </a>
        </div>
        <button type="button" onClick={() => setOpen((wide) => !wide)} aria-expanded={open} aria-label={open ? COLLAPSE_MENU_WORDS : EXPAND_MENU_WORDS} className="fr-rail__toggle" data-rail-toggle>
          {open ? <PanelLeftClose aria-hidden="true" /> : <PanelLeftOpen aria-hidden="true" />}
        </button>
      </nav>
      {drawer && <div role="presentation" onClick={sendBack} className="fr-shade" data-rail-shade />}
      <AllTools
        open={panel === 'tools'}
        onClose={shutTools}
        families={navFamilies(TOOL_GATE)}
        activeName={active?.name}
        onSelectModule={onSelectModule}
        entitledKeys={entitledKeys}
        isAdmin={isAdmin}
        onNavigate={shutTools}
      />
    </>
  );
}
