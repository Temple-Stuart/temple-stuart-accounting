/**
 * FRAME-01 (2026-12-29): THE SIGNED-IN FRAME. The words and the rules (src/lib/shellFrame.ts); the side menu and the state it
 * shares (src/components/shell/Rail.tsx, RailState.tsx), the brand (ShellBrand.tsx), the panel of every tool (AllTools.tsx),
 * the frame's one panel (FrameDialog.tsx), the band (PageBand.tsx), the openers (ToolOpener.tsx) and the stylesheet
 * (frame.css), all beside the menu; the bar and the account's list (src/components/ui/ShellBar.tsx, UtilitiesMenu.tsx); the
 * layout every page wears (AppLayout.tsx beside them), the cockpit's and the signed-in home's own; and the front door.
 *   F1 THE WORDS AND THE RULES · F2 THE SIDE MENU · F3 ITS KEYS · F4 EVERY TOOL · F5 THE SEARCH · F6 THE BAR, THE BOX AND
 *   THE PANEL · F7 THE DIALOG · F8 THE BAND · F9 THE OPENERS · F10 THE STYLESHEET · F11 THE PUBLIC PAGE
 *
 * HOW IT READS THEM: each component's own code is transpiled and run over stand-ins — React's state, effects and refs, a
 * document that knows what holds the focus and who listens for a key, a router, a read whose answer the test gives — then a
 * press is made or a key sent, and what it did is read. A name a file imports that is not handed to it fails. No database, no
 * browser, no network, no clock. The home's dates are dates01.test.ts's (D1 to D3), and the room under the band is
 * calFill.test.ts's (T2).
 *
 * Made-up everything: the viewers and their labels, the words of a failure, a family of two tools, every query. Per PINS-01 it
 * pins this step's own files: the registry's tools and families, the owner's pages, the page's name and its address are read
 * by their constants and typed nowhere here.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import postcss, { type AtRule, type Rule } from 'postcss';
import tailwindcss from 'tailwindcss';
import ts from 'typescript';
import tailwindConfig from '../../../tailwind.config';
Object.assign(globalThis, { React }); // the views' JSX reads React as a global under tsx (dates01.test.ts's way)
import { code } from '../sourceText';
import * as answersLeaf from '../answers';
import { ANSWERS_HOME } from '../answers';
import { ACCOUNT_QUARTETS, GREY_QUARTET, SEVERAL_QUARTET } from '../calendar/accountPalette';
import * as lockLeaf from '../categoryLock';
import { isTabLocked } from '../categoryLock';
import * as pagesLeaf from '../home/dashboardPages'; // DASH-09 (2027-01-02): the leaf of the Dashboard's pages — the menu read the name's own leaf until then
import { BOOKS_MENU_PAGES, BOOKS_MENU_WORDS, HOME_PAGES, homeMenuNameOf, homePagePath } from '../home/dashboardPages'; // DASH-10 (2027-01-02): re-pointed — the pages under the books' name, and the leaf's words for a row; the books and the pages' names themselves until then
import * as navLeaf from '../nav';
import { navFamilies, navToolByName, navToolsOfScreen, phasesRenderedOn, type NavFamily, type NavTool } from '../nav';
import * as offerLeaf from '../offer';
import { TOOL_GATE } from '../offer';
import * as shellBarLeaf from '../shellBar';
import { ACCOUNT_MENU_NAME, accountInitialsOf } from '../shellBar';
import * as frameLeaf from '../shellFrame';
import {
  CLOSE_WORDS, COLLAPSE_MENU_WORDS, EXPAND_MENU_WORDS, FIND_TOOL_KEY, FIND_TOOL_KEY_WORDS, FIND_TOOL_WORDS, HOMEPAGE_WORDS, LOCKED_WORDS,
  NO_TOOL_WORDS, OPEN_MENU_WORDS, PLANNED_WORDS, PUBLIC_HOME_HREF, PUBLIC_HOME_PARAM, SHORTCUTS_WORDS, SHORTCUT_TOOLS, SIDE_MENU_NAME,
  bandOf, familyWords, searchToolsWords, toolsFor,
} from '../shellFrame';
import * as shellMenuLeaf from '../shellMenu';
import { OWNER_UTILITIES } from '../shellMenu';
import * as registryLeaf from '../toolRegistry';
import { COCKPIT_PATH, COCKPIT_PRIMARY_TOOL, FAMILIES, TOOL_REGISTRY } from '../toolRegistry';
import PageBand from '@/components/shell/PageBand';
import { activeToolOf } from '@/components/shell/Rail';
import { RailStateProvider, useRailState } from '@/components/shell/RailState';

const SHELL = 'src/components/shell';
const RAIL = `${SHELL}/Rail.tsx`;
const PAGE_LINK = 'src/components/home/HomePageLink.tsx'; // DASH-09 (2027-01-02): the one link to a page of the Dashboard, a row of the menu
const BRAND = `${SHELL}/ShellBrand.tsx`;
const ALL_TOOLS = `${SHELL}/AllTools.tsx`;
const DIALOG = `${SHELL}/FrameDialog.tsx`;
const OPENER = `${SHELL}/ToolOpener.tsx`;
const FRAME = `${SHELL}/frame.css`;
const BAR = 'src/components/ui/ShellBar.tsx';
const MENU = 'src/components/ui/UtilitiesMenu.tsx';
const LAYOUT = 'src/components/ui/AppLayout.tsx';
const COCKPIT = 'src/components/home/HomeClient.tsx';
const COCKPIT_PAGE = 'src/app/[tab]/page.tsx';
const LAUNCHER = 'src/components/home/ModuleLauncher.tsx';
const HOME = 'src/components/answers/AnswersClient.tsx';
const FRONT_DOOR = 'src/app/page.tsx';
const ROOT_LAYOUT = 'src/app/layout.tsx';
const GLOBALS = 'src/app/globals.css';

// ── What the registry holds, read once ───────────────────────────────────────

const EVERY_FAMILY = navFamilies(TOOL_GATE);
const EVERY_TOOL = EVERY_FAMILY.flatMap((family) => family.tools);
/** The tools that open a page, each with its address. */
const BUILT = EVERY_TOOL.flatMap((tool) => (tool.href === null ? [] : [{ tool, href: tool.href }]));
const SHORTCUTS = SHORTCUT_TOOLS.map((name) => navToolByName(name, TOOL_GATE));

// ── THE STAND-INS ────────────────────────────────────────────────────────────

type Props = Readonly<Record<string, unknown>>;
type Kid = Drawn | string;
type Heard = 'onClick' | 'onKeyDown' | 'onSubmit';

/** An event at an element, heard from it out to the page's edge as a browser hands one on. True when the browser's own use of it was kept from it. */
function hear(target: Drawn, name: Heard, key?: string): boolean {
  let kept = false;
  for (let at: Drawn | null = target; at !== null; at = at.parent) (at.props[name] as ((e: unknown) => void) | undefined)?.({ target, currentTarget: at, key, preventDefault: () => { kept = true; } });
  return kept;
}

/** An element of a drawn page: its tag, what it carries, what stands in it — and what a browser lets a page's code ask of it. */
class Drawn {
  props: Props = {};
  kids: readonly Kid[] = [];
  /** A dialog's own: whether it is shown, and what was asked of the browser, in order. */
  open = false;
  readonly asked: string[] = [];
  constructor(readonly tag: string, readonly parent: Drawn | null, private readonly ground: { activeElement: Drawn | null; readonly pressed: Drawn[] }) {}
  /** Every element inside, in the page's order. */
  get inside(): readonly Drawn[] { return this.kids.flatMap((kid) => (typeof kid === 'string' ? [] : [kid, ...kid.inside])); }
  /** Its words, those of what stands in it among them. */
  get words(): string { return this.kids.map((kid) => (typeof kid === 'string' ? kid : kid.words)).join(''); }
  /** By one attribute, one class or a tag: [data-room], .fr-shade, dialog. */
  querySelectorAll(selector: string): readonly Drawn[] {
    return this.inside.filter((one) => (selector.startsWith('[') ? one.props[selector.slice(1, -1)] !== undefined : selector.startsWith('.') ? String(one.props.className).split(' ').includes(selector.slice(1)) : one.tag === selector));
  }
  querySelector(selector: string): Drawn | null { return this.querySelectorAll(selector)[0] ?? null; }
  focus(): void { this.ground.activeElement = this; }
  click(): void { this.ground.pressed.push(this); hear(this, 'onClick'); }
  showModal(): void { this.asked.push('showModal'); this.open = true; }
  close(): void { this.asked.push('close'); this.open = false; }
}

