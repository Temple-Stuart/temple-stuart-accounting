/**
 * SPLIT-04 (2026-12-09) — A CHARGE SPLIT PART-WAY COMES BACK FOR WHAT IS LEFT.
 *
 * The Time sheet's link list asks the links GET for its candidates with shares=1 and is then offered, beside the postings no link
 * holds, a posting held by shares on other rows while they come to less than its whole — never one linked whole, never one this
 * row already holds a share of — each candidate carrying the shares its posting holds (linkShares.ts heldSharesOf, openToShare).
 * Such a candidate is drawn with what is left of it and "split" alone; its box ticks and shuts the rows its shares sit on, says
 * the shares on rows of other days in one line, counts every share in its totals and posts the new rows alone. Bill Pay, the
 * travel ledger's stays and the calendar's panel ask for no shares and are offered what they were.
 *
 * The rules and the words are driven over made-up postings, links and rows; the GET's own lines and readLinks are run from their
 * source over made-up inputs (fetch stubbed, then restored); the box is rendered as it opens (react-dom/server); the picker and
 * the box are anchored to their source with comments stripped (TEST-TRUTH-01). Every charge, row, id, amount and day here is
 * made up: one $35.00 charge, shared $12.00, $3.00 and $15.00, with $5.00 left.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { code, comments, rejoin } from '../sourceText';
import { SHARES_ASK_WORDS, SHARE_KINDS, heldSharesOf, openToShare, type HeldLink, type HeldShare } from '../calendar/linkShares';
import { nearestPostings, type PostingLines } from '../calendar/postingAmount';
import {
  SPLIT_HELD_WORDS, leftToSplitWords, matchCellWords, matchOf, matchSplitWords, splitChargeWords, splitHeldElsewhereWords, splitHeldText, splitLeftCents,
  type SplitRow,
} from '../operations/ledger';
import { CANDIDATES_REVERSED_MISSING_WORDS, CANDIDATES_WINDOW_MISSING_WORDS, CANDIDATE_SHARES_MISSING_WORDS } from '@/components/hub/useLineLinks';
import SplitBox from '@/components/workbench/operations/ledger/SplitBox';

Object.assign(globalThis, { React });

const LEAF = 'src/lib/calendar/linkShares.ts';
const ROUTE = 'src/app/api/calendar/links/route.ts';
const HOOK = 'src/components/hub/useLineLinks.tsx';
const RULES = 'src/lib/operations/ledger.ts';
const PICKER = 'src/components/workbench/operations/ledger/LinkPicker.tsx';
const BOX = 'src/components/workbench/operations/ledger/SplitBox.tsx';
const PANEL = 'src/components/hub/EventDetailPanel.tsx';
/** The picker's other mounts — Bill Pay, the travel ledger's bookings, a stay's costs: no rows handed, so no shares asked. */
const OTHER_MOUNTS = ['src/components/workbench/operations/billpay/BillPaySection.tsx', 'src/components/trips/AllBookings.tsx', 'src/components/trips/StayCosts.tsx'];

/** The file as it stands, comments and all — rejoin is exact, so its lines are the file's lines. */
const whole = (file: string): string => rejoin(code(file), comments(file));
/** How many lines the file holds, as `wc -l` counts them. */
const lineCount = (file: string): number => whole(file).split('\n').length - 1;
const count = (text: string, needle: string): number => text.split(needle).length - 1;
/** Each step found AFTER the one before it — a step missing or out of order fails by name. */
function inOrder(body: string, steps: readonly string[], what: string): void {
  let at = 0;
  for (const step of steps) {
    const i = body.indexOf(step, at);
    assert.notEqual(i, -1, `${what}: ${JSON.stringify(step)} comes after the step before it`);
    at = i + step.length;
  }
}
/** TypeScript source as the JavaScript it runs as — its types dropped, nothing else changed. */
const asScript = (source: string): string => ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;

// ── THE FIXTURE — made up ────────────────────────────────────────────────────

const DAY = '2031-06-10';
const AT = {
  breakfast: '2031-06-10T08:30:00.000Z',
  lunch: '2031-06-10T12:30:00.000Z',
  supper: '2031-06-10T19:00:00.000Z',
  yesterday: '2031-06-09T12:30:00.000Z',
  before: '2031-06-08T12:30:00.000Z',
} as const;

/** A posting's lines as the GET reads them: one debit of `cents` and its credit (postingAmount.ts PostingLines). */
const posting = (cents: number): PostingLines => ({ ledger_entries: [{ entry_type: 'D', amount: BigInt(cents) }, { entry_type: 'C', amount: BigInt(cents) }] });
/** A posting with no debit line — its whole does not read. */
const NO_DEBIT: PostingLines = { ledger_entries: [{ entry_type: 'C', amount: BigInt(3500) }] };
/** A link the posting holds, as the GET reads it (linkShares.ts HeldLink): the row it sits on, and its share — null for a whole link. */
const held = (kind: string, id: string, at: string | null, cents: number | null): HeldLink => ({
  target_kind: kind, target_id: id, target_instant: at === null ? null : new Date(at), share_cents: cents === null ? null : BigInt(cents),
});
const TWELVE = held('routine_line', 'line-made-up-breakfast', AT.breakfast, 1200);
const THREE = held('routine', 'routine-made-up-lunch', AT.lunch, 300);
const FIFTEEN = held('routine_line', 'line-made-up-yesterday', AT.yesterday, 1500);
const FIVE = held('routine_line', 'line-made-up-supper', AT.supper, 500);
const WHOLE = held('routine_line', 'line-made-up-whole', AT.lunch, null);

