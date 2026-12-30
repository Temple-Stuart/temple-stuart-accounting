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
 *
 * FRAME-01 (2026-12-29): re-pointed, B2 to B5 — the look they held left. The row over every page, the page named in it, the
 * circle and its fold, the nine classes and the two heights the calendar's room took off are gone; a phone's bar, the account's
 * box and its panel stand in their place, and src/lib/__tests__/frame01.test.ts holds those. Each of the four keeps its name's
 * head and holds, in few lines, what stands of its subject. B1 did not change.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, comments } from '../sourceText';
import { HOME_NAME } from '../home/homeName';
import * as shellBarLeaf from '../shellBar';
import { ACCOUNT_MENU_NAME, SHELL_PAGES_NAME, accountInitialsOf } from '../shellBar';
import { OWNER_UTILITIES } from '../shellMenu';
import { RailStateProvider } from '@/components/shell/RailState'; // FRAME-01 (2026-12-29): the bar reads which panel is open from it
import ShellBar from '@/components/ui/ShellBar';
import UtilitiesMenu from '@/components/ui/UtilitiesMenu';

const LEAF = 'src/lib/shellBar.ts';
const BAR = 'src/components/ui/ShellBar.tsx';
const MENU = 'src/components/ui/UtilitiesMenu.tsx';
const PAGE = 'src/app/calendar/page.tsx';
const GLOBALS = 'src/app/globals.css';
const BRAND = 'src/components/shell/ShellBrand.tsx'; // FRAME-01 (2026-12-29): the brand, typed in the bar's own file until then
const FRAME = 'src/components/shell/frame.css'; // FRAME-01 (2026-12-29): the frame's stylesheet, where the bar's classes are ruled now
const STAMP = 'DASH-02 (Alex, 2026-12-27)';
const count = (text: string, piece: string): number => text.split(piece).length - 1;

// ── What this step types, as it types it ─────────────────────────────────────

const CREST = '/brand/temple-stuart-crest.png';
const NAME = 'Temple Stuart';
/** The sign-out's words, typed in the bar and nowhere else. */
const SIGN_OUT_WORDS = 'Sign out';
/** The room's class, as the calendar's page types it. */
const ROOM = 'sm:h-[calc(100dvh-var(--fr-head)-var(--fr-band)-1rem)]'; // FRAME-01 (2026-12-29): re-pointed — the stylesheet's two measures; sm:h-[calc(100vh-60px-1rem)] lg:h-[calc(100vh-72px-1rem)], the bar's two heights, until then

// ── Made-up viewers ──────────────────────────────────────────────────────────

interface Viewer { readonly label: string; readonly owner: boolean; readonly failed: string | null }
/** An owner whose sign-out failed: a dotted label, so its letters are not its first two characters. */
const OWNER: Viewer = { label: 'isolde.fenwick', owner: true, failed: 'The latch stuck. Press it once more.' };
/** A viewer who is no owner, whose label is two words, with no failure. */
const MEMBER: Viewer = { label: 'Odalys Ferro', owner: false, failed: null };
/** A viewer the bar is handed no label for. */
const NAMELESS: Viewer = { label: '', owner: false, failed: null };

/** The bar as a page draws it, its panel shut: inside the provider that says which panel is open, and nothing else. FRAME-01 (2026-12-29): re-pointed — the pathname context, for the page the bar named, until then. */
const barOf = (viewer: Viewer): string => renderToStaticMarkup(
  createElement(RailStateProvider, null, createElement(ShellBar, { userLabel: viewer.label, isAdmin: viewer.owner, onSignOut: () => undefined, signOutError: viewer.failed })),
);
/** The menu as the bar's panel draws it for a viewer, with a made-up last part. */
const menuOf = (viewer: Viewer): string => renderToStaticMarkup(createElement(UtilitiesMenu, { isAdmin: viewer.owner, initials: accountInitialsOf(viewer.label), who: viewer.label }, createElement('i', null, 'what the bar hands')));
/** The menu drawn alone, as the older tests draw it. */
const menuAlone = (props: { isAdmin?: boolean }): string => renderToStaticMarkup(createElement(UtilitiesMenu, props));
/** Where each piece stands in an html: every one of them there, in the order given. */
function inOrder(html: string, pieces: readonly string[], what: string): void {
  let at = -1;
  for (const piece of pieces) {
    const next = html.indexOf(piece, at + 1);
    assert.ok(next > at, `${what}: ${piece}`);
    at = next;
  }
}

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