/** A file's own code, run: transpiled as it stands, its imports handed in by name — a name it imports that is not handed in fails. */
const transpiled = new Map<string, string>();
function load(file: string, modules: Props, globals: Props = {}): Props {
  const js = transpiled.get(file) ?? ts.transpileModule(code(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
  transpiled.set(file, js);
  const exported: Record<string, unknown> = {};
  const hand = (name: string): unknown => (Object.hasOwn(modules, name) ? modules[name] : assert.fail(`${file} imports ${name}, and this test hands it no such thing`));
  new Function('require', 'exports', 'React', ...Object.keys(globals), js)(hand, exported, React, ...Object.values(globals));
  return exported;
}

/** A module whose default is an element of its own name, read by what it is handed. */
const standIn = (name: string): Props => ({ __esModule: true, default: name });
const LINK = standIn('Link');
/** The pictures a file draws, each an element of its own name. */
const pictures = (...names: string[]): Props => Object.fromEntries(names.map((name) => [name, name]));

interface Slot { readonly cells: unknown[]; readonly setters: Array<(next: unknown) => void>; readonly effects: Array<{ deps: readonly unknown[]; cleanup: (() => void) | null }> }
interface Due { readonly slot: Slot; readonly at: number; readonly run: () => unknown; readonly deps: readonly unknown[] }

/**
 * A page, stood in. React's state, refs and effects are held for each component by where it stands, and lost when it leaves; a
 * draw's effects run after it, a child's before its parent's, every cleanup before any of them; a state that is set draws again.
 */
function stage() {
  const slots = new Map<string, Slot>();
  const nodes = new Map<string, Drawn>();
  const pressed: Drawn[] = [];
  const listeners: Array<(e: unknown) => void> = [];
  const document = {
    pressed,
    activeElement: null as Drawn | null,
    addEventListener: (type: string, run: (e: unknown) => void): void => { assert.equal(type, 'keydown'); listeners.push(run); },
    removeEventListener: (type: string, run: (e: unknown) => void): void => { assert.ok(type === 'keydown' && listeners.includes(run), 'it takes back the listener it set'); listeners.splice(listeners.indexOf(run), 1); },
  };
  let now: { readonly slot: Slot; cell: number; effect: number; readonly due: Due[] } | null = null;
  let dirty = false;
  const own = () => now ?? assert.fail('a hook is called in a component');
  const useState = (init: unknown): [unknown, (next: unknown) => void] => {
    const here = own();
    const { cells, setters } = here.slot;
    const at = here.cell;
    here.cell += 1;
    if (at === cells.length) {
      cells.push(typeof init === 'function' ? (init as () => unknown)() : init);
      setters.push((next) => { cells[at] = typeof next === 'function' ? (next as (was: unknown) => unknown)(cells[at]) : next; dirty = true; });
    }
    return [cells[at], setters[at]];
  };
  const useRef = (init: unknown): unknown => useState(() => ({ current: init }))[0];
  const useEffect = (run: () => unknown, deps: readonly unknown[]): void => {
    const here = own();
    const at = here.effect;
    here.effect += 1;
    const held = here.slot.effects[at];
    if (held === undefined || held.deps.length !== deps.length || held.deps.some((dep, i) => !Object.is(dep, deps[i]))) here.due.push({ slot: here.slot, at, run, deps });
  };
  const react: Props = { useState, useRef, useEffect, Fragment: React.Fragment, Suspense: React.Suspense };

  const page = new Drawn('page', null, document);
  let shown: React.ReactNode = null;
  /** What a piece of a page draws, at the place it stands: a component is run, and an element is kept while it stands there. */
  function expand(piece: unknown, path: string, parent: Drawn, standing: Set<string>, due: Due[]): Kid[] {
    if (piece === null || piece === undefined || typeof piece === 'boolean') return [];
    if (typeof piece === 'string' || typeof piece === 'number') return [String(piece)];
    if (Array.isArray(piece)) return piece.flatMap((kid: { key?: string | null } | null, i) => expand(kid, `${path}.${kid?.key ?? i}`, parent, standing, due));
    const { type, props, ref } = piece as { type: unknown; props: Props; ref: { current: unknown } | null };
    if (typeof type === 'symbol') return expand(props.children, `${path}.`, parent, standing, due);
    const at = `${path}/${typeof type === 'function' ? type.name : String(type)}`;
    standing.add(at);
    if (typeof type === 'function') {
      const slot = slots.get(at) ?? { cells: [], setters: [], effects: [] };
      slots.set(at, slot);
      const outer = now;
      now = { slot, cell: 0, effect: 0, due: [] };
      const drawn = (type as (props: Props) => unknown)(props);
      const later = now.due;
      now = outer;
      const kids = expand(drawn, at, parent, standing, due);
      due.push(...later);
      return kids;
    }
    assert.equal(typeof type, 'string', `${path}: a component or an element, not ${String(type)}`);
    const node = nodes.get(at) ?? new Drawn(String(type), parent, document);
    nodes.set(at, node);
    node.props = props;
    node.kids = expand(props.children, at, node, standing, due);
    if (ref) ref.current = node;
    return [node];
  }
  function draw(): void {
    for (let turn = 0; turn < 12; turn += 1) {
      dirty = false;
      const standing = new Set<string>();
      const due: Due[] = [];
      page.kids = expand(shown, '', page, standing, due);
      for (const [at, slot] of slots) if (!standing.has(at)) { for (const effect of slot.effects) effect.cleanup?.(); slots.delete(at); }
      for (const [at, node] of nodes) if (!standing.has(at)) { if (document.activeElement === node) document.activeElement = null; nodes.delete(at); }
      for (const { slot, at } of due) slot.effects[at]?.cleanup?.();
      for (const { slot, at, run, deps } of due) { const cleanup = run(); slot.effects[at] = { deps, cleanup: typeof cleanup === 'function' ? (cleanup as () => void) : null }; }
      if (!dirty) return;
    }
    assert.fail('the page did not settle');
  }
  return {
    document, listeners, pressed, draw,
    /** A file's own code over this page's React and document, and what else it is handed. */
    load: (file: string, modules: Props, globals: Props = {}): Props => load(file, { react, ...modules }, { document, ...globals }),
    show: (what: React.ReactNode): void => { shown = what; draw(); },
    /** A state that is kept outside the page moved: it is drawn again. */
    moved: (): void => { dirty = true; },
    all: (selector: string): readonly Drawn[] => page.querySelectorAll(selector),
    one: (selector: string): Drawn => { const found = page.querySelectorAll(selector); assert.equal(found.length, 1, `one ${selector} on the page`); return found[0]; },
    words: (): string => page.words,
    press: (at: Drawn): void => { hear(at, 'onClick'); draw(); },
    submit: (at: Drawn): boolean => { const kept = hear(at, 'onSubmit'); draw(); return kept; },
    key: (at: Drawn, key: string): boolean => { const kept = hear(at, 'onKeyDown', key); draw(); return kept; },
    type: (box: Drawn, value: string): void => { (box.props.onChange as (e: unknown) => void)({ target: { value } }); draw(); },
    /** A key pressed anywhere on the page: whoever listens on the document hears it. */
    keyOnPage: (e: Props): boolean => { let kept = false; for (const run of [...listeners]) run({ ...e, preventDefault: () => { kept = true; } }); draw(); return kept; },
  };
}
type Stage = ReturnType<typeof stage>;
/** A component of a file that was run, as React takes one. */
const of = (module: Props, name = 'default'): React.ComponentType<Props> => module[name] as React.ComponentType<Props>;
/** The first span in a row: its own words, with no key or picture beside them. */
const nameOn = (row: Drawn): string => row.querySelector('span')?.words ?? assert.fail(`${row.tag} has no span`);

/** The state the bar and the menu share, stood in: what it holds, and everything said to it since it was last asked. */
interface Holds { open: boolean; drawer: boolean; panel: 'account' | 'tools' | null }
function shellOver(page: Stage, start: Partial<Holds> = {}) {
  const holds: Holds = { open: true, drawer: false, panel: null, ...start };
  const heard: string[] = [];
  const say = (name: keyof Holds) => (next: unknown): void => {
    Object.assign(holds, { [name]: typeof next === 'function' ? (next as (was: unknown) => unknown)(holds[name]) : next });
    heard.push(`${name} ${String(holds[name])}`);
    page.moved();
  };
  const setters = { setOpen: say('open'), setDrawer: say('drawer'), setPanel: say('panel') };
  return { holds, said: (): string[] => heard.splice(0), set: (next: Partial<Holds>): void => { Object.assign(holds, next); page.draw(); }, module: { useRailState: () => ({ ...holds, ...setters }) } };
}
const brandOn = (page: Stage): Props => page.load(BRAND, { 'next/link': LINK, '@/lib/answers': answersLeaf });
const dialogOn = (page: Stage): Props => page.load(DIALOG, { 'lucide-react': pictures('X'), '@/lib/shellFrame': frameLeaf });

/** The side menu at an address, its own code run, the panel of every tool an element of its name. DASH-09 (2027-01-02): re-pointed — the link its rows of the Dashboard's pages are is loaded too, its own code at the same address, with the pictures of those rows and the leaf of the pages. */
function railAt(address: string, start: Partial<Holds> = {}, props: Props = {}) {
  const page = stage();
  const shell = shellOver(page, start);
  const navigation = { usePathname: () => address };
  const rail = page.load(RAIL, {
    'next/link': LINK, 'next/navigation': navigation,
    'lucide-react': pictures('BriefcaseBusiness', 'CalendarDays', 'ChartCandlestick', 'Clock3', 'ExternalLink', 'FileChartColumn', 'Globe', 'LayoutDashboard', 'PanelLeftClose', 'PanelLeftOpen', 'Plane', 'Search', 'SquareCheck', 'UserRound', 'X'), // DASH-10 (2027-01-02): re-pointed — and the picture of the row of your travel
    '@/lib/home/dashboardPages': pagesLeaf, '@/components/home/HomePageLink': page.load(PAGE_LINK, { 'next/link': LINK, 'next/navigation': navigation, '@/lib/home/dashboardPages': pagesLeaf }),
    '@/lib/offer': offerLeaf, '@/lib/nav': navLeaf, '@/lib/shellFrame': frameLeaf, '@/lib/toolRegistry': registryLeaf,
    '@/components/shell/AllTools': standIn('AllTools'), '@/components/shell/RailState': shell.module, '@/components/shell/ShellBrand': brandOn(page),
  });
  page.show(createElement(of(rail), props));
  return { page, shell, menu: page.one('[data-rail]'), rows: page.all('[data-menu-row]'), toggle: page.one('[data-rail-toggle]'), panel: page.one('AllTools') };
}

/** Every promise that is ready runs to its end. */
const settled = (): Promise<void> => new Promise((done) => { setImmediate(done); });
/** The browser's read, stood in: what was asked, and an answer when the test gives one. */
function reads() {
  const asked: string[] = [];
  const waiting: Array<(answer: unknown) => void> = [];
  return {
    asked,
    fetch: (address: string): Promise<unknown> => new Promise((answer) => { asked.push(address); waiting.push(answer); }),
    answer: async (page: Stage, status: number, body: unknown = {}): Promise<void> => { (waiting.shift() ?? assert.fail('nothing was asked'))({ ok: status < 300, status, json: async () => body }); await settled(); page.draw(); },
  };
}
const ME = '/api/auth/me';
/** A made-up viewer, as the profile read answers one. */
const VIEWER = { id: 'v-1', email: 'odalys@made-up.example', name: 'Odalys Ferro', isAdmin: false, entitledCategories: ['a-made-up-key'] };

const count = (text: string, piece: string): number => text.split(piece).length - 1;
const never = (what: string) => (): never => assert.fail(`${what} is not called`);

// ── F1 · THE WORDS AND THE RULES ─────────────────────────────────────────────

/** A made-up family: its tools, each with the labels of the pages it owns. */
const madeFamily = (name: string, tools: Readonly<Record<string, readonly string[]>>): NavFamily => ({
  name, tools: Object.entries(tools).map(([tool, pages]) => ({ name: tool, subRows: pages.map((label) => ({ label, door: { kind: 'route', href: `/${label}` } })) })),
}) as unknown as NavFamily;

test('F1 THE WORDS AND THE RULES — each word of the frame’s, once; a family’s name said as a sentence says it; the search finds a tool by its name and by a page it owns, the spaces round what is typed and letter case aside, in the order it was handed, with no family left empty, and everything while nothing is typed; the band of every built tool’s address, of a page under it, of every page a tool owns and of every owner’s page, and none for an address of nothing', () => {
  assert.deepEqual(
    [SIDE_MENU_NAME, SHORTCUTS_WORDS, FIND_TOOL_WORDS, FIND_TOOL_KEY, FIND_TOOL_KEY_WORDS, HOMEPAGE_WORDS, PUBLIC_HOME_PARAM, PUBLIC_HOME_HREF, COLLAPSE_MENU_WORDS, EXPAND_MENU_WORDS, OPEN_MENU_WORDS, CLOSE_WORDS, PLANNED_WORDS, LOCKED_WORDS, NO_TOOL_WORDS, searchToolsWords(7)],
    ['Main', 'Shortcuts', 'Find a tool', 'k', '⌘ K', 'Homepage', 'homepage', '/?homepage=1', 'Collapse the side menu', 'Expand the side menu', 'Open the menu', 'Close', 'Planned', 'Locked', 'No tool by that name.', 'Search the 7 tools'],
  );
  assert.equal(SHORTCUTS.length, 3, 'three everyday tools');
  for (const { name, door } of SHORTCUTS) assert.ok(door !== null, `${name}: a shortcut opens a page`);
  // A FAMILY IN WORDS.
  assert.deepEqual(['JARS ON A SHELF', 'JARS', 'j', ''].map(familyWords), ['Jars on a shelf', 'Jars', 'J', '']);
  // THE SEARCH.
  const shelf = madeFamily('THE SHELF', { Kettle: [], Lantern: ['Wicks'] });
  const shed = madeFamily('THE SHED', { Ladder: ['Rungs', 'Kettle hooks'], Spade: [] });
  const found = (typed: string): string[] => toolsFor([shelf, shed], typed).flatMap((family) => [family.name, ...family.tools.map((tool) => tool.name)]);
  for (const nothing of ['', '   ']) assert.deepEqual(toolsFor([shelf, shed], nothing), [shelf, shed], 'nothing typed: the families as they were handed');
  assert.deepEqual(found('kettle'), ['THE SHELF', 'Kettle', 'THE SHED', 'Ladder'], 'by a name, and by a page it owns');
  assert.deepEqual(found('  LaN '), ['THE SHELF', 'Lantern'], 'spaces round it and letter case aside; no family left empty');
  assert.deepEqual(found('wick'), ['THE SHELF', 'Lantern'], 'by a page it owns alone');
  assert.deepEqual(found('the sh'), [], 'a family’s name finds nothing');
  assert.deepEqual([shelf.tools.length, shed.tools.length], [2, 2], 'what it was handed is as it was');
  // THE BAND, for every address the registry and the owner's list hold.
  for (const { tool, href } of BUILT) {
    const own = { title: tool.name, line: [familyWords(tool.family)] };
    for (const address of [href, `${href}/made-up`]) assert.deepEqual(bandOf(activeToolOf(address), address), own, address);
    for (const page of tool.subRows) assert.deepEqual(bandOf(activeToolOf(page.door.href), page.door.href), { title: page.label, line: [tool.name, familyWords(tool.family)] }, page.door.href);
  }
  assert.ok(BUILT.some(({ tool }) => tool.subRows.length > 0) && OWNER_UTILITIES.length > 0, 'pages of both kinds were read');
  for (const own of OWNER_UTILITIES) {
    assert.deepEqual(bandOf(activeToolOf(own.href), own.href), { title: own.label, line: [] }, own.href);
    assert.equal(bandOf(activeToolOf(`${own.href}/made-up`), `${own.href}/made-up`), null, 'an owner’s page is known by its whole address');
  }
  for (const nothing of ['/made-up', '/', ANSWERS_HOME, null]) assert.equal(bandOf(activeToolOf(nothing), nothing), null, `${nothing}: no name of its own here, so no band`);
});

// ── F2 · THE SIDE MENU ───────────────────────────────────────────────────────

test('F2 THE SIDE MENU — on ten addresses its eleven rows stand in order (DASH-10, 2027-01-02: re-pointed — a row for your travel, the last of the books’ group; on nine addresses its ten rows until then. DASH-09, 2027-01-02: re-pointed — the Dashboard, the statements and a row for each book, in a group of their own, before the shortcuts; on five addresses its six rows, and one group, until then), each with its picture and its door, and the page that is open is said on its own row alone; folded, each row’s title is its words, and open it has none; the round button folds it and unfolds it; every row, the brand, Close and the shade send the drawer back; Find a tool opens the panel, which is handed every family, the tool the viewer is in and what the menu was handed; and the state they share begins open, in and with no panel', () => {
  // DASH-09 (2027-01-02): re-pointed — the Dashboard's five pages stand first, each a row at its own address; the one row of /home, by HOME_NAME, until then.
  // DASH-10 (2027-01-02): re-pointed — six pages, your travel's the sixth, and each row named by the leaf's words for it (homeMenuNameOf); five, each by its page's name, until then.
  const names = [...HOME_PAGES.map(homeMenuNameOf), ...SHORTCUT_TOOLS, FIND_TOOL_WORDS, HOMEPAGE_WORDS];
  const addresses = [...HOME_PAGES.map(homePagePath), ...SHORTCUTS.map(({ href }) => href ?? assert.fail('a shortcut opens a page')), '/made-up'];
  assert.deepEqual([addresses.length, names.length, addresses[0]], [10, 11, ANSWERS_HOME]);
  /** Where Find a tool stands among the rows: after the pages and the shortcuts. */
  const find = HOME_PAGES.length + SHORTCUTS.length;
  for (const [i, address] of addresses.entries()) {
    const { menu, rows, panel } = railAt(address);
    assert.deepEqual([menu.tag, menu.props['aria-label'], menu.props.tabIndex, menu.props['data-rail-open'], menu.props['data-rail-drawer']], ['nav', SIDE_MENU_NAME, -1, 'true', 'shut']);
    assert.deepEqual(rows.map((row) => [row.tag, nameOn(row), row.props.href]), [
      ...HOME_PAGES.map((page) => ['Link', homeMenuNameOf(page), homePagePath(page)]), ...SHORTCUTS.map(({ name, href }) => ['Link', name, href]), ['button', FIND_TOOL_WORDS, undefined], ['a', HOMEPAGE_WORDS, PUBLIC_HOME_HREF],
    ], address);
    assert.deepEqual(rows.map((row) => row.props['aria-current']), names.map((_, at) => (at === i && i < find ? 'page' : undefined)), `${address}: its own row alone`);
    assert.equal(panel.props.activeName, activeToolOf(address)?.name, 'the panel is told the tool the viewer is in');
  }
  // A page under the home's address is not the home; a page under a tool's is still that tool's.
  assert.deepEqual(railAt(`${ANSWERS_HOME}/made-up`).rows.flatMap((row) => row.props['aria-current'] ?? []), []);
  assert.deepEqual(railAt(`${addresses[find - 1]}/made-up`).rows.map((row) => row.props['aria-current']), names.map((_, at) => (at === find - 1 ? 'page' : undefined))); // DASH-09 (2027-01-02): re-pointed — the last shortcut, the eighth of ten rows; the fourth of six until then // DASH-10 (2027-01-02): the ninth of eleven now, found as it was
  // THE PICTURES, each for the eye alone; the key beside Find a tool; the public page in a tab of its own.
  const open = railAt(ANSWERS_HOME);
  assert.deepEqual(open.rows.map((row) => row.kids.flatMap((kid) => (typeof kid === 'string' || kid.tag === 'span' ? [] : [kid.tag]))), [['LayoutDashboard'], ['FileChartColumn'], ['UserRound'], ['BriefcaseBusiness'], ['ChartCandlestick'], ['Plane'], ['CalendarDays'], ['SquareCheck'], ['Clock3'], ['Search', 'kbd'], ['Globe', 'ExternalLink']]); // DASH-09 (2027-01-02): re-pointed — and the four pictures of the pages under the Dashboard // DASH-10 (2027-01-02): re-pointed — and the picture of your travel's, after Trading's
  for (const one of open.menu.inside.filter(({ tag }) => /^[A-Z]/.test(tag) && tag !== 'Link')) assert.equal(one.props['aria-hidden'], 'true', one.tag);
  assert.equal(open.rows[find].querySelector('kbd')?.words, FIND_TOOL_KEY_WORDS);
  assert.deepEqual([open.rows[find + 1].props.target, open.rows[find + 1].props.rel], ['_blank', 'noopener']);
  // DASH-09 (2027-01-02): re-pointed — two groups, each named by its own words: the books', holding a row for each, then the shortcuts'; the shortcuts' alone until then.
  // DASH-10 (2027-01-02): re-pointed — the books' group holds the leaf's own list of its pages (BOOKS_MENU_PAGES): a row for each book, then the one of your travel, by its row's words.
  assert.deepEqual(open.page.all('[role]').map((group) => [group.props.role, group.props['aria-label'], group.querySelector('h2')?.words, group.querySelectorAll('[data-menu-row]').map(nameOn)]), [
    ['group', BOOKS_MENU_WORDS, BOOKS_MENU_WORDS, BOOKS_MENU_PAGES.map(homeMenuNameOf)],
    ['group', SHORTCUTS_WORDS, SHORTCUTS_WORDS, [...SHORTCUT_TOOLS, FIND_TOOL_WORDS]],
  ]);
  // OPEN, no row has a title; FOLDED, each row's is its own words. The round button turns the one into the other.
  assert.deepEqual(open.rows.map((row) => row.props.title), names.map(() => undefined));
  const button = () => [open.menu.props['data-rail-open'], open.toggle.props['aria-expanded'], open.toggle.props['aria-label'], (open.toggle.kids[0] as Drawn).tag];
  assert.deepEqual(button(), ['true', true, COLLAPSE_MENU_WORDS, 'PanelLeftClose']);
  open.page.press(open.toggle);
  assert.deepEqual([open.shell.said(), button()], [['open false'], ['false', false, EXPAND_MENU_WORDS, 'PanelLeftOpen']]);
  assert.deepEqual(open.rows.map((row) => row.props.title), names);
  open.page.press(open.toggle);
  assert.deepEqual([open.shell.said(), open.rows.map((row) => row.props.title)], [['open true'], names.map(() => undefined)]);
  // THE DRAWER: its shade stands only while it is out; each of these sends it back, and Find a tool then opens the panel.
  assert.equal(open.page.all('[data-rail-shade]').length, 0, 'in: no shade');
  for (const at of [...names.keys(), '[data-shell-brand]', '.fr-rail__close', '[data-rail-shade]'] as const) { // DASH-09 (2027-01-02): re-pointed — each of the ten rows; of the six until then // DASH-10 (2027-01-02): of the eleven now
    const { page, shell, menu, rows } = railAt('/made-up', { drawer: true });
    assert.equal(menu.props['data-rail-drawer'], 'open');
    page.press(typeof at === 'number' ? rows[at] : page.one(at));
    assert.deepEqual([shell.said(), menu.props['data-rail-drawer'], page.all('[data-rail-shade]').length], [at === find ? ['drawer false', 'panel tools'] : ['drawer false'], 'shut', 0], `${at}`);
  }
  const brand = open.page.one('[data-shell-brand]');
  assert.deepEqual([brand.tag, brand.props.href, open.page.one('.fr-rail__close').props['aria-label'], open.rows[find].props['aria-haspopup']], ['Link', ANSWERS_HOME, CLOSE_WORDS, 'dialog']);
  // WHAT THE PANEL IS HANDED: every family, and what the menu was handed, as it was; the cockpit's section says the tool there.
  const handed = { onSelectModule: never('the section'), entitledKeys: ['a-made-up-key'], isAdmin: true };
  for (const [section, tool] of Object.entries(COCKPIT_PRIMARY_TOOL)) assert.equal(railAt('/made-up', {}, { ...handed, activeModule: section }).panel.props.activeName, tool, section);
  const { page, shell, panel } = railAt('/made-up', { panel: 'tools' }, handed);
  assert.deepEqual([panel.props.open, panel.props.families, panel.props.onSelectModule, panel.props.entitledKeys, panel.props.isAdmin], [true, EVERY_FAMILY, handed.onSelectModule, handed.entitledKeys, true]);
  for (const shuts of ['onClose', 'onNavigate']) { (panel.props[shuts] as () => void)(); page.draw(); assert.deepEqual([shell.said(), panel.props.open], [['panel null'], false], shuts); shell.set({ panel: 'tools' }); }
  assert.equal(railAt('/made-up', { panel: 'account' }).panel.props.open, false, 'the account’s panel is not this one');
  // WHERE THE SHARED STATE BEGINS, by its own provider.
  const begins: unknown[] = [];
  const Reads = (): null => { const { open: wide, drawer, panel: which } = useRailState(); begins.push([wide, drawer, which]); return null; };
  renderToStaticMarkup(createElement(RailStateProvider, null, createElement(Reads)));
  assert.deepEqual(begins, [[true, false, null]]);
});

// ── F3 · ITS KEYS ────────────────────────────────────────────────────────────

test('F3 ITS KEYS — K with the command key or with Ctrl sends the drawer back and opens the panel, and the browser’s own use of it is kept from it; K alone, with Alt or with Shift, another letter, and a press that carries no key do nothing; Escape sends the drawer back while it is out and says nothing while it is in; Up, Down, Home and End move between the rows, round at both ends; the menu takes the focus when the drawer comes out and hands it back when it goes in; and the listener is gone with the menu', () => {
  const { page, shell, menu, rows } = railAt('/made-up');
  assert.equal(page.listeners.length, 1, 'one listener on the page');
  for (const held of [{ metaKey: true }, { ctrlKey: true }]) for (const key of [FIND_TOOL_KEY, FIND_TOOL_KEY.toUpperCase()]) {
    assert.deepEqual([page.keyOnPage({ key, ...held }), shell.said()], [true, ['drawer false', 'panel tools']], `${key} with ${Object.keys(held)[0]}`);
    shell.set({ panel: null });
  }
  for (const other of [{ key: FIND_TOOL_KEY }, { key: FIND_TOOL_KEY, altKey: true }, { key: FIND_TOOL_KEY, ctrlKey: true, altKey: true }, { key: FIND_TOOL_KEY, metaKey: true, shiftKey: true }, { key: 'j', metaKey: true }, {}]) {
    assert.deepEqual([page.keyOnPage(other), shell.said()], [false, []], JSON.stringify(other));
  }
  // ESCAPE: in, nothing is said; out, the drawer goes back.
  assert.deepEqual([page.keyOnPage({ key: 'Escape' }), shell.said()], [false, []], 'the drawer is in');
  shell.set({ drawer: true });
  assert.deepEqual([page.keyOnPage({ key: 'Escape' }), shell.said(), menu.props['data-rail-drawer']], [false, ['drawer false'], 'shut']);
  // THE ROWS, by the four keys: from outside them Down goes to the first and Up to the last.
  const last = rows.length - 1;
  const walked = (from: Drawn | null, keys: readonly string[]): number[] => { page.document.activeElement = from; return keys.map((key) => { assert.equal(page.key(menu, key), true, `${key} is kept from the browser`); return rows.indexOf(page.document.activeElement as Drawn); }); };
  assert.deepEqual(walked(null, ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'End', 'ArrowDown', 'End', 'Home']), [0, 1, 0, last, last - 1, last, last, 0, last, 0]);
  assert.deepEqual(walked(menu, ['ArrowUp']), [last]);
  for (const key of ['Enter', 'Tab', 'a']) assert.deepEqual([page.key(menu, key), page.document.activeElement], [false, rows[last]], `${key} is the browser’s`);
  // THE FOCUS: taken when the drawer comes out, handed back when it goes in.
  const opener = rows[1];
  opener.focus();
  shell.set({ drawer: true });
  assert.equal(page.document.activeElement, menu, 'out: the menu holds the focus');
  page.press(page.one('[data-rail-shade]'));
  assert.equal(page.document.activeElement, opener, 'in: what held it has it back');
  // GONE with the menu.
  page.show(null);
  assert.equal(page.listeners.length, 0);
});

// ── F4 · EVERY TOOL ──────────────────────────────────────────────────────────

/** The panel's file or its list alone, run once on a page of its own — and a way to draw it over what it is handed, as often as the test asks. */
function toolsOn(which: string): { readonly page: Stage; readonly show: (props: Props) => void } {
  const page = stage();
  const tools = page.load(ALL_TOOLS, { 'next/link': LINK, 'lucide-react': pictures('ChevronRight', 'Search'), '@/lib/categoryLock': lockLeaf, '@/lib/shellFrame': frameLeaf, '@/components/shell/FrameDialog': dialogOn(page) });
  return { page, show: (props) => page.show(createElement(of(tools, which), { families: EVERY_FAMILY, onNavigate: () => undefined, ...props })) };
}
const listOver = (props: Props): Stage => { const { page, show } = toolsOn('AllToolsList'); show(props); return page; };
/** A row as a reader has it: what it is, its name, its address, and what stands at its end. */
const rowOf = (row: Drawn): unknown[] => { const end = row.kids[1] as Drawn; return [row.tag, nameOn(row), row.props.href, end.words === '' ? end.tag : end.words]; };
const lockedOn = (page: Stage): unknown[] => page.all('[data-tool-locked]').map((row) => row.props['data-tool']);

test('F4 EVERY TOOL — the registry’s families in their order, each by its words, and every tool in the registry’s order: a built one a door to its page, with each page it owns a door under it, one that is not built its name and Planned, with no door; the tool the viewer is in is said on its row alone; Locked by the offer’s own rule over the keys that were read, never before they are and never for the owner; on the cockpit a section opens in place and every other door is a link, and each door says it was used, once', () => {
  const page = listOver({ activeName: BUILT[0].tool.name });
  assert.deepEqual([EVERY_FAMILY.length, EVERY_TOOL.length], [FAMILIES.length, TOOL_REGISTRY.length]);
  assert.deepEqual(page.all('section').map((section) => [section.props['data-rail-family'], section.querySelector('h3')?.words]), EVERY_FAMILY.map(({ name }) => [name, familyWords(name)]));
  const wanted = (tool: NavTool): unknown[][] => [
    tool.href === null ? ['div', tool.name, undefined, PLANNED_WORDS] : ['Link', tool.name, tool.href, 'ChevronRight'],
    ...tool.subRows.map(({ label, door }) => ['Link', label, door.href, 'ChevronRight']),
  ];
  assert.deepEqual(page.all('li').map((li) => li.kids.map((row) => rowOf(row as Drawn))), EVERY_TOOL.map(wanted));
  assert.deepEqual(page.all('li').map((li) => (li.kids[0] as Drawn).props['data-tool']), TOOL_REGISTRY.map(({ name }) => name));
  assert.deepEqual(page.all('[data-room]').map((row) => row.props['data-room']), EVERY_TOOL.flatMap((tool) => tool.subRows.map(({ door }) => door.href)));
  assert.deepEqual(page.all('[data-tool-row]').length, page.all('Link').length, 'every door can be walked to, and nothing else');
  assert.deepEqual(page.all('[data-tool-unbuilt]').map((row) => [row.props['data-tool'], row.props['data-tool-status']]), EVERY_TOOL.filter(({ door }) => door === null).map(({ name, status }) => [name, status]));
  assert.deepEqual(page.all('[aria-current]').map((row) => row.props['data-tool']), [BUILT[0].tool.name], 'the one the viewer is in');
  // LOCKED: by the offer's rule, over the keys that were read.
  assert.deepEqual(lockedOn(page), [], 'no keys are read yet: nothing is said to be locked');
  const gates = [...new Set(BUILT.flatMap(({ tool }) => tool.gate ?? []))];
  const ruled = (keys: string[]): string[] => BUILT.flatMap(({ tool }) => (tool.gate !== null && tool.gate.startsWith('tab:') && isTabLocked(tool.gate, keys, false) ? [tool.name] : []));
  assert.ok(ruled([]).length > 0 && ruled([]).length < BUILT.length, 'some built tools are gated, and some are free');
  for (const keys of [[], ...gates.map((gate) => [gate])]) {
    const read = listOver({ entitledKeys: keys });
    assert.deepEqual(lockedOn(read), ruled(keys), `keys [${keys}]`);
    for (const row of read.all('[data-tool-locked]')) assert.deepEqual([row.props['data-tool-locked'], rowOf(row)[3], row.tag], ['true', LOCKED_WORDS, 'Link'], 'its chip, and still a door');
    assert.equal(read.all('[data-lock-chip]').length, ruled(keys).length);
  }
  assert.deepEqual(lockedOn(listOver({ entitledKeys: [], isAdmin: true })), [], 'never for the owner');
  // THE DOORS: off the cockpit each is a link; on it, a section of the cockpit's opens in place. Either says it was used.
  for (const cockpit of [false, true]) {
    const opened: string[] = [];
    let used = 0;
    const list = listOver({ onNavigate: () => { used += 1; }, ...(cockpit ? { onSelectModule: (key: string) => { opened.push(key); } } : {}) });
    const doors = EVERY_TOOL.flatMap((tool) => [...(tool.door === null ? [] : [tool.door]), ...tool.subRows.map(({ door }) => door)]);
    const inPlace = doors.flatMap((door) => (cockpit && door.kind === 'cockpit' ? [door.key] : []));
    assert.deepEqual(list.all('[data-tool-row]').map((row) => [row.tag, row.props.href]), doors.map((door) => (cockpit && door.kind === 'cockpit' ? ['button', undefined] : ['Link', door.href])));
    assert.equal(cockpit ? inPlace.length > 0 : inPlace.length === 0, true);
    for (const [i, row] of list.all('[data-tool-row]').entries()) { list.press(row); assert.equal(used, i + 1, 'a door says it was used, once'); }
    assert.deepEqual(opened, inPlace);
  }
});

// ── F5 · THE SEARCH ──────────────────────────────────────────────────────────

test('F5 THE SEARCH — the panel’s box is named and prompted by the count of the tools it is handed, and holds the focus as the panel opens; what is typed leaves the tools it finds, or says there is none; Enter opens the first door left, and nothing while nothing is typed; Down and Up walk the doors, round at both ends, from the box to the first and to the last; and what was typed is gone when the panel is shut', () => {
  const { page, show } = toolsOn('default');
  const props = { open: true, onClose: never('the panel') };
  show(props);
  const box = (): Drawn => page.one('input');
  const words = searchToolsWords(TOOL_REGISTRY.length);
  assert.deepEqual([box().props.type, box().props['aria-label'], box().props.placeholder, box().props.autoComplete, box().props.value], ['search', words, words, 'off', '']);
  assert.deepEqual([page.one('dialog').props['data-frame-dialog'], page.one('dialog').props['aria-label'], page.one('form').props.role], ['tools', FIND_TOOL_WORDS, 'search']);
  assert.equal(page.document.activeElement, box(), 'the box holds the focus');
  const left = (): unknown[] => page.all('li').map((li) => (li.kids[0] as Drawn).props['data-tool']);
  assert.deepEqual(left(), TOOL_REGISTRY.map(({ name }) => name), 'nothing typed: every tool');
  // ENTER, with nothing typed or spaces alone: nothing is pressed, and the page is not left.
  for (const nothing of ['', '   ']) { page.type(box(), nothing); assert.deepEqual([page.submit(page.one('form')), page.pressed.length], [true, 0], `typed [${nothing}]`); }
  // WHAT IS TYPED, by a page a tool owns: the list the rule leaves; Enter opens its first door.
  const owner = EVERY_TOOL.find((tool) => tool.subRows.length > 0) ?? assert.fail('a tool owns a page');
  const typed = ` ${owner.subRows[0].label.toUpperCase()} `;
  page.type(box(), typed);
  assert.deepEqual(left(), toolsFor(EVERY_FAMILY, typed).flatMap(({ tools }) => tools.map(({ name }) => name)));
  assert.ok(left().includes(owner.name) && left().length < EVERY_TOOL.length);
  assert.deepEqual([box().props['aria-label'], box().props.placeholder], [words, words], 'the count is of the tools it is handed, not of those it leaves');
  page.submit(page.one('form'));
  assert.deepEqual(page.pressed, [page.all('[data-tool-row]')[0]], 'the first door left, once');
  // DOWN AND UP between the doors that are left.
  page.type(box(), '');
  const doors = page.all('[data-tool-row]');
  const walked = (from: Drawn, keys: readonly string[]): number[] => { from.focus(); return keys.map((key) => { assert.equal(page.key(page.document.activeElement as Drawn, key), true); return doors.indexOf(page.document.activeElement as Drawn); }); };
  assert.deepEqual(walked(box(), ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowDown']), [0, 1, 0, doors.length - 1, 0]);
  assert.deepEqual(walked(box(), ['ArrowUp']), [doors.length - 1]);
  assert.equal(page.key(box(), 'ArrowLeft'), false, 'any other key is the browser’s');
  // NOTHING BY THAT NAME: said, and neither key nor Enter does anything.
  page.type(box(), 'no such tool');
  assert.deepEqual([page.all('li').length, page.one('.fr-tools__none').words, page.one('.fr-tools__none').props.role], [0, NO_TOOL_WORDS, 'status']);
  page.submit(page.one('form'));
  assert.deepEqual([page.key(box(), 'ArrowDown'), page.pressed.length], [false, 1]);
  // SHUT AND OPENED AGAIN: the whole list.
  show({ ...props, open: false });
  assert.deepEqual([page.all('input').length, page.all('li').length], [0, 0], 'shut: neither the box nor the list');
  show(props);
  assert.deepEqual([box().props.value, left().length], ['', TOOL_REGISTRY.length]);
});

// ── F6 · THE BAR, THE BOX AND THE PANEL ──────────────────────────────────────

/** The bar for a viewer, its own code run, with the brand's, the panel's and the account list's. */
function barFor(viewer: Props, start: Partial<Holds> = {}) {
  const page = stage();
  const shell = shellOver(page, start);
  const menu = page.load(MENU, { 'next/link': LINK, '@/lib/shellMenu': shellMenuLeaf, '@/lib/toolRegistry': registryLeaf, '@/lib/useExportDownload': { useExportDownload: () => ({ busy: false, error: null, run: never('the export') }) } }, { fetch: never('a read') });
  const bar = page.load(BAR, {
    'lucide-react': pictures('ChevronsUpDown', 'LogOut', 'Menu'), '@/components/shell/FrameDialog': dialogOn(page), '@/components/shell/RailState': shell.module, '@/components/shell/ShellBrand': brandOn(page),
    '@/lib/shellBar': shellBarLeaf, '@/lib/shellFrame': frameLeaf, './UtilitiesMenu': menu,
  });
  let signedOut = 0;
  page.show(createElement(of(bar), { userLabel: VIEWER.name, isAdmin: false, signOutError: null, onSignOut: () => { signedOut += 1; }, ...viewer }));
  return { page, shell, signedOut: () => signedOut };
}

test('F6 THE BAR, THE BOX AND THE PANEL — the phone’s header holds the brand, the viewer’s letters on a button that opens the account and the button that brings the menu out; the box at the menu’s foot holds the letters, the label and the word for it, and opens the same panel; shut, the panel holds nothing; open, the viewer, the list and last the sign-out, the words of a failed one over it; the owner’s pages for the owner alone; each link shuts the panel; and a viewer with no label is given neither letters nor a name', () => {
  const { page, shell } = barFor({});
  const letters = accountInitialsOf(VIEWER.name);
  const head = page.one('header');
  assert.deepEqual(head.kids.map((kid) => { const { tag, props } = kid as Drawn; return [tag, props['aria-label'], props['aria-haspopup']]; }), [['Link', page.one('[data-shell-brand]').props['aria-label'], undefined], ['button', ACCOUNT_MENU_NAME, 'dialog'], ['button', OPEN_MENU_WORDS, undefined]]);
  const [circle, box, opens] = [page.one('[data-account-circle]'), page.one('[data-account-box]'), page.one('[data-rail-drawer-toggle]')];
  assert.deepEqual([circle.props['data-account-circle'], circle.words, box.words, box.props.title, box.props['aria-haspopup']], [letters, letters, `${letters}${VIEWER.name}${ACCOUNT_MENU_NAME}`, VIEWER.name, 'dialog']);
  // THE DRAWER'S BUTTON.
  assert.equal(opens.props['aria-expanded'], false);
  page.press(opens);
  assert.deepEqual([shell.said(), opens.props['aria-expanded']], [['drawer true'], true]);
  // EITHER ACCOUNT BUTTON OPENS THE PANEL, which holds nothing until then.
  const panel = page.one('dialog');
  assert.deepEqual([panel.props['data-frame-dialog'], panel.props['aria-label'], panel.kids], ['account', ACCOUNT_MENU_NAME, []]);
  for (const button of [circle, box]) {
    page.press(button);
    assert.deepEqual([shell.said(), panel.open, page.all('[data-utilities-menu]').length], [['panel account'], true, 1]);
    page.press(page.one('.fr-dialog__close'));
    assert.deepEqual([shell.said(), panel.open, panel.kids], [['panel null'], false, []]);
  }
  shell.set({ panel: 'tools' });
  assert.deepEqual([panel.open, panel.kids], [false, []], 'the panel of every tool is not this one');
  // OPEN, for a viewer who is no owner: who they are, one list, and last the sign-out — with no failure said.
  shell.set({ panel: 'account' });
  assert.equal(page.one('[data-account-who]').words, `${letters}${VIEWER.name}`);
  for (const beside of [box, page.one('[data-account-who]')]) assert.equal(beside.querySelector('.fr-avatar')?.props['aria-hidden'], 'true', 'beside the label the letters are for the eye alone');
  const listed = (over: Stage): string[] => over.all('li').map((li) => li.words);
  const everyone = ['Pricing', 'Contact', 'Export my data', 'Manage subscription'];
  assert.deepEqual(listed(page), [...everyone, 'Sign out']);
  assert.deepEqual([page.one('ul').kids.length, page.one('[data-account-foot]').kids.length, page.all('[role]').length], [5, 1, 0]);
  // THE SIGN-OUT calls the page's own, and does not shut the panel: a failure has to be read in it.
  const owner = barFor({ isAdmin: true, signOutError: 'The latch stuck.' }, { panel: 'account' });
  assert.deepEqual(listed(owner.page), [...everyone, 'Owner', ...OWNER_UTILITIES.map(({ label }) => label), 'The latch stuck.Sign out']);
  const foot = owner.page.one('[data-account-foot]');
  assert.deepEqual(foot.kids.map((kid) => { const { tag, props } = kid as Drawn; return [tag, props.role, props.className]; }), [['p', 'alert', 'fr-list__failed'], ['button', undefined, 'fr-list__row']], 'the failure’s words over the button');
  owner.page.press(foot.kids[1] as Drawn);
  assert.deepEqual([owner.signedOut(), owner.shell.said()], [1, []]);
  // EACH LINK to a page of the app shuts the panel behind it.
  const links = owner.page.one('dialog').querySelectorAll('Link');
  assert.equal(links.length, 1 + OWNER_UTILITIES.length);
  for (const link of links) { owner.page.press(link); assert.deepEqual(owner.shell.said(), ['panel null'], `${link.props.href}`); owner.shell.set({ panel: 'account' }); }
  // NO LABEL: no letters, no name, no tooltip — and nothing in their place.
  const nameless = barFor({ userLabel: '' }, { panel: 'account' });
  assert.deepEqual([nameless.page.one('[data-account-circle]').words, nameless.page.one('[data-account-box]').words, nameless.page.one('[data-account-box]').props.title, nameless.page.all('[data-account-who]').length], ['', ACCOUNT_MENU_NAME, undefined, 0]);
});

// ── F7 · THE DIALOG ──────────────────────────────────────────────────────────

test('F7 THE DIALOG — said to be open it is shown once, and the focus goes to the first thing in it that asks for it; said to be shut it is shut once, and holds nothing; a press on the ground round it, its Close and the browser’s own shutting of it each ask for it to be shut, a press on anything inside does not, and the browser is not heard once it was shut from here', () => {
  const page = stage();
  let shuts = 0;
  const Dialog = of(dialogOn(page));
  const show = (open: boolean, inside: React.ReactNode = createElement('input', { 'data-dialog-first': true }), more: Props = {}): void => page.show(createElement(Dialog, { name: 'made-up', title: 'Made up', open, onClose: () => { shuts += 1; }, ...more }, createElement('p', null, 'first'), inside));
  show(false);
  const dialog = page.one('dialog');
  assert.deepEqual([dialog.asked, dialog.kids, page.document.activeElement], [[], [], null], 'shut from the start: nothing is asked and nothing drawn');
  assert.deepEqual([dialog.props['aria-label'], dialog.props['data-frame-dialog'], dialog.props.className], ['Made up', 'made-up', 'fr-dialog']);
  // OPENED: shown once, its head and its body drawn, the focus on what asks for it; drawn again, nothing more is asked.
  show(true);
  assert.deepEqual([dialog.asked, page.document.activeElement], [['showModal'], page.one('input')]);
  assert.deepEqual(dialog.kids.map((kid) => (kid as Drawn).props.className), ['fr-dialog__head', 'fr-dialog__body']);
  assert.deepEqual([page.one('h2').words, page.one('.fr-dialog__close').props['aria-label'], page.one('.fr-dialog__body').words], ['Made up', CLOSE_WORDS, 'first']);
  page.document.activeElement = page.one('.fr-dialog__close');
  show(true, createElement('input', { 'data-dialog-first': true, value: 'typed' }));
  assert.deepEqual([dialog.asked, page.document.activeElement], [['showModal'], page.one('.fr-dialog__close')], 'it is not shown twice, and the focus is not taken again');
  // THE THREE THAT ASK FOR IT TO BE SHUT, and a press inside, which does not.
  for (const inside of [page.one('p'), page.one('input'), page.one('h2'), page.one('.fr-dialog__head'), page.one('.fr-dialog__body')]) page.press(inside);
  assert.equal(shuts, 0, 'a press inside is not the ground’s');
  page.press(dialog);
  assert.equal(shuts, 1, 'the ground round it');
  page.press(page.one('.fr-dialog__close'));
  assert.equal(shuts, 2, 'Close, once');
  const browserShut = (): void => (dialog.props.onClose as () => void)();
  browserShut();
  assert.equal(shuts, 3, 'the browser’s own');
  // SHUT FROM HERE: asked of the browser once; it says so late, and that is not heard.
  show(false);
  assert.deepEqual([dialog.asked, dialog.kids], [['showModal', 'close'], []]);
  browserShut();
  assert.equal(shuts, 3, 'whoever mounts it knows already');
  // SHUT BY THE BROWSER ITSELF: nothing more is asked of it. With nothing inside that asks for the focus, it is left to the browser.
  show(true, null);
  assert.deepEqual([dialog.asked, page.document.activeElement], [['showModal', 'close', 'showModal'], null]);
  dialog.open = false;
  show(false);
  assert.deepEqual(dialog.asked, ['showModal', 'close', 'showModal']);
  show(false, null, { wide: true });
  assert.equal(dialog.props.className, 'fr-dialog fr-dialog--wide');
});

// ── F8 · THE BAND ────────────────────────────────────────────────────────────

const filesUnder = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === '__tests__' ? [] : filesUnder(join(dir, e.name))) : [join(dir, e.name)]));
/** The layouts over a folder of the app's, its own first, up to the root's. */
const layoutsOver = (dir: string): string[] => [...(readdirSync(dir).includes('layout.tsx') ? [join(dir, 'layout.tsx')] : []), ...(dir === 'src/app' ? [] : layoutsOver(dirname(dir)))];
/** Whether a page is drawn in the frame's layout, by its own file or by a layout over it — a page that only sends its reader on is not drawn at all. */
const inTheLayout = (page: string): boolean => !/\bredirect\(/.test(code(page)) && [page, ...layoutsOver(dirname(page))].some((file) => code(file).includes('<AppLayout'));
/** A page's address, by where its file stands: a part the address fills in is filled in with made-up. */
const addressOf = (page: string): string => dirname(page).replace('src/app', '').replace(/\[[^\]]+\]/g, 'made-up');

