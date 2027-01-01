'use client';

/**
 * FRONT-PAGE-01 (Alex, design canvas, 2026-12-28) — THE GUEST HOME PAGE'S BAR. The spec is design-refs/front-page-01/: five links to the
 * page's own sections, Log in and Create free account. Up to 959px wide the links fold under the two-line button, with the sign-up button
 * last in their list; a press on anything in the list, on the button again, or Escape shuts it.
 */

import { useEffect, useRef, useState, type Ref } from 'react';
import { FRONT_BAR, FRONT_BRAND, FRONT_IDS } from '@/lib/frontPage';

const NAV = 'fp-nav';

/** The crest and the name, which go to the top of the page: the bar's, the plan's and the foot's (FRONT-DASH-01, 2027-01-02: the sample account's card wore it too, until then). */
export function FrontBrand({ crest = FRONT_BRAND.crest }: { crest?: string }) {
  return (
    <a className="fp-brand" href={FRONT_BRAND.href} aria-label={FRONT_BRAND.home}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={crest} alt="" />{FRONT_BRAND.name}
    </a>
  );
}

export function FrontBarView({ open, burger, onBurger, onShut, onLogin, onCreate }: {
  open: boolean;
  /** The two-line button, which takes the focus back when Escape shuts the list. */
  burger?: Ref<HTMLButtonElement>;
  onBurger: () => void;
  onShut: () => void;
  onLogin: () => void;
  onCreate: () => void;
}) {
  return (
    <header className="fp-bar" id={FRONT_IDS.top}>
      <div className="fp-wrap fp-bar__in">
        <FrontBrand />
        <nav className={open ? 'fp-nav fp-open' : 'fp-nav'} id={NAV} aria-label={FRONT_BAR.label}>
          {FRONT_BAR.links.map(({ words, href }) => <a key={href} href={href} onClick={onShut}>{words}</a>)}
          <button className="fp-btn fp-nav__create" type="button" onClick={() => { onShut(); onCreate(); }}>{FRONT_BAR.create}</button>
        </nav>
        <div className="fp-bar__end">
          <button className="fp-login" type="button" onClick={onLogin}>{FRONT_BAR.login}</button>
          <button className="fp-btn" type="button" onClick={onCreate}>{FRONT_BAR.create}</button>
          <button ref={burger} className="fp-burger" type="button" aria-expanded={open} aria-controls={NAV} aria-label={FRONT_BAR.menu} onClick={onBurger} />
        </div>
      </div>
    </header>
  );
}

export default function FrontBar({ onRequireAuth, onRequireLogin }: { onRequireAuth: () => void; onRequireLogin: () => void }) {
  const [open, setOpen] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      burger.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  return (
    <FrontBarView
      open={open}
      burger={burger}
      onBurger={() => setOpen((was) => !was)}
      onShut={() => setOpen(false)}
      onLogin={onRequireLogin}
      onCreate={onRequireAuth}
    />
  );
}
