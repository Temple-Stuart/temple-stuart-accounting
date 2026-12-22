/**
 * REELS-01b (Alex, 2026-12-22) — THE FOOTER'S LINK TO A STOP'S PAGE IS A PLAIN ANCHOR, SO THE BROWSER LOADS THAT PAGE WHOLE, UNDER ITS OWN
 * POLICY. REELS-01's follow-up.
 *
 * THE CAUSE. A stop's page answers with a policy of its own — the site's, with the reels' frame host added (next.config.ts, its
 * /my-trip/:id rule); every other page answers with the site's, which names no such host. A policy arrives with a document's response and
 * governs that document (W3C, Content Security Policy Level 3). next/link loads no new document: it changes the page in place (Next.js,
 * "Linking and Navigating", client-side transitions), and every page here stands under one root layout. So a move by next/link from any
 * page to a stop's page keeps the policy of the page the visitor came from, and the reel frames are refused until the page is loaded
 * whole. The footer's links to the stops were the one such door; the trip cards and the pager were plain anchors already.
 *
 * THE CHANGE. A footer link may carry a mark, ownPolicy: its page answers with a policy of its own. The link list sets it on each stop's
 * link, and the footer's row draws a marked link as a plain <a> in the same tab. next.config.ts is not changed. What is held here:
 *
 *   B1 THE MARK — footerStoryLinks over made-up cards: Stop 0 holds no ownPolicy key, every stop's link holds ownPolicy true, and over no
 *      card Stop 0 stands alone; no SERVICES and no RECORD link holds one. By source: the type's line, and the mark on the line that calls
 *      tripPostHref.
 *   B2 THE MARK AND THE POLICY AGREE, RUN — next.config.ts's own headers(), each path matched as Next matches it (reels01 P1's way): every
 *      link of the three lists that stays on the site is marked exactly when its path, with no fragment and no query, is answered with a
 *      policy other than the one the home page gets. A marked link whose path gets the site's policy fails; an unmarked link whose path
 *      gets a policy of its own fails — both shown over made-up rules.
 *   B3 THE ROW, RUN on the footer's own element tree — LandingFooter called with a made-up read and the tree walked, for the render cannot
 *      tell a plain <a> from next/link's: a door that stays on the site and whose path has a policy of its own is an element of type 'a'
 *      with the row's class and its href, no target and no rel; every other door that stays is next/link's Link, by identity; every door
 *      that leaves is a plain <a> in a new tab, and CONTACT a plain <a>. Over a failed read: no stop's door, and every door on the site
 *      next/link. By source: the row's line as ruled, once; <Link five times; the file's 214 lines; :205 to :207 as main holds them.
 *   B4 THE MARKUP IS MAIN'S — the footer drawn over the made-up read: each stop's row is one <li> holding one <a class="ts-ft-link"> with
 *      its page's href, its two spans and the space between them, and no target and no rel in the row.
 *
 * Made-up everything: every card here, its id, its place and its number, is invented — the suite's own made-up stops. Source is read
 * through code() and comments() only (the reader law). This file pins this step's own work only (PINS-01). No clock and no live call: no
 * page function is called here.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Link from 'next/link';
import { getPathMatch } from 'next/dist/shared/lib/router/utils/path-match';
import { modifyRouteRegex } from 'next/dist/lib/redirect-status';
import { code, comments } from '../sourceText';
import { FOOTER_RECORD_LINKS, FOOTER_SERVICES_LINKS, footerStoryLinks, storyLinkParts, type FooterLink } from '../footerWords';
import { ABOUT_PATH } from '../homePages';
import { TRIP_POST_BASE, tripPostHref } from '../tripPostWords';
import type { FrontDoorLive, LiveStopCard } from '../liveStopCards';
import LandingFooter from '@/components/landing/LandingFooter';
import FooterFold from '@/components/landing/FooterFold';
import nextConfig from '../../../next.config';

Object.assign(globalThis, { React });

const FOOTER = 'src/components/landing/LandingFooter.tsx';
const WORDS = 'src/lib/footerWords.ts';

const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** React's escaping of text. */
const asHtml = (s: string): string => s.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;');

// ── MADE-UP CARDS ────────────────────────────────────────────────────────────