interface Asked { readonly address?: string; readonly status?: string; readonly answer?: number; readonly props?: Props }
/** The layout every page wears, its own code run round a made-up page: what it draws, and who was sent where. */
async function layoutOver({ address = '/made-up', status = 'unauthenticated', answer, props = {} }: Asked) {
  const page = stage();
  const me = reads();
  const sent: string[] = [];
  const router = { push: (to: string): void => { sent.push(to); } };
  const layout = page.load(LAYOUT, {
    'next/navigation': { useRouter: () => router, usePathname: () => address }, 'next-auth/react': { useSession: () => ({ data: null, status }), signOut: never('the sign-out') },
    '@/components/ui/ShellBar': standIn('ShellBar'), '@/components/shell/Rail': { ...standIn('Rail'), activeToolOf }, '@/components/shell/PageBand': standIn('PageBand'),
    '@/lib/auth/signOutFlow': { signOutFlow: never('the sign-out') }, '@/lib/shellFrame': frameLeaf,
  }, { fetch: me.fetch });
  page.show(createElement(of(layout), { bookkeepingBar: 'a bar, ', ...props }, 'a made-up page'));
  assert.deepEqual(me.asked, [ME], 'the one read it makes');
  if (answer !== undefined) await me.answer(page, answer, { user: VIEWER });
  for (const band of page.all('PageBand')) assert.equal(band.parent?.kids[0], band, 'the band stands first in the page’s column, over the page’s own bars');
  const [bar, rail, band] = ['ShellBar', 'Rail', 'PageBand'].map((name) => page.all(name).map(({ props: handed }) => handed));
  return { sent, words: page.words(), viewer: bar.map(({ userLabel, isAdmin }) => [userLabel, isAdmin]), keys: rail.map(({ entitledKeys }) => entitledKeys), band: band.map(({ title, line }) => [title, line]), waits: page.all('[data-shell-waiting]').map((one) => one.props.role) };
}

