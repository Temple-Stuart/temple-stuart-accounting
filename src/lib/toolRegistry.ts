/**
 * NAV-01a — THE TOOL REGISTRY. One source for "which of the 25 tools exists
 * today, where, and in what state", keyed on the deck's PROBLEM_SHEET (the six
 * families and the 25 names are imported, never retyped).
 *
 * Every fact below is the TOOL CENSUS verbatim. THE RUBRIC (TRUTH-01,
 * census 2026-09-09 — status means the job is done, not that code exists):
 *   LIVE      = all four loop beats cited in code AND the tool does the job
 *               the sheet names, for a customer, on production. Four beats
 *               never imply LIVE.
 *   PARTIAL   = some of the job; a PARTIAL with four beats MUST carry a `why`
 *               note saying what is not done for a customer (the law throws
 *               without it).
 *   NOT_BUILT = no beats — no page or route does any of the tool's job (code
 *               that touches the name but belongs to another tool is cited,
 *               not counted).
 * 5 LIVE · 9 PARTIAL · 11 NOT_BUILT — the counts are a LAW below; bump them only with a new dated census.
 * (EXPENSES-01 census, Alex, 2026-10-25: Expenses NOT_BUILT → PARTIAL, ROUTINE EXPENSES being its page;
 * 2 · 9 · 14 stood from the 2026-09-09 census until then. EXPENSES-02 census, Alex, 2026-10-26: Expenses
 * PARTIAL → LIVE — the vendor decided on the row; 2 · 10 · 13 stood for one day. TASKS-03 census, Alex,
 * 2026-10-26: Tasks PARTIAL → LIVE — ACTUAL as logged and MATCH from Books on THE WORK; 3 LIVE · 9 PARTIAL ·
 * 13 NOT_BUILT stood for the hours between. TIME-03 census, Alex, 2026-10-26: Time PARTIAL → LIVE — the ledger
 * prints planned and logged minutes and adds up the hours; 4 LIVE · 8 PARTIAL · 13 NOT_BUILT stood for the hours
 * between. BILLPAY-01 census, Alex, 2026-10-28: Bill Pay NOT_BUILT → PARTIAL — the due list and the manual link;
 * 5 LIVE · 7 PARTIAL · 13 NOT_BUILT stood from TIME-03 until then. CRM-01a census, Alex, 2026-11-07: CRM
 * NOT_BUILT → PARTIAL — the three tables read; 5 LIVE · 8 PARTIAL · 12 NOT_BUILT stood from BILLPAY-01 until then.) REGISTRY-TRUTH-01 (2026-11-10, no census): six lines re-read against the code and rewritten to what is true today — Trade Log's why and customer line and the customer lines of Brokerage, Retirement, FP&A and Budget (what a customer can and cannot do), Calendar's citation and the note beside its ownTable (what its own routes and the grid's panels write) — and every file:line in this file checked on main 819862462 and re-cited in place where it did not name its line (reported and left as written: the one claim that holds nowhere today, in the note above Brokerage, and the whys of Budget and Calendar, each pinned by tests this PR may not re-point and each untrue in one clause today); no status, beat, home, link or table moved and the counts are unchanged, 5 LIVE · 9 PARTIAL · 11 NOT_BUILT. (Written on this line so no line the deck or the laws cite in this file moves.)
 *
 * `home` is an EXISTING route only — this PR links, it moves nothing. A
 * cockpit-hosted tool also carries `cockpitKey` (the ModuleLauncher section
 * that IS its home, selected in place); an off-cockpit tool is a plain link.
 * A NOT_BUILT tool has no home, no screen, no copy.
 *
 * NAV-25: the order the rail walks the tools, and which phases each owns, is
 * src/lib/nav.ts — this file stays the one source for what a tool IS. (The
 * steps layer SHELL-01 invented was deleted with it; src/lib/steps.ts is gone.)
 *
 * THE LAW (module scope — the deck's LAYOUT LAW idiom; also re-run at build by
 * scripts/assert-tool-registry.ts, which adds the filesystem check that every
 * home resolves to a page file):
 *   1. registry keys == PROBLEM_SHEET cells, 25/25, both directions;
 *   2. a LIVE or PARTIAL tool has a home; a NOT_BUILT tool has none;
 *   3. NOT_BUILT ⇔ no beats; LIVE ⇒ four beats; a PARTIAL with four beats
 *      carries a `why` note (thrown without it) — four beats never imply LIVE;
 *   4. status counts == the dated census (EXPECTED_STATUS_COUNTS);
 * SHELL-01 → NAV-25: the six family MENUS and PAGES are retired — the rail
 * renders the twenty-five tools (src/lib/nav.ts) and HOME carries the whole
 * sheet — so FAMILY_PAGES,
 * familyMenu, familyCards, familyOfPath and toolsOf went with them. What the
 * rail and the sheet still read lives here: the facts, the doors (doorOf /
 * doorOfLink), the cockpit paths and the family reads.
 */
import { PROBLEM_SHEET, type FamilyName, type ToolName } from './problemSheet';

export type ToolStatus = 'LIVE' | 'PARTIAL' | 'NOT_BUILT';

export interface Beats {
  discover: boolean;
  decide: boolean;
  commit: boolean;
  record: boolean;
}

export interface ToolLink {
  label: string;
  /** An existing page route (off-cockpit link). */
  href?: string;
  /** A ModuleLauncher section key (selected in place, URL written as today). */
  cockpitKey?: string;
}

export interface ToolFacts {
  slug: string;
  status: ToolStatus;
  beats: Beats;
  /** An existing route, or null for NOT_BUILT. */
  home: string | null;
  /** The cockpit section that IS the home, when it is one. */
  cockpitKey?: string;
  /** Related existing surfaces (never a tool of their own). */
  links?: readonly ToolLink[];
  /** file:line from the TOOL CENSUS. */
  citation: string;
  /** A census note that changes how the home should be read. */
  note?: string;
  /** TRUTH-01: a PARTIAL tool with all four beats cited says here what is NOT done for a customer on production — the law throws without it. */
  why?: string;
  /**
   * WHY-01 (2026-09-23): the same truth, WRITTEN FOR THE CUSTOMER — one plain
   * sentence saying what this job does today and what it does not do yet.
   *
   * `why` above is the BUILDER's evidence and the laws cite it, so it keeps its
   * every word: PR ids, table names, pipeline names, "the founder". It used to be
   * what the public plans table showed when a group expanded. It no longer reaches
   * a customer surface — this field does, and carries none of that vocabulary.
   *
   * Required of every tool a plan row can show as ◐ or Coming; the plan law names
   * any tool that lacks one. A sentence may only say what the tool does TODAY.
   */
  customer?: string;
  /**
   * DATAFLOW-01c (Alex, 2026-11-03, ruling A) — A TABLE OF ITS OWN. Set on the sixteen tools
   * that take no provider (the deck's step 6, PipelineDeck.tsx S6_STAYHOME — REGISTRY-TRUTH-01, 2026-11-10: was Landing.tsx; the deck moved, PIPELINE-PAGE-01): the prisma model one of
   * the tool's OWN routes writes, or null when none does. A shared route the tool only calls —
   * the link picker's POST /api/calendar/links — is not its own. ownTableLine counts these.
   */
  ownTable?: string | null;
  /** The route that writes ownTable: 'src/app/api/…/route.ts:NN (model.write)'. With an ownTable, never without (the laws). */
  ownTableRoute?: string;
}

export interface ToolEntry extends ToolFacts {
  name: ToolName;
  family: FamilyName;
  /** 1-based position in sheet order. */
  order: number;
}

