import type { PrismaClient } from '@prisma/client';
import { buildBookingBudgetLines, buildRoutineBudgetLines } from '@/lib/budget/days'; import { buildRoutineOpenLines } from '@/lib/budget/openLines'; // PASTE-03 (2026-11-28): the occurrences that carry no money — imported on this line so the two lines the registry cites below do not move · ROW-02 (2026-11-30) (PART 3): and the booking rule, each booking's share of the period
import { BudgetInputError, toReportAccount, toReportEntity, toRoutinePlanInput, utcDay } from '@/lib/budget/reportInputs'; // SHEET-04 (2026-11-30): and utcDay — how ALL's three @db.Date days read (allSpanAsked, below)
import type { RoutineWords } from '@/lib/budget/planLines';
import { loadRoutineBudgetInputs } from '@/lib/operations/routineBudgetInputs';
import { LINKED_POSTING_SELECT } from '@/lib/calendar/postingAmount';
import { accountPlacesOf, allSpanOf, bookingSharesOf, firstPlanDayOf, ledgerOf, linkInputOf, planMinutesOf, routineClocksOf, routineSchedulesOf, type AllSpanResult, type LedgerRecordInput } from '@/lib/operations/ledger'; // SHEET-02 (2026-11-29): and each routine's schedule · ROW-02 (2026-11-30) (PART 3): and each booking's share, by routine
import { recordsWindowOf, refusedWords, stopRecordRowOf } from '@/lib/operations/stopRecord'; import { hostedCountsOf, hostedEventRowOf } from '@/lib/operations/hostedEvents'; // HOST-03 (2026-12-18): a hosted event's row as a route answers it — imported on this line so the two lines the registry cites below do not move · HOST-05a (2026-12-19): and its guests counted by their status (hostedCountsOf)
import { plannedMinutesOf } from '@/lib/operations/supersession';
import { locationClassOf } from '@/lib/operations/locationClass'; // COALEVELS-01 (2026-11-27): a routine's stored Location, read by its one rule — imported on this line so the two lines the registry cites below do not move · ROWPLACE-01 (2026-11-30): stayRowOf stood first on it — the stays read is gone
import { instantToZoned } from '@/lib/time'; import { isOnceRRule } from '@/lib/operations/rruleHelpers'; // EDIT-01 (2026-11-28): whether a routine is a one-off — imported on this line so the two lines the registry cites below do not move

/**
 * READS-01b (Alex, 2026-11-07, ruling A) — THE TASK LEDGER'S ANSWER, AS A FUNCTION.
 *
 * GET /api/operations/ledger's body after its gate and its span (LEDGER-01, LEDGER-03, TIME-03, WORK-03b — the route's
 * header keeps the story), moved here VERBATIM: the two windows, the caller's entities, the nine reads (HOST-03 (2026-12-18): the caller's hosted events in the records' window joined them — eight until then; ROWPLACE-01 (2026-11-30): the stays read went, a row's place its routine's own — nine until then; COALEVELS-01 (2026-11-27): the caller's active sub-accounts joined them — eight until then; the chart read selects its id and the roles read the routine's location_class too) beside each
 * other (the chart, the ONE loader per entity, the routine roles and places, the plan's vendors, the records in the
 * span's window with their plan's words, the first record, the occurrence links with each posting's lines, the hosted events in that window), the words,
 * the accounts, the first record's day, ledgerOf, and the exact answer object the route serializes —
 * `{ from, to, as_of, first_record, rows, sheet, tones, recording, editing, said, bookings }` (sheet: TIMESHEET-01, 2026-11-24; tones: TIMESHEET-03, 2026-11-24; recording: TIMESHEET-02, 2026-11-24; editing: EDIT-01, 2026-11-28; bookings: ROW-02, 2026-11-30). RECORD_PLAN and its helpers (RecordRow, recordInputOf, HOUR_MS,
 * DAY_MS, messageOf) moved with it (SUPERSEDE-00 decision 9); the registry's Time row cites RECORD_PLAN's two lines here.
 * SUPERSEDE-01c (Alex, 2026-11-08, ruling D): HOUR_MS retired; the records' window is stopRecord.ts recordsWindowOf. PASTE-03 (Alex, 2026-11-28): beside the Budget's lines the answer builds the occurrences that carry no money (budget/openLines.ts — the lines that name their account and no amount), once, over the routines it already read — no query added — and hands ledgerOf both, with the two builders' not-placed lists together.
 *
 * The caller's id is the parameter: every where names it (userId / user_id: userId). THE CLOCK IS NOT READ HERE: `now`
 * is a parameter — the route reads it once and hands it in, and so does /api/home-ledger, which calls this function
 * directly instead of the route (no route calls a route — HOME-LEDGER-01's in-process call retired here, as READS-01a
 * retired the travel ones). No read is reordered, renamed, widened or narrowed; no query is added. READ-ONLY: zero
 * writes, no travel, no paid service. The answer is WIRE-SHAPED as built: the rows (ledger.ts LedgerRow) and what is said
 * carry strings, numbers, booleans and nulls — `day` is 'YYYY-MM-DD', the address's instant and as_of ISO text — so the
 * one reader (travelLedger.ts listOf, in the home ledger) sees exactly what it saw through the JSON wire. A refusal
 * thrown here (BudgetDaysError, BudgetInputError, a row naming no plan) lands in the caller's catch, as it did in the
 * route's. SHEET-04 (Alex, 2026-11-30): allSpanAsked, at the foot — ALL's span from ONE aggregate of the caller's routines, for the GET's all=1.
 */