test('F8 THE BAND — a page’s name, the phrases under it with a dot between two for the eye alone, and its controls when it has any; every page that stands in the frame has one, by its address, by the cockpit’s open section or its own; while the viewer is being checked, or the cockpit still asks, the frame stands with the band, a menu that knows no key and a bar that names nobody, a word that it is loading in the page’s place, and nobody sent away; signed in, the page with the viewer’s name and keys; not signed in, nothing, and away to the front door; and the signed-in home names its viewer by its read alone', async () => {
  // THE MARKUP, whole.
  const drawn = (line: string[], controls?: React.ReactNode): string => renderToStaticMarkup(createElement(PageBand, { title: 'Made up', line }, controls));
  const words = '<div class="fr-band" data-page-band="Made up"><div class="fr-band__in"><div class="fr-band__words"><h1 class="fr-band__title">Made up</h1>';
  assert.equal(drawn([]), `${words}</div></div></div>`, 'its name alone');
  assert.equal(drawn(['One', 'Two', 'Three'], createElement('i', null, 'controls')), `${words}<p class="fr-band__line" data-page-band-line="true"><span>One</span><span aria-hidden="true">·</span><span>Two</span><span aria-hidden="true">·</span><span>Three</span></p></div><div class="fr-band__controls"><i>controls</i></div></div></div>`);
  // EVERY PAGE THAT STANDS IN THE FRAME: the layout's by the address, the owner's pages too; the cockpit's by its section; the home's its own (below).
  const pages = filesUnder('src/app').filter((file) => file.endsWith('/page.tsx') && inTheLayout(file));
  assert.ok(pages.length > SHORTCUTS.length, `${pages.length} pages were read`);
  for (const address of [...pages.map(addressOf), ...OWNER_UTILITIES.map(({ href }) => href)]) assert.notEqual(bandOf(activeToolOf(address), address), null, `${address}: a band`);
  const signedIn = { status: 'unauthenticated', answer: 200 };
  for (const [section, name] of Object.entries(COCKPIT_PRIMARY_TOOL)) {
    const tool = navToolByName(name, TOOL_GATE);
    assert.deepEqual((await layoutOver({ ...signedIn, props: { section } })).band, [[tool.name, [familyWords(tool.family)]]], `the cockpit on ${section}`);
  }
  assert.deepEqual((await layoutOver(signedIn)).band, [], 'an address of nothing: no band');
  // WHILE THE VIEWER IS BEING CHECKED — the read not answered, the session not known, or the cockpit still asking, whatever the read said.
  const { tool, href: address } = BUILT[0];
  const itsBand = [[tool.name, [familyWords(tool.family)]]];
  for (const [what, asked] of Object.entries<Asked>({
    'the read is not answered': {}, 'the page brings its own menu': { props: { rail: false } }, 'the session is not known': { status: 'loading', answer: 200 },
    'the cockpit still asks, the viewer signed in': { answer: 200, props: { pending: true, rail: false } }, 'the cockpit still asks, the viewer not': { answer: 401, props: { pending: true, rail: false } },
  })) assert.deepEqual(await layoutOver({ address, ...asked }), { sent: [], words: 'Loading...', viewer: [['', false]], keys: [undefined], band: itsBand, waits: ['status'] }, what);
  // SIGNED IN: the page, the viewer by the read, their keys on the menu — and no second menu where the page brings its own.
  const there = { sent: [], words: 'a bar, a made-up page', viewer: [[VIEWER.name, false]], keys: [VIEWER.entitledCategories], band: itsBand, waits: [] };
  assert.deepEqual(await layoutOver({ address, answer: 200 }), there);
  assert.deepEqual(await layoutOver({ address, answer: 200, props: { rail: false } }), { ...there, keys: [] });
  // NOT SIGNED IN: nothing is drawn, and the visitor is sent to the front door, once.
  assert.deepEqual(await layoutOver({ address, answer: 401 }), { sent: ['/'], words: '', viewer: [], keys: [], band: [], waits: [] });
  // THE HOME: its viewer is named by its own read alone — not by a session that knows another name, and not before the read answers.
  const page = stage();
  const me = reads();
  const home = page.load(HOME, {
    'next/navigation': { useRouter: () => ({ push: never('the router') }) }, 'next-auth/react': { useSession: () => ({ data: { user: { name: 'Another Name' } } }), signOut: never('the sign-out') }, '@/lib/auth/signOutFlow': { signOutFlow: never('the sign-out') },
    ...Object.fromEntries(['ui/ShellBar', 'shell/Rail', 'home/HomeDatesBar', 'home/HomeStatements', 'home/HomeBlog', 'home/HomeBanner', 'CheckoutResultBanner'].map((file) => [`@/components/${file}`, standIn(file.split('/').at(-1) ?? file)])),
  }, { fetch: me.fetch });
  page.show(createElement(of(home)));
  const named = (): unknown[] => [page.one('ShellBar').props.userLabel, page.one('Rail').props.entitledKeys, page.all('HomeBanner').length, page.one('HomeBanner').querySelectorAll('HomeDatesBar').length];
  assert.deepEqual([me.asked, named()], [[ME], ['', undefined, 1, 1]], 'nobody is named until it has answered');
  await me.answer(page, 200, { user: VIEWER });
  assert.deepEqual(named(), [VIEWER.name, VIEWER.entitledCategories, 1, 1]);
});

