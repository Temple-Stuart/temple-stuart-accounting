import type { Metadata } from 'next';
import LandingHeader from '@/components/landing/LandingHeader';
import LandingFooter from '@/components/landing/LandingFooter';
import ServicesSection from '@/components/landing/ServicesSection';
import { BUILD_PILLAR } from '@/lib/homeActWords';
import { PROFESSIONAL_SERVICES_TITLE } from '@/lib/homePages';

/**
 * /professional-services (HOME-PAGES-01 — Alex's brief, 2026-11-14 19:11 Manila; his approval of the boards on the design
 * canvas, 20:01 Manila) — THE PROFESSIONAL SERVICES SECTION ON A PAGE OF ITS OWN: the filled top bar, the section whole, the
 * footer. The home page keeps its own mount of the same component ("unchanged" until HOME-TRIM-03 (Alex's brief, 2026-11-14 19:11 Manila; built 2026-11-15), which hands the home page's mount view="short" and this one view="whole" — its ruling a: "Landing.tsx mounts view="short", /professional-services view="whole"."; its ruling j: "NOTHING ELSE CHANGES: not the hero, the other sections, About Us, Our Story, the footer, /work-with-me or /professional-services."). Its door: the footer's SERVICES column,
 * "Professional Services" (src/lib/footerWords.ts) — and, from HOME-TRIM-03 until HOME-SERVICES-02 (2026-11-16, its ruling j: the section sends nobody elsewhere), the link under the home page's short view.
 *
 * THE RULINGS BUILT HERE (Alex's brief, 2026-11-14):
 *   a. "NOTHING IS REDRAWN. Each page mounts the section's own component: no copy, no second stylesheet." — the section is
 *      ServicesSection, mounted, and nothing here wears a class of its port: it stands directly under <main>, as it stands
 *      directly under the home page's root.
 *   b. "THE SHELL is /how-it-works's: the min-h-screen wrapper, <LandingHeader /> filled, <main>, <LandingFooter />." — below,
 *      as src/app/how-it-works/page.tsx has it.
 *   c. "WORDS. Nothing is typed in a page." — the title from src/lib/homePages.ts (the pillar's heading, then the ending), the
 *      description the pillar's own line, BUILD_PILLAR.paragraphs[0] (src/lib/homeActWords.ts), imported and never retyped.
 *
 * PUBLIC (middleware PUBLIC_PATHS '/professional-services'; ruling f): a static page — no route handler, no fetch, no paid
 * call, no database read, no env read, no session read. Its imports are the bar, the section, the footer and the pure leaves
 * they read. It exports what a page may: its metadata and itself.
 * FOOTER-03 (Alex, 2026-12-09): no longer static, and no longer without a read — drawn per request (`dynamic`, below), its footer's
 * Our Story the front door's one read (loadFrontDoorLive, src/lib/liveStopsFrontDoor.ts: the owner's rows through the one loader, kept
 * 60 seconds, the cards' facts alone); still no route handler, no fetch, no paid call, no env read and no session read. It exports `dynamic` too.
 */
// FOOTER-03 (2026-12-09): the front door's one read, for the footer's Our Story — imported below the header, so :24–:25 stay where FooterFold.tsx cites them
import { loadFrontDoorLive } from '@/lib/liveStopsFrontDoor';
export const dynamic = 'force-dynamic'; // FOOTER-03 (2026-12-09): drawn per request, as / and /about are — the footer reads the front door's one read on each visit, never at build
export const metadata: Metadata = {
  title: PROFESSIONAL_SERVICES_TITLE,
  description: BUILD_PILLAR.paragraphs[0],
};

export default async function ProfessionalServicesPage() {
  const live = await loadFrontDoorLive();
  return (
    <div className="min-h-screen bg-bg-terminal text-text-primary">
      <LandingHeader />
      <main>
        <ServicesSection view="whole" />
      </main>
      <LandingFooter live={live} />
    </div>
  );
}
