/**
 * DRILL-01 — THE CHAIN BEHIND ONE ROW ON THE DAY.
 *
 * The calendar is the view. Clicking a row should say what was budgeted, what
 * actually hit Books, and the link between them. The objects on a day know
 * DIFFERENT parts of that chain, and this leaf is where that difference is
 * written down once — as a table the law and the tests read, never as prose.
 *
 * IT INVENTS NO JOIN. DAY-01 established that calendar_events → Books by
 * (start_date, coa_code) is NOT sound, for four independent reasons
 * (src/lib/calendar/actuals.ts). This file renders that verdict; it does not
 * overturn it. Where the actual cannot be known, the row says so and names why.
 *
 * THREE STATES, NEVER A FOURTH:
 *   PLANNED             — a planned amount, and the object's OWN tool can record
 *                         an actual against it later. Nothing is missing yet.
 *   PLANNED AND SETTLED — both figures, and the actual carries its SOURCE, because
 *                         a hand-typed number and a posted one are not the same
 *                         claim and must never look alike.
 *   NOT LINKED          — a planned amount and no way to know the actual at all.
 *                         The reason is DAY-01's verdict, quoted, not a guess.
 * A row with NO planned amount and no actual has no chain: buildChain returns
 * null and the panel renders nothing. That is the absence of a state, not a
 * fourth one — and it is why a blank never becomes $0.
 */
import { ACTUALS_JOIN_SOUND, ACTUALS_NOT_JOINABLE_LINE } from './actuals';
import type { AccountState, TileAccount, TileAccountState } from '@/lib/hub/tileAccount'; import { headWordOf } from '@/lib/operations/ledgerColumns'; // SHEETWORDS-01 (2026-12-21): a column's name, from the leaf that imports nothing — on this line, so the file keeps its length

export const CHAIN_STATES = ['PLANNED', 'PLANNED_AND_SETTLED', 'NOT_LINKED'] as const;
export type ChainState = (typeof CHAIN_STATES)[number];

export const CHAIN_LABEL: Record<ChainState, string> = {
  PLANNED: 'PLANNED',
  PLANNED_AND_SETTLED: 'PLANNED AND SETTLED',
  NOT_LINKED: 'NOT LINKED',
};

/**
 * Where an actual came from. An amount is never rendered without one of these —
 * that is the point of the label, and the law holds it.
 *   posted       — a real posted amount read out of Books.
 *   hand-entered — a person typed it. True today of the ONLY actual the day can show.
 *   model        — a number the app computed or estimated.
 */
export const ACTUAL_SOURCES = ['linked', 'posted', 'hand-entered', 'model'] as const;
export type ActualSource = (typeof ACTUAL_SOURCES)[number];

export const ACTUAL_SOURCE_LABEL: Record<ActualSource, string> = {
  // LINK-01: the only actual that is EVIDENCE rather than a claim — it is the
  // sum of postings a person linked to this item, and it names how many.
  linked: 'the sum of the postings linked to it in Books',
  posted: 'posted to Books',
  'hand-entered': 'hand-entered',
  model: 'a model number',
};

/** The kinds of thing that can appear on a day. */
export const DRILL_KINDS = ['calendar_event', 'routine', 'project_task', 'trip_item', 'trade', 'task'] as const;
export type DrillKind = (typeof DRILL_KINDS)[number];

/**
 * LINK-01 (2026-09-17): every kind below still says what its OWN object knows —
 * that census is unchanged and still true. What changed is that an actual no
 * longer has to come from the object at all: a LINK to a posting in Books is an
 * actual for any kind, and it is the only one that is evidence rather than a
 * claim. `actualColumn` therefore still means "a column on the object itself";
 * `linkable` says whether the founder can link a posting to it.
 */

/**
 * THE STEP 0.2 CENSUS, IN CODE. For each kind: the column that carries the
 * planned amount, the column that carries an actual (or null when none exists),
 * what such an actual WOULD be, the COA column, and any link to a posted
 * transaction. A test reads this table; the PR body prints it.
 */