// ── F9 · THE OPENERS ─────────────────────────────────────────────────────────

/** The opener at an address, its own code run: null when it draws nothing. */
function openerAt(address: string | null, props: Props): Drawn | null {
  const page = stage();
  const opener = page.load(OPENER, { 'next/navigation': { usePathname: () => address }, '@/components/home/ToolChrome': { StatusChip: 'StatusChip' }, '@/lib/nav': navLeaf, '@/lib/shellFrame': frameLeaf });
  page.show(createElement(of(opener), props));
  return page.all('header')[0] ?? null;
}
const drawnAt = (address: string | null, props: Props): Drawn => openerAt(address, props) ?? assert.fail('the opener draws nothing');
/** What an opener's rows say: a tool's one line, each thing on it by its tag and its words, then the words of each line under it. */
const rowsOn = (opener: Drawn): unknown[][] => opener.querySelectorAll('[data-opener-tool]').map(({ kids: [line, ...under] }) => [(line as Drawn).kids.map((kid) => { const { tag, props, words } = kid as Drawn; return [tag, props.status ?? words]; }), ...under.map((one) => (one as Drawn).words)]);
/** The phases a page draws of its tool, as the opener's last line says them; none, no line. */
const phasesOn = (href: string, tool: NavTool): string[] => { const phases = phasesRenderedOn(href, tool); return phases.length === 0 ? [] : [phases.map(({ num, name }) => `${num} ${name}`).join(' · ')]; };
const lineOf = ({ line }: NavTool): string[] => (line === null ? [] : [line]);