const ALL: Beats = { discover: true, decide: true, commit: true, record: true };
const NONE: Beats = { discover: false, decide: false, commit: false, record: false };
const some = (b: Partial<Beats>): Beats => ({ ...NONE, ...b });
// census 2026-09-09 (TRUTH-01): door by door, the job done for a customer on production.
// EXPENSES-01 census (Alex, 2026-10-25): Expenses is PARTIAL — /expenses mounts ROUTINE EXPENSES (the Expenses row below
// cites its beats); one NOT_BUILT fewer, one PARTIAL more. 2 · 9 · 14 → 2 · 10 · 13.
// EXPENSES-02 census (Alex, 2026-10-26): Expenses LIVE — the vendor decided on the row; receipts are Documents' job.
// One PARTIAL fewer, one LIVE more. 2 · 10 · 13 → 3 · 9 · 13.
// TASKS-03 census (Alex, 2026-10-26): Tasks LIVE — ACTUAL as logged and MATCH from Books on THE WORK, the ledger's pair.
// One PARTIAL fewer, one LIVE more. 3 · 9 · 13 → 4 · 8 · 13.
// TIME-03 census (Alex, 2026-10-26): Time LIVE — the ledger prints planned and logged minutes and adds up the hours.
// One PARTIAL fewer, one LIVE more. 4 · 8 · 13 → 5 · 7 · 13.
// BILLPAY-01 census (Alex, 2026-10-28): Bill Pay PARTIAL — the due list and the manual link; it pays nothing.
// One NOT_BUILT fewer, one PARTIAL more. 5 · 7 · 13 → 5 · 8 · 12.
// CRM-01a census (Alex, 2026-11-07): CRM PARTIAL — contacts, proposals and signups read in three tables; nothing written yet.
// One NOT_BUILT fewer, one PARTIAL more. 5 · 8 · 12 → 5 · 9 · 11.
export const EXPECTED_STATUS_COUNTS: Readonly<Record<ToolStatus, number>> = { LIVE: 5, PARTIAL: 9, NOT_BUILT: 11 };
const FACTS: Readonly<Record<ToolName, ToolFacts>> = {
  // ── THE WORK ──
  // CAL-01: the calendar is THE CALENDAR. Its home was /agenda — a recurring-spend
  // planner (cadence + coa_code + budget_amount, committing a `budgets` row) that
  // is Budget's work and is Budget's now. The merged grid had no room of its own;
  // it has one at /calendar.
  //
  // TRUTH-CAL (2026-09-17): this row claimed four beats cited to the ROUTINES
  // pipe — the routine builder's own routes. PLAN-01 moved that builder to
  // /tasks, so the row was naming a surface this tool no longer has. The beats
  // are re-derived from the page as it now stands, and they are NOT one.
  //
  // The loop's Calendar cells are about an EVENT, not a routine:
  // 'open time on the calendar' · 'a draft event' · 'the event is set, invites
  // go out' · 'event recorded' (src/components/landing/PipelineDeck.tsx:691 — REGISTRY-TRUTH-01, 2026-11-10: was Landing.tsx:810; the deck moved, PIPELINE-PAGE-01). EVENT-01
  // put a hand-entered event form on this page and GEO-01 gave it a place, so:
  //   · discover — the three GETs, the grid itself writing nothing;
  //   · commit   — an event is created, edited and deleted through this tool's
  //                OWN row, calendar_events (not another tool's object);
  //   · record   — the row is read back, badged and counted into the day total.
  // `decide` is NOT claimed: there is no persisted draft event. The form holds
  // React state and POSTs on submit — the same standard Trade Log's row applies
  // ("no persisted draft"). Three beats, not four, and not discover alone.
  //
  // It stays PARTIAL: the loop's commit cell ends "invites go out", and no invite
  // goes out. TRUTH-01b's four-beat `why` requirement does not bind a three-beat
  // row; the `why` here says what the calendar IS, which is what the sheet prints.
  //
  // ONEOFF-01 (2026-09-18): THE CALENDAR AUTHORS NOTHING. EVENT-01's add form
  // and its POST are gone — a one-off is a routine that happens once, planned in
  // Tasks with its lines and its place — so the COMMIT beat TRUTH-CAL cited to
  // that form is LOST: the loop's commit cell is "the event is set, invites go
  // out", and nothing is set here now. RECORD is KEPT, by TRUTH-CAL's own
  // standard ("the row is read back, badged and counted into the day total"):
  // every source's rows are read back through the allowlist and counted into
  // the day's named parts, and a row entered by hand before the ruling is read
  // back after its correction (PATCH returns the row, the grid reloads, the badge
  // marks it). Two beats — discover · record — and still PARTIAL. CAL-TWO (Alex, 2026-12-03): THE CALENDAR SHOWS A TAB ONLY WHEN THE TAB IS FINISHED — the Time tab's rows (the time sheet's own answer, GET /api/operations/ledger for the range) and the Travel tab's bookings; Tasks' routines, journals and planned blocks and the rows entered by hand before ONEOFF-01 leave the grid, deleted from nothing, each returning when its tab is finished. RECORD is KEPT by the same standard — every row the grid draws is read back (the time sheet's rows through its own answer, Travel's through the allowlist) and counted into the day's named parts — so two beats, still PARTIAL: nothing is entered on the calendar yet. CAL-EDIT (2026-12-07): a Time row's went or skipped, why, how it went and what got done are written from its panel — its own record and WHY, by the time sheet's own rules and through its writers (the note beside ownTable names the line); no row is added on the calendar, so still the two beats, still PARTIAL. ADDEVENT-01 (2026-12-23): a row is added from the calendar — "+ Add event" opens the calendar's form (src/components/hub/TimeRowForm.tsx), which adds a row of the time sheet through the sheet's own leaf (ledger/rowAdd.ts addRow — the sheet's rule, then the sheet's writers in the sheet's order); the row is Time's object, not the calendar's own; no calendar row is added and the events route still exports no POST; still the two beats, still PARTIAL. EVENTBOX-01 (Alex, 2026-12-23): THE BOX WEARS THE TIME TABLE'S TITLES AND HOLDS THE RECORD WHOLE — a Time tile's panel (src/components/hub/TimeRowBox.tsx) writes the row's Attendance Status, Purpose, Reflection, Rating and Actual Cost, still through cellSaves.ts saveTimeBox, called on the line it stood on, each under its column's head word; Description is read there and no longer typed; the row is still Time's object — still the two beats, still PARTIAL. EVENTLINK-01 (Alex, 2026-12-23): A TIME TILE LINKS ITS POSTING FROM ITS PANEL — the calendar hands the panel the row's own address (the panel's mount in src/components/hub/HubCalendar.tsx), and the panel links and unlinks a posting from Books at it through the shared link route, by the requests it already sends (EventDetailPanel.tsx:239, :255); no route is new and the link is still the links route's one write; the row is still Time's object — still the two beats, still PARTIAL. EVENTRSVP-01 (Alex, 2026-12-24): THE OPENED EVENT HOLDS ITS ROW'S HOSTED EVENT — after Actual Cost the box draws Access Type, Capacity, RSVP Deadline and Invitation Text under the time table's titles, and Save sets the event whole, or clears it once asked, in the same call of cellSaves.ts saveTimeBox (src/components/hub/TimeRowBox.tsx and that line) — by the sheet's own rule for those four cells and through its own two saves, the requests the time sheet already sends; no route is new; the event is still Time's object — still the two beats, still PARTIAL. EVENTEDIT-01 (Alex, 2026-12-24): EDIT EVENT OPENS THE SAME FORM ON A ROW — a Time tile's panel offers Edit event on a one-time row (the panel's mount in src/components/hub/HubCalendar.tsx), which opens the calendar's form (src/components/hub/TimeRowForm.tsx:150) filled with the row; Save changes writes that row of the time sheet box by box through the sheet's own leaf (ledger/rowEdit.ts editRow — the sheet's rule for each cell, then its own save, the sheet read again between); no route is new; the row is still Time's object — still the two beats, still PARTIAL. EVENTEDIT-02 (Alex, 2026-12-24): EDIT EVENT OPENS ON A DAY OF A REPEATING EVENT TOO — there Save changes asks first, the time sheet's own question, this day only or this day and every day after, and each box that asks is written as the sheet writes that answer (ledger/rowEdit.ts editRow — cellSaves.ts saveDayCell: the routines PATCH's split, or the whole plan's own write on its first day), a box that is the whole plan's on this day only, the day made one-time first, and the row found again in the routine a split makes; no route is new; the row is still Time's object — still the two beats, still PARTIAL.
  Calendar: {
    slug: 'calendar', status: 'PARTIAL', beats: some({ discover: true, record: true }), home: '/calendar',
    ownTable: null, // REGISTRY-TRUTH-01 (2026-11-10), re-read against the code: its own routes write no NEW calendar_events row — GET /api/calendar reads (src/app/api/calendar/route.ts:6) and /api/calendar/events only re-states (src/app/api/calendar/events/route.ts:82 PATCH, the UPDATE at :107) or removes (:123 DELETE, at :134) the caller's hand-entered rows from before ONEOFF-01, in raw SQL; the other two files under /api/calendar are the shared link route (links) and find-place (a GET no screen calls). New rows are Travel's (src/app/api/trips/[id]/vendor-commit/route.ts:595 · src/lib/calendar/prismaBookingCalendar.ts:73); Travel also re-states them (prismaBookingCalendar.ts:41, :50), an uncommit removes its option's row (vendor-commit/route.ts:708) and its itinerary route moves a trip row's dates (src/app/api/trips/[id]/itinerary/[itineraryId]/route.ts:233, the one prisma-client write); a trip's delete removes only a row keyed by the trip's own id (src/app/api/trips/[id]/route.ts:154) — the key the legacy planner's commit wrote before it was deleted, not the key vendor-commit writes; the retired agenda, home, shopping and budget-category routes still hold inserts and deletes no screen calls. The grid file itself sends two GETs and no write (src/components/hub/HubCalendar.tsx:201, :217 — CAL-TWO, 2026-12-03: three until then, the third the routines window); the panels it mounts write — src/components/hub/CorrectEventForm.tsx:129 (PATCH /api/calendar/events) · src/components/hub/DayView.tsx:119 and src/components/hub/EventDetailPanel.tsx:211 (DELETE /api/calendar/events) · EventDetailPanel.tsx:239, :255 and src/components/hub/useLineLinks.tsx:56, :66 (POST and DELETE on the shared link route) · src/components/hub/TimeRowBox.tsx:102 (CAL-EDIT, 2026-12-07: a Time row's record — POST /api/operations/stops — and its WHY — POST /api/operations/plan-vendors — through cellSaves.ts saveTimeBox, by the time sheet's own rules) and, EVENTRSVP-01 (2026-12-24), its hosted event in that same call — set and cleared through the sheet's own two saves (the line was :73 until then) · src/components/hub/TimeRowForm.tsx:125 (ADDEVENT-01, 2026-12-23: a NEW row of the time sheet — through rowAdd.ts addRow, by the sheet's own rule and the writers "+ expense" takes; no calendar_events row) and TimeRowForm.tsx:150 (EVENTEDIT-01 (2026-12-24) — the line before it was :97 until then: a ONE-TIME row of the time sheet, edited box by box — through ledger/rowEdit.ts editRow, by the sheet's own rule for each cell and through its own save) · src/components/hub/HubEventCard.tsx:143, :200 PATCHed a project block, then its task, until CAL-TWO took the blocks and the card off the calendar. null stands as DATAFLOW-01c ruled it; that an own route UPDATEs and DELETEs the table is reported to Alex in REGISTRY-TRUTH-01, not decided here.
    why: 'the Time tab\'s rows and the Travel tab\'s bookings on one grid, with each day\'s total; a Time row\'s Attendance Status, Purpose, Reflection, Rating and Actual Cost are written from its panel, and Add event adds a new row to the time sheet from the grid — a receipt is not attached anywhere yet — and the other tabs link in when they are finished',
    links: [],
    citation: 'discover: src/components/hub/HubCalendar.tsx:201 (/api/calendar — Travel\'s bookings) · :217 (/api/operations/ledger — the time sheet\'s rows for the range; CAL-TWO, 2026-12-03) — two GETs, the only requests the grid file itself sends; the panels it mounts write (each named with its file:line in the note beside ownTable above) · record: src/components/hub/HubCalendar.tsx:208 (the rendered-source filter) · src/lib/hub/mapTimeRows.ts:43 (each time-sheet row read back as its tile, its BUDGET with it) · src/lib/calendar/day.ts:304 (dayParts — every tile counted into its named part) · src/lib/calendar/sources.ts:110 (trip) · :126 (reservation) · no commit: no POST since ONEOFF-01 on the events route — no calendar row is added; a Time row\'s record and WHY are the time sheet\'s, written from its panel through the sheet\'s own rules and writers, and a new row is the time sheet\'s too, added by Add event through the sheet\'s own leaf (each named in the note beside ownTable above) · no decide: no persisted draft',
    note: 'CAL-TWO (Alex, 2026-12-03): two calendar_events sources render — trip and reservation, Travel\'s — each named with its writer and its reason in src/lib/calendar/sources.ts:107-133; manual is EXCLUDED at :193 with its reason: the calendar shows the Time and Travel tabs only, and the rows entered by hand before ONEOFF-01 stay stored and return when their tab is finished. The excluded list (src/lib/calendar/sources.ts:155-196) also names "routines" — the Time tiles carry that source and reach the grid through the time sheet\'s own read, so a calendar row of it would be drawn twice — "project", whose planned blocks the calendar reads no more, and CAL-01\'s (2026-10-24) seven retired tools\' sources, each with its writer and the PR that retired its tool; their rows stay in calendar_events until TABLES exports and drops them. DAY-01 deleted the bare source === "trip" filter this note used to describe. CAL-01 (2026-09-23) added "reservation": a room that has been PAID for, written when the booking confirms, kept apart from "trip" (what was planned) so the deferred budget retro-map can tell them apart.',
    customer: 'What you enter on the time sheet and what you book in Travel show on one grid, with what each day costs; open a Time row there to set its Attendance Status, Purpose, Reflection, Rating and Actual Cost, and press Add event to add a new row — it is saved to your time sheet — and the other tabs join it when they are finished.',
  },
  Tasks: {
    // TOOL-LAW-01: one tool, one page. /operations was Tasks AND Time on one
    // screen behind six invented cells; Tasks has /tasks now.
    // The Issue log and Audit trail return as Tasks' own sub-rows: they are THE
    // WORK's pages, and the /operations prefix that doored them is gone with
    // the room. Neither is any tool's screen, so navLaw rule 7 holds.
    // NORTH-01 (2026-09-18): the North Star joins them. It is Tasks' own input —
    // src/lib/ai/northStarContext.ts feeds every project generator — and it was
    // rendered inline at the top of /tasks, which is not how its two siblings
    // are reached. It has its own page now, doored the same way: a link here,
    // a sub-row in the rail. Nothing about the North Star itself changed.
    // TASKS-01 (2026-09-18): /tasks is two lists — projects and routines — and
    // the `why` below is a customer's line. The founder's note that stood here
    // ("the founder's build pipeline — accepting a task fires a paid Claude Code
    // build; not a customer's task tool") is a fact about the code, not a
    // customer's line, and it lives here now: accepting a pending_review task
    // (the pending_review → open transition, tasks/[taskId]/route.ts) fires
    // fireExecutionRoutine — a Claude Code Routine that builds THIS repository
    // and opens a PR, cost-capped per user (requireExecBudget) but gated to any
    // signed-in owner, not to the founder. Where that pipeline should live for a
    // customer (a gated section, its own page, or gone) is Alex's call — put in
    // the TASKS-01 PR body, not decided here. "Audit tail" → "Audit trail": the
    // label said tail, the page is the trail.
    // TASKS-03 (Alex, 2026-10-26, ruling C): LIVE. THE WORK prints the ledger's
    // pair for every task — ACTUAL, the cost as logged (actual_cost_usd:
    // TaskEditInputs.tsx and the calendar card write it), and MATCH, the postings
    // linked to the task in Books (the tasks GET's one planned_item_links query,
    // project_task, summed by taskMatch.ts through the ledger's matchOf) — so the
    // `why` that stood here ("a task's actual cost is still typed by hand;
    // nothing posts it from the books") LEAVES with the status (the law holds a
    // `why` to a PARTIAL row): the pair IS the ledger's — the task ledger and
    // ROUTINE EXPENSES print ACTUAL as logged beside MATCH from Books the same
    // way, and that is the job, ruled in chat 2026-10-26. The typed cost is not a
    // gap; it is what ACTUAL means. Routines are planned under Expenses now
    // (EXPENSES-01/02); the customer line says so.
    slug: 'tasks', status: 'LIVE', beats: ALL, home: '/tasks',
    ownTable: 'work_log_tasks', ownTableRoute: 'src/app/api/worklog/route.ts:87 (work_log_tasks.create)', // WORKLOG-01b (Alex, 2026-12-22): the work log's own table — POST /api/worklog creates a task there; was operations_project_tasks (src/app/api/operations/projects/[id]/tasks/route.ts:208), THE WORK's and PROJECTS' table, whose screens left Tasks (the table stays, unused here)
    // TASKS-ONE-01 (Alex, 2026-10-14): one Tasks page, no sub-tabs. The Issue
    // log link went with its page (an unbuilt placeholder, deleted), and the
    // Day card link went because the card is the first section of /tasks now —
    // /tasks/day is one hop to it. North Star and Audit trail stay until the
    // next ruling.
    // TIME-01 (Alex, 2026-10-19): the day card and the city ledger moved to
    // /time — "the day card is what the Time tab was always meant to be: the
    // narration of the day". /tasks is projects and routines, the work; the
    // `why` below already says so and is unchanged. /tasks/day still hops to
    // the card (dayCard.ts DAY_CARD_PATH), and a dated /tasks?date= is sent to
    // /time by next.config.ts (HOME-01, 2026-10-24: to /runway, the dashboard;
    // HOME-03, 2026-10-27: to /home, the home page).
    // LEDGER-02 (Alex, 2026-10-19): the city ledger above is the TASK LEDGER —
    // renamed, still on /time (the Time row below).
    // TASKS-02 (Alex, 2026-10-20): the ruling TASKS-ONE-01 waited for. Tasks
    // has NO sub-rows. The North Star page is deleted — its page, its section
    // and its three routes (the paid optimizer among them); the
    // operations_north_star table and its AI readers (northStarContext.ts and
    // the six generators) are untouched, so a row that exists still feeds the
    // generators and a null row still returns the 'none' shape. The audit
    // trail is Compliance's — it is the log of what was done, and Compliance
    // keeps that log (its `why` says so); the Compliance row below links it.
    // LINK-LAW-01 (2026-10-28): the match read selects LINKED_POSTING_SELECT now (the lines and the reversal state — a reversed posting pays nothing); the lines did not move.
    links: [],
    citation: 'src/app/api/worklog/route.ts:87 (POST /api/worklog, the blank row: the task, its key the name\'s first word) · discover — the ask saved, what needs doing: src/app/api/worklog/route.ts:92 (a \'hand\' fact per text given; Claude Idea Input keeps an ask, src/lib/worklog/worklog.ts:89) and src/app/api/worklog/[key]/texts/route.ts:55 (one more text on a saved row) · decide — the prompt saved: the same two writes (Claude Idea Output Prompt keeps a prompt, src/lib/worklog/worklog.ts:89) · commit — the status set: src/app/api/worklog/route.ts:88 (picked on the blank row) and [key]/route.ts:71 (PATCH: a typed task\'s status; a hooked-up one refused at :66) · record — Claude Code\'s output saved: the same two writes (CC Output keeps a report, src/lib/worklog/worklog.ts:89) · read: src/app/api/worklog/route.ts:41 (GET: first lines, no whole text) and src/app/api/worklog/[key]/route.ts:38 (GET: one task\'s texts whole) · connect GitHub, its pull requests, commits and deploys filling the rows by themselves (WORKLOG-01c): src/app/api/worklog/github/route.ts:60 (POST: the account\'s own address and secret, the secret kept through tokenCipher alone) and src/app/api/worklog/github/secret/route.ts:41 (POST: the secret shown to its own account alone) · GitHub\'s deliveries, signed under that secret: src/app/api/webhooks/github/[hook]/route.ts:220 (the first binds its repository), :110 (a push\'s commits), :129 (a pull request\'s facts on its task) and :157 (a production deploy puts merged pull requests live)', // WORKLOG-01b (Alex, 2026-12-22): the four beats, each in the work log's own routes — was the projects' routes and the paid build (REGISTRY-TRUTH-01's re-cite, src/app/api/operations/projects/[id]/tasks/route.ts:57 · generate-tasks/route.ts:43), whose screens left Tasks
    // TASKS-03 (Alex, 2026-10-26, ruling C): the customer line, verbatim. WORKLOG-01b (Alex, 2026-12-22): TASKS IS THE WORK LOG, FILLED BY HAND — LIVE stands: any account logs a task by hand, start to finish (discover, the ask saved; decide, the prompt saved; commit, the status set; record, Claude Code's output saved — each cited above, in the work log's own routes), so the census stays 5 · 9 · 11. THE WORK's cost pair (ACTUAL as logged, MATCH from Books), on which TASKS-03 read LIVE, left Tasks with its screens; the customer line below is the work log's, verbatim. WORKLOG-01c (Alex, 2026-12-22): CONNECT GITHUB — LIVE stands, so the census stays 5 · 9 · 11: an account connects its own repository at its own address under its own secret, and its pull requests, commits and deploys fill its rows by themselves (cited above); the customer line gains that sentence, verbatim.
    customer: 'You can log each task as a row — its name, the idea you gave Claude, the prompt it wrote, what Claude Code sent back, and where it stands — typed or pasted in by hand. Connect a GitHub repository and its pull requests, commits and deploys fill in by themselves.',
  },
  Time: {
    // TOOL-LAW-01: one tool, one page. Until TIME-01 /time rendered the content
    // pipe's four phases and nothing else (DayCalendarView rode phase 03).
    // TIME-01 (Alex, 2026-10-19): THE DAY CARD IS TIME'S — "what the Time tab was
    // always meant to be: the narration of the day" — with the city ledger, the
    // record of the day's stops.
    // TIME-02 (Alex, 2026-10-19): THE CONTENT PIPELINE IS RETIRED — "copy script"
    // replaced the script generator, the card's clock order replaced the day
    // calendar, stop records replaced takes. Its components and its routes are
    // deleted; its five tables stay, untouched, until TABLES-01. /time renders,
    // in order: the day card (the deck, the journal card, the reel kit, the stay
    // bar, the move control), then the ledger, and nothing beneath. The beats
    // below are the card's and the ledger's own routes.
    // LEDGER-02 (Alex, 2026-10-19): THE CITY LEDGER IS THE TASK LEDGER — "it's
    // really a Task Ledger, not a City Ledger": sixteen columns, one fact each,
    // the book in its own column, a Book group, a CSV. The why and the customer
    // line say "the task ledger of every stop … by city, account and book" where
    // they said "the ledger of every stop by city and account" (the amendment
    // kept "every stop" and added the book).
    // HOME-01 (Alex, 2026-10-24): THE DAY CARD IS ON THE DASHBOARD — the cockpit's
    // Runway panel (/runway, DAY_CARD_PATH), Time's component shown there by
    // ruling; no Home registry row. /time is the three tables: the task ledger,
    // then the morning and the evening journal tables. The row keeps home '/time'
    // and PARTIAL; the why, the citation and the customer line are the tables'.
    // The customer line says "logged" where the ruling said "recorded": the plan
    // law (OFFER-01) refuses a beat word on a customer sentence — flagged in the
    // HOME-01 report as a judgement call.
    // TIME-03 (Alex, 2026-10-26): TIME IS LIVE — the task ledger prints PLANNED
    // MIN and LOGGED MIN after STARS (the day card's two rules: a line's
    // duration_minutes, the record's actual_minutes) and the summary adds up the
    // hours (PLANNED HOURS · LOGGED HOURS, their coverage said under the table).
    // The why leaves, as the law requires of a LIVE row; the note's "not done"
    // sentence leaves with it; the customer line says what a customer can do.
    // WORK-03b (Alex, 2026-10-26): a stepless routine's planned minutes are its
    // window's length — the one rule, supersession.ts plannedMinutesOf (SUPERSEDE-01a, 2026-11-07: moved from dayCard.ts); the ledger
    // route reads the routine's start_time and end_time with the record.
    // HOME-03 (Alex, 2026-10-27): THE DAY CARD IS ON THE HOME PAGE — /home
    // (answers/AnswersClient.tsx, DAY_CARD_PATH) until HOME-CLEAR-01 (Alex, 2026-12-10) took it off the page (the card's file kept, unmounted), which held the month cards alone then, the compare cards above them from COMPARE-01 (Alex, 2026-12-11) and the Business book's profit and loss in their place from STATEMENTS-01 (Alex, 2026-12-20); before HOME-CLEAR-01 between THE ANSWERS and THE
    // SHEET; the cockpit's Runway panel no longer shows it. Still Time's
    // component, still no Home registry row (/home is the shell's page); the
    // note says where the card is, and the customer line's "home dashboard"
    // is now literally the home page.
    slug: 'time', status: 'LIVE', beats: ALL, home: '/time', // SHEET-01 (Alex, 2026-11-28): the page is the table — the journal's read and its two tables leave the citation (mounted nowhere; the journal is still written on the home page's day card); the summary's hours become the TOTAL row's two sums, over any filter; the minutes cells' cite follows its line; the customer line names no journal answer. LIVE stands: the four beats stand — decide is the journal's PUT from the day card. And "+ expense" is the sheet's blank row: its cite follows ExpenseRow (:87 → :78), the section's two follow their lines (:368 → :371, :407 → :410). SHEET-02 (Alex, 2026-11-29 — "not sure that mins logged, mins planned is honestly needed"): the minutes leave the sheet — PLANNED MIN · LOGGED MIN, their two cells and the TOTAL row's two sums — so the record beat's three minutes cites leave the citation (ledger.ts:1645 LEDGER_HEAD_WORDS, with the two reads of ledgerAnswer.ts :42 and :43 it named; LedgerSection.tsx:379 the two cells; :440 the TOTAL row's two sums), and the customer line names no minutes — "how long it took against its plan, and where the hours went over any period" until then. The row still holds both minutes fields (END TIME is worked out from the planned; the record form writes the logged). LIVE stands: the four beats stand.
    ownTable: 'operations_stop_records', ownTableRoute: 'src/app/api/operations/stops/route.ts:177 (operations_stop_records.create — the record at a stop; its journals are operations_day_journals, journal/route.ts:96)',
    // LINK-LAW-01 (2026-10-28): ledger.ts and LedgerSection.tsx grew (the reversed count) — :811 → :827, :828 → :844, :262 → :263, :314 → :315, :355 → :358; what each cites unchanged. READS-01b (Alex, 2026-11-07): the ledger route's body is src/lib/operations/ledgerAnswer.ts taskLedgerAnswerOf and RECORD_PLAN moved with it (SUPERSEDE-00 decision 9) — route.ts:77 → ledgerAnswer.ts:43 (the line's duration), route.ts:76 → ledgerAnswer.ts:42 (the routine's window); what each cites unchanged; written on this line so no line Landing.tsx cites in this file moves. REGISTRY-TRUTH-01 (2026-11-10): the journal route's PUT re-cited — :51 → :61; what it cites unchanged. TIMESHEET-01 (Alex, 2026-11-24): ledger.ts and LedgerSection.tsx grew (the sheet's rows; START, END and WENT) — ledger.ts :829 → :1095 (LEDGER_HEAD_WORDS), :846 → :1112 (SUMMARY_HEAD_WORDS); LedgerSection.tsx :263 → :287 (the two cells), :358 → :382 (the summary's hours), :315 → :339 (their coverage); what each cites unchanged. ledgerReads.ts:27 and ledgerAnswer.ts:42, :43 did not move. TIMESHEET-03 (Alex, 2026-11-24): ledger.ts and LedgerSection.tsx grew again (the pills' tones and the accounts' places; the tint and its legend) — ledger.ts :1095 → :1210 (LEDGER_HEAD_WORDS), :1112 → :1227 (SUMMARY_HEAD_WORDS); LedgerSection.tsx :287 → :324 (the two cells), :382 → :421 (the summary's hours), :339 → :378 (their coverage); what each cites unchanged. ledgerReads.ts:27 and ledgerAnswer.ts:42, :43 did not move this time either. TIMESHEET-02 (Alex, 2026-11-24): the record on the row — ledger.ts and LedgerSection.tsx grew (which rows take a record and what each row's form is given; the rule the form saves by; the chip and the row beneath) and ledgerReads.ts gained a line (the answer's `recording`, beside its `tones`): ledger.ts :1210 → :1342 (LEDGER_HEAD_WORDS), :1227 → :1359 (SUMMARY_HEAD_WORDS); LedgerSection.tsx :324 → :368 (the two cells), :421 → :475 (the summary's hours), :378 → :432 (their coverage); ledgerReads.ts :27 → :28 (the one read); what each cites unchanged. ledgerAnswer.ts:42, :43, stops/stopWrites.ts:39 and ledger/ExpenseForm.tsx:87 did not move. The commit beat names the sheet's door beside the card's — ledger/RecordForm.tsx:126, the row's form saving through the one writer. TIMESHEET-04b (Alex, 2026-11-27): ledger.ts grew (the sheet's two columns — INSTAGRAM TAG and NOTES — a plan row's planned items, and the record form's NOTES) — ledger.ts :1342 → :1426 (LEDGER_HEAD_WORDS), :1359 → :1443 (SUMMARY_HEAD_WORDS); what each cites unchanged. LedgerSection.tsx:368, :475 and :432, ledgerReads.ts:28, ledgerAnswer.ts:42, :43, stops/stopWrites.ts:39, ledger/RecordForm.tsx:126, ledger/ExpenseForm.tsx:87 and stops/route.ts:177 did not move. COALEVELS-01 (Alex, 2026-11-27): ledger.ts grew (a row's Location and its account's levels, the sheet's twenty-five columns in his sheet's words, the ten groups, the Location box, the grid's class) — ledger.ts :1426 → :1518 (LEDGER_HEAD_WORDS), :1443 → :1535 (SUMMARY_HEAD_WORDS); what each cites unchanged. LedgerSection.tsx:368, :475 and :432, ledgerReads.ts:28, ledgerAnswer.ts:42, :43, stops/stopWrites.ts:39, ledger/RecordForm.tsx:126, ledger/ExpenseForm.tsx:87 and stops/route.ts:177 did not move. PASTE-03 (Alex, 2026-11-28): ledger.ts grew (a stop may have no budget — the occurrences that carry no money beside the Budget's lines, and the one read of a line's cents) — ledger.ts :1518 → :1561 (LEDGER_HEAD_WORDS), :1535 → :1578 (SUMMARY_HEAD_WORDS); what each cites unchanged. LedgerSection.tsx:368, :475 and :432, ledgerReads.ts:28, ledgerAnswer.ts:42, :43, stops/stopWrites.ts:39, ledger/RecordForm.tsx:126, ledger/ExpenseForm.tsx:87 and stops/route.ts:177 did not move. EDIT-01 (Alex, 2026-11-28): ledger.ts grew (each row's plan in the answer — the `once` input, the `editing` entry and its two sentences, the one read of every line's key) — ledger.ts :1561 → :1620 (LEDGER_HEAD_WORDS); what it cites unchanged. ledgerReads.ts:28, ledgerAnswer.ts:42, :43, stops/stopWrites.ts:39, ledger/RecordForm.tsx:126, ledger/ExpenseForm.tsx:78, LedgerSection.tsx:371 and :410 and stops/route.ts:177 did not move. EDIT-01 (Alex, 2026-11-28) (PART 2): LedgerSection.tsx grew (a cell opens as its box — the section reads `editing` and calls its frame, and an open cell's line stands beneath its row) — LedgerSection.tsx :371 → :379 (the two cells), :410 → :430 (the TOTAL row's two sums); what each cites unchanged. ledger/ExpenseForm.tsx:78 did not move (the boxes' classes left it for ColumnBox.tsx; three lines of dated comment keep its count). EDIT-01 (Alex, 2026-11-28) (PART 4): every row's ✕ asks its question on a line beneath the row — LedgerSection.tsx :430 → :440 (the TOTAL row's two sums); what it cites unchanged. LedgerSection.tsx:379 did not move (the ✕ stands in the DAY cell, edited in place). EDIT-02 (Alex, 2026-11-28): every row's entry carries its day's trip and its plan's own clock, and the rule's input each routine's clock — ledger.ts :1620 → :1645 (LEDGER_HEAD_WORDS); what it cites unchanged. LedgerSection.tsx:379 and :440 did not move (the five cells that joined were edited in place; the frame grew below the section), nor ledger/ExpenseForm.tsx:78, ledgerReads.ts:28, ledgerAnswer.ts:42 and :43.
    links: [],
    citation: 'discover: src/components/workbench/operations/ledger/ledgerReads.ts:28 (GET /api/operations/ledger?from=&to= — the task ledger\'s one read) · decide: src/app/api/operations/journal/route.ts:61 (PUT — the day\'s goals, blocker and plan, written by the day card: Time\'s component, shown on the home page, /home — HOME-03; the dashboard until then, HOME-01) · commit: src/app/api/operations/stops/route.ts (POST — the record at a stop, through stops/stopWrites.ts:39, from the card and from the time sheet\'s row, ledger/RecordForm.tsx:126) · record: src/components/workbench/operations/ledger/LedgerSection.tsx (every stop recorded, by date, city, COA and vendor; "+ expense" through ledger/ExpenseForm.tsx:78 — the sheet\'s blank row, ExpenseRow; SHEET-01, 2026-11-28: was :87)',
    note: 'HOME-03 (2026-10-27): the day itself is entered on the day card — Time\'s component, shown on the home page, /home, between the answers and the sheet (HOME-01, 2026-10-24, had it on the cockpit\'s Runway panel, /runway); /time is the tables. TIME-02 (2026-10-19): the content pipeline retired — its components and routes deleted; its five tables kept, untouched, until TABLES-01.',
    customer: 'You can see every stop you logged, day by day — what each cost — filter and export them; the day itself is entered on the home dashboard.',
  },
  // ── MONEY IN ──
  CRM: {
    slug: 'crm', status: 'PARTIAL', beats: some({ discover: true, decide: true, commit: true, record: true }), home: '/crm', // CRM-01a census (Alex, 2026-11-07): NOT_BUILT → PARTIAL — the three tables read · CRM-01b (Alex, 2026-11-07): four beats — a stage and a next step on the row, a contact by hand — and PARTIAL stays: four beats never imply LIVE (TRUTH-01); the why says what is not done · CRM-02 (Alex, 2026-11-07): every account's own intake form at its own link and as an embed, its submissions frozen as they came in — PARTIAL stays (CLOSED 6: four beats never imply LIVE; LIVE is a dated census after a customer's own form runs on production); re-cited by number, what each cites unchanged: discover :28 → :35 (the GET's header grew), decide :259 → :277 and record :289 → :308 (the block, the fourth table and its remount key sit above them), commit :55 → :58 and :123 → :133 (the PATCH's form branch), ownTableRoute :111 → :121 · and the users model's two new relation lines (crm_forms, crm_form_submissions) moved every schema line below :872 by two — this file's schema citations re-cited, what each names unchanged: :314 1936 → 1938, :317 1938 → 1940, :326 4263-4267 → 4265-4269, :332 4261-4265 → 4263-4267, :336 4256 → 4258, :510 2800 → 2802, :511 2777 → 2779, :513 2802 → 2804, :547 3390 → 3392, :549 3392 → 3394 · REGISTRY-TRUTH-01 (2026-11-10): five of those ten landed two short — :314, :332, :510, :511 and :547 held TRAVEL-02b-fix's numbers, which TRAVEL-02c had already moved once — and are re-cited where each thing stands: 1940, 4265-4269, 2804, 2781, 3394
    ownTable: 'crm_contacts', ownTableRoute: 'src/app/api/crm/contacts/route.ts:121 (crm_contacts.create — the row a PATCH makes on the first touch, the row a POST adds by hand)', // CRM-01b (Alex, 2026-11-07): the working table CRM-01a authored, written by its own route now · CRM-02 (2026-11-07): :111 → :121 — the PATCH grew a 'form:' branch above the create; what it cites unchanged
    citation: 'discover: src/app/api/crm/route.ts:35 (GET /api/crm — the caller first, then whose rows: the platform owner (isAdminUser) reads every proposals row and every users row but their own, anyone else only their own crm_contacts rows; CRM-02: every reader their own intake form and its submissions) → src/lib/crm/crm.ts proposalRowsOf · signupRowsOf · contactsOf · decide: src/components/crm/CrmSection.tsx:277 (the Stage select and the Next step input on the Contacts row → PATCH /api/crm/contacts) · commit: src/app/api/crm/contacts/route.ts:58 (PATCH — the caller first, then whose row: a proposal or signup key is the platform owner\'s alone, a manual key WHERE user_id = the caller\'s, a form key the caller\'s own submission (CRM-02); crm_contacts.update or .create on the partial unique key in one $transaction, last_touch_at the server\'s now) · :133 (POST — a contact typed by hand, crm_contacts.create with user_id = the caller\'s) · the form: src/app/api/crm/form/route.ts:46 (PUT — the caller first; crm_forms.update WHERE { id, user_id } or .create with user_id; the slug global, the questions re-keyed by the server) · src/app/api/f/[slug]/route.ts:37 (POST — public BY RULING: honeypot → rate limit → the form by slug → the one insert, user_id the form owner\'s) · record: src/components/crm/CrmSection.tsx:308 (the four tables — contacts, form submissions, proposals, signups — over src/lib/crm/crm.ts contactsTable · proposalsTable · signupsTable and src/lib/crm/forms.ts submissionsTable, through the shared DataTable; the table re-reads after every write) · the requests of the guest home page, for the platform owner alone (SERVICE-PAY-02, 2026-12-29): src/app/api/crm/orders/route.ts:89 (POST — the owner first, then one act on one order, through src/lib/orders/orderFlow.ts, the one file that writes an order from there on) and src/components/crm/CrmRequests.tsx:182 (the block over the tables: how each one stands, and what can be pressed) · /owner is the accounts console — its proposals panel and the two /api/owner/proposals routes retired into the CRM (CRM-01b)',
    why: 'the people you sell to: every proposal from the platform\'s form and every signup for the owner; anyone added by hand and every submission of their own intake form, at its own link or embedded, for every account; a stage and a next step on the row; for the owner, a request from the home page is approved, priced or declined on its card, and nothing else is sent from here; per-account stages and fields are not built (CRM-03)', customer: 'The people you sell to, in flat tables. Your own intake form — at your own link, or embedded on your site — fills it; set each one\'s stage and next step; add someone by hand.', // CRM-02 (Alex, 2026-11-07): the why and the customer sentence rewritten (BUILD 14); CRM-01b's stood until then · SERVICE-PAY-02 (Alex, design canvas, 2026-12-29): nothing is sent from here goes false for the owner, and the why says what is
  },
  Contracts: {
    slug: 'contracts', status: 'NOT_BUILT', beats: NONE, home: null, citation: 'TOOL CENSUS row 5 — no page, route, or model',
    ownTable: null,
    customer: 'There is nowhere yet to keep a signed contract or what you agreed to in it.',
  },
  Invoicing: {
    slug: 'invoicing', status: 'NOT_BUILT', beats: NONE, home: null, citation: 'TOOL CENSUS row 6 — no invoice model, no A/R route',
    ownTable: null,
    customer: 'You cannot send an invoice or see who has not paid yet.',
  },
  // TRAVEL-02b-fix (2026-11-03, ruling D): re-cited — commission_ledger is the model at schema:1967 (COALEVELS-01 (2026-11-27): the schema grew above it — the model chart_of_sub_accounts after chart_of_accounts, a relation line in users, the routine's location_class: it was :1940); :1399 was
  // dining_destinations.coworkingCount. TRAVEL-02c (2026-11-03): users' living_baselines back-relation moved it — :1936 → :1938. REGISTRY-TRUTH-01 (2026-11-10): the model is at :1940 since CRM-02 — its re-cite of the line above landed on :1938, two short; re-cited.
  Payments: {
    slug: 'payments', status: 'NOT_BUILT', beats: NONE, home: null, citation: 'TOOL CENSUS row 7 — Stripe routes are the product\'s own billing; commission_ledger (schema:1967) is a Travel byproduct',
    customer: 'Money arriving is not yet matched to the invoice that earned it.',
  },
  // ── MONEY OUT ──
  // BILLPAY-01 (Alex, 2026-10-28, ruling E): BILL PAY IS PARTIAL. /bill-pay lists every bill — an all-day routine's costed
  // line (or stepless routine) that names an every-occurrence vendor — on each due day of a month, with what was linked to
  // pay it (LINK-LAW-01's match: reversed postings left out) and the account it was paid from, and marks it paid, due today,
  // upcoming or overdue in the routine's own zone. The payment is linked by hand through the existing picker. It pays
  // nothing and schedules nothing; the account a bill will be paid from is known only after payment (PAY-ACCOUNT-01) and no
  // bill is accrued (ACCRUAL-01). The vendor directory's own bill columns are still written by nothing (re-cited: schema:4304-4308). SHEET-03 (2026-11-29): the routine's covers_from and covers_to moved them by four — :4300-4304 → :4304-4308, the directory :4293 → :4297. ROW-01 (2026-11-29): the routine's removed_days moved them by four — :4296-4300 → :4300-4304, the directory :4289 → :4293. COALEVELS-01 (2026-11-27): the schema grew above it — the model chart_of_sub_accounts after chart_of_accounts, a relation line in users, the routine's location_class: the five bill columns were :4265-4269, and the directory's model, cited in the row below, :4258.
  // DOCUMENTS-01 (2026-10-28): source_documents' back-relations on accounts, journal_entries and users moved the vendor
  // directory three lines down — :4229 → :4232.
  // DOCUMENTS-02 (2026-10-30): bank_reconciliations' supersession (its doc comment, superseded_by and the two
  // relations, the @@unique gone) moved the vendor directory fourteen lines down — :4232 → :4246.
  // TRAVEL-02b-fix (2026-11-03, ruling D): the bill columns re-cited — amount_usd … last_paid_amount_usd sit at
  // schema:4300-4304; :4233 was operations_issue_log_entries.linked_project_id. TRAVEL-02c (2026-11-03): users' living_baselines back-relation moved them — :4261-4265 → :4263-4267, the directory :4254 → :4256. REGISTRY-TRUTH-01 (2026-11-10): the columns are at :4265-4269 since CRM-02 — its re-cite of the note's first number landed on :4263-4267, two short; re-cited.
  'Bill Pay': {
    slug: 'bill-pay', status: 'PARTIAL', beats: some({ discover: true, record: true }), home: '/bill-pay',
    ownTable: null, // its own route, /api/bill-pay, only reads; "link payment" writes planned_item_links through the SHARED link route (POST /api/calendar/links — Time's ledger, Calendar's event panel and Travel's bookings call it too); operations_vendor_directory is written by /api/operations/vendor-directory, which Bill Pay's page never calls
    citation: 'discover: src/app/api/bill-pay/route.ts:37 (GET /api/bill-pay?from=&to= — the window by ledger.ts spanInput; the routines with their role through routineBudgetInputs.ts loadRoutineBudgetInputs, the plan vendors through reportReads.ts readPlanVendors, ONE planned_item_links read with postingAmount.ts BILL_POSTING_SELECT) → src/lib/operations/billPay.ts:170 billPayOf (days.ts buildRoutineBudgetLines, ledger.ts matchOf, linkOccurrence.ts occurrenceCheck) → src/components/workbench/operations/billpay/BillPaySection.tsx (/bill-pay) · record: BillPaySection.tsx:78 ("link payment" on an unpaid row) → :86 the existing ledger/LinkPicker.tsx → POST /api/calendar/links · TOOL CENSUS row 8 — operations_vendor_directory (schema:4297): its GET lists vendors (vendor-directory/route.ts:20) and, since VENDOR-01, its POST creates one (:67) — never updates or deletes one; its bill columns (amount_usd, billing_rrule, next_due_date, last_paid_date, last_paid_amount_usd) are written by nothing',
    why: 'every bill and its due days, paid or overdue, from the postings you linked; nothing is paid from here, and the paying account is known only after payment',
    customer: 'See every bill on each day it falls due, with what you linked to pay it and the account it came from, marked paid, due today or overdue; payments are made outside the app.',
  },
  Payroll: {
    slug: 'payroll', status: 'NOT_BUILT', beats: NONE, home: null, citation: 'TOOL CENSUS row 9 — no page, route, or model',
    ownTable: null,
    customer: 'You cannot run payroll here yet, or see the taxes that come with it.',
  },
  // EXPENSES-01 (Alex, 2026-10-25): EXPENSES IS A LIVE TAB. ROUTINE EXPENSES
  // (SectionF_RoutineExpenses — WORK-01d's third table on /tasks, one row per
  // routine line: when it is in force, what kind, the account coarse to fine,
  // who is paid, the schedule, the money, the state, the identifier) is
  // Expenses' page, /expenses, and its one mount; /tasks is THE WORK and
  // PROJECTS. The row is re-derived from what the page DOES, by this file's own
  // standard (the Calendar row above):
  //   · discover — the two reads beside each other, the routines GET and the
  //     routines' month GET (SectionF :120-121), each cookie-gated and
  //     user-scoped before it reads (routines/route.ts:102-110,
  //     month/route.ts:42-47).
  //   · decide — NOT claimed by EXPENSES-01: nothing persisted a draft (the
  //     Calendar row's standard). EXPENSES-02 (Alex, 2026-10-26, ruling A):
  //     CLAIMED — the vendor is DECIDED on the row. The VENDOR cell's "vendor"
  //     control opens the book's directory under the row
  //     (routines/RoutineVendorPanel.tsx) and picking writes the every-occurrence
  //     grain through the existing route and rule: POST /api/operations/
  //     plan-vendors { kind: routine_line | routine, id, instant: null, vendorId }
  //     (budget/VendorBox.tsx setVendor → plan-vendors/route.ts:78; planVendor.ts
  //     readPlanAddress decides the address, grainAllows the grain, the
  //     migration's trigger holds it — GRAIN_TAG). "clear" is the route's DELETE
  //     (:223) at the same address; "+ add" is the directory's POST
  //     (vendor-directory/route.ts:67). A line at the occurrence grain gets no
  //     picker — the refusal by name, nothing written (work.ts
  //     routineVendorControlOf, by the month line's grain).
  //   · commit — "+ routine" POSTs the routine (RoutineCreateForm.tsx:142 →
  //     routines/route.ts:145); a row's "edit" PATCHes it (RoutineEditForm.tsx:189
  //     → routines/[id]/route.ts:188); deactivate / reactivate PATCHes is_active
  //     (SectionF :256); delete DELETEs it (SectionF :280 → [id]/route.ts:581 — LINK-LAW-01, 2026-10-28: refused
  //     409 by name while the routine or its lines hold links; the PATCH :152 → :159, the DELETE :574 → :581).
  //   · record — KEPT by TRUTH-CAL's standard ("the row is read back, badged and
  //     counted"): the month GET reads back every stop record placed in the
  //     line's month and every posting linked to its occurrences
  //     (month/route.ts:60-68 → routineMonth.ts actual_cents, match_cents), and
  //     the table prints them per line as ACTUAL, MATCH and VARIANCE against the
  //     budget. The record itself is made elsewhere — the stop on the day card
  //     ("✓ done now", stops/StopForm.tsx), the posting's link in Books.
  // EXPENSES-01: three beats — discover · commit · record — PARTIAL, at /expenses,
  // with a `why` saying no receipt was matched to its charge from this page.
  // EXPENSES-02 (Alex, 2026-10-26, ruling C): FOUR BEATS and LIVE — the tool does
  // the job the sheet names, for a customer, on production: every recurring
  // expense planned with its amount, account, cadence and VENDOR, and this
  // month's budget, actuals and matches read back per line. The `why` is gone
  // with the status (the law holds a `why` to a PARTIAL row), and its receipts
  // clause with it: RECEIPTS ARE THE DOCUMENTS JOB — ruled in chat 2026-10-26 —
  // not Expenses', so the customer line says no "not yet". Until EXPENSES-01 the
  // row was NOT_BUILT: "no expenses tool: the trip cost split that was Travel's
  // was deleted with the legacy trip planner (LEGACY-DEL-01)" — still true of
  // trip_expenses (nothing writes it: the trip delete clears a trip's rows,
  // src/app/api/trips/[id]/route.ts:141, and the export reads them,
  // src/app/api/export/route.ts:154); it is simply not what Expenses is now.
  Expenses: {
    slug: 'expenses', status: 'LIVE', beats: ALL, home: '/expenses',
    // LINK-LAW-01 (2026-10-28): the routine route grew (the DELETE's held-links refusal) — :152 → :159 (PATCH), :574 → :581 (DELETE). REGISTRY-TRUTH-01 (2026-11-10): SectionF_RoutineExpenses.tsx grew with EXPENSES-02 and was never re-cited — the two reads :106, :107 → :120, :121, the is_active PATCH :236 → :256, the DELETE :260 → :280 (in the citation and in the note above the row); the trip delete's trip_expenses.deleteMany :135 → :141; what each cites unchanged. TIMESHEET-04a (Alex, 2026-11-27): the plan-vendors route grew (its POST reads a plan's planned items) — :209 → :223 (DELETE); what it cites is unchanged; :78 (POST) and vendor-directory/route.ts:67 (POST) did not move. COALEVELS-01 (2026-11-27): the routine route grew again (the read of a stop's Location, after the place) — :581 → :589 (DELETE); what it cites unchanged. routines/[id]/route.ts:159 (PATCH) and routines/route.ts:145 (POST) did not move. EDIT-02 (Alex, 2026-11-28): the routine route grew again (a one-off's date moves its rows — HARD GATE 1, in the PATCH's rekey) — :589 → :594 (DELETE); what it cites unchanged. routines/[id]/route.ts:159 (PATCH) did not move. EDIT-03 (Alex, 2026-11-29): the routine route grew again (ENTITY moves a routine to another book — HARD GATE 2: the header's paragraph and the PATCH's book move) — :159 → :173 (PATCH), :594 → :705 (DELETE); what each cites unchanged. EDIT-04 (Alex, 2026-11-29): the routine route grew again (the book move takes the account picked in the new book — the header's paragraph and the move's account) — :173 → :180 (PATCH), :705 → :722 (DELETE); what each cites unchanged. ROW-01 (Alex, 2026-11-29): and again (a day of a repeating plan removed alone — the header's paragraph and the remove's path) — :180 → :188 (PATCH), :722 → :789 (DELETE); what each cites unchanged. SHEET-02 (Alex, 2026-11-29): the route shrank (a one-off may end on a later day — HARD GATE 1: its refusal left the PATCH) — :789 → :786 (DELETE); the PATCH :188 and the POST :145 did not move; what each cites unchanged. SHEET-03 (Alex, 2026-11-29): the route grew (a booking's days — HARD GATE 2: the PATCH reads covers_from and covers_to, and a covered one-off may not repeat) — :786 → :809 (DELETE); the PATCH :188 and the POST :145 did not move; what each cites unchanged. ROW-02 (Alex, 2026-11-30): the route grew (a day of a repeating plan split off — this day only, or this day and every day after — HARD GATES 1 and 2: the PATCH's split, between the remove and the book move) — :809 → :945 (DELETE); the PATCH :188 and the POST :145 did not move; what each cites unchanged.
    links: [],
    citation: 'EXPENSES-01 (2026-10-25): src/app/expenses/page.tsx mounts ROUTINE EXPENSES alone · EXPENSES-02 (2026-10-26) decide: the VENDOR cell\'s control (SectionF_RoutineExpenses.tsx VENDOR_CONTROL_WORDS) opens routines/RoutineVendorPanel.tsx — setVendor (budget/VendorBox.tsx) → POST src/app/api/operations/plan-vendors/route.ts:78 at instant null (work.ts routineVendorAddressOf), planVendor.ts readPlanAddress / grainAllows; clear → route.ts:223 (DELETE); add → vendor-directory/route.ts:67 (POST) · discover: src/components/workbench/operations/SectionF_RoutineExpenses.tsx:120 (GET /api/operations/routines) · :121 (GET /api/operations/routines/month?as_of=) · commit: routines/RoutineCreateForm.tsx:142 → src/app/api/operations/routines/route.ts:145 (POST) · routines/RoutineEditForm.tsx:189 and SectionF_RoutineExpenses.tsx:256 → routines/[id]/route.ts:188 (PATCH) · SectionF_RoutineExpenses.tsx:280 → routines/[id]/route.ts:945 (DELETE) · record: src/app/api/operations/routines/month/route.ts:60-68 → src/lib/operations/routineMonth.ts (actual_cents, match_cents), read back per line as ACTUAL · MATCH · VARIANCE — the stop itself is made on the day card (stops/StopForm.tsx) and the posting linked in Books; receipts are the Documents job, not this row\'s (ruled 2026-10-26)',
    // EXPENSES-02 (Alex, 2026-10-26, ruling C): the customer line, verbatim — no "not yet": receipts are Documents' job, not this tool's.
    customer: "You can plan every recurring expense — its amount, account, cadence and vendor — and see this month's budget, what you logged at each stop and what Books matched, line by line.",
  },
  Travel: {
    slug: 'travel', status: 'LIVE', beats: ALL, home: '/travel', cockpitKey: 'travel',
    // TRIPS-01 (2026-09-29): no sub-link. The Travel tab IS the one Trips tab; the
    // legacy planner's pages under /budgets/trips are redirects to it, and no rail
    // row, button or link leads into them. registryLaw holds Travel to this: ever.
    links: [],
    citation: 'src/app/api/travel/liteapi/flights/search/route.ts:22 · travel/liteapi/prebook/route.ts:41 · travel/liteapi/book/route.ts:173 · :271, :305', // REGISTRY-TRUTH-01 (2026-11-10): re-cited, what each names unchanged — the search POST :23 → :22, prebookRate :40 → :41, bookRate :134 → :173, reservations.create :169 → :271, commission_ledger.create :193 → :305
  },
  Mileage: {
    slug: 'mileage', status: 'NOT_BUILT', beats: NONE, home: null, citation: 'TOOL CENSUS row 12 — no miles or odometer column in prisma/schema.prisma',
    ownTable: null,
    customer: 'Miles driven are not tracked yet, or priced for the return.',
  },
  Budget: {
    slug: 'budget', status: 'PARTIAL', beats: some({ discover: true }), home: '/budget',
    // DATAFLOW-01d (Alex, 2026-11-03): the beats are what the page does — one, discover. /budget
    // reads Books', Tasks' and the vendors' tables (src/app/api/budget/report/route.ts:101-118 — SUPERSEDE-01b, 2026-11-08: was :90-103:
    // ledger_entries, chart_of_accounts and transactions; operations_routines and
    // operations_project_tasks; planned_item_vendors — reportReads.ts:50, :78, :86, :100,
    // routineBudgetInputs.ts:105 — SUPERSEDE-01a, 2026-11-07: :101 → :105, the select grew by two lines, the loaded type and the mapper by one each) and writes none: both budget routes export GET alone
    // (route.ts:72, cell/route.ts:53 — SUPERSEDE-01b, 2026-11-08: were :61, :46). It was ALL. PARTIAL, the why, home and links stand.
    ownTable: null, // its page calls GET /api/budget/report and GET /api/budget/report/cell — both read; budgets is written only by /api/budgets, which no page calls
    // TAB13-02b (ruled 2026-09-27): /budget is the budget report — plan vs actual by
    // book and account (src/app/api/budget/report/route.ts, src/components/budget/
    // BudgetReport.tsx). The plan comes from routines and tasks; travel budgets and
    // any income budget are not connected yet, so the job is not done: PARTIAL.
    why: 'plan vs actual for routines and tasks on /budget; travel and income budgets not connected yet',
    // ROOM-01: the six category sub-links are gone — not six doors in the rail.
    // TAB13-02b: their URLs redirect to /budget, which is the report now; Shopping
    // stays a room of its own.
    // BUDGET-02 (Alex, ruling H, 2026-10-20): Budget is ONE page — no sub-rows. The
    // agenda, Shopping and the itinerary budget builder (/agenda, /agenda/new,
    // /agenda/[id], /shopping, /hub/itinerary) are dated redirects to /budget, and the
    // Runway sub-row is gone: /runway stays reachable as a cockpit path under the
    // listed /[tab] route. Their components, routes and tables stay, listed for CLEAN.
    links: [{ label: 'Runway', href: '/runway' }], // HOME-CLEAR-01 (Alex, 2026-12-10): the Runway sub-row is back — the cockpit's Runway panel (COCKPIT_PRIMARY_TOOL calendar → Budget), in the cockpit's own label (ModuleLauncher.tsx TABS), the Bookkeeping idiom; the "How long can I last?" card on /home was the panel's door until the answers left the page, and every answer's home keeps a door (no sub-rows under BUDGET-02's ruling H until then)
    // TAB13-03 (2026-09-29): re-cited on what is on main — the screen's lines moved, a
    // book's own totals and the view helper joined, and the /api/home routes no screen
    // mounts are no longer cited (the row claims only what a customer reaches).
    // TAB13-03b (2026-09-29): re-cited — a book is its itemized table (its totals stay
    // in the model, off the screen), and the strip is replaced by the missing-money notice.
    // TAB13-04 (2026-09-29): re-cited — the day plan and its vendors (the route reads the
    // plan vendors; planLines.ts builds the lines; the vendor box writes a vendor, never a
    // figure — DATAFLOW-01d (2026-11-03): that box mounts on the day card,
    // src/components/workbench/operations/day/DayCard.tsx:1244 — SUPERSEDE-01b, 2026-11-08: was :1228 — not on /budget's GET-only drill).
    // BUDGET-02 (2026-10-20): re-cited — one page: the year, three tables of every P&L account × month, each figure
    // drilling to its plan or ledger lines through the cell route; both routes read the books through the one loader.
    // The day plan, its vendor box and the notice left /budget; the box stays (VendorBox.tsx). DATAFLOW-01e (2026-11-03):
    // every file that mounts it, by grep — src/components/workbench/operations/stops/StopVendor.tsx:32, the only one. SUPERSEDE-01b (Alex, 2026-11-08, ruling H): every number below re-cited to the line that holds what its words name — reportInputs.ts :450/:579/:698 stale since BUDGET-02, planLines.ts :222, reportView.ts :44/:74/:113/:124 and BudgetReport.tsx :387/:313/:246/:114 stale on main; the two routes and report.ts moved by this PR. SUPERSEDE-01c (2026-11-08, ruling F): reportInputs.ts :580/:739/:864 → :607/:775/:900 (RoutineRow's role and the one role rule's import above them). PASTE-03 (Alex, 2026-11-28): planLines.ts :281 → :283 (the day plan's input names the occurrences that carry no money, two lines above it); what it cites unchanged. reportInputs.ts :607, :775 and :900 did not move. SHEET-03 (Alex, 2026-11-29): reportInputs.ts :607/:775/:900 → :620/:788/:913 (a booking's days above them: the read's error code, RoutineRow's pair and the one rule that reads it), then (PART 3, HARD GATE 3) :788/:913 → :792/:917 (a booking counts on its days — the builder's call inside reportInputOf, which did not move); what each cites unchanged.
    citation: 'src/app/api/budget/report/route.ts:72-84 (the gate) · :101-118 (the reads, through the one loader) · src/app/api/budget/report/cell/route.ts:53-65 (the drill\'s gate) · :74-75 (a book not yours: a defensive 404) · :84-96 (the book\'s reads, the lines) · src/lib/budget/reportReads.ts:49 (the one actuals query, reversal pairs and closing entries left out by name) · src/lib/budget/reportInputs.ts:620 (the rows → the model\'s input, once) · :792 (the drill\'s query) · :917 (the lines behind a figure) · src/lib/budget/report.ts:760 (every active P&L account a row, Jan … Dec then YTD, Business · Personal · Trading) · :843 (the drill: the same selection as every cell) · :517 (which budget a cell prints) · src/lib/budget/planLines.ts:283 (a plan line\'s words and vendor, over explicit days) · src/lib/budget/reportView.ts:53 (?year=) · :83 (the tables\' labels) · :162 (the panel\'s sum against the cell) · :173 (open in Books) · src/components/budget/BudgetReport.tsx:472 (‹ year ›) · :334 (a table) · :267 (an account\'s Budget · Actual · Variance, "no budget") · :132 (the panel) · src/app/budget/page.tsx:32',
    note: 'TAB13-02b: /budget renders the read-only budget report; the six category URLs redirect to it, and BudgetingPage (with its draft form) is mounted nowhere. BUDGET-02: Budget is one page — ‹ year › and three tables (Business · Personal · Trading, by entity type), every active revenue and expense account × Jan … Dec and YTD, Budget · Actual · Variance; a book with no plan line prints "no budget"; a Budget figure opens its plan lines (routine → /tasks, task → /tasks?project=), an Actual figure its ledger lines with "open in Books"; each panel prints its sum and whether it matches the cell. No sub-rows: the agenda, Shopping and the itinerary builder redirect to /budget.',
    customer: "You can compare the spending and income you planned in your routines with what your books show you actually spent and earned, by book and account; a task's cost is counted only after the task has a start and end time on your calendar, which you cannot set yet, and travel budgets are not connected yet.",
  },
  // ── WHAT YOU OWN ──
  // ACCOUNTS-01b: Banking's home is its OWN screen. Until ACCOUNTS-01 the tool had
  // no room of its own, so the registry pointed it at Books' Source Accounts phase
  // and carried /accounts as a "legacy page" link. /accounts is now step 1's screen
  // and shows these accounts, so the home IS /accounts and the link is gone (a tool
  // does not link to itself). No cockpitKey: Banking is no longer a cockpit section.
  Banking: {
    slug: 'banking', status: 'PARTIAL', beats: some({ discover: true }), home: '/accounts',
    citation: 'src/components/accounts/AccountsClient.tsx:137 (connect) · :146 (sync) · :222 (reconnect), through src/components/bank/useBankConnection.ts:84 · :105 · :124 · :166 · src/app/api/accounts/route.ts:7; no transfer route exists', // REGISTRY-TRUTH-01 (2026-11-10): re-cited, what each names unchanged — connect :118 → :137, sync :127 → :146, reconnect :201 → :220 · SYNC-01 (2026-11-11): the hook re-cited, what each names unchanged — the link token :83 → :84, the sync :101 → :105 (it posts through src/lib/plaid/oneWriter.ts now and follows the run to its end), the exchange :122 → :124, the reconnect's link token :164 → :166; the screen's reconnect :220 → :222 (two columns were added above it — Rows, Latest) and the accounts route's GET :6 → :7 (one import above it), what each names unchanged
    customer: 'You can connect your bank and card accounts and refresh their balances; no money is moved from here.',
  },
  'Fixed Assets': {
    slug: 'fixed-assets', status: 'NOT_BUILT', beats: NONE, home: null, citation: 'TOOL CENSUS row 15 — no depreciation or placed-in-service field',
    ownTable: null,
    customer: 'The things you own that lose value over time are not tracked yet.',
  },
  Retirement: {
    slug: 'retirement', status: 'NOT_BUILT', beats: NONE, home: null, citation: 'TOOL CENSUS row 16 — 1099-R intake at src/app/api/tax/calculate/route.ts:255 is Tax', // REGISTRY-TRUTH-01 (2026-11-10): re-cited — :250 → :255 (Form 1040 line 4a, the 1099-R figure); what it cites unchanged
    customer: 'Contribution limits, employer match and required withdrawals are not worked out yet; a retirement account is listed in its own group beside your other connected accounts, with its balance, when its institution reports it as one.',
  },
  // ACCOUNTS-01b: the home is /trading, the full room — it is the only surface that
  // CONNECTS a brokerage (src/app/trading/page.tsx:263 /api/tastytrade/connect) and it
  // carries chains, positions and the journal. The cockpit's Trade tab connects
  // nothing, so it was never this tool's home; the old "Standalone cockpit" link is
  // deleted because the standalone cockpit IS the home. SHELL-02 removed Trade
  // Log's "Grade · on the Trade tab" link too: /trade keeps its door as a listed
  // guest route (the cockpit paths, scripts/assert-tool-registry.ts GUEST_ROUTES). HOME-CLEAR-01 (Alex, 2026-12-10): and Brokerage links it — "Trade", the sub-row the rail draws when Brokerage is open — since the answer cards, its other door, left /home.
  Brokerage: {
    slug: 'brokerage', status: 'PARTIAL', beats: some({ discover: true, decide: true }), home: '/brokerage', links: [{ label: 'Trade', href: '/trade' }], // HOME-CLEAR-01 (Alex, 2026-12-10): the cockpit's trade panel (COCKPIT_PRIMARY_TOOL trade → Brokerage), in the cockpit's own label (ModuleLauncher.tsx TABS), the Bookkeeping idiom — the "How is my trading doing?" card on /home was its door until the answers left the page; on this line so no line cited below moves (pending02.test.ts reads :527)
    why: "runs on the founder's broker until per-user connections ship (TT-02)",
    citation: 'src/app/api/tastytrade/chains/route.ts:59 · scanner/route.ts:206 · src/app/api/trade-cards/route.ts:84 (status queued :104); no order is ever sent (ConvergenceIntelligence.tsx:786)', // REGISTRY-TRUTH-01 (2026-11-10): re-cited, what each names unchanged — chains :58 → :59, scanner :205 → :206, the card's create :72 → :84 and its status :92 → :104, the no-order note :840 → :786
    customer: 'You can set the filters for a market scan; the scan itself is not open to customers yet, no positions or balances are shown here, and you cannot connect your own broker here yet.',
  },
  // SHELL-02: the "Grade · on the Trade tab" sub-link is gone. The room is
  // /trading — the step's own screen — and a rail row pointing back into the
  // cockpit was the last of the old two-language navigation.
  // ACCOUNTS-01b: home /books → /trading. Trade Log sits in step 2 TRADING, whose
  // screen is /trading — a job's home may not be another step's screen (the steps
  // law). /trading is where the job is done for a customer: it posts the balanced
  // entry (src/app/trade-log/page.tsx:349 → api/trading/commit-to-ledger/route.ts:177 postJournal) and
  // saves the journal (src/app/trade-log/page.tsx:413 → /api/trading-journal). The Books pipeline
  // still READS investment transactions; that is Bookkeeping's row, not this one. REGISTRY-TRUTH-01 (2026-11-10): the two page citations above re-cited to the room this job has had since TRADE-SPLIT, /trade-log — src/app/trading/page.tsx:640 → src/app/trade-log/page.tsx:349, :733 → :413 — and the route's postJournal :168 → :177. "Done for a customer" above is ACCOUNTS-01b's reading, not today's: the why below says what is not done. And the Books pipeline does more than read investment transactions today: its Investments tab mounts the one screen that commits a synced leg (src/components/home/BooksPipeline.tsx:565 → src/components/dashboard/InvestmentsTab.tsx:48).
  'Trade Log': {
    slug: 'trade-log', status: 'PARTIAL', beats: some({ discover: true, commit: true, record: true }), home: '/trade-log',
    why: 'a customer can log an options trade by hand (TRADE-LOG-01), correct or delete it, keep a journal entry on it, and read it back with its realized P&L once it is closed; past that, posting it needs a Trading book and entity setup opens only personal and sole-proprietorship books, Form 8949 never reads a hand-entered trade, the one screen that commits a synced brokerage leg sends no book so a leg sent as an option trade needs that same Trading book to become a trade and a leg sent as a stock or crypto position is refused with or without one, and grading needs a trade card and the only screen that queues one is a scan only the owner can run — so the job is not done for a customer on production yet',
    citation: 'src/app/trade-log/page.tsx:349 → src/app/api/trading/commit-to-ledger/route.ts:177 · page.tsx:413 → /api/trading-journal · src/app/api/transactions/sync-complete/route.ts:245 → :275 · investment-transactions/commit-to-ledger/route.ts:108 → src/lib/position-tracker-service.ts:175, :314-318 · :611, :624; no persisted draft', // REGISTRY-TRUTH-01 (2026-11-10): re-cited, what each names unchanged — the page is src/app/trade-log/page.tsx since TRADE-SPLIT (was src/app/trading/page.tsx :640, :733), postJournal :168 → :177, the investments pull :185 → :235, its store :242 → :262 (runInvestmentsPage — the insert left the route: asked for at src/lib/arrivals/plaidInvestmentsPage.ts:215, written at src/lib/arrivals/prismaInvestmentsDomain.ts:211 and run at :253), the period guard :106 → :108, the open :170 → :175, the close :307-311 → :314-318, the journal entry :601 → :611 and its lines :619 → :624 (both handed to the posting port — the inserts left the file: src/lib/posting/postJournal.ts:134, :156) · SYNC-01 (2026-11-11): re-cited, what each names unchanged — the investments pull :235 → :245, its store :262 → :275 (the route binds Plaid and Prisma into the run of src/lib/plaid/syncRun.ts; the insert it asks for: plaidInvestmentsPage.ts:215 → :219)
    customer: 'You can enter an options trade by hand, correct or delete it, keep your own notes and a rating on it, and see what it made or lost once it is closed; it cannot be posted to your books and does not reach your tax forms, and fills from a synced brokerage feed cannot be turned into trades yet.',
  },
  // ── WHAT YOU OWE ──
  Debt: {
    slug: 'debt', status: 'NOT_BUILT', beats: NONE, home: null, citation: 'TOOL CENSUS row 19 — src/app/api/balance-sheet/route.ts:96 is a totals read of the books (the balance of each liability account through a day); no schedule, no lender', // WORTH-01 (Alex, 2026-12-20): re-cited — src/app/api/net-worth/route.ts:36, a totals read of Plaid-synced transactions, until then; that route left with its page
    customer: 'What you owe and when it comes due is not tracked yet.',
  },
  // TRAVEL-02b-fix (2026-11-03, ruling D): re-cited — sales_tax_nexus sits at schema:2831 (COALEVELS-01 (2026-11-27): the schema grew above it — the model chart_of_sub_accounts after chart_of_accounts, a relation line in users, the routine's location_class: it was :2804, and PracticeArea :2781), a value of the corpus enum
  // PracticeArea (schema:2808, read by regulatory_sources.practice_areas); :2201 was lot_adjustments.adjusted_cost_per_share. TRAVEL-02c (2026-11-03): users' living_baselines back-relation moved them — :2800 → :2802, :2777 → :2779. REGISTRY-TRUTH-01 (2026-11-10): they are at :2804 and :2781 since CRM-02 — its re-cite of the note's first numbers landed on :2802 and :2779, two short; re-cited.
  'Sales Tax': {
    slug: 'sales-tax', status: 'NOT_BUILT', beats: NONE, home: null, citation: 'TOOL CENSUS row 20 — sales_tax_nexus (schema:2831) is a corpus enum',
    ownTable: null,
    customer: 'Sales tax collected, and when each state wants it, is not tracked yet.',
  },
  'Ent Filings': {
    slug: 'ent-filings', status: 'NOT_BUILT', beats: NONE, home: null, citation: 'TOOL CENSUS row 21 — entities (schema:73-84) has no filing date or agent', // REGISTRY-TRUTH-01 (2026-11-10): re-cited — :66-77 → :73-84; what it cites unchanged
    ownTable: null,
    customer: 'What the entity must file, and when it is due, is not tracked yet.',
  },
  // ── THE PROOF ──
  Bookkeeping: {
    slug: 'bookkeeping', status: 'LIVE', beats: ALL, home: '/books', cockpitKey: 'books',
    ownTable: 'journal_entries', ownTableRoute: 'src/app/api/journal-entries/route.ts:118 (postJournal — journal_entries through the one posting port; the route reads them at :35)',
    links: [{ label: 'Chart of accounts', href: '/chart-of-accounts' }],
    citation: 'src/components/home/BooksPipeline.tsx:285 · src/lib/auto-categorization-service.ts:151-159 · src/lib/journal-entry-service.ts:253, :298-304 · :269, :270', // REGISTRY-TRUTH-01 (2026-11-10): re-cited, what each names unchanged — the uncommitted read :198 → :285, the prediction's update :132-140 → :151-159, the journal entry :131 → :242 and its two lines :147, :158 → :258, :259 (handed to the posting port — the inserts left the file: src/lib/posting/postJournal.ts:134, :156), the transaction's update :210-216 → :287-293 · PENDING-02 (2026-11-11): re-cited again, what each names unchanged — eleven lines were added above them in journal-entry-service.ts (one import, and the reversal's bankRowGone param with its note): the journal entry :242 → :253, its two lines :258, :259 → :269, :270, the transaction's update :287-293 → :298-304
  },
  Tax: {
    slug: 'tax', status: 'PARTIAL', beats: some({ discover: true, decide: true }), home: '/tax', cockpitKey: 'tax',
    ownTable: 'tax_documents', ownTableRoute: 'src/app/api/tax/documents/route.ts:69 (tax_documents.upsert)',
    links: [{ label: 'Filing wizard · standalone', href: '/dashboard/tax-filing' }],
    citation: 'src/components/tax-filing/steps/IncomeReviewStep.tsx:294-296 · src/app/api/tax/documents/route.ts:69; FileStep.tsx:15-16 "Nothing is submitted from here"', // REGISTRY-TRUTH-01 (2026-11-10): re-cited, what each names unchanged — the three reads :298-300 → :294-296, the upsert :67 → :69, the sentence :13-14 → :15-16
    customer: "You can review the income and the documents behind this year's figure; nothing is filed from here.",
  },
  Compliance: {
    slug: 'compliance', status: 'PARTIAL', beats: some({ discover: true, decide: true, record: true }), home: '/compliance', cockpitKey: 'compliance',
    // TASKS-02 (Alex, 2026-10-20): the audit trail (/operations/audit-log,
    // SectionK_AuditTail) is doored here, not under Tasks — Compliance "keeps a
    // log of what was done", and the trail IS that log. The page is no tool's
    // home, so navLaw rule 7 holds; the orphan law's exception for it closes
    // (scripts/assert-tool-registry.ts ORPHAN_EXCEPTIONS).
    links: [
      { label: 'SOC 2 proofs', href: '/soc2' },
      { label: 'Audit trail', href: '/operations/audit-log' },
    ],
    // TRAVEL-02b-fix (2026-11-03, ruling D): re-cited — compliance_tasks.attestation_status sits at schema:3421 (COALEVELS-01 (2026-11-27): the schema grew above it — the model chart_of_sub_accounts after chart_of_accounts, a relation line in users, the routine's location_class: it was :3394);
    // :2679-2682 were trip_scanner_results' tripId … recommendations. TRAVEL-02c (2026-11-03): users' living_baselines back-relation moved it — :3390 → :3392. REGISTRY-TRUTH-01 (2026-11-10): it is at :3394 since CRM-02 — its re-cite of the line above landed on :3392, two short; re-cited.
    citation: 'src/lib/discovery/runDiscovery.ts:55 · :143 · src/lib/audit/writeAuditLog.ts:101 via materializeProposal.ts:200; nothing signed (attestation_status schema:3421 never written)', // REGISTRY-TRUTH-01 (2026-11-10): re-cited, what each names unchanged — the run's create :44 → :55, the first proposal's create :107 → :143, and the audit write's call :186 → :200 (:186 is the status an accepted proposal takes; that file has not changed since the census — the number pointed fourteen lines above the call it names)
    customer: 'It works out what the entity has to do and keeps a log of what was done; nothing is signed off here yet.',
  },
  'FP&A': {
    slug: 'fpa', status: 'NOT_BUILT', beats: NONE, home: null, citation: 'TOOL CENSUS row 25 — no forecast model, route, or tab; MetricsAndProjectionsTab.tsx:53 reads a key the route never returns',
    ownTable: null,
    customer: 'No forecast stands behind the runway or the margin yet; once a bank is linked and your books go back three full months, your home page says how long your money lasts, counting the balance of every linked account not marked trading as cash, cards, loans and investments included, and the statements in your books show one profit margin.',
  },
};