export interface KindFacts {
  readonly kind: DrillKind;
  /** The column the planned amount comes from, or null when the kind has none. */
  readonly plannedColumn: string | null;
  /** The column an actual comes from, or null — and null is why NOT LINKED exists. */
  readonly actualColumn: string | null;
  /** What an actual from that column IS. Null exactly when actualColumn is null. */
  readonly actualSource: ActualSource | null;
  /** The column carrying a COA / category, or null. */
  readonly coaColumn: string | null;
  /** A link to a posted transaction, or null. NOTHING has one today. */
  readonly postedLink: string | null;
  /** The tool that owns the object — the panel's one door. */
  readonly owner: string;
  /**
   * LINK-01: can a posting be linked to this kind? It needs a stable target key
   * (STEP 0.3). A daily-plan task is a line in a Json column with no id of its
   * own, and no trade row reaches the grid — neither is linkable yet, and the
   * panel says so rather than offering a button that cannot work.
   */
  readonly linkable: boolean;
  readonly note: string;
}

export const KIND_FACTS: readonly KindFacts[] = [
  {
    kind: 'calendar_event',
    linkable: true,
    plannedColumn: 'calendar_events.budget_amount',
    actualColumn: null,
    actualSource: null,
    coaColumn: 'calendar_events.coa_code',
    postedLink: null,
    owner: 'by source',
    note: "No column carries an actual, and the date+code join to Books is not sound (DAY-01). The trip path writes coa_code PREFIXED ('P-9200'); every other source writes the bare four digits.",
  },
  {
    kind: 'routine',
    linkable: true,
    // CAL-TWO (Alex, 2026-12-03): every routine-source tile the calendar draws is a row of the time sheet — planned is its BUDGET,
    // its account the row's, its door the Time tab. Until then: routinePlanned() over the routine's lines or its own budget, the
    // lines' codes, and Tasks.
    plannedColumn: `the time sheet\u2019s ${headWordOf('budget')} for the row (GET /api/operations/ledger, its sheet — ledger.ts LedgerSheetRow.cents, the row\u2019s line\u2019s amount)`,
    actualColumn: null,
    actualSource: null,
    coaColumn: 'the row\u2019s account (LedgerSheetRow.coa — its line\u2019s code in its book, with the chart\u2019s name)',
    postedLink: null,
    owner: 'Time',
    note: 'A row of the time sheet (id `time:<key>`, the sheet\u2019s own key), not a stored calendar row. CAL-TWO (2026-12-03): its id carries no routine instant, so the panel reads no target from it (EventDetailPanel targetOf) — EVENTLINK-01 (2026-12-23): the calendar hands the panel the row\u2019s own address (the sheet\u2019s: kind, id, instant — LedgerSheetRow.address) and a posting from Books is linked to it there, through the shared link route, as on the time sheet (the panel offered it no link until then) — CAL-EDIT (2026-12-07), EVENTBOX-01 (2026-12-23): its Attendance Status, Purpose, Reflection, Rating and Actual Cost are written from its panel (TimeRowBox) and its Description is read there, not typed (its went or skipped, why, how it went and what got done were written there until EVENTBOX-01). Until CAL-TWO an occurrence was synthesised for the window (id `routine:<id>:<iso>`) and a lined occurrence linked its postings to the LINE (kind routine_line). EVENTRSVP-01 (2026-12-24): its hosted event (Access Type, Capacity, RSVP Deadline, Invitation Text) is set and cleared from its panel too (TimeRowBox), by the sheet\u2019s own rule and through its own two saves, as on the time sheet.',
  },
  {
    kind: 'project_task',
    linkable: true,
    plannedColumn: 'operations_project_tasks.estimated_cost_usd',
    actualColumn: 'operations_project_tasks.actual_cost_usd',
    actualSource: 'hand-entered',
    coaColumn: 'operations_project_tasks.coa_code',
    postedLink: null,
    owner: 'Tasks',
    note: 'The ONLY actual a day row can show. It is hand-entered: the one writer is PATCH /api/operations/projects/[id]/tasks/[taskId] (route.ts:206-226), fed by two text inputs (TaskRowView.tsx:607, HubEventCard.tsx:136). It is not posted and it is not a model number, and the panel says so.',
  },
  {
    // TRAVEL-01 (2026-09-19): a committed trip ITEM — a flight, a hotel stay, an
    // activity, a transfer — is its own kind. The grid row is the calendar_events
    // row vendor-commit wrote (source 'trip', source_id trip:<trip>:vendor:<option>);
    // the calendar feed overlays the trip_itinerary row behind it (its id, vendor,
    // place, provider and — for a date-only category — its block window), and the
    // panel links postings to trip_itinerary.id. The whole-trip row the trip commit
    // writes stays a calendar_event. The trip ledger's "bank actual" is NOT this
    // kind's actual: it is a bank TRANSACTION accepted against a RESERVATION
    // (transaction_reservation_links, MATCH-0) — a different link to a different
    // object — so this kind starts NOT LINKED and settles only through LINK-01.
    kind: 'trip_item',
    linkable: true,
    plannedColumn: 'trip_itinerary.cost (calendar_events.budget_amount carries Math.round of it)',
    actualColumn: null,
    actualSource: null,
    coaColumn: 'trip_itinerary.coa_code (calendar_events.coa_code carries the same P-/B- prefixed code)',
    postedLink: null,
    owner: 'Travel',
    note: 'Written by POST /api/trips/[id]/vendor-commit (route.ts:315-381 the itinerary row, :425 the calendar row); times edited by PATCH /api/trips/[id]/itinerary/[itineraryId]. The reservation lens (GET /api/trips/[id]/actuals) sums bank transactions accepted against reservations, not postings — it is reported beside this kind, never as its actual.',
  },
  {
    kind: 'trade',
    linkable: false,
    plannedColumn: null,
    actualColumn: null,
    actualSource: null,
    coaColumn: null,
    postedLink: null,
    owner: 'Trade Log',
    note: 'No trade row reaches the merged grid today — nothing in the app emits source:"trade"; the layer exists in the legend config only. The door is here so it resolves if one ever does.',
  },
  {
    kind: 'task',
    linkable: false,
    plannedColumn: 'daily_plans.tasks[].cost (when stored; null is the normal case)',
    actualColumn: null,
    actualSource: null,
    coaColumn: null,
    postedLink: null,
    owner: 'Tasks',
    note: 'A daily-plan task is a line in a Json column, with no account and no actual.',
  },
] as const;

