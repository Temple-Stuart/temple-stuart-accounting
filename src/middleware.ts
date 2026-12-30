import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

/**
 * Verify HMAC-signed cookie in Edge runtime using Web Crypto API.
 * Returns the email if valid, null if tampered or malformed.
 */
async function verifyCookieEdge(cookieValue: string): Promise<string | null> {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;

  const lastDot = cookieValue.lastIndexOf('.');
  if (lastDot === -1) return null;

  const email = cookieValue.substring(0, lastDot);
  const signature = cookieValue.substring(lastDot + 1);

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureBuffer = await crypto.subtle.sign('HMAC', key, encoder.encode(email));
  const expected = Array.from(new Uint8Array(signatureBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');

  // Timing-safe comparison
  if (signature.length !== expected.length) return null;
  let result = 0;
  for (let i = 0; i < signature.length; i++) {
    result |= signature.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  if (result !== 0) return null;

  return email;
}

/**
 * Middleware: Protect app routes.
 * Public: /, /api/auth/*, static assets
 * Protected: /hub, /dashboard, /brokerage, /trade-log, /business, etc.
 */

const PUBLIC_PATHS = [
  '/',
  // RELIC-RETIRE: '/admin', '/api/admin/verify' and '/api/admin/users' left
  // this list when their routes were deleted — /owner (requireAdmin) is the
  // one owner surface.
  '/api/auth',
  '/_next',
  '/favicon.ico',
  // SELL-02: /pricing renders THE OFFER (src/lib/offer.ts) as a public server
  // page — no redirect, no authed call, no paid call; guests reach it directly. FOOTER-03 (2026-12-09): drawn per request now, its footer's Our Story the front door's one read (src/lib/liveStopsFrontDoor.ts loadFrontDoorLive — the owner's rows through the one loader, kept 60 seconds, the cards' facts alone, read on the server): no session read, no paid call.
  '/pricing',
  // FD-0: the cost-transparency page the landing header links (page.tsx:109) —
  // a static server component: zero authed calls, zero paid external calls
  // (its only imports are next/link + the pure constants in
  // src/config/pricing-costs.ts; audited in full). Without this entry the
  // landing's own Pricing link 307-bounced guests back to '/'.
  '/how-pricing-works',
  // PIPELINE-PAGE-01 (Alex, 2026-11-09): /how-it-works — the pipeline header and its 14 steps, moved whole from the
  // home page; the home page's door and every old /#deck-NN link lead here. SAFE BY CONSTRUCTION: a static server page
  // (src/app/how-it-works/page.tsx) over a client view with no data path (PipelineDeck.tsx) — no route handler under
  // it, no fetch, no paid API, no database read, no env read, no session read; its imports are LandingHeader,
  // LandingFooter, the deck and the pure leaves the deck reads. isPublic's rule is p or p + '/', and nothing lives
  // under /how-it-works but the page itself. Next to /how-pricing-works, so '/my-trip' stays the list's last entry. FOOTER-03 (2026-12-09): no longer static — drawn per request, its footer's Our Story the front door's one read (src/lib/liveStopsFrontDoor.ts loadFrontDoorLive — the owner's rows through the one loader, kept 60 seconds, the cards' facts alone, read on the server); still no route handler under it, no fetch, no paid API, no env read, no session read.
  '/how-it-works',
  // HOME-PAGES-01 (Alex's brief, 2026-11-14 — ruling f: "PUBLIC. The three paths join PUBLIC_PATHS, each with a dated note and
  // its proof, as /how-it-works's entry gives one: no route handler under it, no fetch, no paid call, no database read, no
  // session read."): three of the home page's sections on pages of their own, each the section's own component in
  // /how-it-works's shell. Their doors are the footer's links, on every public page that mounts the footer: without these
  // entries each link would 307 a guest back to '/'. Each proof below was read over the whole import closure of the six
  // components the pages mount — 28 files: the 27 the audit read, and this change's own leaf, src/lib/homePages.ts — and
  // src/lib/__tests__/homePages01.test.ts walks that closure again on every run. ONE THING IS THE ROOT LAYOUT'S, on every
  // page of the app, and not these pages' own: the session check on load (src/components/Providers.tsx — GET
  // /api/auth/session, public by '/api/auth' above).
  // Alex's answer to the audit, 2026-11-14: "signed out, each of the three pages makes exactly one request under /api, the
  // root layout's GET /api/auth/session, and none to another origin." FOOTER-03 (2026-12-09): the three pages' footers read the front door's one read (src/lib/liveStopsFrontDoor.ts loadFrontDoorLive — the owner's rows through the one loader, kept 60 seconds, the cards' facts alone, read on the server) — each page drawn per request, the read made before the page is sent, so the browser's requests are as they were; the closure above has that read in it now.
  //
  // /financial-software (HOME-PAGES-01, 2026-11-14) — the Financial Software section
  // (src/components/landing/HowToSection.tsx; the home page keeps its own mount). SAFE BY CONSTRUCTION: a static server
  // page (src/app/financial-software/page.tsx) over a client section with no data path — its only state is two React
  // booleans — no route handler under it, no fetch, no paid API, no database read, no env read, no session read; its
  // imports are LandingHeader, the section, LandingFooter and the pure leaves they read (the plans, the offer, the sheet
  // and the tool registry: data and laws — the registry's /api/… paths and schema names are citations inside strings,
  // never calls). Each plan's button is a link to the front door, as /pricing's is. isPublic's rule is p or p + '/', and
  // nothing lives under /financial-software but the page itself; '/f', below, is /f and /f/… only and never covered this
  // path. FOOTER-03 (2026-12-09): drawn per request now, its footer's Our Story the front door's one read (src/lib/liveStopsFrontDoor.ts loadFrontDoorLive — the owner's rows through the one loader, kept 60 seconds, the cards' facts alone, read on the server): no session read, no paid call.
  '/financial-software',
  // /professional-services (HOME-PAGES-01, 2026-11-14) — the Professional Services section
  // (src/components/landing/ServicesSection.tsx; the home page keeps its own mount). SAFE BY CONSTRUCTION: a static server
  // page (src/app/professional-services/page.tsx) over a client section with no data path — its only state is the picked
  // door — no route handler under it, no fetch, no paid API, no database read, no env read, no session read; its imports
  // are LandingHeader, the section, LandingFooter and the pure leaves they read — and, since HOME-SERVICES-02 (2026-11-16), the proposal form's hook (src/hooks/useProposalForm.ts), whose one fetch, the form's POST to /api/proposals (public by its own entry above), this page never makes: the whole view draws no form (Alex's answer to that brief's audit, A). Its six pictures are files under
  // public/brand/services; its one link is the proposal form's page with the door picked (/work-with-me?need=<key>),
  // public by its own entry below. isPublic's rule is p or p + '/', and nothing lives under /professional-services but the
  // page itself. FOOTER-03 (2026-12-09): drawn per request now, its footer's Our Story the front door's one read (src/lib/liveStopsFrontDoor.ts loadFrontDoorLive — the owner's rows through the one loader, kept 60 seconds, the cards' facts alone, read on the server): no session read, no paid call.
  '/professional-services',
  // /about (HOME-PAGES-01, 2026-11-14) — About Us and, under it, Our Story (src/components/landing/StopZeroSection.tsx,
  // WasHereSection.tsx; the home page keeps its own mount of Our Story, and of About Us one band in the letter's seat — HOME-TRIM-01, 2026-11-15: "the home page keeps its own mount of each" until then). SAFE BY CONSTRUCTION: a server page
  // (src/app/about/page.tsx) rendered on every request for one reason — the day: it computes the UTC calendar date once,
  // with the front door's own expression (src/app/page.tsx), and hands it to the trip log — over two client sections with
  // no data path of their own: no route handler under it, no fetch, no paid API, no session read (it
  // calls neither cookies() nor headers()); its imports are LandingHeader, the two sections, LandingFooter and the pure
  // leaves they read — and, since HOME-LIVE-01 (Alex, 2026-12-05), the front door's read (src/lib/liveStopsFrontDoor.ts), which is no pure leaf. THE RULING CHANGED THAT DAY: until then the list above also said "no database read, no env read", and the page read nothing but the clock. Now /about READS THE DATABASE, in one place: beside the day it awaits loadFrontDoorLive for the live stops Our Story lists after the typed ones — the owner's own Time sheet rows, through BLOG-LIVE-01's one loader and nothing else (src/lib/liveStopsLoad.ts: the one account by adminUserId(), an env read of the loader's own, as it stood; the sheet's own two functions; kept 60 seconds under one fixed key; nothing of a request in it — no path, cookie, header or query a visitor sends reaches the read). No query, no route, no env variable and no paid call is added, and nothing is written; twelve facts a stop leave the server (src/lib/liveStopCards.ts). When the read throws, the page still draws the typed stops and says the newest stops could not be read (HARD GATE 2: the one catch, in that file). The prefix still covers the page alone. The trip photos are files under public/was-here, and each card's link is its stop's page, public by
  // '/my-trip' below. isPublic's rule is p or p + '/', and nothing lives under /about but the page itself. FOOTER-03 (2026-12-09): its footer reads nothing more than the read it already makes — the one loadFrontDoorLive above, handed to the footer as `live`.
  '/about',
  // FD-1d: the nine /modules/<pillar> info pages — static marketing surfaces (eight since WORKLOG-01b, 2026-12-22: the Projects deck came down; /modules/projects answers not found)
  // (Bloomberg header → the pillar's showcase deck → access block → footer).
  // Safety proof, audited per deck: all nine decks + the TabShowcases wrappers
  // contain ZERO on-load fetches, ZERO paid calls, ZERO authed reads (the
  // Jul-16 showcase discipline, TabShowcases.tsx:7-9; the decks' live mounts —
  // HubCalendar demoEvents guard, the Books/Tax mounted components — are
  // fetch-free by the same rulings; the one fetch in the system is
  // LockedTabCard's CLICK-initiated checkout POST, whose route 401s guests).
  // Prefix-matching makes every /modules/* segment public — acceptable ONLY
  // because the [pillar] route 404s unknown ids and renders static marketing. FOOTER-03 (2026-12-09): each now reads the front door's one read (src/lib/liveStopsFrontDoor.ts loadFrontDoorLive — the owner's rows through the one loader, kept 60 seconds, the cards' facts alone, read on the server), once, for its footer's Our Story — a known pillar's page alone: no session read, no paid call.
  '/modules',
  // ROUTE-1: the eight real tab URLs — the SAME public surface bare '/' (and
  // the old /?tab=<x> deep links, which '/' served publicly) always exposed:
  // HomeClient's guest view (pointer cards + the guest-functional travel
  // search). Without these, the forever-redirect (/?tab=travel → /travel)
  // would 307-bounce guests to the Landing and kill every old deep link.
  // Guest loads make zero authed/paid calls (client-side /api/auth/me
  // branches — the FD-2 posture). '/compliance' is deliberately ABSENT: that
  // path is the auth-walled cockpit page (the ROUTE-1 collision, pending
  // Alex's ruling), and the Compliance tab keeps its legacy /?tab= URL.
  '/runway',
  '/travel',
  '/routines',
  '/projects',
  '/content',
  '/trade',
  '/books',
  '/tax',
  '/api/stripe/webhook',
  // STATUS-01 (2026-09-26): the LiteAPI booking webhook — the vendor holds no
  // session; the route's own token check (LITEAPI_WEBHOOK_TOKEN, constant-time)
  // is the gate, before a byte is stored. The stripe webhook's convention.
  '/api/webhooks/liteapi', '/api/webhooks/github', // WORKLOG-01c (Alex, 2026-12-22): GitHub's deliveries, public BY RULING, beside LiteAPI's and on its line, so that no line below moves (src/app/api/operations/stop-days/route.ts and stop-summary/route.ts cite isPublic and the bypasses by number) — GitHub holds no session; each account's own address (/api/webhooks/github/<key>) and GitHub's signature under that account's own secret, checked over the raw bytes before any write, are the gate (src/app/api/webhooks/github/[hook]/route.ts; the ownership law lists it as a public writer with its two guards). isPublic's rule is p or p + '/', so this entry covers nothing else: the account's own routes (/api/worklog/github and its secret) stay behind the cookie.
  '/api/inngest',
  '/opengraph-image',
  '/terms', // SERVICE-PAY-01 (Alex, design canvas, 2026-12-29): and under it /terms/services, the terms of the services on the guest home page, a static page
  '/privacy',
  // Public travel surface (PR-G-public-paths) — a LOGGED-OUT guest must call these
  // with NO account. Each is guarded: the search/booking routes have per-IP
  // rateLimit + a durable daily cap (PR-3/H1/A1/V2/G2); the location lists are
  // rate-limited cheap reads (PR-loc-1). Without these, middleware redirects a
  // guest's fetch to '/', which returned no data (the "Countries unavailable" bug
  // + would break guest search/booking next). Additive — exact paths only.
  '/api/travel/hotels/search',
  '/api/travel/hotels/content',
  '/api/travel/hotels/reviews',
  '/api/travel/activities/search',
  '/api/travel/transfers/search',
  '/api/travel/visa/check',
  '/api/travel/locations/countries',
  '/api/travel/locations/cities',
  '/api/travel/liteapi/prebook',
  '/api/travel/liteapi/book',
  // PR-FL-2: LiteAPI flight search + verify — same public guest-ok posture as
  // the search routes above. Each is guarded per-IP (rateLimit) + metered
  // against the 'liteapi' durable daily provider cap BEFORE the paid call.
  '/api/travel/liteapi/flights/search',
  '/api/travel/liteapi/flights/verify',
  // PR-FL-3: flight prebook (checkout-session creation) — public guest-ok like
  // the hotel prebook above; per-IP rateLimit + the tight 'flightprebook'
  // durable daily cap BEFORE the paid call. Returns the browser's Stripe
  // card-collection context; card data never touches our server.
  '/api/travel/liteapi/flights/prebook',
  // PR-FL-5: flight booking completion — public guest-ok like the hotel book
  // above (booking is never locked); per-IP rateLimit (money window) + the
  // tight 'liteapiflightbooking' durable daily cap BEFORE the paid call.
  // Idempotent upstream per prebookId.
  '/api/travel/liteapi/flights/book',
  // PR-FL-6a: the lane-flag read — a static config field (zero provider calls,
  // zero DB, zero user data) telling the public search surface which flights
  // rail to drive. Nothing to cap; guests need it before any search.
  '/api/travel/flights/lane',
  // Payment-SDK return page — renders the guest checkout UI only; NO paid API
  // calls on load. Its only money call is the user-submitted POST to
  // /api/travel/liteapi/book, which is public + rate-limited + daily-capped
  // (guest checkout posture, D2). Without this entry, a logged-out guest
  // returning from the hosted payment was 307-bounced to '/' and never
  // finalized the booking.
  '/booking/confirm',
  // FL-4c (2026-09-23): the flights analogue. LiteAPI's documented payment rail
  // REDIRECTS on success, so a guest who just paid must be able to land here.
  '/booking/flight-confirm',
  // GUEST-01 (2026-09-29): a guest manages a booking made without an account. The
  // page is a client form — one on-load GET of /api/guest/booking (a 401 before any
  // read when no session is open), zero paid calls; the lookup is the user-submitted
  // POST below. Standalone: no AppLayout, which would send a guest to '/'.
  '/booking/manage',
  // GUEST-01: the lookup — the reference and the manage code from the guest's own
  // email. No paid call, no vendor, no email, no write (the rate limiter's counter
  // aside); no IP is refused; 10/IP then 5/reference per 15 min BEFORE any read; every
  // failure the same 404 and the same line. Its /end sibling clears the cookie only.
  '/api/guest/session',
  // GUEST-01: the one booking a verified guest session names — the signed cookie first
  // (401 before any read), then that reservation alone, still a guest's, the vendor's
  // side only; read-only, no vendor call, never cached.
  '/api/guest/booking',
  // GUEST-02 (2026-09-30): the prefix also serves /api/guest/booking/cancel — the session, both limits and the guest's row before the one cancel flow; never cached.
  // PROPOSAL-FORM: the public project-proposal form page — a static client
  // form (zero on-load fetches, zero authed reads, zero paid calls); its only
  // network call is the user-submitted POST below. Guests are the audience.
  '/work-with-me',
  // PROPOSAL-FORM: public BY RULING: DB-write only, no paid API, rate-limited
  // + honeypot (the route's own order: honeypot → per-ip_hash rateLimit 5/hr →
  // zod → insert; status/owner_notes never client-writable).
  '/api/proposals', // SERVICE-PAY-01 (Alex, design canvas, 2026-12-29): and under it /api/proposals/add, which adds a card or an answer to a request that is kept (its own limit, then the seal of the request); since then the insert is followed by one letter, to the owner alone
  // CRM-02 (Alex, 2026-11-07): public BY RULING — a customer's own intake form at its own link, /f/<slug>, and as an
  // embed (?embed=1). The only file under src/app/f is [slug]/page.tsx: a server page that reads ONE crm_forms row by
  // its public slug and hands the client nothing of the account beyond the form's title, line and the questions asked
  // (an unknown slug 404s; no authed read, no paid call, no write). Prefix-matching makes every /f/* path public —
  // acceptable because that one page is all there is under it. isPublic's rule is p or p + '/', so this entry covers
  // nothing else: /favicon.ico has its own entry above, and no other path is /f or under /f/. (HOME-PAGES-01, 2026-11-14:
  // "and no other path starts with /f" until then. /financial-software begins with those two characters; it has its own
  // entry above, and this one never matched it.)
  '/f',
  // CRM-02 (Alex, 2026-11-07): public BY RULING — the form's POST, /api/f/<slug>: DB-write only, no paid API, no email.
  // The only file under src/app/api/f is [slug]/route.ts, with the proposal route's guards in the proposal route's
  // order (honeypot → per-ip_hash rateLimit 5/hr → the form by slug → zod → the one insert, user_id the form owner's);
  // the ownership law lists it as a public writer with those guards. isPublic's rule is p or p + '/', so this entry
  // covers nothing else.
  '/api/f',
  // TRIPPOST-01 (2026-11-05): Alex's trip posts, /my-trip/<stop id>. BLOG-LIVE-01 (Alex, 2026-12-04) re-says why the prefix is safe:
  // a typed stop is a page prerendered from the trip's pure leaves, with no read. Any other id is rendered on demand and may read the
  // database — ONE account's rows (adminUserId(): no cookie, header, query or param reaches the read, and the path's id is only compared
  // with the ids the reader worked out), through the Time sheet's own two functions; only rows on the privacy list leave the server,
  // nineteen facts each; the read is kept 60 seconds under one fixed key, so no path makes the database work harder than once a minute.
  // It writes nothing and calls no paid service, and an id that is no stop's is a 404. isPublic's rule is p or p + '/', so this entry
  // covers nothing else: the signed-in /trips stays private. FOOTER-03 (2026-12-09): its footer's Our Story is drawn from the same read — the front door's cards over it (frontDoorLiveOf, src/lib/liveStopsFrontDoor.ts) — never a second read.
  '/my-trip',
];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some(p => pathname === p || pathname.startsWith(p + '/'));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Let public paths through
  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  // PHASE3-3: the audit-ingest callback is a dynamic path
  // (/api/operations/projects/<id>/audit-ingest) the Claude Code Routine POSTs to
  // with NO user cookie. It is NOT open — the route validates a shared-secret bearer
  // (AUDIT_INGEST_SECRET) FIRST as its entire auth boundary. Let only this exact
  // suffix bypass cookie-auth so the token-gated write is reachable.
  if (pathname.startsWith('/api/operations/projects/') && pathname.endsWith('/audit-ingest')) {
    return NextResponse.next();
  }

  // EXEC-1: the exec-ingest callback is a dynamic path
  // (/api/operations/projects/<id>/exec-ingest) the Execute-Task Routine POSTs to with
  // NO user cookie. Same trust model as audit-ingest — the route validates a
  // shared-secret bearer (EXEC_INGEST_SECRET) FIRST as its entire auth boundary. Let
  // only this exact suffix bypass cookie-auth so the token-gated write is reachable.
  if (pathname.startsWith('/api/operations/projects/') && pathname.endsWith('/exec-ingest')) {
    return NextResponse.next();
  }

  // STATUS-01b (2026-09-26): the hourly reservations refresh is invoked by Vercel
  // cron with NO user cookie (a GET carrying `authorization: Bearer <CRON_SECRET>`);
  // the catch-all matcher below would redirect it to "/" before the handler ran.
  // It is NOT open — the route validates the bearer FIRST as its entire auth
  // boundary (500 unconfigured, 401 wrong, before any query). The audit-ingest
  // convention: an EXACT-path bypass, not a PUBLIC_PATHS entry, not a prefix.
  // /api/cron/auto-categorize is deliberately NOT here — whether that job should
  // ever run is a separate decision.
  if (pathname === '/api/cron/reservations-refresh') {
    return NextResponse.next();
  }

  // Check cookie auth — verify HMAC signature (rejects forged cookies)
  const rawCookie = request.cookies.get('userEmail')?.value;
  const verifiedEmail = rawCookie ? await verifyCookieEdge(rawCookie) : null;

  // Check NextAuth session
  const token = await getToken({ req: request, secret: process.env.JWT_SECRET });

  if (!verifiedEmail && !token) {
    // Not authenticated — redirect to landing
    const loginUrl = new URL('/', request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static, _next/image
     * - favicon.ico
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