export const FAMILIES: readonly FamilyName[] = PROBLEM_SHEET.map((f) => f.header);

/**
 * NAV-01b: family-level READS — pages that read across a family's tools and
 * belong to no single tool. NONE now — WORTH-01 (Alex, 2026-12-20): Net worth, under WHAT YOU OWN, left this map with its page and its route; its figure is on the balance sheets of /home, from the books (src/lib/home/balanceSheetCard.ts). ONE until then — Net worth. INCOME-01 (Alex, 2026-12-18): Income, a read under MONEY IN until then, left this map with its page — /income is a redirect to /home, whose cards hold its figures from the books (src/lib/home/compareCards.ts). Net worth is a
 * read under WHAT YOU OWN and was, since NAV-01c, the read below the four answers
 * on /answers until HOME-CLEAR-01 (Alex, 2026-12-10) took both off the page (src/lib/answers.ts NET_WORTH_READ named the same page until WORTH-01). COMPARE-01 (Alex, 2026-12-11): drawn in the menu behind the top bar (ui/UtilitiesMenu.tsx, for every signed-in viewer) while any is left — none is (STATEMENTS-02, 2026-12-20: /home holds each book's three statements, Net worth's figure on your balance sheet; "until they move onto /home" stood here until then) — the rail drew each family's reads under it from HOME-CLEAR-01 until then; a label is the page's plain name ('· a read' followed it until then).
 */
