/**
 * CAL-FILL (Alex, 2026-12-04) — THE CALENDAR FILLS THE WINDOW.
 *
 * /calendar passes TIMEWIDE-01's `wide` (the page's own gutter and padding, no cap); from sm its room takes the window's
 * height — the window less the bar and the wide main's padding — and HubCalendar fills it: `fillRoom`, one optional prop
 * on HubCalendar and one on CalendarGrid, passed only by /calendar. With it, from sm, the grid's card is a column as tall
 * as its parent: the hours' box takes what the toolbar, the legend, the day heads and the totals leave and scrolls on its
 * own, and the month's weeks share the height. Without it, and below sm, every class is the one it was.
 *
 * HERMETIC — layout only: classes, props and mounts, read through the reader with comments stripped (comments() where a
 * dated note is the subject), and the classes compiled with the repo's own Tailwind config, as timewide01.test.ts
 * compiles its table class. Nothing in it is anyone's data.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import postcss, { type AtRule, type Declaration } from 'postcss';
import tailwindcss from 'tailwindcss';
import tailwindConfig from '../../../tailwind.config';
import { code, comments } from '../sourceText';

const PAGE = 'src/app/calendar/page.tsx';
const HUB = 'src/components/hub/HubCalendar.tsx';
const GRID = 'src/components/shared/CalendarGrid.tsx';
const LAYOUT = 'src/components/ui/AppLayout.tsx';
const SHELL_BAR = 'src/components/ui/ShellBar.tsx';
const LAUNCHER = 'src/components/home/ModuleLauncher.tsx';
const TRADE_LOG = 'src/app/trade-log/page.tsx';

/** The room's class — two since DASH-02 (2026-12-27): the window's height less the bar's row and the wide main's padding (0.5rem twice), the row 60px from sm and 72px from lg. Re-pointed: one class from sm, sm:h-[calc(100vh-4rem-1px)], the bar 3rem + 1px, until then. */
const ROOM_CLASS = 'sm:h-[calc(100vh-60px-1rem)] lg:h-[calc(100vh-72px-1rem)]';

const countOf = (text: string, word: RegExp): number => (text.match(word) ?? []).length;
/** A file's comments as one line of prose — the ` * ` and `//` that open each comment line taken out. */
const prose = (file: string): string => comments(file).replace(/\n[ \t]*(?:\*(?!\/)|\/\/)?[ \t]*/g, ' ').replace(/ {2,}/g, ' ');
/** Every source file under a folder with one of the endings — the tests' own folder left out. */
const walk = (dir: string, ending: RegExp): string[] => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  if (statSync(path).isDirectory()) return name === '__tests__' ? [] : walk(path, ending);
  return ending.test(name) ? [path] : [];
});

type CompiledRule = { readonly media: string | null; readonly body: string };
/** Compile exactly these class strings with the repo's config — its theme and plugins, its content replaced by the strings. */
async function compile(raw: string): Promise<Map<string, CompiledRule[]>> {
  const built = await postcss([tailwindcss({ ...tailwindConfig, content: [{ raw, extension: 'html' }] })]).process('@tailwind utilities;', { from: undefined });
  const rules = new Map<string, CompiledRule[]>();
  built.root.walkRules((rule) => {
    const parent = rule.parent;
    const media = parent !== undefined && parent.type === 'atrule' && (parent as AtRule).name === 'media' ? (parent as AtRule).params : null;
    const body = rule.nodes.filter((node): node is Declaration => node.type === 'decl').map((decl) => `${decl.prop}: ${decl.value}`).join('; ');
    rules.set(rule.selector, [...(rules.get(rule.selector) ?? []), { media, body }]);
  });
  return rules;
}
/** A class's selector as Tailwind writes it: its punctuation escaped. */
const selectorOf = (cls: string): string => `.${cls.replace(/[:[\]().%/,]/g, (c) => `\\${c}`)}`;
const ruleOf = (rules: Map<string, CompiledRule[]>, cls: string): CompiledRule => {
  const found = rules.get(selectorOf(cls)) ?? [];
  assert.equal(found.length, 1, `one rule for ${cls}`);
  return found[0];
};