const NO_LINE = { budgetCents: null, actualCents: null };
const cardOf = (id: string, number: number, city: string, region: string | null, country: string, from: string, to: string): LiveStopCard => ({
  id, number, place: { city, region, country }, from, to, state: 'past', costs: { stay: NO_LINE, ground: NO_LINE, flightIn: NO_LINE }, image: null,
});
/** The suite's own made-up stops: the reels' tests' Port Lark, then two of the footer's tests' — one with a region, one with none. */
const PORT_LARK = cardOf('port-lark-2027-03', 1, 'Port Lark', 'Gull Coast', 'Lowland', '2027-03-04', '2027-03-13');
const TERN = cardOf('tern-point-2031-04', 2, 'Tern Point', 'Gannet Shore', 'Fernmark', '2031-04-02', '2031-04-12');
const QUILL = cardOf('quillon-2031-05', 3, 'Quillon', null, 'Fernmark', '2031-05-01', '2031-05-09');
const CARDS: readonly LiveStopCard[] = [PORT_LARK, TERN, QUILL];
const READ: FrontDoorLive = { read: true, cards: [...CARDS] };
const NO_CARD: FrontDoorLive = { read: true, cards: [] };
const UNREAD: FrontDoorLive = { read: false };

// ── THE POLICY A PATH IS ANSWERED WITH ───────────────────────────────────────

type Rule = { readonly source: string; readonly headers: ReadonlyArray<{ readonly key: string; readonly value: string }>; readonly has?: unknown; readonly missing?: unknown };
const POLICY = 'Content-Security-Policy';

/** next.config.ts's own header rules, as its headers() returns them. */
async function configRules(): Promise<readonly Rule[]> {
  if (nextConfig.headers === undefined) return assert.fail('next.config.ts holds headers()');
  return nextConfig.headers();
}

/**
 * The policy a path is answered with. Each rule's source is matched as Next builds a header rule's matcher (reels01 P1's way:
 * next/dist/server/lib/router-utils/filesystem.js buildCustomRoute); of the rules that match and set the key, the last one's value (Next.js,
 * "headers — Header Overriding Behavior": when two rules match one path and set the same key, the last one wins). A matching rule that
 * also asks for a has or a missing is not decided by its path alone, and no rule that answers no policy is passed over in silence: each
 * fails here by name.
 */
const policyOf = (rules: readonly Rule[], path: string): string => {
  const matching = rules.filter((rule) => getPathMatch(rule.source, { strict: true, removeUnnamedParams: true, regexModifier: (regex: string) => modifyRouteRegex(regex) })(path) !== false);
  for (const rule of matching) assert.ok(rule.has === undefined && rule.missing === undefined, `${rule.source}: a rule decided by its path alone`);
  const values = matching.flatMap((rule) => rule.headers.filter((header) => header.key.toLowerCase() === POLICY.toLowerCase()).map((header) => header.value));
  if (values.length === 0) return assert.fail(`${path}: no rule answers it with a policy`);
  return values[values.length - 1];
};

/** A link's path on the site: its href with no fragment and no query. */
const pathOf = (href: string): string => {
  assert.ok(href.startsWith('/') && !href.startsWith('//'), `${href}: an address on the site`);
  return href.split('#')[0].split('?')[0];
};

/**
 * Where the mark and the policy part, one line each: a link that stays on the site and is marked while its path is answered with the
 * policy the home page gets, or is unmarked while its path is answered with another.
 */
const partings = (rules: readonly Rule[], links: readonly FooterLink[]): string[] => {
  const site = policyOf(rules, '/');
  return links.filter((link) => link.external !== true).flatMap((link) => {
    const own = policyOf(rules, pathOf(link.href)) !== site;
    if (link.ownPolicy === true && !own) return [`${link.href}: marked, and its path is answered with the site's policy`];
    if (link.ownPolicy !== true && own) return [`${link.href}: unmarked, and its path is answered with a policy of its own`];
    return [];
  });
};

// ── B1 · THE MARK ────────────────────────────────────────────────────────────

