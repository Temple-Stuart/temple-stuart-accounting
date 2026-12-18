/**
 * THE LIVE STOP FIXTURE — the made-up trip two tests build their live stops from, and the stand-in client its sheet is read through.
 * Written in blogLive01.test.ts (BLOG-LIVE-01, 2026-12-04); moved here, as written, by HOME-LIVE-01 (2026-12-05), whose
 * homeLive01.test.ts builds its live stops the same way — so the two tests share one fixture and cannot drift (CLAUDE.md: reuse over
 * rebuild; importReader.ts is the precedent). Not a test file: npm test runs src/lib/__tests__/*.test.ts, and this is imported by two
 * of them.
 *
 * The sheet rows are BUILT THE WAY THE SUITE BUILDS THEM: the Time sheet's own answer function (ledgerAnswer.ts taskLedgerAnswerOf)
 * driven over a stand-in client — items01.test.ts P2-I1's and row02.test.ts P3-T3's stand-in, with reads01b.test.ts's record of each
 * call's where — so every row a test reads is a row the sheet really builds. Made-up everything: a place ("Port Lark, Gull Coast,
 * Lowland"), vendors ("Harbor Hostel", "Blue Gull Noodles", "Tin Roof Bar"), tags, accounts' names, 2027 days and amounts. No
 * database, no request, no clock.
 */
import assert from 'node:assert/strict';
import type { WasHereRow } from '../wasHere';
import { allSpanAsked, taskLedgerAnswerOf } from '../operations/ledgerAnswer';
import type { LedgerSheetRow } from '../operations/ledger';
import { liveStopsOf, type LiveStop, type LiveStopsAnswer } from '../liveStops';

// ── THE STAND-IN CLIENT, AND THE SHEET IT YIELDS ─────────────────────────────

export const OWNER = 'owner-made-up-1';
const ZONE = 'UTC';
export const PORT_LARK = 'Port Lark, Gull Coast, Lowland';
export const SALT_FLATS = 'Salt Flats, Lowland';
export const d0 = (day: string): Date => new Date(`${day}T00:00:00.000Z`);
const clockDate = (clock: string): Date => new Date(`1970-01-01T${clock}:00.000Z`);

/** A one-off (or, with `rule`, a repeating plan) of one line, as the sheet's own tables hold it. */
export interface Plan {
  readonly id: string;
  /** The line's activity — the row's TYPE. */
  readonly kind: string;
  /** The line's chart code. */
  readonly account: string;
  readonly day: string;
  /** 'HH:MM'; null — a charge on its date (an all-day line). 10:00 unless said. */
  readonly start?: string | null;
  /** The line's planned minutes. 180 unless said. */
  readonly minutes?: number | null;
  /** The line's budget, in dollars. 10 unless said; null — none. */
  readonly dollars?: number | null;
  readonly place?: string | null;
  readonly location?: string | null;
  /** The book: 'P' Personal unless said; 'B' the made-up shop's; 'X' no book of the owner's — its record is joined to no line. */
  readonly entity?: string;
  readonly covers?: readonly [string, string];
  /** The line's own ITEMS. */
  readonly items?: string | null;
  readonly rule?: string;
  readonly endDay?: string;
  readonly vendor?: { readonly name: string; readonly tag?: string | null; readonly via?: string | null; readonly viaTag?: string | null; readonly why?: string | null; readonly items?: string | null };
  readonly record?: { readonly outcome: 'done' | 'skipped'; readonly cents?: number | null; readonly rating?: number | null; readonly note?: string | null; readonly notes?: string | null; readonly what?: string | null; readonly id?: string }; // RECWHAT-01 (2026-12-05): and what got done there — the record's what
}

