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
import postcss, { type AtRule, type Declaration, type Rule } from 'postcss';
import tailwindcss from 'tailwindcss';
import tailwindConfig from '../../../tailwind.config';
import { code, comments } from '../sourceText';

const PAGE = 'src/app/calendar/page.tsx';
const HUB = 'src/components/hub/HubCalendar.tsx';
const GRID = 'src/components/shared/CalendarGrid.tsx';
const LAYOUT = 'src/components/ui/AppLayout.tsx';
const FRAME = 'src/components/shell/frame.css'; // FRAME-01 (2026-12-29): the frame's stylesheet, in the place of ShellBar.tsx, whose row stood over the room until then
const LAUNCHER = 'src/components/home/ModuleLauncher.tsx';
const TRADE_LOG = 'src/app/trade-log/page.tsx';

/** The room's class — one since FRAME-01 (2026-12-29): the window's height less the frame's header, its band and the wide main's padding (0.5rem twice), the first two by the stylesheet's own measures. Re-pointed: two classes since DASH-02 (2026-12-27): the window's height less the bar's row and the wide main's padding (0.5rem twice), the row 60px from sm and 72px from lg. Re-pointed: one class from sm, sm:h-[calc(100vh-4rem-1px)], the bar 3rem + 1px, until then. */
const ROOM_CLASS = 'sm:h-[calc(100dvh-var(--fr-head)-var(--fr-band)-1rem)]';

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
  assert.match(said, /CAL-FILL \(2026-12-04\): from sm the room is the window's height less what stands above and below it — the bar's row and the wide main's padding, 0\.5rem above and 0\.5rem below \(AppLayout\.tsx py-2\)\. FRAME-01 \(2026-12-29\): the frame's header and the band stand above it now, each by its own measure \(frame\.css --fr-head, --fr-band\), and dvh is the window as a phone's own bars leave it\. DASH-02 \(2026-12-27\): the bar's row was 60px and from lg 72px, with no border under it — 3rem and a 1px border until then\. Below sm the room has no height, as before\./); // FRAME-01 (2026-12-29): re-pointed — the note names the header and the band by their two measures; `the bar's row is 60px and from lg 72px \(ShellBar\.tsx ROW\), …` right after the padding until then // DASH-02 (2026-12-27): re-pointed — the note names the new bar's row, 60px and from lg 72px, with no border under it; `— the bar's row, 3rem \(ShellBar\.tsx h-12\), and its 1px border \(the header's border-b\), and the wide main's padding, 0\.5rem above and 0\.5rem below \(AppLayout\.tsx py-2\)\.` until then
});

// ── T2 · WHAT THE ROOM'S OFFSET STANDS ON ────────────────────────────────────

