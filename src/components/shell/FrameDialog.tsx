'use client';

/**
 * FrameDialog — THE FRAME'S ONE PANEL (FRAME-01, Alex, 2026-12-29). The account, every tool and the Dashboard's dates each
 * open in it: the browser's own dialog, shown over the page with the page behind it held still. The browser keeps the focus
 * inside, shuts it on Escape and hands the focus back to what opened it; nothing here does any of that by hand.
 *
 * WHOEVER MOUNTS IT SAYS WHETHER IT IS OPEN. An effect follows that one word: open and not shown, it is shown, and the focus
 * goes to the first thing inside marked data-dialog-first, when there is one; not open and shown, it is shut. Three things ask
 * for it to be shut, and each calls onClose: the round button in its head, a press on the ground round it (the dialog itself
 * is the press's target; a press on anything inside is not), and the browser's own shutting of it. That last is heard only
 * while the panel is still said to be open: when it was shut from here the one who mounts it knows already, and two panels
 * that share one word — the account and every tool do — would otherwise shut each other, since the browser says so late.
 *
 * Its head and its body are drawn only while it is open, so what was typed in a panel is gone when it is shut.
 *
 * WHERE IT STANDS: in the middle of the page; or, asked for at its side (DASH-07, 2027-01-01), at the right edge and as tall as the page —
 * for what one row of a table is made of (src/components/home/HomeReport.tsx).
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { CLOSE_WORDS } from '@/lib/shellFrame';

interface Props {
  /** The panel's key, for whoever looks for it in the page. */
  name: string;
  /** Its heading, and its name for a screen reader. */
  title: string;
  open: boolean;
  onClose: () => void;
  /** The wider panel, for two columns of rows. */
  wide?: boolean;
  /** The panel at the right edge (DASH-07, 2027-01-01). */
  side?: boolean;
  children: ReactNode;
}

export default function FrameDialog({ name, title, open, onClose, wide = false, side = false, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const panel = dialog.current;
    if (panel === null) return;
    if (open && !panel.open) {
      panel.showModal();
      panel.querySelector<HTMLElement>('[data-dialog-first]')?.focus();
    }
    if (!open && panel.open) panel.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className={side ? 'fr-dialog fr-dialog--side' : wide ? 'fr-dialog fr-dialog--wide' : 'fr-dialog'}
      onClose={() => { if (open) onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      data-frame-dialog={name}
    >
      {open && (
        <>
          <div className="fr-dialog__head">
            <h2 className="fr-dialog__title">{title}</h2>
            <button type="button" onClick={onClose} aria-label={CLOSE_WORDS} className="fr-dialog__close"><X aria-hidden="true" /></button>
          </div>
          <div className="fr-dialog__body">{children}</div>
        </>
      )}
    </dialog>
  );
}
