/**
 * ADD-01 (Alex, 2026-11-30 — "there should be Personal Expenses, Personal Travel, Business, Business Travel, Trading" · "I don't wanna have to type
 * out a # … the system should take care of that based on what section I choose") — THE CHART'S FIVE SECTIONS: PICK A SECTION, TYPE A NAME, THE
 * NUMBER IS GIVEN; TYPES ADDED ON THE CHART PAGE.
 *
 * PART 1 — the sections' pure rule (src/lib/coa/sections.ts), the add route (POST /api/chart-of-accounts) read as the repo reads its routes, and the
 * three add forms — the Chart of accounts page, the time sheet's CATEGORY, Bookkeeping's new-account form — read as it reads its pages.
 * PART 2 — the Chart of accounts page's bands (the expense family in the book's sections, an empty one saying so), each account's types under it
 * and "+ add a type", and the pick list's optgroups (CoaSelect.tsx) — through one placement rule (sections.ts standInSections → sectionOf).
 *
 * Made-up accounts and names only: "8810 Ferry Fares", "Island Transport", "Harbor Hostel".
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, { React }); // the pickers are drawn — their JSX reads React as a global under tsx (sheet03.test.ts's way)
import { code } from '../sourceText';
import { FAMILY_RULES, familyOfCode } from '../coa/scheme';
import {
  FROM_SECTION_WORDS, NOT_JSON_WORDS, NO_ACCOUNTS_WORDS, addedWords, justTakenWords, nextCode, noNumberLeftWords, notExpenseSectionWords, notSectionWords, sectionLine, sectionOf, sectionsFor,
  standInSections, unreadableCodeWords, type Section,
} from '../coa/sections';
import { ADD_TYPE_WORDS, nextSubCode, typeAddedWords } from '../coa/subAccounts';
import { deriveAccountString } from '../accountString';
import { readChartCode } from '../budget/reportInputs';
import CoaSelect, { ADD_ACCOUNT_WORDS, ADD_NAME_WORDS, ADD_SECTION_WORDS, readInCodeOrder } from '../../components/workbench/operations/routines/CoaSelect';
import { addExpenseAccount } from '../../components/workbench/operations/ledger/ledgerWrites';

const RULE = 'src/lib/coa/sections.ts';
const ROUTE = 'src/app/api/chart-of-accounts/route.ts';
const PAGE = 'src/components/bookkeeping/COAManagementTable.tsx';
const PICKER = 'src/components/workbench/operations/routines/CoaSelect.tsx';
const WRITERS = 'src/components/workbench/operations/ledger/ledgerWrites.ts';
const SPENDING = 'src/components/dashboard/SpendingTab.tsx';

/** The book types the law is proved over: the three the scheme letters, and two it does not. */
const BOOK_TYPES = ['personal', 'sole_prop', 'trading', 'household', null] as const;
const keyOf = (entityType: string | null, key: string): Section => {
  const s = sectionsFor(entityType).find((x) => x.key === key);
  if (s === undefined) throw new Error(`add01: no section ${key} in a ${entityType} book`);
  return s;
};
const BOOK = (entityType: string) => ({ id: 'book-1', name: 'Harbor Hostel', entityType });

const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
const handler = (src: string, method: string): string => {
  const start = src.indexOf(`export async function ${method}(`);
  if (start < 0) throw new Error(`add01: no ${method} handler`);
  const next = src.indexOf('\nexport ', start + 1);
  return next < 0 ? src.slice(start) : src.slice(start, next);
};
const inOrder = (src: string, parts: readonly string[], what: string): void => {
  let at = 0;
  for (const part of parts) {
    const i = src.indexOf(part, at);
    assert.ok(i >= at, `${what}: "${part}" in order`);
    at = i + part.length;
  }
};

// ── PART 1 · T1 THE LAW · T2 THE LABELS ──────────────────────────────────────

