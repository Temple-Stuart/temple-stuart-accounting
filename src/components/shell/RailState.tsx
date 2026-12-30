'use client';

/**
 * ACCOUNTS-01 — the rail's open/collapsed state, held ABOVE the pages.
 *
 * SHELL-01 kept it in the Rail itself, which is mounted per page: navigating
 * from one room to another unmounted the rail and reset it to open. The state
 * lives here instead, in a provider the ROOT LAYOUT mounts
 * (src/app/layout.tsx → Providers), which client navigation never unmounts — so
 * a collapsed rail stays collapsed as you walk the steps.
 *
 * Still REACT STATE ONLY: no localStorage, no sessionStorage, no cookie
 * (SHELL-01's rule, unchanged) — it lasts as long as the tab, not longer.
 *
 * FRAME-01 (Alex, 2026-12-29) — TWO MORE WORDS STAND BESIDE IT, since the bar and the side menu are two components that
 * have to agree on them: whether the phone's drawer is out (the bar's button brings it out, the menu sends it back), and
 * which panel is open — the account, every tool, or none (the bar opens the one, the menu the other, and one word for both
 * means the two are never open at once). The Dashboard's dates open a panel of their own, which no other component asks
 * after (src/components/home/HomeDatesBar.tsx).
 */
import { createContext, useContext, useMemo, useState } from 'react';

/** The panels the shell itself opens: the account, and every tool behind its search. */
export type ShellPanel = 'account' | 'tools';

interface RailState {
  open: boolean;
  setOpen: (next: boolean | ((previous: boolean) => boolean)) => void;
  /** FRAME-01: whether the phone's drawer is out. */
  drawer: boolean;
  setDrawer: (next: boolean) => void;
  /** FRAME-01: the panel that is open; null when none is. */
  panel: ShellPanel | null;
  setPanel: (next: ShellPanel | null) => void;
}

const RailStateContext = createContext<RailState | null>(null);

export function RailStateProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [panel, setPanel] = useState<ShellPanel | null>(null);
  const value = useMemo(() => ({ open, setOpen, drawer, setDrawer, panel, setPanel }), [open, drawer, panel]);
  return <RailStateContext.Provider value={value}>{children}</RailStateContext.Provider>;
}

/** The rail's state. Throws when the provider is missing — the root layout mounts it, so its absence is a bug, not a state to paper over. */
export function useRailState(): RailState {
  const value = useContext(RailStateContext);
  if (!value) throw new Error('useRailState: no RailStateProvider above this rail — the root layout (src/app/layout.tsx → Providers) mounts it');
  return value;
}