const startOfPlan = (p: Plan): string | null => (p.start === undefined ? '10:00' : p.start);
const minutesOfPlan = (p: Plan): number | null => (p.minutes === undefined ? 180 : p.minutes);
const entityOfPlan = (p: Plan): string => (p.entity === undefined ? 'P' : p.entity);
const nameOfPlan = (p: Plan): string => `${p.kind} · ${p.day}`;
export const slugOf = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** The routine row — one row serves the loader's read and the roles read, as items01's and row02's stand-ins hold it. */
function routineRowOf(p: Plan) {
  const start = startOfPlan(p);
  const once = start === null ? 'FREQ=DAILY;COUNT=1' : `FREQ=DAILY;COUNT=1;BYHOUR=${Number(start.slice(0, 2))};BYMINUTE=${Number(start.slice(3, 5))}`;
  return {
    id: p.id, entity_id: entityOfPlan(p), name: nameOfPlan(p), role: start === null ? 'all_day' : 'place', location_class: p.location === undefined ? 'travel' : p.location, place: p.place === undefined ? PORT_LARK : p.place, is_active: true,
    start_date: d0(p.day), end_date: d0(p.endDay === undefined ? p.day : p.endDay), removed_days: [], covers_from: p.covers === undefined ? null : d0(p.covers[0]), covers_to: p.covers === undefined ? null : d0(p.covers[1]),
    budget_amount: null, coa_code: null, schedule_rrule: p.rule === undefined ? once : p.rule, timezone: ZONE, start_time: start === null ? null : clockDate(start), end_time: null,
    steps: [{ id: `${p.id}-line`, is_active: true, budget_amount: p.dollars === undefined ? 10 : p.dollars, coa_code: p.account, step_order: 0, activity: p.kind, time_of_day: null, duration_minutes: minutesOfPlan(p), items: p.items === undefined ? null : p.items }],
  };
}

/** The plan-vendor row of a plan that names a vendor — for every occurrence of its line. */
function vendorRowsOf(p: Plan): unknown[] {
  if (p.vendor === undefined) return [];
  const v = p.vendor;
  const via = v.via === undefined || v.via === null ? null : { id: `v-${slugOf(v.via)}`, vendor_name: v.via, instagram_tag: v.viaTag === undefined ? null : v.viaTag };
  return [{
    id: `pv-${p.id}`, routine_id: null, step_id: `${p.id}-line`, task_id: null, occurrence_at: null, items: v.items === undefined ? null : v.items,
    vendor: { id: `v-${slugOf(v.name)}`, vendor_name: v.name, entity_id: entityOfPlan(p), instagram_tag: v.tag === undefined ? null : v.tag }, booked_via_id: via === null ? null : via.id, booked_via: via, why: v.why === undefined ? null : v.why,
    routine: null, step: { activity: p.kind, routine_id: p.id, routine: { name: nameOfPlan(p), timezone: ZONE } }, task: null,
  }];
}

/** The stop record of a plan that has one, at its line's own instant. */
function recordRowsOf(p: Plan): unknown[] {
  if (p.record === undefined) return [];
  const start = startOfPlan(p);
  if (start === null) return assert.fail(`${p.id}: an all-day line takes no record`);
  const r = p.record;
  const at = new Date(`${p.day}T${start}:00.000Z`);
  return [{
    id: r.id === undefined ? `rec-${p.id}` : r.id, routine_id: null, step_id: `${p.id}-line`, occurrence_at: at, outcome: r.outcome, done_at: new Date(at.getTime() + 60 * 60_000),
    actual_cents: r.cents === undefined ? null : r.cents, rating: r.rating === undefined ? null : r.rating, note: r.note === undefined ? null : r.note, notes: r.notes === undefined ? null : r.notes, what: r.what === undefined ? null : r.what, actual_minutes: null, // RECWHAT-01 (2026-12-05): the row says its what column, as the database would — null with none
    routine: null, step: { activity: p.kind, time_of_day: null, duration_minutes: minutesOfPlan(p), routine_id: p.id, routine: { name: nameOfPlan(p), timezone: ZONE, role: 'place' } },
  }];
}

/** The made-up chart: the five accounts, one more of the Personal book, and one of the shop's. */
const CHART = ([['P', '9100', 'Trip Flights'], ['P', '9200', 'Trip Lodging'], ['P', '9500', 'Trip Meals'], ['P', '9600', 'Trip Rides'], ['P', '9960', 'Trip Outings'], ['P', '6150', 'Pantry'], ['P', '9400', 'Trip Shows'], ['B', '9500', 'Client Meals']] as const)
  .map(([entity, accountCode, name]) => ({ id: `acct-${entity}-${accountCode}`, entity_id: entity, code: accountCode, name, account_type: 'expense', balance_type: 'D' }));
const ENTITIES = [{ id: 'B', name: 'Lark Shop', entity_type: 'sole_prop' }, { id: 'P', name: 'Personal', entity_type: 'personal' }];

