/**
 * VENDOR-01 (2026-09-29) — THE VENDOR IS PLANNED: who a plan's money is paid to.
 *
 * ONE RULE for the two routes that write a vendor: the directory's create
 * (src/app/api/operations/vendor-directory/route.ts POST) and a plan's vendor
 * (src/app/api/operations/plan-vendors/route.ts). They read and write; this
 * decides. Pure: no Prisma client, no request, no clock (planMoney.ts is the
 * model).
 *
 * D1 ONE VENDOR LIST, per book: the directory. A name is read one way —
 * trimmed, every run of whitespace one space, 1–200 characters (VarChar(200),
 * schema :3920) — and a name the book already has, ignoring case, IS that
 * vendor, active or archived.
 *
 * THE ADDRESS speaks the link route's words (linkKeys.ts LINKABLE_KINDS; the
 * links route's readTarget): a kind, an id, and an instant — so a plan's vendor
 * and the posting that paid it share one key. No instant is EVERY occurrence; an
 * instant is ONE. A task happens once and takes no instant.
 *
 * THE CHECKS the plan-vendors route asks, in order, each refusal named:
 *   (d) the plan as /budget reads it — the routine (or a line's routine) in the
 *       ONE loader's list for its book, the line among its active lines, a task
 *       in PLAN_TASK_STATUSES;
 *   (e) THE VENDOR SITS WHERE THE MONEY SITS (D4) — decided by routinePlanned,
 *       the leaf /budget uses, called exactly as days.ts calls it;
 *   (f) an instant is an occurrence /budget builds — the route runs
 *       buildRoutineBudgetLines for that one routine over occurrenceWindow(), and
 *       the EXACT address (days.ts :158, occurrenceKey — SUPERSEDE-01c-fix, 2026-11-08: was :276) decides, among its lines or its
 *       not-placed list. Ruled D1 (b), 2026-09-29: the window is the instant's
 *       UTC day and two days either side. A routine-local day is never more than
 *       a day from the UTC day, so the window always holds the instant's
 *       routine-local day and both its neighbours, for every zone — and it needs
 *       no zone, so a routine /budget cannot place (its zone, its schedule) is
 *       refused in the builder's own words;
 *   (g) the vendor — the caller's, active, in the plan's book;
 *   (h) THE GRAIN (D2) — a plan holding one grain refuses the other. The
 *       database holds the same (the migration's trigger, tagged GRAIN_TAG).
 * A vendor never changes a figure (D5): nothing here reads or writes an amount
 * except to ask whether there is one.
 */
import { isValidUuid } from '@/lib/operations/parseUuid'; import { headWordOf } from '@/lib/operations/ledgerColumns'; // SHEETWORDS-01 (2026-12-21): a column's name, from the leaf that imports nothing — ledger.ts imports this file, so it never reads ledger.ts; on this line, so the file keeps its length
import { routinePlanned } from '@/lib/operations/routineLines';
import { holdsControl } from '@/lib/operations/stopRecord';
import type { LinkableKind } from '@/lib/calendar/linkKeys';
import type { IsoDay } from '@/lib/budget/report';
import {
  PLAN_TASK_STATUSES, isIsoDay, occurrenceKey, wholeRoutineKey,
  type DayRuleResult, type OccurrenceAddress, type OccurrenceKind, type RoutinePlanInput,
} from '@/lib/budget/days';
import { BudgetInputError, utcDay } from '@/lib/budget/reportInputs';
import { instantToZoned } from '@/lib/time';

// ── REFUSALS ────────────────────────────────────────────────────────────────

/** A named refusal: nothing is written. 404 never confirms another user's row. */
export interface Refusal {
  readonly ok: false;
  readonly status: 400 | 404 | 409;
  readonly error: string;
  readonly message: string;
}

const refuse = (status: Refusal['status'], error: string, message: string): Refusal => ({ ok: false, status, error, message });

/** The fixed tag the migration's grain trigger opens its message with. */
export const GRAIN_TAG = 'PLAN_VENDOR_GRAIN';
/** ITEMS-01 (Alex, 2026-12-01): the fixed tag both line-items triggers open their messages with (20261201120000_items_01_line_items) — a line's own ITEMS and ITEMS on a vendor row of it are never both. */
export const LINE_ITEMS_TAG = 'PLAN_LINE_ITEMS';

// ── D1: THE NAME ────────────────────────────────────────────────────────────