export const FAMILY_READS: Readonly<Partial<Record<FamilyName, readonly ToolLink[]>>> = {
  // INCOME-01 (Alex, 2026-12-18): 'MONEY IN': [{ label: 'Income', href: '/income' }] stood on this line until then — the Income read left with its page, so MONEY IN holds no read and the utilities menu (ui/UtilitiesMenu.tsx) draws Net worth alone.
  // WORTH-01 (Alex, 2026-12-20): 'WHAT YOU OWN': [{ label: 'Net worth', href: '/net-worth' }] stood on this line until then — the Net worth read left with its page and its route (net worth is on the balance sheets of /home, from the books — src/lib/home/balanceSheetCard.ts), so no family holds a read and the utilities menu (ui/UtilitiesMenu.tsx) draws none.
};

/** The 25 tools in sheet order, each joined to its census facts. */
export const TOOL_REGISTRY: readonly ToolEntry[] = PROBLEM_SHEET.flatMap((f) =>
  f.tools.map((name): ToolEntry => ({ name, family: f.header, order: 0, ...FACTS[name] })),
).map((t, i) => ({ ...t, order: i + 1 }));

/**
 * DATAFLOW-01 (Alex, 2026-11-02, ruling B.3) — the deck's step-7 today line, DERIVED:
 * the tools whose four beats are all cited, in registry order, with their count. Four
 * beats never imply LIVE (a PARTIAL may carry all four — its `why` says what is not
 * done); the line says only that the beats run. DATAFLOW-01b (Alex, 2026-11-03,
 * ruling B): the beat words are the registry's own — the Beats keys in ALL's declared
 * order (discover, decide, commit, record) — never typed; "draft" left the line.
 * Pure: no clock. `registry` is injectable so a test can prove the derivation moves.
 */