type Db = Pick<PrismaClient, 'entities' | 'chart_of_accounts' | 'chart_of_sub_accounts' | 'operations_routines' | 'planned_item_vendors' | 'operations_stop_records' | 'planned_item_links' | 'operations_hosted_events'>;

const DAY_MS = 86_400_000;
const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** The plan's words a record is read with: the step's routine for a line, the routine for a stepless one. */
const RECORD_PLAN = {
  routine: { select: { name: true, timezone: true, role: true, start_time: true, end_time: true } },
  step: { select: { activity: true, time_of_day: true, duration_minutes: true, routine_id: true, routine: { select: { name: true, timezone: true, role: true } } } },
} as const;

type RecordRow = Parameters<typeof stopRecordRowOf>[0] & {
  readonly routine: { readonly name: string; readonly timezone: string; readonly role: string; readonly start_time: Date | null; readonly end_time: Date | null } | null;
  readonly step: { readonly activity: string; readonly time_of_day: Date | null; readonly duration_minutes: number | null; readonly routine_id: string; readonly routine: { readonly name: string; readonly timezone: string; readonly role: string } } | null;
};

/** A row with its plan's words → the rule's input. A row naming no plan is the database's error (the migration's CHECK holds one). */
function recordInputOf(row: RecordRow): LedgerRecordInput {
  const record = stopRecordRowOf(row);
  if (row.step !== null) {
    return { record, routineId: row.step.routine_id, routineName: row.step.routine.name, zone: row.step.routine.timezone, role: row.step.routine.role, activity: row.step.activity, timeOfDay: row.step.time_of_day === null ? null : row.step.time_of_day.toISOString().slice(11, 16), durationMinutes: plannedMinutesOf({ kind: 'line', duration_minutes: row.step.duration_minutes }) };
  }
  if (row.routine === null || row.routine_id === null) throw new Error(`ledger GET: record ${row.id} names no plan — the migration's CHECK holds one`);
  return { record, routineId: row.routine_id, routineName: row.routine.name, zone: row.routine.timezone, role: row.routine.role, activity: null, timeOfDay: null, durationMinutes: plannedMinutesOf({ kind: 'routine', start_time: row.routine.start_time, end_time: row.routine.end_time }) };
}

/** LEDGER-03: a link as the rule joins it — the three fields a record is addressed by, and the posting's amount by the one rule. A link of a routine kind with no instant is the database's error (the migration's CHECK holds one). */
// ROUTINES-03 (Alex, 2026-10-25): linkInputOf moved to ledger.ts, unchanged — the routines' month route reads a link the same way.

