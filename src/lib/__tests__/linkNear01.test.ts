/**
 * LINKNEAR-01 (2026-12-08) — THE LINK LIST SHOWS THE POSTINGS NEAREST THE ROW'S DAY, AND SITS WHERE IT CAN BE READ.
 *
 * The links GET kept the window's NEWEST CANDIDATE_LIMIT postings (`orderBy: { date: 'desc' }`, `take`), so a day early
 * in a busy window could be offered only postings weeks after it, and the list never said what it left out. Now the GET
 * reads every offered posting of the window by id and date, keeps the CANDIDATE_LIMIT nearest the item's day — either
 * side, by whole days apart, a tie to the earlier day and then the id (postingAmount.ts nearestPostings) — reads the kept
 * ones again in full, both reads scoped by the caller's userId, and answers them in date order with how many the window
 * held (candidatesInWindow). Every list that shares the picker marks the day with a line and opens at it, says what it
 * left out, and sits at a readable width at the sheet's left edge; the calendar panel's two lists say what they left out.
 * Nothing is scored, nothing matched by amount, nothing pre-selected; a reversed posting is still not offered, and counted.
 *
 * The rule and the words are driven over made-up postings; the route, the hook, the picker and the panel are anchored to
 * their source with comments stripped (TEST-TRUTH-01). Every posting, id, day and count here is made up.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { code, comments, rejoin } from '../sourceText';
import { candidateDayWords, nearestCandidatesWords, nearestPostings, reversedCandidatesWords } from '../calendar/postingAmount';
import { CANDIDATES_REVERSED_MISSING_WORDS, CANDIDATES_WINDOW_MISSING_WORDS } from '@/components/hub/useLineLinks';

const ROUTE = 'src/app/api/calendar/links/route.ts';
const LEAF = 'src/lib/calendar/postingAmount.ts';
const HOOK = 'src/components/hub/useLineLinks.tsx';
const PICKER = 'src/components/workbench/operations/ledger/LinkPicker.tsx';
const PANEL = 'src/components/hub/EventDetailPanel.tsx';
const LAW = 'scripts/assert-tool-registry.ts';

/** The file as it stands, comments and all — rejoin is exact, so its lines are the file's lines. */
const whole = (file: string): string => rejoin(code(file), comments(file));
/** How many lines the file holds, as `wc -l` counts them. */
const lineCount = (file: string): number => whole(file).split('\n').length - 1;
const count = (text: string, needle: string): number => text.split(needle).length - 1;
const bodyOf = (src: string, verb: string): string => {
  const at = src.indexOf(`export async function ${verb}(`);
  assert.notEqual(at, -1, `${verb} exists`);
  const next = src.indexOf('export async function', at + 1);
  return next < 0 ? src.slice(at) : src.slice(at, next);
};
/** Each step found AFTER the one before it — a step missing or out of order fails by name. */
function inOrder(body: string, steps: readonly string[], what: string): void {
  let at = 0;
  for (const step of steps) {
    const i = body.indexOf(step, at);
    assert.notEqual(i, -1, `${what}: ${JSON.stringify(step)} comes after the step before it`);
    at = i + step.length;
  }
}

// ── THE FIXTURE — made up ────────────────────────────────────────────────────

const DAY = '2031-04-15';
const ANCHOR = new Date(`${DAY}T00:00:00Z`);
const on = (iso: string): Date => new Date(`${iso}T00:00:00.000Z`);
const posting = (id: string, day: string, amountCents: number): { id: string; date: Date; amountCents: number } => ({ id, date: on(day), amountCents });
const ids = (rows: readonly { id: string }[]): string[] => rows.map((r) => r.id);

/** Seven made-up postings around the day, newest first — the order the route's offered read hands them over in. */
const AROUND = [
  posting('p-after-35', '2031-05-20', 120_00),
  posting('p-after-15', '2031-04-30', 4_00),
  posting('p-after-2', '2031-04-17', 77_00),
  posting('p-day', DAY, 9_99),
  posting('p-before-3', '2031-04-12', 15_00),
  posting('p-before-14', '2031-04-01', 4_00),
  posting('p-before-41', '2031-03-05', 9_99),
];

