/**
 * DASH-02 (Alex, 2026-12-27) — THE TOP BAR IN THE NEW DESIGN, ON EVERY SIGNED-IN PAGE: THE CREST AND THE NAME IN THE SERIF,
 * THE DASHBOARD'S NAME, AND ONE ACCOUNT CIRCLE THAT OPENS THE MENU.
 *
 * The bar over every signed-in page (src/components/ui/ShellBar.tsx) wears the public bar's look by five of its classes and
 * Tailwind's own; no rule is added to the sheet. Its one row — 60px tall, 72px from lg — holds the brand (the crest and the
 * name, linking to the root with no tooltip), one page's name (the Dashboard's, read from its leaf; marked, and said to be the
 * page open, only while its address is the one open) and, last, the one menu (src/components/ui/UtilitiesMenu.tsx): a circle
 * carrying the viewer's letters over the list, which opens on the viewer's label, then draws last the sign-out the bar
 * hands it. The letters come from a leaf that imports nothing (src/lib/shellBar.ts): a label with no letter gives an empty
 * circle. The calendar's room (src/app/calendar/page.tsx) takes the row's two heights off the window.
 *   B1 THE LEAF · B2 THE BAR, DRAWN · B3 THE MENU · B4 THE BAR'S CLASSES · B5 THE CALENDAR'S ROOM
 *
 * Made-up everything: the viewers, their labels and the words of a failed sign-out. No read, no clock, no network. This file
 * pins this step's own lines (PINS-01). What another step made is read by its constant and never typed here — the page's
 * name and its address, the owner's pages — and the sheet, which this step does not change, is read by name only: never a
 * line number, never a rule's whole text.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import postcss, { type AtRule, type Declaration } from 'postcss';
import tailwindcss from 'tailwindcss';
import tailwindConfig from '../../../tailwind.config';
import { code, comments } from '../sourceText';
import { ANSWERS_HOME } from '../answers';
import { HOME_NAME } from '../home/homeName';
import * as shellBarLeaf from '../shellBar';
import { ACCOUNT_MENU_NAME, SHELL_PAGES_NAME, accountInitialsOf } from '../shellBar';
import { OWNER_UTILITIES } from '../shellMenu';
import ShellBar from '@/components/ui/ShellBar';
import UtilitiesMenu from '@/components/ui/UtilitiesMenu';

const LEAF = 'src/lib/shellBar.ts';
const BAR = 'src/components/ui/ShellBar.tsx';
const MENU = 'src/components/ui/UtilitiesMenu.tsx';
const PAGE = 'src/app/calendar/page.tsx';
const GLOBALS = 'src/app/globals.css';
const ROOT_LAYOUT = 'src/app/layout.tsx';
const STAMP = 'DASH-02 (Alex, 2026-12-27)';
const count = (text: string, piece: string): number => text.split(piece).length - 1;

// ── What this step types, as it types it ─────────────────────────────────────

const CREST = '/brand/temple-stuart-crest.png';
const NAME = 'Temple Stuart';
const ROW = 'mx-auto flex h-[60px] max-w-[1800px] items-stretch gap-3 px-4 lg:h-[72px] lg:gap-4 lg:px-6 xl:gap-7 xl:px-8';
const LAYER = '!z-40';
const HERE = 'shadow-[inset_0_-2px_0_var(--ts-fs-gold-text)]';
const SIGN_OUT = 'flex w-full items-center gap-1.5 rounded px-3 py-2 text-left text-xs text-text-primary hover:bg-bg-row';
const CIRCLE = 'flex h-11 w-11 cursor-pointer select-none list-none items-center justify-center rounded-full border border-[color:var(--ts-dash-line)] bg-[var(--ts-dash-head)] font-[family-name:var(--font-serif)] text-base font-medium leading-none [&::-webkit-details-marker]:hidden';
const WHO = 'truncate px-3 pb-1 pt-2 text-xs text-text-muted';
const FOOT = 'mt-1 border-t border-border pt-1 [&>[role=alert]]:block [&>[role=alert]]:px-3 [&>[role=alert]]:pb-1';
/** The row of page names: not drawn under sm. */
const PAGES = 'hidden items-stretch sm:flex xl:ml-3';
/** The menu's fold: pushed to the row's right end, in the middle of its height. */
const FOLD = 'relative ml-auto self-center';
/** The sign-out's words, typed in the bar and nowhere else. */
const SIGN_OUT_WORDS = 'Sign out';
/** The five classes of the public bar the signed-in bar wears, in the order a sort gives. */
const WORN = ['ts-bar', 'ts-bar__link', 'ts-brand', 'ts-brand__mark', 'ts-brand__name'];
/** The room's class, as the calendar's page types it. */
const ROOM = 'sm:h-[calc(100vh-60px-1rem)] lg:h-[calc(100vh-72px-1rem)]';

// ── Made-up viewers ──────────────────────────────────────────────────────────

interface Viewer { readonly label: string; readonly owner: boolean; readonly failed: string | null }
/** An owner whose sign-out failed: a dotted label, so its letters are not its first two characters. */
const OWNER: Viewer = { label: 'isolde.fenwick', owner: true, failed: 'The latch stuck. Press it once more.' };
/** A viewer who is no owner, whose label is two words, with no failure. */
const MEMBER: Viewer = { label: 'Odalys Ferro', owner: false, failed: null };
/** A viewer the bar is handed no label for. */
const NAMELESS: Viewer = { label: '', owner: false, failed: null };
/** A viewer whose label holds no letter and no digit. */
const UNLETTERED: Viewer = { label: '-.-', owner: false, failed: null };

/** The bar as Next renders it on a page: the pathname context, and nothing else (dash01.test.ts draws the rail this way). */
const barAt = (pathname: string, viewer: Viewer): string => renderToStaticMarkup(
  createElement(PathnameContext.Provider, { value: pathname }, createElement(ShellBar, { userLabel: viewer.label, isAdmin: viewer.owner, onSignOut: () => undefined, signOutError: viewer.failed })),
);
/** The menu drawn alone, as the older tests draw it. */
const menuAlone = (props: { isAdmin?: boolean }): string => renderToStaticMarkup(createElement(UtilitiesMenu, props));