export const BEAT_WORDS = Object.keys(ALL) as ReadonlyArray<keyof Beats>;

export function allBeatsLine(registry: readonly ToolEntry[] = TOOL_REGISTRY): string {
  const tools = registry.filter((t) => BEAT_WORDS.every((beat) => t.beats[beat]));
  return `Today ${tools.length} tools run all four beats — ${BEAT_WORDS.join(', ')}: ${tools.map((t) => t.name).join(', ')}.`;
}

export const ALL_BEATS_LINE = allBeatsLine();

/**
 * The cockpit section a deep link lands on → the tool the family nav should open to.
 *
 * TRUTH-CAL (2026-09-17): `routines` pointed at Calendar. PLAN-01 gave the
 * routines pipe to Tasks, so a visitor on the cockpit's Routines showcase had the
 * rail marking a tool that does not own routines — the same untruth as the row
 * above, in a different place. It points at the owner now. Nothing renders from
 * this entry today (claimForCockpit('routines') has no caller), so the change
 * costs nothing and restores the truth.
 *
 * WORK-01 (Alex, 2026-10-24): `routines` and `projects` LEFT this map and COCKPIT_PATH —
 * the cockpit's two tabs retired with Tasks becoming one table at /tasks (the rail's door).
 * The public Projects deck's CTA read claimForTool('Tasks') (offer.ts, ruling 1) until WORKLOG-01b (2026-12-22) took the deck down; /routines
 * and /projects stay redirect pages to /tasks, and the front door's ?tab= map still lands them.
 */