/** operations_vendor_directory.vendor_name is VarChar(200) — counted in characters, as Postgres counts them. */
export const VENDOR_NAME_MAX = 200;

const spaced = (raw: string): string => raw.trim().replace(/\s+/g, ' ');

/** A typed name → the name as the directory keeps it, or why not. */
export function readVendorName(raw: unknown): { readonly ok: true; readonly name: string } | Refusal {
  if (typeof raw !== 'string') return refuse(400, 'bad-name', 'name must be text');
  const name = spaced(raw);
  const length = Array.from(name).length;
  if (length === 0) return refuse(400, 'bad-name', 'a vendor needs a name');
  if (length > VENDOR_NAME_MAX) return refuse(400, 'bad-name', `a vendor name is at most ${VENDOR_NAME_MAX} characters — this one is ${length}`);
  return { ok: true, name };
}

/** Two names are one vendor when, read the same way, they are equal ignoring case. */
export const vendorNameKey = (raw: string): string => spaced(raw).toLowerCase();

/**
 * COALEVELS-01 (TIMESHEET-04c, Alex, 2026-11-27): two Instagram tags are ONE handle when they are equal ignoring case — how the paste compares a row's
 * tag with the tag a vendor already carries, or with one an earlier row gave it. It sits here, beside the name's key, and not in the tag's section
 * below: that section lower-cases nothing. The tag is KEPT as typed (readInstagramTag); this is only how two are compared.
 */
export const instagramTagKey = (tag: string): string => tag.toLowerCase();

/** The book's vendor that already carries this name — active or archived — or null. */
export function takenBy<V extends { readonly vendor_name: string }>(name: string, vendors: readonly V[]): V | null {
  const key = vendorNameKey(name);
  return vendors.find((v) => vendorNameKey(v.vendor_name) === key) ?? null;
}

// ── TIMESHEET-04a (Alex, 2026-11-27): THE TAG, AND THE PLANNED ITEMS ─────────
//
// Two things a vendor's rows hold beside the name, each in a column of its own (the migration
// 20261127160000_timesheet_04_tag_items_notes), each read here ONE way and written by ONE route:
//   · a vendor's INSTAGRAM TAG — operations_vendor_directory.instagram_tag, written by the directory route's PATCH. "tag is own
//     column". It is the handle without its @: letters, digits, dots and underscores, 1 to 30 — the column's own CHECK. It is kept
//     as typed: nothing is lower-cased, and nothing is looked up — whether such an account exists is not this rule's to know;
//   · a plan's PLANNED ITEMS — planned_item_vendors.items, written by the plan-vendors route on the row that names the plan's
//     vendor, at that row's own grain: what is planned to be had at a stop — whether the stop is ahead is not the column's to say, and the route does not ask it — one line, at most 280 characters, never blank.
// null is NONE for both, and it is said, never guessed: a blank text is none, and a body that says nothing of items leaves what
// the row holds (itemsAfter).

/** operations_vendor_directory.instagram_tag is VarChar(30), and its CHECK holds the same shape. */
export const INSTAGRAM_TAG_MAX = 30;
export const INSTAGRAM_TAG_WORDS = `an Instagram tag is letters, digits, dots and underscores, ${INSTAGRAM_TAG_MAX} at most`;

/** A typed tag → the tag as the directory keeps it (no @), null for none, or why not. ONE leading @ is dropped; what is left is kept as typed. */
export function readInstagramTag(raw: unknown): { readonly ok: true; readonly tag: string | null } | Refusal {
  if (raw === null) return { ok: true, tag: null };
  if (typeof raw !== 'string') return refuse(400, 'bad-tag', 'instagramTag must be text, or null for none');
  const typed = raw.trim();
  if (typed === '') return { ok: true, tag: null };
  const tag = typed.startsWith('@') ? typed.slice(1) : typed;
  if (!/^[A-Za-z0-9._]{1,30}$/.test(tag)) return refuse(400, 'bad-tag', `${INSTAGRAM_TAG_WORDS} — ${JSON.stringify(typed)} is not one`);
  return { ok: true, tag };
}

/** A vendor's id as a route is handed it: a UUID is itself; anything else names no row — null, and no query is made for it. */
export function readVendorId(raw: unknown): string | null {
  return isValidUuid(raw) ? raw : null;
}

