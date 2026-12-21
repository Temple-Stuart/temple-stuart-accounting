/**
 * BLOG-LIVE-01 (Alex, 2026-12-04) — THE LIVE STOPS: the stops of the trip — PASTLIVE-01 (2026-12-08): every one, the typed log's too (after the trip log's last until then) — worked out from the Time
 * sheet's own rows. PURE: no prisma, no next, no react, no clock, no env — the sheet's rows, the typed stops and the day are
 * arguments (src/lib/liveStopsRead.ts hands them in). Every fact of a row is read by the sheet's own rule (operations/ledger.ts).
 *
 *   THE PRIVACY LIST   A sheet row may reach a page only when ALL hold: its book is Personal; its Location is travel; its
 *                      account — the row's own category level — is held, any one (SHOWALL-01, Alex 2026-12-09; one of LIVE_STOP_ACCOUNTS, five, until then); and it has a place. BLOG-04 (Alex, 2026-12-21): of a row that passes, its hosted event is let through past as well as ahead, and `past` with it — whether the event's own instant has come at the read's, by its clock (operations/hostedEvents.ts hostedTimeOf) — for the stop's events section, titled Past & Upcoming Events, keeps the hosted events gone by: `past` says nothing the page does not draw already (the item's day and its clock), and nothing of a guest's own, no address and no instant goes with it; a row recorded Skipped still hands none — its event was not held (a past event handed none until then). STOPPAGE-01 (Alex, 2026-12-21): and of that event, ONE fact of its row's TYPE goes with it — `whatsapp`, the WhatsApp group link the TYPE's owner set on it to be shown to everyone (the Chart of accounts' box; src/lib/coa/whatsappLink.ts), or null; it is let through because its owner set it for exactly that, and nothing else of the TYPE goes — not its code, its name, its account or its id. A row with no
 *                      book, no Location, no account read or no place fails — closed, never guessed. A row that fails never
 *                      leaves this file: not handed over, not counted, not summed, not named.
 *   THE SEAM           PASTLIVE-01 (2026-12-08): there is none — every stay is a stop. Until then the typed log told the trip up to its last stop's end, and a stop began on or after that end (a last typed stop with no end had no seam: thrown).
 *   A LIVE STOP        A row that passes, stands on the stay's account and holds booking days — PASTLIVE-01 (2026-12-08): whatever its COVERS FROM (on or after
 *                      the seam until then). The stops stand in COVERS FROM order, numbered 1 to N by their place among them (after the typed log's count until then). Its id: a typed stop's, when its COVERS FROM falls inside that stop's window [start, end) and that id is not yet given — the old link keeps its trip; a typed stop with no end has no window: thrown. Otherwise its city's slug, its year and its month — and its
 *                      day too where that id is taken (every typed id is taken from the start, so a made id never wears an old one); still taken, or an empty slug, and the stay is REFUSED by name.
 *   A STOP'S ROWS      The rows that pass, stand at the stop's place and fall on a day of the stay or hold booking days that
 *                      overlap its nights. A row two stops could claim is the later stop's. A row that passes
 *                      and is no stop's, whatever its day, is on no page: counted in `unplaced`, drawn nowhere (PASTLIVE-01 (2026-12-08): one on or after the seam alone until then).
 *   WHAT A ROW HANDS   Exactly LIVE_STOP_FACTS — twenty-one: DAYNOTES-01 (Alex, 2026-12-05) added the record's notes and its what,
 *                      drawn on no day — ITIN-01 (Alex, 2026-12-20): a day's item carries its why alone; drawn on their day for every row that holds a record, cost rows too, MYWORDS-01 (2026-12-08), his word, until then; on a day row's card and — FOCUS-01 (2026-12-06) — gathered from day rows into the stop's two cards, never for a cost row, before that; nineteen until DAYNOTES-01 — and four things this file says of its own (booking · stay · inDay · host — BLOG-04 (2026-12-21): the row's hosted event, past or ahead, never on a row recorded Skipped, its own eleven and no more; HOST-04 (2026-12-18): the row's hosted event while it is still ahead, its own five and no more, until then; three until then). Nothing else of the row.
 *   THE FIGURES        Worked out once, here; the page adds nothing up. BLOG-FORMAT-01 (Alex, 2026-12-05): the four the page's head draws — the
 *                      flight in, the stay, ground transport and the fixed bookings — MYTIME-01 (2026-12-08): each a total, with its daily amount under it; the stay a night and ground transport a day until then — are worked out here too (`four`), each its
 *                      cents or null and ONE word for what the cents are; a cost row's amount is read by the one rule
 *                      (src/lib/liveStopWords.ts liveRowAmount), which the words read too. ACCTYPE-01 (2026-12-08): the day's hours, the places picked and the ledger, by account and TYPE, are worked out here too (`hours`, `picks`, `ledger`) — each account named by its category and placed by its slot (LIVE_STOP_ACCOUNT_ORDER), never by its code. BLOG-01 (2026-12-20): the places I've been, by TYPE (`places`), in the picks' place — BLOG-02 (Alex, 2026-12-20): every place the stop's plan holds, been or still ahead — ITIN-01 (Alex, 2026-12-20): never from a row marked Skipped.
 *
 * The answer is WIRE-SHAPED — strings, numbers, booleans, nulls, lists and plain objects — because it is kept as JSON.
 */

import type { WasHereRow } from './wasHere';
import { tripOrder } from './wasHereWords';
import { dayNumber } from './experienceWords';
import { civilFromDays, rateCents } from './tripFigures';
import { JOIN } from './tripPostPageWords';
import { liveRowAmount, liveRowPaidCents, liveSpanWords } from './liveStopWords';
import { SKIPPED_WORD, instantOf } from './operations/stopRecord'; import { fullOf, hostedTimeOf, spotsLeftOf, type HostMode } from './operations/hostedEvents'; // HOST-04 (2026-12-18): the one reader of an instant's text, and the clock part of an event's state with its mode's type — on this line, so no line below moves · HOST-05a (2026-12-19): and the two rules a count is read by — spots left and full (spotsLeftOf, fullOf)
import type { LocationClass } from './operations/locationClass';
import { BOOK_WORDS, WENT_WORD, coversDaysOf, dailyCostCentsOf, descriptionOf, endOf, minutesFromTo, rowCoversOf, startOf, wentOf, type LedgerSheetRow } from './operations/ledger';

export class LiveStopsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LiveStopsError';
  }
}

// privacy — 2026-12-04
// SHOWALL-01 (Alex, 2026-12-09): LIVE_STOP_ACCOUNTS, the five accounts a row stood on to pass the list, stood here; a row on any account passes now (livePasses).
/** privacy — 2026-12-04 */
export const LIVE_STOP_STAY_ACCOUNT = '9200';
/** The flight's, the stay's and ground transport's accounts (LIVE_STOP_FLIGHT_ACCOUNT, LIVE_STOP_STAY_ACCOUNT, LIVE_STOP_GROUND_ACCOUNT): every row of the three is a cost row; a row of any other account is a day row, unless it holds booking days that are not its own day alone (inDay). SHOWALL-01 (Alex, 2026-12-09): LIVE_STOP_DAY_ACCOUNTS, the two of the five a day drew (9500, 9960), stood here until then. */
export const LIVE_STOP_COST_ACCOUNTS = ['9100', '9200', '9600'] as const;
/** The one of the five whose cost row is the flight in. */
export const LIVE_STOP_FLIGHT_ACCOUNT = '9100';
/** The one of the five whose cost rows are ground transport (BLOG-FORMAT-01, 2026-12-05). */
export const LIVE_STOP_GROUND_ACCOUNT = '9600';
/** The Location a row stands at to pass the list (operations/locationClass.ts). */
const LIVE_STOP_LOCATION: LocationClass = 'travel';

/** What a row hands over — exactly these, in this order, each by the sheet's own rule. DAYNOTES-01 (Alex, 2026-12-05): twenty-one — the record's notes and its what, last, in the sheet's order; nineteen until then. */
export const LIVE_STOP_FACTS = [
  'day', 'endDay', 'start', 'end', 'category', 'kind', 'items', 'vendor', 'tag', 'via', 'viaTag', 'why', 'went', 'stars',
  'budgetCents', 'actualCents', 'varianceCents', 'covers', 'dailyCostCents', 'notes', 'what',
] as const;
/** The four things this file says of a row beside its facts. HOST-04 (2026-12-18): three until `host` joined them — a thing said, never a fact: the twenty-one stand as they stood. */
export const LIVE_STOP_SAID = ['booking', 'stay', 'inDay', 'host'] as const;