test('B2 THE BAR, DRAWN — one header, opening on the brand: the crest and the name, typed once each in the brand’s own file, one link with no tooltip; no page is named in it and no row of names is drawn, since the side menu and the band name the page (FRAME-01, 2026-12-29: the whole opening of the row over every page, the Dashboard named in it, until then); the older note and this step’s stand in its header, this step’s quoting nothing', () => {
  const drawn = barOf(MEMBER);
  assert.deepEqual([count(drawn, '<header'), count(drawn, 'data-shell-bar'), count(drawn, '<nav'), count(drawn, HOME_NAME)], [1, 1, 0, 0], 'one header, and no page named');
  const brand = /^<header [^>]*><a ([^>]*)>(.*?)<\/a>/.exec(drawn) ?? assert.fail(`the header opens on the brand — ${drawn.slice(0, 160)}`);
  assert.doesNotMatch(brand[1], /\btitle=/, 'no tooltip');
  assert.ok(brand[2].startsWith(`<img src="${CREST}" alt=""/>`) && brand[2].endsWith(`>${NAME}</span>`), `the crest, then the name — ${brand[2]}`);
  assert.deepEqual([count(code(BRAND), CREST), count(code(BRAND), NAME), count(code(BAR), CREST), count(code(BAR), NAME)], [1, 1, 0, 0], 'typed once each, in the brand’s own file');
  assert.doesNotMatch(code(BAR), /usePathname|SHELL_PAGES_NAME|text-brand-purple|>TS<|the map/, 'no page read, no row of names, and nothing of the slim bar');
  const notes = comments(BAR);
  assert.ok(notes.includes(' * NAV-01b: the slim top bar of the AppLayout shell — the Sidebar\'s replacement.'), 'the NAV-01b note stays as written');
  assert.equal(count(notes, STAMP), 1, 'this step’s stamp, once');
  assert.equal(notes.slice(notes.indexOf(STAMP), notes.indexOf('*/', notes.indexOf(STAMP))).includes('"'), false, 'its note quotes nothing');
});

// ── B3 · THE MENU ────────────────────────────────────────────────────────────

test('B3 THE MENU — the viewer’s label first, the letters beside it, and no one named and no letter drawn when there is none; then the list in its order, the owner’s pages at its end for an owner and for no one else; last what the bar hands it: the words of a failed sign-out, then the one sign-out, typed in the bar and nowhere in the menu (FRAME-01, 2026-12-29: the circle, its fold and each part’s class, whole, until then)', () => {
  const pages = OWNER_UTILITIES.map((utility) => `href="${utility.href}"`);
  const parts = ['>Pricing<', '>Contact<', '>Export my data<', '>Manage subscription<'];
  inOrder(menuOf(OWNER), ['data-account-who="true"', `>${accountInitialsOf(OWNER.label)}</span>`, `<span>${OWNER.label}</span>`, ...parts, '>Owner<', ...pages, 'data-account-foot="true"><i>what the bar hands</i></li></ul></div>'], 'an owner’s menu');
  const member = menuOf(MEMBER);
  inOrder(member, [`<span>${MEMBER.label}</span>`, ...parts, 'data-account-foot="true"'], 'the menu of a viewer who is no owner');
  for (const owners of ['>Owner<', ...pages]) assert.equal(member.includes(owners), false, `no ${owners} for a viewer who is no owner`);
  assert.deepEqual([count(menuOf(NAMELESS), 'data-account-who'), count(menuOf(NAMELESS), 'fr-avatar')], [0, 0], 'no label: no one named, and nothing in a letter’s place');
  // THE MENU ALONE, WITH NO PROPS: no one named, no last part, no owner's part.
  const bare = menuAlone({});
  assert.deepEqual([count(bare, 'data-account-who'), count(bare, 'data-account-foot'), count(bare, SIGN_OUT_WORDS), count(bare, 'role="alert"'), count(bare, '>Owner<')], [0, 0, 0, 0, 0]);
  assert.equal(menuAlone({ isAdmin: false }), bare, 'left out, the owner’s flag is no owner');
  // BY SOURCE: the bar hands the menu its three words and, last, the failure's words over the one sign-out.
  const bar = code(BAR);
  assert.ok(bar.includes([
    '        <UtilitiesMenu isAdmin={isAdmin} initials={initials} who={userLabel} onNavigate={() => setPanel(null)}>',
    '          {signOutError && <p role="alert" className="fr-list__failed">{signOutError}</p>}',
    '          <button type="button" onClick={onSignOut} className="fr-list__row" title="Sign out">',
    '            Sign out',
    '            <LogOut aria-hidden="true" />',
    '          </button>',
    '        </UtilitiesMenu>',
  ].join('\n')), 'the menu, and what it is handed');
  assert.deepEqual([count(bar, '<UtilitiesMenu'), count(bar, SIGN_OUT_WORDS), count(bar, 'accountInitialsOf')], [1, 2, 2], 'one menu; the sign-out’s words, its title and its words; the letters’ helper imported and called once');
  const noteLines = comments(BAR).split('\n');
  const noteEnd = noteLines.findIndex((line) => line.includes('section inside stays admin-only.'));
  assert.ok(noteEnd > 0 && noteLines.slice(noteEnd - 2, noteEnd + 1).join('\n').includes('SHELL-02: the menu renders for every signed-in viewer'), 'the SHELL-02 note, as written');
  assert.ok(bar.split('\n')[noteEnd + 1].startsWith('        <UtilitiesMenu isAdmin={isAdmin}'), 'and the menu is the line under it');
  assert.doesNotMatch(code(MENU), /sign.?out|log.?out|lucide/i, 'the menu’s file types no sign-out and imports no icon');
  const notes = comments(MENU);
  assert.equal(count(notes, STAMP), 1, 'this step’s stamp, once');
  assert.equal(notes.slice(notes.indexOf(STAMP), notes.indexOf('*/', notes.indexOf(STAMP))).includes('"'), false, 'its note quotes nothing');
});