/** TIMESHEET-04b (2026-11-27): a tag as it is PRINTED — with its @. The directory keeps it without (readInstagramTag); the time sheet's cell and its CSV field print it through this one word (ledger.ts tagCellWords). */
export const instagramTagWords = (tag: string): string => `@${tag}`;
/** CARDS-01 (Alex, 2026-12-21): a tag's PAGE — Instagram's address for it, https://www.instagram.com/<tag>/, the tag as the directory keeps it (no @) and encoded as one part of the path: letters, digits, dots and underscores, the column's CHECK, are their own encoding. A Join me card's bubble links it (src/components/trip/LivePlaces.tsx). */
export const instagramTagHref = (tag: string): string => `https://www.instagram.com/${encodeURIComponent(tag)}/`;

/** planned_item_vendors.items is VarChar(280) — counted in characters, as readVendorName counts a name. */
export const PLANNED_ITEMS_MAX = 280;

/** Typed items → the one line the row keeps, null for none, or why not. */
export function readPlannedItems(raw: unknown): { readonly ok: true; readonly items: string | null } | Refusal {
  if (raw === null) return { ok: true, items: null };
  if (typeof raw !== 'string') return refuse(400, 'bad-items', 'items must be text, or null for none');
  const items = spaced(raw);
  if (items === '') return { ok: true, items: null };
  if (holdsControl(items)) return refuse(400, 'bad-items', 'control characters are not planned items');
  const length = Array.from(items).length;
  if (length > PLANNED_ITEMS_MAX) return refuse(400, 'bad-items', `planned items are at most ${PLANNED_ITEMS_MAX} characters — these are ${length}`);
  return { ok: true, items };
}

/** The items a row holds after a write: a body that says nothing of items (undefined) leaves what the row holds; null clears them; a text sets them. */
export function itemsAfter(held: string | null, said: string | null | undefined): string | null {
  return said === undefined ? held : said;
}

// ── THE ADDRESS ─────────────────────────────────────────────────────────────

export const PLAN_VENDOR_KINDS = ['routine_line', 'routine', 'project_task'] as const satisfies readonly (LinkableKind & OccurrenceKind)[];
export type PlanVendorKind = (typeof PLAN_VENDOR_KINDS)[number];

/** TAB13-04: the address IS days.ts's — the key /budget builds reads back into it. The instant, or null for every occurrence. */
export type PlanAddress = OccurrenceAddress;

/** (b) kind, id, instant — the link route's words; an id that is not a UUID names no row: 404. */
export function readPlanAddress(kind: unknown, id: unknown, instant: unknown): { readonly ok: true; readonly address: PlanAddress } | Refusal {
  if (typeof kind !== 'string' || !(PLAN_VENDOR_KINDS as readonly string[]).includes(kind)) {
    return refuse(400, 'bad-kind', `kind must be one of ${PLAN_VENDOR_KINDS.join(', ')}`);
  }
  if (!isValidUuid(id)) return refuse(404, 'not-found', 'No such plan');
  let at: Date | null = null;
  if (instant !== undefined && instant !== null) {
    at = typeof instant === 'string' ? new Date(instant) : new Date(Number.NaN);
    if (Number.isNaN(at.getTime())) return refuse(400, 'bad-instant', 'instant is not a valid timestamp');
    // TAB13-04 (R7 c): the instant's occurrence window must be days /budget reads — never the builder's 500.
    if (windowOf(at) === null) return refuse(400, 'bad-instant', `instant ${instant as string} is outside the days /budget reads — its occurrence window is not 'YYYY-MM-DD' days`);
  }
  if (kind === 'project_task' && at !== null) {
    return refuse(400, 'bad-instant', 'project_task carries no occurrence instant — a task happens once: its vendor is for every occurrence');
  }
  return { ok: true, address: { kind: kind as PlanVendorKind, id, instant: at } };
}

// ── THE BOOK ────────────────────────────────────────────────────────────────

export interface Book {
  readonly id: string;
  readonly name: string;
  readonly entity_type: string;
}

/** The plan's book among the caller's — the report's own refusal when it is not one (reportInputs.ts entityOf). */
export function bookOf(books: readonly Book[], entityId: string, what: string): Book {
  const book = books.find((b) => b.id === entityId);
  if (!book) throw new BudgetInputError('unknown-entity', `${what} names entity ${entityId}, which is not one of the viewer's entities`);
  return book;
}

// ── (d) THE PLAN AS /budget READS IT ────────────────────────────────────────