// ── THE ANSWER'S SHAPES ─────────────────────────────────────────────────────────────────────────────────────────

/** A place, as typed: its city, its region and its country. */
export interface LiveStopPlace {
  city: string;
  region: string | null;
  country: string | null;
}

/** A row's booking days and their count, by the sheet's rule (rowCoversOf). */
export interface LiveStopCovers {
  from: string;
  to: string;
  days: number;
}
/** STOPPAGE-01 (Alex, 2026-12-21): its twelve — the eleven below and, last, `whatsapp`: the WhatsApp group link of the row's TYPE, as its owner set it to be shown to everyone, or null (THE PRIVACY LIST, above, says why it goes); nothing else of the TYPE. BLOG-04 (Alex, 2026-12-21): its eleven — the ten below and, last, `past`: whether the event is past at the read's instant (its clock, operations/hostedEvents.ts hostedTimeOf, says 'past') — a fact of the event as `closed` is, read from no guest; the ten until then, when a past event was handed none. HOST-05a (2026-12-19): A ROW'S HOSTED EVENT, as its page is handed it — its ten and no more: the event's id; its mode; its spots, or none; its guests counted by their status — going (in and accepted) and applied; its spots left (none with no spots, never below 0) and whether it is full, each by its one rule (operations/hostedEvents.ts spotsLeftOf, fullOf); its time to answer by as a date and a clock of the row's own zone, or none; whether that time has gone by; and its invite as held. Still nothing of a guest's own — no guest's id, user, note or decided-at — no address and no instant. HOST-04 (2026-12-18): its five until then — the mode, the spots, the time to answer by, whether it has gone by and the invite, with no count and no id. Set on the blank line that stood here. */ export interface LiveStopHost { id: string; mode: HostMode; spots: number | null; going: number; applied: number; spotsLeft: number | null; full: boolean; rsvpBy: { date: string; time: string } | null; closed: boolean; invite: string | null; past: boolean; whatsapp: string | null }
/** A row of a stop: the twenty-one facts and the four things said of it (HOST-04, 2026-12-18: three until `host` joined them). DAYNOTES-01 (2026-12-05): the nineteen until the record's notes and its what joined. */
export interface LiveStopRow {
  day: string;
  endDay: string;
  start: string | null;
  end: string | null;
  category: string | null;
  kind: string;
  items: string | null;
  vendor: string | null;
  tag: string | null;
  via: string | null;
  viaTag: string | null;
  why: string | null;
  went: string | null;
  stars: number | null;
  budgetCents: number | null;
  actualCents: number | null;
  varianceCents: number | null;
  covers: LiveStopCovers | null;
  dailyCostCents: number | null;
  /** DAYNOTES-01 (Alex, 2026-12-05): the record's notes (how it went) and its what (what got done) as the sheet holds them — null with none. ITIN-01 (Alex, 2026-12-20): kept on the row and drawn on no day — a day's item carries its why alone (src/lib/liveStopWords.ts liveWordLines); the day paragraphs' writer reads them (src/lib/stopDays.ts). MYWORDS-01 (2026-12-08), his word, until then: drawn on their day, as typed, for every row that holds a record, cost rows too. Until MYWORDS-01 drawn on a day row's card, and gathered from day rows into the stop's two cards (FOCUS-01, 2026-12-06: The focus, The life); never drawn for a cost row. */
  notes: string | null;
  what: string | null;
  /** It holds booking days. */
  booking: boolean;
  /** It is its stop's stay row. */
  stay: boolean;
  /** It is a DAY ROW: on an account outside LIVE_STOP_COST_ACCOUNTS (SHOWALL-01, 2026-12-09; on one of LIVE_STOP_DAY_ACCOUNTS until then) with no booking days, or with booking days that are its own day alone (ACCTYPE-01, 2026-12-08; with no booking days alone until then). Every other row is a COST ROW. */
  inDay: boolean; host: LiveStopHost | null; // BLOG-04 (2026-12-21): `host` — its hosted event, past or ahead, on a row recorded Went or with no record; null with no event and on a row recorded Skipped // HOST-04 (2026-12-18), until then: `host` — its hosted event while the row holds no record and the event is not past at the read's instant; null with no event, on a row that went or was skipped, and from the event's own instant on
}

export type LiveStopState = 'next' | 'now' | 'final' | 'past';
/** A cost row's role: the flight in · the stop's own stay row · ground transport (BLOG-FORMAT-01, 2026-12-05: a row on LIVE_STOP_GROUND_ACCOUNT — 'other' until then) · any other. */
export type LiveStopRole = 'flight' | 'stay' | 'ground' | 'other';

/** A day of the stay: its date, its place among the days, its day rows in the stop's order, and what they come to. */
export interface LiveStopDay {
  date: string;
  n: number;
  rows: LiveStopRow[];
  places: number;
  budgetCents: number | null;
  spentCents: number | null;
}

/** A run of seven days from the first: its number, its first day and its last. */
export interface LiveStopWeek {
  n: number;
  first: string;
  last: string;
}

/** A part of a day: the day rows of one kind, start and end. */
export interface LiveStopPart {
  kind: string;
  start: string | null;
  end: string | null;
  /** end − start in minutes; 0 where it has no hours. */
  minutes: number;
  places: number;
  filled: number;
  budgetCents: number | null;
  spentCents: number | null;
  /** The one budget every row of the part holds — null when they differ or one holds none. */
  eachCents: number | null;
  label: string;
}

/** A cost row and its role. */
export interface LiveStopCost {
  role: LiveStopRole;
  row: LiveStopRow;
  /** HOME-LIVE-02 (Alex, 2026-12-06): what the row paid — its amount once it went with one, by the one amount rule (src/lib/liveStopWords.ts liveRowPaidCents); null until then: planned, skipped, or went with no amount. A live stop's home card draws it beside the row's budget. */
  paidCents: number | null;
}

/** What a figure's cents are (BLOG-FORMAT-01, 2026-12-05): 'budget' when no row in it went with an amount; 'paid' when every row in it that holds an amount went with one; 'part' otherwise. */
export type LiveStopFigureSaid = 'budget' | 'paid' | 'part';

/** One of a stop's four figures: the amounts of the cost rows in it, summed — null when none holds an amount — and the ONE word for what the cents are. STOPPAGE-01 (Alex, 2026-12-21): and three facts more, from the same rows, each summed — null where none holds it, never 0: `budgetCents`, their budgets; `paidCents`, what they paid (src/lib/liveStopWords.ts liveRowPaidCents, the one amount rule); `varianceCents`, over the rows that paid AND hold a budget alone, what each paid less its budget — so a row paid with no budget, and a row budgeted and not paid, are in neither side of it. The page draws these three (Budget, Actual and the bubble); `cents` and `said` it no longer draws. */
export interface LiveStopFigure {
  cents: number | null;
  said: LiveStopFigureSaid; budgetCents: number | null; paidCents: number | null; varianceCents: number | null; // STOPPAGE-01 (2026-12-21): the three, on this line, so no line below moves
}

/** THE FOUR FIGURES the page's head draws (BLOG-FORMAT-01, 2026-12-05) — worked out here, once; the words add nothing up. MYTIME-01 (2026-12-08): the head draws each one's total, and under it its daily amount — the stay's, ground transport's and the fixed bookings' rate, each by aNight; the flight's none. */
export interface LiveStopFour {
  /** The flight in — the first cost row whose role is 'flight': its amount, and its vendor (null when the row holds none, or the stop has no flight). */
  flight: LiveStopFigure & { vendor: string | null };
  /** The stay row's amount, and that amount ÷ the stop's nights, half up, once — null when there is no amount or no night. MYTIME-01 (2026-12-08): the head draws the amount, the rate a night under it; the rate itself until then. */
  stay: LiveStopFigure & { rateCents: number | null };
  /** The 'ground' rows' amounts, summed (a row with no amount adds nothing), and that sum ÷ the stop's nights — null when there is no amount or no night. MYTIME-01 (2026-12-08): the head draws the sum, the rate under it as a day's average — rides are not daily; the rate itself until then. */
  ground: LiveStopFigure & { rateCents: number | null };
  /** Every cost row's amount, summed — the fixed bookings (ACCTYPE-01, 2026-12-08: the rows "Booked for the whole stay" listed until the ledger took that card). `noAmount`: how many cost rows hold none — the words say how many; a row with none is never counted as 0. MYTIME-01 (2026-12-08): `rateCents`, the sum ÷ the stop's nights by aNight, as the stay's and ground transport's — null when there is no amount or no night — the daily amount the head draws under the sum. */
  fixed: LiveStopFigure & { noAmount: number; rateCents: number | null };
}

