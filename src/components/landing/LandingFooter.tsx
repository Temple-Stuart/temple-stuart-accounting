/**
 * FOOTER-02 (Alex, design canvas — his ask, 2026-11-12 22:44 Manila: "… all thats left to touch up is the footer!!!"; the board
 * approved at 23:30: "lets get the hand off! yeet yett! i like it!"; and his footer note of 2026-11-10, which still stands: "Less
 * text. Higher impact. A clean, professional presentation."): THE FOOTER IN THE HERO'S VIOLET. The spec is a file —
 * design-refs/footer-02/Section-Reference.html: "Every value in its stylesheet is the design, and its markup is the footer" — with its
 * README beside it; and under 1024px, since HOME-PHONE-01 (2026-11-16), a second, design-refs/home-phone-01/Footer-Reference.html, whose
 * first stylesheet is that one byte for byte and whose markup adds the three folds ("The spec is a file" said the whole of it until then).
 * This file renders that markup, tag for tag — and, since HOME-PHONE-01 (2026-11-16), the three folds, each drawn by FooterFold.tsx ("This file renders
 * that markup, tag for tag" said the whole of it until then) — each class the reference's behind the house prefix (.ft → .ts-ft,
 * .ft-link__stop → .ts-ft-link__stop, …); the rules are the reference's own, ported to src/app/globals.css's FOOTER-02 block, and at the
 * block's foot, since HOME-PHONE-01 (2026-11-16), design-refs/home-phone-01's second stylesheet ("the rules are the reference's own" said the whole of them
 * until then). The design adds no word: every word and link is one this footer had. FOOTER-03 (Alex, 2026-12-09): Our Story's stops are the front door's read the page hands in (`live`), and the one line a failed read adds is the front door's own (LIVE_STOPS_UNREAD, src/lib/wasHereWords.ts) — the trip log's rows (WAS_HERE), and no such line, until then.
 *   · THE LOCKUP opens it — the top bar's gold crest and wordmark, a link to /. Both are read from src/lib/brandLockup.ts, never from
 *     LandingHeader.tsx: that file is 'use client', and this one is a server component on three pages (below; six since HOME-PAGES-01, 2026-11-14).
 *   · THE FOUR COLUMNS stand as they did — each a <div> with its hook (data-footer-story, -services, -socials, -record), its label a
 *     <p>, its links a <ul>, and in OUR STORY, SERVICES and THE RECORD a fold's row between the two since HOME-PHONE-01 (2026-11-16:
 *     FooterFold.tsx draws the row and the <ul>, the links this file hands it; under 1024px the row stands in for the label, and the
 *     links are drawn only while it is open — "its label a <p>, its links a <ul>" was all of each column until then) — every word and
 *     href from src/lib/footerWords.ts, in its order. OUR STORY draws each stop in two parts:
 *     storyLinkParts splits the label at its " | ", and a space stands between the two spans, so the link reads "Stop 1 Canggu, Bali"
 *     (the row draws no space for it: its parts stand 10px apart). A label without exactly one " | " is refused by name — no guess,
 *     no fallback. Each social's icon and each ↗ is aria-hidden and drawn in currentColor; the ↗ ends only the Record links marked
 *     external.
 *   · UNDER THEM: a hairline; the disclaimer, word for word, left-aligned now; then one row — © and PRICING · TERMS · PRIVACY ·
 *     CONTACT, on their targets.
 * THE MARKUP'S ONE DIFFERENCE from the reference's: the crest's src (and, since HOME-PAGES-01, 2026-11-14, three hrefs: the reference keeps /#stop-0, /#modules and /#services where src/lib/footerWords.ts now hands /about, /financial-software and /professional-services; and, since HOME-PHONE-01, 2026-11-16, the three folds, which design-refs/home-phone-01/Footer-Reference.html draws: against that file's footer the differences are the crest's src and the three lists' ids, which the rows' aria-controls name — ts-ft-story, ts-ft-services and ts-ft-record here, ft-story, ft-services and ft-record there, the house prefix). The reference reads the file from its own place in the repo
 * (../../public/brand/temple-stuart-crest-gold.png); the app serves public/ at its root, so the mark is BAR_MARK_SRC's /brand/….
 * WHAT STAYS: every word and href; the five SVG paths, byte for byte; a plain <a> with target="_blank" rel="noopener noreferrer" on
 * every link that leaves the site (CONTACT's mailto a plain <a> too); the five mounts (eight since HOME-PAGES-01, 2026-11-14: the three sections' own pages). NEXT/LINK FOR EVERY LINK THAT STAYS ON THE SITE —
 * the lockup's, the columns', PRICING, and TERMS and PRIVACY, plain <a> until FOOTER-02 (the brief: "Links that stay on the site use
 * next/link") — REELS-01b (2026-12-22): BUT ONE KIND, a link to a page that answers with a policy of its own (the link's ownPolicy mark, src/lib/footerWords.ts: OUR STORY's link to a stop's page — next.config.ts, its /my-trip/:id rule). That one is a plain <a> in the same tab, so the browser loads the page whole, under that policy: a policy arrives with a document's response and governs that document (W3C, Content Security Policy Level 3), and next/link loads no new document — it changes the page in place (Next.js, "Linking and Navigating", client-side transitions), under the policy of the page the visitor came from, which names no Instagram host, so a stop's reel frames were refused until the page was loaded whole. Through next/link too, until then. WHAT GOES: the solid bg-brand-purple band, the Tailwind classes that drew it, their two inline notes (LANDING-V3's below).
 *
 * HOME-PHONE-01 (Alex's brief, 2026-11-16 01:42 Manila — his ask: "ok i sent it now what about the footer"; the phone footer approved on
 * the design canvas with the home page's boards, 2026-11-14 at 20:01 and, corrected, at 20:41 Manila): THE FOOTER ON A PHONE. The spec is
 * design-refs/home-phone-01/Footer-Reference.html, with its README beside it: its footer is the one above, but for three folds. Under
 * 1024px OUR STORY, SERVICES and THE RECORD fold, and the socials close the columns as five marks; from 1024px the footer is FOOTER-02's.
 * Its rules end FOOTER-02's block in src/app/globals.css; the fold is src/components/landing/FooterFold.tsx.
 * THE BRIEF'S RULINGS BUILT HERE:
 *   a. "THREE COLUMNS FOLD UNDER 1024PX. In Our Story, Services and The Record, a button of type button stands between the column's
 *      name and its list. It holds the name in a span of the label's class and the reference's caret, with aria-expanded, and
 *      aria-controls naming its list: ts-ft-story, ts-ft-services and ts-ft-record. A press opens that column's links and a second press
 *      closes them. All three start closed, and any number can be open. Under 1024px the row stands in for the name; from 1024px the row
 *      is never drawn and the name stands as it does today." — each of the three columns keeps its <p> and hands its links to a
 *      FooterFold, which draws the row and the <ul>; the socials' column draws its own <ul>, as it did.
 *   c. "THE FOOTER STAYS A SERVER COMPONENT, WITH ONE CLIENT ISLAND. A fold's state lives in FooterFold.tsx, a client component that
 *      draws the row and the list it opens. LandingFooter.tsx hands it the column's name, the list's id and class, and the links, which
 *      LandingFooter.tsx still draws. That state is React's alone: nothing is kept in storage or in the URL. A folded list carries
 *      data-folded, which the stylesheet reads under 1024px only. The tests reach each open state through a pure view that the stateful
 *      fold draws, so it renders on the server; the audit names that view's shape, the smallest by the pins it moves." — this file
 *      carries no directive still, and hands each fold four props: label, id, listClassName and its links as children, each row drawn by
 *      row() below as it was. FooterFold.tsx is its one client module; its other imports are the plain modules they were.
 *   d. "NOT ONE WORD IS NEW. A fold's name is its column's label from src/lib/footerWords.ts, read where LandingFooter.tsx reads it today,
 *      and the three ids are the only strings added." — each fold's label is the FOOTER_*_LABEL this file imports from the words leaf
 *      and draws in the column's <p>; the three ids are typed once each, on the fold.
 *   f. "WHAT THE FOLDS MAKE FALSE IS RE-SAID BESIDE IT, dated. Among them is any sentence saying that LandingFooter.tsx renders
 *      footer-02's markup tag for tag, that a column is its name and its list and nothing else, that a phone draws every column's links,
 *      that the footer imports plain modules only, or that two column classes are worn without a rule. If the legal links' lines move,
 *      GUEST_ROUTES re-cites them in its rows for /how-pricing-works, /privacy and /terms, newest first, as FOOTER-02 re-cited them.
 *      Apart from those, a line that a test or a law cites by its number stays on that number, and Landing.tsx keeps its 815 lines." —
 *      five sentences above, each re-said where it stands and dated. The legal links moved down with this note and the fold's import, so
 *      scripts/assert-tool-registry.ts re-cites their lines in GUEST_ROUTES (footer01 T8 reads them by content).
 *
 * Every note below is history: it says how the footer stood until FOOTER-02.
 *
 * LandingFooter (FD-1d) — extracted from Landing.tsx; REPAINT-2 (Direction C):
 * a SOLID aubergine band (bg-brand-purple, cream ink) closing the cream page —
 * the panel base retired with the dark landing. Mono micro-labels,
 * token-native, zero hex. Shared by the Landing and every /modules page.
 *
 * Carries the CPA disclaimer (copy verbatim from page.tsx :202-207) — legal
 * boilerplate that belongs on every marketing surface, including the Tax
 * module page. Legal links + Pricing carry over.
 *
 * Social row reused from Footer.tsx :14-29 (app footer) — icons, hrefs,
 * rel/target byte-identical; REPAINT-2 re-inks the socials cream/70 with
 * hover to full cream on the aubergine band.
 *
 * FOOTER-01 (Alex, 2026-11-08 15:11 + 16:18; board K tag 17): two columns join the footer ABOVE the disclaimer —
 * THE BLOG (the home page's four sections, then every written trip post) and THE RECORD (the 14 steps; the code,
 * built in public). Every word and href from src/lib/footerWords.ts; the posts from src/lib/tripPosts.ts, in their
 * order, so a new post adds its own link. The disclaimer, ©, the five social icons and PRICING · TERMS · PRIVACY ·
 * the email are unchanged — in their order, with their classes. This file is a server component under /pricing,
 * /my-trip/[id] and /how-it-works, and part of the client bundle under / (Landing.tsx) and the /modules pages
 * (ModulePageClient.tsx), both 'use client' — so the post list ships to the browser there.
 *
 * HOME-FINISH-02 (Alex's brief "HOME-FINISH | Temple Stuart Homepage Copy, Layout & Footer", 2026-11-10 20:56, with his footer
 * note of 20:53 — "Less text. Higher impact. A clean, professional presentation."): THE FOOTER IN FOUR COLUMNS, above the
 * disclaimer — two by two on a phone, four across from lg:
 *   · OUR STORY  — Stop 0, then one link per stop — FOOTER-03 (2026-12-09): per card of the read the page hands in (`live`, src/lib/liveStopsFrontDoor.ts), in the cards' order; in the trip log, in trip order, until then (the list passed in was WAS_HERE,
 *                  src/lib/wasHere.ts — every stop has a page, written up or not; a stop added to the log adds itself); when the read could not be made, Stop 0, then the front door's own line, LIVE_STOPS_UNREAD, as the list's last row;
 *   · SERVICES   — the three pillars under "What We Do", each landing on its section of the home page;
 *   · SOCIALS    — the five accounts, each icon beside its name: the same five hrefs, the same SVGs and the same
 *                  target/rel as the icon-only row the bar held until now (that row and its "·" left the bar);
 *   · THE RECORD — the 14 steps, the code, the licence.
 * Every word and href is src/lib/footerWords.ts's; this file types the icons (an icon is not a word) and the bar. THE BLOG
 * left: its links to Book travel, Events and My trip and the post titles are not in the footer now, and src/lib/tripPosts.ts
 * is no longer imported here. BELOW the columns: the disclaimer, word for word; then one row — © and PRICING · TERMS ·
 * PRIVACY · CONTACT, on their existing targets (the mailto reads CONTACT; it read the address until now). The column
 * link wears lg:min-h-0 lg:py-1: eleven 44px rows would stand 484px tall on a desktop — the 44px touch height stays
 * below lg. The solid purple stays.
 *
 * LANDING-V3 (spec :335-343) — the note that stood over the bottom row until FOOTER-02: the hybrid mono row — © left;
 * socials (Alex's standing ruling: KEPT, re-seated in the row's rhythm) + the spec's mono links right. The TS tile died
 * (spec has none); link labels are the spec's own strings. Spec inks: © #9C90C2 → text-white/60; links #E0D9F2 →
 * text-white/80 hover:text-white. HOME-FINISH-02 (2026-11-10): the socials left this row for their own column above, each
 * with its name (the five icon-only links and the "·" after them stood here, before PRICING); the last link reads CONTACT —
 * the same mailto, which read ASTUART@TEMPLESTUART.COM until now.
 */