/** A routine's plan input, from the ONE loader's list for its book (mapped by reportInputs.ts toRoutinePlanInput). */
export function routineAsBudgetReads(
  loaded: readonly RoutinePlanInput[],
  routine: { readonly id: string; readonly name: string },
  lineId: string | null,
): { readonly ok: true; readonly routine: RoutinePlanInput } | Refusal {
  const input = loaded.find((r) => r.id === routine.id);
  if (!input) return refuse(409, 'inactive', `"${routine.name}" is not active — /budget does not read it`);
  if (lineId !== null && !input.steps.some((s) => s.id === lineId && s.isActive !== false)) {
    return refuse(409, 'inactive', `this line is not an active line of "${routine.name}" — /budget does not read it`);
  }
  return { ok: true, routine: input };
}

export interface TaskFacts {
  readonly title: string;
  readonly status: string;
  /** estimated_cost_usd as a Decimal string, or null. */
  readonly estimatedCostUsd: string | null;
}

export function taskAsBudgetReads(task: TaskFacts): { readonly ok: true } | Refusal {
  if (!(PLAN_TASK_STATUSES as readonly string[]).includes(task.status)) {
    return refuse(409, 'inactive', `"${task.title}" is ${task.status} — /budget counts a task only when it is ${PLAN_TASK_STATUSES.join(', ')}`);
  }
  return { ok: true };
}

// ── (e) THE VENDOR SITS WHERE THE MONEY SITS ────────────────────────────────

const NO_MONEY = 'a vendor is who a plan\'s money is paid to';

/** routinePlanned, called exactly as buildRoutineBudgetLines calls it (days.ts). */
function plannedOf(routine: RoutinePlanInput) {
  return routinePlanned({
    budget_amount: routine.budgetAmount,
    coa_code: routine.coaCode,
    steps: routine.steps.map((s) => ({ id: s.id, is_active: s.isActive, step_order: s.stepOrder, budget_amount: s.budgetAmount, coa_code: s.coaCode })),
  });
}

export type PlanFacts =
  | { readonly kind: 'routine'; readonly routine: RoutinePlanInput }
  | { readonly kind: 'routine_line'; readonly routine: RoutinePlanInput; readonly lineId: string }
  | { readonly kind: 'project_task'; readonly task: TaskFacts };

export function moneyIsHere(plan: PlanFacts): { readonly ok: true } | Refusal {
  if (plan.kind === 'project_task') {
    return plan.task.estimatedCostUsd === null ? refuse(409, 'no-money', `this task carries no estimate — ${NO_MONEY}`) : { ok: true };
  }
  const planned = plannedOf(plan.routine);
  if (plan.kind === 'routine') {
    if (planned.from === 'routine') return { ok: true };
    if (planned.from === 'lines') return refuse(409, 'money-on-lines', 'this routine\'s figure is the sum of its lines — its vendor goes on the line');
    return refuse(409, 'no-money', `this routine carries no amount — ${NO_MONEY}`);
  }
  const line = planned.lines.find((l) => l.id === plan.lineId);
  if (planned.from === 'lines' && line !== undefined && line.amount !== null) return { ok: true };
  // PASTE-03 (Alex, 2026-11-28) — THE VENDOR GOES WHERE THE ACCOUNT IS. One more pass: an active line that names its account and no
  // amount — a stop with no budget (planMoney.ts: the pair bends for a line) — takes a vendor too, unless the routine's own figure is
  // in force. Every refusal below stands, in its own words.
  if (planned.from !== 'routine' && line !== undefined && line.amount === null && line.coaCode !== null) return { ok: true };
  if (planned.from === 'routine') {
    return refuse(409, 'no-money', `this line carries no amount — ${NO_MONEY}; this routine's own figure is in force — its vendor goes on the routine`);
  }
  return refuse(409, 'no-money', `this line carries no amount — ${NO_MONEY}`);
}

// ── (f) AN OCCURRENCE /budget BUILDS ────────────────────────────────────────

const DAY_MS = 86_400_000;

/** The window as 'YYYY-MM-DD' days, or null when either end is no such day (an instant too near the edge of time). */
function windowOf(instant: Date): { readonly rangeFrom: IsoDay; readonly rangeTo: IsoDay } | null {
  const from = new Date(instant.getTime() - 2 * DAY_MS);
  const to = new Date(instant.getTime() + 2 * DAY_MS);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return null;
  const window = { rangeFrom: utcDay(from), rangeTo: utcDay(to) };
  return isIsoDay(window.rangeFrom) && isIsoDay(window.rangeTo) ? window : null;
}

