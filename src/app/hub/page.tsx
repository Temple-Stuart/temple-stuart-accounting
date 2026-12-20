import { redirect } from 'next/navigation';

// NAV-01b (ONE SHELL): the old hub cockpit — its calendar lives in the Runway section of the cockpit
// (HubCalendar, ModuleLauncher.tsx). NAV-01c: /hub was the post-login door, so it
// lands where login lands now — /home: PERSONAL, then BUSINESS since STATEMENTS-01 (Alex, 2026-12-20); PERSONAL, then THE MONTH from COMPARE-01 (Alex, 2026-12-11); THE MONTH alone from HOME-CLEAR-01 (Alex, 2026-12-10); THE ANSWERS until then.
// The URL keeps resolving for anyone who linked or bookmarked it.
export default function HubRedirect() {
  redirect('/home');
}