export function factsOf(kind: DrillKind): KindFacts {
  const f = KIND_FACTS.find((x) => x.kind === kind);
  if (!f) throw new ChainLawError(`no census row for kind "${kind}"`);
  return f;
}

export class ChainLawError extends Error {
  constructor(message: string) {
    super(`CHAIN LAW: ${message}`);
    this.name = 'ChainLawError';
  }
}

export interface ChainInput {
  readonly kind: DrillKind;
  /** Dollars, or null. NULL IS NOT ZERO. */
  readonly planned: number | null;
  readonly actual: number | null;
  /** Required whenever `actual` is a number — an amount without its source throws. */
  readonly actualSource?: ActualSource | null;
  /**
   * LINK-01: the line a LINKED actual prints, which names how many postings it
   * is the sum of and any that carried no readable amount. Built by
   * linkedSourceLine() in src/lib/calendar/links.ts, never assembled here.
   */
  readonly linkLine?: string | null;
}

export interface Chain {
  readonly state: ChainState;
  readonly label: string;
  /** The sentence under the figures. */
  readonly line: string;
  /** Set exactly when the state is PLANNED_AND_SETTLED. */
  readonly actualSource: ActualSource | null;
}

/**
 * The chain for one row, or null when the row has no amounts at all.
 *
 * Fails LOUD rather than guessing: an actual with no source throws, and so does
 * a source with no actual — both would put an unlabelled number on the screen.
 */
