/**
 * shellFrame — THE WORDS AND THE RULES OF THE FRAME, PURE (FRAME-01, Alex, 2026-12-29). Every signed-in page stands in one
 * frame: a side menu (src/components/shell/Rail.tsx), a panel that holds every tool behind a search (AllTools.tsx beside it),
 * the account in a panel of its own (src/components/ui/ShellBar.tsx) and a band over the page that says its name
 * (src/components/shell/PageBand.tsx). The words those four print are typed here, once, and so are the three rules they share.
 *
 * A FAMILY IN WORDS (familyWords): the registry keeps a family's name in capitals; the frame says it as a sentence would,
 * its first letter alone a capital.
 *
 * THE SEARCH (toolsFor): with nothing typed but spaces, the families as they were handed. Else a tool is kept when its name,
 * or the label of a page it owns, holds the typed text — the spaces round it trimmed, letter case aside — in the order they
 * were handed; a family left with no tool is dropped.
 *
 * THE BAND (bandOf): what the page at an address is called, and the short line under it. A page a tool owns: its label, over
 * the tool's name and its family. Any other address of a tool: the tool's name, over its family. No tool: the owner's page of
 * that very address (src/lib/shellMenu.ts OWNER_UTILITIES), over nothing. Else there is no band: a page with no name of its
 * own is given none.
 *
 * THE PUBLIC PAGE (PUBLIC_HOME_HREF): the front door sends a signed-in viewer on to /home; with this param in its address it
 * draws what every visitor is drawn (src/app/page.tsx reads PUBLIC_HOME_PARAM from here).
 *
 * THIS FILE IS PURE: no React, no database, no network, no clock, no environment. It reads the registry's shapes as types
 * alone, and the owner's pages, which import nothing.
 */
import type { NavFamily, NavTool } from '@/lib/nav';
import type { ToolName } from '@/lib/problemSheet';
import { OWNER_UTILITIES } from '@/lib/shellMenu';

// ── THE WORDS ───────────────────────────────────────────────────────────────

/** The side menu, for a screen reader. */
export const SIDE_MENU_NAME = 'Main';
/** The heading over the everyday tools, and their group's name. */
export const SHORTCUTS_WORDS = 'Shortcuts';
/** The everyday tools, in the menu's order — each a name of the registry's, so a tool renamed there does not compile here. */
export const SHORTCUT_TOOLS = ['Calendar', 'Tasks', 'Time'] as const satisfies readonly ToolName[];
/** The row that opens the panel of every tool, and that panel's title. */
export const FIND_TOOL_WORDS = 'Find a tool';
/** The key that opens it, with the command key or Ctrl — and how the row prints it. */
export const FIND_TOOL_KEY = 'k';
export const FIND_TOOL_KEY_WORDS = '\u2318 K';
/** The row that opens the public page, the param that says so in the address, and the address whole. */
export const HOMEPAGE_WORDS = 'Homepage';
export const PUBLIC_HOME_PARAM = 'homepage';
export const PUBLIC_HOME_HREF = `/?${PUBLIC_HOME_PARAM}=1`;
/** The round button that narrows the menu and widens it again, by what a press does. */
export const COLLAPSE_MENU_WORDS = 'Collapse the side menu';
export const EXPAND_MENU_WORDS = 'Expand the side menu';
/** The phone's button that brings the menu in from the edge. */
export const OPEN_MENU_WORDS = 'Open the menu';
/** Every button that shuts a panel or the drawer. */
export const CLOSE_WORDS = 'Close';
/** A tool that is not built, and a tool the viewer's plan does not open. */
export const PLANNED_WORDS = 'Planned';
export const LOCKED_WORDS = 'Locked';
/** The panel's list when the search leaves nothing. */
export const NO_TOOL_WORDS = 'No tool by that name.';
/** The search box's name and its prompt, over the count of the tools it is handed. */
export const searchToolsWords = (tools: number): string => `Search the ${tools} tools`;

// ── A FAMILY IN WORDS ───────────────────────────────────────────────────────

/** A family's name as a sentence says it: WHAT YOU OWN is said What you own. */
export function familyWords(family: string): string {
  return `${family.slice(0, 1).toUpperCase()}${family.slice(1).toLowerCase()}`;
}

// ── THE SEARCH ──────────────────────────────────────────────────────────────

/** The families with the tools the typed text finds — by a tool's name or by a page it owns; nothing typed finds them all. */
export function toolsFor(families: readonly NavFamily[], typed: string): readonly NavFamily[] {
  const wanted = typed.trim().toLowerCase();
  if (wanted === '') return families;
  const holds = (words: string): boolean => words.toLowerCase().includes(wanted);
  return families
    .map((family) => ({ ...family, tools: family.tools.filter((tool) => holds(tool.name) || tool.subRows.some((page) => holds(page.label))) }))
    .filter((family) => family.tools.length > 0);
}

// ── THE BAND ────────────────────────────────────────────────────────────────

/** What the band over a page says: the page's name, and the short phrases under it — none, for a page that has no family. */
export interface PageBandWords {
  readonly title: string;
  readonly line: readonly string[];
}

/** The band of the page at an address, for the tool the viewer is in there; null when the page has no name of its own. */
export function bandOf(tool: NavTool | null, pathname: string | null): PageBandWords | null {
  if (tool === null) {
    const own = OWNER_UTILITIES.find((page) => page.href === pathname);
    return own === undefined ? null : { title: own.label, line: [] };
  }
  const page = tool.subRows.find((row) => row.door.href === pathname);
  return page === undefined
    ? { title: tool.name, line: [familyWords(tool.family)] }
    : { title: page.label, line: [tool.name, familyWords(tool.family)] };
}