export type Call = { readonly table: string; readonly method: string; readonly where: unknown };
type Tables = Readonly<Record<string, readonly unknown[]>>;
export const tablesOf = (plans: readonly Plan[]): Tables => ({
  entities: ENTITIES, chart_of_accounts: CHART, chart_of_sub_accounts: [], operations_routines: plans.map(routineRowOf), planned_item_vendors: plans.flatMap(vendorRowsOf),
  operations_stop_records: plans.flatMap(recordRowsOf).sort((a, b) => (a as { occurrence_at: Date }).occurrence_at.getTime() - (b as { occurrence_at: Date }).occurrence_at.getTime()), planned_item_links: [], operations_hosted_events: [], // HOST-03 (2026-12-18): the caller's hosted events — the answer's ninth read (ledgerAnswer.ts); none here. No such table was handed until then
});

/** The stand-in client: each table hands its rows — the routines a book's alone when the loader asks by book — and every call's where is kept. */
export function standIn(tables: Tables, calls: Call[] = []) {
  const latest = (days: readonly (Date | null)[]): Date | null => days.reduce<Date | null>((max, day) => (day !== null && (max === null || day > max) ? day : max), null);
  const earliest = (days: readonly (Date | null)[]): Date | null => days.reduce<Date | null>((min, day) => (day !== null && (min === null || day < min) ? day : min), null);
  const db: Record<string, unknown> = {};
  for (const table of Object.keys(tables)) {
    db[table] = {
      findMany: async (args: { where?: { entity_id?: unknown; end_date?: unknown } }) => {
        calls.push({ table, method: 'findMany', where: args.where });
        const where = args.where;
        if (table !== 'operations_routines' || where === undefined) return [...tables[table]];
        if (typeof where.entity_id === 'string') return tables[table].filter((row) => (row as { entity_id: string }).entity_id === where.entity_id);
        if (where.end_date === null) return tables[table].filter((row) => (row as { end_date: Date | null }).end_date === null);
        return [...tables[table]];
      },
      findFirst: async (args: { where?: unknown }) => { calls.push({ table, method: 'findFirst', where: args.where }); return tables[table].length === 0 ? null : tables[table][0]; },
      aggregate: async (args: { where?: unknown }) => {
        calls.push({ table, method: 'aggregate', where: args.where });
        const rows = tables[table] as readonly { start_date: Date | null; end_date: Date | null; covers_to: Date | null }[];
        return { _min: { start_date: earliest(rows.map((r) => r.start_date)) }, _max: { end_date: latest(rows.map((r) => r.end_date)), covers_to: latest(rows.map((r) => r.covers_to)) } };
      },
    };
  }
  return db as unknown as Parameters<typeof taskLedgerAnswerOf>[0];
}

/** The sheet of a set of plans, as the ledger GET's all=1 reads it: ALL's span, then the answer — read at 08:00 UTC on `today`. */
export async function sheetOf(plans: readonly Plan[], today: string): Promise<readonly LedgerSheetRow[]> {
  const db = standIn(tablesOf(plans));
  const span = await allSpanAsked(db, OWNER, today);
  if (!span.ok) return assert.fail(`the fixture's span was refused: ${span.message}`);
  return (await taskLedgerAnswerOf(db, OWNER, { from: span.from, to: span.to }, new Date(`${today}T08:00:00.000Z`))).sheet;
}

/** A typed stop, made up: its id, its start and its end. */
export const typedStop = (id: string, start: string, end: string | null): WasHereRow => ({ id, city: 'Old Quay', country: 'Lowland', countryCode: 'LL', start, end, experienceId: null, line: null, image: null, writtenOn: '2027-01-02', did: [], learned: [], events: [] });
/** The made-up typed log: two stops, the later ending 2027-03-04 — the seam. */
export const TYPED: readonly WasHereRow[] = [typedStop('old-quay-2027-02', '2027-02-20', '2027-03-04'), typedStop('first-cove-2027-02', '2027-02-01', '2027-02-20')];
export const SEAM = '2027-03-04';
export const BEFORE = '2027-03-01';
export const readAtOf = (today: string): string => `${today}T08:00:00.000Z`;

export async function liveOf(plans: readonly Plan[], today: string = BEFORE, typed: readonly WasHereRow[] = TYPED): Promise<LiveStopsAnswer> {
  return liveStopsOf(await sheetOf(plans, today), typed, { today, readAt: readAtOf(today) });
}
export const onlyStop = (answer: LiveStopsAnswer): LiveStop => { assert.equal(answer.stops.length, 1, 'one live stop'); return answer.stops[0]; };

