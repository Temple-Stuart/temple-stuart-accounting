import Link from 'next/link';
import LandingHeader from '@/components/landing/LandingHeader';
import LandingFooter from '@/components/landing/LandingFooter'; import { loadFrontDoorLive } from '@/lib/liveStopsFrontDoor'; // FOOTER-03 (2026-12-09): the front door's one read, for the footer's Our Story — on this line, so no line below moves
import PlansSection from '@/components/offer/PlansSection';

/**
 * /pricing — THE OFFER, rendered; no redirect. A public server page (middleware
 * PUBLIC_PATHS keeps the entry).
 *
 * OFFER-01 (2026-09-23): this page showed the SAME builder's view the landing
 * did — heroCountsLine's "Twenty-five tools, counted: …" over two <OfferCard/>s
 * whose tools wore the loop's beat vocabulary, and a "FREE WITH AN ACCOUNT" grid
 * of registry rows. It now renders the ONE plans section the landing renders, so
 * the two public selling surfaces show one offer in one anatomy: three cumulative
 * plans, an audience and a relationship line each, a real-but-empty price slot,
 * and one comparison table of collapsed capability groups. Every word and every
 * cell derives from src/lib/offer/plans.ts and the tool registry.
 *
 * The door here is a LINK (a server component cannot hand a click handler to a
 * client one): "Join early access" goes to the front door, whose hero opens
 * account creation. Zero authed calls, zero paid calls, zero database reads, and
 * — now that no Stripe price id is read here — zero env reads. FOOTER-03 (Alex, 2026-12-09): one read now — the footer's Our Story is the front door's (loadFrontDoorLive, src/lib/liveStopsFrontDoor.ts: the owner's rows through the one loader, kept 60 seconds, the cards' facts alone; no session read, no paid call) — so the page is drawn per request (`dynamic`, at its foot), never at build; zero database reads until then.
 */
export default async function PricingPage() {
  const live = await loadFrontDoorLive(); return (
    <div className="min-h-screen bg-bg-terminal text-text-primary">
      <LandingHeader />
      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-10" data-pricing>
        <PlansSection door={{ kind: 'link', href: '/' }} headingId="plans" />
        <p className="mt-8 text-xs text-text-muted">
          <Link href="/how-pricing-works" className="text-brand-purple hover:text-brand-purple-hover">What it costs to run each module →</Link>
        </p>
      </main>
      <LandingFooter live={live} />
    </div>
  );
}
export const dynamic = 'force-dynamic'; // FOOTER-03 (2026-12-09): never built once — the footer reads the front door's one read on each visit, as / and /about do; at the foot, so :34 stays where the plan law's note cites it