/** The task ledger for a span of days — the route's body after its gate, the clock handed in. */
export async function taskLedgerAnswerOf(db: Db, userId: string, span: { from: string; to: string }, now: Date) {
  const { from, to } = span;
  // The occurrence vendors' window (planLines.ts vendorWindow's rule, over the span).
  const vendorsFrom = new Date(Date.parse(`${from}T00:00:00.000Z`) - DAY_MS);
  const vendorsTo = new Date(Date.parse(`${to}T00:00:00.000Z`) + 2 * DAY_MS);

  const entities = await db.entities.findMany({ where: { userId: userId }, select: { id: true, name: true, entity_type: true }, orderBy: { name: 'asc' } });
  const entityIds = entities.map((e) => e.id);
  const books = entities.map(toReportEntity);

  const [chart, routineGroups, roles, subAccountRows, planVendors, recordRows, firstRow, linkRows, hostRows] = await Promise.all([
    db.chart_of_accounts.findMany({
      where: { entity_id: { in: entityIds }, entity: { userId: userId } },
      select: { id: true, entity_id: true, code: true, name: true, account_type: true, balance_type: true }, // COALEVELS-01 (2026-11-27): its id too — a sub-account names its account by it
    }),
    Promise.all(entities.map(async (e) => ({ entityId: e.id, rows: await loadRoutineBudgetInputs(db, userId, e.id) }))),
    db.operations_routines.findMany({ where: { user_id: userId }, select: { id: true, role: true, location_class: true, place: true, steps: { where: { is_active: true }, select: { id: true, items: true } } } }), // COALEVELS-01 (2026-11-27): the routine's Location too · ROWPLACE-01 (2026-11-30): and its own place — a row's CITY · REGION · COUNTRY · ITEMS-01 (Alex, 2026-12-01): and each active line's id and its own ITEMS — the same read, no query added
    // COALEVELS-01 (2026-11-27): THE ONE READ ADDED — the caller's active sub-accounts, each naming its account by id; a row's TYPE is the one of its line's account whose name is the stop's (ledger.ts ledgerOf).
    db.chart_of_sub_accounts.findMany({ where: { userId: userId, is_archived: false }, select: { account_id: true, code: true, name: true, whatsapp_group_link: true } }), // STOPPAGE-01 (2026-12-21): and each TYPE's WhatsApp group link — a column more of the read that gives a row its TYPE; no query added
    db.planned_item_vendors.findMany({
      where: { user_id: userId, OR: [{ occurrence_at: null }, { occurrence_at: { gte: vendorsFrom, lt: vendorsTo } }] },
      select: {
        id: true, routine_id: true, step_id: true, task_id: true, occurrence_at: true, items: true, // TIMESHEET-04b (2026-11-27): the row's planned items, and (next line) its vendor's Instagram tag — two columns more of a read that already ran; no query added
        vendor: { select: { id: true, vendor_name: true, entity_id: true, instagram_tag: true } }, booked_via_id: true, booked_via: { select: { id: true, vendor_name: true, instagram_tag: true } }, why: true, // VIA-01 (2026-11-30): and the row's booked via — who was paid when it is not the vendor — with its name and its own tag; the same read, no query added · PLANWHY-01 (2026-12-04): and the row's why — one column more of the same read
        routine: { select: { name: true, timezone: true } },
        step: { select: { activity: true, routine_id: true, routine: { select: { name: true, timezone: true } } } },
        task: { select: { title: true } },
      },
    }),
    // SUPERSEDE-01c (Alex, 2026-11-08, ruling D): the records' window by its one owner — stopRecord.ts recordsWindowOf (recordWindow's rule over the span: the instants that can fall on a day of the span in ANY zone); the rule places each exactly.
    db.operations_stop_records.findMany({
      where: { user_id: userId, occurrence_at: recordsWindowOf(from, to) },
      include: RECORD_PLAN,
      orderBy: { occurrence_at: 'asc' },
    }),
    db.operations_stop_records.findFirst({ where: { user_id: userId }, include: RECORD_PLAN, orderBy: { occurrence_at: 'asc' } }),
    // LEDGER-03: the caller's links of a routine occurrence or a line, in the records' window, with each posting's lines — one query.
    db.planned_item_links.findMany({
      where: { user_id: userId, target_kind: { in: ['routine', 'routine_line'] }, target_instant: recordsWindowOf(from, to), journal_entry: { userId: userId } },
      select: { target_kind: true, target_id: true, target_instant: true, journal_entry_id: true, share_cents: true, journal_entry: { select: LINKED_POSTING_SELECT } },
      orderBy: { linked_at: 'asc' },
    }),
    // HOST-03 (Alex, 2026-12-18): THE ONE READ ADDED — the caller's hosted events whose occurrence lies in the records' window, by the eight columns a row of them is read by (hostedEvents.ts HostedEventDbRow). By the caller's user_id, as every read here; each event rides its own row of the sheet (ledger.ts ledgerOf).
    db.operations_hosted_events.findMany({
      where: { user_id: userId, occurrence_at: recordsWindowOf(from, to) },
      select: { id: true, routine_id: true, step_id: true, occurrence_at: true, mode: true, spots: true, rsvp_by: true, invite: true, guests: { select: { status: true } } }, // HOST-05a (2026-12-19): and each guest's status ALONE — no guest's id, user, note or decided-at — counted below (hostedEvents.ts hostedCountsOf); the same read, by the same where, no query added: the eight columns alone until then
    }),
  ]);

  const bookOf = (entityId: string, what: string) => {
    const book = books.find((b) => b.id === entityId);
    if (book === undefined) throw new BudgetInputError('unknown-entity', `${what} names entity ${entityId}, which is not one of the caller's entities`);
    return book;
  };
  const routineInputs = routineGroups.flatMap((group) => group.rows.map((row) => toRoutinePlanInput(row, bookOf(group.entityId, `the routines of entity ${group.entityId}`))));
  const built = buildRoutineBudgetLines(routineInputs, from, to);
  // PASTE-03 (Alex, 2026-11-28): the occurrences that carry no money — of the lines that name their account and no amount — built ONCE, by the same expansion as the lines above, from the routines the loader already read. ROW-02 (Alex, 2026-11-29) (PART 3): each booking's share of the period's days — the covered routines the loader already read, through SHEET-03's one split (days.ts buildBookingBudgetLines), ONCE, over the span; read by routine below (ledger.ts bookingSharesOf) and counted by TOTAL in place of a booking's price on its START DATE (its row keeps that price — the lines above). No query added. What the split cannot place — an amount not whole cents, or a code its book does not parse, both refused by the routes — has no share, and TOTAL counts none of it; its row, when its START DATE is in the span, carries no BUDGET either (the lines above list it).
  const opened = buildRoutineOpenLines(routineInputs, from, to); const covered = routineInputs.filter((r) => r.covers !== null); const booked = buildBookingBudgetLines(covered, from, to);
  const routineWords = new Map<string, RoutineWords>(routineGroups.flatMap((group) => group.rows.map((row): [string, RoutineWords] => [row.id, {
    name: row.name,
    timezone: row.timezone,
    steps: new Map(row.steps.map((s) => [s.id, { activity: s.activity, timeOfDay: s.time_of_day }])),
  }])));
  const accounts = chart.map((row) => toReportAccount(row, bookOf(row.entity_id, `chart row ${JSON.stringify(row.code)}`)));
  // COALEVELS-01 (2026-11-27): each sub-account as the rule names it — by its account's book and code, as the one reader above reads the chart row. A sub-account whose account is no chart row read is thrown by name.
  const accountOfId = new Map(chart.map((row, i) => [row.id, accounts[i]]));
  const subAccounts = subAccountRows.map((s) => {
    const account = accountOfId.get(s.account_id);
    if (account === undefined) throw new Error(`ledger GET: sub-account ${JSON.stringify(s.code)} ${JSON.stringify(s.name)} names account ${s.account_id}, which is no chart row read`);
    const whatsapp: unknown = s.whatsapp_group_link; if (whatsapp !== null && typeof whatsapp !== 'string') throw new Error(`ledger GET: sub-account ${JSON.stringify(s.code)} ${JSON.stringify(s.name)} came back with its WhatsApp group link ${whatsapp === undefined ? 'not read' : 'not text'} — the read selects it: a link, or null for none`); return { entityId: account.entityId, code: account.code, sub: s.code, name: s.name, whatsapp }; // STOPPAGE-01 (2026-12-21): and its WhatsApp group link, as read — one not read, or not text, is thrown by name, never read as no link; the four alone until then
  });

  // The earliest instant is the earliest local day in every zone (UTC−12 … UTC+14 cannot reorder two instants' days).
  let firstRecord: { readonly day: string } | { readonly words: string } | null = null;
  if (firstRow !== null) {
    const first = recordInputOf(firstRow);
    try {
      firstRecord = { day: instantToZoned(new Date(first.record.occurrence_at), first.zone).date };
    } catch (error) {
      firstRecord = { words: refusedWords('timezone not recognised', `${JSON.stringify(first.zone)}: ${messageOf(error)}`) };
    }
  }

  const ledger = ledgerOf({
    from,
    to,
    now,
    records: recordRows.map(recordInputOf),
    links: linkRows.map(linkInputOf),
    hosts: hostRows.map((row) => ({ ...hostedEventRowOf(row), ...hostedCountsOf(row.id, row.guests) })), // HOST-05a (2026-12-19): each hosted event as a route answers it, with its guests counted by their status — going and applied (hostedEvents.ts hostedCountsOf); an impossible row, or a guest's status outside the five, is thrown by name there. Each as a route answers it alone until then (HOST-03, 2026-12-18)
    lines: built.lines,
    open: opened.open,
    notPlaced: [...built.notPlaced, ...opened.notPlaced],
    routines: routineWords,
    roles: new Map(roles.map((r) => [r.id, r.role])),
    // COALEVELS-01 (2026-11-27): every routine's Location, read by its one rule (a stored one that is neither of the two is thrown by name), and the sub-accounts.
    locations: new Map(roles.map((r) => [r.id, locationClassOf(r.location_class, `routine ${r.id}`)])),
    subAccounts,
    // EDIT-01 (Alex, 2026-11-28): each routine's one-off-ness by its one rule (rruleHelpers.ts isOnceRRule), over the routines the loader already read (routineInputs) — what a row's plan cells may change; no query added.
    once: new Map(routineInputs.map((r): [string, boolean] => [r.id, isOnceRRule(r.scheduleRrule)])),
    // EDIT-02 (Alex, 2026-11-28): each routine's own clock, START and END as its row holds them (routineClocksOf), over the routines the loader already read — what a repeating plan's START sends its END with; no query added.
    clocks: routineClocksOf(routineInputs), schedules: routineSchedulesOf(routineInputs), // SHEET-02 (Alex, 2026-11-29): and each routine's schedule — its rule, its first and last day (routineSchedulesOf) — a row's END DATE, RECURRING and FREQUENCY; on this line, so the file keeps its length; no query added
    // TIMESHEET-01 (Alex, 2026-11-24): each plan's planned minutes by the one rule, over the routines the loader already read (routineInputs) — the sheet prints them on a line with no record; no query added.
    minutes: planMinutesOf(routineInputs),
    vendors: planVendors,
    // ROWPLACE-01 (Alex, 2026-11-30): every routine's own place as stored — a row's CITY · REGION · COUNTRY; no trip is read (the stays were, until then). ITEMS-01 (Alex, 2026-12-01): and every active line's own ITEMS, by its id — on this line, so the file keeps its length.
    places: new Map(roles.map((r): [string, string | null] => [r.id, r.place])), lineItems: new Map(roles.flatMap((r) => r.steps.map((s): [string, string | null] => [s.id, s.items]))),
    accounts: accounts.map((a) => ({ entityId: a.entityId, code: a.code, name: a.name })),
    books: books.map((b) => ({ id: b.id, entityType: b.entityType })),
  });
  // TIMESHEET-01 (Alex, 2026-11-24): the answer gains ONE list, `sheet` — the table's rows; `rows` is as it was (/api/home-ledger reads it). TIMESHEET-03 (Alex, 2026-11-24, ruling B.5): and ONE key, `tones`, after `sheet` — each account's place among the accounts the caller's active plans use (ledger.ts accountPlacesOf), from the routines the loader already read (routineInputs, as planMinutesOf reads them above): no query is added, removed, widened or reordered. TIMESHEET-02 (Alex, 2026-11-24, rulings B and J.2): and ONE key, `recording`, after `tones` — what each sheet row's record form is given, by the row's key, built by the rule from what it already holds (ledger.ts ledgerOf): again no query is added, removed, widened or reordered. EDIT-01 (Alex, 2026-11-28): and ONE key, `editing`, after `recording` — what each sheet row's cells can change, by the row's key, built by the rule beside `recording` (ledger.ts ledgerOf); no query is added. ROW-02 (Alex, 2026-11-29) (PART 3): and ONE key, `bookings`, last — each booking's share of the period's days, by routine (ledger.ts bookingSharesOf): what TOTAL counts.
  const bookings = bookingSharesOf(booked.lines, routineWords, covered); return { from, to, as_of: now.toISOString(), first_record: firstRecord, rows: ledger.rows, sheet: ledger.sheet, tones: accountPlacesOf(routineInputs), recording: ledger.recording, editing: ledger.editing, said: ledger.said, bookings };
}