test('B1 THE MARK — footerStoryLinks over made-up cards: Stop 0 holds no ownPolicy key, every stop\'s link holds ownPolicy true, and over no card Stop 0 stands alone; no SERVICES and no RECORD link holds one; by source, the type\'s line and the mark on the line that calls tripPostHref', () => {
  const links = footerStoryLinks(CARDS);
  assert.equal(links.length, CARDS.length + 1, 'Stop 0, then a link per card');
  assert.equal(links[0].href, ABOUT_PATH, 'Stop 0: About Us\'s page');
  assert.deepEqual(Object.keys(links[0]).sort(), ['href', 'label'], 'Stop 0 holds no ownPolicy key: /about answers with the site\'s policy');
  links.slice(1).forEach((link, i) => {
    assert.equal(link.href, tripPostHref(CARDS[i].id), `${CARDS[i].id}: its page`);
    assert.equal(link.ownPolicy, true, `${CARDS[i].id}: marked — its page answers with a policy of its own`);
    assert.deepEqual(Object.keys(link).sort(), ['href', 'label', 'ownPolicy'], `${CARDS[i].id}: its label, its href and the mark — no other key`);
  });
  const alone = footerStoryLinks([]);
  assert.equal(alone.length, 1, 'no card: Stop 0 alone');
  assert.equal(alone[0].href, ABOUT_PATH);
  assert.equal('ownPolicy' in alone[0], false, 'and it holds no mark');
  for (const [name, list] of [['FOOTER_SERVICES_LINKS', FOOTER_SERVICES_LINKS], ['FOOTER_RECORD_LINKS', FOOTER_RECORD_LINKS]] as const) {
    assert.ok(list.length > 0, `${name}: a list of links`);
    for (const link of list) assert.equal('ownPolicy' in link, false, `${name}, ${link.href}: no mark — no other list changes`);
  }
  // by source: the type's line, and the mark beside the tripPostHref that builds a stop's href
  const words = code(WORDS);
  const lines = words.split('\n');
  assert.deepEqual(lines.filter((line) => line.startsWith('export type FooterLink')), [
    'export type FooterLink = { readonly label: string; readonly href: string; readonly external?: true; readonly ownPolicy?: true };',
  ], 'the type\'s line: one optional field more, the literal true');
  assert.deepEqual(lines.filter((line) => line.includes('tripPostHref(')), [
    '    ...cards.map((card): FooterLink => ({ label: `${stopWords(card.number)} | ${titlePlace(card.place)}`, href: tripPostHref(card.id), ownPolicy: true })),',
  ], 'the one line that calls tripPostHref: the mark beside it, the callback typed FooterLink so the value stays the literal true');
  assert.equal(count(words, 'ownPolicy'), 2, 'typed twice in the leaf\'s code: the type\'s field and the one mark — Stop 0\'s line and the other lists carry none');
  // the two docs say what is true now, dated, each on the line above what it tells of
  const said = comments(WORDS).split('\n');
  const typeAt = lines.findIndex((line) => line.startsWith('export type FooterLink'));
  const listAt = lines.findIndex((line) => line.startsWith('export function footerStoryLinks('));
  assert.ok(typeAt > 0 && listAt > typeAt, 'the type, then the list');
  assert.match(said[typeAt - 1], /REELS-01b \(2026-12-22\): `ownPolicy` marks one whose page answers with a policy of its own/, 'the type\'s doc');
  assert.match(said[listAt - 1], /REELS-01b \(2026-12-22\): each stop's link is marked ownPolicy, beside the tripPostHref that builds its href/, 'the list\'s doc');
});

// ── B2 · THE MARK AND THE POLICY AGREE, RUN ──────────────────────────────────