// ── B4 · THE BAR'S CLASSES ───────────────────────────────────────────────────

test('B4 THE BAR’S CLASSES — every class the drawn bar and the drawn menu wear is the frame’s own or a picture’s, each of the frame’s ruled in its stylesheet; neither file wears a class of the public bar’s or types a colour, and globals.css names nothing of the bar’s (FRAME-01, 2026-12-29: five of the public bar’s classes and six typed here, compiled, until then)', () => {
  const html = barOf(OWNER) + menuOf(OWNER);
  const worn = [...new Set([...html.matchAll(/ class="([^"]*)"/g)].flatMap((m) => m[1].split(' ')))].filter((cls) => !cls.startsWith('lucide'));
  assert.ok(worn.length > 0 && worn.every((cls) => /^fr-[a-z]/.test(cls)), worn.join(' '));
  for (const cls of worn) assert.match(code(FRAME), new RegExp(`\\.${cls}(?![\\w-])`), `${cls}: ruled in the frame’s stylesheet`);
  for (const file of [BAR, MENU]) assert.doesNotMatch(code(file), /(^|[^\w-])ts-[a-z]|#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/, `${file}: no class of the public bar’s, no colour`);
  for (const mine of ['shell-bar', 'account-circle', 'account-who', 'account-foot', 'shell-page']) assert.equal(count(code(GLOBALS), mine), 0, `${mine}: named in no rule`);
});

// ── B5 · THE CALENDAR'S ROOM ─────────────────────────────────────────────────

test('B5 THE CALENDAR’S ROOM — the room’s line stands once, on the line it stood on, as typed: from sm, the window’s height less the header’s and the band’s and the wide main’s padding, both by the measures the frame’s stylesheet declares (FRAME-01, 2026-12-29: less the bar row’s two heights, typed in it, until then); no height of the bar’s is typed in the file, which keeps its 86 lines, and this step’s notes stand, quoting nothing', () => {
  const page = code(PAGE);
  assert.equal(count(page, `\n      <div data-calendar-room className="${ROOM}">\n`), 1, 'the room’s line, once, as typed');
  assert.equal(count(page, 'data-calendar-room'), 1, 'one room');
  assert.doesNotMatch(page, /100vh|60px|72px|4rem|-1px\b/, 'no height of a bar’s');
  for (const measure of ['--fr-head', '--fr-band']) assert.match(code(FRAME), new RegExp(`${measure}: `), `${measure}: declared by the frame’s stylesheet`);
  assert.equal(page.split('\n').length - 1, 86, 'the file keeps its 86 lines');
  assert.ok(page.split('\n')[80].includes('data-calendar-room'), 'the room stands on the line it stood on');
  const notes = comments(PAGE).split('\n');
  const above = notes.slice(75, 78).join('\n');
  assert.ok(above.includes('the frame\'s header and the band stand above it now, each by its own measure (frame.css --fr-head, --fr-band)') && above.includes('DASH-02 (2026-12-27): the bar\'s row was 60px and from lg 72px, with no border under it'), 'the note above the room, in the three lines it has, this step’s part of it now the record');
  assert.equal(above.includes('"'), false, 'the note above the room quotes nothing');
  const stamped = notes.filter((line) => line.includes(STAMP));
  assert.equal(stamped.length, 1, 'the header carries this step’s stamp, on one line');
  assert.match(stamped[0], /^ \* phone keeps the layout it had\. DASH-02 \(Alex, 2026-12-27\) — THE ROOM STANDS UNDER THE NEW BAR: /, 'on the line the room’s own paragraph ends on');
  assert.equal(stamped[0].slice(stamped[0].indexOf(STAMP)).includes('"'), false, 'the header’s note quotes nothing');
});