export interface LiveStop {
  id: string;
  /** The typed stops' count plus its place among the live stops. */
  number: number;
  place: LiveStopPlace;
  from: string;
  to: string;
  nights: number;
  /** How many of its rows are day rows, and how many are not. BLOG-01 (2026-12-20, Alex's ruling): the day rows' count is `dayRows` — `places` until then, a name the places he has been took. */
  dayRows: number;
  costRows: number;
  /** Rows that take a record; rows whose record is in. */
  takes: number;
  filled: number;
  /** The budgets that are not null, summed — null when no row holds one. `noBudget`: how many hold none. */
  budgetCents: number | null;
  noBudget: number;
  /** What the rows that went paid, summed — null when none says. `noAmount`: rows that went with no amount; said, never 0. */
  spentCents: number | null;
  noAmount: number;
  /** budgetCents ÷ nights, half up, once — null when there is no budget or no night. */
  dayShareCents: number | null;
  /** The four figures the page's head draws: the flight in, the stay, ground transport and the fixed bookings — MYTIME-01 (2026-12-08): each a total, its daily amount under it; the stay a night and ground transport a day until then. */
  four: LiveStopFour;
  state: LiveStopState;
  /** The stay row's why, or null. */
  line: string | null;
  days: LiveStopDay[];
  weeks: LiveStopWeek[];
  parts: LiveStopPart[];
  costs: LiveStopCost[];
  /** Day rows with no start or no end: each a part of its own kind with no hours. */
  noHours: number;
  /** ACCTYPE-01 (2026-12-08): the day's hours, by account and TYPE — none when no day holds hours. */
  hours: LiveStopHours[];
  /** BLOG-02 (Alex, 2026-12-20): every place the stop's plan holds, by TYPE — from the rows that hold a vendor, went or still planned (ITIN-01, Alex 2026-12-20: never a row marked Skipped; went or not until then), the day rows and the stay (placesOf); BLOG-01 (2026-12-20): the places I'd been, from the rows that went, until then. ACCTYPE-01 (2026-12-08): `picks`, the places picked by account and TYPE from the day rows that hold a vendor, before that. */
  places: LiveStopPlaceType[];
  /** ACCTYPE-01 (2026-12-08): the ledger, by account and TYPE — from every row of the stop, day rows and cost rows. */
  ledger: LiveStopLedger[];
}

/**
 * ACCTYPE-01 (2026-12-08): the five in the order a stop's hours, places and ledger draw them — the flight, the stay, ground transport,
 * meals, activities — then every other account a stop's rows hold, by its code as text (SHOWALL-01, 2026-12-09; the five alone until then). An account's place in that order, from 0, is its SLOT: the answer names an account by its category and places it by its
 * slot, and never hands its code over.
 */
export const LIVE_STOP_ACCOUNT_ORDER = ['9100', '9200', '9600', '9500', '9960'] as const;

/** ACCTYPE-01 (2026-12-08): a TYPE (LiveStopRow.kind) and the minutes a day its rows hold — over the days that hold hours, half up, once. MYTIME-01 (2026-12-08): and its share of the stop's hours, a whole percent. */
export interface LiveStopHoursType {
  kind: string;
  minutes: number;
  /** MYTIME-01 (2026-12-08): its minutes a day ÷ every type's minutes a day of every account of the stop, × 100, a whole percent, half up, once — the bar's own minutes, so the key and the bar agree; each type's minutes a day are its total ÷ the same days, so its share of them is its share of the whole stay. */
  percent: number;
}

/** ACCTYPE-01 (2026-12-08): an account's hours — named by its category — and its types, the most minutes a day first. */
export interface LiveStopHours {
  category: string;
  types: LiveStopHoursType[];
}

// BLOG-01 (2026-12-20): LiveStopPick, LiveStopPickType and LiveStopPicks — ACCTYPE-01's places picked, a day row's vendor on its first day, by account and TYPE — stood here; the places I've been took them.

/** BLOG-01 (2026-12-20): what a place I've been cost against the plan — or a TYPE's places, or the section's — the actuals summed, the budgets summed, and the difference, actual − budget: below 0 under plan, above 0 over, 0 on plan. */
export interface LiveStopPlaceMoney {
  actualCents: number;
  budgetCents: number;
  differenceCents: number;
}

/**
 * BLOG-01 (2026-12-20): A PLACE — BLOG-02 (Alex, 2026-12-20): ANY PLACE ON THE STOP'S PLAN, been or still ahead (a place I'd been, from its rows that went, until then; the type kept its name until ITIN-01) —
 * one vendor of one TYPE, from its rows, went or not (ITIN-01, Alex 2026-12-20: went or still planned — never one marked Skipped): how many of them went (visits — 0 when none did); a stay's nights, its booking days (null on any other place — Alex's ruling, 2026-12-20:
 * a stay row's END DATE is its own day, so its nights are its COVERS, as the stop's are); the first and the last of its rows' days; the rating on its newest row that went and holds one; its
 * money over its rows that went and hold both a budget and an actual — null when none does; and (BLOG-02) its plan, where its money is null.
 */
export interface LiveStopVendor { // ITIN-01 (Alex, 2026-12-20): ONE VENDOR OF ONE TYPE on the stop's plan, been or still ahead — LiveStopPlaceBeen until then (LiveStopPlace is the stop's own place: its city, its region and its country)
  vendor: string;
  visits: number;
  nights: number | null;
  first: string;
  last: string;
  stars: number | null;
  money: LiveStopPlaceMoney | null; planCents: number | null; // BLOG-02 (Alex, 2026-12-20): and ITS PLAN, where it holds no money — its rows' budgets summed, every row that holds one, went or still planned (ITIN-01, 2026-12-20: a row marked Skipped is none of its rows, so no plan sums its budget; went or not until then); null when its money holds (the actual against the plan is said then), or when no row of it holds a budget
}

/** BLOG-01 (2026-12-20): A TYPE that holds a place (BLOG-02, 2026-12-20: on the stop's plan — I'd been, until then) — its account's category, its name, its places, and its money summed over its places that hold money (null when none does). */
export interface LiveStopPlaceType {
  category: string;
  kind: string;
  places: LiveStopVendor[];
  money: LiveStopPlaceMoney | null;
}

/** ACCTYPE-01 (2026-12-08): a TYPE's line of the ledger — its budget (its rows' budgets summed) and its actual (what its rows that went paid), each null with none. */
export interface LiveStopLedgerType {
  kind: string;
  budgetCents: number | null;
  actualCents: number | null;
}

/** ACCTYPE-01 (2026-12-08): an account's part of the ledger — named by its category, placed by its slot (LIVE_STOP_ACCOUNT_ORDER) — its budget, what it spent, and its types, the largest budget first. */
export interface LiveStopLedger {
  category: string;
  slot: number;
  budgetCents: number | null;
  spentCents: number | null;
  types: LiveStopLedgerType[];
}

/** A stay that could be given no id: its place, its first day, and why. */
export interface LiveStopRefused {
  place: LiveStopPlace;
  from: string;
  why: string;
}

export interface LiveStopsAnswer {
  stops: LiveStop[];
  refused: LiveStopRefused[];
  /** Rows that pass the list and are no stop's, whatever their day: counted, drawn nowhere. PASTLIVE-01 (2026-12-08): those on or after the seam alone until then. */
  unplaced: number;
  /** The instant the sheet was read, ISO text. */
  readAt: string;
}

// ── THE PRIVACY LIST ────────────────────────────────────────────────────────────────────────────────────────────

const inList = (list: readonly string[], code: string): boolean => list.includes(code);