test('B2 THE MARK AND THE POLICY AGREE, RUN — next.config.ts\'s own headers(), each path matched as Next matches it: every link of the three lists that stays on the site is marked exactly when its path is answered with a policy other than the home page\'s; a marked link whose path gets the site\'s policy fails, and an unmarked link whose path gets a policy of its own fails', async () => {
  const rules = await configRules();
  const lists = [...footerStoryLinks(CARDS), ...FOOTER_SERVICES_LINKS, ...FOOTER_RECORD_LINKS];
  const onSite = lists.filter((link) => link.external !== true);
  assert.ok(onSite.length > CARDS.length + 1, 'Stop 0, the stops, and the other two lists\' links that stay on the site');
  assert.ok(onSite.length < lists.length, 'and a link that leaves, which no policy of the site\'s answers');
  assert.deepEqual(partings(rules, lists), [], 'the mark and the policy agree, link by link');
  const site = policyOf(rules, '/');
  for (const link of onSite) {
    assert.equal(link.ownPolicy === true, policyOf(rules, pathOf(link.href)) !== site, `${link.href}: marked exactly when its path is answered with a policy other than the home page's`);
  }
  // the stops' pages are the ones: each answered with a policy of its own, and Stop 0's page with the site's
  for (const card of CARDS) assert.notEqual(policyOf(rules, pathOf(tripPostHref(card.id))), site, `${card.id}: its page answers with a policy of its own`);
  assert.equal(policyOf(rules, ABOUT_PATH), site, 'Stop 0\'s page: the site\'s');
  // a link's path: no fragment, no query
  assert.equal(pathOf('/#made-up'), '/', 'a fragment on the home page: the home page');
  assert.equal(pathOf(`${tripPostHref(TERN.id)}?made=up#here`), tripPostHref(TERN.id), 'a query and a fragment: the page alone');
  // THE CHECK HAS BOTH EDGES. Over made-up rules of the same shape — a site-wide one, then a stop's page's own — it finds each way to part.
  const SITE_RULE: Rule = { source: '/:path*', headers: [{ key: POLICY, value: 'made-up-site' }] };
  const STOP_RULE: Rule = { source: `${TRIP_POST_BASE}/:id`, headers: [{ key: POLICY, value: 'made-up-stop' }] };
  const ABOUT_RULE: Rule = { source: ABOUT_PATH, headers: [{ key: POLICY, value: 'made-up-about' }] };
  const markedInVain = CARDS.map((card) => `${tripPostHref(card.id)}: marked, and its path is answered with the site's policy`);
  assert.deepEqual(partings([SITE_RULE, STOP_RULE], lists), [], 'the two made-up rules, in next.config.ts\'s order: they agree');
  assert.deepEqual(partings([SITE_RULE], lists), markedInVain, 'the stop page\'s rule gone: every marked link fails — its path gets the site\'s policy');
  assert.deepEqual(partings([STOP_RULE, SITE_RULE], lists), markedInVain, 'the stop page\'s rule set before the site-wide one: the last rule wins, so every marked link fails');
  assert.deepEqual(partings([SITE_RULE, STOP_RULE, ABOUT_RULE], lists), [`${ABOUT_PATH}: unmarked, and its path is answered with a policy of its own`], 'a rule of its own for /about, Stop 0 left unmarked: it fails');
  const unmarked = lists.map((link): FooterLink => (link.external ? { label: link.label, href: link.href, external: true } : { label: link.label, href: link.href }));
  assert.deepEqual(partings([SITE_RULE, STOP_RULE], unmarked), CARDS.map((card) => `${tripPostHref(card.id)}: unmarked, and its path is answered with a policy of its own`), 'the mark dropped: every stop\'s link fails');
  assert.deepEqual(partings([SITE_RULE, { ...ABOUT_RULE, headers: [{ key: POLICY, value: 'made-up-site' }] }], unmarked), [], 'a rule of its own that answers the site\'s very policy is no policy of its own');
});

// ── B3 · THE ROW, RUN ON THE FOOTER'S OWN ELEMENT TREE ───────────────────────

/** A door: one <a> the footer draws — plain, or next/link's — with its href and the props it was handed. */
type Door = { readonly plain: boolean; readonly href: string; readonly props: Readonly<Record<string, unknown>> };

/**
 * Every door of an element tree, in the order drawn: each plain <a> and each next/link's Link. No component is called — a fold's rows are
 * read where they are handed to it — and an element of any other component stops the walk by name, so no door hides inside one.
 */
