/**
 * HOME-CLEAR-01 (2026-12-10): /home KEEPS THE MONTH CARDS ALONE. The four answers, Net worth, the day card, the DAY and the
 * MONTH tables and THE SHEET leave the page; their files stay in the repo, unmounted. The page keeps the shell (ShellBar, the
 * rail) and the month cards. The doors those sections were move to the rail: each family's reads (FAMILY_READS) under its
 * tools, and Budget's and Brokerage's own links to their cockpit panels — Runway and Trade, in the cockpit's own labels.
 *   H1 THE PAGE · H2 THE FACTS · H3 KEPT · H4 THE LAWS (the reachability law's own lines run) · H5 THE RAIL.
 * Nothing here reads a figure: no account, no amount, no day of anyone's.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as React from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';
import ts from 'typescript';
Object.assign(globalThis, { React }); // the rail's JSX reads React as a global under tsx (monthCards01.test.ts's way)
import { code, comments } from '../sourceText';
import { closureOf } from './importReader';
import { COCKPIT_PATH, COCKPIT_PRIMARY_TOOL, FAMILY_READS, TOOL_REGISTRY } from '../toolRegistry';
import { navFamilies, navRows, navToolByName } from '../nav';
import { TOOL_GATE } from '../offer';
import { ANSWERS_HOME, ANSWER_READS, NET_WORTH_READ } from '../answers';
import { OWNER_UTILITIES } from '../shellMenu';
import Rail from '@/components/shell/Rail';
import { RailStateProvider } from '@/components/shell/RailState';

const HOST = 'src/components/answers/AnswersClient.tsx';
const HOME_PAGE = 'src/app/home/page.tsx';
const LAW = 'scripts/assert-tool-registry.ts';
const RAIL = 'src/components/shell/Rail.tsx';
const LAUNCHER = 'src/components/home/ModuleLauncher.tsx';
const LEFT = {
  DayCard: 'src/components/workbench/operations/day/DayCard.tsx',
  HomeLedger: 'src/components/home/HomeLedger.tsx',
  HomeMonth: 'src/components/home/HomeMonth.tsx',
  TheSheet: 'src/components/shell/TheSheet.tsx',
} as const;
const ANSWERS_LEAF = 'src/lib/answers.ts';
const count = (text: string, piece: string): number => text.split(piece).length - 1;

/** The rail as Next renders it on a page: the pathname context and the rail's own state provider, nothing else. */
const railAt = (pathname: string): string => renderToStaticMarkup(
  createElement(PathnameContext.Provider, { value: pathname }, createElement(RailStateProvider, null, createElement(Rail, {}))),
);
/** Each family's reads as drawn: the family, then each link's href, its marker and the words it shows. */
const readsOn = (html: string): Array<{ family: string; links: Array<{ href: string; marked: string; label: string; here: boolean }> }> =>
  [...html.matchAll(/<ul class="mt-1" data-rail-reads="([^"]+)">(.*?)<\/ul>/g)].map((m) => ({
    family: m[1],
    links: [...m[2].matchAll(/<a ([^>]*)>(.*?)<\/a>/g)].map((a) => ({
      href: /\bhref="([^"]+)"/.exec(a[1])?.[1] ?? assert.fail(`a read with no href: ${a[1]}`),
      marked: /\bdata-rail-read="([^"]+)"/.exec(a[1])?.[1] ?? assert.fail(`a read with no data-rail-read: ${a[1]}`),
      label: /<span class="truncate">([^<]*)<\/span>/.exec(a[2])?.[1] ?? assert.fail(`a read with no words: ${a[2]}`),
      here: a[1].includes('aria-current="page"'),
    })),
  }));