/** The row's own account — its category level; null when the row holds none. */
const accountOf = (row: LedgerSheetRow): string | null => (row.segments === null ? null : row.segments.category);

/** May this row reach a page? Every condition, or it fails. */
export function livePasses(row: LedgerSheetRow): boolean {
  const account = accountOf(row);
  return row.book === BOOK_WORDS.personal && row.location === LIVE_STOP_LOCATION && account !== null && row.place !== null;
}

// ── DAYS, CLOCKS, IDS ───────────────────────────────────────────────────────────────────────────────────────────

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const READ_AT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_MINUTES = 24 * 60;

const isClock = (text: string | null): text is string => text !== null && CLOCK.test(text);
/** A clock's minutes past midnight. */
const clockMinutes = (clock: string): number => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));

/** A city as an id's first part: NFKD, combining marks dropped, lower case, every run outside a–z and 0–9 one '-', both ends trimmed. */
export function liveSlug(text: string): string {
  return text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

const samePlace = (a: LiveStopPlace, b: LiveStopPlace): boolean => a.city === b.city && a.region === b.region && a.country === b.country;

/** Why a stay is refused — the reader's own words; the page draws none. */
export const liveNoSlugWords = (city: string): string => `its city ${JSON.stringify(city)} gives no letter or digit to make an id of`;
export const liveIdTakenWords = (id: string): string => `the id ${JSON.stringify(id)} is already a stop's, with its day too`;

// ── WHAT A ROW HANDS OVER ───────────────────────────────────────────────────────────────────────────────────────

/** The twenty-one facts and the four things said — and nothing else of the row. DAYNOTES-01 (2026-12-05): the nineteen until the record's notes and its what joined, each as the sheet holds it. HOST-04 (2026-12-18): four — three until its hosted event joined them; `readAt`, the read's own instant, is handed in for it, and no clock is read. */
function handOver(row: LedgerSheetRow, stay: boolean, readAt: string): LiveStopRow {
  const account = accountOf(row);
  if (row.coa === null || account === null) throw new LiveStopsError(`liveStopsOf: a row that passed the list holds no account — a row on a page names its category`);
  const covers = rowCoversOf(row);
  return {
    day: row.day,
    endDay: row.endDay,
    start: startOf(row),
    end: endOf(row),
    category: row.coa.name,
    kind: row.description,
    items: descriptionOf(row),
    vendor: row.vendor,
    tag: row.instagramTag,
    via: row.bookedVia,
    viaTag: row.bookedViaTag,
    why: row.why,
    went: wentOf(row),
    stars: row.rating,
    budgetCents: row.cents,
    actualCents: row.actualCents,
    varianceCents: row.varianceCents,
    covers: covers === null ? null : { from: covers.from, to: covers.to, days: covers.days },
    dailyCostCents: dailyCostCentsOf(row),
    notes: row.notes,
    what: row.what,
    booking: row.covers !== null,
    stay,
    inDay: !inList(LIVE_STOP_COST_ACCOUNTS, account) && (row.covers === null || (row.covers.from === row.day && covers !== null && covers.days === 1)), host: handOverHost(row, readAt), // ACCTYPE-01 (2026-12-08): booking days that are its own day alone make a day row too; no booking days alone until then // HOST-04 (2026-12-18): and `host`, the fourth thing said — handed by handOverHost, below, and no other way
  };
}
/** STOPPAGE-01 (Alex, 2026-12-21): and `whatsapp`, twelfth, by name — the row's TYPE's WhatsApp group link as the sheet row's event carries it (operations/ledger.ts LedgerHost.whatsapp), or null. BLOG-04 (Alex, 2026-12-21): THE EVENT A ROW HANDS — null unless ALL hold: the row is on a page already (this is asked by handOver alone, whose one caller hands it a row that passed the privacy list and is a stop's row); it holds an event (the sheet row's `host`); and it is not recorded Skipped — a row recorded Went, or with no record, hands its event, past or ahead. Past and closed are asked of ONE rule, the clock part of an event's state (operations/hostedEvents.ts hostedTimeOf), as below; `past` is true when that clock says 'past', else false. What is handed is the eleven and no other, each by name — the ten below and `past` — and nothing is spread from the row or from its event: still nothing of a guest's own, no address and no instant. UNTIL THEN, HOST-04 (2026-12-18): THE EVENT A ROW HANDS — null unless ALL hold: the row is on a page already (this is asked by handOver alone, whose one caller hands it a row that passed the privacy list and is a stop's row); it holds an event (the sheet row's `host`); it holds no record — neither went nor skipped; and the event is not past at the read's instant. Past and closed are asked of ONE rule, the clock part of an event's state (operations/hostedEvents.ts hostedTimeOf), handed the row's own address instant, the event's own time to answer by and the read's instant — each made a Date from its ISO text by the one reader of an instant (operations/stopRecord.ts instantOf); a text that is no instant is thrown by name, never read as open. What is handed is the ten and no other, each by name — the event's id, going and applied as the row holds them; its spots left and whether it is full by the one rule each (operations/hostedEvents.ts spotsLeftOf, fullOf) — and nothing is spread from the row or from its event: still nothing of a guest's own, no address and no instant (HOST-05a, 2026-12-19: the five until then). Set on the blank line that stood here. */ const instantNamed = (text: string, what: string): Date => { const at = instantOf(text); if (at === null) throw new LiveStopsError(`liveStopsOf: ${what} ${JSON.stringify(text)} is no instant — an event is not read against it`); return at; }; function handOverHost(row: LedgerSheetRow, readAt: string): LiveStopHost | null { const went = wentOf(row); if (row.host === null || went === SKIPPED_WORD) return null; const time = hostedTimeOf({ instant: instantNamed(row.address.instant, `a hosted row's own instant`), rsvpBy: row.host.rsvpBy === null ? null : instantNamed(row.host.rsvpBy, `a hosted row's time to answer by`) }, instantNamed(readAt, `readAt`)); return { id: row.host.id, mode: row.host.mode, spots: row.host.spots, going: row.host.going, applied: row.host.applied, spotsLeft: spotsLeftOf(row.host.spots, row.host.going), full: fullOf(row.host.spots, row.host.going), rsvpBy: row.host.rsvpByAt === null ? null : { date: row.host.rsvpByAt.date, time: row.host.rsvpByAt.time }, closed: time === 'closed', invite: row.host.invite, past: time === 'past', whatsapp: row.host.whatsapp }; }
// ── THE FIGURES ─────────────────────────────────────────────────────────────────────────────────────────────────

export const liveRowFilled = (row: LiveStopRow): boolean => row.went === WENT_WORD || row.went === SKIPPED_WORD; // DAYS-01 (2026-12-07): exported — a row that holds a record, the days' entries' test too (src/lib/stopDays.ts); isFilled, the reader's own, until then

/** The budgets that are not null, summed — null when none is. */
function budgetOf(rows: readonly LiveStopRow[]): number | null {
  const held = rows.filter((row) => row.budgetCents !== null);
  return held.length === 0 ? null : held.reduce((sum, row) => sum + (row.budgetCents as number), 0);
}

/** What the rows that went paid, summed — null when none says. A skipped row adds nothing. */
function spentOf(rows: readonly LiveStopRow[]): number | null {
  const paid = rows.filter((row) => row.went === WENT_WORD && row.actualCents !== null);
  return paid.length === 0 ? null : paid.reduce((sum, row) => sum + (row.actualCents as number), 0);
}

/** A part's minutes: end − start, an end of 23:59 midnight's; 0 where either is no clock. */
function partMinutes(start: string | null, end: string | null): number {
  if (!isClock(start) || !isClock(end)) return 0;
  return end === '23:59' ? DAY_MINUTES - clockMinutes(start) : minutesFromTo(start, end);
}

/** A clock's place in an order — a text that is no clock after every clock. */
const clockOrder = (text: string | null): number => (isClock(text) ? clockMinutes(text) : DAY_MINUTES);

/** The ITEMS most of the rows hold — a tie: the one seen first; null when none holds any. */
function commonestItems(rows: readonly LiveStopRow[]): string | null {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.items === null) continue;
    const seen = counts.get(row.items);
    counts.set(row.items, seen === undefined ? 1 : seen + 1);
  }
  let best: string | null = null;
  let most = 0;
  for (const [items, count] of counts) if (count > most) { best = items; most = count; }
  return best;
}