const doorsOf = (node: React.ReactNode): Door[] => {
  if (Array.isArray(node)) return node.flatMap((child: React.ReactNode) => doorsOf(child));
  if (!React.isValidElement(node)) return [];
  const props = node.props as Readonly<Record<string, unknown>>;
  if (node.type === 'a' || node.type === Link) {
    if (typeof props.href !== 'string') return assert.fail('a door holds its href');
    return [{ plain: node.type === 'a', href: props.href, props }];
  }
  assert.ok(typeof node.type === 'string' || node.type === React.Fragment || node.type === FooterFold, 'the walk knows every element it meets: a tag, a fragment, or the fold');
  return doorsOf(props.children as React.ReactNode);
};
const staysOnSite = (door: Door): boolean => door.href.startsWith('/');
const toAStop = (door: Door): boolean => door.href.startsWith(`${TRIP_POST_BASE}/`);

test('B3 THE ROW, RUN on the footer\'s own element tree — a door that stays on the site and whose path has a policy of its own is an element of type \'a\' with the class ts-ft-link, its href, no target and no rel; every other door that stays is next/link\'s Link, by identity; every door that leaves is a plain <a> with target _blank and rel noopener noreferrer, and CONTACT a plain <a>; over a failed read no stop\'s door, and every door on the site next/link; by source :143 as ruled, once, <Link five times, 214 lines, :205 to :207 as main holds them', async () => {
  const rules = await configRules();
  const site = policyOf(rules, '/');
  /** The row's rule, held over every door of the footer drawn with one read; the doors handed back. */
  const held = (live: FrontDoorLive, name: string): Door[] => {
    const doors = doorsOf(LandingFooter({ live }));
    assert.equal(doors.length, count(renderToStaticMarkup(React.createElement(LandingFooter, { live })), '<a '), `${name}: the walk finds every <a> the footer draws`);
    for (const door of doors) {
      if (!staysOnSite(door)) {
        assert.equal(door.plain, true, `${name}, ${door.href}: a door that leaves the site — a plain <a>`);
        if (/^https?:\/\//.test(door.href)) {
          assert.equal(door.props.target, '_blank', `${name}, ${door.href}: in a new tab`);
          assert.equal(door.props.rel, 'noopener noreferrer', `${name}, ${door.href}: and its rel`);
        } else assert.ok(door.href.startsWith('mailto:'), `${name}, ${door.href}: the one door that leaves and is no web address — CONTACT's`);
      } else if (policyOf(rules, pathOf(door.href)) !== site) {
        assert.equal(door.plain, true, `${name}, ${door.href}: its page answers with a policy of its own — an element of type 'a', so the browser loads the page whole`);
        assert.deepEqual(Object.keys(door.props).sort(), ['children', 'className', 'href'], `${name}, ${door.href}: its class, its href and what the row draws — no target and no rel`);
        assert.equal(door.props.className, 'ts-ft-link', `${name}, ${door.href}: the row's class`);
      } else assert.equal(door.plain, false, `${name}, ${door.href}: it stays on the site and its path gets the site's policy — next/link's Link, by identity`);
    }
    return doors;
  };
  // a read live: a door per stop, each a plain <a>; every other door on the site next/link
  const doors = held(READ, 'a read live');
  const stopDoors = doors.filter(toAStop);
  assert.deepEqual(stopDoors.map((door) => door.href), CARDS.map((card) => tripPostHref(card.id)), 'a door per stop, in the read\'s order, each to its page');
  for (const door of stopDoors) {
    assert.equal(door.plain, true, `${door.href}: a plain <a>`);
    assert.equal(door.props.className, 'ts-ft-link', `${door.href}: the row's class`);
    assert.equal('target' in door.props || 'rel' in door.props, false, `${door.href}: the same tab — no target, no rel`);
  }
  const others = doors.filter((door) => staysOnSite(door) && !toAStop(door));
  for (const door of others) assert.equal(door.plain, false, `${door.href}: next/link's Link`);
  assert.ok(others.some((door) => door.href === ABOUT_PATH), 'Stop 0\'s door among them');
  assert.ok(others.some((door) => door.href === '/'), 'and the lockup\'s');
  const leaving = doors.filter((door) => !staysOnSite(door));
  assert.equal(leaving.filter((door) => door.href.startsWith('mailto:')).length, 1, 'CONTACT: one door, a plain <a>');
  assert.ok(leaving.some((door) => door.props.target === '_blank'), 'and the doors that leave for the web, each in a new tab');
  // a failed read, and a read with no card: no stop's door, and every door on the site next/link
  for (const [name, live] of [['a failed read', UNREAD], ['a read with no card', NO_CARD]] as const) {
    const these = held(live, name);
    assert.equal(these.filter(toAStop).length, 0, `${name}: no stop's door`);
    for (const door of these.filter(staysOnSite)) assert.equal(door.plain, false, `${name}, ${door.href}: every door on the site is next/link`);
    assert.deepEqual(these.map((door) => door.href), doors.filter((door) => !toAStop(door)).map((door) => door.href), `${name}: every other door stands, in its place`);
  }
  // by source, comments stripped
  const footer = code(FOOTER);
  const lines = footer.split('\n');
  const ROW = 'link.ownPolicy ? <a className="ts-ft-link" href={link.href}>{drawn}</a> : <Link className="ts-ft-link" href={link.href}>{drawn}</Link>';
  assert.equal(lines[142], `      ${ROW}`, ':143 as ruled');
  assert.equal(count(footer, ROW), 1, 'once');
  assert.equal(count(footer, 'ownPolicy'), 1, 'the mark is read on that line alone');
  assert.equal(count(footer, '<Link'), 5, 'next/link five times: the lockup, the row\'s, and the three legal links');
  assert.deepEqual([lines.length, lines[214]], [215, ''], '214 lines and the last line break');
  assert.deepEqual(lines.slice(204, 207), [
    '            <Link href="/how-pricing-works" className="ts-ft-legal__link">PRICING</Link>',
    '            <Link href="/terms" className="ts-ft-legal__link">TERMS</Link>',
    '            <Link href="/privacy" className="ts-ft-legal__link">PRIVACY</Link>',
  ], ':205 to :207 as main holds them');
  // the two docs say what is true now, dated; the row's own line holds no note
  const said = comments(FOOTER).split('\n');
  assert.match(said[30], /REELS-01b \(2026-12-22\): BUT ONE KIND, a link to a page that answers with a policy of its own/, 'the header\'s sentence, at :31');
  assert.match(said[136], /REELS-01b \(2026-12-22\): unless its page answers with a policy of its own/, 'the row\'s doc, at :137');
  assert.equal(said[142].trim(), '', ':143 is code alone');
});

