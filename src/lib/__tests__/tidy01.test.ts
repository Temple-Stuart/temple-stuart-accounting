/**
 * TIDY-01 (Alex, 2026-11-29 — "we need to make COA bigger, then at some point remove some of the obsolete fields") — AN ACCOUNT'S PLANS MOVE TO
 * ANOTHER ACCOUNT, THEN IT RETIRES; THE LOOSE ENDS.
 *
 * PART 1 — the move's pure rule (src/lib/coa/movePlans.ts), the chart-of-accounts [id] PATCH read as the repo reads its routes, and the Chart of
 * accounts page's "move plans" read as the repo reads its pages.
 * PART 2 — the loose ends: the first day a plan still has (removeDays.ts isPlanFirstDay — the sheet, the split and the ✕ on one reading);
 * FREQUENCY's box on a day of a repeating plan (ledger.ts frequencyPickOfRule); the line under TOTAL naming a booking with no night in the period
 * (ledger.ts totalBudgetOf); the plans comparison's label (offer/plans.ts); Expenses' frequency words (work.ts, RoutineStepList.tsx).
 *
 * Made-up accounts and rows only: "8810 Ferry Fares" and "8820 Island Transport", two expense accounts of one personal book; "Morning Swim", a
 * weekly plan (Mon, Wed and Fri at 07:00, from Monday 2027-03-01) and "Harbor Hostel", a booking, in a zone that is UTC the year round.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { code } from '../sourceText';
import {
  ARCHIVED_WORDS, MOVE_BODY_WORDS, RETIRE_PLANS_WORDS, SAME_ACCOUNT_WORDS, moveRefusedWords, movePlansTarget, movedPlansWords, noActiveAccountWords, noPlansWords, otherFamilyWords, plansNaming, plansWhere,
  readMoveBody, type MoveAccount,
} from '../coa/movePlans';
import { planMoney, type PlanBook } from '../operations/planMoney';
import { buildBookingBudgetLines, buildRoutineBudgetLines, type RoutinePlanInput } from '../budget/days';
import { buildRoutineOpenLines } from '../budget/openLines';
import type { RoutineWords } from '../budget/planLines';
import {
  BOOKINGS_FILTERED_WORDS, WHOLE_PLAN_QUESTION, boxTextOf, bookingSharesOf, bookingsLineWords, dayCellAsk, frequencyPickOf, frequencyPickOfRule, frequencyPickRule, frequencyRuleOf, isPlanFirstDayOf,
  ledgerOf, nightlessBookingWords, nightsOutside, planMinutesOf, routineClocksOf, routineSchedulesOf, rowDeleteOf, totalBudgetOf, type LedgerEditingPlan, type LedgerSheetRow,
} from '../operations/ledger';
import { WHOLE_PLAN_WORDS, isPlanFirstDay, removeDays } from '../operations/removeDays';
import { SPLIT_FIRST_DAY_WORDS, splitDays } from '../operations/splitDays';
import { cadenceWords, frequencyWords, isOnceRRule } from '../operations/rruleHelpers';
import { routineCadenceOf, routineRowsOf } from '../operations/work';
import { CAPABILITY_GROUPS } from '../offer/plans';
import type { Routine } from '@/components/workbench/operations/routines/types';

const ROUTE = 'src/app/api/chart-of-accounts/[id]/route.ts';
const RULE = 'src/lib/coa/movePlans.ts';
const PAGE = 'src/components/bookkeeping/COAManagementTable.tsx';

// ── THE FIXTURE ──────────────────────────────────────────────────────────────

const FERRY: MoveAccount & { readonly entity_id: string } = { id: 'acct-ferry', code: '8810', name: 'Ferry Fares', account_type: 'expense', entity_id: 'P' };
const ISLAND: MoveAccount = { id: 'acct-island', code: '8820', name: 'Island Transport', account_type: 'expense' };

// ── PART 1 · T1 THE BODY · T2 THE TARGET ─────────────────────────────────────

test('P1-T1 the [id] PATCH’s body, read by the one rule: { archived } alone, as it always was (a boolean, else its old words on field archived), or { movePlansTo } alone (a code, trimmed, not blank) — anything else refused in Alex’s words', () => {
  assert.equal(MOVE_BODY_WORDS, 'send archived, or movePlansTo — one, alone');
  assert.equal(ARCHIVED_WORDS, 'archived must be true or false');
  assert.deepEqual([readMoveBody({ archived: true }), readMoveBody({ archived: false })], [{ ok: true, body: { kind: 'archived', archived: true } }, { ok: true, body: { kind: 'archived', archived: false } }]);
  assert.deepEqual(readMoveBody({ archived: 'yes' }), { ok: false, words: ARCHIVED_WORDS, field: 'archived' });
  assert.deepEqual([readMoveBody({ movePlansTo: '8820' }), readMoveBody({ movePlansTo: ' 8820 ' })], [{ ok: true, body: { kind: 'move', code: '8820' } }, { ok: true, body: { kind: 'move', code: '8820' } }]);
  const refused = { ok: false, words: MOVE_BODY_WORDS, field: null };
  for (const raw of [undefined, null, 'archived', ['archived'], {}, { archived: true, movePlansTo: '8820' }, { archived: true, extra: 1 }, { movePlansTo: '' }, { movePlansTo: '   ' }, { movePlansTo: 8820 }, { movePlans: '8820' }, { moveTo: '8820' }]) {
    assert.deepEqual(readMoveBody(raw), refused, JSON.stringify(raw));
  }
});

test('P1-T2 the move’s target, decided by the pure rule over the book’s ACTIVE accounts: not the account itself, an active account of the book, of its own family — each refusal in Alex’s words, in that order', () => {
  assert.equal(SAME_ACCOUNT_WORDS, 'a plan moves to another account');
  assert.equal(noActiveAccountWords('8820'), 'no active account 8820 in this book');
  assert.equal(otherFamilyWords('8820', 'revenue', 'expense'), '8820 is revenue — a plan moves to an account of its own family, expense');
  assert.deepEqual(movePlansTarget(FERRY, '8820', [FERRY, ISLAND]), { ok: true, target: ISLAND });
  assert.deepEqual(movePlansTarget(FERRY, '8810', [FERRY, ISLAND]), { ok: false, words: SAME_ACCOUNT_WORDS }, 'its own code');
  assert.deepEqual(movePlansTarget(FERRY, '8820', [FERRY]), { ok: false, words: noActiveAccountWords('8820') }, 'retired, or of another book — not among the book’s active accounts');
  assert.deepEqual(movePlansTarget(FERRY, '8820', [FERRY, { ...ISLAND, account_type: 'revenue' }]), { ok: false, words: otherFamilyWords('8820', 'revenue', 'expense') });
  assert.deepEqual(movePlansTarget(FERRY, '8810', []), { ok: false, words: SAME_ACCOUNT_WORDS }, 'its own code first, whatever the book holds');
  // Pure — no database, no request, no clock.
  assert.doesNotMatch(code(RULE), /prisma|next\/server|fetch\(|Date\.now|new Date\(/);
});

// ── PART 1 · T3 THE ROWS THE MOVE WRITES AND THE RETIRE COUNTS ───────────────

test('P1-T3 the rows that name an account — the caller’s, in its book, on its code — one filter for the move’s reads and the retire’s count: another book’s, another code’s and another user’s rows are never among them; plans and one-offs count routines once; after the move none name the old code', () => {
  assert.deepEqual(plansWhere('me', FERRY), { user_id: 'me', entity_id: 'P', coa_code: '8810' });
  type Row = { readonly id: string; readonly routine_id: string; readonly user_id: string; readonly entity_id: string; readonly coa_code: string | null };
  const ROUTINES: readonly Row[] = [
    { id: 'swim', routine_id: 'swim', user_id: 'me', entity_id: 'P', coa_code: '8810' }, // on the code, in the book
    { id: 'hostel', routine_id: 'hostel', user_id: 'me', entity_id: 'P', coa_code: null }, // its money on its lines
    { id: 'other-book', routine_id: 'other-book', user_id: 'me', entity_id: 'B', coa_code: '8810' },
    { id: 'other-code', routine_id: 'other-code', user_id: 'me', entity_id: 'P', coa_code: '8820' },
    { id: 'other-user', routine_id: 'other-user', user_id: 'someone', entity_id: 'P', coa_code: '8810' },
  ];
  const LINES: readonly Row[] = [
    { id: 'swim-line', routine_id: 'swim', user_id: 'me', entity_id: 'P', coa_code: '8810' },
    { id: 'hostel-line', routine_id: 'hostel', user_id: 'me', entity_id: 'P', coa_code: '8810' },
    { id: 'hostel-linen', routine_id: 'hostel', user_id: 'me', entity_id: 'P', coa_code: '8810' },
    { id: 'other-book-line', routine_id: 'other-book', user_id: 'me', entity_id: 'B', coa_code: '8810' },
    { id: 'other-user-line', routine_id: 'other-user', user_id: 'someone', entity_id: 'P', coa_code: '8810' },
  ];
  const named = (rows: readonly Row[], where: ReturnType<typeof plansWhere>) => rows.filter((r) => r.user_id === where.user_id && r.entity_id === where.entity_id && r.coa_code === where.coa_code);
  const where = plansWhere('me', FERRY);
  assert.deepEqual([named(ROUTINES, where).map((r) => r.id), named(LINES, where).map((r) => r.id)], [['swim'], ['swim-line', 'hostel-line', 'hostel-linen']]);
  assert.equal(plansNaming(named(ROUTINES, where), named(LINES, where)), 2, 'Morning Swim (its own code and its line) and Harbor Hostel (two lines): two plans and one-offs');
  assert.equal(RETIRE_PLANS_WORDS(2, '8810', 'Ferry Fares'), '2 plans and one-offs on the time sheet use 8810 Ferry Fares — move them to another account first');
  // The move writes the target's code on exactly those rows; then nothing in the book names the old code — the retire goes through — and the rest stand.
  const move = (rows: readonly Row[]) => rows.map((r) => (named([r], where).length === 1 ? { ...r, coa_code: ISLAND.code } : r));
  const [routinesAfter, linesAfter] = [move(ROUTINES), move(LINES)];
  assert.equal(plansNaming(named(routinesAfter, where), named(linesAfter, where)), 0);
  assert.deepEqual(routinesAfter.filter((r, i) => r !== ROUTINES[i]).map((r) => r.id), ['swim']);
  assert.deepEqual(linesAfter.filter((r, i) => r !== LINES[i]).map((r) => r.id), ['swim-line', 'hostel-line', 'hostel-linen']);
  assert.deepEqual(routinesAfter.slice(2), ROUTINES.slice(2), 'another book’s, another code’s and another user’s untouched');
  assert.equal(movedPlansWords(2, FERRY, ISLAND), '2 plans and one-offs moved from 8810 Ferry Fares to 8820 Island Transport');
  assert.equal(noPlansWords('8810'), 'no plan or one-off uses 8810');
});

// ── PART 1 · T4 THE ROUTE, READ AS TEXT ──────────────────────────────────────

test('P1-T4 the [id] PATCH, read as text: its gates as they stood (the verified email, the user, tab:books), the body by the one rule, the account by id AND user (else 404); the move — the target over the book’s active accounts, refused 400 by name; ONE transaction reading the routines and lines by the one filter and writing each one’s coa_code to the target’s, by id, nothing else; none to move an answer, nothing written; audited after the commit, every row before → after; the retire refused 409 while plans name the code; restore unchanged', () => {
  const r = code(ROUTE);
  const patch = r.slice(r.indexOf('export async function PATCH('));
  const order = [
    'const userEmail = await getVerifiedEmail();',
    "const tabGate = await requireTabAccess(user.id, 'tab:books');",
    'const read = readMoveBody(body);',
    'const existing = await ownedAccount(user.id, id);',
    "if (read.body.kind === 'move') {",
    'const picked = movePlansTarget(existing, read.body.code, active);',
    'const book = await loadPlanBook(prisma, user.id, existing.entity_id);',
    'const moved = await prisma.$transaction(async (tx) => {',
    "return NextResponse.json({ error: moveRefusedWords(moved.refused), field: 'movePlansTo' }, { status: 400 });",
    'const plans = plansNaming(moved.routines, moved.lines);',
    'await writeAuditLog({',
    'if (read.body.archived && !existing.is_archived) {',
    'const updated = await retireAccount(prismaChartDb(prisma, user.id), existing, read.body.archived);',
  ].map((line) => patch.indexOf(line));
  assert.ok(order.every((i) => i > -1), JSON.stringify(order));
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'in that order');
  assert.ok(patch.includes("if (!read.ok) {\n      return NextResponse.json({ error: read.words, ...(read.field === null ? {} : { field: read.field }) }, { status: 400 });"));
  assert.ok(r.includes('where: { id, userId },'), 'ownedAccount — the account by id AND user');
  assert.ok(patch.includes("where: { userId: user.id, entity_id: existing.entity_id, is_archived: false },"), 'the book’s active accounts');
  assert.ok(patch.includes("return NextResponse.json({ error: picked.words, field: 'movePlansTo' }, { status: 400 });"));
  // The one transaction: the two reads by the one filter, then each row by id — coa_code alone.
  const tx = patch.slice(patch.indexOf('const moved = await prisma.$transaction(async (tx) => {'), patch.indexOf('const plans = plansNaming('));
  assert.ok(patch.includes('const where = plansWhere(user.id, existing);'));
  assert.ok(tx.includes('await tx.operations_routines.findMany({ where, select: { id: true, name: true, budget_amount: true, coa_code: true } });'));
  assert.ok(tx.includes('await tx.operations_routine_steps.findMany({ where, select: { id: true, routine_id: true, activity: true, budget_amount: true, coa_code: true } });'));
  // Alex (2026-11-30): every row through the money rule — its own amount with the target account, against the account's book — before any write.
  assert.ok(tx.includes("planMoney({ amount: r.budget_amount === null ? null : r.budget_amount.toString(), account: target.code }, book, 'routine', fields)"));
  assert.ok(tx.includes("planMoney({ amount: l.budget_amount === null ? null : l.budget_amount.toString(), account: target.code }, book, 'line', fields)"));
  assert.ok(patch.includes("const fields = { amount: 'budget_amount', account: 'coa_code' } as const;"));
  const refusedAt = tx.indexOf('if (refused.length > 0) return { ok: false as const, refused };');
  assert.ok(refusedAt > -1 && refusedAt < tx.indexOf('.update('), 'any refusal returns before the first write — nothing written');
  assert.ok(tx.includes("...routineMoney.flatMap((m) => ('error' in m.checked ? [{ name: m.row.name, words: m.checked.error.message }] : [])),") && tx.includes("...lineMoney.flatMap((m) => ('error' in m.checked ? [{ name: m.row.activity, words: m.checked.error.message }] : [])),"), 'each refused row by its name — a routine’s name, a line’s activity');
  assert.deepEqual(tx.match(/tx\.\w+\.(update|updateMany|create|createMany|upsert|delete|deleteMany)\(\{[^}]*\}, data: \{[^}]*\}/g), [
    'tx.operations_routines.update({ where: { id: r.id, user_id: user.id }, data: { coa_code: money.coaCode }',
    'tx.operations_routine_steps.update({ where: { id: l.id, user_id: user.id }, data: { coa_code: money.coaCode }',
  ], 'two writes, each by id and the caller (the ownership law, SEC-02), coa_code alone — the rule’s answer');
  assert.ok(patch.includes("if (!book) {\n        return NextResponse.json({ error: 'Account not found' }, { status: 404 });"), 'a book that is not the caller’s: the defensive 404');
  assert.doesNotMatch(r, /journal_entries|ledger_entries|transactions\.|planned_item_|stop_records|\$executeRaw|\$queryRaw/, 'no posting, journal line, transaction or other table');
  // None to move: an answer, before any audit. The audit: after the commit, the account, the target and every row before → after.
  assert.ok(patch.indexOf("return NextResponse.json({ success: true, moved: { plans: 0, lines: 0 }, words: noPlansWords(existing.code) });") < patch.indexOf('await writeAuditLog({'));
  assert.ok(patch.includes("action: { type: 'operations_routine_updated', description: words },"));
  assert.ok(patch.includes("target: { table: 'chart_of_accounts', id: existing.id },"));
  assert.ok(patch.includes('metadata: { account: { id: existing.id, code: existing.code, name: existing.name }, target: { id: target.id, code: target.code, name: target.name }, routines: moved.routines, lines: moved.lines },'));
  assert.ok(tx.includes('routineRows.push({ id: r.id, before: r.coa_code, after: after.coa_code });') && tx.includes('lineRows.push({ id: l.id, routine_id: l.routine_id, before: l.coa_code, after: after.coa_code });'));
  assert.ok(patch.includes('return NextResponse.json({ success: true, moved: { plans, lines: moved.lines.length }, words });'));
  // The retire: refused while the one filter finds a plan or line; then retireAccount as it stood; restore never counted.
  const retire = patch.slice(patch.indexOf('if (read.body.archived && !existing.is_archived) {'), patch.indexOf('const updated = await retireAccount('));
  assert.ok(retire.includes('const where = plansWhere(user.id, existing);'));
  assert.ok(retire.includes("prisma.operations_routines.findMany({ where, select: { id: true } }),") && retire.includes("prisma.operations_routine_steps.findMany({ where, select: { routine_id: true } }),"));
  assert.ok(retire.includes('return NextResponse.json({ error: RETIRE_PLANS_WORDS(naming, existing.code, existing.name) }, { status: 409 });'));
  assert.match(code('src/lib/coa/accounts.ts'), /export async function retireAccount\(db: ChartDb, account: ChartAccountRow, retired: boolean\): Promise<ChartAccountRow> \{\n\s*if \(account\.is_archived === retired\) return account;\n\s*return db\.update\(account\.id, \{ is_archived: retired \}\);\n\}/, 'retireAccount unchanged — the flag alone');
});

// ── PART 1 · T5 THE PAGE, READ AS TEXT ───────────────────────────────────────

test('P1-T5 the Chart of accounts page: each ACTIVE account has "Move plans" beside reclassify and retire — one picker of the book’s other active accounts of its own family (the categorization list the page already reads) and "Move"; the answer’s words on the row; a refusal in the route’s words, inline; a retire refused says the route’s words inline, as every failure there does', () => {
  const p = code(PAGE);
  assert.ok(p.includes("moveTargets={allCoaOptions.filter((a) => a.accountType === account.accountType && a.id !== account.id && !a.is_archived)}"), 'own family, not itself, active');
  assert.ok(p.includes("const res = await fetch(`/api/chart-of-accounts?entity_id=${encodeURIComponent(entityId)}`);"), 'the categorization list, active accounts only');
  assert.match(p, /const res = await fetch\(`\/api\/chart-of-accounts\/\$\{account\.id\}`, \{\n\s*method: 'PATCH',\n\s*headers: \{ 'Content-Type': 'application\/json' \},\n\s*body: JSON\.stringify\(\{ movePlansTo: moveTo \}\),\n\s*\}\);/, 'the [id] PATCH, { movePlansTo } alone');
  assert.ok(p.includes("if (!res.ok) throw new Error(await failureText(res, 'Failed to move the plans'));"), 'a refusal in the route’s own words');
  assert.ok(p.includes("if (typeof data?.words !== 'string') throw new Error('the move came back without its words');"));
  // On an active row only, between Reclassify and Retire.
  const row = p.slice(p.indexOf('function GroupedRow('));
  const retiredBranch = row.slice(row.indexOf(') : retired ? ('), row.indexOf(') : (\n            <div className="flex items-center justify-end gap-1.5">\n              <button\n                onClick={() => onStartEdit(account)}'));
  assert.doesNotMatch(retiredBranch, /onOpenMove/, 'a retired account has no move');
  const activeActions = row.slice(row.indexOf('onClick={() => onStartEdit(account)}'));
  const at = ['onClick={() => onOpenReclass(account)}', 'onClick={() => onOpenMove(account)}', 'onClick={() => onRetire(account.id)}'].map((s) => activeActions.indexOf(s));
  assert.ok(at.every((i) => i > -1) && at[0] < at[1] && at[1] < at[2], JSON.stringify(at));
  assert.ok(row.includes('data-move-plans={account.code}') && row.includes('>\n                Move plans\n'));
  assert.ok(row.includes("{moveSaving ? 'Moving…' : 'Move'}"));
  assert.ok(row.includes('{moveTargets.map(t => (') && row.includes('data-move-to'));
  assert.ok(row.includes('{moveError && <div className="text-xs text-red-500" role="alert" data-move-error>{moveError}</div>}'), 'inline, in the route’s words');
  assert.ok(row.includes('data-move-done={account.code}>{moveDone}</td>'), 'the answer’s words on the row');
  assert.ok(p.includes('moveDone={moveDone !== null && moveDone.id === account.id ? moveDone.words : null}'), 'on its own row alone');
  // The retire's refusal: the route's words through the page's own failure reader, inline.
  assert.ok(p.includes("if (!res.ok) throw new Error(await failureText(res, archived ? 'Failed to retire account' : 'Failed to restore account'));"));
  assert.ok(p.includes('{archiveError && <div className="text-xs text-red-500" role="alert">{archiveError}</div>}'));
});

// ── PART 1 · T6 EVERY MOVED ROW THROUGH THE MONEY RULE (W9) ─────────────────

test('P1-T6 the move is a writer of a plan’s money (intake01’s W9, Alex, 2026-11-30): every row it would move is checked by the money rule — its own amount with the target account, against the account’s book; any refusal refuses the whole move by name, each refused row’s name and the rule’s words', () => {
  const BOOK: PlanBook = { id: 'P', name: 'Personal', entityType: 'personal', chart: [{ code: '8810', name: 'Ferry Fares', account_type: 'expense', is_archived: false }, { code: '8820', name: 'Island Transport', account_type: 'expense', is_archived: false }] };
  const fields = { amount: 'budget_amount', account: 'coa_code' } as const;
  // A routine's own pair, and a line with or without its amount: each answered with the target's code, as the chart saves it.
  assert.deepEqual(planMoney({ amount: '12.5', account: '8820' }, BOOK, 'routine', fields), { value: { amount: '12.5', coaCode: '8820' } });
  assert.deepEqual(planMoney({ amount: null, account: '8820' }, BOOK, 'line', fields), { value: { amount: null, coaCode: '8820' } }, 'a line may name its account with no amount');
  // A routine's account with no amount is refused by the rule — so the whole move is, by the row's name.
  const routineWords = planMoney({ amount: null, account: '8820' }, BOOK, 'routine', fields);
  assert.deepEqual(routineWords, { error: { field: 'budget_amount', message: 'an account needs its amount — enter the amount, or clear the account' } });
  // An account the rule refuses for every row — a plan on an asset account moving to another asset account (its family kept) — each row by name.
  const assets: PlanBook = { ...BOOK, chart: BOOK.chart.map((row) => ({ ...row, account_type: 'asset' })) };
  const asset = planMoney({ amount: '12.5', account: '8820' }, assets, 'routine', fields);
  if (!('error' in asset)) return assert.fail('an asset account is no plan’s account');
  assert.match(asset.error.message, /^P-8820 Island Transport is an asset account — a plan's money goes on an income or expense account$/);
  assert.equal(moveRefusedWords([{ name: 'Morning Swim', words: 'an account needs its amount — enter the amount, or clear the account' }, { name: 'Harbor Hostel', words: asset.error.message }]),
    '"Morning Swim": an account needs its amount — enter the amount, or clear the account · "Harbor Hostel": P-8820 Island Transport is an asset account — a plan\'s money goes on an income or expense account');
  // The rule itself is intake01's — the route calls it (W9 in intake01's own list).
  assert.ok(code('src/lib/__tests__/intake01.test.ts').includes("const W9 = 'src/app/api/chart-of-accounts/[id]/route.ts'; const WRITERS = [W1, W2, W3, W4, W5, W6, W7, W8, W9];"));
  assert.match(code(ROUTE), /\bplanMoney\(/);
});

// ── PART 2 — THE LOOSE ENDS ──────────────────────────────────────────────────

const ZONE = 'Atlantic/Reykjavik'; // UTC the year round
const MON = '2027-03-01';
const WED = '2027-03-03';
const FRI = '2027-03-05';
const SWIM_RULE = 'FREQ=WEEKLY;BYDAY=MO,WE,FR;BYHOUR=7;BYMINUTE=0;BYSECOND=0';
const timeJson = (hhmm: string): string => `1970-01-01T${hhmm}:00.000Z`;
const plan = (over: Partial<RoutinePlanInput> & { readonly id: string; readonly name: string }): RoutinePlanInput => ({
  scheduleRrule: SWIM_RULE, entityId: 'P', entityType: 'personal', timezone: ZONE, startDate: MON, endDate: null, covers: null, removedDays: [],
  budgetAmount: null, coaCode: null, steps: [], startTime: timeJson('07:00'), endTime: timeJson('08:00'), role: 'place', ...over,
});
/** Morning Swim — its line 12.50 on 8810, 60 minutes; its first Monday removed (ROW-01's "remove this day"). */
const SWIM = plan({ id: 'swim', name: 'Morning Swim', removedDays: [MON], steps: [{ id: 'swim-line', stepOrder: 0, budgetAmount: 12.5, coaCode: '8810', durationMinutes: 60, timeOfDay: null }] });
/** Harbor Hostel — a booking whose row stands on Wednesday 2027-03-03, its seven nights later: 2027-03-15 to 2027-03-22. */
const HOSTEL = plan({
  id: 'hostel', name: 'Harbor Hostel · 2027-03-03 15:00', scheduleRrule: 'FREQ=DAILY;COUNT=1;BYHOUR=15;BYMINUTE=0', startDate: WED, endDate: WED, covers: { from: '2027-03-15', to: '2027-03-22' },
  startTime: timeJson('15:00'), endTime: null, steps: [{ id: 'hostel-line', stepOrder: 0, budgetAmount: 100, coaCode: '8810', durationMinutes: null, timeOfDay: null }],
});
/** A period on the sheet, as the answer builds it — its rows, each row's entries, and each booking's share of its days. */
const sheetOf = (plans: readonly RoutinePlanInput[], from: string, to: string) => {
  const built = buildRoutineBudgetLines([...plans], from, to);
  const opened = buildRoutineOpenLines([...plans], from, to);
  const words = new Map<string, RoutineWords>(plans.map((p): [string, RoutineWords] => [p.id, { name: p.name, timezone: ZONE, steps: new Map(p.steps.map((st): [string, { activity: string; timeOfDay: null }] => [st.id, { activity: p.name.split(' · ')[0], timeOfDay: null }])) }]));
  const ledger = ledgerOf({
    from, to, now: new Date('2027-02-26T12:00:00.000Z'), records: [], links: [], hosts: [], lines: built.lines, open: opened.open, notPlaced: [...built.notPlaced, ...opened.notPlaced], lineItems: new Map([...words.values()].flatMap((w) => [...w.steps.keys()].map((id): [string, null] => [id, null]))) /* ITEMS-01 (2026-12-01): each active line's own ITEMS — none here */, routines: words, // HOST-03 (2026-12-18): the input says its hosted events — none here
    roles: new Map(plans.map((p): [string, string] => [p.id, p.role])), locations: new Map(plans.map((p): [string, null] => [p.id, null])), once: new Map(plans.map((p): [string, boolean] => [p.id, isOnceRRule(p.scheduleRrule)])),
    clocks: routineClocksOf(plans), schedules: routineSchedulesOf(plans), subAccounts: [], minutes: planMinutesOf(plans), vendors: [], places: new Map(plans.map((r): [string, string | null] => [r.id, null])) /* ROWPLACE-01 (2026-11-30): each routine's own place — none here; `stays: []` until then */,
    accounts: [{ entityId: 'P', code: '8810', name: 'Ferry Fares' }], books: [{ id: 'P', entityType: 'personal' }],
  });
  const covered = plans.filter((p) => p.covers !== null);
  return { ledger, bookings: bookingSharesOf(buildBookingBudgetLines(covered, from, to).lines, words, covered) };
};
const rowOn = (ledger: ReturnType<typeof ledgerOf>, description: string, day: string): { readonly row: LedgerSheetRow; readonly plan: LedgerEditingPlan } => {
  const row = ledger.sheet.find((r) => r.description === description && r.day === day) ?? assert.fail(`no ${description} row on ${day}`);
  const entry = ledger.editing[row.key];
  if (!entry.plan) return assert.fail(`${row.key} has no plan`);
  return { row, plan: entry };
};