/** THE PARTS OF A DAY: the day rows grouped by kind, start and end together, in start order, then end, then first seen. */
function partsOf(dayRows: readonly LiveStopRow[]): LiveStopPart[] {
  const groups: { kind: string; start: string | null; end: string | null; rows: LiveStopRow[] }[] = [];
  for (const row of dayRows) {
    const group = groups.find((g) => g.kind === row.kind && g.start === row.start && g.end === row.end);
    if (group === undefined) groups.push({ kind: row.kind, start: row.start, end: row.end, rows: [row] });
    else group.rows.push(row);
  }
  const ordered = groups.map((group, seen) => ({ group, seen })).sort((a, b) => clockOrder(a.group.start) - clockOrder(b.group.start) || clockOrder(a.group.end) - clockOrder(b.group.end) || a.seen - b.seen).map(({ group }) => group);
  // its label: the kind, when no other part holds that kind; else the ITEMS most of its rows hold; a part none of whose rows holds ITEMS — the kind
  const labels = ordered.map((group) => {
    if (ordered.filter((other) => other.kind === group.kind).length === 1) return group.kind;
    const items = commonestItems(group.rows);
    return items === null ? group.kind : items;
  });
  // two parts left with one label each take their hours after it
  const finalLabels = labels.map((label, i) => {
    if (labels.filter((other) => other === label).length === 1) return label;
    const span = liveSpanWords(ordered[i].start, ordered[i].end);
    return span === null ? label : `${label}${JOIN}${span}`;
  });
  return ordered.map((group, i) => {
    const budgets = group.rows.map((row) => row.budgetCents);
    const first = budgets[0];
    return {
      kind: group.kind,
      start: group.start,
      end: group.end,
      minutes: partMinutes(group.start, group.end),
      places: group.rows.length,
      filled: group.rows.filter(liveRowFilled).length,
      budgetCents: budgetOf(group.rows),
      spentCents: spentOf(group.rows),
      eachCents: first !== null && budgets.every((cents) => cents === first) ? first : null,
      label: finalLabels[i],
    };
  });
}

/** The part a day row belongs to — its place among the parts. A row that is in no part is this file's error, thrown by name. */
export function livePartOf(parts: readonly Pick<LiveStopPart, 'kind' | 'start' | 'end'>[], row: Pick<LiveStopRow, 'kind' | 'start' | 'end'>): number {
  const at = parts.findIndex((part) => part.kind === row.kind && part.start === row.start && part.end === row.end);
  if (at === -1) throw new LiveStopsError(`livePartOf: a day row of kind ${JSON.stringify(row.kind)} is in no part of its stop`);
  return at;
}

// DAYBAR-01 (Alex, 2026-12-07) — ACCTYPE-01 (2026-12-08): livePartCategories, each part's category asked at render, stood here; it went when the view, its one reader, drew the day by account and TYPE from the answer itself (hours, picks and ledger — byAccount, below).

/**
 * The day the days open on — its place among the stop's days, from 0: the first; or, while the stop is the one he is in, the first
 * day that is not before `today`. A stop he is in with no such day is this file's error, thrown by name.
 */
export function liveOpenDay(stop: Pick<LiveStop, 'state' | 'days'>, today: string): number {
  if (!ISO_DAY.test(today)) throw new LiveStopsError(`liveOpenDay: today ${JSON.stringify(today)} is not YYYY-MM-DD`);
  if (stop.state !== 'now') return 0;
  const at = stop.days.findIndex((day) => day.date >= today);
  if (at === -1) throw new LiveStopsError(`liveOpenDay: a stop he is in holds no day on or after ${today}`);
  return at;
}

/**
 * DAYS-03 (2026-12-07): the day a stop's calendar opens on — its place among the stop's days, from 0: the newest of its days among those
 * it is handed (`recorded` — MYWORDS-01, 2026-12-08: the dates of the days that hold a recorded item; the dates of the stop's published
 * paragraphs, `published`, until then; a date that is no day of the stop opens none); while none is, liveOpenDay's day. A `today` that is not YYYY-MM-DD is this file's error, thrown by name, in both. Pure.
 */
export function liveJournalOpenDay(stop: Pick<LiveStop, 'state' | 'days'>, recorded: readonly string[], today: string): number {
  if (!ISO_DAY.test(today)) throw new LiveStopsError(`liveJournalOpenDay: today ${JSON.stringify(today)} is not YYYY-MM-DD`);
  const newest = stop.days.reduce((at, day, i) => (recorded.includes(day.date) && (at === -1 || day.date > stop.days[at].date) ? i : at), -1);
  return newest === -1 ? liveOpenDay(stop, today) : newest;
}

function stateOf(today: string, from: string, to: string, takes: number, filled: number): LiveStopState {
  if (today < from) return 'next';
  if (today < to) return 'now';
  return takes > 0 && filled === takes ? 'final' : 'past';
}

/** A cost row's role: the flight in by its account; else the stop's own stay row; else ground transport by its account; else other. */
const roleOf = (entry: { readonly row: LiveStopRow; readonly account: string }): LiveStopRole =>
  (entry.account === LIVE_STOP_FLIGHT_ACCOUNT ? 'flight' : entry.row.stay ? 'stay' : entry.account === LIVE_STOP_GROUND_ACCOUNT ? 'ground' : 'other');

/** One of the four figures, from the cost rows in it: each row's amount by the ONE rule (liveRowAmount), summed — null when none holds one — and what the cents are. STOPPAGE-01 (Alex, 2026-12-21): and, from the same rows, their budgets (budgetOf), what they paid (liveRowPaidCents) and, over the rows that paid and hold a budget alone, each one's paid less its budget — each summed, null where no row holds it. */
function figureOf(rows: readonly LiveStopRow[]): LiveStopFigure {
  const amounts = rows.flatMap((row) => { const amount = liveRowAmount(row); return amount === null ? [] : [amount]; });
  const went = amounts.filter((amount) => amount.paid).length; const paid = rows.flatMap((row) => { const cents = liveRowPaidCents(row); return cents === null ? [] : [{ cents, budget: row.budgetCents }]; }); const against = paid.flatMap((one) => (one.budget === null ? [] : [one.cents - one.budget])); // STOPPAGE-01 (2026-12-21): the rows that paid, each with its budget; and, of those that hold one, what each paid less it
  return { cents: amounts.length === 0 ? null : amounts.reduce((sum, amount) => sum + amount.cents, 0), said: went === 0 ? 'budget' : went === amounts.length ? 'paid' : 'part', budgetCents: budgetOf(rows), paidCents: paid.length === 0 ? null : paid.reduce((sum, one) => sum + one.cents, 0), varianceCents: against.length === 0 ? null : against.reduce((sum, cents) => sum + cents, 0) }; // STOPPAGE-01 (2026-12-21): and the three — the two alone until then
}

/** A figure a night: its cents ÷ the stop's nights, half up, once — null when there are no cents or no night. The divisor is the one "Budget by category" spreads a row over. */
const aNight = (cents: number | null, nights: number): number | null => (cents === null || nights === 0 ? null : rateCents(cents, nights));

/** THE FOUR FIGURES of a stop, from its cost rows in the stop's order. */
function fourOf(costs: readonly LiveStopCost[], nights: number): LiveStopFour {
  // The flight in is the FIRST cost row whose role is 'flight'. The front door's card held this rule too, until HOME-LIVE-02 (2026-12-06) listed each of a stop's cost rows on it instead (src/lib/liveStopCards.ts liveStopCardsOf).
  const flightIn = costs.find((cost) => cost.role === 'flight');
  const rowsOf = (role: LiveStopRole): LiveStopRow[] => costs.filter((cost) => cost.role === role).map((cost) => cost.row);
  const stay = figureOf(rowsOf('stay'));
  const ground = figureOf(rowsOf('ground'));
  const fixed = figureOf(costs.map((cost) => cost.row)); // MYTIME-01 (2026-12-08): named, so its rate is the same sum's
  return {
    flight: { ...figureOf(flightIn === undefined ? [] : [flightIn.row]), vendor: flightIn === undefined ? null : flightIn.row.vendor },
    stay: { ...stay, rateCents: aNight(stay.cents, nights) },
    ground: { ...ground, rateCents: aNight(ground.cents, nights) },
    fixed: { ...fixed, noAmount: costs.filter((cost) => liveRowAmount(cost.row) === null).length, rateCents: aNight(fixed.cents, nights) },
  };
}