export function buildChain(input: ChainInput): Chain | null {
  const facts = factsOf(input.kind);
  const hasPlanned = input.planned !== null && Number.isFinite(input.planned);
  const hasActual = input.actual !== null && Number.isFinite(input.actual);

  if (hasActual && !input.actualSource) {
    throw new ChainLawError(`${input.kind}: an actual of ${input.actual} with no source — every amount names where it came from`);
  }
  if (!hasActual && input.actualSource) {
    throw new ChainLawError(`${input.kind}: an actual source "${input.actualSource}" with no actual — a label with nothing under it`);
  }
  // LINK-01: an actual may now arrive one of two ways — from a column ON the
  // object, or from the postings LINKED to it. A linked actual is legal for any
  // linkable kind; anything else must still name the column it came from.
  if (hasActual && input.actualSource !== 'linked' && facts.actualColumn === null) {
    throw new ChainLawError(`${input.kind}: carries an actual, but the census says no column holds one — one of the two is wrong`);
  }
  if (hasActual && input.actualSource === 'linked' && !facts.linkable) {
    throw new ChainLawError(`${input.kind}: carries a LINKED actual, but nothing can be linked to it (no stable target key)`);
  }
  // No planned amount and no actual: there is no chain to show. NOT a fourth
  // state — the panel renders nothing here, which is how a blank stays a blank.
  if (!hasPlanned && !hasActual) return null;

  if (hasActual) {
    const src = input.actualSource as ActualSource;
    return {
      state: 'PLANNED_AND_SETTLED',
      label: CHAIN_LABEL.PLANNED_AND_SETTLED,
      line: src === 'linked'
        ? (input.linkLine ?? `The actual is ${ACTUAL_SOURCE_LABEL.linked}.`)
        : `The actual is ${ACTUAL_SOURCE_LABEL[src]}, from ${facts.actualColumn}.`,
      actualSource: src,
    };
  }
  // A planned amount, no actual. Which of the two remaining states depends on
  // whether the OBJECT ITSELF can carry one. LINK-01 does NOT move an item out
  // of NOT LINKED by making linking possible — NOT LINKED is precisely the state
  // an item is in until a posting is linked to it, and it is where the panel
  // offers the link. Zero links means NOT LINKED, never $0.
  if (facts.actualColumn !== null) {
    return {
      state: 'PLANNED',
      label: CHAIN_LABEL.PLANNED,
      line: `No actual recorded yet. When one is, it comes from ${facts.actualColumn} \u2014 ${ACTUAL_SOURCE_LABEL[facts.actualSource as ActualSource]}${facts.linkable ? ', or from a posting you link to it in Books' : ''}. Nothing is matched for you.`,
      actualSource: null,
    };
  }
  return {
    state: 'NOT_LINKED',
    label: CHAIN_LABEL.NOT_LINKED,
    line: ACTUALS_JOIN_SOUND
      ? // Unreachable while the verdict stands. It is written this way so that if
        // the verdict is ever overturned by a later ruling, this branch is the
        // one place that has to change — and it fails loud until it is.
        (() => { throw new ChainLawError('the actuals verdict changed; NOT LINKED must be re-derived'); })()
      : facts.linkable
        ? `${ACTUALS_NOT_JOINABLE_LINE} Link the posting that settled it and the actual becomes the sum of what you linked.`
        : ACTUALS_NOT_JOINABLE_LINE,
    actualSource: null,
  };
}

/**
 * STEP 3 — THE DOOR. Every row's owner is the tool whose path WROTE it, taken
 * from the allowlist's own `writtenBy` (src/lib/calendar/sources.ts):
 *   manual   ← /api/calendar/events            → Calendar's own row
 *   trip     ← /api/trips/[id]/vendor-commit   → Travel  (LEGACY-DEL-01, 2026-09-29:
 *                                                        the legacy planner's
 *                                                        /api/trips/[id]/commit,
 *                                                        its other writer, was
 *                                                        deleted)
 *   agenda · shopping · home · personal · auto · growth · health — CAL-01
 *            (2026-10-24): the retired tools' sources (their routes under
 *            /api/agenda, /api/shopping, /api/home and /api/budget/[module])
 *            are EXCLUDED in sources.ts now; the hub drops their rows at load,
 *            so none reaches the panel and none has an owner here — ownerOf
 *            throws by name if one ever did.
 *   reservation ← /api/travel/liteapi/book    → Travel  (CAL-01: a PAID booking,
 *                                                        the same tool as `trip`
 *                                                        but a different door —
 *                                                        planned vs paid)
 * The HREF is never typed here: it is read from the registry, so a tool that
 * moves house takes its doors with it.
 */