/** The rows of the made-up day as the box lists them (ledger.ts SplitRow), in the sheet's order. */
const ROWS: readonly SplitRow[] = [
  { key: 'routine_line:line-made-up-breakfast:2031-06-10T08:30:00.000Z', address: { kind: 'routine_line', id: 'line-made-up-breakfast', instant: AT.breakfast }, start: '08:30', words: 'Breakfast · Made Up Bakery', actualCents: 1200, actualText: '12.00' },
  { key: 'routine:routine-made-up-lunch:2031-06-10T12:30:00.000Z', address: { kind: 'routine', id: 'routine-made-up-lunch', instant: AT.lunch }, start: '12:30', words: 'Lunch · —', actualCents: null, actualText: '' },
  { key: 'routine_line:line-made-up-supper:2031-06-10T19:00:00.000Z', address: { kind: 'routine_line', id: 'line-made-up-supper', instant: AT.supper }, start: '19:00', words: 'Supper · Made Up Diner', actualCents: 500, actualText: '5.00' },
];
/** The shares the $35.00 charge holds: two on rows of the day, one on a row of the day before — $30.00, $5.00 left. */
const HELD: readonly HeldShare[] = heldSharesOf([TWELVE, THREE, FIFTEEN]);

/** A pattern for a text taken as it is. */
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ── O · WHAT IS OPEN TO SHARE ────────────────────────────────────────────────