/** ACCTYPE-01 (2026-12-08): an account's rows — named by the one category they hold, placed by its slot — and the same rows by TYPE, in the order its rows first hold each. */
interface LiveAccountRows {
  category: string;
  slot: number;
  rows: LiveStopRow[];
  types: { kind: string; rows: LiveStopRow[] }[];
}

/**
 * ACCTYPE-01 (2026-12-08): THE GROUPING the hours, the picks (BLOG-01, 2026-12-20: the places I've been) and the ledger read — a stop's rows (each with its account) by account, in
 * LIVE_STOP_ACCOUNT_ORDER, then every other account its rows hold, by its code as text (SHOWALL-01, 2026-12-09), an account with no row left out; each named by the one category its rows hold (LiveStopRow.category) and
 * placed by its slot; in each, its rows by TYPE (LiveStopRow.kind) in the order its rows first hold it. The rows stand in the stop's order
 * (day, clock, sheet), so first seen is first day. An account whose rows hold no category, or more than one, is refused by name, with the
 * categories they hold — never its code. SHOWALL-01 (2026-12-09): a row on an account that held no slot in LIVE_STOP_ACCOUNT_ORDER was refused by name too until then; every account holds one now.
 */
function byAccount(rows: readonly { readonly row: LiveStopRow; readonly account: string }[]): LiveAccountRows[] {
  const others = [...new Set(rows.map((entry) => entry.account).filter((code) => !inList(LIVE_STOP_ACCOUNT_ORDER, code)))].sort(); // SHOWALL-01 (2026-12-09): the rows' accounts that are not in LIVE_STOP_ACCOUNT_ORDER, each once, by its code as text — a row on one was refused here, by name, until then
  const order = [...LIVE_STOP_ACCOUNT_ORDER, ...others]; // SHOWALL-01 (2026-12-09): the five, then the others — an account's place in it, from 0, is its slot
  return order.flatMap((code, slot) => {
    const own = rows.filter((entry) => entry.account === code).map((entry) => entry.row);
    if (own.length === 0) return [];
    const held = [...new Set(own.map((row) => row.category))];
    const category = held[0];
    if (held.length !== 1 || category === null) throw new LiveStopsError(`liveStopsOf: an account's rows hold ${held.every((one) => one === null) ? 'no category' : 'more than one category'} — they hold ${JSON.stringify(held)}`);
    const types: { kind: string; rows: LiveStopRow[] }[] = [];
    for (const row of own) {
      const type = types.find((one) => one.kind === row.kind);
      if (type === undefined) types.push({ kind: row.kind, rows: [row] });
      else type.rows.push(row);
    }
    return [{ category, slot, rows: own, types }];
  });
}

/**
 * ACCTYPE-01 (2026-12-08): THE HOURS — from the day rows. A row's minutes are partMinutes(start, end): an end of 23:59 counts to midnight;
 * a row without both clocks adds 0. A DAY THAT HOLDS HOURS is a date with a day row that has both clocks. A type's minutes a day: its rows'
 * minutes summed ÷ the days that hold hours, half up, once (rateCents) — a day that holds none is left out of the division, never counted
 * as 0. A type at 0 is left out, an account with no type left is left out, and a stop with no day that holds hours has none. Types by
 * minutes a day, most first; a tie in first-seen order. MYTIME-01 (2026-12-08): and, once every type's minutes are known, each type's share of
 * the stop's hours — its minutes ÷ every type's of every account, × 100, a whole percent, half up, once (rateCents): the minutes the bar draws.
 */
function hoursOf(accounts: readonly LiveAccountRows[], dayRows: readonly LiveStopRow[]): LiveStopHours[] {
  const holding = new Set(dayRows.filter((row) => isClock(row.start) && isClock(row.end)).map((row) => row.day)).size;
  if (holding === 0) return [];
  const timed = accounts.flatMap((account) => {
    const types = account.types
      .map((type, seen) => ({ kind: type.kind, minutes: rateCents(type.rows.filter((row) => row.inDay).reduce((sum, row) => sum + partMinutes(row.start, row.end), 0), holding), seen }))
      .filter((type) => type.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes || a.seen - b.seen)
      .map(({ kind, minutes }) => ({ kind, minutes }));
    return types.length === 0 ? [] : [{ category: account.category, types }];
  });
  // MYTIME-01 (2026-12-08): every type's minutes of every account, summed — each type's share of them, a whole percent, half up, once
  const all = timed.reduce((sum, account) => sum + account.types.reduce((within, type) => within + type.minutes, 0), 0);
  return timed.map((account) => ({ category: account.category, types: account.types.map((type) => ({ ...type, percent: rateCents(type.minutes * 100, all) })) }));
}

// BLOG-01 (2026-12-20): picksOf — ACCTYPE-01's places picked, from the day rows that hold a vendor, each vendor once on the day of its first row — stood here; placesOf, below, took its place on the same grouping.

/** BLOG-01 (2026-12-20): money summed over what holds it — the actuals, the budgets and the difference, actual − budget — null when nothing does. The places', the TYPES' and the section's (src/lib/livePlaces.ts) one rule. */
export function livePlaceMoneyOf(held: readonly { readonly actualCents: number; readonly budgetCents: number }[]): LiveStopPlaceMoney | null {
  if (held.length === 0) return null;
  const actualCents = held.reduce((sum, one) => sum + one.actualCents, 0);
  const budgetCents = held.reduce((sum, one) => sum + one.budgetCents, 0);
  return { actualCents, budgetCents, differenceCents: actualCents - budgetCents };
}

/** ITIN-01 (Alex, 2026-12-20): liveStopVendorOf — placeBeenOf until then; its rows went or are still planned, never one marked Skipped (placesOf leaves those out). BLOG-01 (2026-12-20): a place, from its rows in the stop's order (day, clock, sheet) — BLOG-02 (Alex, 2026-12-20): every one of its rows, went or not (its rows that went alone until then). Its visits and its stars are its rows that went — the last of them that holds a rating is the newest; its money, its rows that went and hold both a budget and an actual; its plan, where it holds no money, every row of it that holds a budget (budgetOf); its first and last days, all of its rows. The stay's nights are its booking days; a stay row that holds none is this file's error, thrown by name. */
function liveStopVendorOf(vendor: string, rows: readonly LiveStopRow[]): LiveStopVendor {
  const stay = rows.find((row) => row.stay);
  const nightsOf = (row: LiveStopRow): number => {
    if (row.covers === null) throw new LiveStopsError(`liveStopsOf: the stay at ${JSON.stringify(vendor)} holds no booking days — a stay's nights are its booking days`);
    return row.covers.days;
  };
  const went = rows.filter((row) => row.went === WENT_WORD); // BLOG-02 (2026-12-20): a place's rows are every one of its rows now — those that went are asked here
  const days = rows.map((row) => row.day);
  const rated = went.filter((row) => row.stars !== null);
  const money = livePlaceMoneyOf(went.flatMap((row) => (row.budgetCents !== null && row.actualCents !== null ? [{ actualCents: row.actualCents, budgetCents: row.budgetCents }] : [])));
  return {
    vendor,
    visits: went.length,
    nights: stay === undefined ? null : nightsOf(stay),
    first: days.reduce((a, b) => (b < a ? b : a)),
    last: days.reduce((a, b) => (b > a ? b : a)),
    stars: rated.length === 0 ? null : rated[rated.length - 1].stars,
    money,
    planCents: money === null ? budgetOf(rows) : null,
  };
}

// BLOG-02 (Alex, 2026-12-20): byPlan — two places' order: one that holds money first, then the most under plan, then more stars, then the first day — stood here; a TYPE's places stand in date order now (byFirstDay, below).
/** BLOG-02 (Alex, 2026-12-20): two places' order — the first day, earliest first; a tie keeps first-seen order (the sort is stable). */
const byFirstDay = (a: LiveStopVendor, b: LiveStopVendor): number => (a.first < b.first ? -1 : a.first > b.first ? 1 : 0);