export const COCKPIT_PRIMARY_TOOL: Readonly<Record<string, ToolName>> = {
  content: 'Time', travel: 'Travel', calendar: 'Budget',
  books: 'Bookkeeping', trade: 'Brokerage', tax: 'Tax', compliance: 'Compliance',
};

/**
 * NAV-01c: cockpit section key → the URL the cockpit writes for it
 * (ModuleLauncher writeTabParam; src/app/[tab]/page.tsx TAB_PATHS; the
 * compliance carve-out keeps its legacy /?tab= URL). ONE source: the family
 * navigation's link mode (off the cockpit, a cockpit tool is a plain link here)
 * and the build-time reachability law (scripts/assert-tool-registry.ts).
 */
export const COCKPIT_PATH: Readonly<Record<string, string>> = {
  calendar: '/runway', travel: '/travel',
  content: '/content', trade: '/trade', books: '/books', tax: '/tax', compliance: '/?tab=compliance',
};

/**
 * NAV-02: a DOOR — where a rail row or a sheet link opens. A cockpit door is
 * a ModuleLauncher section: on the cockpit it is selected in place through the
 * selectTab funnel (the URL is written as today); anywhere else it is a plain
 * link to COCKPIT_PATH. A route door is a page. `none` is a NOT_BUILT tool.
 */