// ── B4 · THE MARKUP IS MAIN'S ────────────────────────────────────────────────

test('B4 THE MARKUP IS MAIN\'S — the footer drawn over the made-up read: each stop\'s row is one <li> holding one <a class="ts-ft-link"> with its page\'s href, its two spans and the space between them, and no target and no rel in the row', () => {
  const html = renderToStaticMarkup(React.createElement(LandingFooter, { live: READ }));
  /** A story row as main drew it through next/link: the class and the href, then the stop, a space, the place. */
  const rowOf = (link: FooterLink): string => {
    const { stop, place } = storyLinkParts(link.label);
    return `<li><a class="ts-ft-link" href="${link.href}"><span class="ts-ft-link__stop">${asHtml(stop)}</span> <span class="ts-ft-link__place">${asHtml(place)}</span></a></li>`;
  };
  const links = footerStoryLinks(CARDS);
  const rows = [...html.matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)].map((m) => m[0]).filter((row) => row.includes(`href="${TRIP_POST_BASE}/`));
  assert.deepEqual(rows, links.slice(1).map(rowOf), 'the stops\' rows, whole and in the read\'s order: one <li>, one <a class="ts-ft-link">, its page\'s href, its two spans and the space between them');
  for (const row of rows) {
    assert.equal(count(row, '<a '), 1, 'one <a> in the row');
    assert.ok(!row.includes('target') && !row.includes(' rel='), 'no target and no rel in the row');
  }
  assert.equal(count(html, `href="${TRIP_POST_BASE}/`), CARDS.length, 'a stop\'s page is linked from its own row, and nowhere else in the footer');
  // the same <a> next/link draws: Stop 0's row, drawn through next/link, is that markup too — the class and the href alone
  assert.equal(count(html, rowOf(links[0])), 1, 'Stop 0\'s row, through next/link: the same <a>');
});