// ── THE RULE — nearestPostings ───────────────────────────────────────────────

test('N1 the limit nearest a made-up day, from both sides — not the newest; handed back in date order', () => {
  assert.deepEqual(ids(nearestPostings(AROUND, ANCHOR, 4)), ['p-before-14', 'p-before-3', 'p-day', 'p-after-2'], 'the four nearest — 14 and 3 days before, the day itself, 2 after — in date order');
  assert.notDeepEqual(ids(nearestPostings(AROUND, ANCHOR, 4)), ids(AROUND.slice(0, 4)), 'the newest four would sit 35, 15, 2 and 0 days off — that is the rule this replaces');
  assert.deepEqual(ids(nearestPostings(AROUND, ANCHOR, 1)), ['p-day'], 'a posting on the day itself is the nearest');
  assert.deepEqual(ids(nearestPostings(AROUND, ANCHOR, 2)), ['p-day', 'p-after-2'], 'then the one two days after, before the one three days before');
  assert.deepEqual(ids(nearestPostings(AROUND, ANCHOR, 6)), ['p-before-14', 'p-before-3', 'p-day', 'p-after-2', 'p-after-15', 'p-after-35'], '41 days before is the farthest: it is the one left out');
});

test('N2 a tie in days apart — the earlier day first; one day — by id', () => {
  // Ids chosen so that an id-first tie would pick the LATER day: the day decides before the id does.
  const tie = [posting('a-after-3', '2031-04-18', 1_00), posting('z-before-3', '2031-04-12', 1_00), posting('m-after-9', '2031-04-24', 1_00)];
  assert.deepEqual(ids(nearestPostings(tie, ANCHOR, 1)), ['z-before-3'], 'three days before and three after: the earlier day is kept');
  assert.deepEqual(ids(nearestPostings(tie, ANCHOR, 2)), ['z-before-3', 'a-after-3'], 'both, in date order');
  // Five days off on either side; three of them share a day — the earlier day first, then the id within it.
  const sameDay = [posting('p-c', '2031-04-10', 3_00), posting('p-after-5', '2031-04-20', 3_00), posting('p-a', '2031-04-10', 3_00), posting('p-b', '2031-04-10', 3_00)];
  assert.deepEqual(ids(nearestPostings(sameDay, ANCHOR, 2)), ['p-a', 'p-b'], 'one day: by id');
  assert.deepEqual(ids(nearestPostings(sameDay, ANCHOR, 3)), ['p-a', 'p-b', 'p-c'], 'the whole earlier day before the later day at the same distance');
  assert.deepEqual(ids(nearestPostings(sameDay, ANCHOR, 4)), ['p-a', 'p-b', 'p-c', 'p-after-5']);
});

test('N3 handed back in date order — the day, then the id — whatever order they arrive in; the rows handed in are not touched', () => {
  const shuffled = [posting('p-2', '2031-04-16', 50_00), posting('p-0', '2031-04-02', 50_00), posting('p-3', '2031-04-16', 50_00), posting('p-1', '2031-04-14', 50_00)];
  const before = ids(shuffled);
  assert.deepEqual(ids(nearestPostings(shuffled, ANCHOR, 10)), ['p-0', 'p-1', 'p-2', 'p-3']);
  assert.deepEqual(ids(shuffled), before, 'pure: the input keeps its order');
  const kept = nearestPostings(AROUND, ANCHOR, 5);
  for (let i = 1; i < kept.length; i += 1) assert.ok(kept[i - 1].date.getTime() <= kept[i].date.getTime(), `${kept[i - 1].id} is not after ${kept[i].id}`);
});

test('N4 fewer rows than the limit — all of them; none — none', () => {
  assert.deepEqual(ids(nearestPostings(AROUND.slice(0, 3), ANCHOR, 100)), ['p-after-2', 'p-after-15', 'p-after-35'], 'all three, in date order');
  assert.deepEqual(nearestPostings([], ANCHOR, 100), []);
});

