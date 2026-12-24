/**
 * HOST-03b (2026-12-18): AN UPCOMING HOSTED EVENT KEEPS ITS ROW. A write to a plan, or to one of its lines, that would leave an upcoming
 * hosted event with no row is refused by name until HOST is cleared — judged by the Time sheet's own row rule and by nothing else.
 * The decision and its words are pure (hostedEvents.ts hostKeptOf); the read before a write and the keep after it are a server leaf
 * (hostKeep.ts); five handlers ask it, each in one transaction that holds the routine's row first — and, by Alex's ruling of the same
 * day, the dated move asks it of each routine it ends: the same one rule at a sixth site.
 *   T1 THE DECISION · T2 ON A ROW · T3 KEPT ACROSS A WRITE · T4 hostKeep.ts · T5 THE PATCH · T6 THE DELETE · T7 THE LINE AND THE LINE ADDED ·
 *   T8 NOTHING ELSE MOVED · T9 THE DATED MOVE.
 * T1 to T3 RUN the pure rule over made-up plans. T4 is held by content and RUN over a hand-made transaction client that answers each
 * read by its own `where`. T5 to T9 are held by content: the handlers' transactions, locks and rollbacks are proven by their text alone
 * (T9 RUNS the move's words too, and the leaf's two reads as the move's loop asks them).
 * No database, no browser, no network. Every id, day, zone, rule, name, code and amount here is made up.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { code, comments, functionBody, rejoin } from '../sourceText';
import type { EntityRow } from '../budget/reportInputs';
import { HOST_HEADS, hostKeptOf, hostedChargeWords, hostedEventRowOf, hostedPlanWords, hostedRowLostWords, upcomingHostedWords, type HeldHost, type HostRows } from '../operations/hostedEvents';
import { StopKeepRefused, hostedOnRowOf, hostedRowsHeld, hostedRowsKept, keepHostedRows, planHostedEvents, type PlanHostedEvent, type SheetPlan } from '../operations/hostKeep';
import type { LoadedRoutineBudgetInput } from '../operations/routineBudgetInputs';
import { MoveRefused, hasHistoryWords, noOccurrenceWords, renamedWords } from '../operations/routineMove';
import { instantToZoned } from '../time';

const HOSTED = 'src/lib/operations/hostedEvents.ts';
const HOSTKEEP = 'src/lib/operations/hostKeep.ts';
const PATCH = 'src/app/api/operations/routines/[id]/route.ts';
const LINE = 'src/app/api/operations/routines/steps/[stepId]/route.ts';
const ADD = 'src/app/api/operations/routines/[id]/steps/route.ts';
const MOVE = 'src/app/api/operations/routines/move/route.ts';
const ROUTE = 'src/app/api/operations/hosted-events/route.ts';
const LEDGER_DIR = 'src/components/workbench/operations/ledger';
const MIGRATIONS = 'prisma/migrations';
const EVENTS = 'operations_hosted_events';
const GUESTS = 'operations_event_guests';

const flat = (s: string): string => s.replace(/\s+/g, ' ').trim();
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');
/** A file whole — its code and its comments, rejoined: its bytes. Read once: the censuses ask for the same file many times. */
const wholes = new Map<string, string>();
const whole = (file: string): string => {
  const read = wholes.get(file) ?? rejoin(code(file), comments(file));
  wholes.set(file, read);
  return read;
};
/** A file's lines as they stand, comments and all. */
const linesOf = (file: string): string[] => whole(file).replace(/\n$/, '').split('\n');
/** A file's code, line for line and trimmed — each comment blanked where it stood, so a line keeps its number. */
const codeLinesOf = (file: string): string[] => code(file).split('\n').map((l) => l.trim());
const count = (src: string, part: string): number => src.split(part).length - 1;
const inOrder = (src: string, parts: readonly string[], what: string): void => {
  let at = 0;
  for (const part of parts) {
    const i = src.indexOf(part, at);
    assert.ok(i >= at, `${what}: "${part}" in order`);
    at = i + part.length;
  }
};
/** Every .ts and .tsx file under a folder of the repo, by path. */
function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(resolve(process.cwd(), dir)).sort()) {
    const rel = `${dir}/${name}`;
    if (statSync(resolve(process.cwd(), rel)).isDirectory()) out.push(...filesUnder(rel));
    else if (/\.tsx?$/.test(name)) out.push(rel);
  }
  return out;
}
/** A handler's code, flattened — from its `export async function` to the next one, or the file's end. */
const handlerOf = (file: string, verb: string): string => {
  const src = flat(code(file));
  const from = src.indexOf(`export async function ${verb}(`);
  assert.ok(from >= 0, `${file} ${verb}`);
  const next = src.indexOf('export async function ', from + 1);
  return src.slice(from, next < 0 ? undefined : next);
};
// LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: /** A file's lines with some left out, each of the rest at its own number — a line added or taken anywhere moves every hash below it. *​/
// LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: const linesWithout = (file: string, without: readonly number[]): string => linesOf(file).filter((_, i) => !without.includes(i + 1)).join('\n');
/** Any write a transaction's client can make. */
const TX_WRITE = /tx\.\w+\.(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\(/;
/** The answer a refused edit gets — the rule's own field and its words, 409. */
const KEEP_ANSWER = "if (error instanceof StopKeepRefused) return NextResponse.json({ error: 'Conflict', field: error.field, message: error.words }, { status: 409 });";
/** The leaf's two keeps, each whole: the one that ANSWERS — it returns the rule's own answer — and the one that THROWS what the first answered. */
const KEPT_FN = 'export async function hostedRowsKept(tx: Tx, userId: string, routineId: string, held: readonly HeldHost[], without?: string): Promise<ReturnType<typeof hostKeptOf>> { if (held.length === 0) return { ok: true }; const events = await tx.operations_hosted_events.findMany({ where: { id: { in: held.map((h) => h.id) }, user_id: userId }, select: { id: true, step_id: true, occurrence_at: true } }); return hostKeptOf(held, hostedOnRowOf(await sheetPlanOf(tx, userId, routineId), events, without)); }';
const KEEP_FN = 'export async function keepHostedRows(tx: Tx, userId: string, routineId: string, held: readonly HeldHost[], without?: string): Promise<void> { const kept = await hostedRowsKept(tx, userId, routineId, held, without); if (!kept.ok) throw new StopKeepRefused(kept.field, kept.words); }';
/** The dated move's form — not touched: it says a refused move in the route's own words. */
const FORM = 'src/components/workbench/operations/stops/MoveControl.tsx';

// ── WHAT MAIN HOLDS (1ad6069a) — the bytes this step may not move, as sha256 ───────────────────────────────────────

/** Files this step does not change at all, each whole. */
const MAIN_WHOLE: Readonly<Record<string, string>> = {
  // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: [ROUTE]: '5fa703048cd156cf954ae4b82c2038096917d03887a8a4fcc0b3b4307f00ec51',
  // SHEETWORDS-01 (2026-12-21): days.ts by its hash — a file HOST-03b never changed, so removed, not re-pointed (PINS-01)
  'src/lib/budget/openLines.ts': 'eae039655fe9a80ede1c3f6b7859ce4fcdbdf3819a43146a879c2dce3c64c7e1',
  'src/lib/operations/routineBudgetInputs.ts': '0c2ba843c5f0aa078f8761dc8f88f2a28ab9ccc73f50698eeefb69733ccbc1a7',
  'src/lib/operations/routineRekey.ts': 'df404f045c155f51387b8c4aac2bac4c758710f5896697a515972f2bd0a7a533',
  'src/lib/operations/routineDay.ts': '8ea4665d5eb9d6153ff6622ef3d322e7aaa0e6652d5f1be437c8419c3e736a33',
  // SHEETWORDS-01 (2026-12-21): ledger.ts by its hash — a file HOST-03b never changed, so removed, not re-pointed (PINS-01)
  // STOPPAGE-01 (2026-12-21): ledgerAnswer.ts by its hash — a file HOST-03b never changed, so removed, not re-pointed (PINS-01)
};
/** Every file of the Time sheet's folder, each whole — none added, none taken, none touched. */
const MAIN_LEDGER_FILES: Readonly<Record<string, string>> = {
  // SHEETWORDS-01 (2026-12-21): 'ColumnBox.tsx' by its hash — a file HOST-03b never changed, so removed, not re-pointed (PINS-01)
  'EntityAccountSelect.tsx': '05b72ff74ab40eaf71db58b6340e523b7321aeeb5a547bc075022b210f87e33d',
  // SHEETWORDS-01 (2026-12-21): 'ExpenseForm.tsx' by its hash — a file HOST-03b never changed, so removed, not re-pointed (PINS-01)
  'FrequencyBox.tsx': '9260dcbf0d394c2c81a6234628f7805b4a927ed9453dc65b9f25b59b99af9bc4',
  'HostBox.tsx': '4ecb9d1a0bb0ec7d88da87adb28b118d8362618a00f1ce9bca073b43a0ecdd09',
  // SHEETGROUPS-01 (2026-12-21): 'LedgerSection.tsx' by its hash — a file HOST-03b never changed, so removed, not re-pointed (PINS-01)
  'LinkPicker.tsx': '59911e3abc920f88af1c647e7bbc3b3371e0c999eb883a4da47799a264917ef4',
  'PasteRows.tsx': 'bcc950564366e233be53f3a03b3fe22cbb7d240f7cafc05f330b4c0ef83738e1',
  'RecordForm.tsx': '3a842746739c744dc3c16f3b37c327c6e8de2b718f3844d2abba50d31060ae1c',
  'SplitBox.tsx': '1d33eb77e6ecb306ec38e5a1e628b3aaa80cfc9627d98daf3303f0c567cfa58e',
  // SHEETWORDS-01 (2026-12-21): 'cellSaves.ts' by its hash — a file HOST-03b never changed, so removed, not re-pointed (PINS-01)
  'ledgerReads.ts': 'adb6c1a054645531f524a079f4fbea501f73bb3bf84d85721902a9defe66e95b',
  'ledgerWrites.ts': 'b916ab5c43d1c6620a11412a78e03a6f60dd9228d49e799056ce844cf8e3f547',
};
/** The routines route: the eleven lines this step joined, and its other 996 — main's, each at its own number. */
const PATCH_JOINED = [107, 817, 854, 863, 870, 873, 968, 969, 974, 979, 998] as const;
// LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: const MAIN_PATCH_REST = '65529f0160e129ff36e6ac9458f145ccba4b912b90ac56d6f8140e6d5f0e1fcf';
/** Nine of the eleven still open with main's own line — what joined it comes after. :870 and :998 are re-said: the update on its transaction's client, and the note's sentence. */
const MAIN_PATCH_LINE: Readonly<Record<number, string>> = {
  107: "import { ROUTINE_CODED_ON_BOOKS_WORDS, routineHoldsLinksWords, routineLinksWhere } from '@/lib/operations/linkHold';",
  817: '          await lockRoutine(tx, id, user.id);',
  854: '          const row = await tx.operations_routines.update({ where: { id }, data });',
  863: '        }',
  873: '      });',
  968: '    let coded = 0;',
  969: '    const linked = await prisma.$transaction(async (tx) => {',
  974: '      if (coded > 0) return 0;',
  979: '    if (coded > 0) return NextResponse.json({ error: ROUTINE_CODED_ON_BOOKS_WORDS(coded) }, { status: 409 });',
};
/** The dated move: the four lines this step joined, and its other 351 — main's, each at its own number. */
const MOVE_JOINED = [12, 54, 174, 179] as const;
// LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: const MAIN_MOVE_REST = 'b104f99e8bc1e8ca8b9310f1ad507b98d384dabc8da4c094d9f6205c550a1f40';
/** Each of the four still opens with main's own line — what joined it comes after. */
const MAIN_MOVE_LINE: Readonly<Record<number, string>> = {
  12: ' *     is recomputed bounded by the new end (nextDueAfter, ROUTINE-02a);',
  54: "import { loadPlanBook } from '@/lib/operations/loadPlanBook';",
  174: '          const endDate = asDate(e.end_date);',
  179: '          });',
};
/** The dated move's proof of a re-zoned plan (:80–:90) and its transaction's catch (:264–:275), each whole, as main holds them. */
const MAIN_MOVE_PROOF = 'f6744c00a783ce50565e7447e35ea78cfdc85e484e6399864b5d66cd43f1b0be';
const MAIN_MOVE_CATCH = 'b3498134f099d649e50f0e62d1dea39278c01c41a177d7196208ca0c53a85c72';
/** The hosting rules: main's 556 lines, whole — the file is those and the forty-six this step set at :373–:418. */
const MAIN_HOSTED_LINES = 'ea96b60b26f56510e3fcd0bfbda5c5c2da22389f02b2ef0c0f090c5709b235df'; // SHEETWORDS-01 (2026-12-21): re-pointed — SHEETWORDS-01's four (:32, :34, :46, :47) set aside too; 'aac481edac43d9a2bfdb0d96e38bbc229d643942105d2bce268bb8381b41534c' until then // HOST-05a (2026-12-19): and HOST-05a's five set aside too (:83, :86, :88, :435, :596 — an event's guests counted, and spots left and full one rule each), ten in all; the value is what main's own file answers with the ten set aside — '7ea49a036c203e4aee39fabd9c6641e1ef1501c0a2a5b979ee19bf202872e127', with HOST-04's five, until then // HOST-04 (2026-12-18): main's lines less the five HOST-04 re-said or joined in place (:423, :426, :430, :433, :434 — the clock of an event), set aside where the lines are read; the value is what main's own file answers with the same five set aside — '1d613a0270d5c07ee8e54b9725673e1137cf817eaee4304618124bd628b58e6d', every line outside :373–:418, until then
/** Each handler's gate — from its `export async function` down to the caller's user — as main holds it. */
const USER_GATE = "if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });";
const MAIN_GATES: readonly (readonly [file: string, verb: string])[] = [ // LOOKUP-EXACT-01 (2026-12-24): the six stay listed, their gates' hashes go (PINS-01 — each gate's lookup is a line HOST-03b never made); `readonly [file: string, verb: string, sha: string]` until then
  [PATCH, 'PATCH'], // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — its hash was 'a98805ac0121afc523cb1dca5fb9f58a8cd93cd6c10dd3867714c50a8b1b9c30'
  [PATCH, 'DELETE'], // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — its hash was '3652e2948b4283cf781762474e5f00d0055055c211e3e5ce45c367c7c1ce0255'
  [LINE, 'PATCH'], // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — its hash was 'cc8dec4ab305807b8ae8b408f62bb44642d83c2524b3a49f47d6cca79db278db'
  [LINE, 'DELETE'], // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — its hash was 'ff6db2450756b089fb971de50737f0d113bfcab1686cb97eca0e78811efd0cb0'
  [ADD, 'POST'], // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — its hash was '7c6db40d22259f65bb19387fb6027ce97b5e4b8058323197087b4bf0d1b826aa'
  [MOVE, 'POST'], // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — its hash was '93d219e70181866f2e7b6cd4067b46037f9e39d83f819bdfc0be350510ba5ea7'
];

// ── THE MADE-UP PLANS ──────────────────────────────────────────────────────────────────────────────────────────────
//
// One daily plan on one clock: 07:30 in a zone that runs at UTC+5:45 the year round, so each of its days is at 01:45Z on that day.
// 2031-05-14 is a Wednesday. Each instant below is worked out by hand.

const USER = 'made-up-host-03b';
const OTHER = 'someone-else-03b';
const PLAN = 'plan-kiln';
const BOOK: EntityRow = { id: 'book-quay', name: 'Quay Book (made up)', entity_type: 'personal' };
/** UTC+5:45 the year round. */
const ZONE = 'Asia/Kathmandu';
/** UTC−9:30 the year round — an evening there is the next UTC day. */
const BEHIND = 'Pacific/Marquesas';
/** UTC+14 the year round — a small hour there is the UTC day before. */
const AHEAD = 'Pacific/Kiritimati';
const parts = (clock: string): string => `BYHOUR=${Number(clock.slice(0, 2))};BYMINUTE=${Number(clock.slice(3, 5))};BYSECOND=0`;
const daily = (clock: string): string => `FREQ=DAILY;${parts(clock)}`;
const weekly = (byday: string, clock: string): string => `FREQ=WEEKLY;BYDAY=${byday};${parts(clock)}`;
const once = (clock: string): string => `FREQ=DAILY;COUNT=1;${parts(clock)}`;
/** A @db.Date as Prisma hands it: the instant of UTC midnight on the day. */
const day = (iso: string): Date => new Date(`${iso}T00:00:00.000Z`);
/** A @db.Time as Prisma hands it: a Date at 1970-01-01. */
const clockOf = (hhmm: string): Date => new Date(`1970-01-01T${hhmm}:00.000Z`);
const WED = '2031-05-14';
/** 07:30 on the plan's clock that Wednesday. */
const AT = '2031-05-14T01:45:00.000Z';

type Row = LoadedRoutineBudgetInput;
type Line = Row['steps'][number];
const line = (id: string, over: Partial<Line> = {}): Line => ({ id, is_active: true, budget_amount: null, coa_code: null, step_order: 0, activity: `${id} (made up)`, time_of_day: null, duration_minutes: null, ...over });
/** The plan as the sheet's loader hands it — no figure and no lines unless said. */
const row = (over: Partial<Row> = {}): Row => ({
  id: PLAN, name: 'Kiln Hour (made up)', is_active: true, role: 'place', budget_amount: null, coa_code: null,
  schedule_rrule: daily('07:30'), timezone: ZONE, start_date: day('2031-05-01'), end_date: null, removed_days: [],
  start_time: clockOf('07:30'), end_time: clockOf('08:30'), covers_from: null, covers_to: null, steps: [], ...over,
});
const plan = (over: Partial<Row> = {}): SheetPlan => ({ row: row(over), book: BOOK });
/** The plan's own figure; a line with an amount and an account; a line with an account and no amount. */
const FIGURE = { budget_amount: 18, coa_code: '6240' } as const;
const COSTED = { budget_amount: 9, coa_code: '6310' } as const;
const ACCOUNT_ONLY = { budget_amount: null, coa_code: '6320' } as const;
type Ev = { readonly id: string; readonly step_id: string | null; readonly occurrence_at: Date };
const ev = (id: string, at: string, stepId: string | null = null): Ev => ({ id, step_id: stepId, occurrence_at: new Date(at) });
/** The rule's answer, its ids as a sorted list. */
const said = (rows: HostRows): { on: boolean; stop: boolean; ids: string[] } => ({ on: rows.on, stop: rows.stop, ids: [...rows.ids].sort() });
const onRow = (p: SheetPlan | null, events: readonly Ev[], without?: string): string[] => said(hostedOnRowOf(p, events, without)).ids;
const rowsOf = (on: boolean, stop: boolean, ids: readonly string[] = []): HostRows => ({ on, stop, ids: new Set(ids) });

// ── T1 · THE DECISION ──────────────────────────────────────────────────────────────────────────────────────────────

/** Three held events, handed in no order of their days. */
const THREE: readonly HeldHost[] = [{ id: 'h-late', day: '2031-07-19' }, { id: 'h-early', day: '2031-07-03' }, { id: 'h-mid', day: '2031-07-11' }];
const ALL_THREE = ['h-late', 'h-early', 'h-mid'] as const;

test('T1 THE DECISION (RUN hostKeptOf): nothing held → kept whatever the plan is after; every held event still on a row → kept; the plan not on → is_active and upcomingHostedWords, for one and for many; no stop → role and hostedChargeWords; one of three lost → hosted, for one, with its day; two of three lost → the count and the EARLIEST lost day; the order — not on before no stop before lost; every sentence typed whole, for one and for many, HOST’s head HOST_HEADS’ own', () => {
  // The words: each sentence whole, for one and for many.
  assert.equal(HOST_HEADS[0], 'Access Type'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(upcomingHostedWords(1), 'this plan hosts an upcoming event — clear Access Type on its row first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(upcomingHostedWords(3), 'this plan hosts 3 upcoming events — clear Access Type on their rows first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hostedChargeWords(1), 'this plan hosts an upcoming event — a charge hosts none; clear Access Type on its row first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hostedChargeWords(3), 'this plan hosts 3 upcoming events — a charge hosts none; clear Access Type on their rows first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hostedRowLostWords(1, '2031-07-11'), 'the hosted event on 2031-07-11 would lose its row — clear Access Type there first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hostedRowLostWords(3, '2031-07-03'), '3 upcoming hosted events would lose their rows, the first on 2031-07-03 — clear Access Type there first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(upcomingHostedWords(2), 'this plan hosts 2 upcoming events — clear Access Type on their rows first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hostedChargeWords(12), 'this plan hosts 12 upcoming events — a charge hosts none; clear Access Type on their rows first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hostedRowLostWords(2, '2031-07-11'), '2 upcoming hosted events would lose their rows, the first on 2031-07-11 — clear Access Type there first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // HOST's head is read from HOST_HEADS, four times, and typed in none of the three sentences.
  const rules = code(HOSTED);
  const block = rules.slice(rules.indexOf('export interface HeldHost {'), rules.indexOf('export const HOSTED_STATES ='));
  assert.ok(block.length > 0 && rules.indexOf('export interface HeldHost {') > rules.indexOf('export const movedBeforeCutoffWords ='), 'the block stands beside the hosting words, before the states');
  assert.equal(count(block, '${HOST_HEADS[0]}'), 4);
  assert.doesNotMatch(block, /\bHOST\b/, 'the head is never retyped');
  assert.deepEqual([...block.matchAll(/^export (?:interface|type|const|function) (\w+)/gm)].map((m) => m[1]), ['HeldHost', 'HostRows', 'HostKeepField', 'upcomingHostedWords', 'hostedChargeWords', 'hostedRowLostWords', 'hostedPlanWords', 'hostKeptOf']);

  // Nothing held → kept, whatever the plan is after.
  for (const after of [rowsOf(false, false), rowsOf(true, false), rowsOf(true, true), rowsOf(true, true, ['some-other-event'])]) assert.deepEqual(hostKeptOf([], after), { ok: true });
  // Every held event still on a row → kept — whatever else is on a row beside them.
  assert.deepEqual(hostKeptOf(THREE, rowsOf(true, true, [...ALL_THREE, 'some-other-event'])), { ok: true });
  assert.deepEqual(hostKeptOf(THREE.slice(0, 1), rowsOf(true, true, ['h-late'])), { ok: true });
  // The plan is not on → is_active; every held event is lost, whatever ids it is handed.
  assert.deepEqual(hostKeptOf(THREE.slice(0, 1), rowsOf(false, true)), { ok: false, field: 'is_active', words: upcomingHostedWords(1) });
  assert.deepEqual(hostKeptOf(THREE, rowsOf(false, true, ALL_THREE)), { ok: false, field: 'is_active', words: upcomingHostedWords(3) });
  // The plan is no stop → role; every held event is lost.
  assert.deepEqual(hostKeptOf(THREE.slice(0, 1), rowsOf(true, false)), { ok: false, field: 'role', words: hostedChargeWords(1) });
  assert.deepEqual(hostKeptOf(THREE, rowsOf(true, false, ALL_THREE)), { ok: false, field: 'role', words: hostedChargeWords(3) });
  // One of three lost → hosted, said for one, with its day.
  assert.deepEqual(hostKeptOf(THREE, rowsOf(true, true, ['h-late', 'h-early'])), { ok: false, field: 'hosted', words: 'the hosted event on 2031-07-11 would lose its row — clear Access Type there first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // Two of three lost → the count lost, and the EARLIEST lost day — h-late is handed in first, and its day is the later one.
  assert.deepEqual(hostKeptOf(THREE, rowsOf(true, true, ['h-early'])), { ok: false, field: 'hosted', words: '2 upcoming hosted events would lose their rows, the first on 2031-07-11 — clear Access Type there first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(hostKeptOf(THREE, rowsOf(true, true)), { ok: false, field: 'hosted', words: hostedRowLostWords(3, '2031-07-03') });
  // The order: not on, before no stop, before a row lost.
  const fieldOf = (kept: ReturnType<typeof hostKeptOf>): string | null => (kept.ok ? null : kept.field);
  assert.deepEqual([rowsOf(false, false), rowsOf(false, true), rowsOf(true, false), rowsOf(true, true)].map((after) => fieldOf(hostKeptOf(THREE, after))), ['is_active', 'is_active', 'role', 'hosted']);
  const decision = flat(block.slice(block.indexOf('export function hostKeptOf(')));
  assert.ok(decision.startsWith('export function hostKeptOf(held: readonly HeldHost[], after: HostRows): { readonly ok: true } | { readonly ok: false; readonly field: HostKeepField; readonly words: string } {'));
  inOrder(decision, [
    'const lost = !after.on || !after.stop ? held : held.filter((h) => !after.ids.has(h.id));',
    'if (lost.length === 0) return { ok: true };',
    "if (!after.on) return { ok: false, field: 'is_active', words: upcomingHostedWords(lost.length) };",
    "if (!after.stop) return { ok: false, field: 'role', words: hostedChargeWords(lost.length) };",
    'const first = lost.reduce((earliest, h) => (h.day < earliest.day ? h : earliest));',
    "return { ok: false, field: 'hosted', words: hostedRowLostWords(lost.length, first.day) };",
  ], 'the decision');
});

// ── T2 · ON A ROW ──────────────────────────────────────────────────────────────────────────────────────────────────

test('T2 ON A ROW (RUN hostedOnRowOf over made-up plans): its own figure → on; no figure and no lines → not; a costed line → on; an account-only line → on; an own figure with an account-only line → the plan’s own alone; an own figure with a costed line → the line’s alone; a line with neither → not; ended before the day, the day removed, an event off the clock → not; an all-day plan → on, no stop, no ids; a costed line beside an account-only one → both; a zone that is not one and a code the chart cannot read → not, and no throw; a line named by `without`; a one-off whose instant is on another UTC day than its own; a null plan → not on; a role outside the six thrown by name', () => {
  assert.equal(new Date(`${WED}T00:00:00.000Z`).getUTCDay(), 3, '2031-05-14 is a Wednesday');
  assert.deepEqual(instantToZoned(new Date(AT), ZONE), { date: WED, time: '07:30' }, 'the event is at the plan’s clock on that day');
  const own = [ev('e-own', AT)];
  // Its own figure and no lines → on. No figure and no lines → the sheet draws no row.
  assert.deepEqual(said(hostedOnRowOf(plan(FIGURE), own)), { on: true, stop: true, ids: ['e-own'] });
  assert.deepEqual(said(hostedOnRowOf(plan(), own)), { on: true, stop: true, ids: [] });
  // A line with an amount and an account → on. A line with an account and no amount → on: the sheet draws its open row.
  assert.deepEqual(onRow(plan({ steps: [line('L1', COSTED)] }), [ev('e-line', AT, 'L1')]), ['e-line']);
  assert.deepEqual(onRow(plan({ steps: [line('L1', ACCOUNT_ONLY)] }), [ev('e-line', AT, 'L1')]), ['e-line']);
  // With its own figure in force: an account-only line draws no row — the plan's own does. With a costed line: the line's does, the plan's own does not.
  const both = [ev('e-own', AT), ev('e-line', AT, 'L1')];
  assert.deepEqual(onRow(plan({ ...FIGURE, steps: [line('L1', ACCOUNT_ONLY)] }), both), ['e-own']);
  assert.deepEqual(onRow(plan({ ...FIGURE, steps: [line('L1', COSTED)] }), both), ['e-line']);
  // A line with neither → no row, its own or the plan's.
  assert.deepEqual(onRow(plan({ steps: [line('L1')] }), both), []);
  // The plan ends before the day; that day removed; an event off the plan's clock.
  assert.deepEqual(onRow(plan({ ...FIGURE, end_date: day('2031-05-13') }), own), []);
  assert.deepEqual(onRow(plan({ ...FIGURE, end_date: day(WED) }), own), ['e-own'], 'its last day is still a day of it');
  assert.deepEqual(onRow(plan({ ...FIGURE, removed_days: [day(WED)] }), own), []);
  assert.deepEqual(onRow(plan({ ...FIGURE, removed_days: [day('2031-05-13')] }), own), ['e-own']);
  assert.deepEqual(onRow(plan(FIGURE), [ev('e-off', '2031-05-14T02:45:00.000Z')]), []);
  // An all-day plan: on, no stop — and no event on a row, though the sheet draws its charge that day.
  assert.deepEqual(said(hostedOnRowOf(plan({ ...FIGURE, role: 'all_day' }), own)), { on: true, stop: false, ids: [] });
  // Two lines, one costed and one account-only → the account-only one's is on a row, beside the costed one's.
  assert.deepEqual(onRow(plan({ steps: [line('L1', COSTED), line('L2', { ...ACCOUNT_ONLY, step_order: 1 })] }), [ev('e-costed', AT, 'L1'), ev('e-open', AT, 'L2')]), ['e-costed', 'e-open']);
  // A zone that is not one, and a code the chart cannot read: the builders place nothing — and nothing is thrown.
  assert.deepEqual(onRow(plan({ ...FIGURE, timezone: 'Nowhere/Made_Up' }), own), []);
  assert.deepEqual(onRow(plan({ budget_amount: 18, coa_code: 'Q-77' }), own), []);
  assert.deepEqual(onRow(plan({ steps: [line('L1', { budget_amount: 9, coa_code: 'Q-77' })] }), [ev('e-line', AT, 'L1')]), []);
  assert.deepEqual(onRow(plan({ steps: [line('L1', { budget_amount: null, coa_code: 'Q-77' })] }), [ev('e-line', AT, 'L1')]), []);
  // A costed line named by `without` → its event is on no row; with an own figure there, the plan's own is.
  assert.deepEqual(onRow(plan({ steps: [line('L1', COSTED)] }), [ev('e-line', AT, 'L1')], 'L1'), []);
  assert.deepEqual(onRow(plan({ ...FIGURE, steps: [line('L1', COSTED)] }), both, 'L1'), ['e-own']);
  assert.deepEqual(onRow(plan({ ...FIGURE, steps: [line('L1', COSTED)] }), both, 'no-such-line'), ['e-line'], 'a line the plan does not hold changes nothing');
  // A one-off in a zone behind UTC: 21:00 on 2031-05-20 there is 06:30Z on the 21st — its row is the 20th's, and it is on it.
  const evening = plan({ ...FIGURE, schedule_rrule: once('21:00'), timezone: BEHIND, start_date: day('2031-05-20'), end_date: day('2031-05-20'), start_time: clockOf('21:00'), end_time: clockOf('22:00') });
  assert.deepEqual(instantToZoned(new Date('2031-05-21T06:30:00.000Z'), BEHIND), { date: '2031-05-20', time: '21:00' });
  assert.deepEqual(onRow(evening, [ev('e-evening', '2031-05-21T06:30:00.000Z')]), ['e-evening']);
  // And one in a zone ahead of it: 01:00 on 2031-05-21 there is 11:00Z on the 20th.
  const small = plan({ ...FIGURE, schedule_rrule: once('01:00'), timezone: AHEAD, start_date: day('2031-05-21'), end_date: day('2031-05-21'), start_time: clockOf('01:00'), end_time: clockOf('02:00') });
  assert.deepEqual(instantToZoned(new Date('2031-05-20T11:00:00.000Z'), AHEAD), { date: '2031-05-21', time: '01:00' });
  assert.deepEqual(onRow(small, [ev('e-small', '2031-05-20T11:00:00.000Z')]), ['e-small']);
  // Events days apart are asked in one pass — each by its own key.
  assert.deepEqual(onRow(plan(FIGURE), [ev('e-far', '2031-06-30T01:45:00.000Z'), ev('e-own', AT), ev('e-off', '2031-06-02T01:44:00.000Z')]), ['e-far', 'e-own']);
  // A null plan — the loader reads no such plan → not on, no stop, nothing on a row. No events asked of → on, its stop, none.
  assert.deepEqual(said(hostedOnRowOf(null, own)), { on: false, stop: false, ids: [] });
  assert.deepEqual(said(hostedOnRowOf(plan(FIGURE), [])), { on: true, stop: true, ids: [] });
  assert.deepEqual(said(hostedOnRowOf(plan({ ...FIGURE, role: 'all_day' }), [])), { on: true, stop: false, ids: [] });
  // A role outside the six is thrown by name — never read as a stop, or as a charge.
  assert.throws(() => hostedOnRowOf(plan({ ...FIGURE, role: 'feast' }), own), { message: 'hostKeep: routine plan-kiln carries role "feast" — not one of the six' });
});

// ── T3 · KEPT ACROSS A WRITE ───────────────────────────────────────────────────────────────────────────────────────

/** What is held before a write, as hostedRowsHeld builds it: the events on a row, each with its local day in the plan's zone. */
const heldOf = (before: SheetPlan, events: readonly Ev[]): HeldHost[] => {
  const rows = hostedOnRowOf(before, events);
  return events.filter((e) => rows.ids.has(e.id)).map((e) => ({ id: e.id, day: instantToZoned(e.occurrence_at, before.row.timezone).date }));
};
/** The rule across a write: held on the plan as it was, then asked of the plan as it is — the events as they stand after it, the line the plan is read without. */
const across = (before: SheetPlan, after: SheetPlan | null, events: readonly Ev[], then: { readonly events?: readonly Ev[]; readonly without?: string } = {}): ReturnType<typeof hostKeptOf> =>
  hostKeptOf(heldOf(before, events), hostedOnRowOf(after, then.events ?? events, then.without));
const KEPT = { ok: true } as const;
const lost = (n: number, first: string) => ({ ok: false, field: 'hosted', words: hostedRowLostWords(n, first) }) as const;

test('T3 KEPT ACROSS A WRITE (RUN hostedOnRowOf before and after, then hostKeptOf): the end date moved before the hosted day → lost, that day named; moved later → kept; weekly on another weekday → lost, on that weekday → kept; turned off → is_active; made all day → role; its own figure cleared → lost; a costed line added to a plan hosted on its own row → lost, an account-only one → kept; a line archived → lost; a line’s account and amount cleared → lost, its amount alone → kept; the only costed line’s amount cleared under an own figure → the account-only line’s event lost; the clock moved and the event read at its new instant → kept, at its old one → lost; three events and the end moved before two → two lost, the earlier named; an event on no row before → nothing held; a name changed → kept', () => {
  const own = [ev('e-own', AT)];
  const hosted = plan(FIGURE);
  assert.deepEqual(heldOf(hosted, own), [{ id: 'e-own', day: WED }]);
  // The end date moved before the hosted day → lost, that day named. Moved later, or onto the day → kept.
  assert.deepEqual(across(hosted, plan({ ...FIGURE, end_date: day('2031-05-13') }), own), { ok: false, field: 'hosted', words: 'the hosted event on 2031-05-14 would lose its row — clear Access Type there first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(across(hosted, plan({ ...FIGURE, end_date: day('2031-05-20') }), own), KEPT);
  assert.deepEqual(across(hosted, plan({ ...FIGURE, end_date: day(WED) }), own), KEPT);
  // The start date moved past it → lost.
  assert.deepEqual(across(hosted, plan({ ...FIGURE, start_date: day('2031-05-15') }), own), lost(1, WED));
  // Weekly on another weekday → lost; weekly on that weekday → kept.
  assert.deepEqual(across(hosted, plan({ ...FIGURE, schedule_rrule: weekly('TH', '07:30') }), own), lost(1, WED));
  assert.deepEqual(across(hosted, plan({ ...FIGURE, schedule_rrule: weekly('WE', '07:30') }), own), KEPT);
  // Turned off: the loader reads no such plan after. Made all day: a charge hosts none.
  assert.deepEqual(across(hosted, null, own), { ok: false, field: 'is_active', words: 'this plan hosts an upcoming event — clear Access Type on its row first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(across(hosted, plan({ ...FIGURE, role: 'all_day' }), own), { ok: false, field: 'role', words: 'this plan hosts an upcoming event — a charge hosts none; clear Access Type on its row first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // Its own figure cleared — the amount, the account with it or not: the sheet draws no row.
  assert.deepEqual(across(hosted, plan(), own), lost(1, WED));
  assert.deepEqual(across(hosted, plan({ budget_amount: null, coa_code: '6240' }), own), lost(1, WED));
  // A costed line added to a plan hosted on its own row → the figure is the lines' now, and the plan's own row goes. An account-only line added there → kept.
  assert.deepEqual(across(hosted, plan({ ...FIGURE, steps: [line('L1', COSTED)] }), own), lost(1, WED));
  assert.deepEqual(across(hosted, plan({ ...FIGURE, steps: [line('L1', ACCOUNT_ONLY)] }), own), KEPT);
  assert.deepEqual(across(hosted, plan({ ...FIGURE, steps: [line('L1')] }), own), KEPT);
  // A line archived: the plan read WITHOUT it.
  const lined = plan({ steps: [line('L1', COSTED), line('L2', { ...COSTED, step_order: 1 })] });
  const onLine = [ev('e-line', AT, 'L1')];
  assert.deepEqual(across(lined, lined, onLine, { without: 'L1' }), lost(1, WED));
  assert.deepEqual(across(lined, lined, onLine, { without: 'L2' }), KEPT, 'another line archived takes nothing from this one');
  // A line's account and amount cleared → lost; its amount alone cleared → kept: the sheet draws its open row.
  const one = plan({ steps: [line('L1', COSTED)] });
  assert.deepEqual(across(one, plan({ steps: [line('L1')] }), onLine), lost(1, WED));
  assert.deepEqual(across(one, plan({ steps: [line('L1', { budget_amount: null, coa_code: COSTED.coa_code })] }), onLine), KEPT);
  // The only costed line's amount cleared under an own figure: the figure is the plan's own again, and the account-only line's open row goes.
  const mixed = plan({ ...FIGURE, steps: [line('L1', COSTED), line('L2', { ...ACCOUNT_ONLY, step_order: 1 })] });
  const onOpen = [ev('e-open', AT, 'L2')];
  assert.deepEqual(heldOf(mixed, onOpen), [{ id: 'e-open', day: WED }]);
  assert.deepEqual(across(mixed, plan({ ...FIGURE, steps: [line('L1', { budget_amount: null, coa_code: COSTED.coa_code }), line('L2', { ...ACCOUNT_ONLY, step_order: 1 })] }), onOpen), lost(1, WED));
  // The clock moved — 09:00 is 03:15Z: the event read at its new instant → kept; read at its old one → lost.
  const later = plan({ ...FIGURE, schedule_rrule: daily('09:00'), start_time: clockOf('09:00'), end_time: clockOf('10:00') });
  assert.deepEqual(across(hosted, later, own, { events: [ev('e-own', '2031-05-14T03:15:00.000Z')] }), KEPT);
  assert.deepEqual(across(hosted, later, own), lost(1, WED));
  // An event that is gone after the write is on no row.
  assert.deepEqual(across(hosted, hosted, own, { events: [] }), lost(1, WED));
  // Three events, handed in no order of their days, and the end moved before two → two lost, the earlier of the two named.
  const three = [ev('e-18', '2031-05-18T01:45:00.000Z'), ev('e-14', AT), ev('e-16', '2031-05-16T01:45:00.000Z')];
  assert.deepEqual(heldOf(hosted, three).map((h) => h.day), ['2031-05-18', WED, '2031-05-16']);
  assert.deepEqual(across(hosted, plan({ ...FIGURE, end_date: day('2031-05-15') }), three), { ok: false, field: 'hosted', words: '2 upcoming hosted events would lose their rows, the first on 2031-05-16 — clear Access Type there first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(across(hosted, null, three), { ok: false, field: 'is_active', words: 'this plan hosts 3 upcoming events — clear Access Type on their rows first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(across(hosted, plan({ ...FIGURE, role: 'all_day' }), three), { ok: false, field: 'role', words: 'this plan hosts 3 upcoming events — a charge hosts none; clear Access Type on their rows first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // An event on no row before → nothing is held, and any write goes: no change is its to lose.
  const bare = plan();
  assert.deepEqual(heldOf(bare, own), []);
  for (const after of [null, plan({ role: 'all_day' }), plan({ end_date: day('2031-05-02') }), plan({ steps: [line('L1', COSTED)] })]) assert.deepEqual(across(bare, after, own), KEPT);
  assert.deepEqual(across(hosted, plan({ ...FIGURE, end_date: day('2031-05-13') }), [ev('e-off', '2031-05-14T02:45:00.000Z')]), KEPT, 'an event off the clock was on no row');
  // A name changed, the money changed, a later end → kept.
  assert.deepEqual(across(hosted, plan({ ...FIGURE, name: 'Kiln Hour, renamed (made up)' }), own), KEPT);
  assert.deepEqual(across(hosted, plan({ budget_amount: 31, coa_code: '6410' }), own), KEPT);
});

// ── T4 · hostKeep.ts ───────────────────────────────────────────────────────────────────────────────────────────────

type Call = { readonly model: string; readonly method: string; readonly where: unknown; readonly select: unknown; readonly orderBy: unknown };
type Tx = Parameters<typeof hostedRowsHeld>[0];
interface DbRoutine {
  id: string; user_id: string; entity_id: string; name: string; is_active: boolean; role: string; budget_amount: number | null; coa_code: string | null;
  schedule_rrule: string; timezone: string; start_date: Date | null; end_date: Date | null; removed_days: Date[];
  start_time: Date | null; end_time: Date | null; covers_from: Date | null; covers_to: Date | null;
}
interface DbLine { id: string; routine_id: string; user_id: string; is_active: boolean; budget_amount: number | null; coa_code: string | null; step_order: number; activity: string; time_of_day: Date | null; duration_minutes: number | null }
interface DbEvent { id: string; user_id: string; routine_id: string | null; step_id: string | null; occurrence_at: Date; mode: string; spots: number | null; rsvp_by: Date | null; invite: string | null; guests: number }
interface DbBook { id: string; userId: string; name: string; entity_type: string }
interface Db { routines: DbRoutine[]; lines: DbLine[]; events: DbEvent[]; books: DbBook[] }

/** Does a row meet a `where`? Equality, `{ in: [...] }` and OR — the only shapes hostKeep.ts and the sheet's loader ask. Any other is refused by name: the stand-in never guesses. */
function meets(held: object, where: unknown): boolean {
  const fields = held as Readonly<Record<string, unknown>>;
  return Object.entries(where as Readonly<Record<string, unknown>>).every(([key, want]) => {
    if (key === 'OR') return (want as readonly unknown[]).some((one) => meets(held, one));
    if (want !== null && typeof want === 'object' && !(want instanceof Date)) {
      const asked = want as Readonly<Record<string, unknown>>;
      if (Object.keys(asked).length === 1 && Array.isArray(asked.in)) return asked.in.includes(fields[key]);
      throw new Error(`the stand-in answers no ${key}: ${JSON.stringify(want)}`);
    }
    return fields[key] === want;
  });
}
/** A hand-made transaction client over a hand-made database: each read answered by its own `where`, and recorded. It has no write. */
function standIn(db: Db, calls: Call[]): Tx {
  const note = (model: string, method: string, args: { where?: unknown; select?: unknown; orderBy?: unknown }): void => { calls.push({ model, method, where: args.where, select: args.select, orderBy: args.orderBy }); };
  const tx = {
    operations_routine_steps: {
      findMany: async (args: { where: unknown; select: unknown }) => { note('operations_routine_steps', 'findMany', args); return db.lines.filter((l) => meets(l, args.where)).map((l) => ({ id: l.id })); },
    },
    [EVENTS]: {
      findMany: async (args: { where: unknown; select: Readonly<Record<string, unknown>>; orderBy?: unknown }) => {
        note(EVENTS, 'findMany', args);
        const found = db.events.filter((e) => meets(e, args.where));
        if (args.orderBy !== undefined) found.sort((a, b) => a.occurrence_at.getTime() - b.occurrence_at.getTime() || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
        return found.map((e) => Object.fromEntries(Object.keys(args.select).map((key) => [key, key === '_count' ? { guests: e.guests } : (e as unknown as Readonly<Record<string, unknown>>)[key]])));
      },
    },
    operations_routines: {
      findFirst: async (args: { where: unknown; select: unknown }) => { note('operations_routines', 'findFirst', args); const found = db.routines.find((r) => meets(r, args.where)); return found === undefined ? null : { entity_id: found.entity_id }; },
      // The sheet's loader: the plans the `where` names, each with the lines its own select's `where` names.
      findMany: async (args: { where: unknown; select: { readonly steps: { readonly where: unknown } } }) => { note('operations_routines', 'findMany', args); return db.routines.filter((r) => meets(r, args.where)).map((r) => ({ ...r, steps: db.lines.filter((l) => l.routine_id === r.id && meets(l, args.select.steps.where)) })); },
    },
    entities: {
      findFirst: async (args: { where: unknown; select: unknown }) => { note('entities', 'findFirst', args); const found = db.books.find((b) => meets(b, args.where)); return found === undefined ? null : { id: found.id, name: found.name, entity_type: found.entity_type }; },
    },
  };
  return tx as unknown as Tx;
}
const dbRoutine = (over: Partial<DbRoutine> = {}): DbRoutine => ({
  id: PLAN, user_id: USER, entity_id: BOOK.id, name: 'Kiln Hour (made up)', is_active: true, role: 'place', ...FIGURE,
  schedule_rrule: daily('07:30'), timezone: ZONE, start_date: day('2031-05-01'), end_date: null, removed_days: [],
  start_time: clockOf('07:30'), end_time: clockOf('08:30'), covers_from: null, covers_to: null, ...over,
});
const dbLine = (id: string, over: Partial<DbLine> = {}): DbLine => ({ id, routine_id: PLAN, user_id: USER, is_active: true, budget_amount: null, coa_code: null, step_order: 0, activity: `${id} (made up)`, time_of_day: null, duration_minutes: null, ...over });
const dbEvent = (id: string, at: string, over: Partial<DbEvent> = {}): DbEvent => ({ id, user_id: USER, routine_id: PLAN, step_id: null, occurrence_at: new Date(at), mode: 'open', spots: null, rsvp_by: null, invite: null, guests: 0, ...over });
const dbOf = (over: Partial<Db> = {}): Db => ({ routines: [dbRoutine()], lines: [], events: [], books: [{ id: BOOK.id, userId: USER, name: BOOK.name, entity_type: BOOK.entity_type }], ...over });
/** The clock of every run below: 07:30 on the plan's clock on Monday 2031-05-12 — to the millisecond, the instant of that day's occurrence. */
const NOW = new Date('2031-05-12T01:45:00.000Z');
const namesOf = (calls: readonly Call[]): string[] => calls.map((c) => `${c.model}.${c.method}`);
/** What a refused keep says — or the test fails: it was kept. */
const refusedOf = async (run: Promise<unknown>): Promise<{ readonly field: string; readonly words: string }> => {
  try { await run; } catch (error) { if (error instanceof StopKeepRefused) return { field: error.field, words: error.words }; throw error; }
  return assert.fail('it was kept — nothing was thrown');
};
/** Held before a write, the write made by hand on the stand-in's rows, then the keep — as a handler's transaction runs them. */
const written = async (db: Db, write: (db: Db) => void, without?: string): Promise<void> => {
  const tx = standIn(db, []);
  const held = await hostedRowsHeld(tx, USER, PLAN, NOW);
  assert.ok(held.length > 0, 'the run holds an event before its write');
  write(db);
  await keepHostedRows(tx, USER, PLAN, held, without);
};

test('T4 hostKeep.ts, by content: every read by user_id (the book by userId); the plan through loadRoutineBudgetInputs itself, its default read, and the sheet’s two builders; no figure read and no routinePlanned called; hostedRowsHeld reads nothing more when no event is upcoming; hostedRowsKept reads nothing when none is held, returns the rule’s answer and throws nothing; keepHostedRows is hostedRowsKept, then the throw; no write in the file; four routes import it and no file under src/components; hostedEvents.ts still imports stopRecord.ts alone', () => {
  const src = flat(code(HOSTKEEP));
  // Its imports: the sheet's own names, and nothing of a browser.
  assert.deepEqual(code(HOSTKEEP).split('\n').filter((l) => /^import\b/.test(l)), [
    "import type { Prisma } from '@prisma/client';",
    "import { buildRoutineBudgetLines, occurrenceKey } from '@/lib/budget/days';",
    "import { buildRoutineOpenLines } from '@/lib/budget/openLines';",
    "import { toReportEntity, toRoutinePlanInput, utcDay, type EntityRow } from '@/lib/budget/reportInputs';",
    "import { instantToZoned } from '@/lib/time';",
    "import { hostKeptOf, type HeldHost, type HostKeepField, type HostRows, type HostedEventDbRow } from './hostedEvents';",
    "import { loadRoutineBudgetInputs, type LoadedRoutineBudgetInput } from './routineBudgetInputs';",
    "import { isStop, isStopRole } from './stopRole';",
  ]);
  assert.deepEqual([...code(HOSTKEEP).matchAll(/^export (?:async function|function|class|type|interface) (\w+)/gm)].map((m) => m[1]), ['StopKeepRefused', 'PlanHostedEvent', 'SheetPlan', 'planHostedEvents', 'hostedOnRowOf', 'hostedRowsHeld', 'hostedRowsKept', 'keepHostedRows']);
  // EVERY READ IS THE CALLER'S: five reads on the transaction's client, each naming user_id — the book, userId — and the loader handed the caller's id.
  const reads = [...src.matchAll(/\btx\.(\w+)\.(\w+)\(\{ where: \{ (.*?) \}, select: /g)].map((m) => [m[1], m[2], m[3]]);
  assert.deepEqual(reads, [
    ['operations_routine_steps', 'findMany', 'routine_id: routineId, user_id: userId'],
    [EVENTS, 'findMany', 'user_id: userId, OR: [{ routine_id: routineId }, ...(lineIds.length > 0 ? [{ step_id: { in: lineIds } }] : [])]'],
    ['operations_routines', 'findFirst', 'id: routineId, user_id: userId'],
    ['entities', 'findFirst', 'id: routine.entity_id, userId'],
    [EVENTS, 'findMany', 'id: { in: held.map((h) => h.id) }, user_id: userId'],
  ]);
  assert.equal(count(src, 'tx.'), 5, 'the transaction’s client is read five times, and handed once to the loader');
  assert.equal(count(src, 'loadRoutineBudgetInputs(tx, userId, routine.entity_id)'), 1, 'the loader itself, its default read — the book’s active plans, each with its active lines');
  assert.doesNotMatch(src, /includeInactive|is_active/, 'no second reading of what is on: the loader’s default decides');
  assert.doesNotMatch(src, /\bprisma\.|lib\/prisma/, 'no client of its own — the transaction’s is handed in');
  // The events' read: the eight columns HostedEventDbRow names and the count of each one's guests, earliest first; the lines read active or archived.
  const events = flat(functionBody(code(HOSTKEEP), 'planHostedEvents') ?? assert.fail('no planHostedEvents'));
  assert.ok(events.includes('select: { id: true, routine_id: true, step_id: true, occurrence_at: true, mode: true, spots: true, rsvp_by: true, invite: true, _count: { select: { guests: true } } },'));
  assert.ok(events.includes("orderBy: [{ occurrence_at: 'asc' }, { id: 'asc' }],"));
  // ON A ROW: the row through the sheet's mapping and its two builders, the keys both built, the event's own key — and nothing else.
  const placing = flat(functionBody(code(HOSTKEEP), 'hostedOnRowOf') ?? assert.fail('no hostedOnRowOf'));
  inOrder(placing, [
    'if (plan === null) return { on: false, stop: false, ids: new Set<string>() };',
    'if (!isStopRole(row.role)) throw new Error(`hostKeep: routine ${row.id} carries role ${JSON.stringify(row.role)} — not one of the six`);',
    'const stop = isStop(row.role);',
    'if (!stop || events.length === 0) return { on: true, stop, ids: new Set<string>() };',
    'const read = without === undefined ? row : { ...row, steps: row.steps.filter((s) => s.id !== without) };',
    'const input = [toRoutinePlanInput(read, toReportEntity(book))];',
    'const from = utcDay(new Date(Math.min(...instants) - DAY_MS));',
    'const to = utcDay(new Date(Math.max(...instants) + DAY_MS));',
    '...buildRoutineBudgetLines(input, from, to).lines.map((line) => line.sourceId),',
    '...buildRoutineOpenLines(input, from, to).open.map((line) => line.sourceId),',
    'keys.has(occurrenceKey({ routineId: row.id, lineId: e.step_id, instant: e.occurrence_at }))',
  ], 'hostedOnRowOf');
  assert.doesNotMatch(placing, /\btx\b|await /, 'the placing is pure — it reads nothing');
  // No figure is read and no plan is costed here: the builders decide which occurrences there are.
  assert.doesNotMatch(src, /routinePlanned|budget_amount|budgetAmount|coa_code|coaCode|\bcents\b|notPlaced/);
  assert.doesNotMatch(src, /\bcatch\b|\?\?/, 'nothing is caught, and nothing is put in a missing value’s place');
  // The plan as the sheet reads it: the routine by id AND the caller, its book by id AND the caller — else thrown by name — then the loader.
  const reader = src.slice(src.indexOf('async function sheetPlanOf('), src.indexOf('export async function hostedRowsHeld('));
  inOrder(reader, [
    'const routine = await tx.operations_routines.findFirst({ where: { id: routineId, user_id: userId }, select: { entity_id: true } });',
    'if (routine === null) return null;',
    'const book = await tx.entities.findFirst({ where: { id: routine.entity_id, userId }, select: { id: true, name: true, entity_type: true } });',
    "if (book === null) throw new Error(`hostKeep: routine ${routineId} names a book that is not the caller's`);",
    'const row = (await loadRoutineBudgetInputs(tx, userId, routine.entity_id)).find((r) => r.id === routineId);',
    'return row === undefined ? null : { row, book };',
  ], 'the plan as the sheet reads it');
  assert.equal(count(src, 'sheetPlanOf('), 3, 'one private reader — declared, and asked before the write and after it');
  assert.doesNotMatch(code(HOSTKEEP), /export (?:async )?function sheetPlanOf/, 'private');
  // BEFORE: upcoming is after `now`, strictly; none upcoming → an empty list before anything more is read.
  const before = flat(functionBody(code(HOSTKEEP), 'hostedRowsHeld') ?? assert.fail('no hostedRowsHeld'));
  inOrder(before, [
    'const upcoming = (await planHostedEvents(tx, userId, routineId)).filter((e) => e.occurrence_at.getTime() > now.getTime());',
    'if (upcoming.length === 0) return [];',
    'const plan = await sheetPlanOf(tx, userId, routineId);',
    'const rows = hostedOnRowOf(plan, upcoming);',
    'return upcoming.filter((e) => rows.ids.has(e.id)).map((e) => ({ id: e.id, day: instantToZoned(e.occurrence_at, plan.row.timezone).date }));',
  ], 'hostedRowsHeld');
  assert.doesNotMatch(src, /new Date\(\)|Date\.now\(/, 'no clock of its own: `now` is the handler’s, handed in');
  // AFTER: none held → kept, before any read; else the held events read AGAIN, the plan as it is now, and the one rule's answer — RETURNED: hostedRowsKept throws nothing.
  const after = flat(functionBody(code(HOSTKEEP), 'hostedRowsKept') ?? assert.fail('no hostedRowsKept'));
  assert.ok(after.startsWith('export async function hostedRowsKept(tx: Tx, userId: string, routineId: string, held: readonly HeldHost[], without?: string): Promise<ReturnType<typeof hostKeptOf>> {'), 'its answer is hostKeptOf’s own');
  inOrder(after, [
    'if (held.length === 0) return { ok: true };',
    'const events = await tx.operations_hosted_events.findMany({ where: { id: { in: held.map((h) => h.id) }, user_id: userId }, select: { id: true, step_id: true, occurrence_at: true } });',
    'return hostKeptOf(held, hostedOnRowOf(await sheetPlanOf(tx, userId, routineId), events, without));',
  ], 'hostedRowsKept');
  assert.ok(after.endsWith('return hostKeptOf(held, hostedOnRowOf(await sheetPlanOf(tx, userId, routineId), events, without)); }'), 'the decision is what it returns, and the last thing it does');
  assert.doesNotMatch(after, /\bthrow\b|StopKeepRefused/, 'it returns its answer and throws nothing');
  // keepHostedRows IS hostedRowsKept, then the throw — and nothing else: no read of its own, no second decision.
  assert.equal(after, KEPT_FN);
  assert.equal(flat(functionBody(code(HOSTKEEP), 'keepHostedRows') ?? assert.fail('no keepHostedRows')), KEEP_FN);
  assert.deepEqual([count(src, 'hostKeptOf('), count(src, 'throw new StopKeepRefused('), count(src, 'hostedRowsKept(')], [1, 1, 2], 'the one rule is asked in one place, and its refusal thrown in one');
  // IT WRITES NOTHING.
  assert.doesNotMatch(src, /\.(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\(|\$executeRaw|\$queryRaw|\$transaction/);
  // Who imports it: the four routes that ask the rule — and no file of the browser.
  const src_ = filesUnder('src').filter((f) => !/\.test\.tsx?$/.test(f));
  assert.ok(src_.length > 1000 && src_.includes(HOSTKEEP), 'the census reads src');
  assert.deepEqual(src_.filter((f) => f !== HOSTKEEP && /operations\/hostKeep'|\.\/hostKeep'/.test(code(f))), [PATCH, ADD, MOVE, LINE]);
  assert.deepEqual(filesUnder('src/components').filter((f) => whole(f).includes('hostKeep')), [], 'no file under src/components names it');
  assert.deepEqual(src_.filter((f) => f.startsWith('src/app/') && !f.startsWith('src/app/api/') && whole(f).includes('hostKeep')), [], 'and no page');
  // The hosting rules stay pure: one import, as before — the decision and its words are theirs, the reads are not.
  assert.deepEqual(code(HOSTED).split('\n').filter((l) => /^import\b/.test(l)).map((l) => l.trimEnd()), ["import { STOP_KINDS, holdsControl, instantOf } from './stopRecord'; import { HOST_HEADS } from './ledgerColumns';"]); // SHEETWORDS-01 (2026-12-21): re-pointed — and HOST_HEADS from ledgerColumns.ts, the leaf that imports nothing, on the same line; stopRecord.ts's alone until then
  assert.doesNotMatch(code(HOSTED), /hostKeep|@prisma|\btx\b/);
});

test('T4 hostKeep.ts, RUN over a hand-made transaction client: hostedRowsHeld holds the caller’s upcoming events that are on a row, each with its local day in the plan’s zone — not a past one, not one at exactly now, not one off the clock, not another caller’s, not an archived line’s; nothing upcoming → two reads and no more; keepHostedRows with none held reads nothing; after a write it reads the held events again by id AND the caller and the plan as it is now — kept, or StopKeepRefused by name; hostedRowsKept makes the same reads and RETURNS the rule’s answer — kept, or its field and its words — and throws nothing; a book that is not the caller’s is thrown by name', async () => {
  // BEFORE A WRITE. Five events of the plan: one past, one at exactly now, one ahead on the clock, one ahead off it, one another caller's.
  const events = [
    dbEvent('e-past', '2031-05-10T01:45:00.000Z'),
    dbEvent('e-now', NOW.toISOString()),
    dbEvent('e-next', AT),
    dbEvent('e-off', '2031-05-15T04:00:00.000Z'),
    dbEvent('e-theirs', '2031-05-16T01:45:00.000Z', { user_id: OTHER }),
  ];
  // Each of the first three is on a row of the sheet, and so is the other caller's instant: only the clock and the caller tell them apart.
  assert.deepEqual(onRow(plan(FIGURE), events.map((e) => ev(e.id, e.occurrence_at.toISOString()))), ['e-next', 'e-now', 'e-past', 'e-theirs']);
  const calls: Call[] = [];
  assert.deepEqual(await hostedRowsHeld(standIn(dbOf({ events }), calls), USER, PLAN, NOW), [{ id: 'e-next', day: WED }]);
  assert.deepEqual(namesOf(calls), ['operations_routine_steps.findMany', `${EVENTS}.findMany`, 'operations_routines.findFirst', 'entities.findFirst', 'operations_routines.findMany']);
  assert.deepEqual(calls.map((c) => c.where), [
    { routine_id: PLAN, user_id: USER },
    { user_id: USER, OR: [{ routine_id: PLAN }] },
    { id: PLAN, user_id: USER },
    { id: BOOK.id, userId: USER },
    { user_id: USER, entity_id: BOOK.id, is_active: true },
  ]);
  assert.deepEqual(calls[1].select, { id: true, routine_id: true, step_id: true, occurrence_at: true, mode: true, spots: true, rsvp_by: true, invite: true, _count: { select: { guests: true } } });
  assert.deepEqual(calls[1].orderBy, [{ occurrence_at: 'asc' }, { id: 'asc' }]);
  // One millisecond earlier, the event at `now` is upcoming too — the earlier of the two first.
  assert.deepEqual(await hostedRowsHeld(standIn(dbOf({ events }), []), USER, PLAN, new Date(NOW.getTime() - 1)), [{ id: 'e-now', day: '2031-05-12' }, { id: 'e-next', day: WED }]);
  // NOTHING UPCOMING → an empty list, and nothing more is read: the lines, the events, and no plan.
  const quiet: Call[] = [];
  assert.deepEqual(await hostedRowsHeld(standIn(dbOf({ events }), quiet), USER, PLAN, new Date('2031-06-01T00:00:00.000Z')), []);
  assert.deepEqual(namesOf(quiet), ['operations_routine_steps.findMany', `${EVENTS}.findMany`]);
  // The other caller's read finds their own event alone — and no plan of theirs: nothing is held, and the first caller's rows are not read.
  const theirs: Call[] = [];
  assert.deepEqual(await hostedRowsHeld(standIn(dbOf({ events }), theirs), OTHER, PLAN, NOW), []);
  assert.deepEqual(namesOf(theirs), ['operations_routine_steps.findMany', `${EVENTS}.findMany`, 'operations_routines.findFirst']);
  // THE LINES, active or archived: both ids are asked of; the archived line's event is on no row — the loader reads active lines alone.
  const lines = [dbLine('L1', COSTED), dbLine('L0', { ...COSTED, is_active: false, step_order: 1 })];
  const lined = dbOf({ routines: [dbRoutine({ budget_amount: null, coa_code: null })], lines, events: [dbEvent('e-L1', AT, { routine_id: null, step_id: 'L1' }), dbEvent('e-L0', AT, { routine_id: null, step_id: 'L0' })] });
  const linedCalls: Call[] = [];
  assert.deepEqual(await hostedRowsHeld(standIn(lined, linedCalls), USER, PLAN, NOW), [{ id: 'e-L1', day: WED }]);
  assert.deepEqual(linedCalls[1].where, { user_id: USER, OR: [{ routine_id: PLAN }, { step_id: { in: ['L1', 'L0'] } }] });
  assert.deepEqual((linedCalls[4].select as { readonly steps: { readonly where: unknown } }).steps.where, { is_active: true }, 'the loader’s own select reads active lines alone');
  // ITS LOCAL DAY IN THE PLAN'S ZONE: an evening behind UTC is held on its own day, not the instant's UTC day.
  const evening = dbOf({ routines: [dbRoutine({ schedule_rrule: once('21:00'), timezone: BEHIND, start_date: day('2031-05-20'), end_date: day('2031-05-20') })], events: [dbEvent('e-evening', '2031-05-21T06:30:00.000Z')] });
  assert.deepEqual(await hostedRowsHeld(standIn(evening, []), USER, PLAN, NOW), [{ id: 'e-evening', day: '2031-05-20' }]);
  // planHostedEvents: every event of the plan, the caller's, earliest first, each with the count of its guests' rows.
  const listed = await planHostedEvents(standIn(dbOf({ events: [dbEvent('e-b', AT, { guests: 2 }), dbEvent('e-a', AT), dbEvent('e-first', '2031-05-10T01:45:00.000Z', { mode: 'rsvp', spots: 4, guests: 3 }), ...events.filter((e) => e.user_id === OTHER)] }), []), USER, PLAN);
  assert.deepEqual(listed.map((e) => [e.id, e._count.guests]), [['e-first', 3], ['e-a', 0], ['e-b', 2]]);
  assert.deepEqual(Object.keys(listed[0]), ['id', 'routine_id', 'step_id', 'occurrence_at', 'mode', 'spots', 'rsvp_by', 'invite', '_count']);

  // AFTER A WRITE. None held → it returns, and reads nothing.
  const none: Call[] = [];
  await keepHostedRows(standIn(dbOf({ events }), none), USER, PLAN, []);
  assert.deepEqual(none, []);
  // Nothing changed → kept; the held events read again by id AND the caller, then the plan as the sheet reads it.
  const again: Call[] = [];
  await keepHostedRows(standIn(dbOf({ events }), again), USER, PLAN, [{ id: 'e-next', day: WED }]);
  assert.deepEqual(namesOf(again), [`${EVENTS}.findMany`, 'operations_routines.findFirst', 'entities.findFirst', 'operations_routines.findMany']);
  assert.deepEqual([again[0].where, again[0].select], [{ id: { in: ['e-next'] }, user_id: USER }, { id: true, step_id: true, occurrence_at: true }]);
  // hostedRowsKept — THE SAME QUESTION, ITS ANSWER RETURNED. None held → kept, and nothing read; else the same four reads, in the same order.
  const noneKept: Call[] = [];
  assert.deepEqual(await hostedRowsKept(standIn(dbOf({ events }), noneKept), USER, PLAN, []), { ok: true });
  assert.deepEqual(noneKept, []);
  const asked: Call[] = [];
  assert.deepEqual(await hostedRowsKept(standIn(dbOf({ events }), asked), USER, PLAN, [{ id: 'e-next', day: WED }]), { ok: true });
  assert.deepEqual(asked, again, 'the keep that throws and the keep that answers read the same rows, by the same `where`');
  // Not kept → the rule's own answer, handed back: nothing is thrown — the caller says its own refusal.
  const heldNext: readonly HeldHost[] = [{ id: 'e-next', day: WED }];
  const one = (over: Partial<DbRoutine>): Db => dbOf({ routines: [dbRoutine(over)], events: [dbEvent('e-next', AT)] });
  assert.deepEqual(await hostedRowsKept(standIn(one({ end_date: day('2031-05-13') }), []), USER, PLAN, heldNext), { ok: false, field: 'hosted', words: 'the hosted event on 2031-05-14 would lose its row — clear Access Type there first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(await hostedRowsKept(standIn(one({ is_active: false }), []), USER, PLAN, heldNext), { ok: false, field: 'is_active', words: upcomingHostedWords(1) });
  assert.deepEqual(await hostedRowsKept(standIn(one({ role: 'all_day' }), []), USER, PLAN, heldNext), { ok: false, field: 'role', words: hostedChargeWords(1) });
  assert.deepEqual(await hostedRowsKept(standIn(one({ end_date: day('2031-05-14') }), []), USER, PLAN, heldNext), { ok: true }, 'the plan’s last day is still its day');
  // The line the plan is read WITHOUT reaches the answer as it reaches the throw.
  const lineHeld: readonly HeldHost[] = [{ id: 'e-L1', day: WED }];
  const twoCosted = (): Db => dbOf({ routines: [dbRoutine({ budget_amount: null, coa_code: null })], lines: [dbLine('L1', COSTED), dbLine('L2', { ...COSTED, step_order: 1 })], events: [dbEvent('e-L1', AT, { routine_id: null, step_id: 'L1' })] });
  assert.deepEqual(await hostedRowsKept(standIn(twoCosted(), []), USER, PLAN, lineHeld, 'L1'), { ok: false, field: 'hosted', words: hostedRowLostWords(1, WED) });
  assert.deepEqual(await hostedRowsKept(standIn(twoCosted(), []), USER, PLAN, lineHeld, 'L2'), { ok: true });
  // A write that takes the row → StopKeepRefused, an Error carrying the rule's field and its words.
  const hosted = (): Db => dbOf({ events: [dbEvent('e-next', AT)] });
  const end = written(hosted(), (db) => { db.routines[0].end_date = day('2031-05-13'); });
  await assert.rejects(end, (error: unknown) => error instanceof StopKeepRefused && error instanceof Error && error.name === 'StopKeepRefused' && error.message === error.words && error.field === 'hosted');
  assert.deepEqual(await refusedOf(written(hosted(), (db) => { db.routines[0].end_date = day('2031-05-13'); })), { field: 'hosted', words: 'the hosted event on 2031-05-14 would lose its row — clear Access Type there first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(await refusedOf(written(hosted(), (db) => { db.routines[0].is_active = false; })), { field: 'is_active', words: 'this plan hosts an upcoming event — clear Access Type on its row first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(await refusedOf(written(hosted(), (db) => { db.routines[0].role = 'all_day'; })), { field: 'role', words: 'this plan hosts an upcoming event — a charge hosts none; clear Access Type on its row first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.deepEqual(await refusedOf(written(hosted(), (db) => { db.routines[0].budget_amount = null; })), { field: 'hosted', words: hostedRowLostWords(1, WED) });
  assert.deepEqual(await refusedOf(written(hosted(), (db) => { db.lines.push(dbLine('L9', COSTED)); })), { field: 'hosted', words: hostedRowLostWords(1, WED) });
  // An event that is gone after the write is on no row; a plan that is gone is not on.
  assert.deepEqual(await refusedOf(written(hosted(), (db) => { db.events = []; })), { field: 'hosted', words: hostedRowLostWords(1, WED) });
  assert.deepEqual(await refusedOf(written(hosted(), (db) => { db.routines = []; })), { field: 'is_active', words: upcomingHostedWords(1) });
  // A write that takes no row → kept.
  await written(hosted(), (db) => { db.routines[0].name = 'Kiln Hour, renamed (made up)'; db.routines[0].end_date = day('2031-05-31'); });
  await written(hosted(), (db) => { db.lines.push(dbLine('L9', ACCOUNT_ONLY)); });
  // THE REKEY: the clock moved to 09:00 and the event moved with it — read where it stands AFTER the write → kept. Left at its old instant → lost.
  await written(hosted(), (db) => { db.routines[0].schedule_rrule = daily('09:00'); db.events[0].occurrence_at = new Date('2031-05-14T03:15:00.000Z'); });
  assert.deepEqual(await refusedOf(written(hosted(), (db) => { db.routines[0].schedule_rrule = daily('09:00'); })), { field: 'hosted', words: hostedRowLostWords(1, WED) });
  // THE ARCHIVE'S QUESTION: nothing written, the plan read WITHOUT the line → its event would lose its row; without another line → kept.
  const twoLines = (): Db => dbOf({ routines: [dbRoutine({ budget_amount: null, coa_code: null })], lines: [dbLine('L1', COSTED), dbLine('L2', { ...COSTED, step_order: 1 })], events: [dbEvent('e-L1', AT, { routine_id: null, step_id: 'L1' })] });
  assert.deepEqual(await refusedOf(written(twoLines(), () => {}, 'L1')), { field: 'hosted', words: hostedRowLostWords(1, WED) });
  await written(twoLines(), () => {}, 'L2');
  await written(twoLines(), () => {});
  // Three held and the end moved before two → the count, and the earlier of the two named.
  const three = (): Db => dbOf({ events: [dbEvent('e-18', '2031-05-18T01:45:00.000Z'), dbEvent('e-14', AT), dbEvent('e-16', '2031-05-16T01:45:00.000Z')] });
  assert.deepEqual(await refusedOf(written(three(), (db) => { db.routines[0].end_date = day('2031-05-15'); })), { field: 'hosted', words: '2 upcoming hosted events would lose their rows, the first on 2031-05-16 — clear Access Type there first' }); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // A routine whose book is not the caller's is thrown by name — never read as a plan that is off.
  await assert.rejects(hostedRowsHeld(standIn(dbOf({ events: [dbEvent('e-next', AT)], books: [{ id: BOOK.id, userId: OTHER, name: BOOK.name, entity_type: BOOK.entity_type }] }), []), USER, PLAN, NOW), { message: "hostKeep: routine plan-kiln names a book that is not the caller's" });
  // The stand-in refuses a `where` it cannot answer, by name: nothing above passed by a filter left unread.
  assert.throws(() => meets({ id: 'x' }, { id: { not: null } }), { message: 'the stand-in answers no id: {"not":null}' });
});

// ── T5 · THE PATCH ─────────────────────────────────────────────────────────────────────────────────────────────────

test('T5 THE PATCH, by content: the rekey path — the lock, then held, before any write; the keep after the routine’s update and before the return; the plain path — lock, held, the update on the transaction’s client, the keep, in ONE transaction; the refusal’s answer on both, the rule’s own field; the clock is the handler’s own (:206); :159, :188 and :945 as main has them; 1,007 lines, 996 of them main’s to the byte', () => {
  const patch = handlerOf(PATCH, 'PATCH');
  const lines = codeLinesOf(PATCH);
  // THE REKEY PATH (:816–:856): held on the lock's line, before any write; the keep on the update's line, before the return.
  assert.equal(lines[815], 'const outcome = await prisma.$transaction(async (tx) => {', ':816');
  assert.equal(lines[816], 'await lockRoutine(tx, id, user.id); const hostHeld = await hostedRowsHeld(tx, user.id, id, now);', ':817');
  assert.equal(lines[853], 'const row = await tx.operations_routines.update({ where: { id }, data }); await keepHostedRows(tx, user.id, id, hostHeld);', ':854');
  assert.equal(lines[854], 'return { routine: row, counts: { days: plan.moves.length, ...counts, not_on_old_clock: plan.notOnOldClock.length } satisfies RekeyCounts, moved };', ':855');
  assert.equal(lines[855], '}, { timeout: 60000 });', ':856');
  const rekey = patch.slice(patch.indexOf('const outcome = await prisma.$transaction(async (tx) => {'), patch.indexOf('routine = outcome.routine;'));
  assert.ok(rekey.startsWith('const outcome = await prisma.$transaction(async (tx) => { await lockRoutine(tx, id, user.id); const hostHeld = await hostedRowsHeld(tx, user.id, id, now);'), 'the lock first, then what is held');
  const REKEY_WRITE = /moveCompletions\(|tx\.\w+\.(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\(/g;
  const writes = [...rekey.matchAll(REKEY_WRITE)].map((m) => m.index);
  assert.ok(writes.length >= 5, 'the rekey writes: the completions, the records, the vendors, the links, the hosted events, the routine');
  assert.ok(rekey.indexOf('hostedRowsHeld(') < writes[0], 'held before any write');
  assert.equal(rekey.slice(writes[writes.length - 1]).startsWith('tx.operations_routines.update({ where: { id }, data }); await keepHostedRows(tx, user.id, id, hostHeld); return { routine: row,'), true, 'the keep straight after the last write — the routine’s update — and before the return');
  assert.ok(rekey.indexOf('tx.operations_hosted_events.update(') < rekey.indexOf('keepHostedRows('), 'the hosted events are moved before the keep reads them where they stand');
  assert.deepEqual([count(rekey, 'hostedRowsHeld('), count(rekey, 'keepHostedRows(')], [1, 1]);
  // Its catch (:860–:868): the rekey's own answer, then the rule's — its own field, not the rekey's — then the P2002 answer that stood.
  assert.equal(lines[859], '} catch (error) {', ':860');
  assert.equal(lines[860], 'if (error instanceof RekeyRefused) {', ':861');
  assert.equal(lines[861], "return NextResponse.json({ error: error.status === 409 ? 'Conflict' : 'Validation', field: dateMoved ? 'start_date' : 'start_time', message: error.message }, { status: error.status });", ':862');
  assert.equal(lines[862], `} ${KEEP_ANSWER}`, ':863');
  assert.equal(lines[863], "if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {", ':864');
  assert.equal(lines[866], 'throw error;', ':867');
  assert.equal(lines[867], '}', ':868');
  // THE PLAIN PATH (:869–:874): ONE transaction for every edit that reaches it — and what it answers is the updated row, as before.
  assert.equal(lines[868], '} else {', ':869');
  assert.equal(lines[869], 'try { routine = await prisma.$transaction(async (tx) => { await lockRoutine(tx, id, user.id); const hostHeld = await hostedRowsHeld(tx, user.id, id, now); const row = await tx.operations_routines.update({', ':870');
  assert.equal(lines[870], 'where: { id },', ':871');
  assert.equal(lines[871], 'data,', ':872');
  assert.equal(lines[872], `}); await keepHostedRows(tx, user.id, id, hostHeld); return row; }, { timeout: 60000 }); } catch (error) { ${KEEP_ANSWER} throw error; }`, ':873');
  assert.equal(lines[873], '}', ':874');
  const PLAIN = `} else { try { routine = await prisma.$transaction(async (tx) => { await lockRoutine(tx, id, user.id); const hostHeld = await hostedRowsHeld(tx, user.id, id, now); const row = await tx.operations_routines.update({ where: { id }, data, }); await keepHostedRows(tx, user.id, id, hostHeld); return row; }, { timeout: 60000 }); } catch (error) { ${KEEP_ANSWER} throw error; } }`;
  assert.equal(count(patch, PLAIN), 1, 'lock, held, the same update on the transaction’s client, the keep — one transaction');
  // Both paths answer a refusal the same way; no write of this route is left on prisma, outside a transaction.
  assert.equal(count(patch, KEEP_ANSWER), 2);
  assert.deepEqual([count(patch, 'hostedRowsHeld(tx, user.id, id, now)'), count(patch, 'keepHostedRows(tx, user.id, id, hostHeld)')], [2, 2]);
  assert.doesNotMatch(flat(code(PATCH)), /\bprisma\.\w+\.(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\(/, 'every write of the route is on a transaction’s client');
  assert.equal(count(flat(code(PATCH)), 'prisma.$transaction(async (tx) => {'), 6, 'the remove, the split, the book move, the rekey, the plain edit, the delete');
  // `now` is the handler's own, read once (:206).
  assert.equal(lines[205], 'const now = new Date();', ':206');
  assert.equal(count(patch, 'const now = new Date();'), 1, 'the edit’s clock is read once, and both paths are handed it');
  // The imports joined :107 — the leaf's four names, the rules' two and a type.
  assert.equal(lines[106], "import { ROUTINE_CODED_ON_BOOKS_WORDS, routineHoldsLinksWords, routineLinksWhere } from '@/lib/operations/linkHold'; import { StopKeepRefused, hostedRowsHeld, keepHostedRows, planHostedEvents } from '@/lib/operations/hostKeep'; import { hostedEventRowOf, upcomingHostedWords, type HostedEventRow } from '@/lib/operations/hostedEvents';", ':107');
  // THE LINES THAT DID NOT MOVE: 1,007; the three the registry cites; every line but the eleven joined is main's, at its own number.
  const whole_ = linesOf(PATCH);
  assert.equal(whole_.length, 1007, 'the route keeps its 1,007 lines');
  assert.equal(whole_[158], '      },', ':159');
  assert.equal(whole_[187], 'export async function PATCH(', ':188');
  assert.equal(whole_[944], 'export async function DELETE(', ':945');
  // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: assert.equal(sha256(linesWithout(PATCH, PATCH_JOINED)), MAIN_PATCH_REST, '996 lines are main’s to the byte, each at its number');
  for (const [n, main] of Object.entries(MAIN_PATCH_LINE)) assert.ok(whole_[Number(n) - 1].startsWith(`${main} `), `:${n} still opens with main’s own line — what joined it comes after`);
  assert.deepEqual(Object.keys(MAIN_PATCH_LINE).map(Number).concat([870, 998]).sort((a, b) => a - b), [...PATCH_JOINED]);
  for (const n of PATCH_JOINED) assert.match(whole_[n - 1], / \/\/ HOST-03b \(2026-12-18\): /, `:${n} says what joined it, and when`);
});

// ── T6 · THE DELETE ────────────────────────────────────────────────────────────────────────────────────────────────

test('T6 THE DELETE, by content: the clock read once before the transaction; the lock first; the link law’s texts as main has them, in their order; held after the two counts and before the delete — any held and nothing is deleted, 409 in this handler’s own shape; the audit’s list read before the delete, each event as a route answers one with the count of its guests’ rows (RUN)', () => {
  const del = handlerOf(PATCH, 'DELETE');
  const lines = codeLinesOf(PATCH);
  // :968–:979, line for line. `held` is the links' count there, as main has it — what this step reads takes other names.
  assert.deepEqual(lines.slice(967, 979), [
    'let coded = 0; const now = new Date(); let hostedUpcoming = 0; let hostedTaken: (HostedEventRow & { readonly guest_rows: number })[] = [];',
    'const linked = await prisma.$transaction(async (tx) => { await lockRoutine(tx, id, user.id);',
    'const lineIds = (await tx.operations_routine_steps.findMany({ where: { routine_id: id, user_id: user.id }, select: { id: true } })).map((s) => s.id);',
    'const held = await tx.planned_item_links.count({ where: routineLinksWhere(user.id, id, lineIds) });',
    'if (held > 0) return held;',
    'coded = await tx.ledger_line_links.count({ where: { routine_id: id } });',
    'if (coded > 0) return 0; hostedUpcoming = (await hostedRowsHeld(tx, user.id, id, now)).length; if (hostedUpcoming > 0) return 0; hostedTaken = (await planHostedEvents(tx, user.id, id)).map((e) => ({ ...hostedEventRowOf(e), guest_rows: e._count.guests }));',
    'await tx.operations_routines.delete({ where: { id } });',
    'return 0;',
    '});',
    'if (linked > 0) return NextResponse.json({ error: routineHoldsLinksWords(linked) }, { status: 409 });',
    'if (coded > 0) return NextResponse.json({ error: ROUTINE_CODED_ON_BOOKS_WORDS(coded) }, { status: 409 }); if (hostedUpcoming > 0) return NextResponse.json({ error: upcomingHostedWords(hostedUpcoming) }, { status: 409 });',
  ]);
  // The order, in the handler: the caller's routine, the clock, the transaction — lock, the lines, the links, the Books' lines, held, the list, the delete — then the three refusals, then the audit.
  inOrder(del, [
    'const existing = await loadAuthorizedRoutine(id, user.id);',
    "if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });",
    'const now = new Date();',
    'const linked = await prisma.$transaction(async (tx) => { await lockRoutine(tx, id, user.id);',
    'tx.operations_routine_steps.findMany({ where: { routine_id: id, user_id: user.id }, select: { id: true } })',
    'const held = await tx.planned_item_links.count({ where: routineLinksWhere(user.id, id, lineIds) });',
    'if (held > 0) return held;',
    'coded = await tx.ledger_line_links.count({ where: { routine_id: id } });',
    'if (coded > 0) return 0;',
    'hostedUpcoming = (await hostedRowsHeld(tx, user.id, id, now)).length;',
    'if (hostedUpcoming > 0) return 0;',
    'hostedTaken = (await planHostedEvents(tx, user.id, id)).map((e) => ({ ...hostedEventRowOf(e), guest_rows: e._count.guests }));',
    'await tx.operations_routines.delete({ where: { id } });',
    'return 0; });',
    'if (linked > 0) return NextResponse.json({ error: routineHoldsLinksWords(linked) }, { status: 409 });',
    'if (coded > 0) return NextResponse.json({ error: ROUTINE_CODED_ON_BOOKS_WORDS(coded) }, { status: 409 });',
    'if (hostedUpcoming > 0) return NextResponse.json({ error: upcomingHostedWords(hostedUpcoming) }, { status: 409 });',
    'await writeAuditLog({',
    "type: 'operations_routine_deleted',",
    'hosted_events: hostedTaken,',
    'return NextResponse.json({ deleted: true, id: existing.id });',
  ], 'the delete');
  // One transaction, one write in it — the delete — and nothing before it writes.
  const tx = del.slice(del.indexOf('const linked = await prisma.$transaction(async (tx) => {'), del.indexOf('if (linked > 0) return NextResponse.json('));
  assert.deepEqual([...tx.matchAll(new RegExp(TX_WRITE.source, 'g'))].map((m) => m[0]), ['tx.operations_routines.delete(']);
  assert.ok(tx.indexOf('hostedRowsHeld(') < tx.indexOf('tx.operations_routines.delete(') && tx.indexOf('planHostedEvents(') < tx.indexOf('tx.operations_routines.delete('), 'asked, and listed, before the delete');
  assert.deepEqual([count(del, 'const held = '), count(del, 'new Date()'), count(del, 'lockRoutine(tx, id, user.id)'), count(del, 'prisma.$transaction(')], [1, 1, 1, 1]);
  assert.equal(count(del, 'keepHostedRows('), 0, 'a delete leaves no plan to ask again: held is its whole question');
  // The audit (:997–:998): its metadata gains the list, and its note says the cascade takes them.
  assert.equal(lines[996], 'metadata: {', ':997');
  assert.equal(lines[997], "cascade_note: 'operations_routine_completions cascade-deleted via FK; the hosted events of the plan, and the rows of their guests, cascade-deleted via FK too — each event listed in hosted_events', hosted_events: hostedTaken,", ':998');
  assert.equal(lines[998], '},', ':999');
  // RUN — what the list holds for one event: the row as a route answers it, and the count of its guests' rows.
  const taken: PlanHostedEvent = { id: 'ev-gone', routine_id: PLAN, step_id: null, occurrence_at: new Date('2031-04-02T01:45:00.000Z'), mode: 'rsvp', spots: 4, rsvp_by: new Date('2031-04-01T12:00:00.000Z'), invite: 'Bring a mug (made up)', _count: { guests: 3 } };
  const lineTaken: PlanHostedEvent = { ...taken, id: 'ev-line-gone', routine_id: null, step_id: 'L1', mode: 'open', spots: null, rsvp_by: null, invite: null, _count: { guests: 0 } };
  assert.deepEqual([taken, lineTaken].map((e) => ({ ...hostedEventRowOf(e), guest_rows: e._count.guests })), [
    { id: 'ev-gone', kind: 'routine', target_id: PLAN, occurrence_at: '2031-04-02T01:45:00.000Z', mode: 'rsvp', spots: 4, rsvp_by: '2031-04-01T12:00:00.000Z', invite: 'Bring a mug (made up)', guest_rows: 3 },
    { id: 'ev-line-gone', kind: 'routine_line', target_id: 'L1', occurrence_at: '2031-04-02T01:45:00.000Z', mode: 'open', spots: null, rsvp_by: null, invite: null, guest_rows: 0 },
  ]);
  assert.deepEqual([].map((e: PlanHostedEvent) => ({ ...hostedEventRowOf(e), guest_rows: e._count.guests })), [], 'an empty list when there were none');
});

// ── T7 · THE LINE AND THE LINE ADDED ───────────────────────────────────────────────────────────────────────────────

test('T7 THE LINE AND THE LINE ADDED, by content: the PATCH’s and the POST’s one transaction — the clock, the lock, held, the same write on the transaction’s client, the keep — refused 409 in the rule’s own field; the archive’s check — lock, held, the keep WITHOUT the line, in a transaction that writes nothing — after the links’ refusal and before `prisma.operations_routine_steps.update(`, which is on prisma still; neither file names the hosted events’ table', () => {
  // THE LINE'S PATCH.
  const patch = handlerOf(LINE, 'PATCH');
  const PATCH_TX = 'const now = new Date(); const step = await prisma.$transaction(async (tx) => { await lockRoutine(tx, existing.routine_id, user.id); const hostHeld = await hostedRowsHeld(tx, user.id, existing.routine_id, now); const row = await tx.operations_routine_steps.update({ where: { id: stepId }, data, }); await keepHostedRows(tx, user.id, existing.routine_id, hostHeld); return row; });';
  assert.equal(count(patch, PATCH_TX), 1, 'the clock, then ONE transaction: lock, held, the same update on its client, the keep');
  inOrder(patch, [
    'const existing = await loadAuthorizedRoutineStep(stepId, user.id);',
    'data.coa_code = money.value.coaCode;',
    PATCH_TX,
    'await writeAuditLog({',
    'before: existing,',
    'after: step,',
    '} catch (error) {',
    'const held = lineItemsHeldOf(error);',
    "if (held !== null) return NextResponse.json({ error: 'Conflict', field: 'items', message: ITEMS_HELD_BY_DAYS_WORDS(held) }, { status: 409 });",
    KEEP_ANSWER,
    "return failClosedResponse('Routine Step PATCH', 'Failed to update routine step', error);",
  ], 'the line PATCH');
  assert.deepEqual([...patch.matchAll(new RegExp(TX_WRITE.source, 'g'))].map((m) => m[0]), ['tx.operations_routine_steps.update(']);
  assert.doesNotMatch(patch, /\bprisma\.\w+\.(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\(/, 'no write of the PATCH is left on prisma');
  assert.deepEqual([count(patch, 'prisma.$transaction('), count(patch, 'new Date()'), count(patch, 'const held = '), count(patch, KEEP_ANSWER)], [1, 1, 2, 1], 'one transaction, one clock; `held` stays the items’ name, twice, as main has it');

  // THE ARCHIVE (the line's DELETE): the links' refusal that stood, then the check, then the write — on prisma, where the law pins it.
  const del = handlerOf(LINE, 'DELETE');
  const LINKS = "const linked = await prisma.planned_item_links.count({ where: { user_id: user.id, target_kind: 'routine_line', target_id: stepId } }); if (linked > 0) return NextResponse.json({ error: lineHoldsLinksWords(linked) }, { status: 409 });";
  const CHECK = 'const now = new Date(); await prisma.$transaction(async (tx) => { await lockRoutine(tx, existing.routine_id, user.id); const hostHeld = await hostedRowsHeld(tx, user.id, existing.routine_id, now); await keepHostedRows(tx, user.id, existing.routine_id, hostHeld, stepId); });';
  const ARCHIVE = 'const archived = await prisma.operations_routine_steps.update({ where: { id: stepId }, data: { is_active: false }, });';
  assert.equal(count(del, `${LINKS} ${CHECK} ${ARCHIVE}`), 1, 'the links’ refusal, the check, the archive’s write — nothing between them');
  assert.ok(del.indexOf(CHECK) < del.indexOf('prisma.operations_routine_steps.update('), 'the check before the archive’s write');
  assert.doesNotMatch(del, TX_WRITE, 'the check’s transaction writes nothing');
  assert.deepEqual([...del.matchAll(/\bprisma\.\w+\.(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\(/g)].map((m) => m[0]), ['prisma.operations_routine_steps.update('], 'one write, the archive’s — an update, never a hard delete');
  inOrder(del, [
    'const existing = await loadAuthorizedRoutineStep(stepId, user.id);',
    LINKS,
    CHECK,
    ARCHIVE,
    '} catch (error) {',
    'if (error instanceof StopKeepRefused) return NextResponse.json({ error: error.words }, { status: 409 });',
    "return failClosedResponse('Routine Step DELETE', 'Failed to delete routine step', error);",
  ], 'the archive');
  assert.deepEqual([count(del, 'keepHostedRows('), count(del, ', hostHeld, stepId);'), count(del, 'new Date()'), count(del, 'prisma.$transaction(')], [1, 1, 1, 1], 'the plan is read WITHOUT this line');
  assert.equal(count(del, KEEP_ANSWER), 0, 'the archive answers in its own shape — { error }, as its links’ refusal does');

  // A LINE ADDED (the POST): the read of the highest step_order stands where it was, then the clock and ONE transaction.
  const post = handlerOf(ADD, 'POST');
  const POST_TX = 'const now = new Date(); const step = await prisma.$transaction(async (tx) => { await lockRoutine(tx, routine.id, user.id); const hostHeld = await hostedRowsHeld(tx, user.id, routine.id, now); const row = await tx.operations_routine_steps.create({ data: { routine_id: routine.id, user_id: routine.user_id, entity_id: routine.entity_id, step_order: stepOrder, time_of_day: timeResult.value, activity, sub_activity: subActivity, location, duration_minutes: durationMinutes, notes, budget_amount: money.value.amount, coa_code: money.value.coaCode, created_by: userEmail, }, }); await keepHostedRows(tx, user.id, routine.id, hostHeld); return row; });';
  assert.equal(count(post, POST_TX), 1, 'the clock, then ONE transaction: lock, held, the same create on its client — its thirteen fields — the keep');
  inOrder(post, [
    "const maxOrder = await prisma.operations_routine_steps.findFirst({ where: { routine_id: routine.id }, orderBy: { step_order: 'desc' }, select: { step_order: true }, });",
    'const stepOrder = maxOrder ? maxOrder.step_order + 1 : 0;',
    POST_TX,
    'await writeAuditLog({',
    'return NextResponse.json({ step, isCreate: true }, { status: 201 });',
    '} catch (error) {',
    KEEP_ANSWER,
    "return failClosedResponse('Routine Step POST', 'Failed to create routine step', error);",
  ], 'the line added');
  assert.deepEqual([...post.matchAll(new RegExp(TX_WRITE.source, 'g'))].map((m) => m[0]), ['tx.operations_routine_steps.create(']);
  assert.doesNotMatch(post, /\bprisma\.\w+\.(?:create|createMany|update|updateMany|upsert|delete|deleteMany)\(/, 'no write of the POST is left on prisma');
  assert.deepEqual([count(post, 'prisma.$transaction('), count(post, 'new Date()'), count(post, KEEP_ANSWER)], [1, 1, 1]);

  // Both files: the leaf's three names and the lock, imported; the hosted events' table named nowhere — not in a comment either.
  for (const file of [LINE, ADD]) {
    const src = code(file);
    assert.ok(src.includes("import { lockRoutine } from '@/lib/operations/routineCompletion';\nimport { StopKeepRefused, hostedRowsHeld, keepHostedRows } from '@/lib/operations/hostKeep';"), `${file} imports the lock and the leaf`);
    assert.deepEqual([EVENTS, GUESTS].filter((table) => whole(file).includes(table)), [], `${file} names neither table of hosting`);
    assert.match(comments(file), /HOST-03b \(Alex, 2026-12-18\): AN UPCOMING HOSTED EVENT KEEPS ITS ROW\./, `${file} says so in its header`);
  }
  assert.deepEqual([linesOf(LINE).length, linesOf(ADD).length], [274, 176], 'the two files grew — 241 and 157 on main; no line of either is cited by number');
});

// ── T8 · NOTHING ELSE MOVED ────────────────────────────────────────────────────────────────────────────────────────

test('T8 NOTHING ELSE MOVED: the hosting route, days.ts, openLines.ts, reportInputs.ts, routineBudgetInputs.ts, routineRekey.ts, routineDay.ts, ledger.ts and ledgerAnswer.ts as HOST-05a leaves them (2026-12-19: an event’s id and its guests counted; main’s until then), and every file of the Time sheet’s folder byte for byte main’s; the six handlers’ gates, the move’s among them — their first lines down to the caller’s user — byte for byte main’s; the hosting rules main’s 556 lines and the forty-six set at :373 (HOST-04, 2026-12-18: but for the five lines of the clock it re-said or joined in place; HOST-05a, 2026-12-19: and the five of an event’s guests counted); no migration; the writers of hosting’s two tables as host02.test.ts H9 holds them', () => {
  // The files this step does not change, each whole.
  for (const [file, sha] of Object.entries(MAIN_WHOLE)) assert.equal(sha256(whole(file)), sha, `${file} is main’s, byte for byte`);
  assert.equal(Object.keys(MAIN_WHOLE).length, 4); // LOOKUP-EXACT-01 (2026-12-24): 4 — the hosting route removed (its user lookup, a line HOST-03b never made — PINS-01); 5 until then. WORKLOG-01b (2026-12-22): 5 — reportInputs.ts removed (a task’s plan line loses its link: BUDGET-02’s lines, a file HOST-03b never changed — PINS-01); 6 until then. STOPPAGE-01 (2026-12-21): 6 — ledgerAnswer.ts removed; 7 until then. SHEETWORDS-01 (2026-12-21): 7 — days.ts and ledger.ts removed; 9 until then
  // The Time sheet's folder: its thirteen files, none added and none taken, each whole — a refusal reaches the sheet as words already.
  // PINS-01 (2026-12-20): the Time sheet's folder by its file list — a snapshot of main; removed
  for (const [name, sha] of Object.entries(MAIN_LEDGER_FILES)) assert.equal(sha256(whole(`${LEDGER_DIR}/${name}`)), sha, `${name} is main’s, byte for byte`);
  // …which it proves by reading: the one request says `message`, else `error`; a refused ✕ and a refused cell are said on the row.
  assert.ok(flat(code(`${LEDGER_DIR}/ledgerWrites.ts`)).includes("const words = typeof answer.message === 'string' ? answer.message : typeof answer.error === 'string' ? answer.error : `the route answered ${res.status}`;"), 'the sheet’s one request reads the refusal’s words — `message`, else `error`');
  const saves = flat(code(`${LEDGER_DIR}/cellSaves.ts`));
  assert.ok(saves.includes('const savedOf = (answer: WriteAnswer<unknown>): CellSave => (answer.ok ? { ok: true } : { ok: false, words: answer.words });'), 'a refused cell is said on its row');
  assert.ok(saves.includes("if (target.kind === 'routine') return savedOf(await deleteRoutine(target.routineId));"), 'and a refused ✕');
  // The gates: each handler's first lines, down to the caller's user, as main holds them — the five, and the dated move's.
  for (const [file, verb] of MAIN_GATES) { // LOOKUP-EXACT-01 (2026-12-24): `[file, verb, sha]` until then — the hash check below is removed; that each has its gate, and knows the caller before the rule is asked, stays
    const src = whole(file);
    const from = src.indexOf(`export async function ${verb}(`);
    const to = src.indexOf(USER_GATE, from);
    assert.ok(from >= 0 && to > from, `${file} ${verb} has its gate`);
    // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: assert.equal(sha256(src.slice(from, to + USER_GATE.length)), sha, `${file} ${verb}: the gate is main’s, byte for byte`);
    assert.ok(to < src.indexOf('hostedRowsHeld(', from), `${file} ${verb}: the caller is known before the rule is asked`);
  }
  assert.equal(MAIN_GATES.length, 6);
  // The hosting rules: 602 lines — main's 556, and forty-six set at :373–:418, between the hosting words and the states.
  const hosted = linesOf(HOSTED);
  assert.equal(hosted.length, 602);
  assert.equal(sha256(hosted.filter((_, i) => (i + 1 < 373 || i + 1 > 418) && ![32, 34, 46, 47, 83, 86, 88, 423, 426, 430, 433, 434, 435, 596].includes(i + 1)).join('\n')), MAIN_HOSTED_LINES, 'every other line is main’s, in main’s order'); // SHEETWORDS-01 (2026-12-21): and SHEETWORDS-01's four (:32, :34, :46, :47 — HOST_HEADS read from ledgerColumns.ts and re-exported), each in place // HOST-05a (2026-12-19): and HOST-05a's five (:83, :86, :88, :435, :596 — re-said or joined in place, no line added) set aside — `![423, 426, 430, 433, 434]` until then // HOST-04 (2026-12-18): and HOST-04's five (:423, :426, :430, :433, :434 — the clock of an event, re-said or joined in place, no line added) are set aside — `(_, i) => i + 1 < 373 || i + 1 > 418` until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hosted[372], '// ── AN UPCOMING EVENT KEEPS ITS ROW (HOST-03b, Alex, 2026-12-18) ─────────────', ':373');
  assert.match(hosted[370], /^export const movedBeforeCutoffWords = /, ':371 — the last of the hosting words');
  assert.equal(hosted[418], '// ── THE STATE OF AN EVENT ───────────────────────────────────────────────────', ':419');
  // NO MIGRATION: the folder as main lists it, its latest dated one HOST-02's; none names this step.
  const migrations = readdirSync(resolve(process.cwd(), MIGRATIONS)).sort();
  // PINS-01 (2026-12-20): the migrations list's hash, its count, its dated count and its newest — a snapshot of main; removed
  assert.deepEqual(migrations.filter((name) => /host_?03b/i.test(name)), []);
  // THE WRITERS, a census of src: the hosting route creates, updates and deletes an event; the routines PATCH's rekey updates one — and no other file writes either table.
  const files = filesUnder('src').filter((f) => !/\.test\.tsx?$/.test(f));
  assert.ok(files.length > 1000 && files.includes(ROUTE) && files.includes(PATCH) && files.includes(HOSTKEEP), 'the census reads src');
  const WRITE = /\b(operations_hosted_events|operations_event_guests)\s*\.\s*(create\w*|update\w*|upsert|delete\w*)\s*\(/g;
  const writers: [string, string[]][] = [];
  const raw: string[] = [];
  for (const file of files) {
    const src = code(file);
    const found = [...src.matchAll(WRITE)].map((m) => `${m[1]}.${m[2]}`);
    if (found.length > 0) writers.push([file, found]);
    if (/\b(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM|TRUNCATE(?:\s+TABLE)?)\s+"?(?:operations_hosted_events|operations_event_guests)\b/i.test(src)) raw.push(file);
  }
  assert.deepEqual(writers, [['src/app/api/operations/hosted-events/guests/route.ts', [`${GUESTS}.upsert`]], // HOST-05b (2026-12-19): the guests’ route upserts a guest’s own row — its own step’s writer, as host02.test.ts H9 holds it; `[` alone until then
    [ROUTE, [`${EVENTS}.update`, `${EVENTS}.create`, `${EVENTS}.delete`]],
    [PATCH, [`${EVENTS}.update`]],
  ], 'this step adds no writer of either table — the guests’ route is HOST-05b’s'); // HOST-05b (2026-12-19): the words named no later step until then
  assert.deepEqual(raw, [], 'and no raw SQL names either');
  assert.deepEqual(codeLinesOf(PATCH).flatMap((l, i) => (l.includes(`${EVENTS}.update(`) ? [i + 1] : [])), [853], 'the routines PATCH’s one write of an event is the rekey’s move, on :853 still');
  // The routes that name the events' table stand at four, the guests' route the fourth; the guests' table is named by it alone (HOST-05b, 2026-12-19: three, and none, until then).
  const api = filesUnder('src/app/api');
  assert.deepEqual(api.filter((f) => whole(f).includes(EVENTS)), ['src/app/api/operations/hosted-events/guests/route.ts', ROUTE, PATCH, MOVE]); // HOST-05b (2026-12-19): `[ROUTE, PATCH, MOVE]` until then
  assert.deepEqual(api.filter((f) => whole(f).includes(GUESTS)), ['src/app/api/operations/hosted-events/guests/route.ts']); // HOST-05b (2026-12-19): `[]` until then
});

// ── T9 · THE DATED MOVE ────────────────────────────────────────────────────────────────────────────────────────────

test('T9 THE DATED MOVE (Alex’s ruling, 2026-12-18 — the sixth site): RUN hostedPlanWords, for one and for many — the plan’s name first and bare, a colon, the rule’s own sentence inside it byte for byte; RUN the leaf’s two reads as the move’s loop asks them of one plan; by content, in the loop over the plans the move ends — the held read before that plan’s update, the decision after the update and before the push, the throw a MoveRefused 409 ‘routines’ naming before.name; hostedRowsKept returns its answer and throws nothing, and keepHostedRows is hostedRowsKept then the throw; no catch, no map and no default joined; the re-zoned plans’ proof (:80–:90, :168) and the catch (:264–:275) as main has them; the form says the route’s own words; 355 lines, 351 of them main’s to the byte', async () => {
  const NAME = 'Kiln Hour (made up)';
  // THE WORDS, RUN: the plan's name first, bare, a colon, then the rule's own sentence — for one and for many.
  assert.equal(hostedPlanWords(NAME, hostedRowLostWords(1, WED)), 'Kiln Hour (made up): the hosted event on 2031-05-14 would lose its row — clear Access Type there first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(hostedPlanWords(NAME, hostedRowLostWords(3, WED)), 'Kiln Hour (made up): 3 upcoming hosted events would lose their rows, the first on 2031-05-14 — clear Access Type there first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // The rule's sentence is inside it byte for byte — whichever of the rule's sentences it is handed: nothing trimmed, nothing set after it.
  for (const words of [hostedRowLostWords(1, WED), hostedRowLostWords(3, WED), upcomingHostedWords(1), upcomingHostedWords(4), hostedChargeWords(1), hostedChargeWords(2), '  kept as handed  ']) {
    const said = hostedPlanWords(NAME, words);
    assert.equal(said, `${NAME}: ${words}`);
    assert.equal(said.slice(NAME.length + 2), words, 'the rule’s own sentence, unchanged');
    assert.equal(said.length, NAME.length + 2 + words.length);
  }
  // The name is said bare — not quoted, not trimmed — as the move's own refusals say one: hasHistoryWords opens with it, noOccurrenceWords sets a colon after it.
  assert.equal(hostedPlanWords('A name: with "marks" ', 'x'), 'A name: with "marks" : x');
  assert.ok(hasHistoryWords(NAME).startsWith(`${NAME} starts on or after the move`));
  assert.ok(noOccurrenceWords(NAME, WED, null).startsWith(`${NAME}: `));
  assert.ok(flat(code(HOSTED)).includes('export const hostedPlanWords = (name: string, words: string): string => `${name}: ${words}`;'));
  // The refusal the loop throws, made as the route makes it: the move's own class, 409, its field, the words its message.
  const refusal = new MoveRefused(409, 'routines', hostedPlanWords(NAME, hostedRowLostWords(1, WED)));
  assert.deepEqual([refusal instanceof Error, refusal.name, refusal.status, refusal.field, refusal.message], [true, 'MoveRefused', 409, 'routines', 'Kiln Hour (made up): the hosted event on 2031-05-14 would lose its row — clear Access Type there first']); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then

  // THE LOOP'S QUESTION, RUN over the stand-in, one plan at a time as the loop asks it: held, then that plan's end written by hand — its
  // last day, and the name the move gives it — then the decision, returned. What the route would throw is said back; null → the plan is pushed.
  const ends = async (db: Db, lastDay: string): Promise<string | null> => {
    const tx = standIn(db, []);
    const before = { name: db.routines[0].name };
    const hostHeld = await hostedRowsHeld(tx, USER, PLAN, NOW);
    db.routines[0].end_date = day(lastDay);
    db.routines[0].name = renamedWords(before.name, lastDay);
    const kept = await hostedRowsKept(tx, USER, PLAN, hostHeld);
    return kept.ok ? null : hostedPlanWords(before.name, kept.words);
  };
  assert.equal(renamedWords(NAME, '2031-05-13'), 'Kiln Hour (made up) (to 2031-05-13)');
  // An event after the plan's new last day → refused, the plan named as it stood before the move — not by the name the move would give it.
  assert.equal(await ends(dbOf({ events: [dbEvent('e-next', AT)] }), '2031-05-13'), 'Kiln Hour (made up): the hosted event on 2031-05-14 would lose its row — clear Access Type there first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // An event on the new last day, or before it, keeps its row: the plan is pushed and the move goes on.
  assert.equal(await ends(dbOf({ events: [dbEvent('e-next', AT)] }), WED), null);
  assert.equal(await ends(dbOf({ events: [dbEvent('e-next', AT)] }), '2031-05-20'), null);
  // Three ahead, two of them after the new last day → the count, and the earlier of the two.
  const three = (): Db => dbOf({ events: [dbEvent('e-18', '2031-05-18T01:45:00.000Z'), dbEvent('e-14', AT), dbEvent('e-16', '2031-05-16T01:45:00.000Z')] });
  assert.equal(await ends(three(), WED), 'Kiln Hour (made up): 2 upcoming hosted events would lose their rows, the first on 2031-05-16 — clear Access Type there first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  assert.equal(await ends(three(), '2031-05-13'), 'Kiln Hour (made up): 3 upcoming hosted events would lose their rows, the first on 2031-05-14 — clear Access Type there first'); // SHEETWORDS-01 (2026-12-21): re-pointed — the columns' new names; the old capitals until then
  // A past event, and one that is on no row before the move, block nothing.
  assert.equal(await ends(dbOf({ events: [dbEvent('e-past', '2031-05-10T01:45:00.000Z')] }), '2031-05-11'), null);
  assert.equal(await ends(dbOf({ events: [dbEvent('e-off', '2031-05-15T04:00:00.000Z')] }), '2031-05-13'), null);
  // A plan that hosts nothing: the two reads before its update, and none after it.
  const quiet: Call[] = [];
  const bare = standIn(dbOf(), quiet);
  assert.deepEqual(await hostedRowsKept(bare, USER, PLAN, await hostedRowsHeld(bare, USER, PLAN, NOW)), { ok: true });
  assert.deepEqual(namesOf(quiet), ['operations_routine_steps.findMany', `${EVENTS}.findMany`]);

  // BY CONTENT. :165–:171 as main has them — the ends' locks, the re-zoned plans' locks and proof, and the line that stood blank, blank.
  const post = handlerOf(MOVE, 'POST');
  const lines = codeLinesOf(MOVE);
  assert.deepEqual(lines.slice(164, 171), [
    'outcome = await prisma.$transaction(async (tx) => {',
    'for (const e of plan.ends) await lockRoutine(tx, e.id, user.id);',
    'for (const z of plan.rezoned) await lockRoutine(tx, z.id, user.id);',
    'for (const z of plan.rezoned) await proveNoHistory(tx, user.id, rowById.get(z.id) as RoutineRow);',
    '',
    '',
    'const ended: { before: RoutineRow; after: RoutineRow }[] = [];',
  ]);
  // :172–:181 — THE ENDS' LOOP, line for line: main's ten, the held read joined to :174 and the decision to :179.
  assert.deepEqual(lines.slice(171, 181), [
    'for (const e of plan.ends) {',
    'const before = rowById.get(e.id) as RoutineRow;',
    'const endDate = asDate(e.end_date); const hostHeld = await hostedRowsHeld(tx, user.id, e.id, now);',
    'const row = await tx.operations_routines.update({',
    'where: { id: e.id, user_id: user.id },',
    'data: { name: e.renamed, end_date: endDate, next_due_at: nextDueAfter({ schedule_rrule: before.schedule_rrule, timezone: before.timezone, start_date: before.start_date, end_date: endDate, removed_days: before.removed_days }, now) },',
    'include: { steps: true },',
    "}); const kept = await hostedRowsKept(tx, user.id, e.id, hostHeld); if (!kept.ok) throw new MoveRefused(409, 'routines', hostedPlanWords(before.name, kept.words));",
    'ended.push({ before, after: row });',
    '}',
  ]);
  // In the loop, inside the move's one transaction: held BEFORE that plan's update — the loop's one write — the decision AFTER it, the
  // refusal thrown BEFORE the plan is pushed. Each plan is held and kept on its own: a `const` of the loop, handed to the decision.
  const txFrom = post.indexOf('outcome = await prisma.$transaction(async (tx) => {');
  const txTo = post.indexOf('}, { timeout: 60000 });');
  const loopFrom = post.indexOf('for (const e of plan.ends) { const before = rowById.get(e.id) as RoutineRow;');
  const loopTo = post.indexOf('const copies: {');
  assert.ok(txFrom >= 0 && txFrom < loopFrom && loopFrom < loopTo && loopTo < txTo, 'the loop is inside the move’s one transaction');
  const loop = post.slice(loopFrom, loopTo);
  const writes = [...loop.matchAll(new RegExp(TX_WRITE.source, 'g'))].map((m) => m.index);
  assert.deepEqual(writes.map((at) => loop.slice(at, at + 'tx.operations_routines.update('.length)), ['tx.operations_routines.update('], 'one write in the loop: that plan’s update');
  const heldAt = loop.indexOf('const hostHeld = await hostedRowsHeld(tx, user.id, e.id, now);');
  const keptAt = loop.indexOf('const kept = await hostedRowsKept(tx, user.id, e.id, hostHeld);');
  const thrownAt = loop.indexOf("if (!kept.ok) throw new MoveRefused(409, 'routines', hostedPlanWords(before.name, kept.words));");
  const pushedAt = loop.indexOf('ended.push({ before, after: row });');
  assert.ok(heldAt > 0 && heldAt < writes[0], 'the held read before the update');
  assert.ok(keptAt > loop.indexOf('include: { steps: true }, });') && loop.indexOf('include: { steps: true }, });') > writes[0], 'the decision after the update');
  assert.ok(thrownAt > keptAt && pushedAt > thrownAt, 'the refusal thrown before the plan is pushed');
  assert.ok(loop.trimEnd().endsWith('ended.push({ before, after: row }); }'), 'the push, as main has it, ends the loop');
  assert.deepEqual([count(post, 'hostedRowsHeld('), count(post, 'hostedRowsKept('), count(post, 'hostedPlanWords('), count(post, 'const hostHeld = '), count(post, 'const kept = ')], [1, 1, 1, 1, 1], 'asked once each, in the loop');
  // The refusal names the plan as it stood BEFORE the move — the move rolls back, so that is the name it keeps — never the name the update gave it.
  assert.equal(count(post, 'hostedPlanWords(before.name, kept.words)'), 1);
  assert.doesNotMatch(loop, /hostedPlanWords\((?:e\.renamed|e\.name|row\.name)\b/);
  // …and it is the move's own: a MoveRefused thrown in the transaction, answered by the catch that stood — 409 Conflict, its field, its message.
  inOrder(post, [
    "throw new MoveRefused(409, 'routines', hostedPlanWords(before.name, kept.words));",
    '}, { timeout: 60000 });',
    '} catch (error) {',
    'if (error instanceof MoveRefused) {',
    "return NextResponse.json({ error: error.status === 409 ? 'Conflict' : error.status === 404 ? 'Not found' : 'Validation', field: error.field, message: error.message }, { status: error.status });",
  ], 'the refusal');

  // THE LEAF: hostedRowsKept returns its answer and throws nothing; keepHostedRows is hostedRowsKept, then the throw.
  const answer = flat(functionBody(code(HOSTKEEP), 'hostedRowsKept') ?? assert.fail('no hostedRowsKept'));
  assert.equal(answer, KEPT_FN);
  assert.doesNotMatch(answer, /\bthrow\b|\bcatch\b|StopKeepRefused/, 'it returns its answer and throws nothing');
  assert.equal(flat(functionBody(code(HOSTKEEP), 'keepHostedRows') ?? assert.fail('no keepHostedRows')), KEEP_FN);
  // The move calls hostedRowsKept and says its own refusal; the five sites call keepHostedRows, as written. NO CATCH is added anywhere for this.
  const moveCode = code(MOVE);
  assert.doesNotMatch(moveCode, /keepHostedRows|StopKeepRefused/, 'the move asks for the answer — it catches no refusal of the leaf’s');
  for (const file of [PATCH, LINE, ADD]) assert.doesNotMatch(code(file), /hostedRowsKept|hostedPlanWords/, `${file} calls keepHostedRows, as written`);
  assert.deepEqual([PATCH, LINE, ADD].map((file) => count(code(file), 'await keepHostedRows(tx, ')), [2, 2, 1], 'the five sites');
  assert.deepEqual([[...post.matchAll(/\bcatch\b/g)].length, [...post.matchAll(/\btry\b/g)].length, [...post.matchAll(/\?\?/g)].length], [3, 3, 2], 'the handler’s catches and its two `??` are main’s — none joined');
  for (const n of [174, 179]) assert.doesNotMatch(lines[n - 1], /\bcatch\b|\btry\b|\?\?|\bMap\b|\[\]|\.push\(|\.get\(/, `:${n} joins no catch, no map and no default`);
  // Who names the two: the move and the leaf; the move and the hosting rules — and no file of the browser.
  const sources = filesUnder('src').filter((f) => !/\.test\.tsx?$/.test(f)).map((f) => [f, code(f)] as const);
  assert.ok(sources.length > 1000, 'the census reads src');
  assert.deepEqual(sources.filter(([, src]) => src.includes('hostedRowsKept')).map(([f]) => f), [MOVE, HOSTKEEP]);
  assert.deepEqual(sources.filter(([, src]) => src.includes('hostedPlanWords')).map(([f]) => f), [MOVE, HOSTED]);

  // WHAT STOOD, STANDS. The re-zoned plans' proof (:80–:90, :168) — they are refused on any hosted event, as before — and the catch (:264–:275).
  const whole_ = linesOf(MOVE);
  assert.equal(whole_.length, 355, 'the dated move keeps its 355 lines');
  assert.equal(sha256(whole_.slice(79, 90).join('\n')), MAIN_MOVE_PROOF, ':80–:90 — the proof is main’s, byte for byte');
  assert.ok(lines[87].endsWith('(await tx.operations_hosted_events.count({ where: { user_id: userId, OR: planOr } }));'), ':88 — a re-zoned plan’s hosted events, of any time');
  assert.equal(lines[88], "if (held > 0) throw new MoveRefused(409, 'routines', hasHistoryWords(routine.name));", ':89');
  assert.equal(sha256(whole_.slice(263, 275).join('\n')), MAIN_MOVE_CATCH, ':264–:275 — the catch is main’s, byte for byte: no line of it changed');
  assert.deepEqual([lines[263], lines[264], lines[274]], ['} catch (error) {', 'if (error instanceof MoveRefused) {', '}']);
  // The clock is the handler's own, read once before the plan (:119); lockRoutine's import stands (:51); the two imports joined :54.
  assert.equal(lines[118], 'const now = new Date();', ':119');
  assert.equal(count(post, 'new Date()'), 1);
  assert.equal(lines[50], "import { lockRoutine, nextDueAfter } from '@/lib/operations/routineCompletion';", ':51');
  assert.equal(lines[53], "import { loadPlanBook } from '@/lib/operations/loadPlanBook'; import { hostedRowsHeld, hostedRowsKept } from '@/lib/operations/hostKeep'; import { hostedPlanWords } from '@/lib/operations/hostedEvents';", ':54');
  // The file keeps its lines: 355; every line but the four joined is main's, at its own number; each joined line opens with main's own and says what joined it.
  // LOOKUP-EXACT-01 (2026-12-24): removed, not re-pointed (PINS-01) — a hash of a file this test’s own step never changed; the by-content checks beside it stay. As it stood: assert.equal(sha256(linesWithout(MOVE, MOVE_JOINED)), MAIN_MOVE_REST, '351 lines are main’s to the byte, each at its number');
  for (const [n, main] of Object.entries(MAIN_MOVE_LINE)) assert.ok(whole_[Number(n) - 1].startsWith(`${main} `), `:${n} still opens with main’s own line`);
  for (const n of MOVE_JOINED) assert.match(whole_[n - 1], /HOST-03b \((?:Alex, )?2026-12-18\): /, `:${n} says what joined it, and when`);
  assert.deepEqual([whole_[168], whole_[261]], ['', '        return { ended, copies, rezoned, shortened, opened };'], ':169 blank and :262 the return, as main has them');
  assert.equal(count(moveCode, EVENTS), 1, 'the re-zone’s proof counts them, as before — the rule’s reads are the leaf’s');
  // THE FORM IS NOT TOUCHED: it says a refused move in the route's own words — `message`, else `error`.
  assert.ok(flat(code(FORM)).includes('setRefusal(`${MOVE_FAILED_WORDS}: ${body?.message ?? body?.error ?? `${res.status}`}`);'), 'the form reads the refusal’s words');
  assert.deepEqual(filesUnder('src/components').filter((f) => /hostedPlanWords|hostedRowsKept/.test(whole(f))), [], 'no file under src/components names either');
});
