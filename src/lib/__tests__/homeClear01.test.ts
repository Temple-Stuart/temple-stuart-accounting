/**
 * HOME-CLEAR-01 (2026-12-10): /home KEEPS THE MONTH CARDS ALONE. The four answers, Net worth, the day card, the DAY and the
 * MONTH tables and THE SHEET leave the page; their files stay in the repo, unmounted. The page keeps the shell (ShellBar, the
 * rail) and the month cards. The doors those sections were move to the rail: each family's reads (FAMILY_READS) under its
 * tools, and Budget's and Brokerage's own links to their cockpit panels — Runway and Trade, in the cockpit's own labels.
 *   H1 THE PAGE · H2 THE FACTS · H3 KEPT · H4 THE LAWS (the reachability law's own lines run) · H5 THE RAIL.
 * Nothing here reads a figure: no account, no amount, no day of anyone's. COMPARE-01 (Alex, 2026-12-11): the compare cards mount above the month cards and the family reads moved on from the rail to the utilities menu — H1, H4 and H5's reads re-pointed in place, each with its note. INCOME-01 (Alex, 2026-12-18): the Income read left the registry when its page became a redirect to /home, so the family reads are ONE — H4's and H5's reads re-pointed in place, each with its note.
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
import { ANSWERS_HOME, ANSWER_READS } from '../answers'; // WORTH-01 (2026-12-20): NET_WORTH_READ left the import with the read
import { OWNER_UTILITIES } from '../shellMenu';
import { AllToolsList } from '@/components/shell/AllTools'; // FRAME-01 (2026-12-29): the list in the panel the side menu opens — the rail drew it until then
import Rail from '@/components/shell/Rail';
import { RailStateProvider } from '@/components/shell/RailState';

const HOST = 'src/components/answers/AnswersClient.tsx';
const HOME_PAGE = 'src/app/home/page.tsx';
const HOME_LAYOUT = 'src/app/home/layout.tsx'; // DASH-09 (2027-01-02): the one host over /home and the pages under it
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

/** The rail as Next renders it on a page: the pathname context and the rail's own state provider, nothing else — and after it the list its Find a tool row opens. FRAME-01 (2026-12-29): re-pointed — the tools and the pages they own stand in that panel, shut until it is asked for (src/components/shell/AllTools.tsx); the rail alone, every tool a row of its own, until then. */
const railAt = (pathname: string): string => renderToStaticMarkup(
  createElement(PathnameContext.Provider, { value: pathname }, createElement(RailStateProvider, null, createElement(Rail, {}), createElement(AllToolsList, { families: navFamilies(TOOL_GATE), onNavigate: () => undefined }))),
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
/** The pages the tools own, as drawn: each tool that owns one, then each page's href and label. FRAME-01 (2026-12-29): re-pointed — they stand in the tool's own item of the list, whichever tool is open; in a list of their own, data-tool-subrows, under the open tool alone, until then. */
const subRowsOn = (html: string): Array<{ tool: string; rows: Array<{ label: string; href: string }> }> =>
  [...html.matchAll(/<li>(.*?)<\/li>/g)].flatMap((m) => {
    const tool = /\bdata-tool="([^"]+)"/.exec(m[1])?.[1];
    const rows = [...m[1].matchAll(/<a [^>]*data-room="([^"]+)"[^>]*>(.*?)<\/a>/g)].map((a) => ({ href: a[1], label: a[2].replace(/<[^>]+>/g, '') }));
    return tool === undefined || rows.length === 0 ? [] : [{ tool, rows }];
  });

// ── H1 · THE PAGE ───────────────────────────────────────────────────────────