test('O1 openToShare and heldSharesOf: a posting no link holds is open; one held by shares is open while they come to less than its whole; shares on a posting whose whole does not read, and a whole link among the shares, thrown by name', () => {
  const CHARGE = posting(3500);
  assert.equal(openToShare(CHARGE, []), true, 'no link — open');
  assert.equal(openToShare(NO_DEBIT, []), true, 'no link — open, its whole never read');
  assert.equal(openToShare(CHARGE, [TWELVE, THREE]), true, '$15.00 of $35.00 — open');
  assert.equal(openToShare(CHARGE, [TWELVE, THREE, FIFTEEN]), true, '$30.00 of $35.00 — $5.00 left, open');
  assert.equal(openToShare(CHARGE, [TWELVE, THREE, FIFTEEN, FIVE]), false, '$35.00 of $35.00 — nothing left, closed');
  assert.throws(() => openToShare(NO_DEBIT, [TWELVE]), /^Error: openToShare: a posting holding 1 share has no whole that reads — SPLIT-01's trigger shares a posting with one debit line alone$/);
  assert.throws(() => openToShare(NO_DEBIT, [TWELVE, THREE]), /^Error: openToShare: a posting holding 2 shares has no whole that reads/);
  assert.throws(() => openToShare(CHARGE, [TWELVE, WHOLE]), /^Error: heldSharesOf: the link of routine_line line-made-up-whole is whole — the links GET offers no posting linked whole, so a candidate never holds one$/, 'a whole link is never read as a share');

  assert.deepEqual(heldSharesOf([TWELVE, THREE, FIFTEEN]), [
    { kind: 'routine_line', id: 'line-made-up-breakfast', instant: AT.breakfast, cents: 1200 },
    { kind: 'routine', id: 'routine-made-up-lunch', instant: AT.lunch, cents: 300 },
    { kind: 'routine_line', id: 'line-made-up-yesterday', instant: AT.yesterday, cents: 1500 },
  ], 'in the order given, each instant as ISO text, each share in cents');
  assert.deepEqual(heldSharesOf([]), [], 'a posting no link holds: none');
  assert.deepEqual(heldSharesOf([held('routine', 'routine-made-up-noinstant', null, 700)]), [{ kind: 'routine', id: 'routine-made-up-noinstant', instant: null, cents: 700 }], 'no instant: null');
  assert.throws(() => heldSharesOf([TWELVE, WHOLE]), /^Error: heldSharesOf: the link of routine_line line-made-up-whole is whole/);
  assert.equal(SHARES_ASK_WORDS, 'shares=1 asks for a Time row’s candidates near its day — a routine’s occurrence or its line’s.');

  const leaf = code(LEAF);
  assert.equal(count(leaf, 'import '), 2, 'still its two imports');
  assert.doesNotMatch(leaf, /prisma|fetch\(|from 'react'|new Date\(\)|Date\.now/, 'still pure');
  assert.equal(count(comments(LEAF), '· heldSharesOf, openToShare and SHARES_ASK_WORDS (SPLIT-04, 2026-12-09)'), 1, 'one bullet joins the header’s list');
  assert.match(whole(LEAF), /  if \(item\.instant !== null\) q\.set\('instant', item\.instant\);\n  return q\.toString\(\);\n\};\n\n\/\*\*\n \* SPLIT-04 \(Alex, 2026-12-09\): A CHARGE SPLIT PART-WAY COMES BACK FOR WHAT IS LEFT\./, 'after unlinkQuery, its last line until then');
  inOrder(leaf, ['export const unlinkQuery = ', 'export interface HeldShare { readonly kind: string; readonly id: string; readonly instant: string | null; readonly cents: number }', 'export function heldSharesOf(links: readonly HeldLink[]): HeldShare[] {', 'export function openToShare(posting: PostingLines, links: readonly HeldLink[]): boolean {', 'export const SHARES_ASK_WORDS = '], 'the new names in order, after unlinkQuery');
  assert.match(leaf, /const whole = amountCentsOf\(posting\);/, 'the whole read by amountCentsOf, never restated');
  assert.match(leaf, /return shared < whole;/, 'open while the shares come to less than the whole');
  assert.equal(lineCount(LEAF), 180);
});

// ── W · THE WORDS ────────────────────────────────────────────────────────────

test('W1 the words: what is left of a shared candidate; a held share in its box, and the word after it; the shares on rows of other days; a MATCH with no figure says no split after its "—"', () => {
  assert.equal(splitLeftCents(3500, [{ cents: 1200 }, { cents: 300 }, { cents: 1500 }]), 500, '$35.00 less $30.00');
  assert.equal(splitLeftCents(3500, []), 3500);
  assert.equal(leftToSplitWords(500), '· $5.00 left to split');
  assert.equal(leftToSplitWords(splitLeftCents(3500, HELD)), '· $5.00 left to split', 'the made-up charge, held as HELD');
  assert.equal(SPLIT_HELD_WORDS, 'saved');
  assert.equal(splitHeldText(1200), '12.00');
  assert.equal(splitHeldText(300), '3.00', 'as the ACTUAL box holds an amount');
  assert.equal(splitHeldElsewhereWords(1200, 1), '$12.00 already split on 1 row of other days');
  assert.equal(splitHeldElsewhereWords(1500, 2), '$15.00 already split on 2 rows of other days');

  const blind = matchOf([{ amountCents: 1200, reversed: false, shareOfCents: 3500 }, { amountCents: null, reversed: false, shareOfCents: null }]);
  assert.deepEqual(blind, { cents: 1200, postings: 2, unreadable: 1, reversed: 0, splitOf: [3500] }, 'a share beside a posting that does not read');
  assert.equal(matchCellWords(blind), '—', 'the cell has no figure');
  assert.equal(matchSplitWords(blind), null, 'and says no split after it');
  const seen = matchOf([{ amountCents: 1200, reversed: false, shareOfCents: 3500 }]);
  assert.equal(`${matchCellWords(seen)} ${matchSplitWords(seen)}`, '$12 · split of $35', 'a figure: its words as they were');
  assert.equal(matchSplitWords(null), null);

  const lines = whole(RULES).split('\n');
  assert.equal(lineCount(RULES), 4117, '3,982 lines, then the SPLIT-04 words, then HOST-03’s block'); // SHEETGROUPS-01 (2026-12-21): 4,117 — six lines appended at the file's end (the groups' lines: GROUP_STARTS and withGroupLine), no line above them moved; 4,111 until then // HOST-03 (2026-12-18): 4,111 — 73 lines above :3982 that were not there, and HOST-03's block after SPLIT-04's words; 3925, '3,909 lines, then the SPLIT-04 words', until then
  assert.ok(lines[3981].startsWith("export const matchSplitWords = (match: LedgerMatch | null): string | null => (match === null || match.splitOf.length === 0 || readableMatchCents(match) === null ? null : `· split of ${match.splitOf.map((cents) => planDollars(cents)).join(', ')}`);"), ':3982 in place'); // HOST-03 (2026-12-18): :3982 — [3908], ':3909', until then
  assert.match(comments(RULES).split('\n')[3981], /SPLIT-04 \(2026-12-09\): null too when the cell has no figure \(readableMatchCents\) — its words followed a "—" until then$/, 'dated'); // HOST-03 (2026-12-18): [3981] — [3908] until then
  assert.match(comments(RULES).split('\n').slice(3982).join('\n'), /^\/\*\*\n \* SPLIT-04 \(Alex, 2026-12-09\): A CHARGE SPLIT PART-WAY COMES BACK FOR WHAT IS LEFT\./, 'dated, after :3982'); // HOST-03 (2026-12-18): slice(3982) — slice(3909) until then
  inOrder(code(RULES).split('\n').slice(3982).join('\n'), [ // HOST-03 (2026-12-18): slice(3982) — slice(3909) until then
    'export const splitLeftCents = (wholeCents: number, held: readonly { readonly cents: number }[]): number => wholeCents - held.reduce((sum, h) => sum + h.cents, 0);',
    'export const leftToSplitWords = (leftCents: number): string => `· ${formatCents(leftCents)} left to split`;',
    "export const SPLIT_HELD_WORDS = 'saved';",
    'export const splitHeldText = (cents: number): string => csvMoney(cents);',
    "export const splitHeldElsewhereWords = (cents: number, rows: number): string => `${formatCents(cents)} already split on ${rows} row${rows === 1 ? '' : 's'} of other days`;",
  ], 'after :3982, in order');
  assert.equal(lines.slice(0, 3999).filter((l) => /^export /.test(l)).at(-1)?.startsWith('export const splitHeldElsewhereWords = '), true, 'the last export of SPLIT-02’s block'); // HOST-03 (2026-12-18): the last export above :4000 — HOST-03's block (the pick and the write's rule) follows the split's at the file's end; `lines.filter(…)`, 'the last export', until then
});

// ── G · THE GET ──────────────────────────────────────────────────────────────

test('G1 the GET by source: shares read beside near and refused by name unless 1, with near, on a Time row; the where in both arms; the select, this user’s; the open postings counted, then the nearest kept; each candidate with its shares; the reversed count as it was; 323 lines, :269 where it stood', () => {
  const lines = code(ROUTE).split('\n');
  assert.equal(lineCount(ROUTE), 323, '323 lines');
  assert.equal(lines[268], '  const link = await prisma.planned_item_links.create({', ':269 the one create, as PipelineDeck.tsx cites it');
  assert.equal(lines[290], 'export async function DELETE(request: NextRequest) {', ':291 the DELETE');
  assert.equal(lines[66].trimEnd(), "import { stayRowOf } from '@/lib/operations/stay'; import { LINK_CHANGED_WORDS, SHARES_ASK_WORDS, SHARE_KINDS, heldSharesOf, isLinkRace, linkRefusalOf, openToShare, readShareCents, sharedUnlinkWords, type HeldShare } from '@/lib/calendar/linkShares';", ':67 — the names join its import');

  // :145 — the ask, run from its own line
  const ask = lines[144].trimEnd();
  assert.equal(ask, "  const near = q.get('near'); const shares = q.get('shares'); if (shares !== null && (shares !== '1' || !near || !(SHARE_KINDS as readonly string[]).includes(t.kind))) return NextResponse.json({ error: SHARES_ASK_WORDS }, { status: 400 });", ':145 in place');
  const askRun = new Function('q', 't', 'SHARE_KINDS', 'SHARES_ASK_WORDS', 'NextResponse', `${asScript(ask)}\nreturn { near, shares };`);
  const NextResponse = { json: (body: unknown, init: { status: number }) => ({ body, status: init.status }) };
  const asked = (query: string, kind: string): unknown => askRun(new URLSearchParams(query), { kind }, SHARE_KINDS, SHARES_ASK_WORDS, NextResponse);
  assert.deepEqual(asked('near=2031-06-10&shares=1', 'routine_line'), { near: '2031-06-10', shares: '1' }, 'a line’s occurrence asks');
  assert.deepEqual(asked('near=2031-06-10&shares=1', 'routine'), { near: '2031-06-10', shares: '1' }, 'a routine’s occurrence asks');
  assert.deepEqual(asked('near=2031-06-10', 'stay'), { near: '2031-06-10', shares: null }, 'no ask: as before, on any kind');
  assert.deepEqual(asked('', 'travel_expense'), { near: null, shares: null });
  for (const [query, kind, what] of [
    ['near=2031-06-10&shares=0', 'routine_line', 'shares=0'],
    ['near=2031-06-10&shares=true', 'routine_line', 'shares=true'],
    ['near=2031-06-10&shares=', 'routine_line', 'shares empty'],
    ['shares=1', 'routine_line', 'no near'],
    ['near=2031-06-10&shares=1', 'stay', 'a stay'],
    ['near=2031-06-10&shares=1', 'travel_expense', 'a travel expense'],
  ] as const) assert.deepEqual(asked(query, kind), { body: { error: SHARES_ASK_WORDS }, status: 400 }, `${what}: refused by name`);

  // :159 — each candidate typed with its shares
  assert.equal(lines[158].trimEnd(), '  let candidates: (ReturnType<typeof asPosting> & { shares: HeldShare[] })[] = []; let candidatesInWindow = 0;', ':159');

  // :174 — the where, both arms, run from its own line
  const where = lines[173].trimEnd();
  assert.equal(where, '          planned_item_links: shares === null ? { none: {} } : { none: { OR: [{ share_cents: null }, { target_kind: t.kind, target_id: t.id, target_instant: t.instant }] } },', ':174');
  const whereRun = new Function('shares', 't', `return {${where}};`);
  const LUNCH_ROW = { kind: 'routine', id: 'routine-made-up-lunch', instant: new Date(AT.lunch) };
  assert.deepEqual(whereRun(null, LUNCH_ROW), { planned_item_links: { none: {} } }, 'not asked: a posting no link holds, as before');
  assert.deepEqual(whereRun('1', LUNCH_ROW), { planned_item_links: { none: { OR: [{ share_cents: null }, { target_kind: 'routine', target_id: 'routine-made-up-lunch', target_instant: new Date(AT.lunch) }] } } }, 'asked: no link that is whole, none on this row');
  inOrder(lines.slice(166, 178).join('\n'), ['const offered = await prisma.journal_entries.findMany({', 'where: {', 'userId: user.id,', 'date: { gte: from, lte: to },', 'planned_item_links: shares === null', '...PAYING_POSTING_WHERE,', '},'], 'the offered read: this user’s, in the window, paying');

  // :177 — the select: the posting's lines and the links it holds, this user's
  assert.equal(lines[176].trimEnd(), "        select: { id: true, date: true, ...LINKED_POSTING_SELECT, planned_item_links: { where: { user_id: user.id }, select: { target_kind: true, target_id: true, target_instant: true, share_cents: true } } }, orderBy: { date: 'desc' },", ':177');

  // :179 — the open postings, counted, then the nearest kept, run from its own line
  const open = lines[178].trimEnd();
  assert.equal(open, '      const open = offered.filter((o) => openToShare(o, o.planned_item_links)); candidatesInWindow = open.length; const kept = nearestPostings(open, anchor, CANDIDATE_LIMIT);', ':179');
  const openRun = new Function('offered', 'anchor', 'openToShare', 'nearestPostings', 'CANDIDATE_LIMIT', `let candidatesInWindow = 0;\n${open}\nreturn { candidatesInWindow, kept: kept.map((k) => k.id) };`);
  const offered = [
    { id: 'je-made-up-full', date: new Date(AT.lunch), ...posting(3500), planned_item_links: [TWELVE, THREE, FIFTEEN, FIVE] },
    { id: 'je-made-up-part', date: new Date(AT.yesterday), ...posting(3500), planned_item_links: [TWELVE, THREE, FIFTEEN] },
    { id: 'je-made-up-free', date: new Date(AT.before), ...posting(800), planned_item_links: [] },
  ];
  const anchor = new Date(`${DAY}T00:00:00Z`);
  assert.deepEqual(openRun(offered, anchor, openToShare, nearestPostings, 30), { candidatesInWindow: 2, kept: ['je-made-up-free', 'je-made-up-part'] }, 'the charge with nothing left is neither counted nor kept');
  assert.deepEqual(openRun(offered, anchor, openToShare, nearestPostings, 1), { candidatesInWindow: 2, kept: ['je-made-up-part'] }, 'kept from the open ones — the nearest closed one takes no place');

  // :181 — each candidate with the shares its posting holds, run from its own line
  const mapped = lines[180].trimEnd();
  assert.equal(mapped, "      candidates = kept.map((k) => { const e = rows.find((r) => r.id === k.id); if (!e) throw new Error(`links GET: the candidate ${k.id} was in its window and could not be read again`); return { ...asPosting(e), shares: heldSharesOf(k.planned_item_links) }; });", ':181');
  const mapRun = new Function('kept', 'rows', 'asPosting', 'heldSharesOf', `let candidates = [];\n${mapped}\nreturn candidates;`);
  assert.deepEqual(mapRun(offered.slice(1), [{ id: 'je-made-up-part' }, { id: 'je-made-up-free' }], (e: { id: string }) => ({ journalEntryId: e.id }), heldSharesOf), [
    { journalEntryId: 'je-made-up-part', shares: HELD },
    { journalEntryId: 'je-made-up-free', shares: [] },
  ], 'the shares it holds; [] for a posting no link holds');

  // :182–:184 — the reversed count, as it was
  assert.deepEqual(lines.slice(181, 184), [
    '      candidatesReversed = await prisma.journal_entries.count({',
    '        where: { userId: user.id, date: { gte: from, lte: to }, planned_item_links: { none: {} }, ...REVERSED_POSTING_WHERE },',
    '      });',
  ], ':182–:184');
  assert.match(comments(ROUTE).split('\n').slice(171, 173).join('\n'), /SPLIT-04 \(2026-12-09\): a Time row's\n[^\n]*\(shares=1\)[^\n]*`planned_item_links: \{ none: \{\} \}` alone until then\.$/, ':172–:173 say the rule, dated');
});

// ── H · THE HOOK ─────────────────────────────────────────────────────────────

test('H1 the hook: readLinks asks for shares only with near and when asked, and refuses by name an answer whose candidate comes without its shares (fetch stubbed, then restored); the lines hook asks for none; useItemLinks reads with its fourth argument; :56 and :66 where the registry cites them', async () => {
  const lines = whole(HOOK).split('\n');
  assert.equal(lines[55], "  const res = await fetch('/api/calendar/links', {", ':56');
  assert.equal(lines[65], "  const res = await fetch(`/api/calendar/links?${unlinkQuery(journalEntryId, item)}`, { method: 'DELETE' });", ':66');
  assert.ok(lines[43].startsWith('async function readLinks(kind: LinkableKind, id: string, instant: string | null, near: string | undefined, shares: boolean): Promise<Outcome<{ links: LineLink[]; candidates: CandidatePosting[] | null; '), ':44');
  assert.equal(lines[46], "  if (near) q.set('near', near); if (near && shares) q.set('shares', '1');", ':47');
  assert.ok(lines[50].endsWith(' if (near && Array.isArray(data.candidates) && data.candidates.some((c: { shares?: unknown }) => !Array.isArray(c.shares))) return { ok: false, words: CANDIDATE_SHARES_MISSING_WORDS };'), ':51');
  assert.equal(lines[81], "    const read = await readLinks('routine_line', stepId, instant, near, false);", ':82 — the lines hook asks for none');
  assert.equal(lines[137], 'export function useItemLinks(kind: LinkableKind, id: string, instant: string | null, shares: boolean) {', ':138');
  assert.equal(lines[139], '  const [candidates, setCandidates] = useState<CandidatePosting[] | null>(null);', ':140');
  assert.equal(lines[145], '    const read = await readLinks(kind, id, instant, near, shares);', ':146');
  assert.equal(lines[149], '  }, [kind, id, instant, shares]);', ':150');
  const hook = code(HOOK);
  assert.equal(count(hook, 'fetch('), 3, 'three requests — no new one');
  assert.equal(count(hook, 'readLinks('), 3, 'readLinks and its two readers');
  assert.equal(lines[200], '}', ':201 — postShares’ close, the last line until then');
  assert.match(whole(HOOK).split('\n').slice(201).join('\n'), /^\n\/\*\*\n \* SPLIT-04 \(Alex, 2026-12-09\): A CHARGE SPLIT PART-WAY COMES BACK FOR WHAT IS LEFT\./, 'after it, dated');
  inOrder(hook.split('\n').slice(201).join('\n'), [
    'export type CandidatePosting = LinkedPosting & { readonly shares: readonly HeldShare[] };',
    "export const CANDIDATE_SHARES_MISSING_WORDS = 'The candidates came back without the shares they hold — the list is not shown.';",
  ], 'the type and the words');
  assert.equal(CANDIDATE_SHARES_MISSING_WORDS, 'The candidates came back without the shares they hold — the list is not shown.');

  // readLinks, run from its own source over a stubbed fetch
  const start = hook.indexOf('async function readLinks(');
  const source = hook.slice(start, hook.indexOf('\n}\n', start) + 2);
  type Read = (kind: string, id: string, instant: string | null, near: string | undefined, shares: boolean) => Promise<unknown>;
  const readLinks = new Function('CANDIDATES_REVERSED_MISSING_WORDS', 'CANDIDATES_WINDOW_MISSING_WORDS', 'CANDIDATE_SHARES_MISSING_WORDS', `${asScript(source)}\nreturn readLinks;`)(CANDIDATES_REVERSED_MISSING_WORDS, CANDIDATES_WINDOW_MISSING_WORDS, CANDIDATE_SHARES_MISSING_WORDS) as Read;
  const FREE = { journalEntryId: 'je-made-up-free', date: '2031-06-08', description: 'MADE UP KIOSK 0042', amountCents: 800, reversed: false, shares: [] };
  const PART = { journalEntryId: 'je-made-up-part', date: '2031-06-09', description: 'MADE UP CAFE 4417', amountCents: 3500, reversed: false, shares: HELD };
  const WINDOW = { candidatesReversed: 0, candidatesInWindow: 2, candidateWindowDays: 30 };
  const read = { ok: true, value: { links: [], candidates: [FREE, PART], candidatesReversed: 0, candidatesWindow: { inWindow: 2, days: 30 } } };
  const missing = { ok: false, words: CANDIDATE_SHARES_MISSING_WORDS };
  const real = globalThis.fetch;
  const urls: string[] = [];
  const answering = (body: unknown): typeof fetch => (async (input: RequestInfo | URL) => {
    urls.push(String(input));
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
  try {
    globalThis.fetch = answering({ links: [], candidates: [FREE, PART], ...WINDOW });
    assert.deepEqual(await readLinks('routine', 'routine-made-up-lunch', AT.lunch, DAY, true), read, 'each candidate with the shares it holds');
    assert.deepEqual(await readLinks('routine_line', 'line-made-up-supper', AT.supper, DAY, false), read);
    globalThis.fetch = answering({ links: [], candidates: [FREE, { ...PART, shares: undefined }], ...WINDOW });
    assert.deepEqual(await readLinks('routine', 'routine-made-up-lunch', AT.lunch, DAY, true), missing, 'a candidate without its shares: refused by name, never read as none');
    globalThis.fetch = answering({ links: [], candidates: [{ ...FREE, shares: null }], ...WINDOW });
    assert.deepEqual(await readLinks('routine', 'routine-made-up-lunch', AT.lunch, DAY, false), missing, 'shares null: refused, asked or not');
    globalThis.fetch = answering({ links: [] });
    assert.deepEqual(await readLinks('routine', 'routine-made-up-lunch', AT.lunch, undefined, true), { ok: true, value: { links: [], candidates: null, candidatesReversed: null, candidatesWindow: null } }, 'no near: no candidates asked, none read');
  } finally {
    globalThis.fetch = real;
  }
  assert.equal(globalThis.fetch, real, 'the real fetch, restored');
  assert.deepEqual(urls, [
    '/api/calendar/links?kind=routine&id=routine-made-up-lunch&instant=2031-06-10T12%3A30%3A00.000Z&near=2031-06-10&shares=1',
    '/api/calendar/links?kind=routine_line&id=line-made-up-supper&instant=2031-06-10T19%3A00%3A00.000Z&near=2031-06-10',
    '/api/calendar/links?kind=routine&id=routine-made-up-lunch&instant=2031-06-10T12%3A30%3A00.000Z&near=2031-06-10&shares=1',
    '/api/calendar/links?kind=routine&id=routine-made-up-lunch&instant=2031-06-10T12%3A30%3A00.000Z&near=2031-06-10',
    '/api/calendar/links?kind=routine&id=routine-made-up-lunch&instant=2031-06-10T12%3A30%3A00.000Z',
  ], 'shares=1 only with near, and only when asked');
});

// ── P · THE PICKER ───────────────────────────────────────────────────────────

test('P1 the picker by source: the time sheet’s list alone asks for shares; a shared candidate draws its amount, what is left of it and "split" — no "link"; its box handed the shares the charge holds; the other mounts and the panel ask for none', () => {
  const p = code(PICKER);
  assert.match(comments(PICKER), /SPLIT-04 \(Alex, 2026-12-09\): the time sheet's list alone asks for shares/, 'a dated paragraph');
  assert.match(p, /const item = useItemLinks\(kind, id, instant, splitRows !== undefined\);/, 'shares asked only with the day’s rows');
  assert.equal(count(p, 'useItemLinks('), 1);
  assert.match(p, /<span className="font-mono tabular-nums">\{postingAmountWords\(c\.amountCents\)\}<\/span>\n\s*\{c\.shares\.length > 0 && <span className="text-brand-purple" data-link-picker-left=\{c\.journalEntryId\}>\{leftToSplitWords\(splitLeftCents\(sharedWholeOf\(c\), c\.shares\)\)\}<\/span>\}\n\s*\{c\.shares\.length === 0 && <button type="button" className=\{chip\} disabled=\{item\.busy\} onClick=\{async \(\) => \{ if \(await item\.link\(c\.journalEntryId, near\)\) onChanged\(\); \}\} data-link-picker-link=\{c\.journalEntryId\}>\{LINK_WORDS\}<\/button>\}\n\s*\{splitRows !== undefined && c\.amountCents !== null && <button type="button" className=\{splitting === c\.journalEntryId \? splitOpen : chip\}/, 'the amount, then what is left; "link" only on a posting no share holds; "split" as it was');
  assert.match(p, /const sharedWholeOf = \(c: CandidatePosting\): number => \{ if \(c\.amountCents === null\) throw new Error\(`LinkPicker: the shared candidate \$\{c\.journalEntryId\} has no amount that reads — SPLIT-01's trigger shares a posting with one debit line alone`\); return c\.amountCents; \};/, 'a shared candidate’s whole, read or thrown by name');
  assert.match(p, / rows=\{splitRows\} held=\{splitCharge\.shares\}\n/, 'the box handed the shares the charge holds');
  assert.equal(count(p, 'data-link-picker-link='), 1);
  assert.equal(count(p, 'data-link-picker-left='), 1);
  assert.equal(count(p, '<SplitBox '), 1);
  assert.doesNotMatch(p, /\bfetch\s*\(|checked=|\.sort\(|\.toSorted\(|vendor/, 'still no request, no tick, no sort and no vendor');
  for (const f of OTHER_MOUNTS) {
    const other = code(f);
    assert.equal(count(other, '<LinkPicker '), 1, `${f} mounts the picker`);
    assert.doesNotMatch(other, /splitRows|useItemLinks\(|shares/, `${f} hands no rows — no shares asked`);
  }
  assert.doesNotMatch(code(PANEL), /shares/, 'the calendar’s panel asks for none');
});

// ── B · THE BOX ──────────────────────────────────────────────────────────────

test('B1 the box drawn: the rows its shares sit on ticked and shut, holding their share and "saved"; the shares on rows of other days in one line under the rows; the totals over every held share; Save shut until a new row is ticked', () => {
  const draw = (shares: readonly HeldShare[]): string => renderToStaticMarkup(React.createElement(SplitBox, {
    journalEntryId: 'je-made-up-part', amountCents: 3500, charge: splitChargeWords('2031-06-09', 'MADE UP CAFE 4417'), rows: ROWS, held: shares, onSaved: () => undefined, onCancel: () => undefined,
  }));
  const html = draw(HELD);
  const [breakfast, lunch, supper] = ROWS.map((r) => literal(r.key));
  inOrder(html, ROWS.map((r) => `data-split-row="${r.key}"`), 'the rows in the sheet’s order');
  assert.match(html, new RegExp(`<input type="checkbox" aria-label="Breakfast · Made Up Bakery" disabled="" data-split-tick="${breakfast}" checked=""/>`), 'a held row: ticked and shut');
  assert.match(html, new RegExp(`<input type="text" inputMode="decimal" class="[^"]*" disabled="" data-split-share="${breakfast}" value="12.00"/><span class="text-text-muted" data-split-held="${breakfast}">saved</span>`), 'its share box shut, holding its share, then "saved"');
  assert.match(html, new RegExp(`<input type="checkbox" aria-label="Lunch · —" disabled="" data-split-tick="${lunch}" checked=""/>`), 'a routine’s held occurrence too');
  assert.match(html, new RegExp(`disabled="" data-split-share="${lunch}" value="3.00"/><span class="text-text-muted" data-split-held="${lunch}">saved</span>`));
  assert.match(html, new RegExp(`<input type="checkbox" aria-label="Supper · Made Up Diner" data-split-tick="${supper}"/>`), 'a row no share sits on: open, nothing ticked for the person');
  assert.match(html, new RegExp(`placeholder="—" disabled="" data-split-share="${supper}" value=""/></li>`), 'its share box shut and empty, no "saved"');
  assert.equal(count(html, 'checked=""'), 2);
  assert.equal(count(html, 'data-split-held='), 2);
  inOrder(html, ['</ul>', '<p class="text-text-muted" data-split-held-elsewhere="true">$15.00 already split on 1 row of other days</p>', '<p class="text-text-muted" data-split-totals="short">Shares $30.00 of $35.00 · $5.00 left to split</p>'], 'the row of another day in one line under the rows, then the totals over every share');
  assert.match(html, /<button type="button" class="[^"]*" disabled="" data-split-save="true">Save split<\/button>/, 'Save shut: no new row ticked');

  const elsewhere = draw(heldSharesOf([FIFTEEN, held('routine', 'routine-made-up-before', AT.before, 300)]));
  assert.equal(count(elsewhere, 'checked=""'), 0, 'every share on a row of another day: no row of this day ticked');
  inOrder(elsewhere, ['</ul>', 'data-split-held-elsewhere="true">$18.00 already split on 2 rows of other days</p>', 'data-split-totals="short">Shares $18.00 of $35.00 · $17.00 left to split</p>'], 'two rows of other days');

  const none = draw([]);
  assert.doesNotMatch(none, /checked|data-split-held/, 'no share held: as SPLIT-02 drew it');
  assert.match(none, /data-split-totals="short">Shares \$0\.00 of \$35\.00 · \$35\.00 left to split<\/p>/);
});

test('B2 the box by source: handed the shares the charge holds; a held row ticked and shut — never typed, never a new share, never posted again; the totals over every held share, then each new one; Save needs a new row ticked; still no request, no sort, no storage, no word typed', () => {
  const box = code(BOX);
  assert.match(comments(BOX), /SPLIT-04 \(Alex, 2026-12-09\): handed the shares the charge already holds \(`held`\)/, 'dated');
  assert.match(box, /readonly rows: readonly SplitRow\[\];\n\s*readonly held: readonly HeldShare\[\];\n/, 'Props gain held');
  assert.match(box, /export default function SplitBox\(\{ journalEntryId, amountCents, charge, rows, held, onSaved, onCancel \}: Props\)/);
  assert.match(box, /const sitsOn = \(share: HeldShare, row: SplitRow\): boolean => share\.kind === row\.address\.kind && share\.id === row\.address\.id && share\.instant === row\.address\.instant;/, 'a share sits on the row its address names — kind, id and instant, the same text');
  assert.match(box, /const heldOn = \(row: SplitRow\): HeldShare \| undefined => held\.find\(\(share\) => sitsOn\(share, row\)\);/);
  assert.match(box, /const elsewhere = held\.filter\(\(share\) => !rows\.some\(\(row\) => sitsOn\(share, row\)\)\);/);
  assert.match(box, /const ticked = rows\.flatMap\(\(row\) => \{\n\s*const text = typed\.get\(row\.key\);\n\s*return text === undefined \|\| heldOn\(row\) !== undefined \? \[\] : \[\{ row, read: splitShareOf\(text\) \}\];\n\s*\}\);/, 'a held row is never a new share');
  assert.match(box, /const shares = ticked\.flatMap\(\(t\) => \(t\.read\.ok \? \[\{ row: t\.row, cents: t\.read\.cents \}\] : \[\]\)\);/);
  assert.match(box, /const totals = splitTotalsOf\(amountCents, \[\.\.\.held\.map\(\(share\) => share\.cents\), \.\.\.shares\.map\(\(s\) => s\.cents\)\]\);/, 'every held share’s cents, then each new share');
  assert.match(box, /const canSave = ticked\.length > 0 && refused\.length === 0 && totals\.state !== 'over' && !saving;/, 'a new row ticked, and the other three as they were');
  assert.match(box, /const done = await postShares\(journalEntryId, shares\.map\(\(s\) => \(\{ kind: s\.row\.address\.kind, id: s\.row\.address\.id, instant: s\.row\.address\.instant, shareCents: s\.cents \}\)\)\);/, 'the new rows alone, in the rows’ order');
  assert.equal(count(box, 'postShares('), 1);
  assert.match(box, /<input type="checkbox" aria-label=\{row\.words\} checked=\{share !== undefined \|\| text !== undefined\} disabled=\{share !== undefined \|\| saving\} onChange=\{\(e\) => tick\(row, e\.target\.checked\)\} data-split-tick=\{row\.key\} \/>/, 'a held row’s tick: checked and shut');
  assert.match(box, /value=\{share !== undefined \? splitHeldText\(share\.cents\) : text === undefined \? '' : text\} placeholder=\{share === undefined && text === undefined \? BLANK : undefined\} disabled=\{share !== undefined \|\| text === undefined \|\| saving\} onChange=\{\(e\) => setShare\(row, e\.target\.value\)\}/, 'its share box shut, holding its saved share');
  assert.match(box, /\{share !== undefined && <span className="text-text-muted" data-split-held=\{row\.key\}>\{SPLIT_HELD_WORDS\}<\/span>\}/);
  assert.equal(count(box, 'setTyped('), 2, 'typed is set by a tick and a typed share alone — both shut on a held row');
  inOrder(box, ['</ul>', '{elsewhere.length > 0 && <p className="text-text-muted" data-split-held-elsewhere>{splitHeldElsewhereWords(elsewhere.reduce((sum, share) => sum + share.cents, 0), elsewhere.length)}</p>}', 'data-split-totals='], 'the shares on rows of other days under the rows, before the totals');
  assert.doesNotMatch(box, /\bfetch\s*\(|\.sort\(|\.toSorted\(|\.reverse\(|Math\.abs|closest|nearest|\bbest\b|\brank|\bscore|suggest|confidence|defaultChecked|useEffect|localStorage|sessionStorage|document\.cookie/, 'no request of its own; nothing chosen, ranked or stored');
  assert.doesNotMatch(box, />[^<>{}]*[A-Za-z][^<>{}]*<\//, 'no word typed between tags — every word is the rules file’s');
  assert.equal(count(box, 'checked='), 1);
});