/**
 * BLOG-01 (2026-12-20): THE PLACES — on the one grouping (byAccount) — BLOG-02 (Alex, 2026-12-20): EVERY PLACE THE STOP'S PLAN HOLDS, from the rows
 * that hold a vendor, went or still planned — ITIN-01 (Alex, 2026-12-20): never a row marked Skipped (SKIPPED_WORD), whose budget no plan sums, so a vendor all of whose rows were skipped is no place; went or not until then (the rows that went, WENT_WORD, alone before that): the day rows (inDay) and the stop's own stay row (stay) —
 * never a flight or another cost row. In each account, each TYPE: its vendors, each one place (liveStopVendorOf — placeBeenOf until ITIN-01), in date order (byFirstDay — byPlan's,
 * the most under plan first, until then); its money summed over its places that hold some. A TYPE with no place is left out. TYPES in the
 * grouping's account order; within an account, the TYPE with the most places first, a tie in first-seen order.
 */
function placesOf(accounts: readonly LiveAccountRows[]): LiveStopPlaceType[] {
  return accounts.flatMap((account) => account.types
    .map((type, seen) => {
      const vendors: { vendor: string; rows: LiveStopRow[] }[] = [];
      for (const row of type.rows) {
        if (row.vendor === null || row.went === SKIPPED_WORD || !(row.inDay || row.stay)) continue; // ITIN-01 (Alex, 2026-12-20): a row marked Skipped is no place, nor in any place's plan — `row.went === SKIPPED_WORD || ` new here // BLOG-02 (2026-12-20): went or not — `row.went !== WENT_WORD || ` stood first until then
        const held = vendors.find((one) => one.vendor === row.vendor);
        if (held === undefined) vendors.push({ vendor: row.vendor, rows: [row] });
        else held.rows.push(row);
      }
      const places = vendors.map((one) => liveStopVendorOf(one.vendor, one.rows)).sort(byFirstDay); // ITIN-01 (2026-12-20): liveStopVendorOf — placeBeenOf until then // BLOG-02 (2026-12-20): .sort(byPlan) until then
      return { category: account.category, kind: type.kind, places, money: livePlaceMoneyOf(places.flatMap((place) => (place.money === null ? [] : [place.money]))), seen };
    })
    .filter((type) => type.places.length > 0)
    .sort((a, b) => b.places.length - a.places.length || a.seen - b.seen)
    .map(({ category, kind, places, money }) => ({ category, kind, places, money })));
}

/** A type's place by budget: the largest first, and a type with no budget after every type that holds one. */
const byBudget = (a: number | null, b: number | null): number => (a === null ? (b === null ? 0 : 1) : b === null ? -1 : b - a);

/**
 * ACCTYPE-01 (2026-12-08): THE LEDGER — from EVERY row of the stop, day rows and cost rows: each account with its slot, its budget
 * (budgetOf) and what it spent (spentOf), over its rows; each TYPE with its budget (budgetOf) and its actual (spentOf), over its rows.
 * Types by budget, largest first, a type with no budget after every type that holds one; a tie in first-seen order. The accounts' budgets
 * summed are the stop's budgetCents, their spent its spentCents: the same rows, the same two rules.
 */
function ledgerOf(accounts: readonly LiveAccountRows[]): LiveStopLedger[] {
  return accounts.map((account) => ({
    category: account.category,
    slot: account.slot,
    budgetCents: budgetOf(account.rows),
    spentCents: spentOf(account.rows),
    types: account.types
      .map((type, seen) => ({ kind: type.kind, budgetCents: budgetOf(type.rows), actualCents: spentOf(type.rows), seen }))
      .sort((a, b) => byBudget(a.budgetCents, b.budgetCents) || a.seen - b.seen)
      .map(({ kind, budgetCents, actualCents }) => ({ kind, budgetCents, actualCents })),
  }));
}

/** The stop's figures, from its handed-over rows in the stop's order. */
function figuresOf(rows: readonly { readonly row: LiveStopRow; readonly account: string }[], from: string, to: string, nights: number, today: string): Omit<LiveStop, 'id' | 'number' | 'place' | 'from' | 'to' | 'nights'> {
  const all = rows.map((entry) => entry.row);
  const dayRows = all.filter((row) => row.inDay);
  const takes = all.filter((row) => row.went !== null).length;
  const filled = all.filter(liveRowFilled).length;
  const budgetCents = budgetOf(all);
  const stay = all.find((row) => row.stay);
  if (stay === undefined) throw new LiveStopsError('liveStopsOf: a stop whose rows do not hold its own stay row');

  // every date from `from` through `to`, ascending — `to` itself only when a day row falls on it
  const first = dayNumber(from);
  const last = dayNumber(to);
  const dates: string[] = [];
  for (let n = first; n < last; n += 1) dates.push(civilFromDays(n));
  if (dayRows.some((row) => row.day === to)) dates.push(to);
  const stray = dayRows.find((row) => !dates.includes(row.day));
  if (stray !== undefined) throw new LiveStopsError(`liveStopsOf: a day row on ${stray.day} is on no day of its stop, ${from} to ${to}`);
  const days: LiveStopDay[] = dates.map((date, i) => {
    const onDay = dayRows.filter((row) => row.day === date);
    return { date, n: i + 1, rows: onDay, places: onDay.length, budgetCents: budgetOf(onDay), spentCents: spentOf(onDay) };
  });
  const weeks: LiveStopWeek[] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push({ n: weeks.length + 1, first: days[i].date, last: days[Math.min(i + 6, days.length - 1)].date });
  const costs: LiveStopCost[] = rows.filter((entry) => !entry.row.inDay).map((entry) => ({ role: roleOf(entry), row: entry.row, paidCents: liveRowPaidCents(entry.row) }));
  const accounts = byAccount(rows); // ACCTYPE-01 (2026-12-08): the one grouping the hours, the places (BLOG-01, 2026-12-20: the picks until then) and the ledger read

  return {
    dayRows: dayRows.length, // BLOG-01 (2026-12-20): `places: dayRows.length,` until then
    costRows: all.length - dayRows.length,
    takes,
    filled,
    budgetCents,
    noBudget: all.filter((row) => row.budgetCents === null).length,
    spentCents: spentOf(all),
    noAmount: all.filter((row) => row.went === WENT_WORD && row.actualCents === null).length,
    dayShareCents: budgetCents === null || nights === 0 ? null : rateCents(budgetCents, nights),
    four: fourOf(costs, nights),
    state: stateOf(today, from, to, takes, filled),
    line: stay.why,
    days,
    weeks,
    parts: partsOf(dayRows),
    costs,
    noHours: dayRows.filter((row) => !isClock(row.start) || !isClock(row.end)).length,
    hours: hoursOf(accounts, dayRows),
    places: placesOf(accounts), // ITIN-01 (2026-12-20): never from a row marked Skipped — BLOG-02 (2026-12-20): every place the stop's plan holds — BLOG-01 (2026-12-20): the places I'd been; `picks: picksOf(accounts),` until then
    ledger: ledgerOf(accounts),
  };
}

// ── THE ANSWER ──────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The stops of a sheet — PASTLIVE-01 (2026-12-08): every stay's, each typed stop's id kept for the stay its window holds (the stops after the typed
 * log's last until then) — each with its rows and its figures; the stays that could be given no id; how many rows are on no page; and
 * when the sheet was read. `today` is 'YYYY-MM-DD' and `readAt` an instant in UTC, both handed in — no clock is read here.
 */