export type ToolDoor =
  | { kind: 'cockpit'; key: string; href: string }
  | { kind: 'route'; href: string }
  | { kind: 'none' };

/** The tool's own door for its MENU item: its cockpit section when it has one, else its home; none for NOT_BUILT. */
export function doorOf(tool: ToolEntry): ToolDoor {
  if (tool.home === null) return { kind: 'none' };
  if (tool.cockpitKey) return { kind: 'cockpit', key: tool.cockpitKey, href: COCKPIT_PATH[tool.cockpitKey] };
  return { kind: 'route', href: tool.home };
}

/** A related surface's door. The law holds every link to exactly one of href / cockpitKey; anything else is a registry bug, thrown. */
export function doorOfLink(tool: ToolEntry, link: ToolLink): ToolDoor {
  if (link.href) return { kind: 'route', href: link.href };
  if (link.cockpitKey) return { kind: 'cockpit', key: link.cockpitKey, href: COCKPIT_PATH[link.cockpitKey] };
  throw new Error(`${tool.name}: link "${link.label}" has neither href nor cockpitKey`);
}

export function statusCounts(registry: readonly ToolEntry[] = TOOL_REGISTRY): Record<ToolStatus, number> {
  const counts: Record<ToolStatus, number> = { LIVE: 0, PARTIAL: 0, NOT_BUILT: 0 };
  for (const t of registry) counts[t.status] += 1;
  return counts;
}