/** Ruled D1 (b): the instant's UTC day and two days either side — every zone's local day and its neighbours. readPlanAddress has refused an instant whose window is not days. */
export function occurrenceWindow(instant: Date): { readonly rangeFrom: IsoDay; readonly rangeTo: IsoDay } {
  const window = windowOf(instant);
  if (window === null) throw new Error(`VENDOR-01: instant ${instant.toISOString()} has no occurrence window of days — readPlanAddress refuses it first`);
  return window;
}

/**
 * Does the builder's own output hold this exact occurrence — placed or not placed? PASTE-03 (Alex, 2026-11-28): or is it an
 * occurrence that carries no money — `open`, the occurrences of the lines that name their account and no amount
 * (src/lib/budget/openLines.ts buildRoutineOpenLines, over the same window). Required: a caller says them, an empty list when
 * there are none. Looked up by the same key, after the built lines and before the not-placed entries.
 */
export function occurrenceIn(
  built: DayRuleResult,
  routine: { readonly id: string; readonly name: string },
  address: PlanAddress & { readonly instant: Date },
  open: readonly { readonly sourceId: string; readonly day: IsoDay }[],
): { readonly ok: true; readonly day: IsoDay | null } | Refusal {
  const whole = built.notPlaced.find((n) => n.sourceId === wholeRoutineKey(routine.id));
  if (whole) return refuse(409, 'cannot-place', `/budget cannot place "${routine.name}": ${whole.reason}${whole.detail === null ? '' : ` — ${whole.detail}`}`);
  // TAB13-04 (R1): the key is days.ts's — the builder's own format, never rebuilt here.
  const key = occurrenceKey({ routineId: routine.id, lineId: address.kind === 'routine_line' ? address.id : null, instant: address.instant });
  const line = built.lines.find((l) => l.sourceId === key);
  if (line) return { ok: true, day: line.day };
  const opened = open.find((o) => o.sourceId === key);
  if (opened) return { ok: true, day: opened.day };
  const notPlaced = built.notPlaced.find((n) => n.sourceId === key);
  if (notPlaced) return { ok: true, day: notPlaced.day };
  return refuse(409, 'not-an-occurrence', `"${routine.name}" has no occurrence at ${address.instant.toISOString()} — /budget builds none at that instant`);
}

// ── (g) THE VENDOR ──────────────────────────────────────────────────────────

export interface VendorFacts {
  readonly id: string;
  readonly vendor_name: string;
  readonly entity_id: string;
  readonly is_active: boolean;
}

const bookName = (books: readonly Book[], entityId: string): string => {
  const book = books.find((b) => b.id === entityId);
  return book ? book.name : `entity ${entityId}, which is not one of your books`;
};

export function vendorFits(vendor: VendorFacts | null, planBook: Book, books: readonly Book[]): { readonly ok: true; readonly vendor: VendorFacts } | Refusal {
  if (vendor === null) return refuse(404, 'not-found', 'No such vendor');
  if (!vendor.is_active) return refuse(409, 'vendor-archived', `"${vendor.vendor_name}" is archived — a plan names an active vendor`);
  if (vendor.entity_id !== planBook.id) {
    return refuse(409, 'other-book', `"${vendor.vendor_name}" is a vendor of ${bookName(books, vendor.entity_id)}; this plan is in ${planBook.name} — a plan's vendor comes from its own book`);
  }
  return { ok: true, vendor };
}

// ── (h) THE GRAIN ───────────────────────────────────────────────────────────

/** A vendor row the plan already holds. */
export interface HeldVendor {
  readonly id: string;
  readonly occurrenceAt: Date | null;
  readonly vendorId: string;
  readonly vendorName: string;
}

/**
 * A plan holding one grain refuses the other (D2). The occurrences a plan holds
 * are named by their routine-local days — the routine's zone, the day /budget
 * places them on. A task holds no occurrence (the migration's CHECK).
 */