/** The open tool's sub-rows as drawn: the tool, then each row's href and label. */
const subRowsOn = (html: string): Array<{ tool: string; rows: Array<{ label: string; href: string }> }> =>
  [...html.matchAll(/<ul class="[^"]*" data-tool-subrows="([^"]+)">(.*?)<\/ul>/g)].map((m) => ({
    tool: m[1],
    rows: [...m[2].matchAll(/<a [^>]*data-room="([^"]+)"[^>]*>(.*?)<\/a>/g)].map((a) => ({ href: a[1], label: a[2].replace(/<[^>]+>/g, '') })),
  }));

// ── H1 · THE PAGE ───────────────────────────────────────────────────────────

test('H1 THE PAGE: the client mounts <HomeMonthCards /> once, in its Suspense boundary, and the rail once — nothing else in its main; it neither mounts nor imports the day card, the two tables or the sheet; no ANSWER_ROWS, no data-answers, no data-net-worth, no import from the answers; nothing /home imports reaches what left', () => {
  const host = code(HOST);
  assert.equal(count(host, '<HomeMonthCards />'), 1, 'the month cards, once');
  assert.match(host, /<Suspense>\s*<HomeMonthCards \/>\s*<\/Suspense>/, 'in their Suspense boundary');
  assert.equal(count(host, '<Rail '), 1, 'the rail, once');
  const main = host.slice(host.indexOf('<main'), host.indexOf('</main>'));
  assert.ok(host.indexOf('<main') > -1 && host.indexOf('</main>') > host.indexOf('<main'), 'one main');
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeMonthCards'], 'the main holds the month cards alone');
  for (const name of Object.keys(LEFT)) {
    assert.doesNotMatch(host, new RegExp(`<${name}\\b`), `${name} is not mounted`);
    assert.doesNotMatch(host, new RegExp(`import ${name}\\b|from '[^']*/${name}'`), `${name} is not imported`);
  }
  for (const mark of ['ANSWER_ROWS', 'data-answers', 'data-net-worth']) assert.equal(count(host, mark), 0, `no ${mark}`);
  assert.doesNotMatch(host, /from '@\/lib\/answers'|from '@\/lib\/answersState'/, 'no import from the answers or their state');
  // The page hands the client the viewer alone — the offer map fed the answer cards.
  const page = code(HOME_PAGE);
  assert.match(page, /return <AnswersClient viewer=\{viewer \?\? ''\} \/>;/);
  assert.doesNotMatch(page, /offerAvailability/);
  // Nothing /home imports, however deep, reaches what left the page: the shared import reader's closure of the page.
  const { files } = closureOf([HOME_PAGE]);
  for (const f of [...Object.values(LEFT), 'src/lib/answersState.ts', 'src/components/home/TravelPlan.tsx']) assert.ok(!files.includes(f), `/home reaches ${f}`);
  assert.ok(files.includes('src/components/home/HomeMonthCards.tsx') && files.includes(RAIL), 'and it reaches the month cards and the rail');
});

// ── H2 · THE FACTS ──────────────────────────────────────────────────────────

test('H2 THE FACTS: the one read is /api/auth/me — isAdmin and the entitlement keys; no accounts, no entities; the keys go to the rail', () => {
  const host = code(HOST);
  assert.deepEqual([...host.matchAll(/readJson<\w+>\('([^']+)'\)/g)].map((m) => m[1]), ['/api/auth/me'], 'one read');
  assert.deepEqual([...host.matchAll(/\bfetch\(([^,)]+)/g)].map((m) => m[1]), ['endpoint', "'/api/auth/logout'"], 'the reader’s one fetch, and the sign-out’s POST');
  assert.doesNotMatch(host, /\/api\/accounts|\/api\/entities|accountsLinked|soleProp|\bents\b/, 'no accounts or entities read');
  assert.match(host, /interface ViewerFacts \{ isAdmin: boolean; entitledKeys: readonly string\[\] \}/);
  assert.match(host, /setIsAdmin\(Boolean\(me\.data\.user\.isAdmin\)\);\n\s*const base = \{ isAdmin: me\.data\.user\.isAdmin === true, entitledKeys: me\.data\.user\.entitledCategories \?\? \[\] \};\n\s*setFacts\(base\);/);
  assert.match(host, /<Rail entitledKeys=\{facts\?\.entitledKeys\} isAdmin=\{isAdmin\} \/>/);
  assert.match(host, /if \(me\.status !== 'ok'\) \{ if \(me\.status === 'failed'\) setProfileError\(me\.message\); return; \}/, 'a failed read is said, never guessed');
});

// ── H3 · KEPT ───────────────────────────────────────────────────────────────

test('H3 KEPT: the day card, the home ledger, the month host, the sheet and the answers leaf stand in the repo, unmounted', () => {
  for (const f of [...Object.values(LEFT), ANSWERS_LEAF]) assert.ok(code(f).length > 0, `${f} stands`);
  // Unmounted: no file under src outside the tests mounts or imports any of the four components.
  const under = (dir: string): string[] => readdirSync(resolve(process.cwd(), dir)).flatMap((name) => {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) return name === '__tests__' ? [] : under(rel);
    return /\.tsx?$/.test(name) ? [rel] : [];
  });
  const mounting = under('src').filter((f) => Object.keys(LEFT).some((name) => new RegExp(`<${name}\\b|import ${name}\\b`).test(code(f))));
  assert.deepEqual(mounting, [], 'no file mounts or imports them');
});

// ── H4 · THE LAWS ───────────────────────────────────────────────────────────

test('H4 THE LAWS: the script keeps its 11,254 lines; its clauses forbid the sheet, the answers and the card on /home; the home month law’s item 1 names the month cards alone; its quoted spans still pair', () => {
  const lines = code(LAW).split('\n');
  assert.equal(lines.length - 1, 11254, 'the script keeps its 11,254 lines');
  const lineOf = (start: string): string => {
    const found = lines.filter((l) => l.trimStart().startsWith(start));
    assert.equal(found.length, 1, `one line opens with ${start}`);
    return found[0];
  };
  assert.ok(lineOf("if (!sheetSrc) violations.push(").includes('the file of the sheet stands, unmounted, while HOME-CLEAR-01'), 'the sheet’s file stands');
  assert.ok(lineOf("if (homeSrc.includes('<TheSheet') || /from '@\\/components\\/shell\\/TheSheet'/.test(homeSrc)) violations.push(").includes('the sheet left /home'), 'the sheet may not come back to /home');
  assert.equal(lines.filter((l) => /!homeSrc\.includes\('<TheSheet/.test(l)).length, 0, 'no clause requires the sheet on /home');
  assert.ok(lineOf("if (clientSrc && /from '@\\/lib\\/answers(State)?'/.test(clientSrc)) violations.push(").includes('the four answers and Net worth left /home'));
  assert.ok(lineOf("if (clientSrc && ['ANSWER_ROWS.map(', 'data-answers', 'data-net-worth'].some((mark) => clientSrc.includes(mark))) violations.push(").includes('no ANSWER_ROWS.map('));
  assert.ok(lineOf('if (cardMounts !== 0 || /import DayCard from/.test(host)) twoListsFail(').includes('never; /home holds the month cards alone'), 'the two-lists law: the card never on /home');
  assert.ok(lineOf('if ([answersAt, netWorthAt, cardAt, ledgerAt, sheetAt].some((at) => at > -1)) hlFail(').length > 0, 'the home ledger law: all five absent');
  assert.ok(lineOf("const mainTags = [...hmAnswers.slice(hmAnswers.indexOf('<main'), hmAnswers.indexOf('</main>')).matchAll(").includes("mainTags.join(' ') === 'HomeMonthCards'"), 'the home month law: the month cards alone in the main');
  assert.match(comments(LAW), /1\. THE MOUNT on \/home: \/home mounts the month cards alone — HOME-CLEAR-01 \(Alex, 2026-12-10\): <HomeMonthCards \/> once, in its Suspense boundary, the only component in the page's <main>/);
  // The activity law blanks single-quoted spans over the script's own code and then looks for the seal's calls: an apostrophe in a
  // re-said message would unpair every span after it and bare the quoted names — so the blanked script shows none.
  assert.ok(lines.filter((l) => l.includes('HOME-CLEAR-01')).length >= 20, 'the clauses re-said in code');
  assert.doesNotMatch(code(LAW).replace(/'[^']*'/g, "''"), /\bsealOf\(|\bsealHolds\(/, 'the quoted spans still pair');
});

test('H4 THE LAWS, RUN: the reachability law’s own lines — the guest routes, the page walk, the doors and the pass line — say nothing over the tree as it stands, and the pass line counts the family reads /income and /net-worth and each answer’s home through the rail', () => {
  const lines = code(LAW).split('\n');
  const from = (start: string): number => {
    const at = lines.findIndex((l) => l.startsWith(start));
    assert.ok(at > -1 && lines.findIndex((l, i) => i > at && l.startsWith(start)) === -1, `one line opens with ${start}`);
    return at;
  };
  const upTo = (at: number, end: string): string[] => {
    const to = lines.findIndex((l, i) => i > at && l.startsWith(end));
    assert.ok(to > at, `${lines[at].slice(0, 40)} closes`);
    return lines.slice(at, to + 1);
  };
  const program = [
    ...upTo(from('const GUEST_ROUTES: ReadonlyArray<{ route: string; why: string }> = ['), '];'),
    ...upTo(from('function pageRoutes(): Array<{ route: string; file: string }> {'), '}'),
    ...upTo(from('function doorCovers(door: string, route: string): boolean {'), '}'),
    lines[from('const pages = pageRoutes();')],
    ...upTo(from('const doors: Door[] = [];'), 'if (!doors.some((d) => doorCovers(d.route, NET_WORTH_READ.home)))'),
    lines[from('console.log(`✔ Reachability law passed — ')],
  ].join('\n');
  const compiled = ts.transpileModule(program, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const violations: string[] = [];
  const said: string[] = [];
  new Function('violations', 'console', 'navRows', 'navFamilies', 'TOOL_GATE', 'FAMILY_READS', 'OWNER_UTILITIES', 'ANSWER_READS', 'NET_WORTH_READ', 'ANSWERS_HOME', 'codeOf', 'ROOT', 'readdirSync', 'statSync', 'resolve', compiled)(
    violations, { log: (words: string): void => { said.push(words); } }, navRows, navFamilies, TOOL_GATE, FAMILY_READS, OWNER_UTILITIES, ANSWER_READS, NET_WORTH_READ, ANSWERS_HOME, code, process.cwd(), readdirSync, statSync, resolve,
  );
  assert.deepEqual(violations, [], 'of the tree as it stands the doors say nothing');
  assert.equal(said.length, 1);
  const line = said[0];
  assert.ok(line.startsWith('✔ Reachability law passed — '), line);
  // The family reads, in the rail's family order, straight from FAMILY_READS — the two this prompt names.
  const reads = navFamilies(TOOL_GATE).flatMap((f) => (FAMILY_READS[f.name] ?? []).map((r) => r.href as string));
  assert.deepEqual([...reads].sort(), ['/income', '/net-worth']);
  assert.ok(line.includes(`the family reads ${reads.join(' and ')} — the utilities menu`), line);
  // Each answer's home keeps a door — /runway and /trade through the sub-rows their tools now link.
  const via = (toolName: string): string => {
    const row = navToolByName(toolName, TOOL_GATE);
    const links = TOOL_REGISTRY.find((t) => t.name === toolName)?.links ?? assert.fail(`${toolName} has no row`);
    assert.equal(links.length, 1, `${toolName} links one panel`);
    return `${links[0].href} ← ${row.n}. ${toolName} · "${links[0].label}"`;
  };
  assert.ok(line.includes(via('Budget')), `the pass line counts /runway through Budget: ${line}`);
  assert.ok(line.includes(via('Brokerage')), `the pass line counts /trade through Brokerage: ${line}`);
  const netWorthRead = Object.entries(FAMILY_READS).flatMap(([family, rs]) => (rs ?? []).filter((r) => r.href === NET_WORTH_READ.home).map((r) => `${NET_WORTH_READ.home} ← ${family} · read "${r.label}"`));
  assert.equal(netWorthRead.length, 1);
  assert.ok(line.endsWith(`${netWorthRead[0]}.`), line);
  const homes = Object.values(ANSWER_READS).flatMap((r) => (r.computed ? [r.home] : []));
  assert.deepEqual(homes, ['/tax', '/runway', '/trade', '/books'], 'the four answers’ homes, in their order');
  for (const home of homes) assert.ok(line.includes(`${home} ← `), `${home} keeps a door`);
});

// ── H5 · THE RAIL ───────────────────────────────────────────────────────────

test('H5 THE RAIL — the reads: under each family its FAMILY_READS, never retyped — Income under MONEY IN, Net worth under WHAT YOU OWN — on every page, marked as the page on its own', () => {
  const expected = navFamilies(TOOL_GATE).flatMap((f) => (FAMILY_READS[f.name] ?? []).length ? [{ family: f.name, links: (FAMILY_READS[f.name] ?? []).map((r) => ({ href: r.href as string, label: r.label })) }] : []);
  assert.deepEqual(expected.map((e) => [e.family, e.links.map((l) => l.href)]).sort(), [['MONEY IN', ['/income']], ['WHAT YOU OWN', ['/net-worth']]]);
  for (const path of [ANSWERS_HOME, '/budget', '/income', '/net-worth']) {
    const drawn = readsOn(railAt(path));
    assert.deepEqual(drawn.map((d) => ({ family: d.family, links: d.links.map((l) => ({ href: l.href, label: l.label })) })), expected, `the reads on ${path}`);
    for (const d of drawn) for (const l of d.links) {
      assert.equal(l.marked, l.href, 'marked by its own href');
      assert.equal(l.here, path === l.href, `${l.href} is the page on ${path} only`);
    }
  }
  // Each family's reads sit under that family — after its name, before the next family's.
  const html = railAt(ANSWERS_HOME);
  for (const e of expected) {
    const familyAt = html.indexOf(`data-rail-family="${e.family}"`);
    const readsAt = html.indexOf(`data-rail-reads="${e.family}"`);
    const nextFamilies = navFamilies(TOOL_GATE).map((f) => html.indexOf(`data-rail-family="${f.name}"`)).filter((at) => at > familyAt);
    assert.ok(familyAt > -1 && readsAt > familyAt && (nextFamilies.length === 0 || readsAt < Math.min(...nextFamilies)), `${e.family}'s reads under ${e.family}`);
  }
  // The rail reads them from the registry by import, and draws a family's reads under that family's tools.
  const rail = code(RAIL);
  assert.match(rail, /import \{ COCKPIT_PRIMARY_TOOL, FAMILY_READS \} from '@\/lib\/toolRegistry';/);
  assert.equal(count(rail, 'FAMILY_READS['), 1, 'one read of the registry’s reads');
  assert.equal(count(rail, '<FamilyReads family={family.name} '), 1, 'drawn once per family');
  assert.doesNotMatch(rail, /'\/income'|'\/net-worth'|Income · a read|Net worth · a read/, 'no read retyped');
});

test('H5 THE RAIL — the panels: Runway under Budget and Trade under Brokerage, drawn when that tool is open, from the registry’s links — the cockpit’s own paths in the cockpit’s own labels', () => {
  const launcher = code(LAUNCHER);
  for (const toolName of ['Budget', 'Brokerage'] as const) {
    const links = TOOL_REGISTRY.find((t) => t.name === toolName)?.links ?? assert.fail(`${toolName} has no row`);
    // The link is the panel COCKPIT_PRIMARY_TOOL gives the tool: its cockpit path, in the label the cockpit's own tab wears.
    const keys = Object.entries(COCKPIT_PRIMARY_TOOL).filter(([, name]) => name === toolName).map(([key]) => key);
    assert.equal(keys.length, 1, `${toolName} holds one cockpit panel`);
    const label = new RegExp(`\\{ key: '${keys[0]}',\\s+label: '([^']+)',`).exec(launcher)?.[1] ?? assert.fail(`the cockpit has no ${keys[0]} tab`);
    assert.deepEqual(links, [{ label, href: COCKPIT_PATH[keys[0]] }], `${toolName} links its panel, one spelling`);
    // Open: on the tool's own page, the rail draws exactly those links under it, and no other tool's.
    const row = navToolByName(toolName, TOOL_GATE);
    assert.ok(row.href, `${toolName} has a page`);
    assert.deepEqual(subRowsOn(railAt(row.href as string)), [{ tool: toolName, rows: links.map((l) => ({ label: l.label, href: l.href as string })) }], `${toolName} open`);
  }
  assert.deepEqual(TOOL_REGISTRY.find((t) => t.name === 'Budget')?.links, [{ label: 'Runway', href: '/runway' }]);
  assert.deepEqual(TOOL_REGISTRY.find((t) => t.name === 'Brokerage')?.links, [{ label: 'Trade', href: '/trade' }]);
  // Closed: on /home neither tool is open, so neither panel is drawn.
  assert.deepEqual(subRowsOn(railAt(ANSWERS_HOME)), [], 'no tool open on /home');
});