import type { ReactNode } from 'react';
import Link from 'next/link';
import type { FrontDoorLive } from '@/lib/liveStopCards'; import { LIVE_STOPS_UNREAD } from '@/lib/wasHereWords';
import { BAR_MARK_SRC, BAR_WORDMARK } from '@/lib/brandLockup';
import {
  FOOTER_RECORD_LABEL, FOOTER_RECORD_LINKS, FOOTER_SERVICES_LABEL, FOOTER_SERVICES_LINKS, FOOTER_SOCIALS, FOOTER_SOCIALS_LABEL, FOOTER_STORY_LABEL,
  footerStoryLinks, storyLinkParts, type FooterLink, type SocialName,
} from '@/lib/footerWords';
import FooterFold from './FooterFold';

/**
 * The five socials' icons — each SVG's path, moved here byte for byte from the bar's icon row. The one <svg> around a path is the
 * reference's (FOOTER-02): .ts-ft-link__icon, currentColor, the 24-unit box, aria-hidden — the same on all five, drawn where the link
 * is drawn (w-4 h-4, and hidden from nothing, until then). Keyed by the name the words leaf gives each account (SocialName), so an
 * account with no icon here does not compile. Plain strings: this module builds no markup when it loads.
 */
const SOCIAL_ICON_PATHS: Readonly<Record<SocialName, string>> = {
  Instagram: 'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z',
  TikTok: 'M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z',
  YouTube: 'M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  X: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  LinkedIn: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
};