export function grainAllows(
  address: PlanAddress,
  held: readonly HeldVendor[],
  timezone: string | null,
): { readonly ok: true; readonly existing: HeldVendor | null } | Refusal {
  const every = held.find((h) => h.occurrenceAt === null) ?? null;
  if (address.instant !== null) {
    if (every !== null) {
      return refuse(409, 'grain', `this plan's vendor is "${every.vendorName}" for every occurrence — clear it before choosing one for a single occurrence`);
    }
    const at = address.instant.getTime();
    return { ok: true, existing: held.find((h) => h.occurrenceAt !== null && h.occurrenceAt.getTime() === at) ?? null };
  }
  const single = held.filter((h) => h.occurrenceAt !== null).sort((a, b) => (a.occurrenceAt as Date).getTime() - (b.occurrenceAt as Date).getTime());
  if (single.length > 0) {
    if (timezone === null) throw new Error(`VENDOR-01: a plan with no zone holds ${single.length} single-occurrence vendor(s) — a task never carries an occurrence`);
    let days: string[];
    try {
      days = [...new Set(single.map((h) => instantToZoned(h.occurrenceAt as Date, timezone).date))];
    } catch (error) {
      // TAB13-04 (R7 d): a zone /budget cannot read names no day — refused in words, never a 500 (the builder's reading, days.ts).
      return refuse(409, 'grain', `this plan holds a vendor for ${single.length} single occurrence${single.length === 1 ? '' : 's'}, and its routine's zone ${JSON.stringify(timezone)} cannot be read (${error instanceof Error ? error.message : String(error)}) — clear them before setting one vendor for every occurrence`);
    }
    return refuse(409, 'grain', `this plan holds a vendor for ${single.length} single occurrence${single.length === 1 ? '' : 's'} (${days.slice(0, 3).join(', ')}${days.length > 3 ? ', …' : ''}) — clear them before setting one vendor for every occurrence`);
  }
  return { ok: true, existing: every };
}

/** The write the address takes: the same vendor is unchanged, another replaces it, none creates. */
export function writeFor(existing: HeldVendor | null, vendorId: string): 'create' | 'replace' | 'unchanged' {
  if (existing === null) return 'create';
  return existing.vendorId === vendorId ? 'unchanged' : 'replace';
}

/**
 * Is this database error the migration's grain trigger refusing a row? The tag is
 * looked for in the error's message and, for a client error that carries one, its
 * meta — where the driver puts the database's own words.
 */
export function isGrainRefusal(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const meta = (error as { meta?: unknown }).meta;
  return error.message.includes(GRAIN_TAG) || (meta !== undefined && JSON.stringify(meta).includes(GRAIN_TAG));
}

// ── ITEMS-01 (Alex, 2026-12-01): A LINE KEEPS ITS OWN ITEMS — NEVER BOTH ──────
// A recurring plan's ITEMS are the plan's, the same on every day (operations_routine_steps.items), while its VENDOR is each day's. A line's own ITEMS
// and ITEMS on a vendor row of it never stand together — the migration's two triggers hold it, each raising LINE_ITEMS_TAG and then these words.
/** Items said for a vendor row of a line that keeps its own (Alex's words) — the plan-vendors POST's refusal, and the vendor-row trigger's. */
export const ITEMS_ON_LINE_WORDS = `this plan keeps its ${headWordOf('description')} on its line, for every day — they are changed there`; // SHEETWORDS-01 (2026-12-21): the column's name by headWordOf — ITEMS typed until then; the migration's trigger keeps its own words (20261201120000_items_01_line_items), read by its tag
/** A line given ITEMS while `n` vendor rows of it keep their own (Alex's words) — the line PATCH's refusal, and the line trigger's. */
export const ITEMS_HELD_BY_DAYS_WORDS = (n: number): string => `${n} day(s) of this plan keep their own ${headWordOf('description')} with their vendor — clear them there first`;
/** Items said (a text) for a vendor row of a line that keeps its own ITEMS — refused by name, 409, before any write; a body that says none, or clears them, passes. */
export function lineItemsAllow(said: string | null | undefined, lineItems: string | null): { readonly ok: true } | Refusal {
  return typeof said === 'string' && lineItems !== null ? refuse(409, 'line-items', ITEMS_ON_LINE_WORDS) : { ok: true };
}

/** ITEMS-01 (2026-12-01): is this database error a line-items trigger refusing a write — isGrainRefusal's twin, the one tag looked for in the message and its meta. */
export function isLineItemsRefusal(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const meta = (error as { meta?: unknown }).meta;
  return error.message.includes(LINE_ITEMS_TAG) || (meta !== undefined && JSON.stringify(meta).includes(LINE_ITEMS_TAG));
}

