'use client';

/**
 * HomeBandButtons — THE TWO BUTTONS BESIDE THE DASHBOARD'S DATES (DASH-08, 2027-01-01), in the band over the page (HomeBanner.tsx). Each turns a pick the page
 * draws by (homePicks.ts) and holds nothing of its own.
 *
 * THE EYE (HideAmounts) hides every amount of the page, and shows them again. It says what a press will do, not how the page stands.
 * EXPORT (ExportReport) opens the panel that takes the statements away. That panel is the card's, which is mounted under the page's top (HomeReport.tsx): until it
 * stands there is nothing to take, and the button cannot be pressed. A phone has no room for its word, so its name is said apart from it.
 *
 * The look is the frame's stylesheet (src/components/shell/frame.css): no color and no size is typed here. The shell's own component: no registry row.
 */
import { Download, Eye, EyeOff } from 'lucide-react';
import { useAmounts, useExportPanel } from '@/components/home/homePicks';
import { HIDE_AMOUNTS_WORDS, SHOW_AMOUNTS_WORDS } from '@/lib/home/hiddenAmounts';
import { EXPORT_WORDS } from '@/lib/home/homeExport';

export function HideAmounts() {
  const [amounts, pick] = useAmounts();
  const [Picture, words, next] = amounts === 'shown' ? [Eye, HIDE_AMOUNTS_WORDS, 'hidden'] as const : [EyeOff, SHOW_AMOUNTS_WORDS, 'shown'] as const;
  return (
    <button type="button" className="fr-btn fr-btn--glass fr-btn--square" aria-label={words} title={words} onClick={() => pick(next)} data-home-amounts={amounts}>
      <Picture aria-hidden="true" />
    </button>
  );
}

export function ExportReport() {
  const [panel, pick] = useExportPanel();
  return (
    <button type="button" className="fr-btn fr-btn--pale" aria-label={EXPORT_WORDS} aria-haspopup="dialog" disabled={panel === 'off'} onClick={() => pick('open')} data-home-export>
      <Download aria-hidden="true" />
      <span>{EXPORT_WORDS}</span>
    </button>
  );
}