// ── T1 · THE PAGE ────────────────────────────────────────────────────────────

test('T1 the page renders, in order and nothing else: <AppLayout page wide> → the room, as tall as the window from sm → <HubCalendar fillRoom /> → their closes; the header and the room say why', () => {
  const page = code(PAGE);
  const body = page.slice(page.indexOf('export default function CalendarPage() {'));
  assert.equal(body.replace(/\s+/g, ' ').trim(), `export default function CalendarPage() { return ( <AppLayout page wide> <div data-calendar-room className="${ROOM_CLASS}"> <HubCalendar fillRoom /> </div> </AppLayout> ); }`); // MYWORDS-01 (2026-12-08): the day card left — no state, no count, the grid alone again: `… const [picked, setPicked] = useState<string | null>(null); useEffect(() => { setPicked(localToday()); }, []); const [reads, setReads] = useState(0); const bumpReads = (): void => setReads((n) => n + 1); return ( … <HubCalendar fillRoom onPickDay={setPicked} onTimeSaved={bumpReads} /> </div> {picked !== null && <CalendarDayStory day={picked} reads={reads} />} </AppLayout> ); }` until then // CAL-EDIT (2026-12-07): the page keeps `reads`, bumped by HubCalendar's onTimeSaved and handed to the day card — no count, `<HubCalendar fillRoom onPickDay={setPicked} />` and `<CalendarDayStory day={picked} />` until then // DAYS-02 (2026-12-07): the page holds the picked day — today, read on mount — hands HubCalendar onPickDay, and mounts the day card right after the room; `<HubCalendar fillRoom /> </div> </AppLayout>` and no state until then
  assert.deepEqual([countOf(page, /<AppLayout\b/g), countOf(page, /data-calendar-room/g), countOf(page, /<HubCalendar\b/g)], [1, 1, 1], 'one of each in the file');
  // The words: the header's dated paragraph, and the note above the room naming the three it takes off the window's height.
  const said = prose(PAGE);
  assert.match(said, /CAL-FILL \(Alex, 2026-12-04\) — THE CALENDAR FILLS THE WINDOW\. The page passes `wide` beside `page` — TIMEWIDE-01's prop, unchanged; \/calendar is the second page to pass it/);
  assert.match(said, /From sm its room takes the window's height, and HubCalendar fills it \(`fillRoom`, its one more optional prop, passed only here\)/);
  assert.match(said, /Below sm the room has no height, so a phone keeps the layout it had\./);
  assert.match(said, /CAL-FILL \(2026-12-04\): from sm the room is the window's height less what stands above and below it — the bar's row and the wide main's padding, 0\.5rem above and 0\.5rem below \(AppLayout\.tsx py-2\)\. DASH-02 \(2026-12-27\): the bar's row is 60px and from lg 72px \(ShellBar\.tsx ROW\), with no border under it — 3rem and a 1px border until then\. Below sm the room has no height, as before\./); // DASH-02 (2026-12-27): re-pointed — the note names the new bar's row, 60px and from lg 72px, with no border under it; `— the bar's row, 3rem \(ShellBar\.tsx h-12\), and its 1px border \(the header's border-b\), and the wide main's padding, 0\.5rem above and 0\.5rem below \(AppLayout\.tsx py-2\)\.` until then
});

// ── T2 · WHAT THE ROOM'S OFFSET STANDS ON ────────────────────────────────────

// DASH-02 (2026-12-27): re-pointed, its name and its body — the bar is the new design's: its header wears the public bar's class and a layer of its own, with no border
// under it, and its one row is 60px tall and 72px from lg (ShellBar.tsx ROW). Until then the header held border-b and its row h-12; the three classes compiled were h-12,
// border-b and py-2, and their sum — 3rem + 1px + 0.5rem + 0.5rem — was the room's one offset, 4rem + 1px.
test('T2 the room’s two offsets stand on what they name — the bar’s header holds no border and its one row is h-[60px], lg:h-[72px] from lg; the wide main is w-full min-w-0 px-3 py-2, and nothing else stands above the main: 60px + 0.5rem + 0.5rem from sm and 72px + 0.5rem + 0.5rem from lg are the room’s 60px + 1rem and 72px + 1rem', async () => {
  const bar = code(SHELL_BAR);
  assert.match(bar, /<header className=\{`ts-bar \$\{LAYER\}`\} data-shell-bar>\n\s*<div className=\{ROW\}>/, 'the header, on a layer of its own, and its one row');
  assert.ok(bar.includes("\nconst ROW = 'mx-auto flex h-[60px] max-w-[1800px] items-stretch gap-3 px-4 lg:h-[72px] lg:gap-4 lg:px-6 xl:gap-7 xl:px-8';\n"), 'the row’s class, whole');
  const heights = (/\nconst ROW = '([^']*)';\n/.exec(bar)?.[1] ?? assert.fail('the bar’s row, typed once')).split(' ').filter((cls) => /^(?:[a-z0-9]+:)?h-/.test(cls));
  assert.deepEqual(heights, ['h-[60px]', 'lg:h-[72px]'], 'the row’s two heights: one at every width, one from lg');
  assert.doesNotMatch(bar, /\bborder-b\b|\bh-12\b/, 'no border under the bar, and no 3rem row left in its file');
  assert.equal(countOf(bar, /<header\b/g), 1);
  const layout = code(LAYOUT);
  assert.ok(layout.includes("<main className={page && wide ? 'w-full min-w-0 px-3 py-2' : "), 'the wide arm, exactly');
  // Above the main: the bar, then the row of the rail and the column — whose bars stand only when their props are passed, and /calendar passes none.
  assert.match(layout, /<div className="min-h-screen bg-bg-terminal flex flex-col">\n\s*<ShellBar\n/);
  for (const bar of ['bookkeepingBar', 'ledgerMetrics', 'engineMetrics']) {
    assert.match(layout, new RegExp(`\\{${bar} && \\(`), `${bar} stands only when passed`);
    assert.doesNotMatch(code(PAGE), new RegExp(`\\b${bar}\\b`), `/calendar passes no ${bar}`);
  }
  // What each class gives, compiled — and the row's height with the main's padding is the room's offset: one from sm, one from lg.
  const rules = await compile(`${heights.join(' ')} py-2`);
  assert.deepEqual([ruleOf(rules, 'h-[60px]'), ruleOf(rules, 'lg:h-[72px]'), ruleOf(rules, 'py-2')], [
    { media: null, body: 'height: 60px' }, { media: '(min-width: 1024px)', body: 'height: 72px' }, { media: null, body: 'padding-top: 0.5rem; padding-bottom: 0.5rem' },
  ]);
  const remOf = (cssBody: string): number => [...cssBody.matchAll(/([\d.]+)rem/g)].reduce((sum, m) => sum + Number(m[1]), 0);
  const pxOf = (cssBody: string): number => [...cssBody.matchAll(/([\d.]+)px/g)].reduce((sum, m) => sum + Number(m[1]), 0);
  const offsetOf = (row: string): string => `${pxOf(ruleOf(rules, row).body)}px-${remOf(ruleOf(rules, 'py-2').body)}rem`;
  assert.deepEqual([offsetOf('h-[60px]'), offsetOf('lg:h-[72px]')], ['60px-1rem', '72px-1rem'], 'the row, then the main’s padding above and below it');
  assert.equal(ROOM_CLASS, `sm:h-[calc(100vh-${offsetOf('h-[60px]')})] lg:h-[calc(100vh-${offsetOf('lg:h-[72px]')})]`);
});

// ── T3 · THE CLASSES ARE REAL ────────────────────────────────────────────────

// DASH-02 (2026-12-27): re-pointed, its name and its body — the room is two classes, compiled one from 640px and one from 1024px, and the second is no arm's class. Until
// then the room was one class, its height calc(100vh - 4rem - 1px) from 640px.
test('T3 compiled with the repo’s Tailwind config, the classes are real: the room’s height is calc(100vh - 60px - 1rem) from 640px and calc(100vh - 72px - 1rem) from 1024px; auto-rows-fr, max-h-none, min-h-0, flex-1 and overscroll-contain each from 640px; the phone’s 600px a class at every width; every class a fillRoom arm adds compiles', async () => {
  const room = ROOM_CLASS.split(' ');
  assert.equal(room.length, 2, 'the room’s two classes: one from sm, one from lg');
  const [roomSm, roomLg] = room;
  const named = [...room, 'sm:auto-rows-fr', 'sm:max-h-none', 'sm:min-h-0', 'sm:flex-1', 'sm:overscroll-contain', 'sm:flex', 'sm:flex-col', 'sm:h-full', 'max-h-[600px]'];
  const rules = await compile(named.join(' '));
  const SM = '(min-width: 640px)';
  assert.deepEqual([ruleOf(rules, roomSm), ruleOf(rules, roomLg)], [{ media: SM, body: 'height: calc(100vh - 60px - 1rem)' }, { media: '(min-width: 1024px)', body: 'height: calc(100vh - 72px - 1rem)' }]);
  assert.deepEqual(ruleOf(rules, 'sm:auto-rows-fr'), { media: SM, body: 'grid-auto-rows: minmax(0, 1fr)' });
  assert.deepEqual(ruleOf(rules, 'sm:max-h-none'), { media: SM, body: 'max-height: none' });
  assert.deepEqual(ruleOf(rules, 'sm:min-h-0'), { media: SM, body: 'min-height: 0px' });
  assert.deepEqual(ruleOf(rules, 'sm:flex-1'), { media: SM, body: 'flex: 1 1 0%' });
  assert.deepEqual(ruleOf(rules, 'sm:overscroll-contain'), { media: SM, body: 'overscroll-behavior: contain' });
  assert.deepEqual([ruleOf(rules, 'sm:flex'), ruleOf(rules, 'sm:flex-col'), ruleOf(rules, 'sm:h-full')], [{ media: SM, body: 'display: flex' }, { media: SM, body: 'flex-direction: column' }, { media: SM, body: 'height: 100%' }]);
  assert.deepEqual(ruleOf(rules, 'max-h-[600px]'), { media: null, body: 'max-height: 600px' }, 'below sm the hours’ box keeps its 600 px');
  // Every class a fillRoom arm adds, in the three files, compiles to a rule — none is a silent no-op.
  const arms = [HUB, GRID].flatMap((file) => [...code(file).matchAll(/fillRoom \? '([^']*)'/g)].map((m) => m[1]));
  const added = [...new Set([...room, ...arms.join(' ').split(/\s+/).filter(Boolean)])].sort();
  const all = await compile(added.join(' '));
  for (const cls of added) assert.ok((all.get(selectorOf(cls)) ?? []).length > 0, `${cls} compiles`);
  assert.deepEqual(added.filter((cls) => !cls.startsWith('sm:') && cls !== roomLg), ['flex', 'flex-1', 'gap-1', 'grid', 'grid-cols-7', 'max-h-[600px]', 'min-h-[90px]', 'min-w-0', 'overflow-y-auto', 'p-4'], 'the true arms’ classes with no breakpoint: today’s, and the phone’s 600 px');
});

// ── T4 · HUBCALENDAR ─────────────────────────────────────────────────────────

test('T4 HubCalendar: fillRoom optional and false by default; its root a column as tall as its parent from sm with it, the bare <div> without; the grid handed fillRoom={fillRoom}; the cockpit’s mount still <HubCalendar />', () => {
  const hub = code(HUB);
  assert.match(hub, /\ninterface HubCalendarProps \{\n[\s\S]*?\n {2}demoEvents\?: GridEvent\[\];\n(?:[ \t]*\n)* {2}onRequireAuth\?: \(\) => void;\n(?:[ \t]*\n)* {2}fillRoom\?: boolean; onPickDay\?: \(date: string\) => void; onTimeSaved\?: \(\) => void;[ ]*\n\}\n/, 'optional, after the two it had'); // CAL-EDIT (2026-12-07): onTimeSaved stands beside onPickDay, on its line — `onPickDay\?: \(date: string\) => void;[ ]*\n\}` until then // DAYS-02 (2026-12-07): onPickDay stands beside it, on its line, so no line moves — `fillRoom\?: boolean;\n\}` until then
  // Named on four lines: the prop, the parameter (false by default), the root's choice, the grid's handoff.
  assert.deepEqual(hub.split('\n').filter((line) => /\bfillRoom\b/.test(line)).map((line) => line.trim()), [
    'fillRoom?: boolean; onPickDay?: (date: string) => void; onTimeSaved?: () => void;', // CAL-EDIT (2026-12-07): onTimeSaved beside onPickDay — without it until then // DAYS-02 (2026-12-07): onPickDay beside it — 'fillRoom?: boolean;' until then
    'export default function HubCalendar({ demoEvents, onRequireAuth, fillRoom = false, onPickDay, onTimeSaved }: HubCalendarProps = {}) {', // CAL-EDIT (2026-12-07): the parameter takes onTimeSaved too — `onPickDay }` until then // DAYS-02 (2026-12-07): the parameter takes onPickDay too — `fillRoom = false }` until then
    "<div className={fillRoom ? 'sm:flex sm:h-full sm:flex-col' : undefined}>",
    'fillRoom={fillRoom}',
  ]);
  assert.match(hub, /\n {2}return \(\n {4}<div className=\{fillRoom \? 'sm:flex sm:h-full sm:flex-col' : undefined\}>\n/, 'the root — without the prop, the bare <div> it was');
  assert.match(hub, /\n {8}onDayClick=\{\(dateKey\) => \{ setOpenDay\(dateKey\); onPickDay\?\.\(dateKey\); \}\}[ ]*\n {8}flush=\{true\}\n {8}fillRoom=\{fillRoom\}\n {8}monthStops=\{true\}\n {6}\/>\n/, 'the grid, handed it after flush'); // DAYS-02 (2026-12-07): a day click hands its key to onPickDay too — `onDayClick=\{\(dateKey\) => setOpenDay\(dateKey\)\}\n` until then // CAL-MONTH (2026-12-04): monthStops={true} follows it — the mount ended at fillRoom until then
  assert.match(prose(HUB), /CAL-FILL \(2026-12-04\): from sm, fill the parent's height — the root is a column as tall as its parent, and the grid \(CalendarGrid's `fillRoom`\) takes what the failure line above it leaves\./);
  // In the column, only the failure line and the grid stand in its flow: the panel, the correction and the day are fixed layers.
  for (const file of ['src/components/hub/EventDetailPanel.tsx', 'src/components/hub/CorrectEventForm.tsx', 'src/components/hub/DayView.tsx']) {
    assert.match(code(file), /<div className="fixed inset-0 z-(?:\[\d+\]|\d+) /, `${file} is a fixed layer`);
  }
  // The cockpit's mount: unchanged — it passes nothing.
  const launcher = code(LAUNCHER);
  assert.equal(countOf(launcher, /<HubCalendar \/>/g), 1);
  assert.doesNotMatch(launcher, /\bfillRoom\b/);
});

// ── T5 · CALENDARGRID ────────────────────────────────────────────────────────

/** Rule 3's nine choices: each as main had it (85eeccb8) and as it is — the line's own text, trimmed. */
const CHOICES: ReadonlyArray<readonly [string, string, string]> = [
  ['the card',
    "<div className={flush ? 'bg-white overflow-hidden' : `bg-white ${hubMobileToolbar ? 'rounded-lg' : 'rounded'} border border-border overflow-hidden shadow-sm`}>",
    "<div className={`${flush ? 'bg-white overflow-hidden' : `bg-white ${hubMobileToolbar ? 'rounded-lg' : 'rounded'} border border-border overflow-hidden shadow-sm`}${fillRoom ? ' sm:flex sm:min-h-0 sm:flex-1 sm:flex-col' : ''}`}>"],
  ['the body row', '<div className="flex">', "<div className={fillRoom ? 'flex sm:min-h-0 sm:flex-1' : 'flex'}>"],
  ['the body', '<div className="flex-1 min-w-0">', "<div className={fillRoom ? 'flex-1 min-w-0 sm:flex sm:flex-col' : 'flex-1 min-w-0'}>"],
  ['the day/week column', '<div>', "<div className={fillRoom ? 'sm:flex sm:min-h-0 sm:flex-1 sm:flex-col' : undefined}>"],
  ['the hours’ box',
    "<div ref={scrollRef} className=\"overflow-y-auto\" style={{ maxHeight: '600px' }}>",
    "<div ref={scrollRef} className={fillRoom ? 'overflow-y-auto max-h-[600px] sm:max-h-none sm:min-h-0 sm:flex-1 sm:overscroll-contain' : 'overflow-y-auto'} style={fillRoom ? undefined : { maxHeight: '600px' }}>"],
  ['the month', '<div className="p-4">', "<div className={fillRoom ? 'p-4 sm:flex sm:min-h-0 sm:flex-1 sm:flex-col' : 'p-4'}>"],
  ['the days’ grid', '<div className="grid grid-cols-7 gap-1">', "<div className={fillRoom ? 'grid grid-cols-7 gap-1 sm:min-h-0 sm:flex-1 sm:auto-rows-fr' : 'grid grid-cols-7 gap-1'}>"],
  ['the empty day',
    'if (!day) return <div key={`empty-${idx}`} className="min-h-[90px]" />;',
    "if (!day) return <div key={`empty-${idx}`} className={fillRoom ? 'min-h-[90px] sm:min-h-0' : 'min-h-[90px]'} />;"],
  ['a day’s box',
    'className={`min-h-[90px] p-1.5 rounded-lg border overflow-hidden transition-all cursor-pointer hover:border-border ${cellClass}`}',
    "className={`min-h-[90px] ${fillRoom ? 'sm:min-h-0 ' : ''}p-1.5 rounded-lg border overflow-hidden transition-all cursor-pointer hover:border-border ${cellClass}`}"],
];
/** A choice's line as it reads with fillRoom false — each choice taken at its false arm, then written as main wrote it. */
const withoutFill = (line: string): string => line
  .replace(/\$\{fillRoom \? '[^']*' : ''\}/g, '')
  .replace(/fillRoom \? '[^']*' : ('[^']*')/g, '$1')
  .replace(/fillRoom \? '[^']*' : undefined/g, 'undefined')
  .replace(/fillRoom \? undefined : /g, '')
  .replace(/className=\{'([^']*)'\}/g, 'className="$1"')
  .replace(/ className=\{undefined\}/g, '')
  .replace(/className=\{`\$\{([\s\S]*)\}`\}>$/, 'className={$1}>');

test('T5 CalendarGrid: fillRoom optional and false by default; each of rule 3’s choices as ruled, its false arm today’s literal byte for byte; a true arm adds sm: classes only, but the phone’s 600 px as a class; the inline 600 px only without it', () => {
  const grid = code(GRID);
  assert.match(grid, /\n {2}onDayClick\?: \(dateKey: string\) => void;\n(?:[ \t]*\n)* {2}fillRoom\?: boolean;\n/, 'the prop, after onDayClick');
  assert.match(grid, /\n {2}flush = false,\n {2}fillRoom = false,\n {2}monthStops = false,\n\}: CalendarGridProps\) \{/, 'false by default, after flush'); // CAL-MONTH (2026-12-04): monthStops = false follows it — the list ended at fillRoom until then
  assert.match(prose(GRID), /CAL-FILL \(2026-12-04\): fill the parent's height from sm\. The card is a column as tall as its parent and its body takes what the toolbar and the legend leave/);
  const lines = grid.split('\n').map((line) => line.trim());
  for (const [where, today, now] of CHOICES) {
    assert.equal(lines.filter((line) => line === now).length, 1, `${where}: the choice, once`);
    assert.equal(withoutFill(now), today, `${where}: without fillRoom, the line main had`);
    // What the true arm adds over the false arm: classes from sm, and nothing else but the phone's 600 px.
    for (const m of now.matchAll(/fillRoom \? '([^']*)' : (?:'([^']*)'|undefined)/g)) {
      const [yes, no] = [m[1].trim().split(/\s+/).filter(Boolean), (m[2] ?? '').trim().split(/\s+/).filter(Boolean)];
      assert.deepEqual(no.filter((cls) => !yes.includes(cls)), [], `${where}: the true arm keeps every class the false arm has`);
      assert.deepEqual(yes.filter((cls) => !no.includes(cls) && !cls.startsWith('sm:')), where === 'the hours’ box' ? ['max-h-[600px]'] : [], `${where}: below sm, nothing new`);
    }
  }
  // The inline 600 px stands only without fillRoom: one maxHeight in the grid, the style's false arm.
  assert.equal(countOf(grid, /maxHeight: '600px'/g), 1);
  assert.ok(grid.includes("style={fillRoom ? undefined : { maxHeight: '600px' }}"));
  // Read nowhere else: the prop, the parameter, and the nine choices' lines.
  assert.equal(lines.filter((line) => /\bfillRoom\b/.test(line)).length, 2 + CHOICES.length);
});

// ── T6 · WHO PASSES IT ───────────────────────────────────────────────────────

test('T6 /calendar is the only file that passes fillRoom to HubCalendar, HubCalendar the only one that passes it to CalendarGrid, and Trade Log’s <CalendarGrid passes none — three source files name it', () => {
  const files = walk('src', /\.tsx?$/);
  assert.deepEqual(files.filter((file) => /\bfillRoom\b/.test(code(file))).sort(), [PAGE, HUB, GRID].sort());
  const hubMounts = files.flatMap((file) => [...code(file).matchAll(/<HubCalendar\b[^>]*\/>/g)].map((m) => `${file} ${m[0]}`)).sort();
  assert.deepEqual(hubMounts, [`${PAGE} <HubCalendar fillRoom />`, `${LAUNCHER} <HubCalendar />`].sort()); // MYWORDS-01 (2026-12-08): the page hands it fillRoom alone again — `<HubCalendar fillRoom onPickDay={setPicked} onTimeSaved={bumpReads} />` until then // CAL-EDIT (2026-12-07): the page hands it onTimeSaved too — `<HubCalendar fillRoom onPickDay={setPicked} />` until then // DAYS-02 (2026-12-07): the page hands it onPickDay — `<HubCalendar fillRoom />` until then
  const gridMounts = files.flatMap((file) => [...code(file).matchAll(/<CalendarGrid\b[\s\S]*?\/>/g)].map((m) => ({ file, mount: m[0] })));
  assert.deepEqual(gridMounts.map((g) => g.file).sort(), [HUB, TRADE_LOG].sort());
  assert.match(gridMounts.find((g) => g.file === HUB)?.mount ?? '', /\n\s*flush=\{true\}\n\s*fillRoom=\{fillRoom\}\n\s*monthStops=\{true\}\n\s*\/>$/); // CAL-MONTH (2026-12-04): monthStops={true} follows it — the mount ended at fillRoom until then
  const tradeLog = gridMounts.find((g) => g.file === TRADE_LOG)?.mount ?? '';
  assert.doesNotMatch(tradeLog, /\bfillRoom\b/);
  assert.match(tradeLog, /^<CalendarGrid\n\s*events=\{plCalendarEvents\}\n\s*sourceConfig=\{PL_SOURCE_CONFIG\}\n\s*defaultView="month"\n\s*showBudgetTotals=\{true\}\n\s*showCategoryLegend=\{false\}\n\s*compact=\{true\}\n\s*\/>$/, 'Trade Log’s grid, prop for prop, as it was');
});