/** ITEMS-01: the count the line trigger refused with ("PLAN_LINE_ITEMS: n day(s) …"), read where isLineItemsRefusal looks; null for any other error — the vendor-row trigger's says no count. */
export function lineItemsHeldOf(error: unknown): number | null {
  if (!isLineItemsRefusal(error)) return null;
  const said = new RegExp(`${LINE_ITEMS_TAG}: (\\d+) day\\(s\\)`);
  const meta = (error as { meta?: unknown }).meta;
  const found = said.exec((error as Error).message) ?? (meta === undefined ? null : said.exec(JSON.stringify(meta)));
  return found === null ? null : Number(found[1]);
}

// ── VIA-01 (Alex, 2026-11-30): BOOKED VIA — WHO WAS PAID, BESIDE THE BUSINESS ──
// A vendor row names the business (vendor_id) and, when the money went to someone else — a booking site, a platform, an agent — who was paid:
// its booked via (planned_item_vendors.booked_via_id), a vendor of the same list and the plan's own book, never the row's own vendor (the
// migration's CHECK, 20261201130000_via_01_booked_via). The plan-vendors POST reads it beside items, the same way: a vendor id sets it, null
// clears it, absent keeps what the row holds (itemsAfter — the one reading of "unchanged"); the id is checked as the vendor's is (vendorFits).
/** BOOKED VIA naming the row's own vendor, either way round (Alex's words) — the plan-vendors POST's refusal, and the sheet's. */
export const VIA_IS_VENDOR_WORDS = `${headWordOf('bookedVia')} is who was paid when it is not the ${headWordOf('vendor')} — leave it blank`; // SHEETWORDS-01 (2026-12-21): the columns' names by headWordOf — BOOKED VIA and VENDOR typed until then
/** bookedViaId as the body says it: absent (undefined) keeps what the row holds, null clears it, a string names a vendor — checked by vendorFits once read; anything else refused, 400. */
export function readBookedVia(raw: unknown): { readonly ok: true; readonly said: string | null | undefined } | Refusal {
  if (raw === undefined || raw === null || typeof raw === 'string') return { ok: true, said: raw };
  return refuse(400, 'bad-booked-via', 'bookedViaId must be a vendor id, or null for none');
}
/** The booked via a write would leave beside the vendor it writes — refused by name, 409, before any write, when the two are one vendor: the body's bookedViaId its own vendorId, or its vendorId the booked via the row keeps. */
export function viaAllows(vendorId: string, viaNext: string | null): { readonly ok: true } | Refusal {
  return viaNext !== null && viaNext === vendorId ? refuse(409, 'via-is-vendor', VIA_IS_VENDOR_WORDS) : { ok: true };
}

// ── PLANWHY-01 (Alex, 2026-12-04): WHY — WHY THE PLACE WAS PICKED, ON THE PLAN'S VENDOR ROW ──
// One line more of the row that names the business, at that row's own grain: why the place was picked, in the person's own words
// (planned_item_vendors.why — never blank, the migration's CHECK, 20261204120000_why_01_plan_why). The plan-vendors POST reads it beside items
// and the booked via, the same way: a text sets it, null or a blank clears it, absent keeps what the row holds (itemsAfter — the one reading
// of "unchanged"). A stop's NOTES stay how it went.
/** planned_item_vendors.why is VarChar(280) — one line of the person's own, the length of an items line; counted in characters, as planned items are (PLANNED_ITEMS_MAX). */
export const PLAN_WHY_MAX = 280;
/** why as the body says it: absent (undefined) keeps what the row holds; null, or a text that is blank once spaced, clears it; else the one line the row keeps, spaced as readPlannedItems spaces items — or why not, 400. */
export function readPlanWhy(raw: unknown): { readonly ok: true; readonly said: string | null | undefined } | Refusal {
  if (raw === undefined || raw === null) return { ok: true, said: raw };
  if (typeof raw !== 'string') return refuse(400, 'bad-why', 'why must be text, or null for none');
  const why = spaced(raw);
  if (why === '') return { ok: true, said: null };
  if (holdsControl(why)) return refuse(400, 'bad-why', 'control characters are not a why');
  const length = Array.from(why).length;
  if (length > PLAN_WHY_MAX) return refuse(400, 'bad-why', `a why is at most ${PLAN_WHY_MAX} characters — this is ${length}`);
  return { ok: true, said: why };
}