test('P1-T1 the law: every code 1000–9999 of a P, a B, a T and an unlettered book sits in exactly ONE of its sections — no gap, no overlap; each section draws its new numbers from inside what it holds, and holds codes of its own family only', () => {
  for (const type of BOOK_TYPES) {
    const sections = sectionsFor(type);
    for (let n = 1000; n <= 9999; n++) {
      const holding = sections.filter((s) => s.holds.some((r) => n >= r.from && n <= r.to));
      assert.equal(holding.length, 1, `${type}: ${n} sits in ${holding.map((s) => s.key).join(', ') || 'no section'}`);
      assert.equal(sectionOf(type, String(n)).key, holding[0].key);
    }
    for (const s of sections) {
      assert.ok(s.holds.some((r) => s.newFrom.from >= r.from && s.newFrom.to <= r.to), `${type} ${s.key}: newFrom inside what it holds`);
      assert.ok(s.newFrom.from % 10 === 0, `${type} ${s.key}: newFrom starts on a ten`);
      for (const r of s.holds) assert.deepEqual([familyOfCode(String(r.from)), familyOfCode(String(r.to))], [s.family, s.family], `${type} ${s.key}: of its own family`);
    }
  }
  for (const bad of ['0999', '123', '10000', 'B-6450', ' 6450', '']) assert.throws(() => sectionOf('sole_prop', bad), /is not four digits from 1000 to 9999 — a saved code is read before it is placed/, JSON.stringify(bad));
  assert.match(code(RULE), /^import \{ FAMILIES, FAMILY_RULES, letterFor, type EntityLetter, type Family \} from '\.\/scheme';$/m, 'client-safe: the scheme alone');
  assert.doesNotMatch(code(RULE), /prisma|server-only|from 'next\//, 'no prisma, no server-only import');
});

test('P1-T2 the labels are Alex’s words exactly — the families first in FAMILIES order, then each book’s expense sections; each section’s numbers in one line, its book’s letter before each range', () => {
  const families = ['Assets', 'Liabilities', 'Equity', 'Revenue'];
  assert.deepEqual(sectionsFor('personal').map((s) => s.label), [...families, 'Personal Expenses', 'Personal Travel']);
  assert.deepEqual(sectionsFor('sole_prop').map((s) => s.label), [...families, 'Business', 'Business Travel']);
  assert.deepEqual(sectionsFor('trading').map((s) => s.label), [...families, 'Trading']);
  for (const type of ['household', null, undefined]) assert.deepEqual(sectionsFor(type).map((s) => s.label), [...families, 'Expenses'], `${type}: the five families`);
  assert.deepEqual(sectionsFor('sole_prop').map((s) => [s.key, s.family]), [['asset', 'asset'], ['liability', 'liability'], ['equity', 'equity'], ['revenue', 'revenue'], ['business', 'expense'], ['business_travel', 'expense']]);
  assert.deepEqual(sectionsFor('personal').slice(4).map((s) => s.key), ['personal_expenses', 'personal_travel']);
  assert.deepEqual(sectionsFor('trading').slice(4).map((s) => s.key), ['trading']);
  for (const s of sectionsFor('personal').slice(0, 4)) assert.deepEqual([s.label, s.holds, s.newFrom], [FAMILY_RULES[s.family].label, [{ from: FAMILY_RULES[s.family].from, to: FAMILY_RULES[s.family].to }], { from: FAMILY_RULES[s.family].from, to: FAMILY_RULES[s.family].to }]);
  // What each expense section holds, and where its new numbers come from.
  const ranges = (type: string | null, key: string) => { const s = keyOf(type, key); return [s.holds.map((r) => `${r.from}–${r.to}`), `${s.newFrom.from}–${s.newFrom.to}`]; };
  assert.deepEqual(ranges('personal', 'personal_expenses'), [['5000–6999', '8000–8999'], '8000–8999']);
  assert.deepEqual(ranges('personal', 'personal_travel'), [['7000–7999', '9000–9999'], '9000–9999']);
  assert.deepEqual(ranges('sole_prop', 'business'), [['5000–8999'], '6000–8999']);
  assert.deepEqual(ranges('sole_prop', 'business_travel'), [['9000–9999'], '9000–9999']);
  assert.deepEqual(ranges('trading', 'trading'), [['5000–9999'], '6000–9999']);
  assert.deepEqual(ranges(null, 'expense'), [['5000–9999'], '5000–9999']);
  // The section's line — the add forms' line and the chart's band.
  assert.equal(sectionLine('personal', keyOf('personal', 'personal_expenses')), 'Personal Expenses · P-5000–P-6999, P-8000–P-8999');
  assert.equal(sectionLine('personal', keyOf('personal', 'personal_travel')), 'Personal Travel · P-7000–P-7999, P-9000–P-9999');
  assert.equal(sectionLine('sole_prop', keyOf('sole_prop', 'liability')), 'Liabilities · B-2000–B-2999');
  assert.equal(sectionLine('trading', keyOf('trading', 'trading')), 'Trading · T-5000–T-9999');
  assert.equal(sectionLine('household', keyOf('household', 'expense')), 'Expenses · 5000–9999', 'no letter on a book the scheme does not letter');
  assert.equal(sectionLine('personal', keyOf('personal', 'asset')), 'Assets · P-1000–P-1999');
  assert.doesNotMatch(code('src/lib/coa/scheme.ts'), /export function schemeHint/, 'schemeHint is gone — nothing reads it');
});

// ── PART 1 · T3 THE GIVEN NUMBER ─────────────────────────────────────────────

test('P1-T3 nextCode: the lowest ten above the highest code held inside the section’s newFrom — newFrom’s first with none there; a lettered saved code read by the one reader first; retired codes counted (the route reads them all); no gap filled; past the range refused by name', () => {
  const PE = keyOf('personal', 'personal_expenses');
  // After the highest — "8810 Ferry Fares" and "8820 Island Transport" held; codes outside newFrom do not count.
  assert.deepEqual(nextCode(PE, ['5100', '6450', '8810', '8820']), { ok: true, code: '8830' });
  assert.deepEqual(nextCode(PE, ['8805']), { ok: true, code: '8810' }, 'the next ten above, not the next number');
  assert.deepEqual(nextCode(PE, ['8000', '8900']), { ok: true, code: '8910' }, 'no gap is filled');
  // None held there: newFrom's first.
  assert.deepEqual(nextCode(keyOf('sole_prop', 'business_travel'), ['6450', '8810']), { ok: true, code: '9000' });
  assert.deepEqual(nextCode(keyOf('trading', 'trading'), ['5100', '5990']), { ok: true, code: '6000' }, 'Trading holds 5000–5999 but draws from 6000');
  assert.deepEqual(nextCode(keyOf('personal', 'asset'), []), { ok: true, code: '1000' });
  assert.deepEqual(nextCode(keyOf('household', 'expense'), ['5000']), { ok: true, code: '5010' });
  // A lettered saved code is read first — by the one reader of a saved chart code, in its own book.
  const held = ['B-6440', '6100', 'B-5100'].map((saved) => { const read = readChartCode(saved, BOOK('sole_prop')); if (!read.ok) throw new Error(saved); return read.code; });
  assert.deepEqual(held, ['6440', '6100', '5100']);
  assert.deepEqual(nextCode(keyOf('sole_prop', 'business'), held), { ok: true, code: '6450' });
  assert.deepEqual(nextCode(keyOf('sole_prop', 'business'), ['5100']), { ok: true, code: '6000' }, 'B-5100 sits in Business, below its newFrom');
  // A retired code counts — nextCode is handed every code the book holds; the route reads them with no is_archived filter (P1-T4).
  assert.deepEqual(nextCode(PE, ['8810', '8840']), { ok: true, code: '8850' }, '8840 retired: its number is not reused');
  // Past the range: refused by name, nothing reused.
  assert.deepEqual(nextCode(PE, ['8810', '8990']), { ok: false, words: 'Personal Expenses has no number left above 8990 — renumber or retire one first' });
  assert.deepEqual(nextCode(keyOf('personal', 'personal_travel'), ['9995']), { ok: false, words: noNumberLeftWords('Personal Travel', '9995') });
  assert.deepEqual(nextCode(keyOf('trading', 'trading'), ['9999']), { ok: false, words: 'Trading has no number left above 9999 — renumber or retire one first' });
  assert.deepEqual(nextCode(keyOf('personal', 'asset'), ['1985']), { ok: true, code: '1990' });
  // A held code the reader did not read is the caller's error, by name.
  assert.throws(() => nextCode(PE, ['P-8810']), /the held code "P-8810" is not four digits — every saved code is read \(reportInputs\.ts readChartCode\) before it is counted/);
});

// ── PART 1 · T4 THE ROUTE ────────────────────────────────────────────────────

test('P1-T4 the add route: its gates as they stood; a body that is not JSON refused 400 by name (the catch that read it as {} is gone); code, family or accountType refused; the section one of the book’s; every code of the book read, retired too, by the one reader; the number nextCode’s; the account added through addAccount with the section’s family; the collision a 409 by name; the label beside the account', () => {
  const src = code(ROUTE);
  assert.doesNotMatch(src, /\.catch\(\(\) => \(\{\}\)\)/, 'no body is read as {} any more');
  const post = handler(src, 'POST');
  const GATE = ['const userEmail = await getVerifiedEmail();', "return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });", 'const user = await prisma.users.findFirst({', "return NextResponse.json({ error: 'User not found' }, { status: 404 });", "const tabGate = await requireTabAccess(user.id, 'tab:books');", 'if (tabGate) return tabGate;', 'const setup = await requireEntitySetup(user);', 'if (setup) return setup;'];
  inOrder(post, [
    ...GATE,
    'body = await request.json();',
    'if (!(error instanceof SyntaxError)) throw error;',
    'return NextResponse.json({ error: NOT_JSON_WORDS }, { status: 400 });',
    "if (named('code') || named('family') || named('accountType')) {",
    'return NextResponse.json({ error: FROM_SECTION_WORDS }, { status: 400 });',
    "const entityId = sent('entityId');",
    "return NextResponse.json({ error: 'entityId is required', field: 'entityId' }, { status: 400 });",
    'const entity = await prisma.entities.findFirst({',
    'where: { id: entityId, userId: user.id },',
    "return NextResponse.json({ error: 'Entity not found' }, { status: 404 });",
    'const sections = sectionsFor(entity.entity_type);',
    "const sectionKey = sent('section');",
    'const section = sections.find((s) => s.key === sectionKey);',
    'return NextResponse.json({ error: notSectionWords(',
    'const book = toReportEntity(entity);',
    'const saved = await prisma.chart_of_accounts.findMany({ where: { userId: user.id, entity_id: entity.id }, select: { code: true } });',
    'const read = readChartCode(row.code, book);',
    'if (!read.ok) return NextResponse.json({ error: unreadableCodeWords(row.code) }, { status: 409 });',
    'const next = nextCode(section, held);',
    'if (!next.ok) return NextResponse.json({ error: next.words }, { status: 409 });',
    'account = await addAccount(prismaChartDb(prisma, user.id), {',
    'if (!isChartCodeTaken(error)) throw error;',
    'return NextResponse.json({ error: justTakenWords(renderCode(next.code, entity.entity_type)) }, { status: 409 });',
    'section: section.label,',
  ], 'POST');
  assert.match(flat(post), /entity: \{ id: entity\.id, entity_type: entity\.entity_type \}, code: next\.code, name: sent\('name'\), family: section\.family, subType: sent\('subType'\),/, 'the number nextCode gave, the section’s family');
  assert.doesNotMatch(post.slice(post.indexOf('const saved = '), post.indexOf('const held')), /is_archived/, 'every code of the book — retired ones count');
  assert.equal((src.match(/^export async function (\w+)\(/gm) ?? []).length, 2, 'GET and POST, no new handler');
  assert.match(flat(src), /function isChartCodeTaken\(error: unknown\): boolean \{ if \(!\(error instanceof Prisma\.PrismaClientKnownRequestError\) \|\| error\.code !== 'P2002'\) return false; const target = error\.meta\?\.target; const text = Array\.isArray\(target\) \? target\.join\(','\) : typeof target === 'string' \? target : ''; return text\.includes\('entity_id'\) && text\.includes\('code'\); \}/, 'the chart’s unique key alone — any other error is thrown on');
  // The refusals' words, each by name.
  assert.equal(FROM_SECTION_WORDS, 'the number and the family come from the section — send section and name');
  assert.equal(NOT_JSON_WORDS, 'the body is not JSON');
  assert.equal(notSectionWords('personal_travel', sectionsFor('sole_prop')), 'personal_travel is not a section of this book — its sections: asset, liability, equity, revenue, business, business_travel');
  assert.equal(sectionsFor('sole_prop').find((s) => s.key === 'personal_travel'), undefined, 'another book’s section is not this book’s');
  assert.equal(unreadableCodeWords('P-6450'), 'code P-6450 in this book cannot be read — fix it on the chart first');
  assert.equal(readChartCode('P-6450', BOOK('sole_prop')).ok, false, 'a P- code in a B book is one the reader cannot read');
  assert.equal(justTakenWords('P-8830'), 'P-8830 was just taken — add again');
  assert.equal(addedWords('P-8830', 'Ferry Fares', 'Personal Expenses'), 'P-8830 Ferry Fares added to Personal Expenses');
  // addAccount's own rules unchanged: the scheme's code, its family's range, a code free in the chart.
  assert.match(flat(code('src/lib/coa/accounts.ts')), /const family = parseFamily\(input\.family\); const code = parseCode\(input\.code, input\.entity\.entity_type\); assertCodeInFamily\(code, family\); const name = parseName\(input\.name\); const sub = parseSub\(input\.subType\); await assertCodeFree\(db, input\.userId, input\.entity, code\);/);
});

// ── PART 1 · T5 THE THREE FORMS ──────────────────────────────────────────────

type Sent = { readonly url: string; readonly method: string; readonly body: unknown };
async function stubbed<T>(answers: readonly (readonly [number, unknown])[], run: () => Promise<T>): Promise<{ readonly result: T; readonly sent: readonly Sent[] }> {
  const g = globalThis as unknown as { fetch: unknown };
  const real = g.fetch;
  const sent: Sent[] = [];
  const left = [...answers];
  g.fetch = async (url: string, init?: RequestInit) => {
    sent.push({ url, method: init?.method ?? 'GET', body: init?.body === undefined ? null : JSON.parse(String(init.body)) });
    const next = left.shift();
    if (next === undefined) throw new Error(`add01: no answer queued for ${url}`);
    return new Response(JSON.stringify(next[1]), { status: next[0], headers: { 'Content-Type': 'application/json' } });
  };
  try {
    return { result: await run(), sent };
  } finally {
    g.fetch = real;
  }
}

test('P1-T5 the three add forms send { entityId, section, name } and carry no CODE box: the Chart of accounts page (SECTION and NAME, the answer on the form), the time sheet’s CATEGORY (the row’s book’s expense sections), Bookkeeping’s new-account form (BOOK, SECTION, NAME — it sends its book now)', async () => {
  // The time sheet's writer.
  const added = await stubbed([[200, { success: true, account: { id: 'acct-9010', code: '9010', name: 'Island Transport' }, section: 'Personal Travel' }]], () => addExpenseAccount('book-p', 'personal_travel', 'Island Transport'));
  assert.deepEqual(added.result, { ok: true, value: { code: '9010' } });
  assert.deepEqual(added.sent, [{ url: '/api/chart-of-accounts', method: 'POST', body: { entityId: 'book-p', section: 'personal_travel', name: 'Island Transport' } }]);
  assert.match(code(WRITERS), /export async function addExpenseAccount\(entityId: string, section: string, name: string\): Promise<WriteAnswer<\{ readonly code: string \}>> \{\n\s*const answer = await send\('POST', '\/api\/chart-of-accounts', \{ entityId, section, name \}\);/);
  // CATEGORY's add form: SECTION over the row's book's EXPENSE sections, opening on the first, then NAME; no CODE box.
  assert.deepEqual([ADD_ACCOUNT_WORDS, ADD_SECTION_WORDS, ADD_NAME_WORDS], ['+ add an account', 'SECTION', 'NAME']);
  const picker = code(PICKER);
  assert.doesNotMatch(picker, /data-coa-add-code|ADD_CODE_WORDS|setCode\(/, 'no CODE box');
  assert.match(picker, /const addSections = adds === undefined \|\| book === null \|\| book === undefined \? null : sectionsFor\(book\.entity_type\)\.filter\(\(s\) => s\.family === 'expense'\);/); // PART 2: the type is the box's book's (`books`) — adds.entityType until then
  assert.match(picker, /setSection\(addSections\[0\]\.key\);\n\s*setAdding\(true\);/, 'it opens on the first expense section');
  assert.match(picker, /<select value=\{section\} onChange=\{\(e\) => setSection\(e\.target\.value\)\} onKeyDown=\{addKeys\} aria-label=\{ADD_SECTION_WORDS\} className=\{className\} disabled=\{sending\} data-coa-add-section>\n\s*\{addSections\.map\(\(s\) => <option key=\{s\.key\} value=\{s\.key\}>\{s\.label\}<\/option>\)\}\n\s*<\/select>/);
  assert.match(picker, /\{sectionLine\(book\.entity_type, s\)\}/, 'the line is the picked section’s'); // PART 2: the book's type — adds.entityType until then
  assert.ok(picker.includes('const added = await adds.add(entityId, section, name.trim());'));
  assert.match(renderToStaticMarkup(React.createElement(CoaSelect, { entityId: 'book-p', value: '', onChange: () => undefined, books: [{ id: 'book-p', name: 'Personal', entity_type: 'personal' }], adds: { add: async () => ({ ok: false as const, words: 'no add in a drawing' }), onAdded: () => undefined } })), /<option value="\+add">\+ add an account<\/option><\/select>$/, 'the add choice still last');
  // The Chart of accounts page: SECTION and NAME, Sub as before; the family select and the CODE box gone; the answer on the form.
  const page = code(PAGE);
  assert.match(flat(page), /body: JSON\.stringify\(\{ entityId, section: addForm\.section, name: addForm\.name, \.\.\.\(addForm\.subType\.trim\(\) \? \{ subType: addForm\.subType\.trim\(\) \} : \{\}\), \}\),/);
  assert.doesNotMatch(page, /data-code-letter|>Code<\/label>|>Family<\/label>|family: addForm\.family|schemeHint/, 'no family select, no CODE box, no scheme hint');
  assert.match(flat(page), /<select value=\{addForm\.section\} onChange=\{e => setAddForm\(f => \(\{ \.\.\.f, section: e\.target\.value \}\)\)\} className="[^"]*" required data-add-section > \{sections\.map\(s => \( <option key=\{s\.key\} value=\{s\.key\}>\{s\.label\}<\/option> \)\)\} <\/select>/);
  assert.ok(page.includes('setAddDone(addedWords(deriveAccountString({ entityType, code: data.account.code }), data.account.name, data.section));'), 'the answer: the number, the name, the section');
  assert.match(page, /\{addDone && <div className="text-xs text-emerald-700" data-add-done>\{addDone\}<\/div>\}/);
  assert.match(page, /\{addSection !== undefined && <p className="text-\[11px\] text-text-muted font-mono" data-section-line>\{sectionLine\(entityType, addSection\)\}<\/p>\}/);
  assert.match(page, /\{addError && <div className="text-xs text-red-500" role="alert" data-add-error>\{addError\}<\/div>\}/, 'a refusal inline, in the route’s words');
  // Bookkeeping's new-account form: BOOK (GET /api/entities), SECTION (that book's), NAME — its book sent at last.
  const spending = code(SPENDING);
  assert.ok(spending.includes("const res = await fetch('/api/entities');"), 'the books, as the time sheet reads them');
  assert.ok(spending.includes('body: JSON.stringify({ entityId: bookId, section, name })'));
  assert.doesNotMatch(spending, /JSON\.stringify\(\{ code, name, accountType, entityType \}\)|Account Code|setAccountType|setEntityType/, 'its code, type and entity boxes are gone');
  assert.ok(spending.includes("setSection(picked === undefined ? '' : sectionsFor(picked.entity_type).filter((s) => s.family === 'expense')[0].key);"), 'a book picked: its first expense section');
  assert.ok(spending.includes("disabled={book === undefined || section === '' || name.trim() === ''}"), 'nothing sent without a book, a section and a name');
  assert.ok(spending.includes("setBooksError(`the books could not be read — ${err instanceof Error ? err.message : String(err)}`)"), 'the books’ read failing is said, never an empty list');
  // Every mounted POST to the chart route sends a section — the one file that does not is imported nowhere (ChartOfAccountsSection.tsx, reported).
  for (const f of [WRITERS, PAGE, SPENDING]) assert.match(code(f), /section/, f);
  assert.match(code('src/components/dashboard/ChartOfAccountsSection.tsx'), /fetch\('\/api\/chart-of-accounts', \{/, 'the dead form still posts its old body — not touched');
});

// ── PART 2 · THE SECTIONS ON THE CHART PAGE; TYPES; THE PICK LIST ─────────────

/** A personal book's accounts, made up: two in Personal Expenses, one in Personal Travel, one whose saved code carries another book's letter. */
const P_BOOK = { id: 'book-p', name: 'Personal', entity_type: 'personal' } as const;
const P_ACCOUNTS = [
  { code: '9300', name: 'Harbor Hostel' },
  { code: '8820', name: 'Island Transport' },
  { code: 'B-7100', name: 'Island Transport' },
  { code: '8810', name: 'Ferry Fares' },
] as const;

test('P2-T1 the bands: the expense family stands in the book’s expense sections, in order, each band named by its line; a section the book holds no account in says "no accounts yet"; an expense account whose code cannot be placed stands apart, its reason on its row; the other families as before', () => {
  assert.equal(NO_ACCOUNTS_WORDS, 'no accounts yet');
  // The one placement rule: each account by sectionOf over its code read — the sections in order, an unread code apart.
  const stood = standInSections('personal', readInCodeOrder(P_ACCOUNTS, P_BOOK), (r) => r.digits);
  assert.deepEqual(stood.sections.map((g) => [g.section.key, g.accounts.map((r) => r.a.code)]), [['asset', []], ['liability', []], ['equity', []], ['revenue', []], ['personal_expenses', ['8810', '8820']], ['personal_travel', ['9300']]]);
  assert.deepEqual(stood.apart.map((r) => r.a.code), ['B-7100'], 'a P book cannot read a B- code: it stands apart, in no section');
  assert.deepEqual(standInSections('personal', ['8820', '8810'], (c) => c).sections.find((g) => g.section.key === 'personal_expenses')?.accounts, ['8820', '8810'], 'each section keeps the accounts’ own order');
  assert.equal(notExpenseSectionWords('4100', 'Revenue'), 'code 4100 sits in Revenue, not an expense section — fix it on the chart first');
  // The page: the bands from the one rule, over the rows shown and over every account (retired too) for "no accounts yet".
  const page = code(PAGE);
  assert.ok(page.includes('const book = toReportEntity({ id: entityId, name: entityName, entity_type: entityType });'));
  assert.ok(page.includes('const digitsOf = (a: COAAccount): string | null => { const read = readChartCode(a.code, book); return read.ok ? read.code : null; };'), 'each code read by the one reader');
  assert.ok(page.includes('const standShown = standInSections(entityType, displayAccounts.filter(isExpense), digitsOf);'));
  assert.ok(page.includes('const standAll = standInSections(entityType, accounts.filter(isExpense), digitsOf);'), 'a section with no account — retired ones counted');
  assert.match(flat(page), /return rows\.length > 0 \? \[\{ key: family, label: ACCOUNT_TYPE_LABELS\[family\], rows, emptyWords: null \}\] : \[\];/, 'the other families as before');
  assert.match(flat(page), /return g\.accounts\.length > 0 \|\| held === 0 \? \[\{ key: g\.section\.key, label: sectionLine\(entityType, g\.section\), rows: g\.accounts, emptyWords: held === 0 \? NO_ACCOUNTS_WORDS : null \}\] : \[\];/);
  assert.match(flat(page), /const apart = \[\.\.\.standShown\.apart, \.\.\.standShown\.sections\.filter\(\(g\) => g\.section\.family !== 'expense'\)\.flatMap\(\(g\) => g\.accounts\)\];/);
  assert.match(flat(page), /if \(digits === null\) return unreadableCodeWords\(a\.code\); const section = sectionOf\(entityType, digits\); return section\.family === 'expense' \? null : notExpenseSectionWords\(a\.code, section\.label\);/, 'why it stands apart, by name');
  assert.doesNotMatch(page, /const grouped = |ACCOUNT_TYPE_LABELS\[type\]/, 'no family-only grouping, no family header by type');
  // The band's header names it on its first row; an empty section's band says so; a row standing apart says why.
  assert.match(flat(page), /\{isFirst && \( <tr className="bg-bg-row" data-band=\{band\.key\}> <td colSpan=\{4\} className="px-3 py-1\.5"> <span className="[^"]*"> \{band\.label\} <\/span>/);
  assert.match(flat(page), /<tr data-band-empty=\{band\.key\}> <td colSpan=\{4\} className="[^"]*">\{band\.emptyWords\}<\/td> <\/tr>/);
  assert.match(page, /\{note !== null && <div className="text-\[11px\] text-red-500" role="alert" data-account-apart>\{note\}<\/div>\}/);
});

test('P2-T2 each account’s types under it — the type’s code as the time sheet’s COA cell renders it (the book’s letter, the account’s code read, the type’s code; no Location), its name, a retired type marked as a retired account is; the types read through the sub-accounts route as it stands, retired too', () => {
  const page = code(PAGE);
  assert.ok(page.includes("const res = await fetch(`/api/chart-of-accounts/sub-accounts?entity_id=${encodeURIComponent(entityId)}&include_archived=true`);"), 'the route as it stands, every type');
  assert.ok(page.includes('useEffect(() => { fetchAccounts(); fetchAllCoa(); fetchTypes(); }, [fetchAccounts, fetchAllCoa, fetchTypes]);'));
  assert.ok(page.includes('typeCodeOf={(t) => (digits === null ? BLANK : deriveAccountString({ entityType, code: digits, subType: t.code }))}'), 'the COA cell’s own rule');
  assert.ok(page.includes('types={types.filter((t) => t.accountId === account.id)}'), 'each account its own types');
  // The COA cell (ledger.ts segmentsOf) renders through the same function and parts — a type has no stop, so no Location.
  assert.match(code('src/lib/operations/ledger.ts'), /code: deriveAccountString\(\{ entityType, locationCode, code: l\.code, subType: type \}\)/, 'the time sheet’s COA cell');
  assert.equal(deriveAccountString({ entityType: 'personal', code: '8810', subType: '10' }), deriveAccountString({ entityType: 'personal', locationCode: null, code: '8810', subType: '10' }));
  assert.equal(deriveAccountString({ entityType: 'personal', code: '8810', subType: '10' }), 'P-8810-10');
  // The rows: the code, the name, a retired one dimmed and marked — as a retired account's row is.
  assert.match(flat(page), /<Fragment key=\{t\.id\}> <tr className=\{`bg-white\$\{t\.is_archived \? ' opacity-70' : ''\}`\} data-type=\{t\.code\} data-retired=\{t\.is_archived \? 'true' : undefined\}>/); // ONELIST-01 (2026-12-22): the row's key on the Fragment that holds it, its items and its "+ add an item" (onelist01.test.ts O6) — on the <tr> until then
  assert.match(flat(page), /\{t\.name\} \{t\.is_archived && <span className="[^"]*">retired<\/span>\}/);
  assert.match(page, /\{retired && <span className="ml-2 rounded border border-amber-300 bg-amber-50 px-1\.5 py-0\.5 text-\[9px\] font-mono uppercase tracking-wider text-amber-700">retired<\/span>\}/, 'the mark a retired account carries');
  assert.ok(page.indexOf('{types}') > page.indexOf('data-account={account.code} data-retired=') && page.indexOf('{types}') < page.indexOf('{isReclassifying && ('), 'under the account’s own row, before its forms');
});

test('P2-T3 "+ add a type" under each ACTIVE account: a NAME; Enter or the button posts { accountId, name } with no code — the route’s nextSubCode gives it; the answer on the account, a refusal in the route’s words', () => {
  assert.equal(ADD_TYPE_WORDS, '+ add a subcategory'); // ONELIST-01 (2026-12-22): the chart's third level by its name — '+ add a type' until then
  assert.equal(typeAddedWords('Island Transport', 'P-8810', 'Ferry Fares', '10'), 'Island Transport added under P-8810 Ferry Fares as 10');
  assert.deepEqual([nextSubCode([]), nextSubCode(['10']), nextSubCode(['10', '25'])], ['10', '20', '30'], 'no code sent: the next ten');
  const page = code(PAGE);
  assert.match(flat(page), /const res = await fetch\('\/api\/chart-of-accounts\/sub-accounts', \{ method: 'POST', headers: \{ 'Content-Type': 'application\/json' \}, body: JSON\.stringify\(\{ accountId: account\.id, name: typeName \}\), \}\);/, 'no code in the body');
  assert.ok(page.includes("setTypeDone({ id: account.id, words: typeAddedWords(data.subAccount.name, deriveAccountString({ entityType, code: account.code }), account.name, data.subAccount.code) });"));
  assert.ok(page.includes("if (!res.ok) throw new Error(await failureText(res, 'Failed to add the type'));"), 'a refusal: the route’s own words');
  assert.match(page, /\{typeError && <div className="text-xs text-red-500" role="alert" data-type-error>\{typeError\}<\/div>\}/);
  assert.match(page, /\{typeDone && <span className="ml-2 text-\[11px\] text-emerald-700" data-type-done>\{typeDone\}<\/span>\}/);
  assert.match(flat(page), /\{!account\.is_archived && \(isAdding \? \( <tr data-type-form=\{account\.code\}> <td colSpan=\{4\} className="[^"]*"> <form onSubmit=\{\(e\) => \{ e\.preventDefault\(\); onSubmit\(account\); \}\}/, 'active accounts only; Enter or the button submits');
  assert.match(flat(page), /<button type="button" onClick=\{\(\) => onOpen\(account\)\} className="[^"]*" data-add-type> \{ADD_TYPE_WORDS\} <\/button>/);
  // The sub-accounts route as it stands: no code sent → the next ten.
  assert.match(code('src/lib/coa/subAccounts.ts'), /\} else \{\n\s*const next = nextSubCode\(held\.map\(\(s\) => s\.code\)\);/);
});

test('P2-T4 the types’ read failing says so in the page’s own failure line — never an empty list standing in for a failed read', () => {
  const page = code(PAGE);
  inOrder(page, [
    'const fetchTypes = useCallback(async () => {',
    "if (!res.ok) throw new Error(await failureText(res, 'Failed to fetch the types'));",
    "if (!Array.isArray(data?.subAccounts)) throw new Error('the types came back with no list');",
    'setTypes(data.subAccounts);',
    '} catch (err) {',
    'setError(messageOf(err));',
  ], 'fetchTypes');
  assert.doesNotMatch(page, /setTypes\(\[\]\)|subAccounts \|\| \[\]|subAccounts \?\? \[\]/, 'no empty list for a failed read');
  assert.match(flat(page), /Failed to load chart of accounts: \{error\}/, 'the page’s own failure line');
});

test('P2-T5 the pick list: the book’s accounts under their section’s label (an optgroup), in the sections’ order, codes in order inside — through sectionOf; a code that cannot be read after the groups, said by name; the add choice still last; the book’s type from the books the caller holds, a book it does not hold said', () => {
  const ordered = readInCodeOrder(P_ACCOUNTS, P_BOOK);
  assert.deepEqual(ordered.map((r) => [r.a.code, r.digits]), [['8810', '8810'], ['8820', '8820'], ['9300', '9300'], ['B-7100', null]], 'codes in order, read by the one reader; the unread last');
  const picker = code(PICKER);
  assert.ok(picker.includes('const stood = book === null ? null : standInSections(book.entity_type, readInCodeOrder(accounts, book), (r) => r.digits);'));
  assert.match(flat(picker), /\{stood !== null && stood\.sections\.filter\(\(g\) => g\.accounts\.length > 0\)\.map\(\(g\) => \( <optgroup key=\{g\.section\.key\} label=\{g\.section\.label\} data-coa-section=\{g\.section\.key\}> \{g\.accounts\.map\(\(\{ a \}\) => <option key=\{a\.code\} value=\{a\.code\}>\{a\.code\} — \{a\.name\}<\/option>\)\} <\/optgroup> \)\)\}/);
  assert.ok(picker.includes('{stood !== null && stood.apart.map(({ a }) => <option key={a.code} value={a.code}>{a.code} — {a.name} ⚠ {unreadableCodeWords(a.code)}</option>)}'));
  const at = (s: string) => picker.indexOf(s);
  assert.ok(at('<optgroup') < at('stood.apart.map') && at('stood.apart.map') < at('<option value={ADD_VALUE}>{ADD_ACCOUNT_WORDS}</option>'), 'the groups, the unread, then the add choice last');
  assert.doesNotMatch(picker, /\{accounts\.map\(\(a\) =>/, 'no flat list');
  assert.match(picker, /readChartCode\(a\.code, toReportEntity\(book\)\)/, 'the one reader of a saved chart code');
  // The book: the caller's own; one it does not hold is said, never guessed.
  assert.equal(renderToStaticMarkup(React.createElement(CoaSelect, { entityId: 'book-p', value: '', onChange: () => undefined })), '<span role="alert" data-coa-unread="true">the chart could not be read — book not loaded</span>');
  assert.match(renderToStaticMarkup(React.createElement(CoaSelect, { entityId: 'book-p', value: '', onChange: () => undefined, books: [P_BOOK] })), /^<select><option value="" selected="">— None —<\/option><\/select>$/, 'held: the select, its chart still in flight');
  for (const [file, re] of [
    ['src/components/workbench/operations/routines/RoutineEditForm.tsx', /<CoaSelect\n\s*entityId=\{form\.entity_id\}\n\s*books=\{entities\}/],
    ['src/components/workbench/operations/routines/RoutineStepList.tsx', /<CoaSelect\n\s*entityId=\{routine\.entity_id\}\n\s*books=\{entities\}/],
    ['src/components/workbench/operations/ledger/ColumnBox.tsx', /<CoaSelect entityId=\{entityId\} value=\{value\} onChange=\{onChange\} className=\{box\} books=\{books\} adds=/],
  ] as const) assert.match(code(file), re, file);
  assert.equal((code('src/components/workbench/operations/routines/RoutineCreateForm.tsx').match(/entityId=\{createForm\.entity_id\}\n\s*books=\{entities\}/g) ?? []).length, 2, 'both of the create form’s pickers');
});