// ── THE MADE-UP TRIP ─────────────────────────────────────────────────────────
// Port Lark, 2027-03-04 → 2027-03-13: nine nights. A flight in the day before, the stay, a shuttle on a date, a pass that holds booking
// days — and four things a day on three of its days.

export const FROM = '2027-03-04';
export const TO = '2027-03-13';
export const STAY: Plan = { id: 'stay', kind: 'Harbor Hostel', account: '9200', day: FROM, start: '15:00', minutes: null, dollars: 360, covers: [FROM, TO], vendor: { name: 'Harbor Hostel', tag: 'made.up_harborhostel', why: 'a bunk by the harbor wall' } };
export const FLIGHT: Plan = { id: 'flight', kind: 'Flight', account: '9100', day: '2027-03-03', start: '09:00', minutes: 240, dollars: 420, covers: [FROM, TO], vendor: { name: 'Lowland Air', via: 'Farefinch' } };
export const SHUTTLE: Plan = { id: 'shuttle', kind: 'Harbor Shuttle', account: '9600', day: '2027-03-05', start: null, minutes: null, dollars: 15 };
export const PASS: Plan = { id: 'pass', kind: 'Reef Pass', account: '9960', day: '2027-03-05', start: '08:00', minutes: 60, dollars: 60, covers: ['2027-03-05', '2027-03-08'], items: 'three days of the reef' };
export const dayPlans = (day: string): Plan[] => [
  { id: `brunch-${day}`, kind: 'Brunch', account: '9500', day, start: '10:00', minutes: 180, dollars: 10, vendor: { name: 'Blue Gull Noodles', tag: 'made.up_bluegull', why: 'closest bowl to the ferry', items: 'Noodle bowl' } },
  { id: `outing-${day}`, kind: 'Outing', account: '9960', day, start: '13:00', minutes: 300, dollars: 25 },
  { id: `dinner-${day}`, kind: 'Dinner', account: '9500', day, start: '18:00', minutes: 180, dollars: 15, vendor: { name: 'Tin Roof Bar', why: 'the only kitchen open late' } },
  { id: `night-${day}`, kind: 'Night Out', account: '9960', day, start: '21:00', minutes: 180, dollars: 20 },
];
export const THREE_DAYS = ['2027-03-04', '2027-03-05', '2027-03-06'];
export const TRIP: readonly Plan[] = [FLIGHT, STAY, SHUTTLE, PASS, ...THREE_DAYS.flatMap(dayPlans)];
export const dollars = (plans: readonly Plan[]): number => plans.reduce((sum, p) => sum + (p.dollars === undefined ? 10 : p.dollars === null ? 0 : p.dollars) * 100, 0);

// ── A TRIP HE IS IN THE MIDDLE OF ─────────────────────────────────────────────

export const PLACE = { city: 'Port Lark', region: 'Gull Coast', country: 'Lowland' };
/** A trip he is in the middle of: the first day's four are recorded — one over, one skipped, one with no amount, one under. */
export const recordedDay = (day: string): Plan[] => [
  { id: `brunch-${day}`, kind: 'Brunch', account: '9500', day, start: '10:00', minutes: 180, dollars: 10, vendor: { name: 'Blue Gull Noodles', tag: 'made.up_bluegull', why: 'closest bowl to the ferry' }, record: { outcome: 'done', cents: 1250, rating: 4, note: 'Noodle bowl' } },
  { id: `outing-${day}`, kind: 'Outing', account: '9960', day, start: '13:00', minutes: 300, dollars: 25, record: { outcome: 'skipped' } },
  { id: `dinner-${day}`, kind: 'Dinner', account: '9500', day, start: '18:00', minutes: 180, dollars: 15, vendor: { name: 'Lantern Deck', tag: 'lantern/deck' }, record: { outcome: 'done' } },
  { id: `night-${day}`, kind: 'Night Out', account: '9960', day, start: '21:00', minutes: 180, dollars: 20, vendor: { name: 'Pier & Co / Late Room' }, record: { outcome: 'done', cents: 1527, rating: 5 } },
];
export const DURING = '2027-03-06';
export const LIVED: readonly Plan[] = [{ ...FLIGHT, record: { outcome: 'done', cents: 43150 } }, { ...STAY, record: { outcome: 'done', cents: 36000 } }, SHUTTLE, PASS, ...recordedDay('2027-03-04'), ...dayPlans('2027-03-05'), ...dayPlans('2027-03-06')];
