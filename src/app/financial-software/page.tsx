import type { Metadata } from 'next';
import LandingHeader from '@/components/landing/LandingHeader';
import LandingFooter from '@/components/landing/LandingFooter';
import HowToSection from '@/components/landing/HowToSection';
import { FINANCIAL_SOFTWARE_TITLE } from '@/lib/homePages';
import { PLANS_SUBHEAD } from '@/lib/offer/plans';

/**
 * /financial-software (HOME-PAGES-01 — Alex's brief, 2026-11-14 19:11 Manila; his approval of the boards on the design canvas,
 * 20:01 Manila) — THE FINANCIAL SOFTWARE SECTION ON A PAGE OF ITS OWN: the filled top bar, the section whole (its title and
 * line, the map, the three plan cards, the all-three band, the link to /pricing), the footer. The home page keeps its own mount of the same component — "unchanged" until HOME-TRIM-02 (Alex's brief, 2026-11-14 19:11 Manila; built 2026-11-15), and its short view since: ruling a, "Landing.tsx mounts it with view="short", /financial-software with view="whole"." This page keeps the whole view, as main drew it · ruling k: "NOTHING ELSE CHANGES: not the hero, the other sections, About Us, Our Story, the footer, /pricing or /financial-software."
 * Its door: the footer's SERVICES column, "Financial Software" (src/lib/footerWords.ts) — and, from HOME-TRIM-02 until HOME-PLANS-05 (2026-11-16), the home page's short view, "See all 25 tools →", a toggle since, which opens the map's grid in place (and, since HOME-MENU-01, 2026-11-16, the four plans in the top bar's menu, each a link here: BAR_MENU, in src/components/landing/LandingHeader.tsx — from HOME-PLANS-05 until then the footer's column was its one door). HOME-PLANS-05 (Alex's brief, 2026-11-16 00:04 Manila; the boards approved on the design canvas at 00:19; built 2026-11-16), ruling j: "ONLY THE SHORT VIEW'S PANEL HEAD AND WHAT IT OPENS CHANGE: not the whole view, /financial-software, /pricing, the choices, the plan's button, the section's hooks, or any other section." — this page, and the whole view it mounts, stand as main drew them.
 *
 * THE RULINGS BUILT HERE (Alex's brief, 2026-11-14):
 *   a. "NOTHING IS REDRAWN. Each page mounts the section's own component: no copy, no second stylesheet. One value is new. On
 *      /financial-software the section's inner top padding is clamp(44px, 5.6vw, 80px), the value .ts-ps__inner and
 *      .ts-tm__inner carry, where the home page has 12px under the What We Do box. The page draws no "What We Do"." — the
 *      section is HowToSection, mounted; <main> wears ts-fs-page, the hook the one new rule is keyed to (src/app/globals.css,
 *      inside the section's port: .ts-fs-page .ts-fs__inner). Nothing else on this page wears a class of the port.
 *   b. "THE SHELL is /how-it-works's: the min-h-screen wrapper, <LandingHeader /> filled, <main>, <LandingFooter />." — below,
 *      as src/app/how-it-works/page.tsx has it.
 *   c. "WORDS. Nothing is typed in a page." — the title from src/lib/homePages.ts (the pillar's heading, then the ending), the
 *      description the section's own line, PLANS_SUBHEAD (src/lib/offer/plans.ts), imported and never retyped.
 *   d. "THE JOIN BUTTON on /financial-software is /pricing's door: a link to the front door (PlansSection.tsx: "The door is the
 *      caller's: /pricing hands a link, the home page a button that opens sign-up."). No second sign-up modal and no new auth
 *      code." — the door handed in is src/app/pricing/page.tsx's own, { kind: 'link', href: '/' }: each plan's button is a
 *      link to the front door here. A server page could not hand the section a function.
 *
 * PUBLIC (middleware PUBLIC_PATHS '/financial-software'; ruling f): a static page — no route handler, no fetch, no paid call,
 * no database read, no env read, no session read. Its imports are the bar, the section, the footer and the pure leaves they
 * read. It exports what a page may: its metadata and itself.
 * FOOTER-03 (Alex, 2026-12-09): no longer static, and no longer without a read — drawn per request (`dynamic`, below), its footer's
 * Our Story the front door's one read (loadFrontDoorLive, src/lib/liveStopsFrontDoor.ts: the owner's rows through the one loader, kept
 * 60 seconds, the cards' facts alone); still no route handler, no fetch, no paid call, no env read and no session read. It exports `dynamic` too.
 */
// FOOTER-03 (2026-12-09): the front door's one read, for the footer's Our Story — imported below the header, so :30–:31 stay where FooterFold.tsx cites them
import { loadFrontDoorLive } from '@/lib/liveStopsFrontDoor';
export const dynamic = 'force-dynamic'; // FOOTER-03 (2026-12-09): drawn per request, as / and /about are — the footer reads the front door's one read on each visit, never at build
export const metadata: Metadata = {
  title: FINANCIAL_SOFTWARE_TITLE,
  description: PLANS_SUBHEAD,
};

export default async function FinancialSoftwarePage() {
  const live = await loadFrontDoorLive();
  return (
    <div className="min-h-screen bg-bg-terminal text-text-primary">
      <LandingHeader />
      <main className="ts-fs-page">
        <HowToSection view="whole" onRequireAuth={{ kind: 'link', href: '/' }} />
      </main>
      <LandingFooter live={live} />
    </div>
  );
}