/** FOOTER-02: the small ↗ that ends a Record link leaving the site — the reference's own arrow, a 16-unit box, stroked in currentColor. */
const OUT_ARROW_PATH = 'M5 11 11 5M6 5h5v5';

/** A column's row: one that stays on the site through next/link — REELS-01b (2026-12-22): unless its page answers with a policy of its own (the link's ownPolicy mark): then a plain <a> in the same tab, no target and no rel, so the browser loads that page whole (through next/link too, until then); one that leaves it in a new tab. What the row draws is handed in. */
const row = (link: FooterLink, drawn: ReactNode) => (
  <li key={link.href}>
    {link.external ? (
      <a className="ts-ft-link" href={link.href} target="_blank" rel="noopener noreferrer">{drawn}</a>
    ) : (
      link.ownPolicy ? <a className="ts-ft-link" href={link.href}>{drawn}</a> : <Link className="ts-ft-link" href={link.href}>{drawn}</Link>
    )}
  </li>
);

export default function LandingFooter({ live }: { live: FrontDoorLive }) {
  return (
    <footer className="ts-ft">
      <div className="ts-ft__inner">
        <Link className="ts-ft-brand" href="/">
          <img className="ts-ft-brand__mark" src={BAR_MARK_SRC} alt="" />{/* eslint-disable-line @next/next/no-img-element */}
          <span className="ts-ft-brand__name">{BAR_WORDMARK}</span>
        </Link>
        <div className="ts-ft-columns">
          <div className="ts-ft-column ts-ft-column--story" data-footer-story>
            <p className="ts-ft-label">{FOOTER_STORY_LABEL}</p>
            <FooterFold label={FOOTER_STORY_LABEL} id="ts-ft-story" listClassName="ts-ft-list ts-ft-list--stops">
              {footerStoryLinks(live.read ? live.cards : []).map((link) => {
                const { stop, place } = storyLinkParts(link.label);
                return row(link, <><span className="ts-ft-link__stop">{stop}</span>{' '}<span className="ts-ft-link__place">{place}</span></>);
              })}{!live.read && <li data-footer-story-unread><p className="ts-ft-disclaimer">{LIVE_STOPS_UNREAD}</p></li>}
            </FooterFold>
          </div>
          <div className="ts-ft-column ts-ft-column--services" data-footer-services>
            <p className="ts-ft-label">{FOOTER_SERVICES_LABEL}</p>
            <FooterFold label={FOOTER_SERVICES_LABEL} id="ts-ft-services" listClassName="ts-ft-list">{FOOTER_SERVICES_LINKS.map((link) => row(link, <span>{link.label}</span>))}</FooterFold>
          </div>
          <div className="ts-ft-column ts-ft-column--socials" data-footer-socials>
            <p className="ts-ft-label">{FOOTER_SOCIALS_LABEL}</p>
            <ul className="ts-ft-list">
              {FOOTER_SOCIALS.map((social) => (
                <li key={social.href}>
                  <a className="ts-ft-link" href={social.href} target="_blank" rel="noopener noreferrer">
                    <svg className="ts-ft-link__icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={SOCIAL_ICON_PATHS[social.name]} /></svg>
                    <span>{social.name}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div className="ts-ft-column ts-ft-column--record" data-footer-record>
            <p className="ts-ft-label">{FOOTER_RECORD_LABEL}</p>
            <FooterFold label={FOOTER_RECORD_LABEL} id="ts-ft-record" listClassName="ts-ft-list">
              {FOOTER_RECORD_LINKS.map((link) => row(link, (
                <>
                  <span>{link.label}</span>
                  {link.external && <svg className="ts-ft-link__out" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={OUT_ARROW_PATH} /></svg>}
                </>
              )))}
            </FooterFold>
          </div>
        </div>
        <div className="ts-ft-rule" />
        <p className="ts-ft-disclaimer">
          Temple Stuart is not a CPA firm, tax preparer, or licensed financial advisor.
          All tax figures generated by this platform are estimates for informational purposes only
          and must be verified by a qualified tax professional before filing.
          Use of this software does not constitute tax advice.
        </p>
        <div className="ts-ft-bottom">
          <p className="ts-ft-copy">© 2026 TEMPLE STUART, LLC</p>
          <div className="ts-ft-legal">
            <Link href="/how-pricing-works" className="ts-ft-legal__link">PRICING</Link>
            <Link href="/terms" className="ts-ft-legal__link">TERMS</Link>
            <Link href="/privacy" className="ts-ft-legal__link">PRIVACY</Link>
            <a href="mailto:astuart@templestuart.com" className="ts-ft-legal__link">CONTACT</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