export function liveStopsOf(sheet: readonly LedgerSheetRow[], typedStops: readonly WasHereRow[], at: { today: string; readAt: string }): LiveStopsAnswer {
  if (!ISO_DAY.test(at.today)) throw new LiveStopsError(`liveStopsOf: today ${JSON.stringify(at.today)} is not YYYY-MM-DD`);
  if (!READ_AT.test(at.readAt)) throw new LiveStopsError(`liveStopsOf: readAt ${JSON.stringify(at.readAt)} is not an instant in UTC (YYYY-MM-DDTHH:MM:SS.sssZ)`);

  // THE TYPED LOG'S WINDOWS — PASTLIVE-01 (2026-12-08): no seam. Each typed stop's [start, end) keeps its id for the stay whose COVERS FROM it holds, so its old link keeps its trip; a typed stop with no end has no window: thrown. THE SEAM, the end of the typed log's last stop, until then — a typed log with no stop, or a last stop with no end, thrown
  const windows = tripOrder(typedStops).map((stop) => {
    if (stop.end === null) throw new LiveStopsError(`liveStopsOf: the typed log's stop ${JSON.stringify(stop.id)} has no end — it has no window`);
    return { id: stop.id, start: stop.start, end: stop.end };
  });

  // THE PRIVACY LIST: a row that fails goes no further than this line
  const passing = sheet.map((row, order) => ({ row, order })).filter(({ row }) => livePasses(row));
  const placeOf = (row: LedgerSheetRow): LiveStopPlace => {
    if (row.place === null) throw new LiveStopsError('liveStopsOf: a row that passed the list holds no place');
    return { city: row.place.city, region: row.place.region, country: row.place.country };
  };

  // THE STOPS: every stay, in COVERS FROM order — each given its typed stop's id, or its own, or refused by name (PASTLIVE-01 (2026-12-08): the stays on or after the seam alone until then)
  const stays = passing
    .flatMap(({ row, order }) => (accountOf(row) === LIVE_STOP_STAY_ACCOUNT && row.covers !== null ? [{ row, order, covers: row.covers }] : []))
    .sort((a, b) => a.covers.from.localeCompare(b.covers.from) || a.order - b.order);
  const taken = new Set(typedStops.map((stop) => stop.id)); // every typed id, from the start: a made id never wears an old one
  const given = new Set<string>(); // PASTLIVE-01 (2026-12-08): the typed ids a stay has been given
  const refused: LiveStopRefused[] = [];
  const accepted: { readonly id: string; readonly order: number; readonly place: LiveStopPlace; readonly from: string; readonly to: string; readonly nights: number }[] = [];
  for (const { row, order, covers } of stays) {
    const nights = coversDaysOf(row);
    if (nights === null) throw new LiveStopsError('liveStopsOf: a stay with no booking days');
    const place = placeOf(row);
    // PASTLIVE-01 (2026-12-08): its COVERS FROM inside a typed stop's window, and that id not yet given — the typed stop's id, so the old link keeps its trip
    const typedStop = windows.find((window) => window.start <= covers.from && covers.from < window.end && !given.has(window.id));
    if (typedStop !== undefined) { given.add(typedStop.id); accepted.push({ id: typedStop.id, order, place, from: covers.from, to: covers.to, nights }); continue; }
    const slug = liveSlug(place.city);
    if (slug === '') { refused.push({ place, from: covers.from, why: liveNoSlugWords(place.city) }); continue; }
    const byMonth = `${slug}-${covers.from.slice(0, 4)}-${covers.from.slice(5, 7)}`;
    const byDay = `${byMonth}-${covers.from.slice(8, 10)}`;
    const id = !taken.has(byMonth) ? byMonth : !taken.has(byDay) ? byDay : null;
    if (id === null) { refused.push({ place, from: covers.from, why: liveIdTakenWords(byDay) }); continue; }
    taken.add(id);
    accepted.push({ id, order, place, from: covers.from, to: covers.to, nights });
  }

  // A STOP'S ROWS: at its place, on a day of the stay or holding booking days that overlap its nights — a row two stops could claim is the later stop's; its own stay row is its own
  const claims = (stop: (typeof accepted)[number], row: LedgerSheetRow): boolean =>
    samePlace(placeOf(row), stop.place) && ((row.day >= stop.from && row.day <= stop.to) || (row.covers !== null && row.covers.from < stop.to && row.covers.to > stop.from));
  const ownerOf = (row: LedgerSheetRow, order: number): number => {
    const own = accepted.findIndex((stop) => stop.order === order);
    if (own > -1) return own;
    let owner = -1;
    accepted.forEach((stop, i) => { if (claims(stop, row)) owner = i; });
    return owner;
  };
  const owned: { row: LedgerSheetRow; order: number }[][] = accepted.map(() => []);
  let unplaced = 0;
  for (const { row, order } of passing) {
    const owner = ownerOf(row, order);
    if (owner > -1) owned[owner].push({ row, order });
    else unplaced += 1; // PASTLIVE-01 (2026-12-08): whatever its day — one on or after the seam alone until then
  }

  const stops: LiveStop[] = accepted.map((stop, i) => {
    // their order: the day; then the clock — a row with no clock after the day's clocked rows; then the sheet's own order
    const inOrder = [...owned[i]].sort((a, b) => a.row.day.localeCompare(b.row.day) || clockOrder(startOf(a.row)) - clockOrder(startOf(b.row)) || a.order - b.order);
    const rows = inOrder.map(({ row, order }) => {
      const account = accountOf(row);
      if (account === null) throw new LiveStopsError('liveStopsOf: a row that passed the list holds no account');
      return { row: handOver(row, order === stop.order, at.readAt), account }; // HOST-04 (2026-12-18): and the read's own instant, for the row's hosted event — handOver(row, order === stop.order) until then
    });
    return { id: stop.id, number: i + 1, place: stop.place, from: stop.from, to: stop.to, nights: stop.nights, ...figuresOf(rows, stop.from, stop.to, stop.nights, at.today) }; // PASTLIVE-01 (2026-12-08): number, its place among the stops, 1 to N — typedStops.length + i + 1, after the typed log, until then
  });

  return { stops, refused, unplaced, readAt: at.readAt };
}

// ── A DAY'S ITEMS ───────────────────────────────────────────────────────────────────────────────────────────────

/** DAYCOST-01 (2026-12-07): a thing that happens on a day of a stop — a day row (its cost null) or a cost row with its cost — and its clock. */
export interface LiveDayItem {
  row: LiveStopRow;
  cost: LiveStopCost | null;
  clock: string | null;
}

/** Two clocks as text ('HH:MM'): no clock first — a start that is a word (an all-day line's) after every clock, as its text sorts. */
const clockText = (a: string | null, b: string | null): number => (a === b ? 0 : a === null ? -1 : b === null ? 1 : a < b ? -1 : 1);
/** HOST-04 (2026-12-18): THE JOINS of a stop — each day of the stop in order, and of each day's items (liveDayItemsOf, below) those whose row hands an event, in the day's own order: a cost row on its one day, as below. Pure, and asked at render as liveDayItemsOf is — liveStopsOf and the loader never call it, so a stop's answer does not change. The stop page's first section reads it (src/components/trip/LiveStopView.tsx). Set on the blank line that stood here. */ export interface LiveJoin { day: LiveStopDay; item: LiveDayItem } export function liveJoinsOf(stop: Pick<LiveStop, 'days' | 'costs'>): LiveJoin[] { return stop.days.flatMap((day) => liveDayItemsOf(stop, day).filter((item) => item.row.host !== null).map((item) => ({ day, item }))); }
/**
 * DAYCOST-01 (2026-12-07): A DAY'S ITEMS — what happens on a day of the stop. The day's own rows (day.rows), each its cost null and its
 * clock its start; then the stop's cost rows (stop.costs) that happen on that day, each on ONE day alone: a flight on the day it lands
 * (its endDay), its clock its end; a stay, ground transport and any other on the day it starts (its day), its clock its start. A cost
 * row whose day is no day of the stop is on none. In clock order, as text — no clock first; on equal clocks a cost row before a day
 * row; else each in its own order (stop.costs', day.rows'). Pure, and asked at render like livePartOf: the reader and the loader never
 * call it, so a stop's answer does not change. The page's chips (src/components/trip/LiveStopView.tsx) and the days' entries
 * (src/lib/stopDays.ts daysEntriesOf) read it.
 */
export function liveDayItemsOf(stop: Pick<LiveStop, 'costs'>, day: LiveStopDay): LiveDayItem[] {
  const own: LiveDayItem[] = day.rows.map((row) => ({ row, cost: null, clock: row.start }));
  const costs: LiveDayItem[] = stop.costs
    .filter((cost) => (cost.role === 'flight' ? cost.row.endDay : cost.row.day) === day.date)
    .map((cost) => ({ row: cost.row, cost, clock: cost.role === 'flight' ? cost.row.end : cost.row.start }));
  const costFirst = (item: LiveDayItem): number => (item.cost === null ? 1 : 0);
  return [...own, ...costs]
    .map((item, at) => ({ item, at }))
    .sort((a, b) => clockText(a.item.clock, b.item.clock) || costFirst(a.item) - costFirst(b.item) || a.at - b.at)
    .map(({ item }) => item);
}