export const EVENT_SOURCE_OWNER: Readonly<Record<string, string>> = {
  manual: 'Calendar',
  trip: 'Travel',
  // CAL-01 (2026-09-23): a paid booking is Travel's too — same owner as `trip`,
  // different source, because what was planned and what was paid for are not the
  // same row and the retro-map has to tell them apart.
  reservation: 'Travel',
  // CAL-01 (2026-10-24): agenda, home, shopping, personal, auto, growth and health
  // (all → Budget) left with their sources — a retired tool's row is not rendered,
  // so it needs no door. drill01 pins keys == the allowlist's length.
};

/**
 * TRAVEL-01: a trip row that carries its trip_itinerary id is a trip ITEM, not a
 * plain calendar_event — the kind is decided by the row's own key, never by
 * guessing from a title. A trip row with no item id (the whole-trip row the
 * legacy planner's trip commit wrote, before it was deleted — LEGACY-DEL-01)
 * stays a calendar_event owned by Travel.
 */
export function kindOf(e: { source: string; tripItemId?: string | null }): DrillKind {
  if (e.tripItemId) return 'trip_item';
  return kindOfSource(e.source);
}

/** The tool that owns a row — by source for a calendar_event, by kind otherwise. */
export function ownerOf(kind: DrillKind, source: string): string {
  if (kind !== 'calendar_event') return factsOf(kind).owner;
  const owner = EVENT_SOURCE_OWNER[source];
  if (!owner) throw new ChainLawError(`calendar source "${source}" has no owner — every rendered source names the tool that writes it`);
  return owner;
}

/** The kind a merged-grid row belongs to, from the source the grid gave it. */
export function kindOfSource(source: string): DrillKind {
  if (source === 'routines') return 'routine';
  if (source === 'project' || source === 'operations') return 'project_task';
  if (source === 'trade') return 'trade';
  if (source === 'task') return 'task';
  return 'calendar_event';
}

/** One row, as the panel renders it. Every field is something the object KNOWS. */
export interface DrillRow {
  readonly id: string;
  readonly kind: DrillKind;
  readonly source: string;
  readonly title: string;
  readonly owner: string;
  readonly startDate: string;
  readonly endDate: string | null;
  readonly startTime: string | null;
  readonly endTime: string | null;
  readonly location: string | null;
  readonly pin: { lat: number; lon: number } | null;
  readonly coaCode: string | null;
  /**
   * CAL-02 (Alex, 2026-10-27): a routine occurrence's ACCOUNT as the window route read it and the tile
   * carries it (tileAccount.ts) — the panel prints its words. Absent for every other kind, and for a
   * routine tile whose window answer carried no read.
   */
  readonly account?: TileAccount | null;
  readonly accountState?: TileAccountState;
  /** TRAVEL-01: a trip item's vendor, the provider it was booked through (or null when hand-added), and its trip_itinerary id. */
  readonly vendor: string | null;
  readonly provider: string | null;
  readonly tripItemId: string | null;
  /** HOTEL-01: a trip item's vendorOptionType (lodging, flight, activity…), so a stay's unstated check-in can be named. */
  readonly itemType: string | null;
  readonly planned: number | null;
  readonly actual: number | null;
  readonly actualSource: ActualSource | null;
  readonly chain: Chain | null;
  readonly facts: KindFacts;
  /**
   * LINES-01: a routine occurrence's lines, each with its time, activity, amount
   * (or null) and account (or null), plus the coverage that earned the total.
   * Absent for every other kind and for a stepless routine.
   */
  readonly lines?: readonly DrillLine[];
  readonly lineCoverage?: { counted: number; of: number };
  /** The routine-level figure set aside because lines carry amounts. */
  readonly ignoredRoutineLevel?: number | null;
}