// ── PART 2 · T1 THE FIRST DAY A PLAN STILL HAS ───────────────────────────────

test('P2-T1 the plan’s first day is the first day it still has from its start, its removed days skipped — ONE reading (removeDays.ts isPlanFirstDay): the ✕’s whole-plan refusal, the split’s and the sheet’s agree; on it, every day after is the whole plan and the ✕ asks to delete the plan', () => {
  const sched = { timezone: ZONE, schedule_rrule: SWIM_RULE, start_date: new Date(`${MON}T00:00:00.000Z`), end_date: null, removed_days: [MON] };
  assert.deepEqual([isPlanFirstDay(sched, WED), isPlanFirstDay(sched, FRI)], [true, false], 'Monday removed: Wednesday is its first day');
  assert.deepEqual([isPlanFirstDay({ ...sched, removed_days: [] }, MON), isPlanFirstDay({ ...sched, removed_days: [] }, WED)], [true, false], 'none removed: Monday');
  assert.equal(isPlanFirstDay({ ...sched, start_date: null }, WED), false, 'with no start, no day the sheet shows is its first');
  // The routes: the ✕'s every day after and the split's every day after, each refused by name on that day alone.
  const removal = { ...sched, name: 'Morning Swim' };
  assert.deepEqual(removeDays(removal, { day: WED, after: true }, []), { ok: false, words: WHOLE_PLAN_WORDS('Morning Swim') });
  assert.equal(removeDays(removal, { day: FRI, after: true }, []).ok, true);
  assert.deepEqual(splitDays(removal, { day: WED, reach: 'after' }, SWIM_RULE, []), { ok: false, words: SPLIT_FIRST_DAY_WORDS('Morning Swim') });
  assert.equal(splitDays(removal, { day: FRI, reach: 'after' }, SWIM_RULE, []).ok, true);
  // The sheet: Wednesday is the plan's first day — every day after writes the whole plan; the ✕ asks the whole plan's question.
  const { ledger } = sheetOf([SWIM], MON, FRI);
  assert.deepEqual(ledger.sheet.map((r) => r.day), [WED, FRI], 'its removed Monday stands no row');
  const wed = rowOn(ledger, 'Morning Swim', WED);
  const fri = rowOn(ledger, 'Morning Swim', FRI);
  assert.deepEqual(wed.plan.schedule.removedDays, [MON], 'the editing entry carries the plan’s removed days');
  for (const at of [wed, fri]) {
    const sheetSays = isPlanFirstDayOf(at.plan, at.row.day);
    const splitSays = splitDays(removal, { day: at.row.day, reach: 'after' }, SWIM_RULE, []);
    const removeSays = removeDays(removal, { day: at.row.day, after: true }, []);
    assert.equal(sheetSays, !splitSays.ok && splitSays.words === SPLIT_FIRST_DAY_WORDS('Morning Swim'), `${at.row.day}: the sheet and the split`);
    assert.equal(sheetSays, !removeSays.ok && removeSays.words === WHOLE_PLAN_WORDS('Morning Swim'), `${at.row.day}: the sheet and the ✕`);
  }
  const ask = dayCellAsk(wed.row, wed.plan, 'start', '09:30');
  if (ask === null || !ask.ok) return assert.fail('START asks on a day of the plan');
  assert.deepEqual(ask.answers[1].write, { to: 'routine', routineId: 'swim', body: { start_time: '09:30' } }, 'every day after on its first day: the whole plan');
  const del = rowDeleteOf(wed.row, ledger.recording[wed.row.key], wed.plan);
  assert.deepEqual(del?.kind === 'day' ? del.whole : null, WHOLE_PLAN_QUESTION('Morning Swim', WED), 'the ✕ there asks to delete the plan');
  const delFri = rowDeleteOf(fri.row, ledger.recording[fri.row.key], fri.plan);
  assert.equal(delFri?.kind === 'day' ? delFri.whole : 'none', null);
  // In the source: the three read the one predicate.
  assert.ok(code('src/lib/operations/removeDays.ts').includes('if (isPlanFirstDay(plan, ask.day)) return { ok: false, words: WHOLE_PLAN_WORDS(plan.name) };'));
  assert.ok(code('src/lib/operations/splitDays.ts').includes('if (isPlanFirstDay(plan, ask.day)) return { ok: false, words: SPLIT_FIRST_DAY_WORDS(plan.name) };'));
  assert.ok(code('src/lib/operations/ledger.ts').includes('export const isPlanFirstDayOf = (editing: LedgerEditingPlan, day: string): boolean => isPlanFirstDay({'));
  assert.doesNotMatch(code('src/lib/operations/splitDays.ts'), /firstRuleDay\(plan\.schedule_rrule/, 'the split no longer reads the first day by the rule alone');
});

// ── PART 2 · T2 FREQUENCY'S BOX ON A DAY OF A REPEATING PLAN ─────────────────

test('P2-T2 FREQUENCY on a day of a repeating plan opens holding the plan’s own rule as a pick — read by one pure function beside frequencyPickOf, through the Expenses form’s reader; none of the six choices, nothing picked; a one-off opens blank as before', () => {
  const { ledger } = sheetOf([SWIM], MON, FRI);
  const fri = rowOn(ledger, 'Morning Swim', FRI);
  assert.equal(boxTextOf(fri.row, 'frequency', fri.plan), 'FREQ=WEEKLY;BYDAY=MO,WE,FR');
  assert.deepEqual(frequencyPickOf(boxTextOf(fri.row, 'frequency', fri.plan))?.days, ['MO', 'WE', 'FR'], 'the box reads it back by its own reader');
  assert.equal(boxTextOf(fri.row, 'frequency', { ...fri.plan, once: true }), '', 'a one-off holds none');
  // Each of the six choices, compiled as the box compiles it, reads back to itself.
  for (const text of ['FREQ=DAILY', 'FREQ=WEEKLY;BYDAY=MO,WE,FR', 'FREQ=MONTHLY;BYMONTHDAY=10', 'FREQ=MONTHLY;BYDAY=2WE', 'FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=10;BYSECOND=0', 'FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=10;BYSECOND=0']) {
    const compiled = frequencyRuleOf(text, '07:00', '2027-03-10');
    if (!compiled.ok) return assert.fail(`${text} compiles`);
    const held = frequencyPickOfRule(compiled.rule, '2027-03-10');
    assert.equal(held === null ? null : frequencyPickRule(held), text, text);
  }
  // A rule none of them is — every 2 weeks; a one-off — opens with nothing picked.
  assert.equal(frequencyPickOfRule('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;BYHOUR=7;BYMINUTE=0;BYSECOND=0', '2027-03-10'), null);
  assert.equal(frequencyPickOfRule('FREQ=DAILY;COUNT=1;BYHOUR=7;BYMINUTE=0', '2027-03-10'), null);
  // A rule whose own spelling the box would not write back — its clock written 07:00 as BYHOUR=07;BYMINUTE=00 — opens with nothing picked: the pick stands only when it compiles back to the plan's rule.
  assert.equal(frequencyPickOfRule('FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=10;BYSECOND=0;BYHOUR=07;BYMINUTE=00', '2027-03-10'), null);
  // In the source: the box still reads its value through frequencyPickOf; the pick is read by the Expenses form's own reader, never a second encoding.
  assert.ok(code('src/components/workbench/operations/ledger/FrequencyBox.tsx').includes('const pick = frequencyPickOf(value);'));
  const rules = code('src/lib/operations/ledger.ts');
  const fn = rules.slice(rules.indexOf('export function frequencyPickOfRule('), rules.indexOf('export const frequencyUnreadWords'));
  assert.ok(fn.includes('const form = formOfRule(rule, day);') && fn.includes('const back = frequencyRuleOf(frequencyPickRule(read), clockWords(clock), day);') && fn.includes('return back.ok && samePartSet(back.rule, rule) ? read : null;'));
  assert.ok(rules.includes("case 'frequency': { if (!editing.plan || editing.once) return ''; const held = frequencyPickOfRule(editing.schedule.rrule, row.day); return held === null ? '' : frequencyPickRule(held); }"));
});

// ── PART 2 · T3 THE LINE NAMES A BOOKING WITH NO NIGHT HERE ──────────────────

test('P2-T3 the line under TOTAL names a booking whose row is shown and whose nights all fall outside the period — its TYPE, 0 of its DAYS, $0.00, its nights — and TOTAL’s sum is unchanged; with a filter on, the filter’s words as before', () => {
  const period = { from: MON, to: FRI };
  const { ledger, bookings } = sheetOf([SWIM, HOSTEL], MON, FRI);
  const hostel = rowOn(ledger, 'Harbor Hostel', WED);
  assert.deepEqual([hostel.row.covers, bookings], [{ from: '2027-03-15', to: '2027-03-22' }, []], 'its row is shown; it has no night in the period, so no share');
  assert.equal(nightlessBookingWords(hostel.row), 'Harbor Hostel 0 of 7 days $0.00 — its nights are 2027-03-15 → 2027-03-22');
  const total = totalBudgetOf(ledger.sheet, bookings, false, period);
  assert.deepEqual(total, { cents: 2500, line: 'bookings, by their days in this period: Harbor Hostel 0 of 7 days $0.00 — its nights are 2027-03-15 → 2027-03-22' }, 'Morning Swim’s two days ($25) — the hostel’s $100 counted in no day here');
  // Its nights inside the period: its share named, not the nightless words.
  const inside = sheetOf([SWIM, { ...HOSTEL, covers: { from: WED, to: '2027-03-10' } }], MON, FRI);
  assert.deepEqual(totalBudgetOf(inside.ledger.sheet, inside.bookings, false, period).line, 'bookings, by their days in this period: Harbor Hostel 3 of 7 days $42.85');
  // The bounds: COVERS TO is the morning after the last night.
  assert.deepEqual([nightsOutside({ from: '2027-02-22', to: MON }, period), nightsOutside({ from: FRI, to: '2027-03-12' }, period), nightsOutside({ from: '2027-03-06', to: '2027-03-12' }, period), nightsOutside({ from: '2027-02-22', to: '2027-03-02' }, period)], [true, false, true, false]);
  // Both kinds on one line: the shares first, then the rows with no night here.
  assert.equal(bookingsLineWords([{ routineId: 'hostel-2', type: 'Harbor Hostel', days: 2, of: 4, cents: 5000 }], [hostel.row]), 'bookings, by their days in this period: Harbor Hostel 2 of 4 days $50 · Harbor Hostel 0 of 7 days $0.00 — its nights are 2027-03-15 → 2027-03-22');
  // A filter on: the rows shown, as always, and the filter's words.
  assert.deepEqual(totalBudgetOf([hostel.row], bookings, true, period), { cents: 10000, line: BOOKINGS_FILTERED_WORDS });
  // A booking row and no period read is the caller's error, by name.
  assert.throws(() => totalBudgetOf(ledger.sheet, bookings, false, null), /^Error: ledger: TOTAL holds a booking row and no period — the rows are the period read$/);
  assert.ok(code('src/components/workbench/operations/ledger/LedgerSection.tsx').includes('const total = totalBudgetOf(shown, bookings, anyColumnFilterOn(filters), span);')); // SHEET-04 (2026-11-30): the span read is the answer's own from and to — `answer !== null && answer.read.ok ? answer.period : null` until then
});

// ── PART 2 · T4 THE PLANS COMPARISON · T5 EXPENSES' FREQUENCY WORDS ──────────

test('P2-T4 the plans comparison no longer sells "Where the hours went" — the row standing on Time reads "What each day cost", its tools and module unchanged', () => {
  const rows = CAPABILITY_GROUPS.flatMap((g) => g.rows.map((row) => ({ group: g.id, row })));
  const time = rows.filter((r) => r.row.tools.includes('Time'));
  assert.deepEqual(time.map((r) => [r.group, r.row.label, r.row.tools, r.row.module]), [['days', 'What each day cost', ['Time'], 'personal']]);
  assert.equal(rows.some((r) => r.row.label === 'Where the hours went'), false);
  assert.ok(code('src/lib/offer/plans.ts').includes("{ label: 'What each day cost', tools: ['Time'], module: 'personal' },"));
});

test('P2-T5 Expenses says a plan’s frequency in the sheet’s own words — frequencyWords over its rule and its start date: every 2 months and yearly, where the cadence’s group alone said "monthly" and "yearly"', () => {
  const every2 = frequencyRuleOf('FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=10;BYSECOND=0', '07:00', '2027-03-10');
  const yearly = frequencyRuleOf('FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=10;BYSECOND=0', '07:00', '2027-03-10');
  if (!every2.ok || !yearly.ok) return assert.fail('both compile');
  const routine = (id: string, name: string, schedule_rrule: string): Routine => ({
    id, name, user_id: 'u', entity_id: 'P', description: null, schedule_rrule, timezone: ZONE, next_due_at: null, last_evaluated_at: null, last_completed_at: null,
    consecutive_completion_streak: 0, consecutive_miss_streak: 0, ideal_time_label: null, fail_threshold_minutes: 30, start_date: '2027-03-10', end_date: null, removed_days: [],
    start_time: timeJson('07:00'), end_time: timeJson('08:00'), is_active: true, created_at: '', updated_at: '', created_by: null, budget_amount: '12.50', coa_code: '8810', role: 'place', steps: [],
  });
  const rows = routineRowsOf([routine('swim-every-2', 'Morning Swim', every2.rule), routine('swim-yearly', 'Harbor Hostel', yearly.rule), routine('swim-weekly', 'Morning Swim', SWIM_RULE)], new Date('2027-03-01T00:00:00.000Z'));
  const cadence = (id: string) => routineCadenceOf(rows.find((r) => r.routine.id === id) ?? assert.fail(id));
  assert.deepEqual([cadence('swim-every-2'), cadence('swim-yearly'), cadence('swim-weekly')], ['every 2 months · 10th', 'yearly · Mar 10', 'weekly · Mon, Wed, Fri']);
  assert.deepEqual([cadenceWords(every2.rule), cadenceWords(yearly.rule)], ['monthly', 'yearly'], 'what the cadence alone said');
  assert.equal(frequencyWords(every2.rule, '2027-03-10'), 'every 2 months · 10th', 'the sheet’s own words');
  assert.ok(code('src/lib/operations/work.ts').includes('export const routineCadenceOf = (row: RoutineRow): string => frequencyWords(row.routine.schedule_rrule, row.routine.start_date);'));
  assert.ok(code('src/components/workbench/operations/routines/RoutineStepList.tsx').includes('data-routine-cadence>{frequencyWords(routine.schedule_rrule, routine.start_date)}</td>'));
});
