/**
 * ShellBrand — THE CREST AND THE NAME, ONE LINK (FRAME-01, Alex, 2026-12-29). It stands at the head of the side menu
 * (Rail.tsx) and, on a phone, at the left of the bar (src/components/ui/ShellBar.tsx), and it opens the Dashboard
 * (src/lib/answers.ts ANSWERS_HOME). The crest's path and the name are typed here alone; they stood in ShellBar.tsx until
 * this step, with a link to the root, which sent a signed-in viewer on to the same page.
 *
 * The link is named once, by its label; the crest and the drawn name say nothing more to a screen reader. While the menu is
 * narrow the stylesheet beside this file (frame.css) hides the name and the crest stands alone.
 */
import Link from 'next/link';
import { ANSWERS_HOME } from '@/lib/answers';

export const SHELL_CREST_SRC = '/brand/temple-stuart-crest.png';
export const SHELL_NAME = 'Temple Stuart';

export default function ShellBrand({ onNavigate }: {
  /** Called when the link is pressed: the side menu sends its drawer back. */
  onNavigate?: () => void;
}) {
  return (
    <Link href={ANSWERS_HOME} onClick={onNavigate} aria-label={SHELL_NAME} className="fr-brand" data-shell-brand>
      <img src={SHELL_CREST_SRC} alt="" />{/* eslint-disable-line @next/next/no-img-element */}
      <span aria-hidden="true">{SHELL_NAME}</span>
    </Link>
  );
}