test('F9 THE OPENERS — under the band a finished tool with nothing to add draws nothing, one that is partly built its status and its line and not its name again, several each their names; where there is no band the family, the number and the name as the heading; the one-line opener its line on the name’s row, whole in its title, and no phases; the cockpit names its tools for a visitor with no band alone, says which section is open once the launcher has, and stands in the frame while the browser asks when the server verified the viewer; and its page hands on that one yes or no', async () => {
  // UNDER THE BAND, each built tool on its own page: a row only when there is something the band does not say.
  const quiet = (tool: NavTool, href: string): boolean => tool.status === 'LIVE' && tool.line === null && phasesOn(href, tool).length === 0;
  assert.ok(BUILT.some(({ tool, href }) => quiet(tool, href)) && BUILT.some(({ tool }) => tool.status !== 'LIVE'), 'tools of both kinds were read');
  for (const { tool, href } of BUILT) {
    if (quiet(tool, href)) assert.equal(openerAt(href, { tools: [tool] }), null, `${tool.name}: nothing to add`);
    else assert.deepEqual(rowsOn(drawnAt(href, { tools: [tool] })), [[tool.status === 'LIVE' ? [] : [['StatusChip', tool.status]], ...lineOf(tool), ...phasesOn(href, tool)]], `${tool.name}: what the band does not say, and not its name again`);
  }
  const live = BUILT.find(({ tool, href }) => quiet(tool, href))?.tool ?? assert.fail('a finished tool');
  const partial = BUILT.find(({ tool }) => tool.status === 'PARTIAL' && tool.line !== null)?.tool ?? assert.fail('a partly built tool with a line');
  assert.equal(openerAt('/made-up', { tools: [] }), null, 'no tool, no opener');
  // A LINE OR ACTIONS OF THE PAGE'S OWN stand with no row at all.
  const added = drawnAt('/made-up', { tools: [live], line: 'a line of the page’s own', actions: createElement('button', null, 'do it') });
  assert.deepEqual([rowsOn(added), added.words, added.props.className, added.props['data-tool-opener']], [[], 'a line of the page’s owndo it', 'mb-5', live.name]);
  // SEVERAL: each by its name, which is no heading, and its status.
  assert.deepEqual(rowsOn(drawnAt('/made-up', { tools: [live, partial] })), [live, partial].map((tool) => [[['span', tool.name], ['StatusChip', tool.status]], ...lineOf(tool)]));
  // NAMED, where no band stands over the page: the family, the number, the name as the heading, the status.
  const named = drawnAt('/made-up', { tools: [live, partial], named: true });
  assert.deepEqual(rowsOn(named), [live, partial].map((tool) => [[['span', String(tool.n)], ['h1', tool.name], ['StatusChip', tool.status]], ...lineOf(tool)]));
  assert.deepEqual([(named.kids[0] as Drawn).tag, (named.kids[0] as Drawn).words], ['p', familyWords(live.family)]);
  // COMPACT: the line on the row, cut to it and whole in its title; no phases, on a page that draws some.
  const phased = BUILT.find(({ tool, href }) => tool.status !== 'LIVE' && tool.line !== null && phasesOn(href, tool).length > 0) ?? assert.fail('a page that draws the phases of a partly built tool');
  const compact = drawnAt(phased.href, { tools: [phased.tool], compact: true });
  assert.deepEqual(rowsOn(compact), [[[['StatusChip', phased.tool.status], ['span', phased.tool.line]]]]);
  assert.deepEqual([compact.props.className, compact.querySelectorAll('.truncate').map(({ props }) => props.title)], ['mb-1.5', [phased.tool.line]]);

  // THE COCKPIT, its own code run.
  const cockpit = (signedIn: boolean | undefined) => {
    const page = stage();
    const me = reads();
    const client = page.load(COCKPIT, {
      '@/components/LoginBox': standIn('LoginBox'), '@/components/home/ModuleLauncher': standIn('ModuleLauncher'), '@/components/ui/AppLayout': standIn('AppLayout'), '@/components/landing/LandingHeader': standIn('LandingHeader'),
      '@/components/shell/ToolOpener': standIn('ToolOpener'), '@/components/CheckoutResultBanner': standIn('CheckoutResultBanner'), '@/lib/toolRegistry': registryLeaf, '@/lib/nav': navLeaf, '@/lib/offer': offerLeaf, '@/lib/checkoutDoor': { startEntitlementCheckout: never('the checkout') },
    }, { fetch: me.fetch, window: { location: { search: '' } } });
    page.show(createElement(of(client), { offerAvailability: {}, ...(signedIn === undefined ? {} : { signedIn }) }));
    assert.deepEqual(me.asked, [ME]);
    return { page, me };
  };
  // WHILE THE BROWSER ASKS: the frame waiting for a viewer the server verified, the empty window for anyone else.
  const { rail, pending, section, children } = cockpit(true).page.one('AppLayout').props;
  assert.deepEqual([rail, pending, section, children], [false, true, undefined, null]);
  for (const nobody of [false, undefined]) { const { page } = cockpit(nobody); assert.deepEqual([page.all('AppLayout').length, page.one('div').props['aria-busy'], page.one('div').kids], [0, 'true', []]); }
  // SIGNED IN: no section is said until the launcher has said one; then that one, and the opener is that screen's, never named.
  const inside = cockpit(true);
  await inside.me.answer(inside.page, 200);
  const layout = (): Props => inside.page.one('AppLayout').props;
  const launcher = (): Props => inside.page.one('ModuleLauncher').props;
  assert.deepEqual([layout().rail, layout().pending, layout().section, launcher().menu], [false, undefined, undefined, true]);
  assert.equal(inside.page.all('ToolOpener').every(({ props }) => props.named === false), true, 'before a section is said, too');
  for (const [key, path] of Object.entries(COCKPIT_PATH)) {
    (launcher().onTabChange as (tab: string) => void)(key);
    inside.page.draw();
    assert.equal(layout().section, key);
    assert.deepEqual(inside.page.all('ToolOpener').map(({ props }) => [props.tools, props.named]), navToolsOfScreen(path, TOOL_GATE).length === 0 ? [] : [[navToolsOfScreen(path, TOOL_GATE), false]], key);
  }
  // A VISITOR: the public header, the opener naming the tools, and no side menu, since there is no frame for it to stand in.
  const guest = cockpit(false);
  await guest.me.answer(guest.page, 401);
  const screen = Object.keys(COCKPIT_PATH).find((key) => navToolsOfScreen(COCKPIT_PATH[key], TOOL_GATE).length > 0) ?? assert.fail('a section that is a tool’s screen');
  (guest.page.one('ModuleLauncher').props.onTabChange as (tab: string) => void)(screen);
  guest.page.draw();
  assert.deepEqual([guest.page.all('AppLayout').length, guest.page.all('LandingHeader').length, guest.page.one('ToolOpener').props.named, guest.page.one('ModuleLauncher').props.menu], [0, 1, true, false]);
  assert.deepEqual([count(code(LAUNCHER), '{menu && <Rail '), count(code(LAUNCHER), '<Rail '), count(code(LAUNCHER), 'menu = true')], [1, 1, 1], 'the launcher draws its menu when it is told to, as it is when nothing is said');
  // ITS PAGE: one yes or no, by the verified cookie, and nothing of the viewer with it; an address that is no section is not found.
  const tabPage = (cookie: string | null) => of(load(COCKPIT_PAGE, { 'next/navigation': { notFound: () => { throw new Error('not found'); } }, '@/components/home/HomeClient': standIn('HomeClient'), '@/lib/cookie-auth': { getVerifiedEmail: async () => cookie }, '@/lib/offer': offerLeaf })) as unknown as (props: Props) => Promise<React.ReactElement<Props>>;
  const tab = Object.values(COCKPIT_PATH)[0].slice(1);
  for (const [cookie, said] of [[VIEWER.email, true], [null, false]] as const) {
    const { type, props } = await tabPage(cookie)({ params: Promise.resolve({ tab }) });
    assert.deepEqual([type, Object.keys(props).sort(), props.signedIn], ['HomeClient', ['offerAvailability', 'signedIn'], said]);
  }
  await assert.rejects(tabPage(VIEWER.email)({ params: Promise.resolve({ tab: 'made-up' }) }), /not found/);
});