test('H1 THE PAGE: the client mounts <HomeDatesBar />, then <HomeStatements />, then — for the owner alone — <HomeBlog />, each once, each in its Suspense boundary (REELS-01, 2026-12-22 — the dates bar, then the statements, until then; STATEMENTS-02, 2026-12-20 — the dates bar, then the compare cards, then the statement card, then the balance sheets, then the checks, before that; WORTH-01, 2026-12-20 — the dates bar, then the compare cards, then the statement card, before that; STATEMENTS-01, 2026-12-20 — the dates bar, then the compare cards, then the month cards, before that; DATES-01, 2026-12-20 — the compare cards, then the month cards, until then; COMPARE-01, 2026-12-11 — the month cards alone before that), and the rail once — nothing else in its main; it neither mounts nor imports the day card, the two tables or the sheet; no ANSWER_ROWS, no data-answers, no data-net-worth, no import from the answers; nothing /home imports reaches what left', () => {
  const host = code(HOST);
  assert.equal(count(host, '<HomeStatements />'), 1, 'STATEMENTS-02 (2026-12-20): the statements, once'); // STATEMENTS-02 (2026-12-20): re-pointed — '<HomeStatementCard />', the statement card, once, until then. STATEMENTS-01 (2026-12-20): re-pointed — '<HomeMonthCards />', the month cards, once, until then
  assert.match(host, /<Suspense>\s*<HomeStatements \/>\s*<\/Suspense>/, 'in its Suspense boundary'); assert.equal(count(host, '<HomeCompareCards />'), 0, 'STATEMENTS-02 (Alex, 2026-12-20): the compare cards, never'); assert.doesNotMatch(host, /<Suspense>\s*<HomeCompareCards \/>\s*<\/Suspense>/, 'nor their boundary'); // STATEMENTS-02 (2026-12-20): re-pointed — the statement card in its boundary, and the compare cards once (COMPARE-01, Alex, 2026-12-11) in their own boundary, until then. STATEMENTS-01 (2026-12-20): re-pointed — the month cards' boundary until then
  assert.equal(count(host, '<Rail '), 1, 'the rail, once');
  const main = host.slice(host.indexOf('<main'), host.indexOf('</main>'));
  assert.ok(host.indexOf('<main') > -1 && host.indexOf('</main>') > host.indexOf('<main'), 'one main');
  assert.deepEqual([...main.matchAll(/<([A-Z]\w*)\b/g)].map((m) => m[1]), ['Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'], 'FRAME-01 (2026-12-29): the main holds the statements, then — for the owner alone — the blog box, the dates bar before it, in the band over the page (REELS-01, 2026-12-22, until then: the main holds the dates bar, then the statements, then — for the owner alone — the blog box, each in its boundary — nothing else (STATEMENTS-02, 2026-12-20: the dates bar, then the statements, until then; WORTH-01, 2026-12-20: the dates bar, then the compare cards, then the statement card, then the balance sheets, then the checks, until then; STATEMENTS-01, 2026-12-20: the dates bar, then the compare cards, then the statement card, before that; DATES-01, 2026-12-20: the dates bar, then the compare cards, then the month cards, before that; COMPARE-01, Alex, 2026-12-11: the compare cards, then the month cards, before that; the month cards alone before that))'); // REELS-01 (2026-12-22): re-pointed — the blog box third, in its own boundary, the owner's alone ({isAdmin && (…)}); ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements'] until then // STATEMENTS-02 (2026-12-20): re-pointed — the compare cards, the statement card, the balance sheets and the checks after the dates bar until then. WORTH-01 (2026-12-20): re-pointed — the balance sheets and the checks after the statement card. STATEMENTS-01 (2026-12-20): re-pointed — the statement card in the month cards' place. DATES-01 (2026-12-20): re-pointed — the dates bar mounts first in the main // FRAME-01 (2026-12-29): re-pointed — ['Suspense', 'HomeDatesBar', 'Suspense', 'HomeStatements', 'Suspense', 'HomeBlog'] until then
  assert.ok(host.indexOf('<HomeDatesBar />') > -1 && host.indexOf('<HomeDatesBar />') < host.indexOf('<main'), 'FRAME-01 (2026-12-29): the dates bar stands before the main');
  for (const name of Object.keys(LEFT)) {
    assert.doesNotMatch(host, new RegExp(`<${name}\\b`), `${name} is not mounted`);
    assert.doesNotMatch(host, new RegExp(`import ${name}\\b|from '[^']*/${name}'`), `${name} is not imported`);
  }
  for (const mark of ['ANSWER_ROWS', 'data-answers', 'data-net-worth']) assert.equal(count(host, mark), 0, `no ${mark}`);
  assert.doesNotMatch(host, /from '@\/lib\/answers'|from '@\/lib\/answersState'/, 'no import from the answers or their state');
  // The page hands the client nothing — the offer map fed the answer cards, and the client names the viewer from its own read.
  const page = code(HOME_PAGE);
  const layout = code(HOME_LAYOUT);
  assert.match(layout, /\{children\}\s*<AnswersClient \/>/); // FRAME-01 (2026-12-29): re-pointed — the page reads no cookie and hands no viewer; `return <AnswersClient viewer={viewer ?? ''} />;` until then // DASH-09 (2027-01-02): re-pointed — the layout over /home and the pages under it mounts the client, handing it nothing; the page returned it until then
  assert.deepEqual([count(layout, '<AnswersClient'), count(page, 'AnswersClient')], [1, 0], 'DASH-09 (2027-01-02): mounted once, by the layout, and by the page no more');
  assert.doesNotMatch(page, /offerAvailability/);
  assert.doesNotMatch(layout, /offerAvailability/);
  // Nothing /home imports, however deep, reaches what left the page: the shared import reader's closure of the page.
  const { files } = closureOf([HOME_LAYOUT, HOME_PAGE]); // DASH-09 (2027-01-02): re-pointed — of the layout with it, which mounts the client; of the page alone until then
  for (const f of [...Object.values(LEFT), 'src/lib/answersState.ts', 'src/components/home/TravelPlan.tsx']) assert.ok(!files.includes(f), `/home reaches ${f}`);
  assert.ok(files.includes('src/components/home/HomeStatements.tsx') && files.includes(RAIL) && !files.includes('src/components/home/HomeMonthCards.tsx') && !files.includes('src/components/home/HomeCompareCards.tsx'), 'and it reaches the statements (STATEMENTS-02, 2026-12-20) and the rail — the month cards and the compare cards no longer, their files kept, unmounted'); // STATEMENTS-02 (2026-12-20): re-pointed — it reached the month cards and the compare cards (COMPARE-01, 2026-12-11) until then
});