function beatCount(b: Beats): number {
  return [b.discover, b.decide, b.commit, b.record].filter(Boolean).length;
}

/**
 * DATAFLOW-01c (ruling A) — THE OWN-TABLE LAW, the half that needs the files: the build runs it
 * with the real schema and routes (scripts/assert-tool-registry.ts), a test with fixtures. It
 * refuses an ownTable that is not `model <name>` in prisma/schema.prisma, and an ownTableRoute
 * that is not a route file under src/app/api, does not exist, or does not name the model's
 * client accessor (`.<model>.`).
 */
export function ownTableLaw(files: { schema: string; codeOf: (file: string) => string | null }, registry: readonly ToolEntry[] = TOOL_REGISTRY): string[] {
  const violations: string[] = [];
  for (const t of registry) {
    if (typeof t.ownTable !== 'string') continue;
    if (!new RegExp(`^model ${t.ownTable} \\{`, 'm').test(files.schema)) violations.push(`${t.name}: ownTable ${t.ownTable} is not a model in prisma/schema.prisma`);
    const route = /^(src\/app\/api\/\S+\/route\.tsx?):\d+/.exec(t.ownTableRoute ?? '')?.[1];
    if (!route) {
      violations.push(`${t.name}: ownTableRoute "${t.ownTableRoute ?? ''}" is not a route file:line under src/app/api`);
      continue;
    }
    const body = files.codeOf(route);
    if (body === null) violations.push(`${t.name}: ${route} does not exist`);
    else if (!body.includes(`.${t.ownTable}.`)) violations.push(`${t.name}: ${route} does not name ${t.ownTable}'s client accessor (.${t.ownTable}.)`);
  }
  return violations;
}

/**
 * DATAFLOW-01c (ruling B) — the deck's step-6 line, DERIVED from ownTable over the sixteen the
 * deck names (PipelineDeck.tsx S6_STAYHOME — REGISTRY-TRUTH-01, 2026-11-10: was Landing.tsx), in registry order. A stay-home tool whose entry does
 * not say ownTable — a model or null — is a loud failure, never counted either way.
 */
export function ownTableLine(sixteen: readonly string[], registry: readonly ToolEntry[] = TOOL_REGISTRY): string {
  const rows = registry.filter((t) => sixteen.includes(t.name));
  if (rows.length !== sixteen.length) throw new Error(`ownTableLine: ${sixteen.length} tools named, ${rows.length} of them in the registry`);
  const unsaid = rows.filter((t) => t.ownTable === undefined).map((t) => t.name);
  if (unsaid.length) throw new Error(`ownTableLine: ${unsaid.join(', ')} — a stay-home tool's entry says ownTable, a model or null`);
  const keep = rows.filter((t) => t.ownTable !== null).map((t) => t.name);
  return `Today ${keep.length} of the sixteen keep their own table: ${keep.join(', ')}. The other ${rows.length - keep.length} don't yet. One table for all of them is the blueprint.`;
}

/** THE LAW. Throws on the first violation; returns the violations list when asked not to throw. */
export function registryLaw(opts: { throwOnFail?: boolean; registry?: readonly ToolEntry[] } = {}): string[] {
  const violations: string[] = [];
  // TRUTH-01: the per-tool rules and the counts run over an injectable registry so a test can hand in a broken one.
  const registry = opts.registry ?? TOOL_REGISTRY;
  const cells = PROBLEM_SHEET.flatMap((f) => f.tools as readonly string[]);
  const keys = Object.keys(FACTS);
  if (cells.length !== 25) violations.push(`PROBLEM_SHEET has ${cells.length} cells, expected 25`);
  for (const c of cells) if (!(c in FACTS)) violations.push(`sheet cell "${c}" has no registry facts`);
  for (const k of keys) if (!cells.includes(k)) violations.push(`registry key "${k}" is not a sheet cell`);
  if (new Set(cells).size !== cells.length) violations.push('PROBLEM_SHEET cells are not unique');
  if (registry.length !== 25) violations.push(`registry has ${registry.length} entries, expected 25`);
  const slugs = new Set<string>();
  for (const t of registry) {
    if (slugs.has(t.slug)) violations.push(`${t.name}: duplicate slug "${t.slug}"`);
    slugs.add(t.slug);
    if (!/^[a-z][a-z0-9-]*$/.test(t.slug)) violations.push(`${t.name}: slug "${t.slug}" is not kebab-case`);
    const n = beatCount(t.beats);
    // rule 3 (TRUTH-01): NOT_BUILT ⇔ no beats; LIVE ⇒ four beats; a four-beat PARTIAL says why it is not LIVE.
    if (t.status === 'LIVE' && (n !== 4 || t.home === null)) violations.push(`${t.name}: LIVE needs four beats and a home (beats ${n}, home ${t.home})`);
    if (t.status === 'PARTIAL' && (n === 0 || t.home === null)) violations.push(`${t.name}: PARTIAL needs at least one beat and a home (beats ${n}, home ${t.home})`);
    if (t.status === 'PARTIAL' && n === 4 && !t.why?.trim()) violations.push(`${t.name}: PARTIAL with four beats must say why it is not LIVE (why: what is not done for a customer on production)`);
    if (t.status !== 'PARTIAL' && t.why) violations.push(`${t.name}: why belongs only to a PARTIAL tool`);
    if (t.status === 'NOT_BUILT' && (n !== 0 || t.home !== null || t.cockpitKey || (t.links && t.links.length))) violations.push(`${t.name}: NOT_BUILT must have no beats, no home, no links`);
    if (t.status !== 'NOT_BUILT' && n === 0) violations.push(`${t.name}: ${t.status} with no beats — no beats is NOT_BUILT`);
    // TRIPS-01 (2026-09-29): there is ONE Trips tab, the Travel tab — Travel carries no sub-link, ever.
    if (t.name === 'Travel' && (t.links ?? []).length !== 0) violations.push(`Travel: carries ${(t.links ?? []).length} sub-link(s) — the Travel tab is the one Trips tab; Travel carries no sub-link, ever (TRIPS-01)`);
    if (t.home !== null && !t.home.startsWith('/')) violations.push(`${t.name}: home "${t.home}" is not a route`);
    for (const l of t.links ?? []) {
      if ((l.href ? 1 : 0) + (l.cockpitKey ? 1 : 0) !== 1) violations.push(`${t.name}: link "${l.label}" must have exactly one of href / cockpitKey`);
    }
    // DATAFLOW-01c (ruling A): a table of its own is a model name with its writing route cited — never on a NOT_BUILT
    // tool. The half that needs the files (the schema, the route) is ownTableLaw, run at build.
    if (typeof t.ownTable === 'string') {
      if (t.status === 'NOT_BUILT') violations.push(`${t.name}: NOT_BUILT keeps no table — ownTable "${t.ownTable}" refused`);
      if (!/^[a-z][a-z0-9_]*$/.test(t.ownTable)) violations.push(`${t.name}: ownTable "${t.ownTable}" is not a prisma model name`);
      if (!t.ownTableRoute?.trim()) violations.push(`${t.name}: ownTable "${t.ownTable}" cites no route that writes it (ownTableRoute)`);
    } else if (t.ownTableRoute !== undefined) violations.push(`${t.name}: ownTableRoute without an ownTable`);
  }
  const counts = statusCounts(registry);
  for (const s of Object.keys(EXPECTED_STATUS_COUNTS) as ToolStatus[]) {
    if (counts[s] !== EXPECTED_STATUS_COUNTS[s]) violations.push(`${s} count ${counts[s]} ≠ census ${EXPECTED_STATUS_COUNTS[s]} (bump only with a census)`);
  }
  for (const [key, name] of Object.entries(COCKPIT_PRIMARY_TOOL)) {
    if (!(name in FACTS)) violations.push(`COCKPIT_PRIMARY_TOOL[${key}] names unknown tool "${name}"`);
    if (!(key in COCKPIT_PATH)) violations.push(`COCKPIT_PRIMARY_TOOL key "${key}" has no COCKPIT_PATH`);
  }
  for (const t of registry) {
    if (t.cockpitKey && !(t.cockpitKey in COCKPIT_PATH)) violations.push(`${t.name}: cockpitKey "${t.cockpitKey}" has no COCKPIT_PATH`);
    for (const l of t.links ?? []) if (l.cockpitKey && !(l.cockpitKey in COCKPIT_PATH)) violations.push(`${t.name}: link "${l.label}" cockpit key "${l.cockpitKey}" has no COCKPIT_PATH`);
  }
  for (const [family, reads] of Object.entries(FAMILY_READS)) {
    if (!FAMILIES.includes(family as FamilyName)) violations.push(`FAMILY_READS names unknown family "${family}"`);
    for (const r of reads ?? []) if (!r.href || !r.href.startsWith('/')) violations.push(`FAMILY_READS[${family}]: "${r.label}" must be an href route`);
  }
  if (violations.length && opts.throwOnFail !== false) {
    throw new Error(`TOOL REGISTRY LAW failed:\n  ${violations.join('\n  ')}`);
  }
  return violations;
}

registryLaw();