// ── F10 · THE STYLESHEET ─────────────────────────────────────────────────────

const SHEET: readonly Rule[] = (() => { const rules: Rule[] = []; postcss.parse(code(FRAME)).walkRules((rule) => { rules.push(rule); }); return rules; })();
const mediaOf = (rule: Rule): string => (rule.parent?.type === 'atrule' ? (rule.parent as AtRule).params : '');
/** What a rule says, a property each. */
const saidIn = (rule: Rule): Record<string, string> => { const said: Record<string, string> = {}; rule.walkDecls((decl) => { assert.ok(!(decl.prop in said), `${rule.selector} says ${decl.prop} twice`); said[decl.prop] = decl.value; }); return said; };
type Rgb = readonly [number, number, number];
/** A colour as three numbers: channels, #rgb of six figures, or rgb( … ). */
function rgbOf(value: string): Rgb {
  const hex = /^#([0-9a-f]{6})$/i.exec(value)?.[1];
  const [r, g, b] = hex !== undefined ? [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16)) : (/^(?:rgb\()?(\d+) (\d+) (\d+)/.exec(value) ?? assert.fail(`${value} is no colour`)).slice(1).map(Number);
  return [r, g, b];
}
/** WCAG 2's contrast of two colours, from their relative luminance. */
const contrast = (a: Rgb, b: Rgb): number => {
  const light = (colour: Rgb): number => colour.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** A gradient of hard stops read as threads: its angle, and each colour's name with how many of the ninety-six it lays. */
function threadsOf(gradient: string): { readonly angle: string; readonly threads: string[] } {
  const [, angle, stops] = /^linear-gradient\((\d+deg), (.+)\)$/.exec(gradient) ?? assert.fail(gradient);
  let before = 0;
  const threads = stops.split(/, (?=var)/).map((stop) => {
    const [, name, at] = /^var\(--(\w+)\) 0 ([\d.]+)%$/.exec(stop) ?? assert.fail(stop);
    const upTo = Math.round((Number(at) / 100) * 96);
    assert.ok(Math.abs((Number(at) / 100) * 96 - upTo) < 0.02, `${stop}: a whole number of threads`);
    const laid = `${name[0].toUpperCase()}${upTo - before}`;
    before = upTo;
    return laid;
  });
  assert.equal(before, 96, 'the whole tile');
  return { angle, threads };
}

test('F10 THE STYLESHEET — every rule stands under the frame’s own classes, every class of the frame’s that is worn is ruled and every one ruled is worn; the names the tabs draw their colours from are each one that globals.css holds, in its shape, said once, the main ones the frame’s own colours; the words on each of the calendar’s tiles read at 4.5 to 1 or more; the measures, by their media; the plaid’s threads, there and back, woven both ways; no file asked for; and it is loaded once, after the app’s own rules', async () => {
  for (const rule of SHEET) for (const selector of rule.selectors) assert.match(selector, /\.fr(?![\w])|^html:has\(\[data-rail-drawer='open'\]\)$/, `${selector}: under the frame’s own classes`);
  // WORN AND RULED are one list.
  const listed = (texts: readonly string[], classes: RegExp): string[] => [...new Set(texts.flatMap((text) => text.match(classes) ?? []))].sort();
  const worn = listed(filesUnder('src').filter((file) => file.endsWith('.tsx')).map(code), /(?<=["'`\s])fr(?:-[a-z_-]+)?(?=["'`\s])/g);
  assert.deepEqual(worn, listed(SHEET.map(({ selector }) => selector), /(?<=\.)fr(?:-[a-z_-]+)?(?![\w-])/g));
  // THE NAMES THE TABS DRAW THEIR COLOURS FROM.
  const root: Record<string, string> = {};
  postcss.parse(code(GLOBALS)).walkRules((rule) => { if (rule.selector === ':root' && mediaOf(rule) === '') Object.assign(root, saidIn(rule)); });
  const says = SHEET.flatMap((rule) => Object.entries(saidIn(rule)).filter(([name]) => name.startsWith('--')).map(([name, value]) => ({ name, value, on: rule.selector, media: mediaOf(rule) })));
  const tabs = says.filter(({ name }) => name.startsWith('--ts-'));
  const shape = (value: string): string => (/^\d+ \d+ \d+$/.test(value) ? 'channels' : 'colour');
  assert.ok(tabs.length > 0 && new Set(tabs.map(({ name }) => name)).size === tabs.length, 'each said once');
  for (const { name, value, on, media } of tabs) assert.deepEqual([on, media, name in root && shape(root[name])], ['.fr', '', shape(value)], `${name}: a name globals.css holds, in the shape it holds it, said on the frame at every width`);
  const own = Object.fromEntries(says.filter(({ on, media }) => on === '.fr' && media === '').map(({ name, value }) => [name, value]));
  for (const [measure, names] of Object.entries({
    navy: ['purple', 'castle-navy', 'hero-violet-2'], ink: ['text', 'fs-ink'], gray: ['text-muted', 'fs-ink-muted'], line: ['border', 'dash-line', 'fs-line'],
    soft: ['bg-row', 'dash-total'], bg: ['bg', 'dash-head'], green: ['green', 'dash-up'], ring: ['gold', 'accent'],
  })) for (const name of names) assert.deepEqual(rgbOf(own[`--ts-${name}`]), rgbOf(own[`--fr-${measure}`]), `--ts-${name} is the frame’s ${measure}`);
  for (const [face, is] of [['--font-serif', 'var(--fr-serif)'], ['--font-mono', 'var(--font-sans)']]) assert.deepEqual([own[face], count(code(ROOT_LAYOUT), `variable: "${face}"`)], [is, 1], `${face}: a face the root layout names`);
  // THE CALENDAR'S TILES, in the frame's colours: the words on each at the palette's own floor or over.
  const quartets = [...ACCOUNT_QUARTETS, SEVERAL_QUARTET, GREY_QUARTET];
  const built = await postcss([tailwindcss({ ...tailwindConfig, content: [{ raw: quartets.map(({ bg, text }) => `${bg} ${text}`).join(' '), extension: 'html' }] })]).process('@tailwind utilities;', { from: undefined });
  const compiled = new Map<string, string>();
  built.root.walkDecls(/^(?:background-)?color$/, (decl) => { compiled.set((decl.parent as Rule).selector.slice(1), decl.value); });
  const colourOf = (cls: string): Rgb => rgbOf((compiled.get(cls) ?? assert.fail(`${cls} compiles`)).replace(/var\((--ts-[\w-]+)\)/, (_, name: string) => own[name] ?? root[name] ?? assert.fail(name)));
  // A tile's words are the colour their class compiles to, unless the frame says another over that ground: .fr :is(.ground, .ground).words
  const over = SHEET.flatMap((rule) => { const said = /^\.fr :is\((.+)\)\.([\w-]+)$/.exec(rule.selector); return said === null ? [] : said[1].split(', ').map((ground) => ({ tile: `${ground.slice(1)} ${said[2]}`, color: saidIn(rule).color })); });
  assert.ok(over.length > 0, 'the frame says another over some grounds');
  for (const { bg, text } of quartets) {
    const said = over.find(({ tile }) => tile === `${bg} ${text}`);
    const on = contrast(said === undefined ? colourOf(text) : rgbOf(said.color), colourOf(bg));
    assert.ok(on >= 4.5, `${text} on ${bg}: ${on.toFixed(2)} to 1`);
  }
  // THE MEASURES, by their media — and in print the page has no room beside it.
  const measures = says.filter(({ name }) => /^--fr-(?:rail|gutter|gap|band|head)$/.test(name)).map(({ name, value, on, media }) => `${media} ${on === '.fr' ? '' : on} ${name.slice(5)} ${value}`.trim().replace(/ +/g, ' '));
  const folded = ".fr:has([data-rail-open='false'])";
  assert.deepEqual(measures, [
    'rail clamp(219px, 16.3vw, 260px)', 'gutter clamp(26px, 3.1vw, 66px)', 'gap clamp(17px, 1.44vw, 26px)', 'band clamp(128px, 9.55vw, 164px)', 'head 0px', `${folded} rail 78px`,
    ...['rail 205px', 'gutter 23px', 'gap 15px'].map((said) => `(max-width: 1230px) ${said}`), ...['rail 194px', 'gutter 19px', 'gap 14px'].map((said) => `(min-width: 941px) and (max-width: 1100px) ${said}`),
    ...['rail 0px', 'gutter 21px', 'gap 15px', 'band 120px', 'head 68px'].map((said) => `(max-width: 940px) .fr, ${folded} ${said}`),
    ...['gutter 18px', 'gap 14px'].map((said) => `(max-width: 760px) ${said}`), '(max-width: 600px) gutter 15px', ...['gutter 12px', 'gap 12px'].map((said) => `(max-width: 390px) ${said}`),
  ]);
  assert.deepEqual(SHEET.filter((rule) => rule.selector === '.fr').flatMap((rule) => (saidIn(rule)['padding-left'] === undefined ? [] : [[mediaOf(rule), saidIn(rule)['padding-left']]])), [['', 'var(--fr-rail)'], ['print', '0']]);
  // THE PLAID: twelve red, six green, one black, two green, one black, one green, six black, twenty-four red, two white — and back.
  const [plaid] = SHEET.filter(({ selector, nodes }) => selector === '.fr-band::before' && nodes.some((node) => node.type === 'decl' && node.prop === 'background-image')).map(saidIn);
  const woven = plaid['background-image'].split(/,\s+(?=linear-gradient)/).map(threadsOf);
  const sett = ['R12', 'G6', 'K1', 'G2', 'K1', 'G1', 'K6', 'R24', 'W2', 'R24', 'K6', 'G1', 'K1', 'G2', 'K1', 'G6'];
  assert.deepEqual(woven, [{ angle: '180deg', threads: sett }, { angle: '90deg', threads: sett }], 'one way and the other');
  for (const thread of ['r', 'g', 'k', 'w']) assert.deepEqual(plaid[`--${thread}${thread}`], `rgb(${rgbOf(plaid[`--${thread}`]).join(' ')} / .5)`, `${thread}: the same colour both ways, at half over the other`);
  // NO FILE, AND LOADED ONCE.
  assert.doesNotMatch(code(FRAME), /url\(|@import|@font-face|image-set\(/);
  const loads = filesUnder('src').filter((file) => /\.tsx?$/.test(file) && /import\s+["'][^"']*frame\.css["']/.test(code(file)));
  assert.deepEqual(loads, [ROOT_LAYOUT]);
  assert.match(code(ROOT_LAYOUT), /\nimport "\.\/globals\.css";[ ]*\nimport "@\/components\/shell\/frame\.css";/);
});

// ── F11 · THE PUBLIC PAGE ────────────────────────────────────────────────────

/** The front door's own code, run for an address's params and a cookie's holder: what it draws or where it sends, and how often it asked who the viewer is. */
async function frontDoor(params: Record<string, string | string[]>, viewer: string | null): Promise<unknown[]> {
  class SentOn extends Error { constructor(readonly to: string) { super(to); } }
  let asked = 0;
  const page = of(load(FRONT_DOOR, {
    'next/headers': { cookies: async () => ({ get: () => undefined }) }, 'next/navigation': { redirect: (to: string): never => { throw new SentOn(to); } }, 'next-auth/jwt': { decode: never('the token') },
    '@/lib/cookie-auth': { getVerifiedEmail: async () => { asked += 1; return viewer; } }, '@/lib/answers': answersLeaf, '@/lib/shellFrame': frameLeaf, '@/lib/offer': offerLeaf,
    '@/components/home/HomeClient': standIn('HomeClient'), '@/components/landing/GuestLanding': standIn('GuestLanding'), '@/lib/liveStopsFrontDoor': { loadFrontDoorLive: async () => 'the live stops' },
  })) as unknown as (props: Props) => Promise<React.ReactElement<Props>>;
  try {
    const { type, props } = await page({ searchParams: Promise.resolve(params) });
    return [type, props.live, asked];
  } catch (e) {
    if (!(e instanceof SentOn)) throw e;
    return ['sent on', e.to, asked];
  }
}

test('F11 THE PUBLIC PAGE — with the param in its address the front door draws a signed-in viewer what every visitor is drawn, whatever the param holds, and does not ask who they are; without it a signed-in viewer is sent on to their home with the query they came with, and a visitor is drawn the public page; an old tab link goes where it went, with the param or without; and the side menu’s own row is an address that asks for it', async () => {
  const publicPage = (asked: number): unknown[] => ['GuestLanding', 'the live stops', asked];
  const withoutAndWith: ReadonlyArray<Record<string, string>> = [{}, { [PUBLIC_HOME_PARAM]: '1' }];
  for (const viewer of [VIEWER.email, null]) {
    for (const holds of ['1', '', ['1', '2']]) assert.deepEqual(await frontDoor({ [PUBLIC_HOME_PARAM]: holds, keep: 'kite' }, viewer), publicPage(0), `${viewer}, holding ${JSON.stringify(holds)}`);
    // AN OLD TAB LINK goes where it went.
    for (const [section, path] of Object.entries(COCKPIT_PATH)) for (const more of withoutAndWith) {
      assert.deepEqual(await frontDoor({ tab: section, ...more }, viewer), path.startsWith('/?') ? ['HomeClient', undefined, 0] : ['sent on', path, 0], `?tab=${section}`);
    }
  }
  assert.deepEqual(await frontDoor({}, VIEWER.email), ['sent on', ANSWERS_HOME, 1]);
  assert.deepEqual(await frontDoor({ keep: 'kite', day: ['one', 'two'] }, VIEWER.email), ['sent on', `${ANSWERS_HOME}?keep=kite&day=one&day=two`, 1]);
  assert.deepEqual(await frontDoor({}, null), publicPage(1));
  // THE SIDE MENU'S ROW.
  const row = new URL(PUBLIC_HOME_HREF, 'https://made-up.example');
  assert.equal(row.pathname, '/');
  assert.deepEqual(await frontDoor(Object.fromEntries(row.searchParams), VIEWER.email), publicPage(0));
});