// ── H2 · THE FACTS ──────────────────────────────────────────────────────────

test('H2 THE FACTS: the one read is /api/auth/me — isAdmin and the entitlement keys; no accounts, no entities; the keys go to the rail', () => {
  const host = code(HOST);
  assert.deepEqual([...host.matchAll(/readJson<\w+>\('([^']+)'\)/g)].map((m) => m[1]), ['/api/auth/me'], 'one read');
  assert.deepEqual([...host.matchAll(/\bfetch\(([^,)]+)/g)].map((m) => m[1]), ['endpoint', "'/api/auth/logout'"], 'the reader’s one fetch, and the sign-out’s POST');
  assert.doesNotMatch(host, /\/api\/accounts|\/api\/entities|accountsLinked|soleProp|\bents\b/, 'no accounts or entities read');
  assert.match(host, /interface ViewerFacts \{ isAdmin: boolean; entitledKeys: readonly string\[\]; name: string \}/); // FRAME-01 (2026-12-29): re-pointed — the viewer's name from the same one read; the page's cookie named them until then
  assert.match(host, /setIsAdmin\(Boolean\(me\.data\.user\.isAdmin\)\);\n\s*const base = \{ isAdmin: me\.data\.user\.isAdmin === true, entitledKeys: me\.data\.user\.entitledCategories \?\? \[\], name: me\.data\.user\.name \};\n\s*setFacts\(base\);/); // FRAME-01 (2026-12-29): re-pointed — `name` joins the two; `{ isAdmin: …, entitledKeys: … }` until then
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

test('H4 THE LAWS: the script keeps its 11,254 lines; its clauses forbid the sheet, the answers and the card on /home; the home month law’s item 1 names the dates bar, then the statements, then — for the owner alone — the blog box (REELS-01, 2026-12-22 — the dates bar, then the statements, until then; STATEMENTS-02, 2026-12-20 — the dates bar, then the compare cards, then the statement card, then the balance sheets, then the checks, before that; WORTH-01, 2026-12-20 — the dates bar, then the compare cards, then the statement card, before that; STATEMENTS-01, 2026-12-20 — the dates bar, then the compare cards, then the month cards, before that; DATES-01, 2026-12-20 — the compare cards, then the month cards, until then; COMPARE-01, 2026-12-11 — the month cards alone before that); its quoted spans still pair', () => {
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
  assert.ok(lineOf("const mainTags = [...hmAnswers.slice(hmAnswers.indexOf('<main'), hmAnswers.indexOf('</main>')).matchAll(").includes("mainTags.join(' ') === 'HomeStatements HomeBlog'"), 'FRAME-01 (2026-12-29): the statements and the blog box alone in the main, the dates bar before it; REELS-01 (2026-12-22): the home month law — the dates bar, then the statements, then — for the owner alone — the blog box, alone in the main (STATEMENTS-02, 2026-12-20: the dates bar, then the statements, until then; WORTH-01, 2026-12-20: the dates bar, then the compare cards, then the statement card, then the balance sheets, then the checks, until then; STATEMENTS-01, 2026-12-20: the dates bar, then the compare cards, then the statement card, before that; DATES-01, 2026-12-20: the dates bar, then the compare cards, then the month cards, before that; COMPARE-01, Alex, 2026-12-11: the compare cards, then the month cards, before that; the month cards alone before that)'); // REELS-01 (2026-12-22): re-pointed — 'HomeDatesBar HomeStatements HomeBlog'; 'HomeDatesBar HomeStatements' until then // STATEMENTS-02 (2026-12-20): re-pointed — 'HomeDatesBar HomeCompareCards HomeStatementCard HomeBalanceSheets HomeChecks' until then. WORTH-01 (2026-12-20): re-pointed — the law names the balance sheets fourth and the checks fifth. STATEMENTS-01 (2026-12-20): re-pointed — the law names the statement card third. DATES-01 (2026-12-20): re-pointed — the law names the dates bar first // FRAME-01 (2026-12-29): re-pointed — 'HomeDatesBar HomeStatements HomeBlog' until then
  assert.match(comments(LAW), /1\. THE MOUNT on \/home: \/home mounts the dates bar, then the statements, then — for the owner alone — the blog box — REELS-01 \(Alex, 2026-12-22\): <HomeDatesBar \/> then <HomeStatements \/> then <HomeBlog \/>, each once, each in its Suspense boundary, the only components in the page's <main>, in that order, the third inside `\{isAdmin && \(` alone, in its wrapper data-home-blog-mount \(STATEMENTS-02, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeStatements \/> until then; WORTH-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeStatementCard \/> then <HomeBalanceSheets \/> then <HomeChecks \/> until then; STATEMENTS-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeStatementCard \/> until then; DATES-01, Alex, 2026-12-20: <HomeDatesBar \/> then <HomeCompareCards \/> then <HomeMonthCards \/> until then; COMPARE-01, Alex, 2026-12-11: <HomeCompareCards \/> then <HomeMonthCards \/> until then; HOME-CLEAR-01, Alex, 2026-12-10: <HomeMonthCards \/> alone until then\)/); // REELS-01 (2026-12-22): re-pointed — the clause names the blog box third, the owner's alone; '… then the statements — STATEMENTS-02 (Alex, 2026-12-20): <HomeDatesBar /> then <HomeStatements />, … in that order (WORTH-01, …' until then // STATEMENTS-02 (2026-12-20): item 1 re-said — 'the compare cards, then the statement card, then the balance sheets, then the checks — WORTH-01 …: <HomeDatesBar /> then <HomeCompareCards /> then <HomeStatementCard /> then <HomeBalanceSheets /> then <HomeChecks />, …' until then. WORTH-01 (2026-12-20): item 1 re-said — 'the statement card — STATEMENTS-01 …: <HomeDatesBar /> then <HomeCompareCards /> then <HomeStatementCard />, …' until then. STATEMENTS-01 (2026-12-20): item 1 re-said — 'the month cards — DATES-01 …: <HomeDatesBar /> then <HomeCompareCards /> then <HomeMonthCards />, …' until then. DATES-01 (2026-12-20): item 1 re-said — 'the compare cards, then the month cards — COMPARE-01 …: <HomeCompareCards /> then <HomeMonthCards />, …' until then. COMPARE-01 (Alex, 2026-12-11): item 1 re-said — 'the month cards alone — HOME-CLEAR-01 …: <HomeMonthCards /> once, … the only component' until then
  // The activity law blanks single-quoted spans over the script's own code and then looks for the seal's calls: an apostrophe in a
  // re-said message would unpair every span after it and bare the quoted names — so the blanked script shows none.
  assert.ok(lines.filter((l) => l.includes('HOME-CLEAR-01')).length >= 20, 'the clauses re-said in code');
  assert.doesNotMatch(code(LAW).replace(/'[^']*'/g, "''"), /\bsealOf\(|\bsealHolds\(/, 'the quoted spans still pair');
});

test('H4 THE LAWS, RUN: the reachability law’s own lines — the guest routes, the page walk, the doors and the pass line — say nothing over the tree as it stands, and the pass line counts NO family read (WORTH-01, 2026-12-20 — the ONE family read, /net-worth, through the utilities menu until then; INCOME-01, 2026-12-18 — /income counted with it before that; COMPARE-01, 2026-12-11 — through the rail before that) and each answer’s home through a door of its own', () => {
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
    ...upTo(from('const doors: Door[] = [];'), 'for (const [family, reads] of Object.entries(FAMILY_READS)) for (const r of reads ?? []) if (!pages.some('), // WORTH-01 (2026-12-20): re-pointed — the doors close on the line that asks every family read to open a page; on the line that asked Net worth's home to keep a door until then
    lines[from('console.log(`✔ Reachability law passed — ')],
  ].join('\n');
  const compiled = ts.transpileModule(program, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const violations: string[] = [];
  const said: string[] = [];
  // WORTH-01 (2026-12-20): re-pointed — NET_WORTH_READ left the lines' names and their values with the read (between ANSWER_READS and ANSWERS_HOME until then).
  new Function('violations', 'console', 'navRows', 'navFamilies', 'TOOL_GATE', 'FAMILY_READS', 'OWNER_UTILITIES', 'ANSWER_READS', 'ANSWERS_HOME', 'codeOf', 'ROOT', 'readdirSync', 'statSync', 'resolve', compiled)(
    violations, { log: (words: string): void => { said.push(words); } }, navRows, navFamilies, TOOL_GATE, FAMILY_READS, OWNER_UTILITIES, ANSWER_READS, ANSWERS_HOME, code, process.cwd(), readdirSync, statSync, resolve,
  );
  assert.deepEqual(violations, [], 'of the tree as it stands the doors say nothing');
  assert.equal(said.length, 1);
  const line = said[0];
  assert.ok(line.startsWith('✔ Reachability law passed — '), line);
  // The family reads, in the rail's family order, straight from FAMILY_READS — NONE since WORTH-01 (ONE from INCOME-01; the two HOME-CLEAR-01 named, until then).
  const reads = navFamilies(TOOL_GATE).flatMap((f) => (FAMILY_READS[f.name] ?? []).map((r) => r.href as string));
  assert.deepEqual([...reads].sort(), []); // WORTH-01 (Alex, 2026-12-20): ['/net-worth'] until then — the Net worth read left the registry with its page. INCOME-01 (Alex, 2026-12-18): ['/income', '/net-worth'] before that — the Income read left the registry when its page became a redirect to /home
  assert.ok(line.includes('the utilities menu — holding, for every signed-in viewer, every family read: none (WORTH-01, 2026-12-20: the Net worth read left it with its page, /net-worth; INCOME-01, 2026-12-18: the Income read left it when /income became a redirect to /home; the family reads /income and /net-worth were both in it from COMPARE-01, 2026-12-11)'), line); // WORTH-01 (Alex, 2026-12-20): the pass line re-said for no read — `every family read: ${reads.join(' and ')} (INCOME-01, …` until then. INCOME-01 (Alex, 2026-12-18): the pass line re-said for one read — 'the family reads ${reads.join(' and ')} since COMPARE-01, 2026-12-11' until then. COMPARE-01 (Alex, 2026-12-11): the reads are utilities menu doors — 'the rail — its tools and, under their families, the family reads … — the utilities menu' until then
  // Each answer's home keeps a door — /runway and /trade through the sub-rows their tools now link.
  const via = (toolName: string): string => {
    const row = navToolByName(toolName, TOOL_GATE);
    const links = TOOL_REGISTRY.find((t) => t.name === toolName)?.links ?? assert.fail(`${toolName} has no row`);
    assert.equal(links.length, 1, `${toolName} links one panel`);
    return `${links[0].href} ← ${row.n}. ${toolName} · "${links[0].label}"`;
  };
  assert.ok(line.includes(via('Budget')), `the pass line counts /runway through Budget: ${line}`);
  assert.ok(line.includes(via('Brokerage')), `the pass line counts /trade through Brokerage: ${line}`);
  // WORTH-01 (Alex, 2026-12-20): re-pointed — the pass line ended with Net worth's home through its utilities menu door until then (its via named the menu from COMPARE-01, 2026-12-11; the family alone, a rail door, before that); no family read is left, so no home is doored through one, and the line ends with the last answer's home.
  assert.ok(!line.includes('the menu behind the top bar'), line);
  assert.ok(line.endsWith(`/books ← ${navToolByName('Bookkeeping', TOOL_GATE).n}. Bookkeeping.`), line);
  const homes = Object.values(ANSWER_READS).flatMap((r) => (r.computed ? [r.home] : []));
  assert.deepEqual(homes, ['/tax', '/runway', '/trade', '/books'], 'the four answers’ homes, in their order');
  for (const home of homes) assert.ok(line.includes(`${home} ← `), `${home} keeps a door`);
});

// ── H5 · THE RAIL ───────────────────────────────────────────────────────────

test('H5 THE RAIL — the reads: COMPARE-01 (2026-12-11) — the rail draws NO family read on any page and names none of FAMILY_READS, FamilyReads or data-rail-read; the registry holds NO read (WORTH-01, 2026-12-20 — ONE until then, Net worth under WHAT YOU OWN; INCOME-01, 2026-12-18 — two before that, Income under MONEY IN with it; the rail drew them under each family until COMPARE-01)', () => {
  const expected = navFamilies(TOOL_GATE).flatMap((f) => (FAMILY_READS[f.name] ?? []).length ? [{ family: f.name, links: (FAMILY_READS[f.name] ?? []).map((r) => ({ href: r.href as string, label: r.label })) }] : []);
  assert.deepEqual(expected.map((e) => [e.family, e.links.map((l) => l.href)]).sort(), []); // WORTH-01 (Alex, 2026-12-20): [['WHAT YOU OWN', ['/net-worth']]] until then — the Net worth read left with its page. INCOME-01 (Alex, 2026-12-18): [['MONEY IN', ['/income']], ['WHAT YOU OWN', ['/net-worth']]] before that
  for (const path of [ANSWERS_HOME, '/budget']) { // WORTH-01 (Alex, 2026-12-20): '/net-worth' stood in this list until then — its page is gone. INCOME-01 (Alex, 2026-12-18): '/income' stood in it before that — a redirect to /home now, it draws no rail of its own
    const html = railAt(path);
    // COMPARE-01 (Alex, 2026-12-11): none drawn — until then `readsOn(railAt(path))` equalled the registry's reads, each marked
    // by its own href and as the page on its own.
    assert.deepEqual(readsOn(html), [], `no reads on the rail on ${path}`);
    assert.doesNotMatch(html, /data-rail-reads|data-rail-read/, `no read marker on ${path}`);
    for (const e of expected) for (const l of e.links) assert.doesNotMatch(html, new RegExp(`href="${l.href}"`), `the rail links no ${l.href} on ${path}`);
  }
  // The families still stand on the rail, each with its tools — only the reads under them went.
  const html = railAt(ANSWERS_HOME);
  for (const e of expected) {
    const familyAt = html.indexOf(`data-rail-family="${e.family}"`);
    const readsAt = html.indexOf(`data-rail-reads="${e.family}"`);
    assert.ok(familyAt > -1 && readsAt === -1, `${e.family} stands on the rail with no reads under it (COMPARE-01, 2026-12-11: its reads under it until then)`);
  }
  // COMPARE-01 (Alex, 2026-12-11): the rail no longer imports the registry's reads, reads none and mounts no FamilyReads
  // (one import, one read, one mount per family until then).
  const rail = code(RAIL);
  assert.match(rail, /import \{ COCKPIT_PRIMARY_TOOL \} from '@\/lib\/toolRegistry';/);
  assert.equal(count(rail, 'FAMILY_READS'), 0, 'no read of the registry’s reads');
  assert.equal(count(rail, 'FamilyReads'), 0, 'no FamilyReads');
  assert.doesNotMatch(rail, /'\/income'|'\/net-worth'|Income · a read|Net worth · a read|data-rail-read/, 'no read retyped, no read marker');
});

test('H5 THE RAIL — the panels: Runway under Budget and Trade under Brokerage, in the list the side menu opens, whichever tool is open (FRAME-01, 2026-12-29; on the rail, when that tool was open, until then), from the registry’s links — the cockpit’s own paths in the cockpit’s own labels', () => {
  const launcher = code(LAUNCHER);
  for (const toolName of ['Budget', 'Brokerage'] as const) {
    const links = TOOL_REGISTRY.find((t) => t.name === toolName)?.links ?? assert.fail(`${toolName} has no row`);
    // The link is the panel COCKPIT_PRIMARY_TOOL gives the tool: its cockpit path, in the label the cockpit's own tab wears.
    const keys = Object.entries(COCKPIT_PRIMARY_TOOL).filter(([, name]) => name === toolName).map(([key]) => key);
    assert.equal(keys.length, 1, `${toolName} holds one cockpit panel`);
    const label = new RegExp(`\\{ key: '${keys[0]}',\\s+label: '([^']+)',`).exec(launcher)?.[1] ?? assert.fail(`the cockpit has no ${keys[0]} tab`);
    assert.deepEqual(links, [{ label, href: COCKPIT_PATH[keys[0]] }], `${toolName} links its panel, one spelling`);
    // On the tool's own page, exactly those links are drawn under it. FRAME-01 (2026-12-29): re-pointed — every tool's pages are drawn there, so the one tool's are picked out; 'and no other tool's' until then.
    const row = navToolByName(toolName, TOOL_GATE);
    assert.ok(row.href, `${toolName} has a page`);
    assert.deepEqual(subRowsOn(railAt(row.href as string)).filter(({ tool }) => tool === toolName), [{ tool: toolName, rows: links.map((l) => ({ label: l.label, href: l.href as string })) }], `${toolName} open`);
  }
  assert.deepEqual(TOOL_REGISTRY.find((t) => t.name === 'Budget')?.links, [{ label: 'Runway', href: '/runway' }]);
  assert.deepEqual(TOOL_REGISTRY.find((t) => t.name === 'Brokerage')?.links, [{ label: 'Trade', href: '/trade' }]);
  // On /home neither tool is open, and both panels keep their doors. FRAME-01 (2026-12-29): re-pointed — neither was drawn there until then.
  assert.deepEqual(subRowsOn(railAt(ANSWERS_HOME)).filter(({ tool }) => tool === 'Budget' || tool === 'Brokerage').map(({ tool, rows }) => [tool, rows.map((r) => r.href)]), [['Budget', ['/runway']], ['Brokerage', ['/trade']]], 'on /home as on any page');
});