export interface DrillLine {
  readonly stepId: string;
  readonly activity: string;
  readonly timeOfDay: string | null;
  readonly amount: number | null;
  readonly coaCode: string | null;
  /** CAL-02: the line's own account, as the window route read it; absent when the answer carried no read. */
  readonly account?: TileAccount | null;
  readonly accountState?: AccountState;
}

export interface DrillEventInput {
  id: string;
  source: string;
  title: string;
  startDate: string;
  endDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  coaCode?: string | null;
  budgetAmount?: number | null;
  /** CAL-02: the tile's account and state (mapOperationsRoutines), carried onto the row as they are. */
  account?: TileAccount | null;
  accountState?: TileAccountState;
  /** TRAVEL-01: set on a trip vendor row by the calendar feed's overlay. */
  vendor?: string | null;
  provider?: string | null;
  tripItemId?: string | null;
  itemType?: string | null;
}

/**
 * What a project block's task actually carries, keyed by the BLOCK id the grid
 * uses. It is supplied by the caller that already holds the daily-plan items —
 * this leaf fetches nothing.
 *
 * It exists because mapOperationsBlocks.ts:51-53 COLLAPSES the two figures into
 * one `budgetAmount` (`actual_cost_usd ?? estimated_cost_usd`), so a task with an
 * actual shows that actual as if it were the budget, unlabelled. The mapper is
 * left exactly as it is — the grid and every total keep their current numbers —
 * and the panel reads the two columns apart instead.
 */
export interface TaskCosts {
  estimated: number | null;
  actual: number | null;
  /**
   * The task's OWN coa_code. mapOperationsBlocks never emits one (it folds the
   * code into a display `details` line instead), so without this a project block
   * would show a blank COA while its task plainly carries one — the panel would
   * be under-reporting what the object knows.
   */
  coaCode: string | null;
}

/** LINES-01: what the window feed knows about a routine's lines, keyed by routine id. */
export interface RoutineLines {
  lines: readonly DrillLine[];
  coverage: { counted: number; of: number };
  ignoredRoutineLevel: number | null;
}

export function buildDrill(e: DrillEventInput, taskCosts?: TaskCosts | null, routineLines?: RoutineLines | null): DrillRow {
  const kind = kindOf(e);
  const facts = factsOf(kind);
  const num = (v: number | null | undefined): number | null => (v == null || !Number.isFinite(v) ? null : v);

  const planned = kind === 'project_task' && taskCosts ? num(taskCosts.estimated) : num(e.budgetAmount);
  const actual = kind === 'project_task' && taskCosts ? num(taskCosts.actual) : null;
  const actualSource = actual === null ? null : facts.actualSource;

  return {
    id: e.id,
    kind,
    source: e.source,
    title: e.title,
    owner: ownerOf(kind, e.source),
    startDate: e.startDate,
    endDate: e.endDate ?? null,
    startTime: e.startTime ?? null,
    endTime: e.endTime ?? null,
    location: e.location ?? null,
    pin: e.latitude != null && e.longitude != null ? { lat: e.latitude, lon: e.longitude } : null,
    coaCode: (kind === 'project_task' && taskCosts ? taskCosts.coaCode : e.coaCode) ?? null,
    // CAL-02: the account rides as the tile carries it — present only when the window answer was read with one.
    ...(e.accountState === undefined ? {} : { account: e.account ?? null, accountState: e.accountState }),
    vendor: e.vendor ?? null,
    provider: e.provider ?? null,
    tripItemId: e.tripItemId ?? null,
    itemType: e.itemType ?? null,
    planned,
    actual,
    actualSource,
    chain: buildChain({ kind, planned, actual, actualSource }),
    facts,
    ...(kind === 'routine' && routineLines && routineLines.lines.length > 0
      ? { lines: routineLines.lines, lineCoverage: routineLines.coverage, ignoredRoutineLevel: routineLines.ignoredRoutineLevel }
      : {}),
  };
}