// ── A drawn html, read whole ─────────────────────────────────────────────────

/** A drawn tag: its name and every attribute it carries — so one attribute more, or one less, is seen, whatever their order. */
type Tag = readonly [name: string, attrs: Readonly<Record<string, string>>];
/** A tag's close, written /name. */
type Close = readonly [close: string];
/** A tag, a close, or the words between two of them. */
type Token = Tag | Close | string;
const isTag = (token: Token): token is Tag => typeof token !== 'string' && token.length === 2;
const ENTITIES: Readonly<Record<string, string>> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'" };
/** A drawn text or attribute as it was handed to React: its five escapes undone. */
const plain = (text: string): string => text.replace(/&(?:amp|lt|gt|quot|#x27);/g, (entity) => ENTITIES[entity]);
/** A drawn html as its tags, closes and words, in order. Every attribute React draws carries a value, so one that does not is no tag here and fails what reads it. */
function tokensOf(html: string): Token[] {
  const tokens: Token[] = [];
  let at = 0;
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+="[^"]*")*)\s*\/?>/g)) {
    if (m.index > at) tokens.push(plain(html.slice(at, m.index)));
    tokens.push(m[1] === '/' ? [`/${m[2]}`] : [m[2], Object.fromEntries([...m[3].matchAll(/([^\s=]+)="([^"]*)"/g)].map((a) => [a[1], plain(a[2])]))]);
    at = m.index + m[0].length;
  }
  if (at < html.length) tokens.push(plain(html.slice(at)));
  return tokens;
}
/** The words a drawn html holds, in order. */
const wordsIn = (html: string): string[] => tokensOf(html).filter((token): token is string => typeof token === 'string');
/** The menu as the bar draws it: its fold, first tag to last. */
function menuIn(html: string): string {
  const [from, to] = [html.indexOf('<details'), html.indexOf('</details>')];
  assert.ok(from >= 0 && to > from, 'the bar holds the menu');
  return html.slice(from, to + '</details>'.length);
}
/** The list's items, each whole — its tag, what it holds, its close. No item of this list holds a list. */
const itemsIn = (menu: string): string[] => [...menu.matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)].map((m) => m[0]);

// ── B1 · THE LEAF ────────────────────────────────────────────────────────────

/** A made-up label, the letters it gives, and why. */
const LETTERS: ReadonlyArray<readonly [label: string, letters: string, why: string]> = [
  ['quillfeather', 'QU', 'one word: its first two characters'],
  ['Tamsin Holloway', 'TH', 'two words: the first character of each'],
  ['isolde.fenwick', 'IF', 'a dotted label: the dot parts two words'],
  ['Ines Maria Ostrander', 'IO', 'three words: the first character of the first and of the last'],
  ['  odalys ferro  ', 'OF', 'spaces around it are no word'],
  ['z', 'Z', 'a single letter: that letter alone'],
  ['élodie', 'ÉL', 'an accented letter is a letter'],
  ['7seas', '7S', 'a digit first: a digit is read as a letter is'],
  ['', '', 'empty: no word'],
  ['   ', '', 'spaces: no word'],
  ['.-_@!', '', 'punctuation: no word'],
];

test('B1 THE LEAF — src/lib/shellBar.ts holds the bar’s two names for a screen reader, Pages for its row of page names and Account for its circle, and accountInitialsOf, the letters on the circle: one word gives its first two characters, two or more give the first character of the first word and of the last, a dot or a space parts two words, an accented letter and a digit are read, and the letters are capitals; a label with no letter — empty, spaces, punctuation — gives none, and nothing stands in for a letter that was not read; the leaf imports nothing and exports the three alone', () => {
  assert.equal(SHELL_PAGES_NAME, 'Pages', 'the row of page names');
  assert.equal(ACCOUNT_MENU_NAME, 'Account', 'the circle');
  assert.equal(LETTERS.length, 11);
  for (const [label, letters, why] of LETTERS) assert.equal(accountInitialsOf(label), letters, `${JSON.stringify(label)} — ${why}`);
  // NO LETTER, NO LETTERS: three labels give the empty string itself — not a blank, not a mark.
  assert.deepEqual(LETTERS.filter(([, letters]) => letters === '').map(([label]) => label), ['', '   ', '.-_@!']);
  for (const [label, letters] of LETTERS) assert.ok(letters.length <= 2 && letters === letters.toUpperCase() && !/\s/.test(letters), `${JSON.stringify(label)}: two capitals at most, and no blank`);
  // THE LEAF, by source: it imports nothing — the bar, on every page, reads it — and exports the two names and the one helper.
  const leaf = code(LEAF);
  assert.doesNotMatch(leaf, /\bimport\b|\brequire\s*\(|\bfrom\s*['"`]/, 'the leaf imports nothing');
  assert.deepEqual(Object.keys(shellBarLeaf).sort(), ['ACCOUNT_MENU_NAME', 'SHELL_PAGES_NAME', 'accountInitialsOf']);
  assert.equal(count(leaf, "export const SHELL_PAGES_NAME = 'Pages';"), 1);
  assert.equal(count(leaf, "export const ACCOUNT_MENU_NAME = 'Account';"), 1);
  assert.equal(count(leaf, 'export function accountInitialsOf(label: string): string {'), 1);
  assert.equal(count(leaf, "const words = label.split(/[^\\p{L}\\p{N}]+/u).filter((word) => word !== '');"), 1, 'a word is a run of letters and digits');
  assert.equal(count(comments(LEAF), STAMP), 1, 'the leaf’s header carries this step’s stamp');
});

// ── B2 · THE BAR, DRAWN ──────────────────────────────────────────────────────

/** The bar's opening as it is drawn, up to the menu's own opening tag — on the page the bar names, and on any other. */
const openingOf = (onHome: boolean): Token[] => [
  ['header', { class: `ts-bar ${LAYER}`, 'data-shell-bar': 'true' }],
  ['div', { class: ROW }],
  ['a', { class: 'ts-brand', href: '/' }],
  ['img', { class: 'ts-brand__mark', src: CREST, alt: '' }],
  ['span', { class: 'ts-brand__name' }], NAME, ['/span'],
  ['/a'],
  ['nav', { 'aria-label': SHELL_PAGES_NAME, class: PAGES }],
  ['a', onHome ? { class: `ts-bar__link ${HERE}`, 'aria-current': 'page', 'data-shell-page': ANSWERS_HOME, href: ANSWERS_HOME } : { class: 'ts-bar__link', 'data-shell-page': ANSWERS_HOME, href: ANSWERS_HOME }], HOME_NAME, ['/a'],
  ['/nav'],
  ['details', { class: FOLD, 'data-utilities-menu': 'true' }],
];

test('B2 THE BAR, DRAWN — on the page it names the whole opening, up to the menu’s own tag: the header in the public bar’s class on a layer of its own, the one row, the brand — the crest and the name, linking to the root with no tooltip — then the row of page names holding one link, marked and said to be the page open; the menu is the row’s last; one header, one nav, one fold, the name once. On any other page — a tool’s, the root, an address under the named one — the same bar but for the mark: a plain link, not said to be open. The slim bar’s letters, line, tooltip, word, border and height are gone. By source: the crest and the name typed once each; the page open read from the address, compared whole; the page’s name and its address read from their leaves and never typed in the bar', () => {
  const home = barAt(ANSWERS_HOME, MEMBER);
  // ON THE PAGE IT NAMES: the whole opening, tag for tag and attribute for attribute.
  const homeTokens = tokensOf(home);
  const opening = openingOf(true);
  assert.deepEqual(homeTokens.slice(0, opening.length), opening, 'the bar’s opening on the page it names');
  // The brand carries no tooltip, and the mark is the gold line on the link alone.
  assert.equal(count(home.slice(0, home.indexOf('<details')), 'title='), 0, 'nothing before the menu carries a tooltip');
  assert.equal(count(home, HERE), 1, 'the mark, once: on the link');
  // THE MENU IS THE ROW'S LAST, and there is one of each.
  assert.ok(home.endsWith('</details></div></header>'), 'after the menu, the row and the header close');
  const census = (html: string): number[] => [count(html, '<header'), count(html, '<nav'), count(html, '<details'), count(html, '<img'), count(html, NAME), count(html, 'data-shell-page=')];
  assert.deepEqual(census(home), [1, 1, 1, 1, 1, 1], 'one header, one nav, one fold, one crest, the name once, one page named');
  // ON ANY OTHER PAGE: the same bar but for the mark — a plain link, not said to be the page open. The address is compared whole.
  const linkAt = opening.findIndex((token) => isTag(token) && 'data-shell-page' in token[1]);
  assert.ok(linkAt > 0);
  for (const pathname of ['/time', '/calendar', '/', `${ANSWERS_HOME}/more`]) {
    const other = barAt(pathname, MEMBER);
    const tokens = tokensOf(other);
    assert.deepEqual(tokens.slice(0, opening.length), openingOf(false), `${pathname}: the bar’s opening, its link plain`);
    assert.deepEqual([...tokens.slice(0, linkAt), ...tokens.slice(linkAt + 1)], [...homeTokens.slice(0, linkAt), ...homeTokens.slice(linkAt + 1)], `${pathname}: the same bar but for the link`);
    assert.deepEqual([count(other, 'aria-current'), count(other, HERE)], [0, 0], `${pathname}: not said to be open, and no mark`);
    assert.deepEqual(census(other), [1, 1, 1, 1, 1, 1], `${pathname}: one of each`);
  }
  assert.deepEqual([count(home, 'aria-current="page"'), count(home, 'aria-current')], [1, 1], 'on its own page the link is said to be the page open, once');
  // GONE, as drawn: the slim bar's two letters, its line and tooltip, and the word that opened the menu.
  for (const html of [home, barAt('/time', MEMBER)]) {
    const words = wordsIn(html);
    assert.deepEqual(words.filter((word) => /^TS$|the map|Utilities/.test(word)), [], 'no TS, no line to the map, no word for the menu');
    assert.doesNotMatch(html, /title="Back|the map/, 'no tooltip, no map');
    assert.deepEqual(words.slice(0, 2), [NAME, HOME_NAME], 'the bar’s first words, in order: the name, then the page');
  }
  // BY SOURCE. Gone: the border under the header, the 3rem row, the purple letters.
  const bar = code(BAR);
  assert.doesNotMatch(bar, /\bborder-b\b|\bh-12\b|text-brand-purple|>TS<|the map|title="Back/, 'the slim bar’s border, height, letters, line and tooltip');
  assert.doesNotMatch(code(MENU), /Utilities ▾|▾/, 'the word and its caret');
  // The crest and the name, typed once each and read once each.
  assert.deepEqual([count(bar, `const SHELL_CREST_SRC = '${CREST}';`), count(bar, CREST), count(bar, 'SHELL_CREST_SRC')], [1, 1, 2], 'the crest');
  assert.deepEqual([count(bar, `const SHELL_NAME = '${NAME}';`), count(bar, NAME), count(bar, 'SHELL_NAME')], [1, 1, 2], 'the name');
  assert.equal(count(bar, '<Link href="/" className="ts-brand">'), 1, 'the brand: it links to the root, with no title');
  // The page open: read from the address and compared whole, as the rail compares it.
  assert.equal(count(bar, 'const onHome = usePathname() === ANSWERS_HOME;'), 1);
  assert.equal(count(bar, "import { usePathname } from 'next/navigation';"), 1);
  assert.deepEqual([count(bar, 'usePathname'), count(bar, 'onHome')], [2, 3], 'the address read once; what it says read twice — the mark and the saying');
  assert.doesNotMatch(bar, /startsWith|endsWith|\.includes\(|indexOf|\.match\(|\.test\(|RegExp/, 'no part of the address is compared');
  // The page's name and its address: from their leaves, never typed here.
  assert.equal(count(bar, "import { ANSWERS_HOME } from '@/lib/answers';"), 1);
  assert.equal(count(bar, "import { HOME_NAME } from '@/lib/home/homeName';"), 1);
  assert.equal(count(bar, "<Link href={ANSWERS_HOME} className={onHome ? `ts-bar__link ${HERE}` : 'ts-bar__link'} aria-current={onHome ? 'page' : undefined} data-shell-page={ANSWERS_HOME}>{HOME_NAME}</Link>"), 1, 'the one link, as typed');
  assert.deepEqual([count(bar, 'ANSWERS_HOME'), count(bar, 'HOME_NAME')], [4, 2], 'the address: its import, the test, the door and the mark’s key; the name: its import and the link’s words');
  assert.equal(bar.includes(HOME_NAME), false, 'the page’s name is not typed in the bar');
  assert.doesNotMatch(bar, new RegExp(`['"\`]${ANSWERS_HOME}['"\`/]`), 'nor is its address');
  assert.equal(count(bar, '<nav aria-label={SHELL_PAGES_NAME} className="hidden items-stretch sm:flex xl:ml-3">'), 1, 'the row of page names, not drawn under sm');
  // THE HEADER'S NOTES: the older note kept as the bar's record, and this step's, which quotes nothing.
  const notes = comments(BAR);
  assert.ok(notes.includes(' * NAV-01b: the slim top bar of the AppLayout shell — the Sidebar\'s replacement.'), 'the NAV-01b note stays as written');
  assert.equal(count(notes, STAMP), 1, 'this step’s stamp, once');
  assert.equal(notes.slice(notes.indexOf(STAMP), notes.indexOf('*/', notes.indexOf(STAMP))).includes('"'), false, 'its note quotes nothing');
});

// ── B3 · THE MENU ────────────────────────────────────────────────────────────

/** The circle as it is drawn for a label: named for a screen reader, the label its tooltip when there is one, and the letters it holds. */
const circleFor = (label: string): Tag => ['summary', label === ''
  ? { class: CIRCLE, 'aria-label': ACCOUNT_MENU_NAME, 'data-account-circle': accountInitialsOf(label) }
  : { class: CIRCLE, 'aria-label': ACCOUNT_MENU_NAME, title: label, 'data-account-circle': accountInitialsOf(label) }];
const FOLD_TAG: Tag = ['details', { class: FOLD, 'data-utilities-menu': 'true' }];
const SIGN_OUT_TAG: Tag = ['button', { type: 'button', class: SIGN_OUT, title: SIGN_OUT_WORDS }];

test('B3 THE MENU — for an owner whose sign-out failed: the fold pushed to the row’s right, the circle in its class, named Account, the label its tooltip, holding the label’s letters alone; then the list on its layer — the viewer’s label first, then Account and the list the menu draws alone, untouched, the owner’s pages its end; and last, after the owner’s part, the failure words then the sign-out, with nothing after it; one sign-out, one alert, one summary. With no failure: no alert. With an empty label: the circle empty, no tooltip, no one named, and nothing in a letter’s place. A label with no letter: the circle empty still. The menu alone, with no props: no one named, no last part, its entries as they were. By source: the sign-out’s words stand in ShellBar.tsx and are handed down; UtilitiesMenu.tsx types none and imports no icon', () => {
  // AN OWNER WHOSE SIGN-OUT FAILED.
  const menu = menuIn(barAt('/time', OWNER));
  const tokens = tokensOf(menu);
  const letters = accountInitialsOf(OWNER.label);
  assert.ok(letters !== '' && !OWNER.label.toUpperCase().startsWith(letters.toUpperCase()), 'made up so that its letters are not the label cut as typed');
  assert.deepEqual(tokens.slice(0, 4), [FOLD_TAG, circleFor(OWNER.label), letters, ['/summary']], 'the fold, then the circle: its class, its name, its tooltip, its letters alone');
  // THE LIST, on the layer it had: over a page's sticking heads, under its sheets.
  const list = tokens[4];
  assert.ok(isTag(list) && list[0] === 'ul', 'then the one list');
  assert.ok(isTag(list) && list[1].class.split(' ').includes('z-40'), 'on layer 40');
  const items = itemsIn(menu);
  // The viewer's label, first.
  assert.deepEqual(tokensOf(items[0]), [['li', { class: WHO, 'data-account-who': 'true' }], OWNER.label, ['/li']], 'the viewer’s label, first');
  // Then Account, and the list the menu draws alone for an owner — its parts as they were, the owner's pages its end.
  const alone = itemsIn(menuAlone({ isAdmin: true }));
  assert.ok(alone.length > OWNER_UTILITIES.length, 'the menu alone holds a list');
  assert.deepEqual(items.slice(1, -1), alone, 'between the two new ends, the list the menu draws alone');
  assert.deepEqual(wordsIn(items[1]), ['Account'], 'who first, then Account');
  const doors = (item: string): string[] => tokensOf(item).filter(isTag).filter(([name]) => name === 'a').map(([, attrs]) => attrs.href);
  assert.deepEqual(items.slice(-1 - OWNER_UTILITIES.length, -1).flatMap(doors), OWNER_UTILITIES.map((utility) => utility.href), 'the owner’s pages stand right before the last part');
  // THE LAST PART: the failure words, then the sign-out — its icon, hidden from a screen reader, then its words — and nothing after it.
  const foot = tokensOf(items[items.length - 1]);
  assert.deepEqual(foot.slice(0, 5), [['li', { class: FOOT, 'data-account-foot': 'true' }], ['span', { role: 'alert', class: 'text-xs text-rose-700' }], OWNER.failed, ['/span'], SIGN_OUT_TAG], 'the last part: the failure words, then the sign-out');
  const icon = foot[5];
  assert.ok(isTag(icon) && icon[0] === 'svg' && icon[1]['aria-hidden'] === 'true', 'the sign-out’s icon');
  assert.deepEqual(foot.slice(-3), [SIGN_OUT_WORDS, ['/button'], ['/li']], 'its words, and the part closes');
  assert.deepEqual(wordsIn(items[items.length - 1]), [OWNER.failed, SIGN_OUT_WORDS], 'the part’s words: the failure’s, then the sign-out’s');
  assert.ok(menu.endsWith(`${items[items.length - 1]}</ul></details>`), 'nothing after it');
  assert.deepEqual([count(menu, '<summary'), count(menu, 'role="alert"'), count(menu, `${SIGN_OUT_WORDS}</button>`), count(menu, `title="${SIGN_OUT_WORDS}"`), count(menu, 'data-account-who'), count(menu, 'data-account-foot')], [1, 1, 1, 1, 1, 1], 'one summary, one alert, one sign-out, who once, one last part');

  // WITH NO FAILURE: no alert — the last part holds the sign-out alone; and for a viewer who is no owner, no owner's part.
  const calm = menuIn(barAt('/time', MEMBER));
  const calmItems = itemsIn(calm);
  assert.equal(count(calm, 'role="alert"'), 0, 'no failure, no alert');
  assert.deepEqual(tokensOf(calm).slice(0, 4), [FOLD_TAG, circleFor(MEMBER.label), accountInitialsOf(MEMBER.label), ['/summary']]);
  assert.deepEqual(tokensOf(calmItems[0]), [['li', { class: WHO, 'data-account-who': 'true' }], MEMBER.label, ['/li']]);
  assert.deepEqual(calmItems.slice(1, -1), itemsIn(menuAlone({ isAdmin: false })), 'the list the menu draws alone for a viewer who is no owner');
  assert.deepEqual(tokensOf(calmItems[calmItems.length - 1]).slice(0, 2), [['li', { class: FOOT, 'data-account-foot': 'true' }], SIGN_OUT_TAG], 'the last part holds the sign-out alone');
  assert.deepEqual(wordsIn(calmItems[calmItems.length - 1]), [SIGN_OUT_WORDS]);
  for (const utility of OWNER_UTILITIES) assert.equal(calm.includes(`href="${utility.href}"`), false, `no ${utility.href} for a viewer who is no owner`);

  // WITH AN EMPTY LABEL: the circle is drawn empty — no letters, no tooltip, nothing in a letter's place — and no one is named.
  const blank = menuIn(barAt('/time', NAMELESS));
  assert.deepEqual(tokensOf(blank).slice(0, 3), [FOLD_TAG, ['summary', { class: CIRCLE, 'aria-label': ACCOUNT_MENU_NAME, 'data-account-circle': '' }], ['/summary']], 'the circle, empty: its tag, then its close');
  assert.deepEqual([count(blank, 'data-account-who'), count(blank, 'title=""'), count(blank, '<summary')], [0, 0, 1], 'no one named, no empty tooltip');
  assert.deepEqual(itemsIn(blank).slice(0, -1), itemsIn(menuAlone({})), 'the list opens on Account, as it does alone');
  assert.equal(count(blank, `${SIGN_OUT_WORDS}</button>`), 1, 'the sign-out still stands, last');
  // A LABEL WITH NO LETTER: the circle is empty still; the label is the tooltip and the name in the list, as handed.
  const dashes = menuIn(barAt('/time', UNLETTERED));
  assert.equal(accountInitialsOf(UNLETTERED.label), '');
  assert.deepEqual(tokensOf(dashes).slice(0, 3), [FOLD_TAG, ['summary', { class: CIRCLE, 'aria-label': ACCOUNT_MENU_NAME, title: UNLETTERED.label, 'data-account-circle': '' }], ['/summary']], 'no letter read, no letter drawn');
  assert.deepEqual(tokensOf(itemsIn(dashes)[0]), [['li', { class: WHO, 'data-account-who': 'true' }], UNLETTERED.label, ['/li']]);

  // THE MENU ALONE, WITH NO PROPS: the circle empty, no one named, no last part — the list it was.
  const bare = menuAlone({});
  assert.deepEqual(tokensOf(bare).slice(0, 3), [FOLD_TAG, ['summary', { class: CIRCLE, 'aria-label': ACCOUNT_MENU_NAME, 'data-account-circle': '' }], ['/summary']]);
  assert.deepEqual([count(bare, 'data-account-who'), count(bare, 'data-account-foot'), count(bare, SIGN_OUT_WORDS), count(bare, 'title=""'), count(bare, 'role="alert"')], [0, 0, 0, 0, 0], 'no one named, no last part, no sign-out');
  assert.equal(menuAlone({ isAdmin: false }), bare, 'left out, the owner’s flag is no owner');
  assert.deepEqual(wordsIn(itemsIn(bare)[0]), ['Account'], 'its first item is Account');
  assert.ok(bare.endsWith('</li></ul></details>'));

  // BY SOURCE — THE BAR: the menu is handed the owner's flag, the letters and the label, and holds the two lines AUTH-03 typed, the button in the menu's own item look. Then the row and the header close: the menu is the row's last.
  const bar = code(BAR);
  assert.ok(bar.includes([
    '        <UtilitiesMenu isAdmin={isAdmin} initials={accountInitialsOf(userLabel)} who={userLabel}>',
    '          {signOutError && <span role="alert" className="text-xs text-rose-700">{signOutError}</span>}',
    '          <button type="button" onClick={onSignOut} className={SIGN_OUT} title="Sign out">',
    '            <LogOut className="h-4 w-4" aria-hidden="true" />',
    '            Sign out',
    '          </button>',
    '        </UtilitiesMenu>',
    '      </div>',
    '    </header>',
  ].join('\n')), 'the menu, handed its three props and the sign-out');
  assert.deepEqual([count(bar, '<UtilitiesMenu'), count(bar, SIGN_OUT_WORDS), count(bar, 'onSignOut'), count(bar, 'accountInitialsOf'), count(bar, `const SIGN_OUT = '${SIGN_OUT}';`)], [1, 2, 3, 2, 1], 'one menu; the sign-out’s words twice, its title and its words; the handler in the props, the signature and the button; the letters’ helper imported and called once');
  assert.equal(count(bar, "import { SHELL_PAGES_NAME, accountInitialsOf } from '@/lib/shellBar';"), 1);
  // The SHELL-02 note stands right above the menu.
  const noteLines = comments(BAR).split('\n');
  const noteEnd = noteLines.findIndex((line) => line.includes('section inside stays admin-only.'));
  assert.ok(noteEnd > 0 && noteLines.slice(noteEnd - 2, noteEnd + 1).join('\n').includes('SHELL-02: the menu renders for every signed-in viewer'), 'the SHELL-02 note, as written');
  assert.ok(bar.split('\n')[noteEnd + 1].startsWith('        <UtilitiesMenu isAdmin={isAdmin}'), 'and the menu is the line under it');
  // BY SOURCE — THE MENU: it draws what it is handed. No sign-out typed, no icon imported.
  const source = code(MENU);
  assert.doesNotMatch(source, /sign.?out|log.?out|lucide/i, 'the menu’s file types no sign-out and imports no icon');
  assert.equal(count(source, "export default function UtilitiesMenu({ isAdmin = false, initials = '', who = '', children }: { isAdmin?: boolean; initials?: string; who?: string; children?: ReactNode }) {"), 1, 'the three new props, each optional');
  assert.equal(count(source, "import { ACCOUNT_MENU_NAME } from '@/lib/shellBar';"), 1);
  assert.equal(count(source, "import { useState, type ReactNode } from 'react';"), 1);
  assert.ok(source.includes([
    '    <details className="relative ml-auto self-center" data-utilities-menu>',
    "      <summary className={CIRCLE} aria-label={ACCOUNT_MENU_NAME} title={who === '' ? undefined : who} data-account-circle={initials}>",
    '        {initials}',
    '      </summary>',
  ].join('\n')), 'the fold and its summary: the letters alone, on a line of their own');
  assert.match(source, /\n {6}<ul className="[^"]*">\n {8}\{who !== '' && <li className=\{WHO\} data-account-who>\{who\}<\/li>\}\n {8}<li /, 'the list’s first child: the viewer’s label, when there is one');
  assert.match(source, /\n {8}\)\}\n {8}\{children !== undefined && <li className=\{FOOT\} data-account-foot>\{children\}<\/li>\}\n {6}<\/ul>\n {4}<\/details>\n/, 'the list’s last child, after the owner’s part: what it is handed, when it is handed something');
  assert.deepEqual([count(source, '<details'), count(source, '<summary'), count(source, '<ul'), count(source, 'data-account-')], [1, 1, 1, 3], 'one fold, one summary, one list; the circle, who, and the last part');
  // Its header says what it holds now, in a note that quotes nothing.
  const notes = comments(MENU);
  assert.equal(count(notes, STAMP), 1, 'this step’s stamp, once');
  assert.equal(notes.slice(notes.indexOf(STAMP), notes.indexOf('*/', notes.indexOf(STAMP))).includes('"'), false, 'its note quotes nothing');
});

// ── B4 · THE BAR'S CLASSES ───────────────────────────────────────────────────

type CompiledRule = { readonly selector: string; readonly media: string | null; readonly body: string };
/** Compile exactly these class strings with the repo's config — its theme and plugins, its content replaced by the strings (calFill.test.ts's way), a declaration's !important kept. */
async function compile(raw: string): Promise<CompiledRule[]> {
  const built = await postcss([tailwindcss({ ...tailwindConfig, content: [{ raw, extension: 'html' }] })]).process('@tailwind utilities;', { from: undefined });
  const rules: CompiledRule[] = [];
  built.root.walkRules((rule) => {
    const parent = rule.parent;
    const media = parent !== undefined && parent.type === 'atrule' && (parent as AtRule).name === 'media' ? (parent as AtRule).params : null;
    const body = rule.nodes.filter((node): node is Declaration => node.type === 'decl').map((decl) => `${decl.prop}: ${decl.value}${decl.important ? ' !important' : ''}`).join('; ');
    rules.push({ selector: rule.selector, media, body });
  });
  return rules;
}
/** A class's selector as Tailwind writes it: every character that is no letter, digit, dash or underscore escaped. */
const selectorOf = (cls: string): string => `.${cls.replace(/[^\w-]/g, (c) => `\\${c}`)}`;
/** The rules a class compiled to: under its own selector, alone or with the part its variant adds — a pseudo-class, a pseudo-element, a child. */
const rulesOf = (rules: readonly CompiledRule[], cls: string): CompiledRule[] => rules.filter((rule) => rule.selector === selectorOf(cls) || (rule.selector.startsWith(selectorOf(cls)) && /^[:>]/.test(rule.selector.slice(selectorOf(cls).length))));
/** The six classes this step types: three in the bar's file, three in the menu's. */
const SIX: ReadonlyArray<readonly [name: string, value: string, file: string]> = [['ROW', ROW, BAR], ['LAYER', LAYER, BAR], ['HERE', HERE, BAR], ['CIRCLE', CIRCLE, MENU], ['WHO', WHO, MENU], ['FOOT', FOOT, MENU]];
/** A class token of the public bar's family: ts- and a name, not a token's own name (which opens on two dashes). */
const tsClassesIn = (text: string): string[] => [...new Set([...text.matchAll(/(^|[^\w-])(ts-[a-z][\w-]*)/g)].map((m) => m[2]))].sort();

test('B4 THE BAR’S CLASSES — the ts- classes the bar’s file wears are five of the public bar’s and no other, the menu’s file wears none, and each of the five has a rule in the sheet; the sheet names nothing of this step’s; the six classes this step types are as typed, each typed once, and hold no colour of their own; the header wears the public bar’s class and a layer of its own; compiled with the repo’s Tailwind config: the row 60px tall and 72px from 1024px, its gutters 1rem, 1.5rem from 1024px and 2rem from 1280px, its gaps 0.75rem, 1rem and 1.75rem at the same widths; the mark a 2px line inside the link’s lower edge in the gold on white; the header’s layer z-index 40 and important; the circle 2.75rem each way and round, its border and its ground reading their tokens, its face the serif; every class of the six compiles to a rule; the list’s own layer is the same 40; where the public bar’s own rule sets a z-index, that number is under 40; and the three tokens read are declared in the sheet', async () => {
  const bar = code(BAR);
  const menu = code(MENU);
  // THE FIVE, and no other: by source, and as drawn on the page the bar names — where the link is marked — for an owner whose sign-out failed.
  assert.equal(WORN.length, 5);
  assert.deepEqual(tsClassesIn(bar), WORN, 'the bar’s file wears five of the public bar’s classes');
  assert.deepEqual(tsClassesIn(menu), [], 'the menu’s file wears none');
  const drawn = barAt(ANSWERS_HOME, OWNER);
  const wornDrawn = [...drawn.matchAll(/ class="([^"]*)"/g)].flatMap((m) => plain(m[1]).split(' '));
  assert.deepEqual([...new Set(wornDrawn.filter((cls) => cls.startsWith('ts-')))].sort(), WORN, 'and the drawn bar wears the same five');
  for (const never of ['ts-bar__row', 'ts-bar__products', 'ts-bar__account']) assert.equal(wornDrawn.includes(never), false, `${never}: never worn — the public bar hides two of them under 1024px`);
  // EACH OF THE FIVE HAS A RULE IN THE SHEET — read by name: a rule's selectors, never its text.
  const css = code(GLOBALS);
  const sheet = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selectors: m[1].split(',').map((selector) => selector.trim()), body: m[2] }));
  for (const cls of WORN) assert.ok(sheet.some((rule) => rule.selectors.some((selector) => new RegExp(`\\.${cls}(?![\\w-])`).test(selector))), `${cls}: ruled in the sheet`);
  // THE SHEET NAMES NOTHING OF THIS STEP'S: no rule was added for the bar.
  for (const mine of ['shell-bar', 'account-circle', 'account-who', 'account-foot', 'shell-page']) assert.equal(count(css, mine), 0, `${mine}: named in no rule`);
  // THE SIX, AS TYPED: each typed once, in its file.
  assert.equal(SIX.length, 6);
  for (const [name, value, file] of SIX) {
    const text = file === BAR ? bar : menu;
    assert.equal(count(text, `\nconst ${name} = '${value}';\n`), 1, `${name}, as typed`);
    assert.equal(count(text, `const ${name} = `), 1, `${name}: typed once`);
  }
  const six = SIX.map(([, value]) => value).join(' ');
  assert.doesNotMatch(six, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/, 'no colour typed in a class: each is a token');
  // THE HEADER WEARS THE PUBLIC BAR'S CLASS AND A LAYER OF ITS OWN; its row and the open page's mark are read where they are typed.
  assert.equal(count(bar, 'className={`ts-bar ${LAYER}`}'), 1, 'the header: the public bar’s class, then its own layer');
  assert.equal(count(bar, '<div className={ROW}>'), 1, 'the row');
  assert.equal(count(bar, '`ts-bar__link ${HERE}`'), 1, 'the mark, on the link');
  assert.deepEqual(wornDrawn.filter((cls) => cls === LAYER || cls === HERE), [LAYER, HERE], 'drawn on the page the bar names: the header’s layer, once, and the mark, once');
  // COMPILED with the repo's own config.
  const listClass = /<ul className="([^"]*)">/.exec(menu)?.[1] ?? assert.fail('the menu’s one list');
  const listLayers = listClass.split(' ').filter((cls) => /^!?-?z-/.test(cls));
  assert.deepEqual(listLayers, ['z-40'], 'the list’s own layer, one class');
  const rules = await compile(`${six} ${listLayers.join(' ')}`);
  const one = (cls: string): { media: string | null; body: string } => {
    const found = rulesOf(rules, cls);
    assert.equal(found.length, 1, `one rule for ${cls}`);
    return { media: found[0].media, body: found[0].body };
  };
  const [LG, XL] = ['(min-width: 1024px)', '(min-width: 1280px)'];
  const rowClasses = ROW.split(' ');
  const of = (property: RegExp): string[] => rowClasses.filter((cls) => property.test(cls));
  // The row: two heights, three gutters, three gaps — each with its breakpoint.
  assert.deepEqual(of(/^(?:[a-z0-9]+:)?h-/), ['h-[60px]', 'lg:h-[72px]']);
  assert.deepEqual([one('h-[60px]'), one('lg:h-[72px]')], [{ media: null, body: 'height: 60px' }, { media: LG, body: 'height: 72px' }], 'the row’s two heights');
  assert.deepEqual(of(/^(?:[a-z0-9]+:)?px-/), ['px-4', 'lg:px-6', 'xl:px-8']);
  assert.deepEqual([one('px-4'), one('lg:px-6'), one('xl:px-8')], [
    { media: null, body: 'padding-left: 1rem; padding-right: 1rem' }, { media: LG, body: 'padding-left: 1.5rem; padding-right: 1.5rem' }, { media: XL, body: 'padding-left: 2rem; padding-right: 2rem' },
  ], 'the row’s three gutters');
  assert.deepEqual(of(/^(?:[a-z0-9]+:)?gap-/), ['gap-3', 'lg:gap-4', 'xl:gap-7']);
  assert.deepEqual([one('gap-3'), one('lg:gap-4'), one('xl:gap-7')], [{ media: null, body: 'gap: 0.75rem' }, { media: LG, body: 'gap: 1rem' }, { media: XL, body: 'gap: 1.75rem' }], 'the row’s three gaps');
  assert.deepEqual(one('max-w-[1800px]'), { media: null, body: 'max-width: 1800px' }, 'the row’s width, the shell’s own');
  // The mark: a 2px line inside the link's lower edge, in the gold on white.
  const mark = one(HERE);
  assert.equal(mark.media, null);
  assert.ok(mark.body.startsWith('--tw-shadow: inset 0 -2px 0 var(--ts-fs-gold-text);') && /(^|; )box-shadow: [^;]*var\(--tw-shadow\)/.test(mark.body), `the mark’s shadow — ${mark.body}`);
  // The header's layer: 40, in the important form — the public bar's own rule is read after Tailwind's classes.
  assert.deepEqual(one(LAYER), { media: null, body: 'z-index: 40 !important' }, 'the header’s layer');
  assert.deepEqual(one('z-40'), { media: null, body: 'z-index: 40' }, 'the list’s layer: the same number');
  // The circle: 2.75rem each way and round; its border and its ground read their tokens; its face is the serif.
  assert.deepEqual([one('h-11'), one('w-11'), one('rounded-full')], [{ media: null, body: 'height: 2.75rem' }, { media: null, body: 'width: 2.75rem' }, { media: null, body: 'border-radius: 9999px' }], 'the circle: 2.75rem, round');
  assert.deepEqual([one('border'), one('border-[color:var(--ts-dash-line)]'), one('bg-[var(--ts-dash-head)]'), one('font-[family-name:var(--font-serif)]')], [
    { media: null, body: 'border-width: 1px' }, { media: null, body: 'border-color: var(--ts-dash-line)' }, { media: null, body: 'background-color: var(--ts-dash-head)' }, { media: null, body: 'font-family: var(--font-serif)' },
  ], 'its border, its ground, its face');
  // Every class of the six compiles to a rule: none is a silent no-op.
  for (const cls of six.split(' ')) assert.ok(rulesOf(rules, cls).length > 0, `${cls} compiles`);
  // WHERE THE PUBLIC BAR'S OWN RULE SETS A LAYER, IT IS UNDER THE HEADER'S: read from each rule whose subject wears ts-bar, whatever else that rule holds.
  const own = sheet.filter((rule) => rule.selectors.some((selector) => /(^|[\s>+~])[\w-]*\.ts-bar(?![\w-])\S*$/.test(selector)));
  const ownLayers = own.flatMap((rule) => [...rule.body.matchAll(/(?:^|;)\s*z-index\s*:\s*(-?\d+)/g)].map((m) => Number(m[1])));
  for (const layer of ownLayers) assert.ok(layer < 40, `the public bar’s own layer, ${layer}, is under the header’s 40`);
  // THE TOKENS THE SIX READ: three the sheet declares, and the serif, which the root layout declares.
  assert.deepEqual([...new Set([...six.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))].sort(), ['--font-serif', '--ts-dash-head', '--ts-dash-line', '--ts-fs-gold-text']);
  for (const token of ['--ts-dash-head', '--ts-dash-line', '--ts-fs-gold-text']) assert.match(css, new RegExp(`(^|[\\s;{])${token}\\s*:\\s*[^;]+;`, 'm'), `${token}: declared in the sheet`);
  assert.ok(code(ROOT_LAYOUT).includes('--font-serif'), 'the serif: the variable the root layout declares');
});

// ── B5 · THE CALENDAR'S ROOM ─────────────────────────────────────────────────

test('B5 THE CALENDAR’S ROOM — the room’s line stands once, as typed: two classes, the window’s height less the bar’s row and the wide main’s padding, one from sm and one from lg; the old sum — the 3rem row and its 1px border — is gone; the two numbers in the room are the row’s two heights, read from ShellBar.tsx’s ROW; the file keeps its 86 lines, and its notes say what the room takes off now', () => {
  const page = code(PAGE);
  assert.equal(count(page, `\n      <div data-calendar-room className="${ROOM}">\n`), 1, 'the room’s line, once, as typed');
  assert.equal(count(page, 'data-calendar-room'), 1, 'one room');
  assert.equal(count(page, '100vh'), 2, 'the window’s height is read twice: from sm, and from lg');
  assert.doesNotMatch(page, /4rem|-1px\b|\bh-12\b/, 'the old sum is gone');
  // THE TWO NUMBERS IN IT ARE THE ROW'S TWO HEIGHTS, read from the bar's own ROW: the row's height at every width is the room's from sm, the row's from lg the room's from lg.
  const row = /\nconst ROW = '([^']*)';\n/.exec(code(BAR))?.[1] ?? assert.fail('the bar’s row');
  const rowHeights = row.split(' ').flatMap((cls) => { const m = /^(lg:)?h-\[(\d+)px\]$/.exec(cls); return m === null ? [] : [[m[1] === undefined ? 'every width' : 'lg', Number(m[2])] as const]; });
  const roomHeights = ROOM.split(' ').flatMap((cls) => { const m = /^(sm|lg):h-\[calc\(100vh-(\d+)px-1rem\)\]$/.exec(cls); return m === null ? [] : [[m[1], Number(m[2])] as const]; });
  assert.deepEqual(rowHeights, [['every width', 60], ['lg', 72]], 'the row: 60px, and 72px from lg');
  assert.deepEqual(roomHeights, [['sm', 60], ['lg', 72]], 'the room: the window less 60px and the padding from sm, less 72px and the padding from lg');
  assert.deepEqual(roomHeights.map(([, px]) => px), rowHeights.map(([, px]) => px), 'the two numbers in the room are the row’s two heights');
  assert.equal(row.split(' ').filter((cls) => /^(?:[a-z0-9]+:)?h-/.test(cls)).length, 2, 'and the row has no third height');
  // THE FILE KEEPS ITS LINES, and its notes say what the room takes off now — each quoting nothing.
  assert.equal(page.split('\n').length - 1, 86, 'the file keeps its 86 lines');
  const notes = comments(PAGE).split('\n');
  const above = notes.slice(75, 78).join('\n');
  assert.ok(above.includes('DASH-02 (2026-12-27): the bar\'s row is\n  // 60px and from lg 72px (ShellBar.tsx ROW), with no border under it'), 'the note above the room, in the three lines it has');
  assert.equal(above.includes('"'), false, 'the note above the room quotes nothing');
  assert.ok(page.split('\n')[80].includes('data-calendar-room'), 'the room stands on the line it stood on');
  const stamped = notes.filter((line) => line.includes(STAMP));
  assert.equal(stamped.length, 1, 'the header carries this step’s stamp, on one line');
  assert.match(stamped[0], /^ \* phone keeps the layout it had\. DASH-02 \(Alex, 2026-12-27\) — THE ROOM STANDS UNDER THE NEW BAR: /, 'on the line the room’s own paragraph ends on');
  assert.equal(stamped[0].slice(stamped[0].indexOf(STAMP)).includes('"'), false, 'the header’s note quotes nothing');
});