export type TaskLedgerAnswer = Awaited<ReturnType<typeof taskLedgerAnswerOf>>;

/**
 * SHEET-04 (Alex, 2026-11-30) — ALL's span from the caller's own rows, for the GET's all=1: ONE aggregate, user-scoped, over the
 * caller's active routines (one-offs and plans — is_active, as the ONE loader reads them): the earliest start_date, the latest
 * end_date and the latest covers_to — three days, not the rows; each @db.Date read as its day (reportInputs.ts utcDay), none
 * where no routine holds one. SHEET-04b (Alex's yes, 2026-12-02 — "Yes, show every row"): then ONE more read, user-scoped — the
 * caller's active routines with no end_date that start after the base TO (the latest of today and those two last days): their
 * schedule_rrule, timezone, start_date, end_date and removed_days, and each one's first day (ledger.ts firstPlanDayOf — none when
 * every day within RULE_DAY_HORIZON is removed: it adds nothing), handed to allSpanOf as firstDays. ledger.ts allSpanOf decides
 * the span, or refuses it by name. taskLedgerAnswerOf is untouched.
 */
export async function allSpanAsked(db: Pick<Db, 'operations_routines'>, userId: string, today: string): Promise<AllSpanResult> {
  const days = await db.operations_routines.aggregate({ where: { user_id: userId, is_active: true }, _min: { start_date: true }, _max: { end_date: true, covers_to: true } });
  const dayOf = (date: Date | null): string | null => (date === null ? null : utcDay(date));
  const lastEnd = dayOf(days._max.end_date);
  const lastCoversTo = dayOf(days._max.covers_to);
  const baseTo = [lastEnd, lastCoversTo].reduce<string>((latest, day) => (day !== null && day > latest ? day : latest), today);
  const later = await db.operations_routines.findMany({
    where: { user_id: userId, is_active: true, end_date: null, start_date: { gt: new Date(`${baseTo}T00:00:00.000Z`) } },
    select: { schedule_rrule: true, timezone: true, start_date: true, end_date: true, removed_days: true },
  });
  const firstDays = later.map(firstPlanDayOf).filter((day): day is string => day !== null);
  return allSpanOf({ firstStart: dayOf(days._min.start_date), lastEnd, lastCoversTo, firstDays }, today);
}