test('N5 never by amount: the same postings with their made-up amounts moved around keep the same nearest; the rule reads the day and the id alone', () => {
  const amounts = AROUND.map((r) => r.amountCents);
  const moved = AROUND.map((r, i) => ({ ...r, amountCents: amounts[(i + 3) % amounts.length] }));
  for (const limit of [1, 2, 3, 4, 5, 6, 7]) assert.deepEqual(ids(nearestPostings(moved, ANCHOR, limit)), ids(nearestPostings(AROUND, ANCHOR, limit)), `limit ${limit}`);
  const leaf = code(LEAF);
  const rule = leaf.slice(leaf.indexOf('export function nearestPostings<'), leaf.indexOf('export const nearestCandidatesWords'));
  assert.match(rule, /export function nearestPostings<T extends \{ id: string; date: Date \}>\(rows: readonly T\[\], anchor: Date, limit: number\): T\[\] \{/);
  assert.doesNotMatch(rule, /amount|ledger_entries|score|confidence|rank/i, 'the day and the id, nothing else');
  assert.match(rule, /const apart = \(r: T\): number => Math\.abs\(dayOf\(r\.date\) - dayOf\(anchor\)\);/, 'whole days apart, either side');
  assert.match(rule, /return \[\.\.\.rows\]\.sort\(\(a, b\) => apart\(a\) - apart\(b\) \|\| byDayThenId\(a, b\)\)\.slice\(0, limit\)\.sort\(byDayThenId\);/, 'nearest first to choose, then date order to hand back');
});

// ── THE WORDS ────────────────────────────────────────────────────────────────

test('W1 the words, word for word — the day by the one date module', () => {
  assert.equal(nearestCandidatesWords(100, 312, '2027-03-05', 45), 'The 100 nearest Mar 5, 2027, of 312 within 45 days.');
  assert.equal(nearestCandidatesWords(7, 9, DAY, 30), 'The 7 nearest Apr 15, 2031, of 9 within 30 days.');
  assert.equal(candidateDayWords('2027-03-05'), 'Mar 5, 2027 · this row’s day');
  assert.equal(candidateDayWords('2031-12-01'), 'Dec 1, 2031 · this row’s day');
  assert.equal(CANDIDATES_WINDOW_MISSING_WORDS, 'The candidates came back without the count of postings in their window — the list is not shown.');
  assert.notEqual(CANDIDATES_WINDOW_MISSING_WORDS, CANDIDATES_REVERSED_MISSING_WORDS, 'its own refusal, beside the reversed count’s');
  assert.equal(reversedCandidatesWords(2), '2 reversed postings in this window are not offered — a reversed posting pays nothing', 'the reversed count’s words stand');
  const leaf = code(LEAF);
  assert.deepEqual([...leaf.matchAll(/^import .*$/gm)].map((m) => m[0]), ["import { dayWords } from '@/lib/experienceWords';"], 'the leaf’s one import: the one date module');
  assert.doesNotMatch(leaf, /@prisma\/client|\bfetch\b|from 'react'|from 'next/, 'still pure');
  assert.match(leaf, /export const nearestCandidatesWords = \(shown: number, inWindow: number, near: string, days: number\): string =>\n\s*`The \$\{shown\} nearest \$\{dayWords\(near\)\}, of \$\{inWindow\} within \$\{days\} days\.`;/);
  assert.match(leaf, /export const candidateDayWords = \(near: string\): string => `\$\{dayWords\(near\)\} · this row’s day`;/);
  assert.match(comments(LEAF), /The candidate\n \* list's nearest rule and its words live here too \(LINKNEAR-01, 2026-12-08/, 'the header says so');
});

// ── THE ROUTE ────────────────────────────────────────────────────────────────

test('R1 the GET: the window’s offered postings by id and date (the same where, date order, no take), how many, the nearest CANDIDATE_LIMIT kept, then the kept read again in full — both reads scoped by the caller’s userId', () => {
  const route = code(ROUTE);
  const get = bodyOf(route, 'GET');
  const offered = get.slice(get.indexOf('const offered = await prisma.journal_entries.findMany({'), get.indexOf('const open = offered.filter(')); // SPLIT-04 (2026-12-09): the open postings are kept before the count (split04.test.ts); `get.indexOf('candidatesInWindow = offered.length;')` until then
  assert.ok(offered.startsWith('const offered = await prisma.journal_entries.findMany({'), 'the offered read is there, before the count');
  assert.match(offered, /where: \{\s*userId: user\.id,\s*date: \{ gte: from, lte: to \},\s*planned_item_links: shares === null \? \{ none: \{\} \} : \{ none: \{ OR: \[\{ share_cents: null \}, \{ target_kind: t\.kind, target_id: t\.id, target_instant: t\.instant \}\] \} \},\s*\.\.\.PAYING_POSTING_WHERE,\s*\},/, 'its where: the caller, the window, not linked — or, asked by a Time row’s list, held by shares on other rows alone — paying'); // SPLIT-04 (2026-12-09): both arms of :174 (split04.test.ts); `planned_item_links: { none: {} },` and 'its where, as before: the caller, the window, not linked, paying' until then
  assert.match(offered, /select: \{ id: true, date: true, \.\.\.LINKED_POSTING_SELECT, planned_item_links: \{ where: \{ user_id: user\.id \}, select: \{ target_kind: true, target_id: true, target_instant: true, share_cents: true \} \} \}, orderBy: \{ date: 'desc' \},\s*\}\);/, 'id and date, its lines and the links it holds — the caller’s — in date order'); // SPLIT-04 (2026-12-09): the posting's lines and its links, for what is left of it (split04.test.ts); `select: { id: true, date: true }, orderBy` and 'id and date, in date order' until then
  assert.doesNotMatch(offered, /\btake\b|\bskip\b|ENTRY_SELECT/, 'no take — every offered posting of the window — and never the full entry'); // SPLIT-04 (2026-12-09): the offered read holds the posting's lines now (LINKED_POSTING_SELECT, split04.test.ts); `|ledger_entries` and 'and nothing but id and date' until then
  assert.match(get, /let candidates: \(ReturnType<typeof asPosting> & \{ shares: HeldShare\[\] \}\)\[\] = \[\]; let candidatesInWindow = 0;/, 'no window, no count: 0'); // SPLIT-04 (2026-12-09): each candidate with its shares (split04.test.ts); `ReturnType<typeof asPosting>[]` until then
  inOrder(get, [
    'const user = await caller();',
    '{ status: 401 }',
    'const offered = await prisma.journal_entries.findMany({',
    'userId: user.id,',
    "orderBy: { date: 'desc' },",
    'const open = offered.filter((o) => openToShare(o, o.planned_item_links)); candidatesInWindow = open.length;', // SPLIT-04 (2026-12-09): the open ones counted — a posting with nothing left is not (split04.test.ts); 'candidatesInWindow = offered.length;' until then
    'const kept = nearestPostings(open, anchor, CANDIDATE_LIMIT);', // SPLIT-04 (2026-12-09): the nearest kept from the open ones (split04.test.ts); 'nearestPostings(offered,' until then
    'const rows = await prisma.journal_entries.findMany({ where: { userId: user.id, id: { in: kept.map((k) => k.id) } }, select: ENTRY_SELECT });',
    'candidates = kept.map((k) => { const e = rows.find((r) => r.id === k.id);',
    'return { ...asPosting(e), shares: heldSharesOf(k.planned_item_links) }; });', // SPLIT-04 (2026-12-09): each candidate with the shares its posting holds (split04.test.ts); 'return asPosting(e); });' until then
    'candidatesReversed = await prisma.journal_entries.count({',
    'where: { userId: user.id, date: { gte: from, lte: to }, planned_item_links: { none: {} }, ...REVERSED_POSTING_WHERE },',
    'candidates,',
    'candidatesReversed, candidatesInWindow,',
    'candidateWindowDays: CANDIDATE_DAYS,',
  ], 'the GET');
  assert.equal(count(get, 'prisma.journal_entries.findMany({'), 3, 'the linked entries, the offered read, the kept read — no other');
  assert.equal(count(get, 'userId: user.id'), 4, 'every journal_entries read and count is the caller’s: the linked entries, the offered read, the kept read, the reversed count');
  assert.match(get, /if \(!e\) throw new Error\(`links GET: the candidate \$\{k\.id\} was in its window and could not be read again`\);/, 'a kept posting the second read cannot find is an error by name — never dropped, never a blank');
  assert.doesNotMatch(get, /\.sort\(|\.reverse\(/, 'the route sorts nothing itself — the candidates are the kept, in nearestPostings’ order');
  assert.match(route, /const CANDIDATE_DAYS = 45;\nconst CANDIDATE_LIMIT = 100;/);
});

test('R2 the link law holds unchanged: no matcher word, date order, nothing ordered by amount; the lines below the candidates have not moved; 314 lines', () => {
  const route = code(ROUTE);
  const law = code(LAW);
  const listed = /for \(const banned of \[([^\]]*)\]\)/.exec(law);
  assert.ok(listed, 'the law names its banned words');
  const banned = [...listed[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(banned, ['confidence', 'matchRationale', 'score', 'probable', 'suggest', 'bestMatch', 'autoMatch'], 'the law’s list, unchanged');
  for (const w of banned) assert.doesNotMatch(route, new RegExp(`\\b${w}`, 'i'), `the route carries no "${w}"`);
  assert.ok(law.includes("if (!/orderBy:\\s*\\{ date: 'desc' \\}/.test(linkRoute)) linkFail("), 'the law still asks for date order');
  assert.ok(law.includes('if (/orderBy[\\s\\S]{0,80}amount/.test(linkRoute)) linkFail('), 'the law still refuses an order by amount');
  assert.match(route, /orderBy:\s*\{ date: 'desc' \}/);
  assert.doesNotMatch(route, /orderBy[\s\S]{0,80}amount/);
  const lines = whole(ROUTE).split('\n');
  assert.equal(lineCount(ROUTE), 323, '323 lines'); // SPLIT-01 (2026-12-08): 323 — the POST's race refusal (two lines) and the DELETE's one row of a shared posting (seven), all below :269; 314, '314 lines', until then
  assert.equal(lines[187], '  return NextResponse.json({', ':188 the answer');
  assert.equal(lines[197], '    candidatesReversed, candidatesInWindow,', ':198 the count joins the reversed count’s line');
  assert.equal(lines[202], 'export async function POST(request: NextRequest) {', ':203 the POST');
  assert.equal(lines[268], '  const link = await prisma.planned_item_links.create({', ':269 the one create, as PipelineDeck.tsx cites it');
  assert.equal(lines[290], 'export async function DELETE(request: NextRequest) {', ':291 the DELETE'); // SPLIT-01 (2026-12-08): the POST's race refusal, two lines below :269, moved it by two — lines[288], ':289 the DELETE', until then
});

// ── THE HOOK ─────────────────────────────────────────────────────────────────

test('H1 the hook: an answer with near and no candidatesInWindow, or no candidateWindowDays, is refused by its words — never read as 0; both hooks hold candidatesWindow and hand it on; nothing above :67 moved', () => {
  const hook = code(HOOK);
  assert.match(hook, /if \(near && typeof data\.candidatesReversed !== 'number'\) return \{ ok: false, words: CANDIDATES_REVERSED_MISSING_WORDS \}; if \(near && \(typeof data\.candidatesInWindow !== 'number' \|\| typeof data\.candidateWindowDays !== 'number'\)\) return \{ ok: false, words: CANDIDATES_WINDOW_MISSING_WORDS \};/, 'refused, as a missing reversed count is');
  assert.match(hook, /candidatesWindow: near \? \{ inWindow: data\.candidatesInWindow, days: data\.candidateWindowDays \} : null \} \};/, 'readLinks hands both on');
  assert.doesNotMatch(hook, /candidatesInWindow \?\?|candidateWindowDays \?\?|inWindow: 0|days: 45/, 'never a number in their place');
  assert.match(hook, /candidatesWindow: \{ inWindow: number; days: number \} \| null \}>> \{/, 'the answer’s shape');
  assert.equal(count(hook, 'const [candidatesWindow, setCandidatesWindow] = useState<{ inWindow: number; days: number } | null>(null);'), 2, 'both hooks hold it');
  assert.equal(count(hook, 'setCandidatesReversed(read.value.candidatesReversed); setCandidatesWindow(read.value.candidatesWindow); }'), 2, 'set where the reversed count is set, in both');
  assert.match(hook, /return \{ byStep, summed, picking, candidates, candidatesReversed, candidatesWindow, refusal, openPicker, closePicker, link, unlink \};/, 'the lines hook hands it');
  assert.match(hook, /return \{ links, summed, candidates, candidatesReversed, candidatesWindow, refusal, busy, openPicker, closePicker, link, unlink, reload \};/, 'the item hook hands it');
  assert.equal(whole(HOOK).split('\n')[182], "export const CANDIDATES_WINDOW_MISSING_WORDS = 'The candidates came back without the count of postings in their window — the list is not shown.';", 'its words at :183, where they stood'); // SPLIT-02 (2026-12-08): postShares is appended below them (split02.test.ts), so no line above moved — `assert.match(hook, /…;\n$/, 'its words at the file’s end')` until then
  const lines = whole(HOOK).split('\n');
  assert.equal(lines[55], "  const res = await fetch('/api/calendar/links', {", ':56 the POST');
  assert.equal(lines[65], "  const res = await fetch(`/api/calendar/links?${unlinkQuery(journalEntryId, item)}`, { method: 'DELETE' });", ':66 the DELETE'); // SPLIT-02 (2026-12-08): the DELETE names its row (linkShares.ts unlinkQuery), changed in place — `?journalEntryId=${encodeURIComponent(journalEntryId)}` until then
  assert.equal(count(hook, 'fetch('), 3, 'no new request');
});

// ── THE PICKER ───────────────────────────────────────────────────────────────

test('P1 the picker: a readable width, held at the sheet’s left edge; the count line only when the window held more than the list shows', () => {
  const p = code(PICKER);
  assert.match(p, /<div className="sticky left-0 max-w-3xl space-y-2 rounded border border-border bg-white p-2 text-xs" data-link-picker=\{/, 'the root');
  assert.match(p, /import \{ candidateDayWords, nearestCandidatesWords, reversedCandidatesWords \} from '@\/lib\/calendar\/postingAmount';/, 'the words are the leaf’s');
  assert.match(p, /\{item\.candidates !== null && item\.candidatesWindow !== null && item\.candidatesWindow\.inWindow > item\.candidates\.length && <p className="text-text-muted" data-link-picker-nearest>\{nearestCandidatesWords\(item\.candidates\.length, item\.candidatesWindow\.inWindow, near, item\.candidatesWindow\.days\)\}<\/p>\}/, 'only when the window held more than the list shows');
  inOrder(p, ['{CANDIDATES_WORDS}</p>', 'data-link-picker-nearest>', 'data-link-picker-loading-candidates>', '<ul className="relative max-h-56 space-y-0.5 overflow-y-auto">'], 'under its heading, above the list');
  assert.equal(count(p, 'data-link-picker-nearest'), 1);
});

test('P2 the picker: the day’s line before the first posting on or after the day, after the last when none is, none with no posting; the list opens at it; the postings keep the route’s order', () => {
  const p = code(PICKER);
  assert.match(p, /const dayAt = item\.candidates\?\.findIndex\(\(c\) => c\.date >= near\);/, 'the first posting on or after the day — searched in the route’s order');
  assert.match(p, /const day = <li ref=\{dayLine\} className="border-t border-brand-purple pt-0\.5 font-mono text-brand-purple" data-link-picker-day>\{candidateDayWords\(near\)\}<\/li>;/, 'the line, its look and its words');
  inOrder(p, [
    '{item.candidates !== null && item.candidates.length > 0 && (',
    '<ul className="relative max-h-56 space-y-0.5 overflow-y-auto">',
    '{item.candidates.map((c, i) => (',
    '<Fragment key={c.journalEntryId}>',
    '{i === dayAt && day}',
    '<li className="flex items-center gap-2" data-link-picker-candidate={c.journalEntryId}>',
    '</Fragment>',
    '))}',
    '{dayAt === -1 && day}',
    '</ul>',
  ], 'before its first posting on or after the day; after the last when none is — and only in a list that holds a posting');
  assert.equal(count(p, '&& day}'), 2, 'drawn in those two places and no other');
  assert.equal(count(p, 'data-link-picker-day'), 1);
  assert.match(p, /const dayLine = useRef<HTMLLIElement>\(null\);/, 'a ref');
  assert.match(p, /useEffect\(\(\) => \{ const line = dayLine\.current; if \(line !== null && line\.parentElement !== null\) line\.parentElement\.scrollTop = line\.offsetTop; \}, \[item\.candidates\]\);/, 'when the candidates arrive the list opens with the line at its top');
  assert.doesNotMatch(p, /\.sort\(|\.toSorted\(|\.reverse\(|nearestPostings/, 'never sorted here, never chosen here');
});

// ── THE PANEL ────────────────────────────────────────────────────────────────

test('E1 the panel: its load refuses an answer without the window’s count or days and keeps them; both lists say what was left out; 599 lines, :211, :239 and :255 as they were', () => {
  const panel = code(PANEL);
  assert.match(panel, /if \(withCandidates && typeof data\.candidatesReversed !== 'number'\) \{ setRefusal\(CANDIDATES_REVERSED_MISSING_WORDS\); return; \} if \(withCandidates && \(typeof data\.candidatesInWindow !== 'number' \|\| typeof data\.candidateWindowDays !== 'number'\)\) \{ setRefusal\(CANDIDATES_WINDOW_MISSING_WORDS\); return; \}/, 'refused, as a missing reversed count is');
  assert.match(panel, /if \(withCandidates\) \{ setCandidates\(data\.candidates \?\? \[\]\); setCandidatesReversed\(data\.candidatesReversed\); setCandidatesWindow\(\{ inWindow: data\.candidatesInWindow, days: data\.candidateWindowDays \}\); \}/, 'kept beside the reversed count');
  assert.match(panel, /const \[candidatesReversed, setCandidatesReversed\] = useState<number \| null>\(null\); const \[candidatesWindow, setCandidatesWindow\] = useState<\{ inWindow: number; days: number \} \| null>\(null\);/);
  assert.doesNotMatch(panel, /candidatesInWindow \?\?|candidateWindowDays \?\?/, 'never a number in their place');
  assert.match(panel, /pick the one that settled this line\.\n\s*<\/p>\{lineLinks\.candidates !== null && lineLinks\.candidatesWindow !== null && lineLinks\.candidatesWindow\.inWindow > lineLinks\.candidates\.length && <p className="text-\[11px\] text-text-muted" data-drill-line-nearest>\{nearestCandidatesWords\(lineLinks\.candidates\.length, lineLinks\.candidatesWindow\.inWindow, row\.startDate\.slice\(0, 10\), lineLinks\.candidatesWindow\.days\)\}<\/p>\}/, 'the line’s list, after its sentence');
  assert.match(panel, /pick the one that settled this\.\n\s*<\/p>\{candidates !== null && candidatesWindow !== null && candidatesWindow\.inWindow > candidates\.length && <p className="mt-1 text-\[11px\] text-text-muted" data-drill-nearest>\{nearestCandidatesWords\(candidates\.length, candidatesWindow\.inWindow, row\.startDate\.slice\(0, 10\), candidatesWindow\.days\)\}<\/p>\}/, 'the event’s list, after its sentence');
  assert.match(panel, /import \{ nearestCandidatesWords, reversedCandidatesWords, reversedLinkedWords \} from '@\/lib\/calendar\/postingAmount';/);
  const lines = whole(PANEL).split('\n');
  assert.equal(lineCount(PANEL), 599, '599 lines');
  assert.equal(lines[210], "      const res = await fetch(`/api/calendar/events?id=${encodeURIComponent(row.id)}`, { method: 'DELETE' });", ':211');
  assert.equal(lines[238], "      const res = await fetch('/api/calendar/links', {", ':239');
  assert.equal(lines[254], "      const res = await fetch(`/api/calendar/links?${unlinkQuery(journalEntryId, target)}`, { method: 'DELETE' });", ':255'); // SPLIT-02 (2026-12-08): the panel's unlink names its row (linkShares.ts unlinkQuery, its target), changed in place — `?journalEntryId=${encodeURIComponent(journalEntryId)}` until then
});