// FRAME-01 (2026-12-29): re-pointed, its name and its body — what stands above the room is the frame's: a header, seen on a narrow window alone, and the band with the
// page's name. Each is as tall as one measure of the frame's stylesheet says, --fr-head and --fr-band, and the room takes the same two off the window, so no height is typed
// twice. Until then (DASH-02, 2026-12-27) it was the bar's one row, 60px tall and 72px from lg, typed in ShellBar.tsx and again in the room's two classes; and before that
// a header with border-b and a row of h-12, 3rem + 1px.
test('T2 the room’s offset stands on what it names — the header is --fr-head tall and the band --fr-band, each measure a number where the stylesheet sets it and nowhere else, the header’s nothing where the header is hidden; the wide main is w-full min-w-0 px-3 py-2, and nothing else stands above the main: the header, the band and the main’s 0.5rem + 0.5rem are what the room takes off the window', async () => {
  const sheet = postcss.parse(code(FRAME));
  /** What the sheet says of one property on one selector, in its order: under which width, and what. */
  const saidOf = (selector: string, prop: string): { readonly media: string | null; readonly value: string }[] => {
    const said: { readonly media: string | null; readonly value: string }[] = [];
    sheet.walkDecls(prop, (decl) => {
      const rule = decl.parent;
      if (rule === undefined || rule.type !== 'rule' || !(rule as Rule).selectors.includes(selector)) return;
      const over = rule.parent;
      said.push({ media: over !== undefined && over.type === 'atrule' ? (over as AtRule).params : null, value: decl.value });
    });
    return said;
  };
  const heads = saidOf('.fr', '--fr-head');
  const bands = saidOf('.fr', '--fr-band');
  assert.ok(heads.length > 0 && bands.length > 0, 'the two measures, set on the frame itself');
  for (const { value } of [...heads, ...bands]) assert.doesNotMatch(value, /var\(/, `${value}: a height, not another name for one`);
  // The header and the band are as tall as their measures say, and no rule says another height for either.
  assert.deepEqual(saidOf('.fr-head', 'height').map((said) => said.value), ['var(--fr-head)']);
  assert.deepEqual(saidOf('.fr-band__in', 'min-height').map((said) => said.value), ['var(--fr-band)']);
  sheet.walkDecls(/^(?:min-|max-)?(?:height|block-size)$/, (decl) => {
    const over = decl.parent;
    const named = over !== undefined && over.type === 'rule' ? (over as Rule).selectors.filter((selector) => /^\.fr-(?:head|band|band__in)$/.test(selector)) : [];
    if (named.length > 0) assert.match(decl.value, /^var\(--fr-(?:head|band)\)$/, `${named.join(', ')}: its height typed twice`);
  });
  // On a screen: where the header is hidden its measure is nothing; where it is drawn, it is something.
  const seen = saidOf('.fr-head', 'display').filter((said) => said.media !== 'print');
  assert.deepEqual(seen.map(({ media, value }) => [media, value === 'none']), heads.map(({ media, value }) => [media, value === '0px']));
  // Above the main: the bar, whose one box in the page is that header; then the row of the menu and the column, the band first in it — whose bars stand only when their props are passed, and /calendar passes none.
  const layout = code(LAYOUT);
  assert.ok(layout.includes("<main className={page && wide ? 'w-full min-w-0 px-3 py-2' : "), 'the wide arm, exactly');
  assert.match(layout, /<div className="fr min-h-screen flex flex-col">\n\s*<ShellBar\n/);
  assert.match(layout, /<div className="flex-1 min-w-0 flex flex-col">\n\s*\{band && <PageBand title=\{band\.title\} line=\{band\.line\} \/>\}\n/);
  for (const bar of ['bookkeepingBar', 'ledgerMetrics', 'engineMetrics']) {
    assert.match(layout, new RegExp(`\\{${bar} && \\(`), `${bar} stands only when passed`);
    assert.doesNotMatch(code(PAGE), new RegExp(`\\b${bar}\\b`), `/calendar passes no ${bar}`);
  }
  // The main's padding, compiled — and the two measures with it are the room's offset.
  const rules = await compile('py-2');
  assert.deepEqual(ruleOf(rules, 'py-2'), { media: null, body: 'padding-top: 0.5rem; padding-bottom: 0.5rem' });
  const rem = [...ruleOf(rules, 'py-2').body.matchAll(/([\d.]+)rem/g)].reduce((sum, m) => sum + Number(m[1]), 0);
  assert.equal(ROOM_CLASS, `sm:h-[calc(100dvh-var(--fr-head)-var(--fr-band)-${rem}rem)]`);
});

// ── T3 · THE CLASSES ARE REAL ────────────────────────────────────────────────

// FRAME-01 (2026-12-29): re-pointed, its name and its body — the room is one class from 640px, its height the window's less the frame's two measures and 1rem. Until then
// (DASH-02, 2026-12-27) it was two, one from 640px and one from 1024px, 60px and 72px off; and before that one, calc(100vh - 4rem - 1px).
test('T3 compiled with the repo’s Tailwind config, the classes are real: the room’s height is calc(100dvh - var(--fr-head) - var(--fr-band) - 1rem) from 640px; auto-rows-fr, max-h-none, min-h-0, flex-1 and overscroll-contain each from 640px; the phone’s 600px a class at every width; every class a fillRoom arm adds compiles', async () => {
  const room = ROOM_CLASS.split(' ');
  assert.equal(room.length, 1, 'the room’s one class, from sm');
  const named = [...room, 'sm:auto-rows-fr', 'sm:max-h-none', 'sm:min-h-0', 'sm:flex-1', 'sm:overscroll-contain', 'sm:flex', 'sm:flex-col', 'sm:h-full', 'max-h-[600px]'];
  const rules = await compile(named.join(' '));
  const SM = '(min-width: 640px)';
  assert.deepEqual(ruleOf(rules, room[0]), { media: SM, body: 'height: calc(100dvh - var(--fr-head) - var(--fr-band) - 1rem)' });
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
  assert.deepEqual(added.filter((cls) => !cls.startsWith('sm:')), ['flex', 'flex-1', 'gap-1', 'grid', 'grid-cols-7', 'max-h-[600px]', 'min-h-[90px]', 'min-w-0', 'overflow-y-auto', 'p-4'], 'the true arms’ classes with no breakpoint: today’s, and the phone’s 600 px');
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
