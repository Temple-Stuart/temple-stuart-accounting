/**
 * ADD-01 (Alex, 2026-11-30 — "there should be Personal Expenses, Personal Travel, Business, Business Travel, Trading" · "I don't wanna have to type
 * out a # … the system should take care of that based on what section I choose") — THE CHART'S FIVE SECTIONS: PICK A SECTION, TYPE A NAME, THE
 * NUMBER IS GIVEN; TYPES ADDED ON THE CHART PAGE.
 *
 * PART 1 — the sections' pure rule (src/lib/coa/sections.ts), the add route (POST /api/chart-of-accounts) read as the repo reads its routes, and the
 * three add forms — the Chart of accounts page, the time sheet's CATEGORY, Bookkeeping's new-account form — read as it reads its pages.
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
  FROM_SECTION_WORDS, NOT_JSON_WORDS, addedWords, justTakenWords, nextCode, noNumberLeftWords, notSectionWords, sectionLine, sectionOf, sectionsFor, unreadableCodeWords,
  type Section,
} from '../coa/sections';
import { readChartCode } from '../budget/reportInputs';
import CoaSelect, { ADD_ACCOUNT_WORDS, ADD_NAME_WORDS, ADD_SECTION_WORDS } from '../../components/workbench/operations/routines/CoaSelect';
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
  assert.match(picker, /const addSections = adds === undefined \? null : sectionsFor\(adds\.entityType\)\.filter\(\(s\) => s\.family === 'expense'\);/);
  assert.match(picker, /setSection\(addSections\[0\]\.key\);\n\s*setAdding\(true\);/, 'it opens on the first expense section');
  assert.match(picker, /<select value=\{section\} onChange=\{\(e\) => setSection\(e\.target\.value\)\} onKeyDown=\{addKeys\} aria-label=\{ADD_SECTION_WORDS\} className=\{className\} disabled=\{sending\} data-coa-add-section>\n\s*\{addSections\.map\(\(s\) => <option key=\{s\.key\} value=\{s\.key\}>\{s\.label\}<\/option>\)\}\n\s*<\/select>/);
  assert.match(picker, /\{sectionLine\(adds\.entityType, s\)\}/, 'the line is the picked section’s');
  assert.ok(picker.includes('const added = await adds.add(entityId, section, name.trim());'));
  assert.match(renderToStaticMarkup(React.createElement(CoaSelect, { entityId: 'book-p', value: '', onChange: () => undefined, adds: { entityType: 'personal', add: async () => ({ ok: false as const, words: 'no add in a drawing' }), onAdded: () => undefined } })), /<option value="\+add">\+ add an account<\/option><\/select>$/, 'the add choice still last');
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
