/**
 * ledger — THE TASK LEDGER'S RULES, PURE (LEDGER-01, Alex, 2026-10-16: the city ledger; LEDGER-02, Alex, 2026-10-19: renamed — it is a task ledger).
 *
 * Every day Alex records each stop — the vendor, the stars, a note, the budget
 * and the actual — in a city. The ledger is one table that keeps all of it:
 * one row per stop record in a period, filterable by city, country and COA,
 * with the totals and a summary over time, by place and (LEDGER-02) by book, so the most affordable
 * city is read from real data at the end of the trip.
 *
 * NOTHING NEW IS COMPUTED THAT THE DAY CARD DOES NOT ALREADY SHOW. A row's
 * BUDGET is the Budget's line matched to the record by the card's own key
 * (day/dayCard.ts matchLine: the exact instant, one line); its VENDOR the
 * matched line's, by the plan's one grain (budget/planLines.ts dayPlanOf);
 * its DESCRIPTION the card's bold name (stopName); its ACTUAL the amount alone
 * since LEDGER-02 (planDollars; until then the row's words, rowActualWords —
 * the delta is the VARIANCE column's now); its DATE the record's local day by the
 * stops GET's placing (the routine's own zone, instantToZoned); its CITY and
 * COUNTRY the covering stay's place through the one split (stay.ts
 * placeParts). The TOTAL row and every summary group are the card's TOTAL-row
 * rule (dayTotals), reused — never rewritten.
 *
 * SAID, NOT HIDDEN. Records no line matches, records on days no stay covers,
 * records whose zone could not be read, and stops already past with no
 * record are each counted by name under the table; so are the Budget's lines it
 * could not place. The budgets and COAs are the routines' as they stand today —
 * said in words, because editing a routine changes past rows until budget
 * history exists.
 *
 * RETRO-01 (Alex, 2026-10-16) — EXPENSES ONLY. The ledger is an expense ledger:
 * a record stays only when its plan's role takes money (dayCard.ts asksAmount —
 * place, none); a journal, plan, execute or all-day record leaves the rows and
 * every total, counted by role under the table (said.leftOut). The
 * stops past with no record are counted by the same rule.
 *
 * LEDGER-02 (Alex, 2026-10-19) — A REAL DATA TABLE. "It's really a Task Ledger,
 * not a City Ledger." Sixteen columns, one fact each, in Alex's order: DAY ·
 * DATE · CITY · COUNTRY · BOOK · ACCOUNT · ACCOUNT NAME · DESCRIPTION · VENDOR ·
 * STARS · BUDGET · ACTUAL · VARIANCE · MATCH · UNDER / OVER · NOTES. The row
 * gains two fields: `book` (the matched line's book as a word — Personal,
 * Business, Trading — from the same map accountString.ts draws the letter
 * from; null when no line matched) and `varianceCents` (actual − budget when
 * both are known, else null — never 0 for a blank). UNDER / OVER is the sign of
 * varianceCents, printed by the section. MATCH is the amount the books hold —
 * LEDGER-03's; here a column with nothing in it, said under the table. The
 * ACTUAL cell is the amount alone now (the delta moved to its own column). The
 * summary gains a BOOK group; ledgerCsv writes the rows shown as a CSV (RFC
 * 4180, CRLF, UTF-8 with no BOM) for a spreadsheet.
 *
 * LEDGER-02 AMENDMENT (Alex, 2026-10-19) — ONE MARKER, ONE TRUTH. On screen
 * every null cell prints BLANK ("—"): VARIANCE, MATCH and UNDER / OVER too; the
 * CSV keeps an EMPTY field for a null, through its own path (csvMoney, the sign
 * rule called directly), never the screen helpers' words. The VARIANCE total is
 * the COLUMN'S SUM — Σ varianceCents over the rows that carry both figures, null
 * when none does (withVariance counts them) — and the TOTAL row's tone and its
 * UNDER / OVER follow that sign; `over` and `words` (the recorded-rows
 * comparison the day card makes) stay as fields for the summary's words. The
 * coverage is said under the table (varianceCoverageWords).
 *
 * LEDGER-03 (Alex, 2026-10-19) — MATCH READS THE BOOKS' LINK. "Match — amount
 * from Books … never auto link due to risk for error." A record's Match is the
 * posting that settled it, linked BY HAND on planned_item_links (LINK-01) — the
 * link the books already hold for a routine occurrence or a line. The route
 * reads the caller's links in ONE query (ledger/route.ts); the rule joins each
 * record to its links by the record's own three fields (kind, target_id,
 * occurrence_at) = the link's (target_kind, target_id, target_instant) —
 * linkKeyOf. The row gains `address` (those three — the picker's props) and
 * `match` (matchOf: null with no link; the readable amounts summed; the
 * unreadable counted, never summed as zero). The MATCH cell prints the sum, "—"
 * with any unreadable posting (the cell's title names them) or with no link; its
 * tone is a cue — equal to ACTUAL to the cent, or not (matchState). The TOTAL
 * row's MATCH is Σ over the rows with a readable sum, its coverage said under
 * the table (matchCoverageWords, the same words rule as the variance's); the
 * CSV writes the readable sum or an empty field. The picker's words are here
 * too (LinkPicker.tsx prints them): LINK-01's list, date order, nothing
 * pre-selected, nothing ranked.
 *
 * LEDGER-04 (Alex, 2026-10-20) — THE TABLE AFTER THE FIRST READ. (1) The stop's
 * name IS the sub-account name (Brunch and Dinner under 6150 Dining Out), so
 * its column says so — SUB ACCOUNT NAME — and the record's note is the row's
 * DESCRIPTION (what was ordered); the fields keep their names (description,
 * note), the route's payload is unchanged, the CSV header follows the heads.
 * (2) Filters the sheet's way: every column filterable, several at once, and
 * sortable — not three dropdowns. ColumnFilters holds one filter per column
 * (a VALUE column: the cell words unticked, among the values present in the
 * rows loaded; a MONEY column: a min and a max in cents, inclusive, and
 * whether blank cells stay; DESCRIPTION: a contains-text, case-insensitive,
 * trimmed); applyColumnFilters is OR within a column and AND across them;
 * columnValues lists a column's distinct cell words with their counts, in the
 * column's sort order; every key is the SAME cell words the table prints, so a
 * filter matches what is seen. sortRows sorts by one column, ascending or
 * descending, blanks last in both directions (money by cents, dates by day,
 * DAY by weekday number Mon…Sun, STARS by number, text by localeCompare with
 * numeric); null is the ledger's own order. (3) The sentences under the TOTAL
 * row fold into one closed toggle — notesCount counts the lines that have
 * something to say. The three-dropdown rule (FILTER_KEYS, filterRows,
 * choicesOf) is gone with the dropdowns.
 *
 * IDIOM-01 (Alex, 2026-10-24) — THE TABLE IDIOM IS ONE SHARED COMPONENT. The
 * column kinds, the filters, the sort, the null word, the CSV's bytes and the
 * empty state left this file VERBATIM for src/lib/table/ (columns · filters ·
 * sort · csv · words), generic over a column spec { key, label, kind } — kind
 * ∈ value | money | text; `date` is not a kind, DATE sorts by its ISO text —
 * and the screen renders through components/table/DataTable.tsx. What stays
 * here is the ledger's: the sixteen columns (LEDGER_TABLE — each its words,
 * its sort key, its CSV field, its cents or its text), the row builder, the
 * totals, the summary and the CSV's file name; every function this file
 * exported keeps its name and shape by calling the idiom with that spec, and
 * the words are re-exported, so every import, every test and the CSV's bytes
 * are as they were (the DOM and CSV proofs are in the PR; idiom01.test.ts).
 *
 * TIME-03 (Alex, 2026-10-26) — WHERE THE HOURS WENT. Time is LIVE: the ledger
 * prints the minutes and the summary adds up the hours. Two columns after
 * STARS, nothing reordered — PLANNED MIN · LOGGED MIN: the day card's one
 * rule (dayCard.ts `minutes` — a line's duration_minutes; a stepless routine
 * without a window has none; WORK-03b, Alex, 2026-10-26: with one, its length —
 * the one rule, supersession.ts plannedMinutesOf — SUPERSEDE-01a, 2026-11-07) and the record's actual_minutes
 * (dayCard.ts `actualMinutes`). The
 * record input grows additively (durationMinutes — the route reads the line's
 * duration_minutes with the record's plan words, RECORD_PLAN); the row gains
 * plannedMinutes and loggedMinutes. Both are VALUE columns: whole minutes as
 * the number alone, "—" for null, sorted as numbers, bare integers in the
 * CSV. The summary gains PLANNED HOURS · LOGGED HOURS — Σ minutes over the
 * group's rows that carry them, printed as hours to one decimal (hoursWords:
 * minutes ÷ 60, the screen's formatting only; LedgerTotals holds whole
 * minutes underneath), null when no row carries minutes — a group with none
 * says so, never 0.0 — each with its coverage said under the table
 * (plannedCoverageWords, loggedCoverageWords: the coverageWordsOf idiom, so
 * notesCount counts four coverage lines). Eighteen columns now. The journal
 * tables, the day card, the stops route and the minutes input are unchanged.
 *
 * TIMESHEET-01 (Alex, 2026-11-24) — THE TIME SHEET, PART ONE: EVERY LINE OF THE PERIOD THAT NAMES AN ACCOUNT (every priced line until PASTE-03, below),
 * PLANNED AND RECORDED. "its so much more than trip sheet... this is just all time sheet...."
 * "I can even add in recurring expenses here, right???? like on date... all day, no time..."
 * "i think this master table can basically connect with the expenses tab.... where if something is added there, it adds here... and vice versa..."
 * The table stops being a list of what was recorded and becomes the sheet of
 * what was planned on Expenses, with what was recorded on it. ADDITIVE — the
 * old list stays: `rows` is as it was (one row per recorded expense, newest day
 * first, RETRO-01's rule; /api/home-ledger reads it), and the rule gains ONE
 * list, `sheet`, the table's rows. For every day of the span, every plan line
 * of that day (dayLines — the rule's own reader, read once a day) whose
 * routine's role asks an amount (asksAmount — place, none) or is all day; a
 * line of a role that takes no money (journal, plan, execute) is not listed,
 * priced or not — RETRO-01's rule, as the not-recorded count applies it. A
 * recorded expense whose key names exactly one plan line ('matched') is printed
 * on that line's row — the row of `rows` itself, its cells unchanged; one whose
 * key names no line, or two ('none', 'doubled'), is its own sheet row, and the
 * lines it could not be joined to are rows without a record. Every other line
 * carries the plan and nulls (LedgerPlanRow). Nothing recorded leaves the
 * table; no record is printed twice. An all-day line (a charge on a date) is a
 * row on its day and takes no record, as before. MATCH and "link" stand on
 * every row: a link is keyed on an occurrence, not on a record.
 *   Three facts, three columns, each beside the fact it extends — twenty-one
 * now: START and END after DATE, WENT after VENDOR. START is 'all day' on an
 * all-day line (work.ts ALL_DAY_WORDS, the one word), else the row's clock by
 * the rule `rows` uses for `time` (the line's own time, else the occurrence's
 * local time in the routine's zone). END is START plus the planned minutes,
 * the clock wrapping past midnight; blank on an all-day line or when the
 * minutes are not stated. WENT is went (the record is done) · skipped ·
 * planned (no record; the occurrence is at or after the clock handed in) ·
 * not recorded (no record; before it) · blank on an all-day line. All three
 * are VALUE columns; START and END sort by the clock, 'all day' first. The
 * sheet's own order is the day ascending, then the all-day rows, then the
 * clock (blank last), the routine's name, the line's activity, the key.
 *   The planned minutes of a line with no record are the one rule's
 * (supersession.ts plannedMinutesOf — a line's duration_minutes, a routine's
 * window length), handed in by plan (LedgerInput.minutes, planMinutesOf over
 * the routines the loader read): no query added. NO NEW ARITHMETIC: the TOTAL
 * row is ledgerTotals over the rows shown, as it stood — its BUDGET the
 * period's whole plan, its ACTUAL what was logged, its VARIANCE and UNDER /
 * OVER the rows that carry both, the coverage said under the table. The
 * summary's DAYS count only the days that carry a record, and ACTUAL PER
 * RECORDED DAY divides by those — never by a planned day. Every note under the
 * table keeps its rule and its words. The title reads 'Time sheet' and the CSV
 * is time-sheet_<from>_<to>.csv; no file, component, route, function or
 * attribute is renamed. NOT HERE: a stop with no amount (the Budget lists
 * nothing for a routine with no money — days.ts), a stop whose role takes no
 * money, filling a row in place.
 *
 * TIMESHEET-03 (Alex, 2026-11-24) — THE TIME SHEET'S LOOK: TODAY FIRST, PILLS, THE TINT.
 * "also we made it look like this before, i want this style table for sure...."
 * "the only thing that i see here is the COA column in the table, this would be great to include to how it SHOULD look..."
 * Nothing is renamed, moved, added or removed: the twenty-one columns, their
 * heads, their order, every cell's words, the filters, the sort, the totals,
 * the notes, the summary and the CSV's bytes are as they were — the COA columns
 * stay where they are. What changes is how the table is drawn, and this file
 * holds what it is drawn by.
 *   THE PILLS. BOOK and ACCOUNT NAME print their words in the app's pill
 * (PILL_CLASS — the shape of projects/TaskRowView.tsx's). A book's tone is by
 * its word (BOOK_TONES, one for each word of BOOK_WORDS). An account's tone is
 * by its PLACE (accountPlacesOf): the accounts the caller's ACTIVE plans use —
 * each routine's own code and each of its active lines' codes, a null code
 * skipped — as the label the ACCOUNT cell prints (accountString.ts
 * deriveAccountString over the routine's book and the code), distinct, in
 * ascending order of that label by plain code-unit comparison, no locale; each
 * takes its place, 0, 1, 2 … Its tone is the wheel's at that place
 * (ACCOUNT_TONES, thirteen), the wheel repeating after its last; an account no
 * active plan uses takes the neutral tone (NEUTRAL_TONE). So a tone does not
 * change with the period shown, and no two accounts share one until the plans
 * use more than thirteen. The places are built from the routines the loader
 * already read (ledgerAnswer.ts hands them in, as it hands planMinutesOf its —
 * no query added) and ride the answer as ONE key, `tones`, after `sheet`.
 * ledgerOf, `rows`, `sheet` and every row's own fields are as they were. Every
 * class string — the pill, the thirteen, the neutral, the three books' — is
 * typed WHOLE here: tailwind.config.ts scans src/lib, and a class assembled
 * from parts is never compiled.
 *   THE TINT'S WORDS. The four cells nobody types on a row — BUDGET, VARIANCE,
 * MATCH, UNDER / OVER — are tinted by the section, and one line above the table
 * says what the tint means (NOT_TYPED_WORDS). TODAY FIRST is the section's
 * alone: its period starts on Day.
 *
 * TIMESHEET-02 (Alex, 2026-11-24) — THE TIME SHEET, PART TWO: RECORD ON THE ROW.
 * "Id love to make sure I can add in the spending details into the time tab, and can cut out the spread sheets."
 * "can we build it, and once its built, we can make adjustments as needed?"
 * A row of the sheet takes its record where it is drawn — went or skipped, what
 * was paid, the stars, the minutes, what he had, the vendor — through the
 * writers that already exist (stops/stopWrites.ts; the stops routes stay the
 * authority). WHICH ROWS TAKE ONE is decided here, from what the rule already
 * holds, by the stops route's own refusals. Every recorded row takes one: it is
 * edited or cleared there. A plan row takes one unless its line is all day
 * (stopRole.ts NOT_A_STOP_RECORD_WORDS), or it is a routine's own line while
 * that routine has an active line (stopRecord.ts LINES_WORDS), or its address
 * is not its alone — a recorded expense that could not be joined to one line
 * holds its key, or another plan line of the sheet stands at the same (kind,
 * id, instant). The count decides, never a "#n" in a key: the first of two
 * lines at one stop keeps the bare key and takes none either. WENT on a plan
 * row that takes none is blank — the all-day blank's rule, now all three
 * causes'; 'planned' and 'not recorded' are for the rows that take one.
 *   WHAT THE FORM IS GIVEN RIDES THE ONE ANSWER — no read when a form opens. The
 * rule gains ONE key, `recording`, after `sheet`: an object keyed by the sheet
 * row's key, one entry for every row of the sheet (LedgerRecording). A row that
 * takes none: { takes: false, words } — the cause's one sentence. A row that
 * takes one: { takes: true, plannedAt, held, vendor } — the stop's planned
 * instant by the day card's own rule (dayCard.ts dayStops: a line whose step
 * states a time of day → that clock on the row's day in the routine's zone;
 * else the occurrence's instant itself), the row's record as the stops GET
 * answers it (or null), and the day card's own vendor slot (dayCard.ts
 * VendorSlot): the plan line as the Budget holds it, or the reason a recorded
 * row has no line to plan on. `rows` and every row's own fields are as they
 * were — nothing is added to LedgerRow — and LedgerInput gains nothing: the
 * rule already holds the lines, the records, the routines' zones and each
 * line's time.
 *   THE RULE THE FORM SAVES BY is here too, after "+ expense" (recordDraftOf,
 * recordInput): went | skipped and four boxes, every box a string; the body is
 * the stops POST's at the row's own address. A first went from the sheet is
 * done at the stop's planned instant, as "+ expense" records it; an edit keeps
 * the held record's own done time, which the sheet has no box for — neither
 * stands in for the other. A stop still ahead of the clock handed in (past the
 * route's own skew) is refused before the write. A blank box is null, never 0.
 *   THE REVIEW'S FIXES TO TIMESHEET-01. The all-day word is stopRole.ts's
 * (ROLE_SHORT_WORDS.all_day): this file no longer imports work.ts, which reads
 * the same word there, so it is typed once and the two files no longer import
 * each other. The notes that count rows count the rows the table lists — the
 * sheet's rows as the rule built them, whatever a filter hides: the rows that
 * read 'not recorded' (the separate count over the budget lines is gone), the
 * rows on a day no stay covers, and the reversed postings their MATCH left
 * out. The notes about records and lines (no line, doubled, unplaced, left
 * out, not placed) keep their rules and their words. Two plan lines at one
 * stop no longer read 'not recorded'.
 *
 * TIMESHEET-04b (Alex, 2026-11-25 + 2026-11-27) — THE SHEET SHOWS THE TAG, THE PLANNED ITEMS AND THE NOTES.
 * TIMESHEET-04a put three columns in the database: a vendor's Instagram tag ("tag is own column"), a plan's planned items, a
 * stop's notes. Here they reach the sheet. Twenty-three columns: INSTAGRAM TAG after VENDOR, NOTES after DESCRIPTION — each
 * beside the fact it extends, the twenty-one as they stood; the CSV's fields are the table's columns, in its order (LEDGER_CSV).
 *   THE TAG is the vendor's (LedgerVendorRow — the plan-vendor rows the answer already reads, each with its vendor's tag): a
 * recorded row's from its matched line's vendor, a plan row's from its line's; null with no vendor, or a vendor with none. The
 * cell prints it with its @ (planVendor.ts instagramTagWords), "—" with none. A VALUE column.
 *   THE PLANNED ITEMS are a plan row's (LedgerPlanRow.plannedItems): what the plan's vendor row holds at that row's own grain —
 * every occurrence, or this one. DESCRIPTION prints them where no record is held (descriptionOf), drawn as planned
 * (plannedDescription, PLANNED_ITEMS_TITLE_WORDS), and the record's own note where one is — never one standing in for the
 * other. The blank draft of such a row's form holds them in DESCRIPTION (rowDraftOf).
 *   THE NOTES are the record's (stopRecord.ts — up to NOTES_MAX characters). A TEXT column, and a box in the record form after
 * DESCRIPTION (RECORD_FIELDS, recordInput): never required. "+ expense" has no NOTES box and says none (recordBody).
 *   The paste filling the tag and the planned items is TIMESHEET-04c: until then no screen calls the tag's PATCH or sends a plan's items.
 *
 * COALEVELS-01 (Alex, 2026-11-27) — THE SHEET'S FOUR COLUMNS ARE THE ACCOUNT. A row's account has four levels, each a column:
 * ENTITY (its book), LOCATION (its routine's — locationClass.ts: travel, homebase, or not said), CATEGORY (its line's chart
 * account) and TYPE (the sub-account of that account whose name is the stop's — coa/subAccounts.ts subAccountOf). A row with a
 * line carries them as `location` and `segments` (LedgerSegments: each level's own code, and the whole code they render —
 * accountString.ts deriveAccountString); a recorded row no line matches carries neither. Twenty-five columns, in the sheet's
 * order and words: REGION between CITY and COUNTRY (what the stay's place holds between its first comma and its last — stay.ts placeParts), then LOCATION ·
 * CATEGORY · ENTITY · TYPE · ITEMS, and COA — the whole code — before BUDGET. No key is renamed: accountName prints under
 * CATEGORY, book under ENTITY, subAccountName under TYPE, description under ITEMS, account under COA. The summary groups by
 * region, location and type too; a single day folds REGION with its place; "+ expense" asks the Location, and both forms say
 * the sheet's words.
 *
 * Here: the rule (ledgerOf — the route's pure half), the period (periodOf,
 * stepAnchor, the 400-day cap), the ledger's spec and its calls into the
 * idiom's filters and sort (LEDGER-04 → IDIOM-01), the totals and the summary
 * (the screen's pure half), the CSV's fields (LEDGER_CSV, LEDGER-02 → IDIOM-01),
 * the "+ expense" form's rule and bodies (RETRO-01, at the end), the record
 * form's rule and body after it (TIMESHEET-02), the pills' classes and tones
 * (TIMESHEET-03, after the inputs' mappers), and the words. No fetch, no
 * Prisma, no React; the clock is handed in (now). The tests drive every rule.
 *
 * PASTE-03 (Alex, 2026-11-28) — A STOP MAY HAVE NO BUDGET. The sheet's rows were /budget's lines, and /budget builds a line only
 * for an AMOUNT: a stop with no budget was on no row. A routine's LINE may now name its ACCOUNT with no AMOUNT (planMoney.ts — the
 * pair bends one way, for a line only), and its occurrences are built beside the Budget's lines, by the same expansion, with NO
 * figure (src/lib/budget/openLines.ts). LedgerInput gains ONE list, `open`, right after `lines`. dayLines hands the one reader
 * (planLines.ts dayPlanOf) BOTH — the lines, and each open occurrence as a line of that reader's shape — so an open occurrence's
 * label, line, time and vendor are matched by the one rule, not a second one. That shape holds a figure and an open occurrence has
 * none: the shape is filled with OPEN_LINE_CENTS and THAT FIGURE IS NEVER READ — ledgerOf holds the open occurrences' keys (each
 * read back by days.ts readOccurrenceKey into the card's lineKey; a key that is no routine occurrence's, or one that is also a
 * budget line's, is thrown by name) and reads every line's cents through ONE function (lineCentsOf), which answers null at an open
 * key. So a plan row on such a line holds cents null — BUDGET blank, never 0 — and a recorded row matched to one is 'matched' with
 * cents null and varianceCents null. The totals, the cells, the filters, the sort and the CSV already read a null as a blank (a
 * recorded row no line matched has always held one). A vendor is planned on such a row through the Budget's own box, as on any
 * other (planVendor.ts — the vendor goes where the account is). The note under the table counts the stops past with no record,
 * with a budget or with none ('priced stops' until then). "+ expense" no longer requires AMOUNT: blank is a stop with no budget;
 * a typed amount is still above 0.
 */
import { bookingShareCents, centsFromDecimalString, isIsoDay, readOccurrenceKey, type NotPlaced, type RoutinePlanInput } from '@/lib/budget/days';
import { columnOf, type ColumnKind, type SortKey, type TableColumn } from '@/lib/table/columns';
import { csvMoney, tableCsv } from '@/lib/table/csv'; import { bandStartsOf, withBandLine } from '@/lib/table/bands'; // SHEETGROUPS-01 (2026-12-21): where a group of the sheet starts, and its line (withGroupLine, at this file's end)
import { NO_MONEY_FILTER, NO_TEXT_FILTER, NO_VALUE_FILTER, anyFilterOn, columnValuesOf, filterOn, filterRows, rowPasses, type ColumnValue, type MoneyFilter, type TextFilter, type ValueFilter } from '@/lib/table/filters';
import { numberKey as num, sortRows as sortTableRows, textKey as text, type TableSort } from '@/lib/table/sort';
import { BLANK, formatCents } from '@/lib/budget/format';
import { markLines, type BudgetLine } from '@/lib/budget/report'; import type { OpenLine } from '@/lib/budget/openLines'; // PASTE-03 (2026-11-28): an occurrence that carries no money
import { dayPlanOf, daysOf, type PlanLine, type PlanVendorRow, type RoutineWords } from '@/lib/budget/planLines';
import { shiftDay } from '@/lib/budget/reportView';
import { deriveAccountString, entityLetter } from '@/lib/accountString';
import { placeParts, readPlace, type PlaceParts } from '@/lib/operations/stay'; // ROWPLACE-01 (2026-11-30): and readPlace — a row's own place, by the one place rule; coveringStay, handOffOf, placeKey, stayInput and StayRow left with the row's trip (PART 3)
import { CENTS_MAX, DONE_AT_SKEW_MS, LINES_WORDS, MINUTES_MAX, NEGATIVE_AMOUNT_WORDS, NOTES_MAX, NOTE_MAX, NOT_RECORDED_WORDS, RATING_WORDS, SKIPPED_WORD, SKIP_REASON_WORDS, WHAT_MAX, amountWords, holdsControl, minutesTypedWords, recordKey, refusedWords, type StopOutcome, type StopRecordRow } from '@/lib/operations/stopRecord';
import { NOT_A_STOP_RECORD_WORDS, ROLE_SHORT_WORDS, isStop, isStopRole, type StopRole } from '@/lib/operations/stopRole';
// TIMESHEET-04b (2026-11-27): the tag as it is printed, with its @ — the vendor rule's one word for it (planVendor.ts imports nothing of this file).
import { VIA_IS_VENDOR_WORDS, instagramTagWords, readInstagramTag, readPlanWhy, readPlannedItems, vendorNameKey } from '@/lib/operations/planVendor'; // SHEET-04 (2026-11-30): and readPlannedItems — ITEMS on a stop that takes no record, read by the plan-vendors route's own rule
// COALEVELS-01 (2026-11-27): the two rules a row's account levels are read by — a Location's words, codes and reading, and the join of a stop to its sub-account by name (pure leaves; neither imports this file).
import { LOCATION_CODES, LOCATION_WORDS, readLocationClass, type LocationClass } from '@/lib/operations/locationClass';
import { subAccountOf, type SubAccountRef } from '@/lib/coa/subAccounts';
// TIMESHEET-01 (2026-11-24): the planned minutes by the one rule (a pure leaf) and the clock's arithmetic (the calendar's minutesOf, the rule helpers' clockWords — reused,
// not rebuilt). TIMESHEET-02 (2026-11-24): the one all-day word is stopRole.ts's (ROLE_SHORT_WORDS.all_day, above) — this file imports nothing from work.ts, which reads it there too.
import { clockOf, plannedMinutesOf } from '@/lib/operations/supersession';
import { ALL_DAY_CLOCK, COVERS_ORDER_WORDS, END_TIME_REQUIRED_WORDS, clockOfRule, clockWords, compileFormToRRule, formOfRule, frequencyWords, oneOffEndKeepsSpan, ruleParts, samePartSet } from '@/lib/operations/rruleHelpers'; // SHEET-02 (2026-11-29): FREQUENCY's words; PART 2: a one-off's end keeps its span; PART 3: FREQUENCY's rule by the Expenses form's own compiler, and the create route's END TIME words; SHEET-03: COVERS TO after COVERS FROM, in the routes' own words
import { ValidationError } from '@/lib/errors/ValidationError'; // SHEET-02 (2026-11-29) (PART 3): the compiler's refusals, said as FREQUENCY's
import { isPlanFirstDay } from '@/lib/operations/removeDays'; import { routineOccurrencesOn, type RoutineDayInput } from '@/lib/operations/routineDay'; // SHEET-02b (2026-11-29): the days a rule falls on, read through the day module's anchored expansion — this file expands no schedule itself (the one-off law)
import { minutesOf } from '@/lib/calendar/day';
import { asksAmount, dayShortWords, dayTotals, deltaWords, planDollars, stopName } from '@/components/workbench/operations/day/dayCard';
// TIMESHEET-02 (2026-11-24): the day card's own vendor slot — the shape a row's record form is handed (a type; nothing of the card runs here).
import type { VendorSlot } from '@/components/workbench/operations/day/dayCard';
import { instantToZoned, zonedToInstant } from '@/lib/time';
import { isReversedPosting, linkAmountCentsOf, linkShareOfCents, type LinkedPostingRow } from '@/lib/calendar/postingAmount';
import { DEFAULT_ROUTINE_FORM, WEEKDAY_ORDER, type RoutineForm, type WeekDay } from '@/components/workbench/operations/routines/types'; // SHEET-02 (2026-11-29) (PART 3): the Expenses form's own defaults and days — FREQUENCY builds its RoutineForm from them
import type { StopBody } from '@/components/workbench/operations/stops/stopWrites'; import { LEDGER_BANDS, LEDGER_COLUMNS, LEDGER_HEAD_WORDS, headWordOf, type LedgerColumn } from '@/lib/operations/ledgerColumns'; // SHEETWORDS-01 (2026-12-21): the columns, their names and headWordOf live in the leaf that imports nothing — read here and re-exported below, on their own lines, so the file keeps its length · SHEETGROUPS-01 (2026-12-21): and the sheet's bands, read from its seven groups
// HOST-03 (2026-12-18): a hosted event's words, its one rule and a row of it as HOST-02's route answers one. That file is PURE and imports stopRecord.ts alone — it never imports this one, so the import makes no circle.
import { HOST_HEADS, HOST_MODES, HOST_WORDS, hostInput, hostPersonalWords, spotsWords, type HostMode, type HostedEventCounted } from '@/lib/operations/hostedEvents'; // HOST-05a (2026-12-19): an event as a route answers it WITH its guests counted (HostedEventCounted) — the event alone (type HostedEventRow) until then

// ── INPUT ───────────────────────────────────────────────────────────────────

/** A record as the route read it, with its plan's words: the routine (a line's through its step), its zone, its role, the line's activity and time. */
export interface LedgerRecordInput {
  readonly record: StopRecordRow;
  readonly routineId: string;
  readonly routineName: string;
  readonly zone: string;
  readonly role: string;
  /** The line's activity; null for a stepless routine. */
  readonly activity: string | null;
  /** The line's own time, 'HH:MM' (the loader's reading of a @db.Time), or null. */
  readonly timeOfDay: string | null;
  /** TIME-03: the day card's PLANNED minutes (dayCard.ts `minutes` — the one rule, supersession.ts plannedMinutesOf, SUPERSEDE-01a 2026-11-07: a line's duration_minutes; WORK-03b, a stepless routine's window length); null for a line that states none, or a stepless routine without a window. */
  readonly durationMinutes: number | null;
}

/** A chart row of the user's, its code read by the one reader (budget/reportInputs.ts readChartCode). */
export interface LedgerAccount {
  readonly entityId: string;
  readonly code: string;
  readonly name: string;
}

/** One of the user's books: its id and the entity type its codes are drawn with. */
export interface LedgerBook {
  readonly id: string;
  readonly entityType: string;
}

/** LEDGER-02: the book as a word, from the entity type — the same map accountString.ts draws the letter from (ENTITY_LETTER: personal P, sole_prop B, trading T). */
export const BOOK_WORDS = { personal: 'Personal', sole_prop: 'Business', trading: 'Trading' } as const;
export type BookWord = (typeof BOOK_WORDS)[keyof typeof BOOK_WORDS];
/** An entity type outside the three is the database's error — thrown by name, never mapped to a guess. */
export function bookWordOf(entityType: string): BookWord {
  const word = (BOOK_WORDS as Readonly<Record<string, BookWord | undefined>>)[entityType];
  if (word === undefined) throw new Error(`ledger: entity type ${JSON.stringify(entityType)} is not one of personal, sole_prop, trading — no book word for it`);
  return word;
}

/** LEDGER-03: a link as the route read it — a record's own three fields, its posting, and the link's amount by the one rule (postingAmount.ts linkAmountCentsOf — its share, SPLIT-01, else its posting's amount); null when unreadable. */
export interface LedgerLinkInput {
  readonly kind: 'routine' | 'routine_line';
  readonly targetId: string;
  /** The occurrence instant, ISO — the record's occurrence_at, byte for byte. */
  readonly instant: string;
  readonly journalEntryId: string;
  readonly amountCents: number | null; /** SPLIT-03 (2026-12-08): the whole of the posting this link is a share of; null for a whole link (postingAmount.ts linkShareOfCents). */ readonly shareOfCents: number | null;
  /** LINK-LAW-01 (ruling C): the posting is a reversal or was reversed (postingAmount.ts isReversedPosting) — it pays nothing. */
  readonly reversed: boolean;
}

/**
 * A planned_item_links row as the ledger GET reads it → the rule's input, the
 * amount by the one rule (postingAmount.ts linkAmountCentsOf — SPLIT-01, 2026-12-08: a share's cents, else LEDGER-03's amountCentsOf of the posting). ROUTINES-03
 * (Alex, 2026-10-25): moved here from the ledger route, unchanged, so the
 * routines' month route reads a link the same way — one mapper, two routes.
 * A kind the query did not ask for, or a routine kind with no instant, is the
 * database's error, thrown by name. LINK-LAW-01 (Alex, 2026-10-28, ruling C): the
 * routes select the posting's reversal state too (LINKED_POSTING_SELECT), and the
 * link says whether it was reversed — matchOf leaves a reversed one out.
 */
export function linkInputOf(row: { target_kind: string; target_id: string; target_instant: Date | null; journal_entry_id: string; share_cents: bigint | null; journal_entry: LinkedPostingRow }): LedgerLinkInput {
  if (row.target_kind !== 'routine' && row.target_kind !== 'routine_line') throw new Error(`ledger GET: link ${row.journal_entry_id} is of kind ${JSON.stringify(row.target_kind)} — the query asked for routine or routine_line`);
  if (row.target_instant === null) throw new Error(`ledger GET: link ${row.journal_entry_id} of kind ${row.target_kind} has no instant — the migration's CHECK holds one`);
  return { kind: row.target_kind, targetId: row.target_id, instant: row.target_instant.toISOString(), journalEntryId: row.journal_entry_id, amountCents: linkAmountCentsOf(row), shareOfCents: linkShareOfCents(row), reversed: isReversedPosting(row.journal_entry) };
}

/** TIMESHEET-01: a plan's key — its kind and its id, the two a record and a link address it by (the instant apart). */
export const planKeyOf = (kind: 'routine' | 'routine_line', id: string): string => `${kind}:${id}`;

/**
 * TIMESHEET-01 (Alex, 2026-11-24): EACH PLAN'S PLANNED MINUTES, BY PLAN — the rule's input for a line with no record (a
 * record carries its own, LedgerRecordInput.durationMinutes). The one planned-minutes rule (supersession.ts
 * plannedMinutesOf) over the routines the loader read (reportInputs.ts toRoutinePlanInput — the window's JSON and each
 * line's duration, carried as read): a routine's window length under the routine's key, each of its lines'
 * duration_minutes under the line's. null is STATED (a line that states none, a routine without a window), never absent:
 * the rule throws by name on a plan this map does not hold. One mapper — the answer function calls it with the routines
 * it already read (no query added), and a test builds its fixture's the same way.
 */
export function planMinutesOf(routines: readonly Pick<RoutinePlanInput, 'id' | 'startTime' | 'endTime' | 'steps'>[]): Map<string, number | null> {
  const minutes = new Map<string, number | null>();
  for (const routine of routines) {
    minutes.set(planKeyOf('routine', routine.id), plannedMinutesOf({ kind: 'routine', start_time: routine.startTime, end_time: routine.endTime }));
    for (const step of routine.steps) minutes.set(planKeyOf('routine_line', step.id), plannedMinutesOf({ kind: 'line', duration_minutes: step.durationMinutes }));
  }
  return minutes;
}

// ── TIMESHEET-03 (Alex, 2026-11-24): THE LOOK — THE PILLS AND THEIR TONES ───
//
// BOOK and ACCOUNT NAME are coloured pills; the words in them do not change. Every class string below is typed WHOLE:
// tailwind.config.ts scans src/lib, and a class assembled from parts is never compiled.

/** The app's pill (projects/TaskRowView.tsx pillClass — its shape), kept on one line. */
export const PILL_CLASS = 'inline-block px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap';
/** BOOK's tone, by the book's word — one for each word of BOOK_WORDS. */
export const BOOK_TONES: Readonly<Record<BookWord, string>> = {
  Personal: 'bg-gray-300 text-gray-900',
  Business: 'bg-violet-200 text-violet-950',
  Trading: 'bg-emerald-200 text-emerald-950',
};
/** THE WHEEL — an account's tone is the wheel's at the account's place: thirteen, in this order, repeating after its last. */
export const ACCOUNT_TONES = [
  'bg-blue-200 text-blue-950',
  'bg-orange-200 text-orange-950',
  'bg-green-200 text-green-950',
  'bg-pink-200 text-pink-950',
  'bg-teal-200 text-teal-950',
  'bg-amber-300 text-amber-950',
  'bg-purple-200 text-purple-950',
  'bg-cyan-200 text-cyan-950',
  'bg-rose-200 text-rose-950',
  'bg-lime-200 text-lime-950',
  'bg-indigo-200 text-indigo-950',
  'bg-yellow-200 text-yellow-950',
  'bg-sky-200 text-sky-950',
] as const;
/** The tone of an account no active plan uses. */
export const NEUTRAL_TONE = 'bg-gray-200 text-gray-800';

/** The answer's `tones`: an account's label, as the ACCOUNT cell prints it ("P-6150") → its place, 0, 1, 2 … among the accounts the caller's active plans use. Wire-shaped — an object of whole numbers. */
export type AccountPlaces = Readonly<Record<string, number>>;

/**
 * TIMESHEET-03 (Alex, 2026-11-24): EACH ACCOUNT'S PLACE — what an account's tone is decided by. The accounts the caller's ACTIVE
 * plans use: each routine's own code and each of its active lines' codes (a line the loader marks inactive is not one; a null code
 * is skipped), each as the label the ACCOUNT cell prints — accountString.ts deriveAccountString over the routine's book and the
 * code, the rule's own call for a row. Distinct; in ascending order of that label by plain code-unit comparison, no locale; each
 * takes its place, 0, 1, 2 … It reads nothing but the routines it is handed — no period, no row, no clock — so an account's place,
 * and its tone, do not change with the period shown. One mapper: the answer function calls it with the routines it already read
 * (no query added), as it calls planMinutesOf.
 */
export function accountPlacesOf(routines: readonly Pick<RoutinePlanInput, 'entityType' | 'coaCode' | 'steps'>[]): AccountPlaces {
  const labels = new Set<string>();
  for (const routine of routines) {
    if (routine.coaCode !== null) labels.add(deriveAccountString({ entityType: routine.entityType, code: routine.coaCode }));
    for (const step of routine.steps) {
      // An active line: absent means active (the loader filters on the server), false is honoured — days.ts RoutineLinePlanInput.
      if (step.isActive === false || step.coaCode === null) continue;
      labels.add(deriveAccountString({ entityType: routine.entityType, code: step.coaCode }));
    }
  }
  const places: Record<string, number> = {};
  [...labels].sort(cmp).forEach((label, place) => { places[label] = place; });
  return places;
}

/** An account's place among the places handed in — null when no active plan uses the account. */
export const placeOf = (places: AccountPlaces, label: string): number | null => (Object.prototype.hasOwnProperty.call(places, label) ? places[label] : null);

/**
 * THE TONE OF A PLACE: the wheel's at that place, the wheel repeating after its last (the fourteenth account is back on the first
 * tone); an account with no place — no active plan uses it — takes the neutral tone. A place that is no whole number 0 or above is
 * the read's error, thrown by name, never drawn in some tone.
 */
export function toneOfPlace(place: number | null): string {
  if (place === null) return NEUTRAL_TONE;
  if (!Number.isInteger(place) || place < 0) throw new Error(`ledger: ${JSON.stringify(place)} is no place — an account's place is a whole number, 0 or above`);
  return ACCOUNT_TONES[place % ACCOUNT_TONES.length];
}

/** BOOK's pill: its classes, toned by the row's book — null when the row has no book (the cell prints its blank, no pill). */
export const bookPillClassOf = (row: Pick<LedgerSheetRow, 'book'>): string | null => (row.book === null ? null : `${PILL_CLASS} ${BOOK_TONES[row.book]}`);
/** ACCOUNT NAME's pill: its classes, toned by the account's place — null when the cell has no name (its blank, no pill). The account is the label the ACCOUNT cell prints. */
export const accountPillClassOf = (row: Pick<LedgerSheetRow, 'coa'>, places: AccountPlaces): string | null =>
  (row.coa === null || row.coa.name === null ? null : `${PILL_CLASS} ${toneOfPlace(placeOf(places, row.coa.account))}`);

/** THE TINT'S LEGEND — one line above the table: the tinted cells (BUDGET, VARIANCE, MATCH, UNDER / OVER) are the ones nobody types on a row. */
export const NOT_TYPED_WORDS = 'not typed on a row — from your plan, from Books, or worked out';

/**
 * TIMESHEET-04b (Alex, 2026-11-27): A PLAN-VENDOR ROW AS THE LEDGER READS IT — the Budget's own row (planLines.ts PlanVendorRow,
 * unchanged: the Budget, Expenses, bill pay and the month read it as they did) and the two things the sheet prints beside it: the
 * row's planned items (planned_item_vendors.items) and its vendor's Instagram tag (operations_vendor_directory.instagram_tag). null
 * is none for both — stated, never absent. VIA-01 (Alex, 2026-11-30): and its BOOKED VIA — who was paid when it is not the vendor
 * (planned_item_vendors.booked_via_id), with that vendor's name and tag; null is booked direct. PLANWHY-01 (Alex, 2026-12-04): and its WHY — why the place
 * was picked (planned_item_vendors.why), the one line the row holds; null is none said.
 */
export type LedgerVendorRow = PlanVendorRow & { readonly items: string | null; readonly vendor: PlanVendorRow['vendor'] & { readonly instagram_tag: string | null }; readonly booked_via_id: string | null; readonly booked_via: LedgerVendorFacts | null; readonly why: string | null };
/** VIA-01 (2026-11-30): a vendor of the directory as a vendor row's booked via is read — its id, its name, its tag. */
export interface LedgerVendorFacts {
  readonly id: string;
  readonly vendor_name: string;
  readonly instagram_tag: string | null;
}
/** VIA-01 (2026-11-30): a vendor row's booked via as the ledger holds it — none, the vendor it names with its name and tag, or the words why the read cannot say: a row handed without it, or naming one it did not carry. */
function viaHeldOf(v: LedgerVendorRow): { readonly via: LedgerVendorFacts | null } | { readonly unread: string } {
  const read = v as { readonly booked_via_id?: string | null; readonly booked_via?: LedgerVendorFacts | null };
  if (read.booked_via_id === undefined || read.booked_via === undefined) return { unread: `its vendor row ${v.id} was read without its booked via — the read selects booked_via_id and booked_via` };
  if (read.booked_via_id === null) return read.booked_via === null ? { via: null } : { unread: `its vendor row ${v.id} carries booked via ${read.booked_via.id} and names none` };
  if (read.booked_via === null || read.booked_via.id !== read.booked_via_id) return { unread: `its vendor row ${v.id} names booked via ${read.booked_via_id}, which the read did not carry` };
  return { via: read.booked_via };
}

/** COALEVELS-01 (Alex, 2026-11-27): A SUB-ACCOUNT AS THE LEDGER IS HANDED IT — its account by the book and the code (as LedgerAccount names an account), its own two-digit code (`sub`), and its name. The active ones only: a retired one codes no row. */
export interface LedgerSubAccount {
  readonly entityId: string;
  readonly code: string;
  readonly sub: string;
  readonly name: string; readonly whatsapp: string | null; // STOPPAGE-01 (Alex, 2026-12-21): and its WhatsApp group link — the one its owner set to be shown on every Join me card of the TYPE (src/lib/coa/whatsappLink.ts), or null: none; on this line, so no line below moves
}

export interface LedgerInput {
  readonly from: string;
  readonly to: string;
  /** The route's clock, read once — "already past" is against it. */
  readonly now: Date;
  readonly records: readonly LedgerRecordInput[];
  /** LEDGER-03: the caller's planned_item_links of a routine kind in the records' window. */
  readonly links: readonly LedgerLinkInput[];
  /** HOST-03 (Alex, 2026-12-18): the caller's hosted events whose occurrence lies in the records' window, each as HOST-02's route answers one (hostedEvents.ts HostedEventRow). Required — an empty list says there are none. */
  readonly hosts: readonly HostedEventCounted[]; // HOST-05a (2026-12-19): each with its guests counted, going and applied (hostedEvents.ts HostedEventCounted) — as a route answers one alone, the line above says, until then
  /** buildRoutineBudgetLines over [from, to] — the routines' lines as they stand today. */
  readonly lines: readonly BudgetLine[];
  /** PASTE-03 (Alex, 2026-11-28): buildRoutineOpenLines over [from, to] — the occurrences of the lines that name their account and NO amount (openLines.ts). They hold no cents: a row on one prints BUDGET blank. Required — an empty list says there are none. */
  readonly open: readonly OpenLine[];
  /** What the two builders could not place in the span — the Budget's and, PASTE-03, the open occurrences' — together. */
  readonly notPlaced: readonly NotPlaced[];
  /** The loader's routines by id — the plan lines' words (planLines.ts). */
  readonly routines: ReadonlyMap<string, RoutineWords>;
  /** Routine id → role, for the lines: an all-day line is in the plan, not a stop. */
  readonly roles: ReadonlyMap<string, string>;
  /** COALEVELS-01 (2026-11-27): routine id → its Location (locationClass.ts — travel, homebase, or null: not said), for EVERY routine a line can be of. A routine it does not hold is this rule's error, thrown by name. */
  readonly locations: ReadonlyMap<string, LocationClass | null>;
  /** EDIT-01 (Alex, 2026-11-28): routine id → whether it is a one-off (rruleHelpers.ts isOnceRRule over its rule), for EVERY routine a line can be of — what a row's plan cells may change (`editing`). A routine it does not hold is this rule's error, thrown by name. */
  readonly once: ReadonlyMap<string, boolean>;
  /** EDIT-02 (Alex, 2026-11-28): routine id → its own clock, START and END as the routine row holds them (routineClocksOf — 'HH:MM', or null where it states none), for EVERY routine a line can be of: what a repeating plan's START sends its END with. A routine it does not hold is this rule's error, thrown by name. */
  readonly clocks: ReadonlyMap<string, LedgerRoutineClock>;
  /** SHEET-02 (Alex, 2026-11-29): routine id → its schedule as the routine row holds it (routineSchedulesOf — its rule, its first and its last day), for EVERY routine a line can be of: a row's END DATE, RECURRING and FREQUENCY. A routine it does not hold is this rule's error, thrown by name. */
  readonly schedules: ReadonlyMap<string, LedgerSchedule>;
  /** COALEVELS-01 (2026-11-27): the caller's active sub-accounts — a row's TYPE is the one of its line's account whose name is the stop's. */
  readonly subAccounts: readonly LedgerSubAccount[];
  /** TIMESHEET-01: plan key (planKeyOf) → the plan's planned minutes by the one rule (planMinutesOf) — a sheet row with no record prints them. null is stated, never absent. */
  readonly minutes: ReadonlyMap<string, number | null>;
  /** The caller's plan-vendor rows: every every-occurrence row, and the occurrence rows in the span's window. TIMESHEET-04b (2026-11-27): each with its planned items and its vendor's tag (LedgerVendorRow; PlanVendorRow until then). */
  readonly vendors: readonly LedgerVendorRow[];
  /** ROWPLACE-01 (Alex, 2026-11-30): routine id → its own place as stored (operations_routines.place — one string, or null: none), for EVERY routine a line can be of — a row's CITY · REGION · COUNTRY. A routine it does not hold is this rule's error, thrown by name. No trip is read for a row's place: `stays` stood here until then, and a row took the trip covering its day. */
  readonly places: ReadonlyMap<string, string | null>;
  /** ITEMS-01 (Alex, 2026-12-01): line id → the line's own ITEMS as stored (operations_routine_steps.items — a text, or null: none), for EVERY active line a row can be of — a row of a line that keeps them prints them, on every day of its plan. A line it does not hold is this rule's error, thrown by name. */
  readonly lineItems: ReadonlyMap<string, string | null>;
  readonly accounts: readonly LedgerAccount[];
  readonly books: readonly LedgerBook[];
}

// ── OUTPUT ──────────────────────────────────────────────────────────────────

/** Why BUDGET is what it is: the one line at this stop; none of its kind, id and instant; or two (named, never one picked). */
export type BudgetState = 'matched' | 'none' | 'doubled';

export interface LedgerCoa {
  /** The code with its book's letter (accountString.ts) — "P-5100". */
  readonly account: string;
  /** The account's name when the user's chart has it. */
  readonly name: string | null;
}

/** LEDGER-03: a record's address — what a link is keyed by, and the picker's props. */
export interface LedgerAddress {
  readonly kind: 'routine' | 'routine_line';
  readonly id: string;
  readonly instant: string;
}

/** LEDGER-03: the postings linked to a record. cents: the readable amounts summed (null when none could be read); unreadable: how many carry no readable amount — never summed as zero. */
export interface LedgerMatch {
  readonly cents: number | null;
  /** The postings that enter the match — LINK-LAW-01: a reversed one does not. */
  readonly postings: number;
  readonly unreadable: number;
  /** LINK-LAW-01 (ruling C): linked postings left out because they are a reversal or were reversed — counted, never summed. */
  readonly reversed: number; /** SPLIT-03 (2026-12-08): the wholes of the paying postings this record holds a share of, in the links' order; [] when it holds none (a reversed share pays nothing and is left out, as its amount is). */ readonly splitOf: readonly number[];
}

/**
 * COALEVELS-01 (Alex, 2026-11-27): A ROW'S ACCOUNT, LEVEL BY LEVEL — each level's own code, and the whole code they render.
 *   entity:   the book's letter (accountString.ts entityLetter) — null for a book type that draws none.
 *   location: the code of the row's Location (locationClass.ts LOCATION_CODES) — null when its routine says none.
 *   category: the line's chart code.
 *   type:     the code of the sub-account of that account whose name is the stop's — null when the account holds none of that name.
 *   code:     the levels together (deriveAccountString) — a level that is null is left out, never an invented segment.
 */
export interface LedgerSegments {
  readonly entity: string | null;
  readonly location: string | null;
  readonly category: string;
  readonly type: string | null;
  readonly code: string;
}

/** SHEET-02 (Alex, 2026-11-29): RECURRING's two words — a plan that happens once (rruleHelpers.ts isOnceRRule, LedgerInput.once), or one that repeats. */
export const ONE_TIME_WORDS = 'one-time';
export const RECURRING_WORDS = 'recurring';
export type RecurringWord = typeof ONE_TIME_WORDS | typeof RECURRING_WORDS;

/**
 * HOST-03 (Alex, 2026-12-18): A ROW'S HOSTED EVENT — the event at the row's own address (hostedEvents.ts): its mode, how many may come, the instant
 * to answer by, and the host's invite; null where the event says none. The instant is carried twice: as ISO text, and on the row's own clock — its
 * routine's zone (lib/time.ts instantToZoned) — the day and the clock RSVP BY prints and its box opens with. Wire-shaped: strings, numbers and nulls.
 */
export interface LedgerHost {
  readonly mode: HostMode; readonly id: string; readonly going: number; readonly applied: number; // HOST-05a (2026-12-19): and the event's id, and its guests counted by their status — going (in and accepted) and applied (hostedEvents.ts hostedCountsOf); nothing else of a guest. The mode alone stood on this line until then
  readonly spots: number | null;
  /** The instant to answer by, ISO text; null: none. */
  readonly rsvpBy: string | null;
  /** That same instant on the row's own clock — 'YYYY-MM-DD' and 'HH:MM' in its routine's zone; null with no rsvpBy. */
  readonly rsvpByAt: { readonly date: string; readonly time: string } | null;
  readonly invite: string | null; readonly whatsapp: string | null; // STOPPAGE-01 (Alex, 2026-12-21): and the WhatsApp group link of the row's TYPE — the one its owner set to be shown to everyone (LedgerSubAccount.whatsapp), handed by the read that gives the row its TYPE (segmentsOf's join, typeLinkOf) — or null: the row has no TYPE, or its TYPE holds none; on this line, so no line below moves
}

export interface LedgerRow {
  /** The record's id. */
  readonly id: string;
  /** The card's key for the record (stopRecord.ts recordKey). */
  readonly key: string;
  /** LEDGER-03: the record's own (kind, target_id, occurrence_at). */
  readonly address: LedgerAddress;
  /** LEDGER-03: the books' link, joined by address; null when no posting is linked. */
  readonly match: LedgerMatch | null;
  /** The record's local day, 'YYYY-MM-DD'. */
  readonly day: string;
  /** The stop's clock, as the card prints it (the line's own time, else the occurrence's) — the order within a day. */
  readonly time: string | null;
  /** ROWPLACE-01 (Alex, 2026-11-30): its record's routine's own place, split (placeParts); null when that routine holds none — the covering stay's place until then. */
  readonly place: PlaceParts | null;
  /** LEDGER-02: the matched line's book as a word; null when no line matched. */
  readonly book: BookWord | null;
  /** COALEVELS-01 (2026-11-27): the matched line's routine's Location; null when that routine says none, or no line matched. */
  readonly location: LocationClass | null;
  /** COALEVELS-01 (2026-11-27): the matched line's account, level by level; null when no line matched. */
  readonly segments: LedgerSegments | null;
  readonly coa: LedgerCoa | null;
  readonly vendor: string | null;
  /** TIMESHEET-04b (2026-11-27): the matched line's vendor's Instagram tag, without its @ (the cell prints it with — tagCellWords); null with no line, no vendor, or a vendor that has none. */
  readonly instagramTag: string | null;
  /** VIA-01 (Alex, 2026-11-30): BOOKED VIA — who was paid when it is not the vendor: the matched line's vendor row's booked via, its name; null with no line, no vendor, or booked direct. */
  readonly bookedVia: string | null;
  /** VIA-01: that booked via's own Instagram tag, without its @; null with no booked via, or one that has none. */
  readonly bookedViaTag: string | null;
  /** PLANWHY-01 (Alex, 2026-12-04): WHY — why the place was picked: the matched line's vendor row's why, at that row's own grain, as its vendor is read — the record's plan's; null with no line, no vendor, or none said. */
  readonly why: string | null;
  /** HOST-03 (Alex, 2026-12-18): the hosted event at this row's own address (kind, id, instant) — what HOST · SPOTS · RSVP BY · INVITE print; null: the row hosts none. */
  readonly host: LedgerHost | null;
  /** The card's bold name (stopName). LEDGER-04 (Alex, 2026-10-20): printed under SUB ACCOUNT NAME — the stop's name IS the sub-account's (numbered later, SUBACCT-01). The field keeps its name; the route's payload is unchanged. */
  readonly description: string;
  readonly rating: number | null;
  /** The record's note (280). LEDGER-04 (Alex, 2026-10-20): printed under DESCRIPTION — what was ordered. The field keeps its name. */
  readonly note: string | null;
  /** TIMESHEET-04b (2026-11-27): the record's notes (stopRecord.ts NOTES_MAX) — printed under NOTES; null with none. */
  readonly notes: string | null;
  /** RECWHAT-01 (Alex, 2026-12-05): what got done at the stop, in his own words (stopRecord.ts WHAT_MAX) — the record's, printed under WHAT; null with none. */
  readonly what: string | null;
  /** The matched line's cents — the card's BUDGET cell; null when none. */
  readonly cents: number | null;
  readonly budgetState: BudgetState;
  readonly outcome: StopOutcome;
  readonly actualCents: number | null;
  /** LEDGER-02: actualCents − cents when both are known; null otherwise — never 0 for a blank. */
  readonly varianceCents: number | null;
  /** TIME-03: PLANNED MIN — the day card's `minutes` (the one rule, supersession.ts plannedMinutesOf — SUPERSEDE-01a, 2026-11-07: a line's duration_minutes; WORK-03b, a stepless routine's window length); null for a line that states none or a stepless routine without a window. */
  readonly plannedMinutes: number | null;
  /** TIME-03: LOGGED MIN — the record's actual_minutes (the day card's `actualMinutes`); null when none was typed at the stop. */
  readonly loggedMinutes: number | null;
  /**
   * SHEET-02 (Alex, 2026-11-29): END DATE — the day the row ends (endDayOf): its one-off's end_date when that is later than its day; else its day,
   * or the next day when its END TIME is before its START TIME; a record with no plan line, its day. 'YYYY-MM-DD'. The two minutes fields above
   * stay where other code reads them — END TIME is worked out from the planned, the record form writes the logged — and no column prints them.
   */
  readonly endDay: string;
  /** SHEET-02: RECURRING — its plan's, one-time or recurring; null with no plan line ("—"). */
  readonly recurring: RecurringWord | null;
  /** SHEET-02: FREQUENCY — a recurring plan's, in the Expenses table's own words (rruleHelpers.ts frequencyWords); null on a one-time row or with no plan line ("—"). */
  readonly frequency: string | null;
  /** SHEET-03 (Alex, 2026-11-29): COVERS FROM and COVERS TO — the matched line's plan's booking days; null with none, or with no plan line ("—"). DAYS and DAILY COST are worked out from them (coversDaysOf, dailyCostCentsOf). */
  readonly covers: LedgerCovers | null;
}

// ── TIMESHEET-01 (Alex, 2026-11-24): THE SHEET'S ROW ────────────────────────

/** WENT's two words of its own; "skipped" and "not recorded" are the stop record's (stopRecord.ts SKIPPED_WORD, NOT_RECORDED_WORDS — the card's words, reused). */
export const WENT_WORD = 'went';
export const PLANNED_WORD = 'planned';
/** What WENT says of a line the sheet lists: its record is done · its record is skipped · no record and the occurrence is at or after the clock handed in · no record and it is before it. */
export type Went = typeof WENT_WORD | typeof SKIPPED_WORD | typeof PLANNED_WORD | typeof NOT_RECORDED_WORDS;
/**
 * TIMESHEET-02 (Alex, 2026-11-24): why a plan row takes no record — one sentence per cause, and its WENT is blank. Two are the stops
 * route's own refusals, read where the route reads them (stopRole.ts NOT_A_STOP_RECORD_WORDS — the line is all day; stopRecord.ts
 * LINES_WORDS — a routine's own line while the routine has an active line). The two below are this file's: the row's address is not
 * its alone. A recorded expense that could not be joined to one line holds the same key; or another plan line of the sheet stands at
 * the same (kind, id, instant). Both hold → the first.
 */
export const RECORD_ON_OWN_ROW_WORDS = "this stop's record is on its own row — it could not be joined to one plan line";
export const TWO_LINES_NO_RECORD_WORDS = 'two plan lines stand at this stop — neither is taken, so this row takes no record';
/**
 * EDIT-01 (Alex, 2026-11-28): why a row has no plan line to change — one sentence per cause, the row's entry in `editing` (LedgerEditing).
 * A recorded row joined to no line (its budgetState 'none' — the record the sentence above says is on its own row); and two plan lines at
 * the row's stop — a recorded row 'doubled', or a plan row whose address is not its alone.
 */
export const NO_PLAN_LINE_WORDS = 'no plan line is joined to this record — it has no plan to change here';
export const TWO_LINES_NO_PLAN_WORDS = "two plan lines stand at this stop — neither is this row's alone, so no plan is changed here";

/**
 * A PLAN LINE OF THE PERIOD WITH NO RECORD ON IT — the plan, and null where a record would be. The fields are LedgerRow's,
 * under LedgerRow's names, so every cell, filter, sort, total and CSV field reads either row by the one spec; the ones only
 * a record fills are typed null here (never 0, never a guess), and `id` — the record's id — is null: that is how the two are
 * told apart. A plan line always has its book and its account; its cents when its line names an amount — null on a line that names none (PASTE-03).
 */
export interface LedgerPlanRow {
  /** No record. */
  readonly id: null;
  /**
   * The row's own key — its line's key (lineKey: what a record at this occurrence would carry). Where that key is not its
   * alone — two plan lines at one stop, or a record that could not be joined to a line holds it — the row's count among the
   * rows without a record at that key is appended ("…#1", "…#2"), so every row of the sheet has a key of its own.
   */
  readonly key: string;
  /** The line's own (kind, id, instant) — what a link is keyed by; "link" stands on a row with no record. */
  readonly address: LedgerAddress;
  /** The books' link at that address; null when no posting is linked. */
  readonly match: LedgerMatch | null;
  /** The line's day (the occurrence's local day in the routine's zone — the Budget's), 'YYYY-MM-DD'. */
  readonly day: string;
  /** The line's clock by the rule `rows` uses (the line's own time, else the occurrence's local time in the routine's zone); null on an all-day line — a charge on a date has no clock. */
  readonly time: string | null;
  readonly place: PlaceParts | null;
  readonly book: BookWord;
  /** COALEVELS-01 (2026-11-27): the line's routine's Location; null when that routine says none. */
  readonly location: LocationClass | null;
  /** COALEVELS-01 (2026-11-27): the line's account, level by level. A plan row always holds them; the field's type is the recorded row's, so a reader asks either row the one question. */
  readonly segments: LedgerSegments | null;
  readonly coa: LedgerCoa;
  /** The planned vendor, by the plan's one grain. */
  readonly vendor: string | null;
  /** TIMESHEET-04b (2026-11-27): that vendor's Instagram tag, without its @; null with no vendor, or a vendor that has none. */
  readonly instagramTag: string | null;
  /** VIA-01 (Alex, 2026-11-30): BOOKED VIA — that vendor row's booked via, its name, at the plan's one grain as its vendor is; null with no vendor, or booked direct. */
  readonly bookedVia: string | null;
  /** VIA-01: that booked via's own Instagram tag, without its @; null with no booked via, or one that has none. */
  readonly bookedViaTag: string | null;
  /** PLANWHY-01 (Alex, 2026-12-04): WHY — why the place was picked: that vendor row's why, at the plan's one grain as its vendor is; null with no vendor, or none said. */
  readonly why: string | null;
  /** HOST-03 (Alex, 2026-12-18): the hosted event at this row's own address (kind, id, instant) — what HOST · SPOTS · RSVP BY · INVITE print; null: the row hosts none. */
  readonly host: LedgerHost | null;
  /** The card's bold name (stopName) — printed under SUB ACCOUNT NAME, as a recorded row's. */
  readonly description: string;
  readonly rating: null;
  readonly note: null;
  /** TIMESHEET-04b (2026-11-27): what is planned to be had at this stop — the items the plan's vendor row holds at that row's own grain (every occurrence, or this one); null with no vendor, or a vendor row that holds none. Printed under DESCRIPTION while the row has no record (descriptionOf). ITEMS-01 (Alex, 2026-12-01): on a row of a line that keeps its own ITEMS, the line's — the same on every day of its plan; never both (itemsAt says where). */
  readonly plannedItems: string | null;
  /** ITEMS-01 (Alex, 2026-12-01): where those ITEMS are kept — 'line': the line's own (the plan's, the same on every day); 'vendor': its vendor row's, at that row's own grain; null: nowhere yet. The ITEMS cell writes them where they are (itemsOnLine). */
  readonly itemsAt: LedgerItemsAt;
  /** TIMESHEET-04b (2026-11-27): notes are a record's — a row with no record has none. */
  readonly notes: null;
  /** RECWHAT-01 (2026-12-05): a what is a record's — a row with no record has none. */
  readonly what: null;
  /** The line's cents — BUDGET. PASTE-03 (2026-11-28): null on a line that names its account and no amount — a stop with no budget; never 0 for a blank (`number` until then). */
  readonly cents: number | null;
  readonly outcome: null;
  readonly actualCents: null;
  readonly varianceCents: null;
  /** PLANNED MIN — the plan's, by the one rule (LedgerInput.minutes). */
  readonly plannedMinutes: number | null;
  readonly loggedMinutes: null;
  /** SHEET-02 (2026-11-29): END DATE, RECURRING and FREQUENCY, as a recorded row's — a plan row always has its plan, so RECURRING is never blank. */
  readonly endDay: string;
  readonly recurring: RecurringWord;
  readonly frequency: string | null;
  /** SHEET-03 (2026-11-29): its plan's booking days, as a recorded row's. */
  readonly covers: LedgerCovers | null;
  /** The line's routine is all day (stopRole.ts — a charge on a date, not a stop): START says so, END and WENT are blank, and it takes no record. */
  readonly allDay: boolean;
  /** planned · not recorded, against the clock handed in — on a row that takes a record. TIMESHEET-02 (2026-11-24, ruling A): null on every row that takes none — an all-day line, a routine's own line while the routine has lines, an address that is not the row's alone (`recording` says which, in words). */
  readonly went: typeof PLANNED_WORD | typeof NOT_RECORDED_WORDS | null;
}

/** A row of the sheet: a recorded expense — the row of `rows`, itself — or a plan line with no record. `id === null` is the plan line. */
export type LedgerSheetRow = LedgerRow | LedgerPlanRow;
/** ITEMS-01 (Alex, 2026-12-01): where a plan row's ITEMS are kept — its line, its vendor row, or nowhere yet (null). */
export type LedgerItemsAt = 'line' | 'vendor' | null;

// ── TIMESHEET-02 (Alex, 2026-11-24): WHAT A ROW'S RECORD FORM IS GIVEN ──────

/** Why a recorded row has no plan line to plan a vendor on — one sentence per cause (its budgetState: 'none', 'doubled'). */
export const NO_LINE_NO_VENDOR_WORDS = 'no budget line matches this record — a vendor is planned on a line';
export const DOUBLED_NO_VENDOR_WORDS = 'two plan lines stand at this stop — neither is taken, so no vendor is planned here';

/**
 * A SHEET ROW'S ENTRY IN `recording` — whether the row takes a record and, when it does, everything its form is given, so a form
 * opens with no read. `takes: false` carries the one sentence saying why (the row's WENT is blank). `takes: true` carries the
 * stop's planned instant (ISO text — the day card's own rule: a line whose step states a time of day → that clock on the row's day
 * in the routine's zone; else the occurrence's instant itself), the row's record as the stops GET answers it (null on a plan row),
 * and the day card's own vendor slot: { kind: 'box', line } with the plan line as the Budget holds it — the plan row's own line, a
 * recorded row's matched line — or { kind: 'reason', words } on a recorded row with no line to plan on. Wire-shaped: strings,
 * numbers, booleans and nulls.
 */
export type LedgerRecording =
  | { readonly takes: false; readonly words: string }
  | { readonly takes: true; readonly plannedAt: string; readonly held: StopRecordRow | null; readonly vendor: VendorSlot };
/** The entry of a row that takes a record — what the form and its rule are handed. */
export type LedgerRecordingTaken = Extract<LedgerRecording, { readonly takes: true }>;

/**
 * EDIT-01 (Alex, 2026-11-28): A SHEET ROW'S ENTRY IN `editing` — what its cells can change, beside its entry in `recording`.
 * `plan: true` on a row with its plan line (a plan row, or a recorded row joined to one line): the line's routine and the line itself,
 * read from the line's occurrence key (days.ts readOccurrenceKey — lineId null on a routine's own line); whether that routine is a
 * one-off (LedgerInput.once); its name; the line's book; and the vendor planned at the row by the plan's one grain, as the row's VENDOR
 * is read — `every` when it is the plan's vendor for every occurrence — or null. `plan: false` carries the one sentence saying why the
 * row has no plan line to change. Wire-shaped: strings, booleans and nulls.
 *   EDIT-02 (Alex, 2026-11-28): both carried the row's TRIP — the stay covering its day — until ROWPLACE-01 (Alex, 2026-11-30): a row's CITY · REGION ·
 * COUNTRY are its routine's own (LedgerInput.places), written by its plan's cells; `plan: true` carries its routine's own clock too — START and END as the routine row holds them
 * (LedgerInput.clocks), what a repeating plan's START sends its END with. EDIT-04 (2026-11-29): and the row's CATEGORY — its line's code, what CATEGORY's box opens with.
 *   SHEET-02b (2026-11-29): and its routine's zone (LedgerInput.routines) — the zone its rows' days and clocks are read in, and FREQUENCY's rule with them (firstRuleDay).
 */
export interface LedgerEditingVendor {
  readonly id: string;
  readonly name: string;
  readonly every: boolean;
  /** VIA-01 (Alex, 2026-11-30): the vendor row's booked via — what BOOKED VIA and its tag write, and what VENDOR may not be — or null: booked direct. */
  readonly via: { readonly id: string; readonly name: string } | null;
}
// ROWPLACE-01 (2026-11-30): LedgerEditingTrip stood here — the trip of a row's day (its covering stay); no cell writes a trip now.
/** EDIT-02 (2026-11-28): a routine's own clock as its row holds it — 'HH:MM', or null where it states none. */
export interface LedgerRoutineClock {
  readonly start: string | null;
  readonly end: string | null;
}
export type LedgerEditing =
  | { readonly plan: true; readonly routineId: string; readonly lineId: string | null; readonly once: boolean; readonly routineName: string; readonly entityId: string; readonly vendor: LedgerEditingVendor | null; readonly start: string | null; readonly end: string | null; readonly category: string; readonly schedule: LedgerSchedule; readonly zone: string }
  | { readonly plan: false; readonly words: string };
// ROWPLACE-01 (2026-11-30): editingTripOf stood here — both entries carried the row's trip until then.
/** EDIT-02 (2026-11-28): each routine's own clock, by its id — the @db.Time's JSON read for its HH:MM (supersession.ts clockOf), null where the routine states none. The answer builds LedgerInput.clocks from the routines it already read. */
export const routineClocksOf = (routines: readonly Pick<RoutinePlanInput, 'id' | 'startTime' | 'endTime'>[]): ReadonlyMap<string, LedgerRoutineClock> =>
  new Map(routines.map((r): [string, LedgerRoutineClock] => [r.id, { start: r.startTime === null ? null : clockOf(r.startTime), end: r.endTime === null ? null : clockOf(r.endTime) }]));
/** SHEET-02 (2026-11-29): a routine's schedule as its row holds it — its rule, and its first and last day ('YYYY-MM-DD', or null where it states none). */
export interface LedgerSchedule {
  readonly rrule: string;
  readonly startDate: string | null;
  readonly endDate: string | null;
  /** SHEET-03 (2026-11-29): and its booking days, or null. */
  readonly covers: LedgerCovers | null;
  /** TIDY-01 (2026-11-29): and its removed days ('YYYY-MM-DD' — ROW-01's removed_days, as its routine row holds them): the days its first day skips (isPlanFirstDayOf). */
  readonly removedDays: readonly string[];
}
/** SHEET-03 (Alex, 2026-11-29): a booking's days — COVERS FROM and COVERS TO, 'YYYY-MM-DD' (budget/days.ts RoutinePlanInput's covers). */
export interface LedgerCovers {
  readonly from: string;
  readonly to: string;
}
/** SHEET-02 (2026-11-29): each routine's schedule, by its id. The answer builds LedgerInput.schedules from the routines it already read — no query added. */
export const routineSchedulesOf = (routines: readonly Pick<RoutinePlanInput, 'id' | 'scheduleRrule' | 'startDate' | 'endDate' | 'covers' | 'removedDays'>[]): ReadonlyMap<string, LedgerSchedule> =>
  new Map(routines.map((r): [string, LedgerSchedule] => [r.id, { rrule: r.scheduleRrule, startDate: r.startDate, endDate: r.endDate, covers: r.covers, removedDays: r.removedDays }]));
/** The entry of a row with its plan line. */
export type LedgerEditingPlan = Extract<LedgerEditing, { readonly plan: true }>;

/** START: 'all day' on an all-day line (the one word — stopRole.ts ROLE_SHORT_WORDS.all_day; TIMESHEET-02, 2026-11-24: work.ts's until then); else the row's clock, 'HH:MM'; null when the row has none. */
export const startOf = (row: LedgerSheetRow): string | null => (row.id === null && row.allDay ? ROLE_SHORT_WORDS.all_day : row.time);

const DAY_MINUTES = 24 * 60;
/** Minutes past midnight of a row's clock ('HH:MM' — the loader's reading of a @db.Time, or lib/time.ts instantToZoned's); a text that is no clock is the read's error, thrown by name. */
const clockMinutesOf = (clock: string): number => {
  const minutes = minutesOf(clock);
  if (minutes === null) throw new Error(`ledger: ${JSON.stringify(clock)} is not a clock — a stop's time is HH:MM`);
  return minutes;
};
/**
 * END: START plus the row's planned minutes, 'HH:MM', when both are known — the clock wraps past midnight (22:00 and 240
 * minutes ends 02:00). null on an all-day line, with no clock, or when the minutes are not stated. Minutes that are not a
 * whole number 0 or above are the database's error (minutesCellWords' own refusal), never drawn.
 */
export function endOf(row: LedgerSheetRow): string | null {
  if (row.id === null && row.allDay) return null;
  return endClockOf(row.time, row.plannedMinutes);
}
/** END's clock — START plus the planned minutes, wrapped past midnight: the rule endOf reads a row by, and SHEET-02's END DATE reads a row's two clocks by while the row is built. null when either is not stated. */
export function endClockOf(time: string | null, minutes: number | null): string | null {
  if (time === null || minutes === null) return null;
  if (!Number.isInteger(minutes) || minutes < 0) throw new Error(`ledger: minutes are a whole number of minutes, not ${minutes}`);
  const end = (clockMinutesOf(time) + minutes) % DAY_MINUTES;
  return clockWords({ hour: Math.floor(end / 60), minute: end % 60 });
}
/**
 * SHEET-02c (Alex, 2026-11-29 — a stop may run past a day):
 * A ONE-TIME ROW'S LENGTH, in whole minutes on the clock, from START DATE at START TIME to END DATE at END TIME — (END DATE − START DATE)
 * days × 1,440 + (END − START). On one day (END DATE its START DATE; a blank one is read as its START DATE by the caller) it is minutesFromTo's: an
 * END before its START ends the next day, an END equal to its START is 0 — refused by the callers (END_AT_START_WORDS). On a later day it is that
 * sum, never 0: equal clocks are whole days. No cap at a day — a line's minutes have none. An END DATE before its START DATE is refused by the
 * callers first (endDateBeforeWords); handed here, it is this file's error, thrown by name.
 */
export function lengthMinutesOf(startDay: string, start: string, endDay: string, end: string): number {
  if (endDay < startDay) throw new Error(`ledger: ${headWordOf('endDate')} ${endDay} is before ${headWordOf('date')} ${startDay} — a stop's length runs forward`);
  if (endDay === startDay) return minutesFromTo(start, end);
  return (spanDays(startDay, endDay) - 1) * DAY_MINUTES + clockMinutesOf(end) - clockMinutesOf(start);
}
/** SHEET-02c (2026-11-29): its reverse, for a row with a START and minutes — END TIME as endClockOf gives it, and END DATE the day START's clock plus its minutes reaches: ⌊(START + minutes) / 1,440⌋ days after its day. */
export function lengthEndOf(day: string, start: string, minutes: number): { readonly endDay: string; readonly end: string } {
  const end = endClockOf(start, minutes);
  if (end === null) throw new Error(`ledger: ${headWordOf('start')} ${start} and ${minutes} minutes read no ${headWordOf('end')}`);
  return { endDay: shiftDay(day, Math.floor((clockMinutesOf(start) + minutes) / DAY_MINUTES)), end };
}
/**
 * SHEET-02 (Alex, 2026-11-29 — "A flight can take off on one day, and land on another. A hotel can be booked for over a month!"): END DATE, the
 * day the row ends. SHEET-02c (2026-11-29): a row with a START and minutes ends on the day its length reaches (lengthEndOf) — its length, not its
 * one-off's stored end_date; the next day when its END TIME is before its START TIME is that rule's one-day case. A row with no length (a charge;
 * no END TIME) as before: a one-off's later end_date, else its day. `minutes` are the row's planned minutes, null when not stated; `oneOffEnd` its
 * one-off's end_date, null on a repeating plan. (Until SHEET-02c it read the row's two clocks, and a one-off's later end_date came first.)
 */
export function endDayOf(day: string, start: string | null, minutes: number | null, oneOffEnd: string | null): string {
  if (start !== null && minutes !== null) return lengthEndOf(day, start, minutes).endDay;
  return oneOffEnd !== null && oneOffEnd > day ? oneOffEnd : day;
}

/** WENT: a recorded row by its outcome — went (done) or skipped; a plan row by what the rule found against its clock — planned or not recorded; null on an all-day line. */
export const wentOf = (row: LedgerSheetRow): Went | null => (row.id === null ? row.went : row.outcome === 'skipped' ? SKIPPED_WORD : WENT_WORD);

/**
 * TIMESHEET-04b (Alex, 2026-11-27): WHAT DESCRIPTION SAYS OF A ROW. A row with no record: what is planned to be had there (its
 * plannedItems). A recorded row: the record's own line (its note). Never one standing in for the other — a recorded row with no
 * note is blank, whatever was planned. One rule: the cell's words, its filter's text, its sort key and its CSV field all read this.
 */
export const descriptionOf = (row: LedgerSheetRow): string | null => (row.id === null ? row.plannedItems : row.note);
/** DESCRIPTION is printing a plan row's planned items — the section draws them as planned (its class, and PLANNED_ITEMS_TITLE_WORDS as the cell's title). */
export const plannedDescription = (row: LedgerSheetRow): boolean => row.id === null && row.plannedItems !== null;

export interface LedgerSaid {
  /** Records no budget line matches (the doubled among them counted again, by name). */
  readonly noLine: number;
  readonly doubled: number;
  /** ROWPLACE-01 (Alex, 2026-11-30): the sheet's rows with no place of their own — the rows the table lists whose routine holds none (`noStay`, the rows on a day no stay covers, until then; TIMESHEET-02's ruling F.2: planned and recorded). */
  readonly noPlace: number;
  /** Records whose routine's zone could not be read — named with the reason, never placed in UTC. */
  readonly unplaced: readonly { readonly record: StopRecordRow; readonly detail: string }[];
  /** Stops planned in the period, already past, with no record — with a budget or, PASTE-03 (2026-11-28), with none ('priced stops' until then). TIMESHEET-02 (2026-11-24, ruling F.2): exactly the sheet's rows whose WENT reads 'not recorded' (a separate count over the budget lines until then). */
  readonly notRecorded: number;
  /** The Budget's routine lines in the period it could not place (days.ts NotPlaced) — and, PASTE-03 (2026-11-28), the occurrences that carry no money that could not be placed (openLines.ts): the two builders' lists together. */
  readonly notPlaced: number;
  /** RETRO-01: records in the period left out because their plan's role takes no money, by role. */
  readonly leftOut: Readonly<Record<NoMoneyRole, number>>;
  /** LINK-LAW-01 (ruling C): linked postings the rows' MATCH left out because they are a reversal or were reversed. TIMESHEET-02 (2026-11-24, ruling F.2): over the sheet's rows — a link is keyed on an occurrence, recorded or not (the recorded rows alone until then). */
  readonly reversed: number;
}

/** RETRO-01: the roles that take no money (dayCard.ts asksAmount is false) — a record of one is not an expense. */
export type NoMoneyRole = Exclude<StopRole, 'place' | 'none'>;
export const NO_MONEY_ROLES: readonly NoMoneyRole[] = ['journal', 'plan', 'execute', 'all_day'];

export interface Ledger {
  readonly from: string;
  readonly to: string;
  /** Newest day first, then the card's clock order. */
  readonly rows: readonly LedgerRow[];
  /** TIMESHEET-01: the table's rows — every line of the period that names its account (with an amount or, PASTE-03, 2026-11-28, with none — 'every priced line' until then) and whose routine's role takes money or is all day, planned and recorded, and each recorded expense no line's row took. Day ascending; within a day the all-day rows, then the clock. */
  readonly sheet: readonly LedgerSheetRow[];
  /** TIMESHEET-02 (2026-11-24): by the sheet row's key, one entry for EVERY row of `sheet`, in the sheet's order — whether the row takes a record, and what its form is given. */
  readonly recording: Readonly<Record<string, LedgerRecording>>;
  /** EDIT-01 (Alex, 2026-11-28): by the sheet row's key, one entry for EVERY row of `sheet`, in the sheet's order — what the row's cells can change (LedgerEditing). */
  readonly editing: Readonly<Record<string, LedgerEditing>>;
  readonly said: LedgerSaid;
}

// ── THE RULE ────────────────────────────────────────────────────────────────

const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
/** null sorts last. */
const cmpMaybe = (a: string | null, b: string | null): number => (a === b ? 0 : a === null ? 1 : b === null ? -1 : cmp(a, b));
const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** The card's key for a plan line — the words recordKey gives a record (`line:<step>:<instant>` · `routine:<routine>:<instant>`). */
const lineKey = (address: PlanLine['address']): string => `${address.kind === 'routine_line' ? 'line' : 'routine'}:${address.id}:${address.instant}`;

/**
 * PASTE-03 (Alex, 2026-11-28): THE FIGURE AN OPEN OCCURRENCE CARRIES THROUGH THE ONE READER. The reader's line (report.ts BudgetLine) holds cents and an open
 * occurrence has none. It is carried as this — and NEVER READ: ledgerOf's lineCentsOf is the one read of a line's cents, and it answers null at an open key.
 */
const OPEN_LINE_CENTS = 0;

/**
 * The day's plan lines, their words and vendors — the one rule the day card's report reads (planLines.ts), for this day. PASTE-03 (2026-11-28): the reader is
 * handed BOTH — the Budget's lines, and each occurrence that carries no money as a line of the reader's own shape — so an open occurrence's label, its line, its
 * time and its vendor are matched by that one rule. `open` is stated to the reader too (a vendor at one is not stranded).
 */
function dayLines(input: LedgerInput, day: string): readonly PlanLine[] {
  // SUPERSEDE-01b (Alex, 2026-11-08, CLOSED): the task ledger keeps its routine lines UNMARKED — it reads no travel block (a mark
  // is Budget's and the card's); stated as no marks (report.ts markLines over an empty map), never left absent. No row reads the mark.
  const opened: readonly BudgetLine[] = input.open.map((o) => ({ entityId: o.entityId, code: o.code, day: o.day, cents: OPEN_LINE_CENTS, source: o.source, sourceId: o.sourceId }));
  const plan = dayPlanOf({ view: { kind: 'day', day }, lines: markLines([...input.lines, ...opened], new Map()), notPlaced: input.notPlaced, open: input.open, routines: input.routines, tasks: new Map(), vendors: input.vendors });
  if (!plan.ok) throw new Error(`ledger: ${plan.code} — ${plan.message}`);
  if (!plan.plan.listed) throw new Error(`ledger: a DAY view lists its plan lines — ${plan.plan.words}`);
  return plan.plan.lines;
}

/** LEDGER-03: the join key — a record's (kind, target_id, occurrence_at) and a link's (target_kind, target_id, target_instant) are the same three strings. */
export const linkKeyOf = (kind: string, id: string, instant: string): string => `${kind}:${id}:${instant}`;

/**
 * TIMESHEET-02 (Alex, 2026-11-24): THE STOP'S PLANNED INSTANT, by the day card's own rule (dayCard.ts dayStops — "the line's own time
 * of day on the card's day in the routine's zone, else the occurrence"): a line whose step states a time of day → that clock on the
 * row's day in the routine's zone (lib/time.ts zonedToInstant); a line that states none, and a stepless routine → the occurrence's
 * instant itself. ISO text. `timeOfDay` is the line's own, 'HH:MM' or null — never a stepless routine's clock.
 */
const plannedAtOf = (day: string, timeOfDay: string | null, zone: string, instant: string): string => (timeOfDay === null ? instant : zonedToInstant(day, timeOfDay, zone).toISOString());

/**
 * LEDGER-03: a record's match from its links — null with none; the readable amounts summed, the unreadable counted, never summed as zero.
 * LINK-LAW-01 (Alex, 2026-10-28, ruling C): A REVERSED POSTING PAYS NOTHING — a link to a reversal, or to a reversed posting, is left out of
 * the sum and counted (reversed); with every link reversed the sum is null, never 0. The one rule the three MATCH reads share: the ledger,
 * ROUTINE EXPENSES (routineMonth.ts) and THE WORK (taskMatch.ts). SPLIT-03 (2026-12-08): and the wholes of the paying postings the record holds a share of (splitOf), in the links' order — a reversed share is left out, as its amount is.
 */
export function matchOf(links: readonly Pick<LedgerLinkInput, 'amountCents' | 'reversed' | 'shareOfCents'>[]): LedgerMatch | null {
  if (links.length === 0) return null;
  const paying = links.filter((l) => !l.reversed);
  const readable = paying.map((l) => l.amountCents).filter((c): c is number => c !== null);
  return { cents: readable.length === 0 ? null : readable.reduce((sum, c) => sum + c, 0), postings: paying.length, unreadable: paying.length - readable.length, reversed: links.length - paying.length, splitOf: paying.flatMap((l) => (l.shareOfCents === null ? [] : [l.shareOfCents])) };
}

export function ledgerOf(input: LedgerInput): Ledger {
  const { from, to } = input;
  if (!isIsoDay(from) || !isIsoDay(to) || from > to) throw new Error(`ledger: ${JSON.stringify(from)}..${JSON.stringify(to)} is not a span of days`);
  const books = new Map(input.books.map((b) => [b.id, b]));
  // PASTE-03 (Alex, 2026-11-28): THE OPEN OCCURRENCES' KEYS, AND THE ONE READ OF A LINE'S CENTS. Each open occurrence's key is read back by the one
  // reader of an occurrence's key (days.ts readOccurrenceKey) into the card's key for its line (lineKey). A key that is no routine occurrence's is this
  // rule's error, thrown by name; so is an occurrence handed in as BOTH a budget line and an open one — a line names an amount or it names none.
  const budgeted = new Set(input.lines.map((l) => l.sourceId));
  const openKeys = new Set<string>();
  for (const o of input.open) {
    const read = readOccurrenceKey(o.sourceId);
    if (read === null || read.address.kind === 'project_task' || read.address.instant === null) throw new Error(`ledger: open line ${JSON.stringify(o.sourceId)} is no routine occurrence's key`);
    if (budgeted.has(o.sourceId)) throw new Error(`ledger: ${o.sourceId} is handed in as a budget line AND as an open line — a line names an amount, or it names none`);
    openKeys.add(lineKey({ kind: read.address.kind, id: read.address.id, instant: read.address.instant.toISOString() }));
  }
  /** A line's cents — the ONE read of them in this file: null at an open occurrence (its line names no amount; the figure the reader's shape carried is not read), else the Budget's line's own. */
  const lineCentsOf = (l: PlanLine): number | null => (openKeys.has(lineKey(l.address)) ? null : l.cents);
  // LEDGER-03: the links by the record's own key — no per-record query.
  const linksByKey = new Map<string, LedgerLinkInput[]>();
  for (const l of input.links) {
    const k = linkKeyOf(l.kind, l.targetId, l.instant);
    linksByKey.set(k, [...(linksByKey.get(k) ?? []), l]);
  }
  // HOST-03 (Alex, 2026-12-18): THE HOSTED EVENTS BY THE LINKS' OWN KEY — linkKeyOf(kind, target_id, occurrence_at): an event's address is its row's, the same
  // three strings. Two events at one key are the database's error — its two unique indexes hold one — thrown by name, never read as the first. Each row's
  // `host` is the event at its own address (hostOf, below). An event the read returns whose address no row of the sheet holds is NOT drawn and NOT counted
  // in this step, and nothing is thrown for it — the step after this one rules it.
  const hostsByKey = new Map<string, HostedEventCounted>(); // HOST-05a (2026-12-19): each event with its guests counted — HostedEventRow until then
  for (const h of input.hosts) {
    const k = linkKeyOf(h.kind, h.target_id, h.occurrence_at);
    if (hostsByKey.has(k)) throw new Error(`ledger: two hosted events stand at ${k} — the table's unique indexes hold one`);
    hostsByKey.set(k, h);
  }
  /** A row's hosted event — the one at its own address, its RSVP BY worked out on the row's own clock (`zone`, its routine's); null: it hosts none. */
  const hostOf = (kind: string, id: string, instant: string, zone: string, whatsapp: string | null): LedgerHost | null => { // STOPPAGE-01 (2026-12-21): and the row's TYPE's WhatsApp group link, handed in (typeLinkOf) — four arguments until then
    const h = hostsByKey.get(linkKeyOf(kind, id, instant));
    if (h === undefined) return null;
    return { id: h.id, mode: h.mode, spots: h.spots, going: h.going, applied: h.applied, rsvpBy: h.rsvp_by, rsvpByAt: h.rsvp_by === null ? null : instantToZoned(new Date(h.rsvp_by), zone), invite: h.invite, whatsapp }; // HOST-05a (2026-12-19): and the event's id, going and applied, each by name — the mode, spots, RSVP BY and invite alone until then // STOPPAGE-01 (2026-12-21): and the row's TYPE's WhatsApp group link, as handed in
  };
  const names = new Map(input.accounts.map((a) => [`${a.entityId}:${a.code}`, a.name]));
  // TIMESHEET-04b (Alex, 2026-11-27): the two things a row prints beside its vendor, both read off the plan-vendor rows handed in — no
  // query added. A vendor's TAG by the vendor's id. A row's PLANNED ITEMS by its plan and its grain — '' for every occurrence, else the
  // occurrence's instant as ISO text: the vendor row's own address. A line's vendor comes from these same rows (dayLines), so a line
  // whose vendor they do not hold — or hold without its tag or its items, a read that did not select them — is this rule's error, thrown by name: never a blank.
  const tagByVendor = new Map<string, string | null>();
  const itemsByGrain = new Map<string, string | null>();
  // VIA-01 (Alex, 2026-11-30): and each vendor row's BOOKED VIA, by the same plan and grain — read as the row hands it, or the words why it cannot be.
  const viaByGrain = new Map<string, { readonly via: LedgerVendorFacts | null } | { readonly unread: string }>();
  // PLANWHY-01 (Alex, 2026-12-04): and each vendor row's WHY — why the place was picked — by the same plan and grain: the one line the row holds, or null.
  const whyByGrain = new Map<string, string | null>();
  const grainKeyOf = (plan: string, grain: string): string => `${plan}@${grain}`;
  for (const v of input.vendors) {
    tagByVendor.set(v.vendor.id, v.vendor.instagram_tag);
    // A row's plan, as planLines.ts reads it; a task's row is on no row of this sheet.
    const plan = v.step_id !== null ? planKeyOf('routine_line', v.step_id) : v.routine_id !== null ? planKeyOf('routine', v.routine_id) : null;
    if (plan !== null) itemsByGrain.set(grainKeyOf(plan, v.occurrence_at === null ? '' : v.occurrence_at.toISOString()), v.items);
    if (plan !== null) viaByGrain.set(grainKeyOf(plan, v.occurrence_at === null ? '' : v.occurrence_at.toISOString()), viaHeldOf(v));
    if (plan !== null) whyByGrain.set(grainKeyOf(plan, v.occurrence_at === null ? '' : v.occurrence_at.toISOString()), v.why);
  }
  // VIA-01 (Alex, 2026-11-30): a row's BOOKED VIA — its vendor row's at that row's own grain (the plan's one grain), as its vendor is: none with no vendor;
  // a vendor row the read handed without its booked via, or naming one it did not carry, is this rule's error, thrown by name — never a blank.
  const viaOf = (vendor: PlanLine['vendor'], plan: string, instant: string | null, key: string): LedgerVendorFacts | null => {
    if (vendor === null) return null;
    const grain = vendor.grain === 'every' ? '' : instant;
    if (grain === null) throw new Error(`ledger: line ${key} holds a vendor for one occurrence and names no instant — its booked via has no grain to be read at`);
    const held = viaByGrain.get(grainKeyOf(plan, grain));
    if (held === undefined) throw new Error(`ledger: line ${key} holds a vendor whose booked via the plan-vendor rows do not hold — a booked via is a vendor or none, never guessed`);
    if ('unread' in held) throw new Error(`ledger: line ${key}: ${held.unread}`);
    return held.via;
  };
  // PLANWHY-01 (Alex, 2026-12-04): a row's WHY — its vendor row's, at that row's own grain (the plan's one grain), as its booked via is read: none with no vendor; a vendor
  // row the plan-vendor rows do not hold at that grain, or hold without its why (a read that did not select it), is this rule's error, thrown by name — never a blank.
  const whyOf = (vendor: PlanLine['vendor'], plan: string, instant: string | null, key: string): string | null => {
    if (vendor === null) return null;
    const grain = vendor.grain === 'every' ? '' : instant;
    if (grain === null) throw new Error(`ledger: line ${key} holds a vendor for one occurrence and names no instant — its why has no grain to be read at`);
    const why = whyByGrain.get(grainKeyOf(plan, grain));
    if (why === undefined) throw new Error(`ledger: line ${key} holds a vendor ${vendor.grain === 'every' ? 'for every occurrence' : `at ${grain}`}, whose why the plan-vendor rows do not hold — a why is a text or null, never guessed`);
    return why;
  };
  const viaRefOf = (via: LedgerVendorFacts | null): LedgerEditingVendor['via'] => (via === null ? null : { id: via.id, name: via.vendor_name });
  /** A row's two BOOKED VIA fields from its vendor row's booked via — its name and its own tag; none, both null. */
  const bookedViaOf = (via: LedgerVendorFacts | null): { readonly bookedVia: string | null; readonly bookedViaTag: string | null } => ({ bookedVia: via === null ? null : via.vendor_name, bookedViaTag: via === null ? null : via.instagram_tag });
  /** A line's kind as a row's address names it — a task's line is on no row of the sheet: thrown by name. */
  const addressKindOf = (l: PlanLine, key: string): LedgerAddress['kind'] => { const kind = l.address.kind; if (kind === 'project_task') throw new Error(`ledger: line ${key} is a task's — no row of the sheet is`); return kind; };
  const tagOf = (l: PlanLine, key: string): string | null => {
    if (l.vendor === null) return null;
    const tag = tagByVendor.get(l.vendor.id);
    if (tag === undefined) throw new Error(`ledger: line ${key} names vendor ${l.vendor.id}, whose Instagram tag the plan-vendor rows do not hold — a tag is a text or null, never guessed`);
    return tag;
  };
  // A plan row's planned items, at its vendor's own grain — the plan's ONE grain (planLines.ts planHoldsOf): an every-occurrence vendor's
  // row holds them for every occurrence, an occurrence's vendor's row for that occurrence alone. `plan` is the row's plan key (planKeyOf).
  const plannedItemsOf = (vendor: PlanLine['vendor'], plan: string, instant: string, key: string): string | null => {
    if (vendor === null) return null;
    const items = itemsByGrain.get(grainKeyOf(plan, vendor.grain === 'every' ? '' : instant));
    if (items === undefined) throw new Error(`ledger: line ${key} holds a vendor ${vendor.grain === 'every' ? 'for every occurrence' : `at ${instant}`}, whose planned items the plan-vendor rows do not hold — planned items are a text or null, never guessed`);
    return items;
  };
  // ITEMS-01 (Alex, 2026-12-01): A ROW'S ITEMS — its line's own when the line keeps them (LedgerInput.lineItems), the same on every day of its plan;
  // else its vendor row's at its grain, as before. Never both: a line that keeps ITEMS while its vendor row holds some too is the database's error (the
  // migration's two triggers), thrown by name — never one chosen. A routine's own line has no line to keep them. The row says where they are kept.
  const itemsOf = (vendor: PlanLine['vendor'], kind: LedgerAddress['kind'], id: string, instant: string, key: string): { readonly plannedItems: string | null; readonly itemsAt: LedgerItemsAt } => {
    const atVendor = plannedItemsOf(vendor, planKeyOf(kind, id), instant, key);
    if (kind === 'routine_line') {
      const own = input.lineItems.get(id);
      if (own === undefined) throw new Error(`ledger: line ${key} is of line ${id}, whose own ${headWordOf('description')} were not read`);
      if (own !== null) {
        if (atVendor !== null) throw new Error(`ledger: line ${key} keeps its own ${headWordOf('description')} and its vendor row holds ${headWordOf('description')} too — the database holds them never both (20261201120000_items_01_line_items); neither is chosen`);
        return { plannedItems: own, itemsAt: 'line' };
      }
    }
    return { plannedItems: atVendor, itemsAt: atVendor === null ? null : 'vendor' };
  };
  // COALEVELS-01 (Alex, 2026-11-27): A ROW'S LOCATION AND ITS ACCOUNT'S LEVELS. A line's routine: a routine's own line by its id, a line
  // by the routine that holds it (RoutineWords.steps — the map is built ONCE here, for the recorded rows and for the sheet below). The
  // Location is that routine's; a routine `locations` does not hold is this rule's error, thrown by name. The TYPE is the rule's own
  // join (coa/subAccounts.ts subAccountOf): the sub-account of the line's account — keyed as the accounts' names are, above, by the
  // book and the code — whose name is the stop's own name.
  const routineOfLine = new Map<string, string>();
  for (const [routineId, words] of input.routines) for (const stepId of words.steps.keys()) routineOfLine.set(stepId, routineId);
  const subAccounts: (SubAccountRef & { readonly whatsapp: string | null })[] = input.subAccounts.map((s) => ({ accountId: `${s.entityId}:${s.code}`, code: s.sub, name: s.name, whatsapp: s.whatsapp })); // STOPPAGE-01 (2026-12-21): each with its WhatsApp group link — the found TYPE keeps it (subAccountOf hands back the very one)
  const locationOf = (l: PlanLine, key: string): LocationClass | null => {
    const routineId = l.address.kind === 'routine' ? l.address.id : routineOfLine.get(l.address.id);
    if (routineId === undefined) throw new Error(`ledger: line ${key} names no routine the loader read, so its Location has none to be read from`);
    const location = input.locations.get(routineId);
    if (location === undefined) throw new Error(`ledger: line ${key} is of routine ${routineId}, whose Location was not read`);
    return location;
  };
  // ROWPLACE-01 (Alex, 2026-11-30): a row's CITY · REGION · COUNTRY — its routine's own place as stored (LedgerInput.places), split (placeParts); null with
  // none. A routine `places` does not hold is this rule's error, thrown by name. No trip is read for a row's place, ever.
  const placeOf = (routineId: string, key: string): PlaceParts | null => {
    const place = input.places.get(routineId);
    if (place === undefined) throw new Error(`ledger: row ${key} is of routine ${routineId}, whose place was not read`);
    return place === null ? null : placeParts(place);
  };
  const segmentsOf = (l: PlanLine, entityType: string, location: LocationClass | null, name: string): LedgerSegments => {
    const sub = subAccountOf(subAccounts, `${l.entityId}:${l.code}`, name);
    const locationCode = location === null ? null : LOCATION_CODES[location];
    const type = sub === null ? null : sub.code;
    return { entity: entityLetter(entityType), location: locationCode, category: l.code, type, code: deriveAccountString({ entityType, locationCode, code: l.code, subType: type }) };
  }; const typeLinkOf = (l: PlanLine, name: string): string | null => { const sub = subAccountOf(subAccounts, `${l.entityId}:${l.code}`, name); return sub === null ? null : sub.whatsapp; }; // STOPPAGE-01 (Alex, 2026-12-21): the WhatsApp group link of a row's TYPE — the TYPE segmentsOf names, by the one join (subAccountOf), its link as its owner set it; null with no TYPE, or a TYPE that holds none. Handed to a row's hosted event alone (hostOf) — on this line, so no line below moves

  // Each record on its routine's own local day (the stops GET's placing); the window the route read is a superset of the span.
  const placed: { readonly r: LedgerRecordInput; readonly day: string; readonly time: string }[] = [];
  const unplaced: { readonly record: StopRecordRow; readonly detail: string }[] = [];
  for (const r of input.records) {
    let local: { date: string; time: string };
    try {
      local = instantToZoned(new Date(r.record.occurrence_at), r.zone);
    } catch (error) {
      unplaced.push({ record: r.record, detail: refusedWords('timezone not recognised', `${JSON.stringify(r.zone)}: ${messageOf(error)}`) });
      continue;
    }
    if (local.date < from || local.date > to) continue;
    placed.push({ r, day: local.date, time: local.time });
  }
  const seen = new Set<string>();
  for (const p of placed) {
    const key = recordKey(p.r.record);
    if (seen.has(key)) throw new Error(`ledger: two records at ${key} — the database holds one per (plan, occurrence)`);
    seen.add(key);
  }

  // RETRO-01: EXPENSES ONLY — a record stays when its plan's role takes money (asksAmount); the others are counted by role, never summed.
  const leftOut: Record<NoMoneyRole, number> = { journal: 0, plan: 0, execute: 0, all_day: 0 };
  const expenses = placed.filter((p) => {
    const role = p.r.role;
    if (!isStopRole(role)) throw new Error(`ledger: record ${p.r.record.id} names routine ${p.r.routineId}, whose role ${JSON.stringify(role)} is not one of the six`);
    if (asksAmount(role)) return true;
    leftOut[role as NoMoneyRole] += 1;
    return false;
  });

  // TIMESHEET-01: a day's plan lines are read ONCE (dayLines) — here for the days that have a record, and by the sheet below for every day of the span.
  const planRead = new Map<string, readonly PlanLine[]>();
  const planOn = (day: string): readonly PlanLine[] => {
    const held = planRead.get(day);
    if (held !== undefined) return held;
    const lines = dayLines(input, day);
    planRead.set(day, lines);
    return lines;
  };

  // The plan lines of each day that has a record, indexed by the card's key.
  const linesByDay = new Map<string, Map<string, PlanLine[]>>();
  for (const day of new Set(expenses.map((p) => p.day))) {
    const byKey = new Map<string, PlanLine[]>();
    for (const l of planOn(day)) {
      const key = lineKey(l.address);
      byKey.set(key, [...(byKey.get(key) ?? []), l]);
    }
    linesByDay.set(day, byKey);
  }

  // TIMESHEET-02 (Alex, 2026-11-24): what each sheet row's record form is given, by the row's key — a recorded row's entry is set where
  // its row is built (the record, its matched line and its line's time are in hand there); a plan row's by the sheet, below.
  const recordingAt = new Map<string, LedgerRecording>();
  // EDIT-01 (Alex, 2026-11-28): what each sheet row's cells can change, by the row's key — set beside its `recording` entry, from the same line.
  const editingAt = new Map<string, LedgerEditing>();
  /**
   * A row's entry on its plan line. The line and its routine are its OCCURRENCE KEY's: the line's address is that key as the one reader read it (planLines.ts
   * dayPlanOf — days.ts readOccurrenceKey), so the line is the address's id, null on a routine's own line; its routine is the address's id on a routine's own
   * line, else the routine whose active lines hold it (routineOfLine — the key's routine: dayPlanOf takes a line only from the routine its key names). Then
   * whether that routine is a one-off (LedgerInput.once — one it does not hold is thrown by name), its name, the line's book, and the vendor planned at the row
   * by the plan's one grain, the row's VENDOR's. EDIT-02 (2026-11-28): then the routine's own clock (LedgerInput.clocks — one it does not hold is thrown by name)
   * (and the trip of the row's day, handed in, until ROWPLACE-01, 2026-11-30 — a row's place is its routine's own now: placeOf).
   */
  const editingOf = (l: PlanLine, key: string): LedgerEditing => {
    const { kind, id } = l.address;
    if (kind === 'project_task') throw new Error(`ledger: line ${key} is a task's — no row of the sheet is`);
    const routineId = kind === 'routine' ? id : routineOfLine.get(id);
    const routine = routineId === undefined ? undefined : input.routines.get(routineId);
    if (routineId === undefined || routine === undefined) throw new Error(`ledger: line ${key} names no routine the loader read, so what its row can change has none to be read from`);
    const once = input.once.get(routineId);
    if (once === undefined) throw new Error(`ledger: line ${key} is of routine ${routineId}, whether it is a one-off was not read`);
    const clock = input.clocks.get(routineId);
    if (clock === undefined) throw new Error(`ledger: line ${key} is of routine ${routineId}, whose own clock was not read`);
    // SHEET-02 (2026-11-29) (PART 2): and its schedule as stored (LedgerInput.schedules) — a one-off's START DATE keeps its span from it (rruleHelpers.ts oneOffEndKeepsSpan).
    const schedule = input.schedules.get(routineId);
    if (schedule === undefined) throw new Error(`ledger: line ${key} is of routine ${routineId}, whose schedule was not read`);
    return { plan: true, routineId, lineId: kind === 'routine_line' ? id : null, once, routineName: routine.name, entityId: l.entityId, vendor: l.vendor === null ? null : { id: l.vendor.id, name: l.vendor.name, every: l.vendor.grain === 'every', via: viaRefOf(viaOf(l.vendor, planKeyOf(kind, id), l.address.instant, key)) }, start: clock.start, end: clock.end, category: l.code, schedule, zone: routine.timezone };
  };

  // SHEET-02 (Alex, 2026-11-29): a row's END DATE, RECURRING and FREQUENCY — by its line's routine (a routine's own line by its id, a line by the
  // routine that holds it): whether it is a one-off (LedgerInput.once) and its schedule (LedgerInput.schedules) — one either does not hold is thrown
  // by name — with the row's START and its planned minutes (SHEET-02c, 2026-11-29: its length; its two clocks until then).
  const planFactsOf = (l: PlanLine, key: string, day: string, start: string | null, minutes: number | null): { readonly endDay: string; readonly recurring: RecurringWord; readonly frequency: string | null; readonly covers: LedgerCovers | null } => {
    const routineId = l.address.kind === 'routine' ? l.address.id : routineOfLine.get(l.address.id);
    if (routineId === undefined) throw new Error(`ledger: line ${key} names no routine the loader read, so its schedule has none to be read from`);
    const once = input.once.get(routineId);
    if (once === undefined) throw new Error(`ledger: line ${key} is of routine ${routineId}, whether it is a one-off was not read`);
    const schedule = input.schedules.get(routineId);
    if (schedule === undefined) throw new Error(`ledger: line ${key} is of routine ${routineId}, whose schedule was not read`);
    return { endDay: endDayOf(day, start, minutes, once ? schedule.endDate : null), recurring: once ? ONE_TIME_WORDS : RECURRING_WORDS, frequency: once ? null : frequencyWords(schedule.rrule, schedule.startDate), covers: schedule.covers };
  };

  const rows: LedgerRow[] = expenses.map(({ r, day, time }) => {
    const key = recordKey(r.record);
    const exact = linesByDay.get(day)?.get(key) ?? [];
    const line = exact.length === 1 ? exact[0] : null;
    const budgetState: BudgetState = exact.length === 1 ? 'matched' : exact.length > 1 ? 'doubled' : 'none';
    let coa: LedgerCoa | null = null;
    let bookWord: BookWord | null = null;
    // COALEVELS-01 (2026-11-27): the matched line's routine's Location and its account's levels — neither, with no line.
    let location: LocationClass | null = null;
    let segments: LedgerSegments | null = null; let typeLink: string | null = null; // STOPPAGE-01 (2026-12-21): and its TYPE's WhatsApp group link — none with no line, as it has no TYPE then
    if (line !== null) {
      const book = books.get(line.entityId);
      if (book === undefined) throw new Error(`ledger: line ${key} is on entity ${line.entityId}, which is not one of the user's books`);
      coa = { account: deriveAccountString({ entityType: book.entityType, code: line.code }), name: names.get(`${line.entityId}:${line.code}`) ?? null };
      // LEDGER-02: the book as a word, from the same entity type the letter is drawn from.
      bookWord = bookWordOf(book.entityType);
      location = locationOf(line, key);
      segments = segmentsOf(line, book.entityType, location, stopName({ line: line.line, label: line.label })); typeLink = typeLinkOf(line, stopName({ line: line.line, label: line.label })); // STOPPAGE-01 (2026-12-21): the link of the TYPE segmentsOf names, by the same join and the same name
    }
    const place = placeOf(r.routineId, key); // ROWPLACE-01 (2026-11-30): its record's routine's own place — the trip covering its day until then
    const clock = r.timeOfDay !== null ? r.timeOfDay : time; // SHEET-02 (2026-11-29): the row's START, as `time` below reads it — END DATE's first clock
    const cents = line === null ? null : lineCentsOf(line); // PASTE-03 (2026-11-28): null too on a line that names no amount — 'matched', BUDGET and VARIANCE blank
    const actualCents = r.record.actual_cents;
    // LEDGER-03: the record's own address, and its links by that address — byte for byte.
    const address: LedgerAddress = { kind: r.record.kind, id: r.record.target_id, instant: r.record.occurrence_at };
    // TIMESHEET-02 (ruling A): every recorded row takes a record — it is edited or cleared there. Its form is given the stop's planned
    // instant (the line's own time on the record's day in its routine's zone, else the occurrence), the record itself, and the vendor
    // slot: the Budget's box on the matched line, or the one reason there is no line to plan on.
    recordingAt.set(key, {
      takes: true,
      plannedAt: plannedAtOf(day, r.timeOfDay, r.zone, r.record.occurrence_at),
      held: r.record,
      vendor: line !== null ? { kind: 'box', line } : { kind: 'reason', words: budgetState === 'doubled' ? DOUBLED_NO_VENDOR_WORDS : NO_LINE_NO_VENDOR_WORDS },
    });
    // EDIT-01 (Alex, 2026-11-28): its entry in `editing` — the matched line, or the one sentence why it has none to change.
    editingAt.set(key, line !== null ? editingOf(line, key) : { plan: false, words: budgetState === 'doubled' ? TWO_LINES_NO_PLAN_WORDS : NO_PLAN_LINE_WORDS });
    return {
      id: r.record.id,
      key,
      address,
      match: matchOf(linksByKey.get(linkKeyOf(address.kind, address.id, address.instant)) ?? []),
      day,
      time: r.timeOfDay !== null ? r.timeOfDay : time,
      place,
      book: bookWord,
      location,
      segments,
      coa,
      vendor: line !== null && line.vendor !== null ? line.vendor.name : null,
      // TIMESHEET-04b (2026-11-27): the tag of the matched line's vendor — null with no line or no vendor; and the record's own notes.
      instagramTag: line === null ? null : tagOf(line, key),
      // VIA-01 (2026-11-30): and its booked via — the matched line's vendor row's, its name and its own tag; null with no line, no vendor, or booked direct.
      ...bookedViaOf(line === null ? null : viaOf(line.vendor, planKeyOf(addressKindOf(line, key), line.address.id), line.address.instant, key)),
      // PLANWHY-01 (2026-12-04): and its plan's why — the matched line's vendor row's, at that row's grain, as its vendor is read; null with no line, no vendor, or none said.
      why: line === null ? null : whyOf(line.vendor, planKeyOf(addressKindOf(line, key), line.address.id), line.address.instant, key),
      host: hostOf(address.kind, address.id, address.instant, r.zone, typeLink), // HOST-03 (2026-12-18): the hosted event at the record's own address, its RSVP BY on its routine's clock; null: it hosts none // STOPPAGE-01 (2026-12-21): and its TYPE's WhatsApp group link (typeLinkOf, above)
      description: line !== null ? stopName({ line: line.line, label: line.label }) : stopName({ line: r.activity, label: r.routineName }),
      rating: r.record.rating,
      note: r.record.note,
      notes: r.record.notes,
      what: r.record.what, // RECWHAT-01 (2026-12-05): the record's what — what got done there
      cents,
      budgetState,
      outcome: r.record.outcome,
      actualCents,
      // LEDGER-02: arithmetic on the row's own two figures, only when both are known — never 0 for a blank.
      varianceCents: cents === null || actualCents === null ? null : actualCents - cents,
      // TIME-03: the minutes — the day card's two rules, nothing computed: the line's duration and the record's own.
      plannedMinutes: r.durationMinutes,
      loggedMinutes: r.record.actual_minutes,
      // SHEET-02 (2026-11-29): END DATE, RECURRING and FREQUENCY by the matched line's plan, with the row's two clocks; a record with no plan line, its day alone.
      ...(line !== null ? planFactsOf(line, key, day, clock, r.durationMinutes) : { endDay: day, recurring: null, frequency: null, covers: null }),
    };
  });
  // Newest day first; within a day the card's clock order: time, then the routine, then the line.
  const label = new Map(expenses.map((p) => [p.r.record.id, { label: p.r.routineName, line: p.r.activity }]));
  rows.sort((a, b) => cmp(b.day, a.day) || cmpMaybe(a.time, b.time) || cmp(label.get(a.id)!.label, label.get(b.id)!.label) || cmpMaybe(label.get(a.id)!.line, label.get(b.id)!.line) || cmp(a.id, b.id));

  // TIMESHEET-02 (Alex, 2026-11-24, ruling F.2): the stops past with no record are counted from the sheet's own rows, below — the
  // rows whose WENT reads 'not recorded'. The separate count over the budget lines that stood here (a key counted once, and never one a
  // record held) is gone with it: one rule says which rows read 'not recorded', and the note counts those rows.

  // ── TIMESHEET-01 (Alex, 2026-11-24): THE SHEET — every line of the period that names its account, planned and recorded (PASTE-03, 2026-11-28: with an amount or with none — 'every priced line' until then) ──
  // The rows above are untouched. For every day of the span: the day's plan lines (planOn — the rule's own reader; the open occurrences among them) whose
  // routine's role asks an amount or is all day. A recorded expense whose key names exactly one line of its day ('matched') is
  // printed on that line's row — the row of `rows`, itself; every other listed line is a row without a record. Then each
  // recorded expense no line's row took ('none', 'doubled') is its own row, as `rows` gives it: nothing recorded leaves the
  // sheet, and none is on it twice.
  const recordedAt = new Map(rows.map((row) => [row.key, row])); // COALEVELS-01 (2026-11-27): the routine of a line (routineOfLine) is built once, above the recorded rows — it stood here until then
  const sheeted: { readonly row: LedgerSheetRow; readonly label: string; readonly line: string | null }[] = [];
  const onALine = new Set<string>();
  const withoutRecord = new Map<string, number>();
  // TIMESHEET-02 (ruling A.3): how many plan lines stand at each key, counted before any row is built — the count decides whether a row's
  // address is its alone, never a "#n" in its key (the first of two lines at one stop keeps the bare key). Two lines at one key are one
  // routine's, so its role lists both or neither.
  const standing = new Map<string, number>();
  for (const day of daysOf(from, to)) {
    for (const l of planOn(day)) {
      const key = lineKey(l.address);
      standing.set(key, (standing.get(key) ?? 0) + 1);
    }
  }
  for (const day of daysOf(from, to)) {
    for (const l of planOn(day)) {
      const { kind, id, instant } = l.address;
      if (kind === 'project_task' || instant === null) throw new Error(`ledger: plan line ${JSON.stringify(l.label)} on ${day} is of kind ${kind} — no routine occurrence's`);
      const key = lineKey(l.address);
      const routineId = kind === 'routine' ? id : routineOfLine.get(id);
      const routine = routineId === undefined ? undefined : input.routines.get(routineId);
      if (routineId === undefined || routine === undefined) throw new Error(`ledger: plan line ${key} names no routine the loader read`);
      const role = input.roles.get(routineId);
      if (role === undefined) throw new Error(`ledger: plan line ${key} names routine ${routineId}, whose role was not read`);
      if (!isStopRole(role)) throw new Error(`ledger: routine ${routineId} carries role ${JSON.stringify(role)} — not one of the six`);
      // An all-day line is a charge on a date: listed, and it takes no record (the stops route refuses one).
      const allDay = !isStop(role);
      // RETRO-01: a line of a role that takes no money (journal, plan, execute) is not an expense — not listed here, priced or not.
      if (!allDay && !asksAmount(role)) continue;
      const taken = recordedAt.get(key);
      if (taken !== undefined && taken.day === day && taken.budgetState === 'matched') {
        onALine.add(taken.key);
        sheeted.push({ row: taken, label: l.label, line: l.line });
        continue;
      }
      const book = books.get(l.entityId);
      if (book === undefined) throw new Error(`ledger: line ${key} is on entity ${l.entityId}, which is not one of the user's books`);
      const stated = input.minutes.get(planKeyOf(kind, id));
      if (stated === undefined) throw new Error(`ledger: plan line ${key} names ${kind} ${id}, whose planned minutes were not read`);
      // The row's own key: the line's, with its count among the rows without a record there appended when the key is not its alone.
      const nth = (withoutRecord.get(key) ?? 0) + 1;
      withoutRecord.set(key, nth);
      // TIMESHEET-02 (Alex, 2026-11-24, ruling A): DOES THIS ROW TAKE A RECORD? By the stops route's own refusals, from what the rule
      // already holds — one sentence per cause, in this order: (1) its line is all day (the route's NOT_A_STOP_RECORD_WORDS); (2) it is a
      // routine's own line and that routine has an active line (the route's LINES_WORDS — the routine's active lines are RoutineWords.steps,
      // as the loader read them); (3) its address is not its alone — (a) a recorded expense that could not be joined to one line holds the
      // same key, or (b) another plan line of the sheet stands at the same (kind, id, instant); both hold → (a). null: it takes one.
      const lines = standing.get(key);
      if (lines === undefined) throw new Error(`ledger: plan line ${key} was not counted among the plan lines of ${day}`);
      const location = locationOf(l, key); // COALEVELS-01 (2026-11-27): the line's routine's Location
      const noRecordWords = allDay ? NOT_A_STOP_RECORD_WORDS
        : kind === 'routine' && routine.steps.size > 0 ? LINES_WORDS
          : recordedAt.has(key) ? RECORD_ON_OWN_ROW_WORDS
            : lines > 1 ? TWO_LINES_NO_RECORD_WORDS
              : null;
      const clock = allDay ? null : l.time !== null ? l.time : instantToZoned(new Date(instant), routine.timezone).time; // SHEET-02 (2026-11-29): the row's START, as `time` below reads it — END DATE's first clock
      const items = itemsOf(l.vendor, kind, id, instant, key); // ITEMS-01 (2026-12-01): its line's own ITEMS, or its vendor row's at its grain — and where they are kept
      const row: LedgerPlanRow = {
        id: null,
        key: nth === 1 && !recordedAt.has(key) ? key : `${key}#${nth}`,
        address: { kind, id, instant },
        match: matchOf(linksByKey.get(linkKeyOf(kind, id, instant)) ?? []),
        day,
        // The clock by the rule the recorded rows use: the line's own time, else the occurrence's local time in the routine's zone; an all-day line has none.
        time: allDay ? null : l.time !== null ? l.time : instantToZoned(new Date(instant), routine.timezone).time,
        place: placeOf(routineId, key), // ROWPLACE-01 (2026-11-30): its line's routine's own place — the trip covering its day until then
        book: bookWordOf(book.entityType),
        location,
        segments: segmentsOf(l, book.entityType, location, stopName({ line: l.line, label: l.label })),
        coa: { account: deriveAccountString({ entityType: book.entityType, code: l.code }), name: names.get(`${l.entityId}:${l.code}`) ?? null },
        vendor: l.vendor !== null ? l.vendor.name : null,
        // TIMESHEET-04b (2026-11-27): the vendor's tag, and what is planned to be had here — the items of the plan's vendor row at that row's own grain.
        instagramTag: tagOf(l, key),
        ...bookedViaOf(viaOf(l.vendor, planKeyOf(kind, id), instant, key)), // VIA-01 (2026-11-30): and its booked via, at that grain — its name and its own tag
        why: whyOf(l.vendor, planKeyOf(kind, id), instant, key), // PLANWHY-01 (2026-12-04): and its why, at that grain
        host: hostOf(kind, id, instant, routine.timezone, typeLinkOf(l, stopName({ line: l.line, label: l.label }))), // HOST-03 (2026-12-18): the hosted event at this occurrence's own address — on a repeating plan, this day's alone; its RSVP BY on the routine's clock // STOPPAGE-01 (2026-12-21): and the link of the TYPE segmentsOf names, by the same join and the same name
        description: stopName({ line: l.line, label: l.label }),
        rating: null,
        note: null,
        plannedItems: items.plannedItems,
        itemsAt: items.itemsAt,
        notes: null,
        what: null, // RECWHAT-01 (2026-12-05): no record, no what
        cents: lineCentsOf(l), // PASTE-03 (2026-11-28): null on a line that names no amount
        outcome: null,
        actualCents: null,
        varianceCents: null,
        plannedMinutes: stated,
        loggedMinutes: null,
        // SHEET-02 (2026-11-29): END DATE, RECURRING and FREQUENCY by the line's plan, with the row's two clocks — an all-day line has none.
        ...planFactsOf(l, key, day, clock, stated),
        allDay,
        // The occurrence's instant against the clock handed in — on a row that takes a record. TIMESHEET-02 (ruling A): blank on every row
        // that takes none; the all-day blank's rule, now all three causes'.
        went: noRecordWords !== null ? null : Date.parse(instant) >= input.now.getTime() ? PLANNED_WORD : NOT_RECORDED_WORDS,
      };
      // TIMESHEET-02 (ruling B): the row's entry — its sentence, or what its form is given: the planned instant (a line's own time of day
      // on this day in the routine's zone, else the occurrence), no record held, and the Budget's box on the row's own plan line.
      recordingAt.set(row.key, noRecordWords !== null
        ? { takes: false, words: noRecordWords }
        : { takes: true, plannedAt: plannedAtOf(day, kind === 'routine_line' ? l.time : null, routine.timezone, instant), held: null, vendor: { kind: 'box', line: l } });
      // EDIT-01 (Alex, 2026-11-28): and its entry in `editing` — its own line, or, two plan lines standing at its stop, the one sentence why it has none to change.
      editingAt.set(row.key, lines > 1 ? { plan: false, words: TWO_LINES_NO_PLAN_WORDS } : editingOf(l, key));
      sheeted.push({ row, label: l.label, line: l.line });
    }
  }
  for (const row of rows) {
    if (onALine.has(row.key)) continue;
    sheeted.push({ row, label: label.get(row.id)!.label, line: label.get(row.id)!.line });
  }
  // Day ascending; within a day the all-day rows, then the clock (a blank last), the routine's name, the line's activity, the key.
  const afterAllDay = (row: LedgerSheetRow): number => (row.id === null && row.allDay ? 0 : 1);
  sheeted.sort((a, b) => cmp(a.row.day, b.row.day) || afterAllDay(a.row) - afterAllDay(b.row) || cmpMaybe(a.row.time, b.row.time) || cmp(a.label, b.label) || cmpMaybe(a.line, b.line) || cmp(a.row.key, b.row.key));
  const sheet: readonly LedgerSheetRow[] = sheeted.map((s) => s.row);

  // TIMESHEET-02 (ruling B): `recording` — one entry for EVERY row of the sheet, by the row's key, in the sheet's order. A row with none
  // is this rule's error, thrown by name — never a row whose form opens on nothing.
  // EDIT-01 (Alex, 2026-11-28): `editing` the same way, in the same loop — one entry for every row of the sheet, a row with none thrown by name.
  const recording: Record<string, LedgerRecording> = {};
  const editing: Record<string, LedgerEditing> = {};
  for (const row of sheet) {
    const entry = recordingAt.get(row.key);
    if (entry === undefined) throw new Error(`ledger: sheet row ${row.key} has no entry in recording — every row of the sheet has one`);
    recording[row.key] = entry;
    const can = editingAt.get(row.key);
    if (can === undefined) throw new Error(`ledger: sheet row ${row.key} has no entry in editing — every row of the sheet has one`);
    editing[row.key] = can;
  }

  return {
    from,
    to,
    rows,
    sheet,
    recording,
    editing,
    said: {
      noLine: rows.filter((row) => row.budgetState !== 'matched').length,
      doubled: rows.filter((row) => row.budgetState === 'doubled').length,
      // TIMESHEET-02 (ruling F.2): the three notes that count rows count the rows the table lists — the sheet's rows as built here (the
      // period's, whatever a filter hides): with no place of their own (ROWPLACE-01, 2026-11-30 — on a day no stay covers, until then); reading 'not recorded'; and the reversed postings their MATCH left out.
      noPlace: sheet.filter((row) => row.place === null).length,
      unplaced,
      notRecorded: sheet.filter((row) => wentOf(row) === NOT_RECORDED_WORDS).length,
      notPlaced: input.notPlaced.length,
      leftOut,
      reversed: sheet.reduce((sum, row) => sum + (row.match === null ? 0 : row.match.reversed), 0),
    },
  };
}

// ── THE PERIOD ──────────────────────────────────────────────────────────────

export const PERIOD_KINDS = ['month', 'week', 'day', 'all'] as const;
export type PeriodKind = (typeof PERIOD_KINDS)[number];

export interface Period {
  readonly from: string;
  readonly to: string;
}

/** The route refuses a span asked by FROM and TO past this — read by name, never clamped. SHEET-04b (Alex's yes, 2026-12-02): ALL has none (allSpanOf). */
export const LEDGER_SPAN_MAX_DAYS = 400;

const DAY_MS = 86_400_000;
const utc = (day: string): number => Date.parse(`${day}T00:00:00.000Z`);
/** How many days a span holds, both ends counted. */
export const spanDays = (from: string, to: string): number => (utc(to) - utc(from)) / DAY_MS + 1;

/** The Monday of the week a day is in (0 = Sunday in getUTCDay). */
export const mondayOf = (day: string): string => shiftDay(day, -((new Date(utc(day)).getUTCDay() + 6) % 7));
const firstOfMonth = (day: string): string => `${day.slice(0, 7)}-01`;
const lastOfMonth = (day: string): string => {
  const [y, m] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};
/** 'YYYY-MM' — the month a day is in. */
export const monthOf = (day: string): string => day.slice(0, 7);

/**
 * The period a kind and an anchor name: the anchor's calendar month, its
 * Monday-to-Sunday week, the day itself, or ALL — the first record's day to
 * today (null when nothing was recorded yet: there is no first day to start from).
 */
export function periodOf(kind: PeriodKind, anchor: string, today: string, firstRecordDay: string | null): Period | null {
  if (!isIsoDay(anchor) || !isIsoDay(today)) throw new Error(`ledger: ${JSON.stringify(anchor)} / ${JSON.stringify(today)} is not a 'YYYY-MM-DD' day`);
  if (kind === 'day') return { from: anchor, to: anchor };
  if (kind === 'week') { const monday = mondayOf(anchor); return { from: monday, to: shiftDay(monday, 6) }; }
  if (kind === 'month') return { from: firstOfMonth(anchor), to: lastOfMonth(anchor) };
  return firstRecordDay === null ? null : { from: firstRecordDay, to: today };
}

/**
 * SHEET-04 (Alex, 2026-11-30) — EVERY ROW, ALWAYS: ALL's span, worked out from the caller's own rows. `facts` are what ONE user-scoped aggregate of
 * the caller's active routines (one-offs and plans) reads (ledgerAnswer.ts allSpanAsked): the earliest start_date; the latest end_date — every one-off's
 * last day (the routines routes give each one-off its end: an empty end is its start day) and every ending plan's; the latest covers_to — every booking's
 * last day; and, SHEET-04b (Alex's yes, 2026-12-02), firstDays — the first day of each open-ended plan that starts after the latest of those, read by one
 * more user-scoped read (firstPlanDayOf). FROM is the earliest start day — today when no routine names one; TO is the latest of today, those last days and
 * those first days, so every row shows. ALL has no day limit (SHEET-04b: past LEDGER_SPAN_MAX_DAYS it was refused by name until then); a FROM after TO — an
 * open-ended plan starting after today with no day left within RULE_DAY_HORIZON — is refused by name in orderWords' terms (allOrderWords).
 */
export interface AllSpanFacts {
  readonly firstStart: string | null;
  readonly lastEnd: string | null;
  readonly lastCoversTo: string | null;
  readonly firstDays: readonly string[];
}

export type AllSpanResult =
  | { readonly ok: true; readonly from: string; readonly to: string }
  | { readonly ok: false; readonly field: 'all'; readonly message: string };

export function allSpanOf(facts: AllSpanFacts, today: string): AllSpanResult {
  for (const day of [today, facts.firstStart, facts.lastEnd, facts.lastCoversTo, ...facts.firstDays]) {
    if (day !== null && !isIsoDay(day)) throw new Error(`ledger: ALL's ${JSON.stringify(day)} is not a 'YYYY-MM-DD' day`);
  }
  const to = [facts.lastEnd, facts.lastCoversTo, ...facts.firstDays].reduce<string>((latest, day) => (day !== null && day > latest ? day : latest), today); // SHEET-04b (Alex's yes, 2026-12-02): and each later open-ended plan's first day
  const from = facts.firstStart === null ? today : facts.firstStart;
  if (to < from) return { ok: false, field: 'all', message: allOrderWords(from, to) };
  // SHEET-04b (Alex's yes, 2026-12-02): ALL has no day limit — a span past LEDGER_SPAN_MAX_DAYS was refused here by name (allSpanWords) until then.
  return { ok: true, from, to };
}

/** ‹ › : a day by one, a week by seven, a month to the first of the month before or after; ALL does not step. */
export function stepAnchor(kind: PeriodKind, anchor: string, direction: -1 | 1): string {
  if (kind === 'day') return shiftDay(anchor, direction);
  if (kind === 'week') return shiftDay(mondayOf(anchor), 7 * direction);
  if (kind === 'month') {
    const [y, m] = anchor.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1 + direction, 1)).toISOString().slice(0, 10);
  }
  return anchor;
}

export type SpanField = 'from' | 'to';

export type SpanResult =
  | { readonly ok: true; readonly from: string; readonly to: string }
  | { readonly ok: false; readonly field: SpanField; readonly message: string };

/** The route's two parameters: real days, in order, at most LEDGER_SPAN_MAX_DAYS — the first bad one named. */
export function spanInput(from: unknown, to: unknown): SpanResult {
  if (!isIsoDay(from)) return { ok: false, field: 'from', message: dayParamWords('from', from) };
  if (!isIsoDay(to)) return { ok: false, field: 'to', message: dayParamWords('to', to) };
  if (to < from) return { ok: false, field: 'to', message: orderWords(from, to) };
  const days = spanDays(from, to);
  if (days > LEDGER_SPAN_MAX_DAYS) return { ok: false, field: 'to', message: spanWords(days) };
  return { ok: true, from, to };
}

/**
 * SHEET-04 (Alex, 2026-11-30): the GET's ALL ask — `all=1&today=YYYY-MM-DD` and nothing else, today the caller's own (a
 * real day). Neither given → the span's two parameters, as ever (spanInput). Either given beside from or to → a mix, refused
 * by name; all anything but 1, today without all=1, or a today that is not a real day → refused by name, the field named.
 */
export type AllAsk =
  | { readonly ok: true; readonly all: false }
  | { readonly ok: true; readonly all: true; readonly today: string }
  | { readonly ok: false; readonly field: 'all' | 'today'; readonly message: string };

export function allAskInput(all: string | null, today: string | null, from: string | null, to: string | null): AllAsk {
  if (all === null && today === null) return { ok: true, all: false };
  if (from !== null || to !== null) return { ok: false, field: all !== null ? 'all' : 'today', message: ALL_MIX_WORDS };
  if (all === null) return { ok: false, field: 'today', message: TODAY_ALONE_WORDS };
  if (all !== '1') return { ok: false, field: 'all', message: allParamWords(all) };
  if (!isIsoDay(today)) return { ok: false, field: 'today', message: todayParamWords(today) };
  return { ok: true, all: true, today };
}

// ── THE CELL WORDS THE SUMMARY GROUPS BY (LEDGER-04: the three-dropdown filter that lived here is gone — the column filters below) ──

/** The cell's words — what the table prints, what the summary's place and COA groups are keyed by, and (LEDGER-04) what a column filter matches. */
export const cityWords = (row: LedgerSheetRow): string => (row.place === null ? BLANK : row.place.city);
export const countryWords = (row: LedgerSheetRow): string => (row.place === null || row.place.country === null ? BLANK : row.place.country);
/** COALEVELS-01 (2026-11-27): the REGION cell — what the stay's place holds between its first comma and its last (stay.ts placeParts); "—" with no stay, or a place that names none. */
export const regionWords = (row: LedgerSheetRow): string => (row.place === null || row.place.region === null ? BLANK : row.place.region);
/** COALEVELS-01 (2026-11-27): the LOCATION cell — the Location's word (locationClass.ts LOCATION_WORDS); "—" when the routine says none, or no line matched. */
export const locationCellWords = (row: Pick<LedgerSheetRow, 'location'>): string => (row.location === null ? BLANK : LOCATION_WORDS[row.location]);
/** COALEVELS-01 (2026-11-27): the COA cell — the row's WHOLE code (LedgerSegments.code); "—" when no line matched. Until then the cell printed the entity and the code alone — accountCellWords, which the tones and coaWords still read. */
export const codeCellWords = (row: Pick<LedgerSheetRow, 'segments'>): string => (row.segments === null ? BLANK : row.segments.code);
export const coaWords = (row: LedgerSheetRow): string => (row.coa === null ? BLANK : row.coa.name === null ? row.coa.account : `${row.coa.account} · ${row.coa.name}`);
export type CellWordsKey = 'city' | 'country' | 'coa';
export const CELL_WORDS: Readonly<Record<CellWordsKey, (row: LedgerSheetRow) => string>> = { city: cityWords, country: countryWords, coa: coaWords };

// ── LEDGER-04 (Alex, 2026-10-20): THE COLUMNS — FILTERS THE SHEET'S WAY, AND SORT ──

/** The twenty-three columns by key, in the head's order — LEDGER_HEAD_WORDS[i] is LEDGER_COLUMNS[i]'s word (headWordOf). TIME-03 (2026-10-26): plannedMinutes and loggedMinutes after stars, nothing reordered; sixteen until then. TIMESHEET-01 (2026-11-24): start and end after date, went after vendor — each beside the fact it extends, nothing else moved; eighteen until then. TIMESHEET-04b (2026-11-27): instagramTag after vendor, notes after description — each beside the fact it extends, nothing else moved; twenty-one until then. COALEVELS-01 (Alex, 2026-11-27): TWENTY-FIVE, in the sheet's own order — region after city, location after country, then accountName · book · subAccountName · description (the account's levels, and the items), account before budget, notes last. NO KEY IS RENAMED: each prints under the sheet's word for it (LEDGER_HEAD_WORDS). Twenty-three, in the app's order, until then. */
export { LEDGER_COLUMNS }; // SHEETWORDS-01 (2026-12-21): moved, unchanged, to ledgerColumns.ts (the leaf that imports nothing) and re-exported here · // HOST-03 (Alex, 2026-12-18): THIRTY-EIGHT — HOST · SPOTS · RSVP BY · INVITE after WHY: the row's hosted event, set and cleared from its row. RECWHAT-01 (Alex, 2026-12-05): THIRTY-FOUR — WHAT after NOTES, the last: what got done at the stop, in his own words, the record's as NOTES is. PLANWHY-01 (Alex, 2026-12-04): THIRTY-THREE — WHY after BOOKED VIA INSTAGRAM TAG: why the place was picked, one line, the plan's vendor row's. VIA-01 (Alex, 2026-11-30): THIRTY-TWO — BOOKED VIA and BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG: who was paid when it is not the vendor, and its own tag. SHEET-03 (Alex, 2026-11-29): THIRTY — COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET. SHEET-02 (Alex, 2026-11-29): TWENTY-SIX — endDate between start and end, recurring and frequency after location; plannedMinutes and loggedMinutes gone (the row keeps both fields). Twenty-five until then.
export type { LedgerColumn }; // SHEETWORDS-01 (2026-12-21): ledgerColumns.ts's, re-exported
/** A VALUE column filters by a checklist of its cell words; a MONEY column by a min and a max; a TEXT column by a contains-text. TIME-03: the two minutes columns are VALUE columns — whole minutes as words, sorted as numbers. TIMESHEET-01: START, END and WENT are VALUE columns — START and END sorted by the clock. TIMESHEET-04b (2026-11-27): INSTAGRAM TAG is a VALUE column (a checklist of the tags present); NOTES a TEXT column beside DESCRIPTION (one TEXT column until then). COALEVELS-01 (2026-11-27): REGION and LOCATION are VALUE columns — region after city, location after country. */
export const VALUE_COLUMNS = ['day', 'date', 'start', 'endDate', 'end', 'city', 'region', 'country', 'location', 'recurring', 'frequency', 'book', 'account', 'accountName', 'subAccountName', 'vendor', 'instagramTag', 'bookedVia', 'bookedViaTag', 'host', 'spots', 'rsvpBy', 'went', 'stars', 'coversFrom', 'coversTo', 'days', 'underOver'] as const; // HOST-03 (2026-12-18): HOST, SPOTS and RSVP BY are VALUE columns — a checklist of the modes, the numbers and the days and clocks present; twenty-eight · VIA-01 (2026-11-30): BOOKED VIA and its tag are VALUE columns, as VENDOR and INSTAGRAM TAG are — a checklist of the names and tags present · SHEET-03 (2026-11-29): COVERS FROM and COVERS TO (days) and DAYS (sorted as numbers) are VALUE columns, in the head's order · SHEET-02 (2026-11-29): END DATE, RECURRING and FREQUENCY are VALUE columns — a checklist of their cell words; the two minutes columns are gone
export const MONEY_COLUMNS = ['budget', 'dailyCost', 'actual', 'variance', 'match'] as const; // SHEET-03 (2026-11-29): DAILY COST — a min and a max, after BUDGET as its head
export const TEXT_COLUMNS = ['description', 'why', 'invite', 'notes', 'what'] as const; // HOST-03 (2026-12-18): INVITE is a TEXT column — WHY's contains-text — after it; five · RECWHAT-01 (2026-12-05): WHAT is a TEXT column — NOTES' contains-text — after it · PLANWHY-01 (2026-12-04): WHY is a TEXT column — NOTES' contains-text — in the head's order
export type ValueColumn = (typeof VALUE_COLUMNS)[number];
export type MoneyColumn = (typeof MONEY_COLUMNS)[number];
export type TextColumn = (typeof TEXT_COLUMNS)[number];
export type { ColumnKind } from '@/lib/table/columns'; // IDIOM-01 (2026-10-24): the idiom's three kinds — value | money | text; `date` is none (columns.ts says why)
export const columnKind = (column: LedgerColumn): ColumnKind =>
  ((MONEY_COLUMNS as readonly string[]).includes(column) ? 'money' : (TEXT_COLUMNS as readonly string[]).includes(column) ? 'text' : 'value');
export { headWordOf }; // SHEETWORDS-01 (2026-12-21): a column's name — ledgerColumns.ts's, re-exported; the one way the app says one

/** HOST-03 (2026-12-18): RSVP BY as it is said — the day and the clock to answer by, on the row's own clock ('YYYY-MM-DD HH:MM'); null with no event, or one that says none. Its cell and its CSV field both read it. */
export const rsvpByWords = (host: LedgerHost | null): string | null => (host === null || host.rsvpByAt === null ? null : `${host.rsvpByAt.date} ${host.rsvpByAt.time}`);
/** A column's cell as the table prints it — the one key a VALUE filter matches and a checklist lists, so a filter matches what is seen; "—" (BLANK) for a blank cell. */
export function cellWordsOf(row: LedgerSheetRow, column: LedgerColumn): string {
  switch (column) {
    case 'day': return dayLongWords(row.day);
    case 'date': return row.day;
    case 'start': return startCellWords(row);
    case 'endDate': return row.endDay; // SHEET-02 (2026-11-29): the day the row ends (endDayOf)
    case 'end': return endCellWords(row);
    case 'city': return cityWords(row);
    case 'region': return regionWords(row);
    case 'country': return countryWords(row);
    case 'location': return locationCellWords(row);
    case 'recurring': return recurringCellWords(row); // SHEET-02 (2026-11-29): one-time · recurring; "—" with no plan line
    case 'frequency': return frequencyCellWords(row); // SHEET-02: a recurring plan's (rruleHelpers.ts frequencyWords); "—" on a one-time row
    case 'book': return bookCellWords(row);
    case 'account': return codeCellWords(row); // COALEVELS-01 (2026-11-27): the row's WHOLE code — accountCellWords (the entity and the code alone) until then
    case 'accountName': return accountNameCellWords(row);
    case 'subAccountName': return row.description;
    case 'vendor': return vendorCellWords(row.vendor);
    case 'instagramTag': return tagCellWords(row.instagramTag);
    case 'bookedVia': return vendorCellWords(row.bookedVia); // VIA-01 (2026-11-30): as VENDOR's — "—" booked direct
    case 'bookedViaTag': return tagCellWords(row.bookedViaTag); // VIA-01: as INSTAGRAM TAG's — the tag with its @, "—" for none
    case 'why': return noteCellWords(row.why); // PLANWHY-01 (2026-12-04): as NOTES' — the line, "—" for none
    // HOST-03 (2026-12-18): the row's hosted event — HOST the mode's word, SPOTS the number, RSVP BY the day and the clock on the row's own clock, INVITE the line as NOTES'; "—" for none in each.
    case 'host': return row.host === null ? BLANK : HOST_WORDS[row.host.mode];
    case 'spots': return row.host === null || row.host.spots === null ? BLANK : String(row.host.spots);
    case 'rsvpBy': return rsvpByWords(row.host) ?? BLANK;
    case 'invite': return noteCellWords(row.host === null ? null : row.host.invite);
    case 'went': return wentCellWords(row);
    case 'stars': return starsCellWords(row.rating);
    case 'budget': return budgetCellWords(row.cents);
    case 'coversFrom': { const covers = rowCoversOf(row); return covers === null ? BLANK : covers.from; } // RECUR-03 (2026-12-02): what the row covers (rowCoversOf) — a booking's days, a day of a repeating plan its own · SHEET-03 (2026-11-29): a booking's days, DAYS and DAILY COST — "—" on a row that covers nothing
    case 'coversTo': { const covers = rowCoversOf(row); return covers === null ? BLANK : covers.to; }
    case 'days': return daysCellWords(row);
    case 'dailyCost': return budgetCellWords(dailyCostCentsOf(row));
    case 'actual': return actualCellWords(row);
    case 'variance': return varianceCellWords(row.varianceCents);
    case 'match': return matchCellWords(row.match);
    case 'underOver': return underOverWords(row.varianceCents);
    case 'description': return noteCellWords(descriptionOf(row)); // TIMESHEET-04b (2026-11-27): a plan row's planned items, a recorded row's note (descriptionOf) — the record's note alone until then
    case 'notes': return noteCellWords(row.notes);
    case 'what': return noteCellWords(row.what); // RECWHAT-01 (2026-12-05): as NOTES' — the line, "—" for none
  }
}
/** A MONEY column's figure in cents — the CSV's own figure for the cell (ACTUAL as held whether done or skipped; MATCH the readable sum); null is a blank cell. */
export const cellCentsOf = (row: LedgerSheetRow, column: MoneyColumn): number | null =>
  (column === 'budget' ? row.cents : column === 'actual' ? row.actualCents : column === 'variance' ? row.varianceCents : column === 'dailyCost' ? dailyCostCentsOf(row) : readableMatchCents(row.match));
/** A TEXT column's text — what its contains-text reads (IDIOM-01): DESCRIPTION is what the cell prints (descriptionOf — TIMESHEET-04b, 2026-11-27: a plan row's planned items, a recorded row's note; the record's note alone until then), NOTES the record's notes; null is a blank cell. */
export function cellTextOf(row: LedgerSheetRow, column: TextColumn): string | null {
  switch (column) {
    case 'description': return descriptionOf(row);
    case 'why': return row.why; // PLANWHY-01 (2026-12-04): the row's why — what its contains-text reads; null is a blank cell
    case 'invite': return row.host === null ? null : row.host.invite; // HOST-03 (2026-12-18): the event's invite — what its contains-text reads; null is a blank cell
    case 'notes': return row.notes;
    case 'what': return row.what; // RECWHAT-01 (2026-12-05): the record's what — what its contains-text reads; null is a blank cell
  }
}

// ── IDIOM-01 (Alex, 2026-10-24): THE FILTERS AND THE SORT ARE THE SHARED IDIOM'S ──
//
// "The table idiom becomes one shared component." The filter shapes, the filter rule (OR within a column, AND across; "(blank)" a
// value; money min/max, inclusive; a contains-text), the checklist values, the bound parser, the sort (one column, ascending then
// descending then the table's own order, blanks last both ways) and their words left for src/lib/table/ (filters.ts, sort.ts,
// words.ts, csv.ts), lifted verbatim — a second table (JOURNAL-07) reads them there. The ledger keeps what is its own: the sixteen
// columns, their cell words, what each sorts by and its CSV fields, as a spec the idiom reads (LEDGER_TABLE, with the CSV below);
// every function it exported keeps its name and its shape by calling the idiom with that spec, so the screen, the tests and the
// CSV bytes are as they were.
export type { ValueFilter, MoneyFilter, TextFilter, ColumnValue, BoundResult } from '@/lib/table/filters';
export { NO_VALUE_FILTER, NO_MONEY_FILTER, NO_TEXT_FILTER, containsNeedle, choiceWords, boundCentsOf, boundDollarsOf } from '@/lib/table/filters';
export type { SortDirection } from '@/lib/table/sort';
export type { SortKey } from '@/lib/table/columns';
export { nextSort } from '@/lib/table/sort';
/** The ledger's filters: one per column, by the column's kind — the idiom's three shapes in a typed map of twenty-six (sixteen until TIME-03; eighteen until TIMESHEET-01; twenty-one until TIMESHEET-04b; twenty-three until COALEVELS-01; twenty-five until SHEET-02). */
export type ColumnFilters = { readonly [C in ValueColumn]: ValueFilter } & { readonly [C in MoneyColumn]: MoneyFilter } & { readonly [C in TextColumn]: TextFilter };
export const NO_COLUMN_FILTERS: ColumnFilters = Object.freeze({
  day: NO_VALUE_FILTER, date: NO_VALUE_FILTER, start: NO_VALUE_FILTER, endDate: NO_VALUE_FILTER, end: NO_VALUE_FILTER, city: NO_VALUE_FILTER, region: NO_VALUE_FILTER, country: NO_VALUE_FILTER, location: NO_VALUE_FILTER, recurring: NO_VALUE_FILTER, frequency: NO_VALUE_FILTER, book: NO_VALUE_FILTER, account: NO_VALUE_FILTER, accountName: NO_VALUE_FILTER,
  subAccountName: NO_VALUE_FILTER, vendor: NO_VALUE_FILTER, instagramTag: NO_VALUE_FILTER, bookedVia: NO_VALUE_FILTER, bookedViaTag: NO_VALUE_FILTER, went: NO_VALUE_FILTER, stars: NO_VALUE_FILTER, underOver: NO_VALUE_FILTER,
  budget: NO_MONEY_FILTER, actual: NO_MONEY_FILTER, variance: NO_MONEY_FILTER, match: NO_MONEY_FILTER, dailyCost: NO_MONEY_FILTER,
  coversFrom: NO_VALUE_FILTER, coversTo: NO_VALUE_FILTER, days: NO_VALUE_FILTER, // SHEET-03 (2026-11-29)
  host: NO_VALUE_FILTER, spots: NO_VALUE_FILTER, rsvpBy: NO_VALUE_FILTER, invite: NO_TEXT_FILTER, // HOST-03 (2026-12-18): the four, by kind — HOST, SPOTS and RSVP BY a checklist, INVITE a contains-text
  description: NO_TEXT_FILTER, why: NO_TEXT_FILTER, notes: NO_TEXT_FILTER, what: NO_TEXT_FILTER, // RECWHAT-01 (2026-12-05): WHAT's contains-text, NOTES' own · PLANWHY-01 (2026-12-04): WHY's contains-text
});
/** Whether a column's filter narrows anything — the mark on its header. */
export const columnFilterOn = (filters: ColumnFilters, column: LedgerColumn): boolean => filterOn(filters, column, columnKind(column));
export const anyColumnFilterOn = (filters: ColumnFilters): boolean => anyFilterOn(LEDGER_TABLE, filters);
/** One row against every column's filter: within a VALUE column the ticks are OR (the row's cell is not among the dropped); across columns AND. */
export const rowPassesFilters = (row: LedgerSheetRow, filters: ColumnFilters): boolean => rowPasses(row, filters, LEDGER_TABLE);
/** The rows shown, in the order given. Nothing else changes — the TOTAL row, the coverage, the summary and the CSV follow these. TIMESHEET-01: over the sheet's rows, or the recorded rows alone — what is handed in comes back. */
export const applyColumnFilters = <R extends LedgerSheetRow>(rows: readonly R[], filters: ColumnFilters): R[] => filterRows(rows, filters, LEDGER_TABLE);
/** The distinct values of a VALUE column among the rows loaded, each with its count, in the column's own sort order (sortRows ascending) — a blank last. */
export const columnValues = (rows: readonly LedgerSheetRow[], column: ValueColumn): ColumnValue[] => columnValuesOf(rows, ledgerColumnOf(column));

/** One column, ascending or descending; null is the ledger's own order (newest day first, then the card's clock). */
export type LedgerSort = TableSort<LedgerColumn>;
/** Monday 1 … Sunday 7, from the day's UTC parts (a calendar day, no zone). */
export const weekdayNumber = (day: string): number => ((new Date(utc(day)).getUTCDay() + 6) % 7) + 1;
/** TIMESHEET-01: START sorts by the clock — 'all day' before every clock (ALL_DAY_FIRST, under 00:00's 0), a blank last. */
const ALL_DAY_FIRST = -1;
/** A clock as its sort number — minutes past midnight; null for a blank. */
const clockSortNumber = (clock: string | null): number | null => (clock === null ? null : clockMinutesOf(clock));
/** What a column sorts by: a number (cents, stars, the weekday Mon…Sun as 1…7, a clock as minutes past midnight), a text (localeCompare, numeric), or null for a blank cell — last in both directions. */
export function sortKeyOf(row: LedgerSheetRow, column: LedgerColumn): SortKey {
  switch (column) {
    case 'day': return num(weekdayNumber(row.day));
    case 'date': return text(row.day);
    case 'start': return num(row.id === null && row.allDay ? ALL_DAY_FIRST : clockSortNumber(row.time));
    case 'endDate': return text(row.endDay); // SHEET-02 (2026-11-29)
    case 'end': return num(clockSortNumber(endOf(row)));
    case 'city': return text(row.place === null ? null : row.place.city);
    case 'region': return text(row.place === null ? null : row.place.region);
    case 'country': return text(row.place === null ? null : row.place.country);
    case 'location': return text(row.location === null ? null : LOCATION_WORDS[row.location]);
    case 'recurring': return text(row.recurring); // SHEET-02 (2026-11-29)
    case 'frequency': return text(row.frequency);
    case 'book': return text(row.book);
    case 'account': return text(row.segments === null ? null : row.segments.code); // COALEVELS-01 (2026-11-27): by the whole code — the entity and the code alone until then
    case 'accountName': return text(row.coa === null ? null : row.coa.name);
    case 'subAccountName': return text(row.description);
    case 'vendor': return text(row.vendor);
    case 'instagramTag': return text(row.instagramTag);
    case 'bookedVia': return text(row.bookedVia); // VIA-01 (2026-11-30): as VENDOR's and INSTAGRAM TAG's
    case 'bookedViaTag': return text(row.bookedViaTag);
    case 'why': return text(row.why); // PLANWHY-01 (2026-12-04): as NOTES' — by its text
    // HOST-03 (2026-12-18): HOST by its place in HOST_MODES — the order a host is offered them; SPOTS by the number; RSVP BY by its ISO instant; INVITE by its text. A blank is last, as every column's.
    case 'host': return num(row.host === null ? null : HOST_MODES.indexOf(row.host.mode));
    case 'spots': return num(row.host === null ? null : row.host.spots);
    case 'rsvpBy': return text(row.host === null ? null : row.host.rsvpBy);
    case 'invite': return text(row.host === null ? null : row.host.invite);
    case 'went': return text(wentOf(row));
    case 'stars': return num(row.rating);
    case 'budget': case 'actual': case 'variance': case 'match': case 'dailyCost': return num(cellCentsOf(row, column));
    case 'coversFrom': { const covers = rowCoversOf(row); return text(covers === null ? null : covers.from); } // RECUR-03 (2026-12-02): what the row covers (rowCoversOf) · SHEET-03 (2026-11-29): by the day; DAYS as a number
    case 'coversTo': { const covers = rowCoversOf(row); return text(covers === null ? null : covers.to); }
    case 'days': { const covers = rowCoversOf(row); return num(covers === null ? null : covers.days); }
    case 'underOver': return text(row.varianceCents === null ? null : varianceSignWords(row.varianceCents));
    case 'description': return text(descriptionOf(row));
    case 'notes': return text(row.notes);
    case 'what': return text(row.what); // RECWHAT-01 (2026-12-05): as NOTES' — by its text
  }
}
/** The rows by one column; ties keep the order given (a stable sort), blanks last either way; null gives the rows as they came. The TOTAL row is not a row here. */
export const sortRows = <R extends LedgerSheetRow>(rows: readonly R[], sort: LedgerSort | null): R[] => sortTableRows(rows, sort, LEDGER_TABLE);

/** RETRO-01's left-out count, summed over the roles (leftOutWords prints it). */
export const leftOutTotal = (left: Readonly<Record<NoMoneyRole, number>>): number => NO_MONEY_ROLES.reduce((sum, role) => sum + left[role], 0);
/**
 * The notes under the TOTAL row that have something to say — the n of "n notes": the four coverage lines whenever a row is shown (VARIANCE,
 * MATCH, and TIME-03's PLANNED HOURS and LOGGED HOURS — two until then), and each
 * said line whose count is above 0 (no line, no stay, unplaced, not recorded, left out, not placed — and LINK-LAW-01's reversed). The TODAY
 * rule and the every-book line are shown only when open and never counted; a line whose count is 0 is neither counted nor shown.
 */
export const notesCount = (said: LedgerSaid, shownRows: number): number =>
  [shownRows, shownRows, shownRows, shownRows, said.noLine, said.noPlace, said.unplaced.length, said.notRecorded, leftOutTotal(said.leftOut), said.notPlaced, said.reversed].filter((n) => n > 0).length;

// ── THE TOTALS AND THE SUMMARY ──────────────────────────────────────────────

export interface LedgerTotals {
  /** The BUDGET cells shown summed; null when none shows one. */
  readonly budgetCents: number | null;
  /** The actuals summed; null when no row carries one — "—", never $0. */
  readonly actualCents: number | null;
  /** The tone (dayTotals): the actual against the budgets of the rows that carry an actual. */
  readonly over: boolean | null;
  /** "▼ $3 under" · "▲ $4.25 over" · "on plan" · "—" when either figure is unknown — by the same rule. */
  readonly words: string;
  /** LEDGER-02 (amended): the VARIANCE column's sum — Σ varianceCents over the rows that carry both a budget and an actual; null when no row does. Nothing summed from a blank. */
  readonly varianceCents: number | null;
  /** LEDGER-02 (amended): how many of the rows carry a variance — the n of "the n of m rows" said under the table. */
  readonly withVariance: number;
  /** LEDGER-03: the MATCH column's sum — Σ over the rows with a readable sum (readableMatchCents); null when none has one. */
  readonly matchCents: number | null;
  /** LEDGER-03: how many of the rows have a readable sum — the n of "MATCH totals the n of m rows". */
  readonly withMatch: number;
  /** TIME-03: Σ plannedMinutes over the rows that carry one — whole minutes (the summary prints hours, hoursWords); null when none does, never 0. */
  readonly plannedMinutes: number | null;
  /** TIME-03: how many of the rows carry planned minutes — the n of the PLANNED HOURS coverage line. */
  readonly withPlanned: number;
  /** TIME-03: Σ loggedMinutes over the rows that carry one — whole minutes; null when none does, never 0. */
  readonly loggedMinutes: number | null;
  /** TIME-03: how many of the rows carry logged minutes — the n of the LOGGED HOURS coverage line. */
  readonly withLogged: number;
}

/** LEDGER-03: a row's match as a figure that may be summed — the sum when every linked posting was readable; null with no link, or with any unreadable posting. */
export const readableMatchCents = (match: LedgerMatch | null): number | null => (match === null || match.unreadable > 0 ? null : match.cents);

/** The card's TOTAL-row rule over the rows shown (dayTotals, reused): the records are always read here, so the spent is the actuals summed. */
export function ledgerTotals(rows: readonly LedgerSheetRow[]): LedgerTotals {
  const actuals = rows.map((r) => r.actualCents).filter((c): c is number => c !== null);
  const totals = dayTotals({ stops: rows, spentCents: actuals.reduce((sum, c) => sum + c, 0), withActual: actuals.length }, null);
  const variances = rows.map((r) => r.varianceCents).filter((c): c is number => c !== null);
  const matches = rows.map((r) => readableMatchCents(r.match)).filter((c): c is number => c !== null);
  // TIME-03: the minutes summed over the rows that carry them — nothing summed from a blank; null, not 0, when none does.
  const planned = rows.map((r) => r.plannedMinutes).filter((m): m is number => m !== null);
  const logged = rows.map((r) => r.loggedMinutes).filter((m): m is number => m !== null);
  return {
    budgetCents: totals.budgetCents,
    actualCents: totals.actualCents,
    over: totals.over,
    words: deltaWords(totals.actualCents, totals.recordedBudgetCents).text,
    varianceCents: variances.length === 0 ? null : variances.reduce((sum, c) => sum + c, 0),
    withVariance: variances.length,
    matchCents: matches.length === 0 ? null : matches.reduce((sum, c) => sum + c, 0),
    withMatch: matches.length,
    plannedMinutes: planned.length === 0 ? null : planned.reduce((sum, m) => sum + m, 0),
    withPlanned: planned.length,
    loggedMinutes: logged.length === 0 ? null : logged.reduce((sum, m) => sum + m, 0),
    withLogged: logged.length,
  };
}

/** LEDGER-02 (2026-10-19): a seventh group, BOOK — the row's book; rows with no book under NO_BOOK_GROUP_WORDS. COALEVELS-01 (Alex, 2026-11-27): TEN — region after city, location after country, type after the category ('coa'). The keys keep their names; their chips say the sheet's words (GROUP_WORDS). */
export const GROUP_KEYS = ['day', 'week', 'month', 'city', 'region', 'country', 'location', 'coa', 'type', 'book'] as const;
export type GroupKey = (typeof GROUP_KEYS)[number];

export interface LedgerGroup {
  readonly key: string;
  readonly label: string;
  /** The days the group has records on. TIMESHEET-01 (2026-11-24): a day that carries only planned rows is not one — 0 for a group with no record. */
  readonly days: number;
  readonly totals: LedgerTotals;
  /** The actual over the days it has records on, whole cents; null while the actual is unknown. */
  readonly perDayCents: number | null;
  /** The ratings' mean and how many stops were rated; null when none was. */
  readonly stars: { readonly average: number; readonly rated: number } | null;
}

const MONTH_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
/** "Oct 2026" */
export const monthWords = (month: string): string => MONTH_FORMAT.format(new Date(utc(`${month}-01`)));
/** "week of Mon Oct 12" */
export const weekWords = (monday: string): string => `week of ${dayShortWords(monday)}`;

/** COALEVELS-01 (2026-11-27): a row's TYPE group — its category's name, then its own name: one name under two categories is two types. */
export const typeGroupWords = (row: LedgerSheetRow): string => `${accountNameCellWords(row)} › ${row.description}`;
const groupKeyOf = (row: LedgerSheetRow, by: GroupKey): string =>
  by === 'day' ? row.day : by === 'week' ? mondayOf(row.day) : by === 'month' ? monthOf(row.day) : by === 'book' ? bookGroupWords(row) : by === 'region' ? regionWords(row) : by === 'location' ? locationCellWords(row) : by === 'type' ? typeGroupWords(row) : CELL_WORDS[by](row);
const groupLabelOf = (key: string, by: GroupKey): string => (by === 'day' ? dayShortWords(key) : by === 'week' ? weekWords(key) : by === 'month' ? monthWords(key) : key);

/**
 * The rows shown, grouped by one selector: time groups newest first, place, COA and book groups in their words' order.
 * TIMESHEET-01 (Alex, 2026-11-24): the rows are the sheet's, so a group may hold planned rows — its DAYS count only the days that
 * carry a record (a went or a skipped row), and ACTUAL PER RECORDED DAY divides by those, never by a planned day; a group with no
 * record has 0 days and no per-day figure (its actual is null — nothing was logged).
 */
export function ledgerSummary(rows: readonly LedgerSheetRow[], by: GroupKey): LedgerGroup[] {
  const groups = new Map<string, LedgerSheetRow[]>();
  for (const row of rows) {
    const key = groupKeyOf(row, by);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const byTime = by === 'day' || by === 'week' || by === 'month';
  const keys = [...groups.keys()].sort((a, b) => (byTime ? cmp(b, a) : a.localeCompare(b)));
  return keys.map((key) => {
    const members = groups.get(key) as LedgerSheetRow[];
    const days = new Set(members.filter((r) => r.id !== null).map((r) => r.day)).size;
    const totals = ledgerTotals(members);
    const ratings = members.map((r) => r.rating).filter((r): r is number => r !== null);
    return {
      key,
      label: groupLabelOf(key, by),
      days,
      totals,
      perDayCents: totals.actualCents === null ? null : Math.round(totals.actualCents / days),
      stars: ratings.length === 0 ? null : { average: ratings.reduce((sum, r) => sum + r, 0) / ratings.length, rated: ratings.length },
    };
  });
}

// ── WORDS ───────────────────────────────────────────────────────────────────

/** LEDGER-02 (Alex, 2026-10-19): "It's really a Task Ledger, not a City Ledger." TIMESHEET-01 (Alex, 2026-11-24): the title is 'Time sheet' — the table is the sheet of what was planned, with what was recorded on it; 'Task ledger' until then. Nothing else is renamed. */
export const LEDGER_TITLE_WORDS = 'Time sheet';
/**
 * LEDGER-02: the sixteen columns in Alex's order — one fact each, nothing combined. LEDGER-04 (Alex, 2026-10-20): the stop's name is
 * the SUB ACCOUNT NAME (was DESCRIPTION) and the record's note is the DESCRIPTION (was NOTES); the CSV header follows (ledgerCsv).
 * TIME-03 (Alex, 2026-10-26): eighteen — PLANNED MIN · LOGGED MIN after STARS, nothing reordered (the day card's minutes, as the row holds them).
 * TIMESHEET-01 (Alex, 2026-11-24): twenty-one — START · END after DATE, WENT after VENDOR, each beside the fact it extends; no other column renamed, moved or restyled.
 * TIMESHEET-04b (Alex, 2026-11-27): twenty-three — INSTAGRAM TAG after VENDOR ("tag is own column"), NOTES after DESCRIPTION, each beside the fact it extends; the twenty-one as they stood.
 * COALEVELS-01 (Alex, 2026-11-27): TWENTY-FIVE, in the sheet's own words and order — REGION after CITY, LOCATION after COUNTRY; CATEGORY, ENTITY, TYPE and ITEMS where ACCOUNT NAME, BOOK, SUB ACCOUNT NAME and DESCRIPTION stood; COA (was ACCOUNT) before BUDGET; NOTES last.
 * SHEET-02 (Alex, 2026-11-29 — "it should be start date, start time, end date, end time"; "not sure that mins logged, mins planned is honestly needed"): TWENTY-SIX — DATE, START and END are START DATE, START TIME and END TIME, END DATE between them; RECURRING · FREQUENCY after LOCATION; PLANNED MIN · LOGGED MIN gone.
 */
export { LEDGER_HEAD_WORDS }; // SHEETWORDS-01 (2026-12-21): THE NAMES, in LEDGER_COLUMNS' order — moved to ledgerColumns.ts with them and re-exported here; the capitals stood here until then · // HOST-03 (2026-12-18): HOST · SPOTS · RSVP BY · INVITE after WHY — hostedEvents.ts HOST_HEADS, spread here and never retyped · RECWHAT-01 (2026-12-05): WHAT after NOTES, the last · PLANWHY-01 (2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG · VIA-01 (2026-11-30): BOOKED VIA · BOOKED VIA INSTAGRAM TAG after INSTAGRAM TAG · SHEET-03 (2026-11-29): COVERS FROM · COVERS TO · DAYS · DAILY COST after BUDGET
/** The money columns — right-aligned in the table. */
export const MONEY_HEAD_WORDS: readonly string[] = MONEY_COLUMNS.map(headWordOf); // SHEETWORDS-01 (2026-12-21): each money column's name by headWordOf, in MONEY_COLUMNS' order — the five typed until then · // SHEET-03 (2026-11-29): DAILY COST, a money column
export const PERIOD_WORDS: Readonly<Record<PeriodKind, string>> = { month: 'Month', week: 'Week', day: 'Day', all: 'All' };
// LEDGER-04 (Alex, 2026-10-20): the column filters' and the sort's words — the dropdowns' FILTER_WORDS went with them; ALL_WORDS is the checklist's "all" link now.
// IDIOM-01 (Alex, 2026-10-24): the words are src/lib/table/words.ts's — the same constants, re-exported, so the screen and the tests read them here still.
export { ALL_WORDS, NONE_WORDS, FILTER_OPEN_WORDS, FILTER_ON_MARK, SORT_MARKS, CLEAR_FILTERS_WORDS, BLANK_CHOICE_WORDS, NARROW_FROM, NARROW_WORDS, MIN_WORDS, MAX_WORDS, CONTAINS_WORDS, CLOSE_FILTER_WORDS, filterLabelWords, sortLabelWords, boundTypedWords } from '@/lib/table/words';
/** The notes toggle under the TOTAL row: "3 notes ▸" closed, "3 notes ▾" open. */
export const NOTES_CLOSED_MARK = '▸';
export const NOTES_OPEN_MARK = '▾';
export const notesToggleWords = (n: number, open: boolean): string => `${n} note${n === 1 ? '' : 's'} ${open ? NOTES_OPEN_MARK : NOTES_CLOSED_MARK}`;
export const PREVIOUS_WORDS = '‹';
export const NEXT_WORDS = '›';
export const SUMMARY_TITLE_WORDS = 'over time, by place and by entity'; // COALEVELS-01 (2026-11-27): the sheet's word for the book — 'over time, by place and by book' until then
export const BY_WORDS = 'by';
export const GROUP_WORDS: Readonly<Record<GroupKey, string>> = { day: 'Day', week: 'Week', month: 'Month', city: 'City', region: 'Region', country: 'Country', location: 'Location', coa: 'Category', type: 'Type', book: 'Entity' }; // COALEVELS-01 (2026-11-27): ten chips in the sheet's words — Region, Location and Type are new; 'COA' and 'Book' until then
/** TIME-03 (Alex, 2026-10-26): PLANNED HOURS · LOGGED HOURS after STARS — each group's minutes summed, printed as hours (hoursWords); six heads until then. */
export const SUMMARY_HEAD_WORDS = ['DAYS', 'BUDGET', 'ACTUAL', 'UNDER / OVER', 'ACTUAL PER RECORDED DAY', 'STARS', 'PLANNED HOURS', 'LOGGED HOURS'] as const;
export const TOTAL_WORDS = 'TOTAL';
export const LEDGER_LOADING_WORDS = 'reading the ledger…';
export const ledgerFailedWords = (words: string): string => `The ledger could not be read — ${words}`;
/** SHEET-04 (Alex, 2026-11-30): NO_FIRST_RECORD_WORDS and firstRecordUnplacedWords stood here — ALL with nothing recorded, and ALL whose first record's zone could not be read; the time sheet's two no-first lines were their only readers, and ALL has its span from the caller's rows now (allSpanOf). */
/** "Oct 1 – Oct 31" as the period's own words: the card's day words at both ends. */
export const periodWords = (p: Period): string => (p.from === p.to ? dayShortWords(p.from) : `${dayShortWords(p.from)} – ${dayShortWords(p.to)}`);
/** TIMESHEET-01 (Alex, 2026-11-24): the sheet lists the plan too — an empty period has nothing planned and nothing recorded ('no stop recorded …' until then). */
export const noRowsWords = (p: Period): string => `nothing planned or recorded ${periodWords(p)}`;
export { NO_ROWS_SHOWN_WORDS } from '@/lib/table/words'; // IDIOM-01 (2026-10-24): the idiom's empty state — the table stays, the words say no row matches
/** "★★★★" — ★ × rating; a rating outside 1–5 is the database's error, never drawn. */
export function ledgerStarsWords(rating: number): string {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error(`ledger: a rating is 1 to 5, not ${rating}`);
  return '★'.repeat(rating);
}
/** "★ 3.8 (4 rated)" */
export const averageStarsWords = (stars: { readonly average: number; readonly rated: number }): string => `★ ${stars.average.toFixed(1)} (${stars.rated} rated)`;
/** The ACTUAL cell: "skipped" adds nothing; done without an amount is "—"; else the actual ALONE (LEDGER-02: the delta is the VARIANCE column's — one fact per cell). */
export const actualCellWords = (row: Pick<LedgerSheetRow, 'outcome' | 'actualCents' | 'cents'>): string =>
  (row.outcome === 'skipped' ? SKIPPED_WORD : row.actualCents === null ? BLANK : planDollars(row.actualCents));
/** LEDGER-02: the BOOK cell — the word, or "—" when no line matched. */
export const bookCellWords = (row: Pick<LedgerSheetRow, 'book'>): string => (row.book === null ? BLANK : row.book);
/** LEDGER-02: the BOOK group's key for a row with no book. */
export const NO_BOOK_GROUP_WORDS = 'no account';
export const bookGroupWords = (row: Pick<LedgerSheetRow, 'book'>): string => (row.book === null ? NO_BOOK_GROUP_WORDS : row.book);
/** LEDGER-02: the ACCOUNT cell — the code with its letter ("P-6150"), or "—"; the ACCOUNT NAME cell — the chart's name, or "—". */
export const accountCellWords = (row: Pick<LedgerSheetRow, 'coa'>): string => (row.coa === null ? BLANK : row.coa.account);
export const accountNameCellWords = (row: Pick<LedgerSheetRow, 'coa'>): string => (row.coa === null || row.coa.name === null ? BLANK : row.coa.name);
/** LEDGER-02: the VARIANCE cell — dollars with its sign and two decimals ("−$1.02", "+$2.00", "$0.00"); "—" when the variance is unknown (amended: ONE marker on screen), never 0. */
export const varianceCellWords = (cents: number | null): string => (cents === null ? BLANK : cents > 0 ? `+${formatCents(cents)}` : formatCents(cents));
/** LEDGER-03: the MATCH cell — the readable sum in the table's dollars; "—" with no link, or with any unreadable posting (the cell's title names them, matchCellTitle). */
export const matchCellWords = (match: LedgerMatch | null): string => planDollars(readableMatchCents(match));
export const unreadableWords = (n: number): string => `${n} posting${n === 1 ? '' : 's'} unreadable`;
export const matchCellTitle = (match: LedgerMatch | null): string | null => (match === null || match.unreadable === 0 ? null : unreadableWords(match.unreadable));
/** LEDGER-03: the cue — the readable sum against ACTUAL to the cent; null when either is unknown (no tone). */
export type MatchState = 'equal' | 'differs';
export const matchState = (match: LedgerMatch | null, actualCents: number | null): MatchState | null => {
  const cents = readableMatchCents(match);
  if (cents === null || actualCents === null) return null;
  return cents === actualCents ? 'equal' : 'differs';
};
/** LEDGER-03: the TOTAL row's MATCH — the column's sum over the rows with a readable sum, or "—". */
export const matchTotalWords = (cents: number | null): string => planDollars(cents);
export const UNDER_WORDS = 'under';
export const OVER_WORDS = 'over';
export const EVEN_WORDS = 'even';
/** The sign of a KNOWN variance as a word — the one rule the screen and the CSV both call. */
export const varianceSignWords = (varianceCents: number): string => (varianceCents < 0 ? UNDER_WORDS : varianceCents > 0 ? OVER_WORDS : EVEN_WORDS);
/** LEDGER-02: the UNDER / OVER cell — the sign of the variance as a word; "—" when the variance is unknown (amended: ONE marker on screen). */
export const underOverWords = (varianceCents: number | null): string => (varianceCents === null ? BLANK : varianceSignWords(varianceCents));
/**
 * The coverage of a column's total, said under the table — n the rows the total sums, m the rows shown. One words rule for the two
 * columns: "<HEAD> totals the 3 of 5 rows <rows>" · "<HEAD> totals all 5 rows" · n = 0: the cell is "—" and the line says so (<none>).
 */
const coverageWordsOf = (head: string, qualifiers: { readonly rows: string; readonly none: string }, n: number, m: number): string => {
  if (n < 0 || m < 0 || n > m || !Number.isInteger(n) || !Number.isInteger(m)) throw new Error(`ledger: ${n} of ${m} rows is no coverage`);
  if (n === 0) return `${head} totals none of the ${m} row${m === 1 ? '' : 's'} — ${qualifiers.none}`;
  if (n === m) return `${head} totals all ${m} row${m === 1 ? '' : 's'}`;
  return `${head} totals the ${n} of ${m} rows ${qualifiers.rows}`;
};
/** LEDGER-02 (amended): the VARIANCE total's coverage — n the rows that carry both a budget and an actual (totals.withVariance). */
export const varianceCoverageWords = (n: number, m: number): string => coverageWordsOf(headWordOf('variance'), { rows: 'that carry both a budget and an actual', none: 'no row carries both a budget and an actual' }, n, m);
/** LEDGER-03: the MATCH total's coverage — n the rows with a readable sum (totals.withMatch); the line that replaced the LEDGER-02 note. */
export const matchCoverageWords = (n: number, m: number): string => coverageWordsOf(headWordOf('match'), { rows: 'linked to the books', none: 'no row is linked to the books' }, n, m);
/** TIME-03: the hours' coverage — n the rows that carry the minutes (totals.withPlanned / totals.withLogged), m the rows shown; the one words rule. */
export const plannedCoverageWords = (n: number, m: number): string => coverageWordsOf('PLANNED HOURS', { rows: 'that carry planned minutes', none: 'no row carries planned minutes' }, n, m);
export const loggedCoverageWords = (n: number, m: number): string => coverageWordsOf('LOGGED HOURS', { rows: 'that carry logged minutes', none: 'no row carries logged minutes' }, n, m);
/** TIME-03: a minutes cell — whole minutes as the number alone ("45"); "—" for null. A fractional or negative figure is the database's error (the migration's CHECK holds a day), never drawn. */
export const minutesCellWords = (minutes: number | null): string => {
  if (minutes === null) return BLANK;
  if (!Number.isInteger(minutes) || minutes < 0) throw new Error(`ledger: minutes are a whole number of minutes, not ${minutes}`);
  return String(minutes);
};
/** TIME-03: hours to one decimal from whole minutes — "0.8" for 45, "1.0" for 60 (minutes ÷ 60, the screen's formatting only; the figure underneath stays minutes); "—" for null — a group with no minutes says so, never 0.0. */
export const hoursWords = (minutes: number | null): string => (minutes === null ? BLANK : (minutes / 60).toFixed(1));
export const starsCellWords = (rating: number | null): string => (rating === null ? BLANK : ledgerStarsWords(rating));
export const noteCellWords = (note: string | null): string => (note === null ? BLANK : note);
export const vendorCellWords = (vendor: string | null): string => (vendor === null ? BLANK : vendor);
/** TIMESHEET-04b (2026-11-27): the INSTAGRAM TAG cell — the tag with its @ (planVendor.ts instagramTagWords: the row holds it without), "—" with none. */
export const tagCellWords = (tag: string | null): string => (tag === null ? BLANK : instagramTagWords(tag));
/** TIMESHEET-04b (2026-11-27): the DESCRIPTION cell's title on a row that prints its planned items (plannedDescription) — what the faint italic text is. */
export const PLANNED_ITEMS_TITLE_WORDS = "planned — the record's own line stands here once this stop is recorded";
/** TIMESHEET-01: the START, END and WENT cells — the row's fact (startOf, endOf, wentOf), "—" for a blank: an all-day line's END and WENT, a clock or minutes not stated. */
const factCellWords = (fact: string | null): string => (fact === null ? BLANK : fact);
export const startCellWords = (row: LedgerSheetRow): string => factCellWords(startOf(row));
export const endCellWords = (row: LedgerSheetRow): string => factCellWords(endOf(row));
/** SHEET-02 (2026-11-29): the RECURRING and FREQUENCY cells — the row's words, "—" for a blank (no plan line; a one-time row's FREQUENCY). */
export const recurringCellWords = (row: Pick<LedgerSheetRow, 'recurring'>): string => factCellWords(row.recurring);
export const frequencyCellWords = (row: Pick<LedgerSheetRow, 'frequency'>): string => factCellWords(row.frequency);
export const wentCellWords = (row: LedgerSheetRow): string => factCellWords(wentOf(row));
export const budgetCellWords = (cents: number | null): string => planDollars(cents);
export const daysWords = (days: number): string => (days === 1 ? '1 day' : `${days} days`);
export const perDayWords = (cents: number | null): string => planDollars(cents);
/** The route's refusals. */
export const dayParamWords = (field: SpanField, raw: unknown): string => `${field} ${JSON.stringify(raw)} is not a 'YYYY-MM-DD' day`;
export const orderWords = (from: string, to: string): string => `to ${to} is before from ${from}`;
export const spanWords = (days: number): string => `from and to span ${days} days — at most ${LEDGER_SPAN_MAX_DAYS}`;
/** SHEET-04 (Alex, 2026-11-30): the ALL ask's refusals (allAskInput), and ALL's own span refused (allSpanOf) — in orderWords' terms, its two days named (SHEET-04b, Alex's yes, 2026-12-02: ALL has no day limit; in spanWords' terms too until then). */
export const ALL_MIX_WORDS = 'all=1 with today asks for ALL; from and to ask for a span — ask one or the other';
export const TODAY_ALONE_WORDS = 'today is asked with all=1';
export const allParamWords = (raw: unknown): string => `all ${JSON.stringify(raw)} is 1, or absent`;
export const todayParamWords = (raw: unknown): string => `today ${JSON.stringify(raw)} is not a 'YYYY-MM-DD' day`;
// SHEET-04b (Alex's yes, 2026-12-02): allSpanWords stood here — ALL past LEDGER_SPAN_MAX_DAYS, refused in spanWords' terms; ALL has no day limit, and it was read nowhere else.
export const allOrderWords = (from: string, to: string): string => `ALL, ${from} to ${to}: ${orderWords(from, to)}`;
/** Under the table, by name and count — nothing is hidden. */
export const noLineWords = (n: number, doubled: number): string =>
  `${n} record${n === 1 ? '' : 's'} no budget line matches${doubled === 0 ? '' : ` (${doubled} with two plan lines at one stop — neither taken)`}`;
/** TIMESHEET-02 (2026-11-24, ruling F.2): the note counts the rows the table lists — "row" / "rows" ("record" / "records" until then). */
/** ROWPLACE-01 (Alex, 2026-11-30): the rows with no place of their own, by count — noStayWords ("… on days no stay covers") until then. */
export const noPlaceWords = (n: number): string => `${n} row${n === 1 ? '' : 's'} with no ${headWordOf('city')}`;
export const unplacedWords = (list: readonly { readonly record: StopRecordRow; readonly detail: string }[]): string =>
  `${list.length} record${list.length === 1 ? '' : 's'} whose routine's zone could not be read${list.length === 0 ? '' : ` — ${list.map((u) => `${u.record.id}: ${u.detail}`).join('; ')}`}`;
export const notRecordedWords = (n: number): string => `${n} stop${n === 1 ? '' : 's'} planned in the period, already past, with no record`; // PASTE-03 (2026-11-28): a stop with no budget is counted too — 'N priced stop(s) …' until then
export const notPlacedWords = (n: number): string => `${n} routine line${n === 1 ? '' : 's'} the Budget could not place in the period (no budget here for its stops)`;
/** RETRO-01: "2 records left out — not expenses (no money at a journal, plan or execute stop): journal 1 · plan 1". */
export const leftOutWords = (left: Readonly<Record<NoMoneyRole, number>>): string => {
  const n = leftOutTotal(left);
  const parts = NO_MONEY_ROLES.filter((role) => left[role] > 0).map((role) => `${ROLE_SHORT_WORDS[role]} ${left[role]}`);
  return `${n} record${n === 1 ? '' : 's'} left out — not expenses (no money at a journal, plan or execute stop)${parts.length === 0 ? '' : `: ${parts.join(' · ')}`}`;
};
export const TODAY_RULE_WORDS = "budgets and COAs are the routines' as they stand today — editing a routine changes past rows until budget history exists";
export const EVERY_BOOK_WORDS = `every book — the ${headWordOf('account')} says which; the entity selector does not filter the ledger`;

// ── LEDGER-02 (Alex, 2026-10-19): THE CSV — the rows shown, for a spreadsheet ──

const WEEKDAY_LONG_WORDS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
/** "Saturday" — the full weekday of a 'YYYY-MM-DD' day, from its UTC parts (a calendar day, no zone). */
export const dayLongWords = (day: string): string => WEEKDAY_LONG_WORDS[new Date(utc(day)).getUTCDay()];
// IDIOM-01 (Alex, 2026-10-24): the CSV's bytes — the money field, the quoting, the CRLF lines — are src/lib/table/csv.ts's (csvMoney,
// csvField, csvText, tableCsv) and the button's words words.ts's. What stays is the ledger's: which fact each column writes (LEDGER_CSV),
// and the spec the idiom reads (LEDGER_TABLE).
export { CSV_DOWNLOAD_WORDS, CSV_NO_ROWS_WORDS } from '@/lib/table/words';
/** "time-sheet_2026-10-01_2026-10-31.csv" — TIMESHEET-01 (Alex, 2026-11-24): the file is named for the sheet ("task-ledger_…" until then). */
export const ledgerCsvFileName = (from: string, to: string): string => `time-sheet_${from}_${to}.csv`;
/**
 * The CSV's field for each column — the table's fact and nothing combined: DAY the full weekday, DATE 'YYYY-MM-DD', the text cells as the
 * table prints them with '' where the table prints "—" (a null is an EMPTY field, never 0 or "—"), STARS the number, money as dollars with
 * two decimals (csvMoney — BUDGET, ACTUAL as held whether done or skipped, VARIANCE, and MATCH — LEDGER-03: the readable sum,
 * readableMatchCents, else empty), UNDER / OVER the sign rule's word (varianceSignWords) or empty. Never the screen's cell helpers, which
 * print "—" for a null (the amendment: one marker on screen, an empty field here). Pure: no React, no DOM.
 */
export const LEDGER_CSV: Readonly<Record<LedgerColumn, (row: LedgerSheetRow) => string>> = {
  day: (row) => dayLongWords(row.day),
  date: (row) => row.day,
  // TIMESHEET-01: the three facts bare — START the clock or the all-day word, END the clock, WENT the word; a null is an EMPTY field.
  start: (row) => startOf(row) ?? '',
  end: (row) => endOf(row) ?? '',
  // SHEET-02 (2026-11-29): END DATE the day; RECURRING and FREQUENCY their words — a null is an EMPTY field.
  endDate: (row) => row.endDay,
  recurring: (row) => row.recurring ?? '',
  frequency: (row) => row.frequency ?? '',
  city: (row) => row.place === null ? '' : row.place.city,
  // COALEVELS-01 (2026-11-27): the region and the Location's word; the account is the row's WHOLE code — a null is an EMPTY field.
  region: (row) => row.place === null || row.place.region === null ? '' : row.place.region,
  country: (row) => row.place === null || row.place.country === null ? '' : row.place.country,
  location: (row) => row.location === null ? '' : LOCATION_WORDS[row.location],
  book: (row) => row.book ?? '',
  account: (row) => row.segments === null ? '' : row.segments.code,
  accountName: (row) => row.coa === null || row.coa.name === null ? '' : row.coa.name,
  subAccountName: (row) => row.description,
  vendor: (row) => row.vendor ?? '',
  // TIMESHEET-04b (2026-11-27): the tag with its @, as the cell prints it; a null is an EMPTY field.
  instagramTag: (row) => row.instagramTag === null ? '' : instagramTagWords(row.instagramTag),
  // VIA-01 (2026-11-30): BOOKED VIA and its tag, as VENDOR and INSTAGRAM TAG — a null is an EMPTY field.
  bookedVia: (row) => row.bookedVia ?? '',
  bookedViaTag: (row) => row.bookedViaTag === null ? '' : instagramTagWords(row.bookedViaTag),
  // PLANWHY-01 (2026-12-04): WHY, as NOTES — the line bare; a null is an EMPTY field.
  why: (row) => row.why ?? '',
  // HOST-03 (2026-12-18): the row's hosted event — HOST the mode's word, SPOTS the number, RSVP BY the cell's own words (the day and the clock, on the row's own clock), INVITE the line bare; a null is an EMPTY field.
  host: (row) => row.host === null ? '' : HOST_WORDS[row.host.mode],
  spots: (row) => row.host === null || row.host.spots === null ? '' : String(row.host.spots),
  rsvpBy: (row) => rsvpByWords(row.host) ?? '',
  invite: (row) => row.host === null || row.host.invite === null ? '' : row.host.invite,
  went: (row) => wentOf(row) ?? '',
  stars: (row) => row.rating === null ? '' : String(row.rating),
  budget: (row) => csvMoney(row.cents),
  // SHEET-03 (2026-11-29): a booking's days, DAYS and DAILY COST — a null is an EMPTY field.
  coversFrom: (row) => { const covers = rowCoversOf(row); return covers === null ? '' : covers.from; }, // RECUR-03 (2026-12-02): what the row covers (rowCoversOf), as its cells say it
  coversTo: (row) => { const covers = rowCoversOf(row); return covers === null ? '' : covers.to; },
  days: (row) => { const covers = rowCoversOf(row); return covers === null ? '' : String(covers.days); },
  dailyCost: (row) => csvMoney(dailyCostCentsOf(row)),
  actual: (row) => csvMoney(row.actualCents),
  variance: (row) => csvMoney(row.varianceCents),
  match: (row) => csvMoney(readableMatchCents(row.match)),
  underOver: (row) => row.varianceCents === null ? '' : varianceSignWords(row.varianceCents),
  // TIMESHEET-04b (2026-11-27): DESCRIPTION is what the cell prints (descriptionOf — a plan row's planned items, a recorded row's note); NOTES the record's notes.
  description: (row) => descriptionOf(row) ?? '',
  notes: (row) => row.notes ?? '',
  what: (row) => row.what ?? '', // RECWHAT-01 (2026-12-05): the record's what, as NOTES stands — '' for none
};
/**
 * IDIOM-01 (Alex, 2026-10-24): THE LEDGER'S SPEC for the shared idiom (src/lib/table/columns.ts TableColumn) — the columns (twenty-six since SHEET-02; twenty-five since COALEVELS-01; twenty-three since TIMESHEET-04b; twenty-one since TIMESHEET-01, over the sheet's rows; eighteen since TIME-03, sixteen until then) in the
 * head's order, each its head word, its kind (columnKind), its cell words (cellWordsOf — what a filter matches and a checklist lists), what
 * it sorts by (sortKeyOf), its CSV field (LEDGER_CSV), and by kind its cents (cellCentsOf) or its text (cellTextOf). Built here, after the
 * words and the CSV fields it reads; every rule the ledger exports calls the idiom with it.
 */
export const LEDGER_TABLE: readonly TableColumn<LedgerSheetRow, LedgerColumn>[] = LEDGER_COLUMNS.map((key): TableColumn<LedgerSheetRow, LedgerColumn> => {
  const base = { key, label: headWordOf(key), words: (row: LedgerSheetRow) => cellWordsOf(row, key), sortKey: (row: LedgerSheetRow) => sortKeyOf(row, key), csv: LEDGER_CSV[key] };
  switch (columnKind(key)) {
    case 'money': return { ...base, kind: 'money', cents: (row) => cellCentsOf(row, key as MoneyColumn) };
    case 'text': return { ...base, kind: 'text', text: (row) => cellTextOf(row, key as TextColumn) };
    case 'value': return { ...base, kind: 'value' };
  }
});
/** The ledger's column of the spec, by key. */
export const ledgerColumnOf = (column: LedgerColumn): TableColumn<LedgerSheetRow, LedgerColumn> => columnOf(LEDGER_TABLE, column);
/**
 * The rows shown, as a CSV — the idiom's writer over the ledger's spec (csv.ts tableCsv): the head words (twenty-six since SHEET-02; twenty-five since COALEVELS-01; twenty-three since TIMESHEET-04b; twenty-one since TIMESHEET-01; eighteen since TIME-03), then one line per row
 * in the table's order, each field LEDGER_CSV's; RFC 4180 with minimal quoting (a field holding a comma, a quote, a CR or an LF is
 * quoted, its quotes doubled); every line ends CRLF, the last one too; UTF-8 with no BOM (the screen writes it as a Blob of this string).
 */
export function ledgerCsv(rows: readonly LedgerSheetRow[]): string {
  return tableCsv(LEDGER_TABLE, rows);
}

// ── RETRO-01 (Alex, 2026-10-16): "+ EXPENSE" ON THE LEDGER ──────────────────
//
// An expense typed on the ledger lands on that day's card: a one-off stop (the
// routine create route — cadence once, role place, ONE line, the thing itself,
// carrying the amount and the COA: a one-off is made of lines), its vendor on
// that line's occurrence when one is given (the directory route for a new
// name, then the plan-vendors route), then its record (the stops POST) — each
// through the existing route, in that order, each audited as today. The zone
// is the viewer's browser zone, shown; the stop is the day and time in it.
// Here: what the form is given (expenseInput — the first bad field named,
// nothing filled in), the bodies the routes read, and the words. A failure
// stops at its step and is said by name; nothing is retried, nothing is rolled
// back — what was written is said as written.

export const EXPENSE_FIELDS = ['day', 'time', 'endDate', 'end', 'city', 'region', 'country', 'location', 'recurring', 'frequency', 'coa', 'book', 'name', 'note', 'vendor', 'tag', 'via', 'viaTag', 'why', 'stars', 'amount', 'coversFrom', 'coversTo', 'actual', 'notes', 'what'] as const; // RECWHAT-01 (Alex, 2026-12-05): WHAT after NOTES — twenty-six: the new record's what, a box of its own · PLANWHY-01 (Alex, 2026-12-04): WHY after BOOKED VIA INSTAGRAM TAG — twenty-five · VIA-01 (Alex, 2026-11-30): BOOKED VIA and its tag after INSTAGRAM TAG — twenty-four · ROWPLACE-01 (2026-11-30): CITY · REGION · COUNTRY after END TIME — twenty-two, the row's own place · SHEET-03 (2026-11-29): COVERS FROM and COVERS TO after BUDGET — nineteen · SHEET-02 (2026-11-29) (PART 2): END DATE after START TIME — fifteen; PART 3: RECURRING and FREQUENCY after LOCATION — seventeen · COALEVELS-01 (2026-11-27): LOCATION after the book — ten boxes until then. SHEET-01 (2026-11-28): fifteen, in the sheet's order — END, INSTAGRAM TAG, LOGGED MIN and NOTES joined; eleven until then. SHEET-02 (2026-11-29): fourteen — LOGGED MIN left with its column
export type ExpenseField = (typeof EXPENSE_FIELDS)[number];

/** The form's draft — every box a string; vendorId '' and vendorName '' mean no vendor. */
export interface ExpenseDraft {
  readonly day: string;
  readonly time: string;
  readonly name: string;
  readonly amount: string;
  readonly coa: string;
  readonly book: string;
  /** COALEVELS-01 (2026-11-27): the stop's Location — '' (none), 'travel' or 'homebase'. */
  readonly location: string;
  readonly vendorId: string;
  readonly vendorName: string;
  readonly actual: string;
  readonly stars: string;
  readonly note: string;
  /** SHEET-01 (2026-11-28): END ('HH:MM'), INSTAGRAM TAG, NOTES and LOGGED MIN — four boxes more, each blank for none. SHEET-02 (2026-11-29): LOGGED MIN left with its column. */
  readonly end: string;
  readonly tag: string;
  readonly notes: string;
  /** RECWHAT-01 (2026-12-05): WHAT — what got done there, the new record's; blank for none. */
  readonly what: string;
  /** SHEET-02 (2026-11-29) (PART 2): END DATE ('YYYY-MM-DD') — blank for its START DATE. */
  readonly endDate: string;
  /** SHEET-02 (2026-11-29) (PART 3): RECURRING — one-time (its box's first word) or recurring; and FREQUENCY, the box's pick (frequencyPickRule) — blank on a one-time row. */
  readonly recurring: string;
  readonly frequency: string;
  /** SHEET-03 (2026-11-29): COVERS FROM and COVERS TO — a booking's days; blank on a row that covers nothing. */
  readonly coversFrom: string;
  readonly coversTo: string;
  /** ROWPLACE-01 (Alex, 2026-11-30): the row's own place — CITY · REGION · COUNTRY, each blank for none (rowPlaceInput reads the three). */
  readonly city: string;
  readonly region: string;
  readonly country: string;
  /** VIA-01 (Alex, 2026-11-30): BOOKED VIA as VENDOR is — one of the book's (viaId) or a new name (viaName), '' and '' for none — and its INSTAGRAM TAG, blank for none. */
  readonly viaId: string;
  readonly viaName: string;
  readonly viaTag: string;
  /** PLANWHY-01 (Alex, 2026-12-04): WHY — why the place was picked, one line; blank for none. It goes with the row's VENDOR (readPlanWhy reads it). */
  readonly why: string;
}
export const EMPTY_EXPENSE: ExpenseDraft = { day: '', time: '', name: '', amount: '', coa: '', book: '', location: '', vendorId: '', vendorName: '', actual: '', stars: '', note: '', end: '', tag: '', notes: '', endDate: '', recurring: ONE_TIME_WORDS, frequency: '', coversFrom: '', coversTo: '', city: '', region: '', country: '', viaId: '', viaName: '', viaTag: '', why: '', what: '' }; // RECWHAT-01 (2026-12-05): and WHAT, empty to start · PLANWHY-01 (2026-12-04): and WHY, empty to start · ROWPLACE-01 (2026-11-30): the three place boxes, empty to start · VIA-01 (2026-11-30): and BOOKED VIA with its tag

export type ExpenseVendor = { readonly kind: 'none' } | { readonly kind: 'existing'; readonly id: string } | { readonly kind: 'new'; readonly name: string };

export interface ExpenseValues {
  readonly day: string;
  /** 'HH:MM' — or '' when the stop is all day (PASTE-03). */
  readonly time: string;
  /** PASTE-03 (Alex, 2026-11-28): no TIME was typed — the stop is ALL DAY, a charge on its date: its instant is the day at ALL_DAY_CLOCK in the zone, and it takes no record. */
  readonly allDay: boolean;
  readonly zone: string;
  /** The one-off's stop: the day and time in the zone, ISO text. */
  readonly instant: string;
  readonly name: string;
  /** The amount as typed (dollars) — the create route reads it by its own rule (planMoney). PASTE-03 (2026-11-28): '' when none was typed — a stop with no budget; never '0'. RECUR-02 (2026-12-01): on a recurring row within its COVERS, the day's share (`share.each`) in the money form the BUDGET is read in (csvMoney — centsOf reads it back) — its line's BUDGET (oneOffBody). */
  readonly amount: string;
  readonly coa: string;
  readonly bookId: string;
  /** COALEVELS-01 (2026-11-27): the stop's Location, or null — not said. */
  readonly location: LocationClass | null;
  readonly vendor: ExpenseVendor;
  readonly actualCents: number | null;
  readonly rating: number | null;
  readonly note: string | null;
  /** SHEET-04 (Alex, 2026-11-30): the stop's PLANNED ITEMS — ITEMS typed on a stop that takes no record (a charge on its date, or a stop still ahead), read by the plan-vendors route's own rule (planVendor.ts readPlannedItems) and written with its VENDOR in the one vendor write (vendorBody); null otherwise. ITEMS on a stop that takes a record stay its record's (`note`). */
  readonly items: string | null;
  /** FORM-BOUNDS-01 (2026-11-25): the stop is past the clock handed in by more than the stops rule allows a done time (stopRecord.ts DONE_AT_SKEW_MS) — it is PLANNED, and takes no record yet. */
  readonly ahead: boolean;
  /** SHEET-01 (2026-11-28): the minutes from START to END (minutesFromTo — across midnight), or null: no END. */
  readonly minutes: number | null;
  /** SHEET-01: the vendor's Instagram tag as typed and read (planVendor.ts readInstagramTag), or null. */
  readonly tag: string | null;
  /** VIA-01 (Alex, 2026-11-30): BOOKED VIA — who was paid when it is not the vendor: one of the book's, a new name, or none; set with the vendor in its one write (vendorBody). */
  readonly via: ExpenseVendor;
  /** VIA-01: the booked via's Instagram tag as typed and read (planVendor.ts readInstagramTag), or null. */
  readonly viaTag: string | null;
  /** PLANWHY-01 (Alex, 2026-12-04): WHY — why the place was picked, as typed and read (planVendor.ts readPlanWhy): the one line its vendor row keeps, written with the vendor in its one write (vendorBody); null: none typed. */
  readonly why: string | null;
  /** SHEET-01: the record's NOTES, trimmed, or null. SHEET-02 (2026-11-29): its LOGGED MIN stood below — gone with its column. */
  readonly notes: string | null;
  /** RECWHAT-01 (2026-12-05): the record's WHAT — what got done there — trimmed, or null. */
  readonly what: string | null;
  /** SHEET-02 (2026-11-29) (PART 2): the day the one-off ends ('YYYY-MM-DD') — its START DATE when END DATE was left blank, else the later day typed. RECUR-01 (2026-11-30): on a recurring row, its START DATE — the day its END TIME is read on; its last day is `until`. */
  readonly endDate: string;
  /** SHEET-02 (2026-11-29) (PART 3): a recurring row's rule — FREQUENCY compiled at the row's clock and day (frequencyRuleOf); null on a one-time row. */
  readonly rule: string | null;
  /** SHEET-03 (2026-11-29): a booking's days, or null — a one-time row's alone. RECUR-02 (2026-12-01): null on a recurring row within its COVERS too — a plan stores no COVERS; they are its days (`share`) and its last day (`until`). */
  readonly covers: LedgerCovers | null;
  /** ROWPLACE-01 (Alex, 2026-11-30): the row's own place — its three boxes read by rowPlaceInput — or null: none. */
  readonly place: string | null;
  /** RECUR-01 (Alex, 2026-11-30): a recurring row's END DATE as typed — the plan's LAST DAY (one equal to its START DATE is a plan of one day); null when left blank — a plan with no end; null on a one-time row. RECUR-02 (2026-12-01): on a recurring row within its COVERS, COVERS TO. */
  readonly until: string | null;
  /** RECUR-02 (Alex, 2026-12-01): a recurring row within its COVERS — its BUDGET their total, shared over the rule's days from START DATE through COVERS TO, to the cent; null on every other row. */
  readonly share: ExpenseShare | null;
  /** ITEMS-01 (Alex, 2026-12-01): a recurring row's ITEMS — its line's own, the plan's on every day: read by the planned-items rule, no VENDOR needed, sent in the create body's line (oneOffBody); null on a one-time row, whose ITEMS stay its record's or its vendor's (`note`, `items`). */
  readonly lineItems: string | null;
}

export type ExpenseInputResult = { readonly ok: true; readonly value: ExpenseValues } | { readonly ok: false; readonly field: ExpenseField; readonly message: string };
/** RECUR-02 (Alex, 2026-12-01): a recurring row's BUDGET over its days within its COVERS, in cents — the total typed, the rule's days from START DATE through COVERS TO, and each day's share (each × days is the total, to the cent). */
export interface ExpenseShare {
  readonly total: number;
  readonly days: number;
  readonly each: number;
}

const refuseExpense = (field: ExpenseField, message: string): ExpenseInputResult => ({ ok: false, field, message });
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** LEDGER-04 (Alex, 2026-10-20): the stop's name is the SUB ACCOUNT NAME and the note the DESCRIPTION — the ledger's own heads; the fields keep their names. COALEVELS-01 (Alex, 2026-11-27): THE FORM SAYS THE SHEET'S WORDS — the name is the TYPE, the account the CATEGORY, the book the ENTITY, the note the ITEMS, and the new box the LOCATION: each the column's own head word (headWordOf), so every sentence built from them follows. 'SUB ACCOUNT NAME', 'COA', 'BOOK' and 'DESCRIPTION', typed here, until then. */
export const EXPENSE_FIELD_WORDS: Readonly<Record<ExpenseField, string>> = { day: headWordOf('date'), time: headWordOf('start'), endDate: headWordOf('endDate'), end: headWordOf('end'), city: headWordOf('city'), region: headWordOf('region'), country: headWordOf('country'), location: headWordOf('location'), recurring: headWordOf('recurring'), frequency: headWordOf('frequency'), coa: headWordOf('accountName'), book: headWordOf('book'), name: headWordOf('subAccountName'), note: headWordOf('description'), vendor: headWordOf('vendor'), tag: headWordOf('instagramTag'), via: headWordOf('bookedVia'), viaTag: headWordOf('bookedViaTag'), why: headWordOf('why'), stars: headWordOf('stars'), amount: headWordOf('budget'), coversFrom: headWordOf('coversFrom'), coversTo: headWordOf('coversTo'), actual: headWordOf('actual'), notes: headWordOf('notes'), what: headWordOf('what') }; // RECWHAT-01 (2026-12-05): WHAT by its own · ROWPLACE-01 (2026-11-30): CITY · REGION · COUNTRY by theirs · SHEET-01 (Alex, 2026-11-28): EVERY BOX BY ITS COLUMN'S OWN HEAD WORD — DATE, START, END, … NOTES; DAY, TIME, AMOUNT, VENDOR, ACTUAL and STARS typed until then
/** COALEVELS-01 (2026-11-27): the Location's choices, for the form that asks it — the rule file's own (locationClass.ts), read here so the form names one home for its words. */
export { LOCATION_CLASSES, LOCATION_WORDS } from '@/lib/operations/locationClass';
/** COALEVELS-01 (2026-11-27): the LOCATION box's first choice — none: the stop says no Location. The sheet's own marker for a blank. */
export const NO_LOCATION_WORDS = BLANK;
export const requiredWords = (field: ExpenseField): string => `${EXPENSE_FIELD_WORDS[field]} is required`;
export const dayTypedWords = (typed: string): string => `${JSON.stringify(typed)} is not a 'YYYY-MM-DD' day`;
/** SHEET-02 (2026-11-29) (PART 2): an END DATE before its row's START DATE — refused before any write, as the routes' order rule refuses it. */
export const endDateBeforeWords = (day: string, endDate: string): string => `${headWordOf('endDate')} ${endDate} is before the row's ${headWordOf('date')} ${day}`;
export const timeTypedWords = (typed: string): string => `${JSON.stringify(typed)} is not a time (HH:MM)`;
export const starsTypedWords = (typed: string): string => `${JSON.stringify(typed)} is not 1 to 5`;
// ── PASTE-02b (Alex, 2026-11-27): A ONE-OFF'S ROUTINE IS NAMED FOR ITS DAY AND TIME ──
// The routines hold ONE name a user: the table's own rule (prisma/schema.prisma operations_routines — @@unique([user_id, name])), which the
// create route asks first and refuses 409 (routines/route.ts), and the rename too (routines/[id]/route.ts). A one-off was a routine named
// by the expense's own name — so a second expense of one name, on another day or at another time, was refused, in "+ expense" and in the
// paste's save alike (both send oneOffBody, below), and that stop was never written.
//   Now the ROUTINE's name is the expense's name, ' · ', its day and its time — the values' own, in the zone the form reads them in;
// nothing is looked up. A name on another day, or at another time, is another routine, and the one-name rule stands as it is. The tail is
// 19 characters, so a name is at most 181 (200 until then): the routine's name always fits its column (VarChar(200)), and the form
// refuses first what the route would.
//   The one-off's LINE keeps the bare name (oneOffBody — `activity: v.name`): the line is what the time sheet prints under SUB ACCOUNT
// NAME (dayCard.ts stopName — the line when there is one) and what Expenses prints under its own SUB ACCOUNT NAME (work.ts
// routineSubAccountOf); the routine's name is what Expenses' routine column prints (work.ts routineNameOf). No routine that stands is
// read or touched by this: a one-off made before it has the name it was given. PLANNAME-01 (2026-12-02): a plan "+ expense" makes is named so too, by the one body — its TYPE, its START DATE and its START TIME — and its line keeps the bare TYPE; it kept its bare TYPE for its name until then, so a second plan of one TYPE was refused and never written. A plan or one-off made before keeps the name it was given.
export const ONE_OFF_NAME_TAIL = ' · YYYY-MM-DD HH:MM'.length;
export const ONE_OFF_NAME_MAX = 200 - ONE_OFF_NAME_TAIL;
export const oneOffRoutineName = (v: Pick<ExpenseValues, 'name' | 'day' | 'time' | 'allDay'>): string => (v.allDay ? `${v.name} · ${v.day}` : `${v.name} · ${v.day} ${v.time}`); // PASTE-03 (2026-11-28): a charge on its date is named for its day alone — it has no time
export const NAME_LONG_WORDS = `NAME is at most ${ONE_OFF_NAME_MAX} characters`;
export const AMOUNT_ZERO_WORDS = 'an expense has an amount above 0';
export const VENDOR_BOTH_WORDS = 'pick a vendor or type a new name — not both';
/** VIA-01 (2026-11-30): BOOKED VIA picked and typed, as VENDOR_BOTH_WORDS. */
export const VIA_BOTH_WORDS = 'pick a booked via or type a new name — not both';

// ── FORM-BOUNDS-01 (Alex, 2026-11-25): "+ EXPENSE" PLANS A STOP STILL AHEAD; THE TWO FORMS REFUSE FIRST WHAT THE RECORD STEP WOULD ──
//
// His words (2026-11-23): "be able to like plan where I wanna eat, and activities and entertianment I wann do? and recored notes on it after"
//
// Until then "+ expense" always asked the stops route for a record done at the stop's own time. For a stop still ahead the route
// refuses that done time — after the stop was already written: the list ended in red, the form stayed filled, the sheet was not read
// again, and a second save wrote a second stop. Now the rule is handed the clock. A stop is AHEAD when its instant is later than that
// clock plus DONE_AT_SKEW_MS — stopInput's own test for a done time (stopRecord.ts), so a stop is ahead exactly where the route would
// refuse its record. A stop ahead is PLANNED: the stop and its vendor are written, the record is not asked (ExpenseForm.tsx), and the
// row's "record" chip takes what happened once its time has come. ACTUAL, STARS and DESCRIPTION are the record's: typed for a stop
// still ahead, each is refused by name before anything is written — nothing typed is dropped.
//   And the two bounds the stops rule holds on a record are refused in BOTH forms first, each naming its box: an ACTUAL past the
// column's range (CENTS_MAX), and a DESCRIPTION that holds a control character (holdsControl — the stops rule's own test, on the same
// trimmed and collapsed text, so a tab or a line break is still read as a space). The stops rule's order: controls, then length.
/** ACTUAL past what the column holds — both forms. It reads "ACTUAL is at most $21,474,836.47". */
export const ACTUAL_RANGE_WORDS = `${EXPENSE_FIELD_WORDS.actual} is at most ${formatCents(CENTS_MAX)}`;
/** DESCRIPTION holding a control character or a surrogate half with no partner — both forms. */
export const NOTE_CONTROL_WORDS = `${EXPENSE_FIELD_WORDS.note} holds a control character — type it again without it`;
/** A box of the record, typed in "+ expense" for a stop still ahead. */
export const aheadFieldWords = (field: 'actual' | 'stars' | 'note' | 'notes' | 'what'): string => `${EXPENSE_FIELD_WORDS[field]} is the record's, and this stop is still ahead — leave it blank, and record it on its row once its time has come`; // RECWHAT-01 (2026-12-05): WHAT too, in the same words with its own name · SHEET-01 (2026-11-28): NOTES and LOGGED MIN too

// ── PASTE-03 (Alex, 2026-11-28): A STOP WITH NO TIME IS A CHARGE ON ITS DATE ──
//
// "+ expense" required a TIME, and the paste a Start Time — so a row of his sheet with none was refused, and his sheet has a Start
// Time on fewer than half its rows. A blank TIME is now a stop ALL DAY: a charge on its date, as an all-day routine already is
// (rruleHelpers.ts ALLDAY-01). Its instant is the day at ALL_DAY_CLOCK in the viewer's zone — that clock's own words, the clock every
// all-day routine carries — and `ahead` is read against it as for any stop. Its one-off is an all-day routine (oneOffBody: role
// all_day, no clock sent — the create route derives it, allDayTimeInput), named for its day alone (oneOffRoutineName). A charge
// TAKES NO RECORD — the stops route refuses one on an all-day line, and it is not edited: ACTUAL, STARS and ITEMS typed with no TIME (SHEET-04, 2026-11-30: ITEMS are its planned items now, with a VENDOR)
// are each refused by name before that box's own reading (chargeFieldWords), and the form never asks the record (ExpenseForm.tsx —
// the step is said as 'charge'). Its vendor is planned as any stop's. A typed TIME is read as it was.
/** A box of the record, typed in "+ expense" with no TIME — a charge on its date. */
export const chargeFieldWords = (field: 'actual' | 'stars' | 'note' | 'notes' | 'what'): string => `${EXPENSE_FIELD_WORDS[field]} is the record's, and with no ${EXPENSE_FIELD_WORDS.time} this is a charge on its date — it takes no record; give it a ${EXPENSE_FIELD_WORDS.time}, or leave this blank`; // RECWHAT-01 (2026-12-05): WHAT too · SHEET-01 (2026-11-28): NOTES and LOGGED MIN too, and the box named by its word — START; TIME until then
/** SHEET-04 (Alex, 2026-11-30): ITEMS typed on a stop that takes no record — a charge, or a stop still ahead — with no VENDOR to keep them with. It reads "ITEMS on a stop that takes no record are its planned items, kept with its VENDOR — name a VENDOR, or leave ITEMS blank". */
export const ITEMS_PLANNED_NO_VENDOR_WORDS = `${EXPENSE_FIELD_WORDS.note} on a stop that takes no record are its planned items, kept with its ${EXPENSE_FIELD_WORDS.vendor} — name a ${EXPENSE_FIELD_WORDS.vendor}, or leave ${EXPENSE_FIELD_WORDS.note} blank`;

/** Dollars typed → cents by the Budget's own rule, or the words. */
function centsOf(typed: string): { readonly ok: true; readonly cents: number } | { readonly ok: false; readonly message: string } {
  let read: ReturnType<typeof centsFromDecimalString>;
  try {
    read = centsFromDecimalString(typed);
  } catch {
    return { ok: false, message: amountWords(typed) };
  }
  if (!read.ok) return { ok: false, message: amountWords(typed) };
  if (read.cents < 0) return { ok: false, message: NEGATIVE_AMOUNT_WORDS };
  return { ok: true, cents: read.cents };
}

/**
 * The one rule for what the form is given: the day a real day; the time HH:MM, or blank (PASTE-03: all day — a charge on its date, which takes no record);
 * the name 1–200 characters; the amount blank (PASTE-03: a stop with no budget) or dollars above 0; the COA and the book
 * required; the vendor one of the two ways or none; the actual dollars 0 or more
 * or blank; the stars 1–5 or blank; the note trimmed or blank. The stop is the
 * day and time in the viewer's zone. The first bad field is named.
 * FORM-BOUNDS-01 (2026-11-25): the clock is handed in. The stop's instant is read once, before the record's three boxes, and the stop
 * is AHEAD when that instant is later than the clock plus DONE_AT_SKEW_MS (stopInput's own test). Ahead, a typed ACTUAL, STARS or
 * DESCRIPTION is refused by name (aheadFieldWords), before that box's own reading. Not ahead: ACTUAL at most CENTS_MAX; DESCRIPTION
 * without a control character (holdsControl), then at most NOTE_MAX characters. The value carries the instant and `ahead`.
 * SHEET-04 (Alex, 2026-11-30): ahead, or a charge, ITEMS are the stop's PLANNED ITEMS (the value's `items`) — with a VENDOR, read by the plan-vendors
 * route's own rule (readPlannedItems); with none, refused by name (ITEMS_PLANNED_NO_VENDOR_WORDS). ACTUAL, STARS and NOTES stay refused there.
 */
export function expenseInput(draft: ExpenseDraft, zone: string, now: Date): ExpenseInputResult {
  if (draft.day === '') return refuseExpense('day', requiredWords('day'));
  if (!isIsoDay(draft.day)) return refuseExpense('day', dayTypedWords(draft.day));
  // PASTE-03 (Alex, 2026-11-28): TIME MAY BE LEFT BLANK — the stop is ALL DAY, a charge on its date. A typed time is read as it was.
  const allDay = draft.time.trim() === '';
  if (!allDay && !TIME_RE.test(draft.time)) return refuseExpense('time', timeTypedWords(draft.time));
  // SHEET-02 (2026-11-29) (Alex, 2026-11-29): END DATE, read after START TIME — blank, its START DATE (one day, as every row was); a day, not before START DATE.
  const endDate = draft.endDate.trim() === '' ? draft.day : draft.endDate.trim();
  if (!isIsoDay(endDate)) return refuseExpense('endDate', dayTypedWords(draft.endDate));
  if (endDate < draft.day) return refuseExpense('endDate', endDateBeforeWords(draft.day, endDate));
  const name = draft.name.trim().replace(/\s+/g, ' ');
  if (name === '') return refuseExpense('name', requiredWords('name'));
  if (name.length > ONE_OFF_NAME_MAX) return refuseExpense('name', NAME_LONG_WORDS);
  // PASTE-03 (Alex, 2026-11-28): AMOUNT MAY BE LEFT BLANK — a stop with no budget. The value's amount is then '' and the one-off's line is sent with none
  // (oneOffBody; the create route saves its account with a null amount — planMoney.ts, the pair bends for a line). A typed amount is read as it was, and 0 is still refused.
  const amount = draft.amount.trim();
  let budgetCents: number | null = null; // RECUR-02 (2026-12-01): the BUDGET read, in cents — a recurring row's COVERS share it
  if (amount !== '') {
    const amountCents = centsOf(amount);
    if (!amountCents.ok) return refuseExpense('amount', amountCents.message);
    if (amountCents.cents === 0) return refuseExpense('amount', AMOUNT_ZERO_WORDS);
    budgetCents = amountCents.cents;
  }
  const coa = draft.coa.trim();
  if (coa === '') return refuseExpense('coa', requiredWords('coa'));
  if (draft.book === '') return refuseExpense('book', requiredWords('book'));
  // ROWPLACE-01 (Alex, 2026-11-30): THE ROW'S OWN PLACE — CITY · REGION · COUNTRY, read by the row's one place rule (rowPlaceInput), refused on its own box. Never required.
  const place = rowPlaceInput({ city: draft.city, region: draft.region, country: draft.country });
  if (place.kind === 'refused') return refuseExpense(place.field, place.message);
  // COALEVELS-01 (2026-11-27): the stop's Location — none, Travel or Homebase — read by the one rule; a word that is neither is refused in that rule's words. Never required.
  const location = readLocationClass(draft.location);
  if (!location.ok) return refuseExpense('location', location.words);
  // SHEET-02 (2026-11-29) (PART 3) (Alex, 2026-11-29): RECURRING, then FREQUENCY — one-time, as every row was; or a plan from its START DATE, FREQUENCY's rule compiled at the
  // row's clock (a charge's, ALL_DAY_CLOCK) and day by the Expenses form's own compiler (frequencyRuleOf). A FREQUENCY on a one-time row is refused by name.
  if (draft.recurring !== ONE_TIME_WORDS && draft.recurring !== RECURRING_WORDS) return refuseExpense('recurring', recurringTypedWords(draft.recurring));
  let rule: string | null = null;
  if (draft.recurring === RECURRING_WORDS) {
    const compiled = frequencyRuleOf(draft.frequency, allDay ? clockWords(ALL_DAY_CLOCK) : draft.time, draft.day);
    if (!compiled.ok) return refuseExpense('frequency', compiled.words);
    // SHEET-02b (Alex, 2026-11-29): its vendor and record are written on its START DATE — a rule that does not fall on that day is refused, with the first day it does.
    const first = firstRuleDay(compiled.rule, draft.day, zone);
    if (first !== draft.day) return refuseExpense('frequency', RECURRING_START_WORDS(frequencyWords(compiled.rule, draft.day), draft.day, first));
    rule = compiled.rule;
  } else if (draft.frequency.trim() !== '') return refuseExpense('frequency', FREQUENCY_ONE_TIME_WORDS);
  // RECUR-01 (Alex, 2026-11-30): ON A RECURRING ROW, END DATE IS THE PLAN'S LAST DAY — read above as on a one-time row (a day, not before START DATE); one equal to its
  // START DATE is a plan of one day; blank, a plan with no end. It need not be a day the rule falls on: end_date bounds the rule's days, as for every plan (ROUTINE-02a).
  // SHEET-03 (2026-11-29) refused it by name until then (RECURRING_END_DATE_WORDS).
  const until = rule !== null && draft.endDate.trim() !== '' ? endDate : null;
  // SHEET-03: COVERS FROM and COVERS TO — a booking's days: both or neither, each a day, COVERS TO after COVERS FROM (in the routes' words), a one-time row's alone.
  // RECUR-02 (Alex, 2026-12-01): ON A RECURRING ROW, COVERS ARE THE DAYS IT REPEATS WITHIN, AND ITS BUDGET IS THEIR TOTAL — read as on a one-time row; then COVERS FROM
  // its START DATE, its first day; COVERS TO its last day (an END DATE typed must be that day); a BUDGET required — shared over the rule's days from START DATE through
  // COVERS TO (the day module's own expansion, as firstRuleDay reads them: the plan anchored on START DATE, ending COVERS TO, no day removed), to the cent exactly,
  // else refused with the two nearest totals that do. Each refusal on its own box. The plan saves as plans do — its line's BUDGET the day's share, its last day
  // COVERS TO — and stores no COVERS: `covers` stays a booking's. START DATE is a day of the rule (SHEET-02b, above), so the days are one or more.
  // SHEET-03 (2026-11-29) refused COVERS on a recurring row by name until then (COVERS_RECURRING_WORDS).
  const coversFrom = draft.coversFrom.trim();
  const coversTo = draft.coversTo.trim();
  let covers: LedgerCovers | null = null;
  let share: ExpenseShare | null = null;
  if (coversFrom !== '' || coversTo !== '') {
    if (coversFrom === '') return refuseExpense('coversFrom', COVERS_ONE_BLANK_WORDS);
    if (coversTo === '') return refuseExpense('coversTo', COVERS_ONE_BLANK_WORDS);
    if (!isIsoDay(coversFrom)) return refuseExpense('coversFrom', dayTypedWords(draft.coversFrom));
    if (!isIsoDay(coversTo)) return refuseExpense('coversTo', dayTypedWords(draft.coversTo));
    if (coversTo <= coversFrom) return refuseExpense('coversTo', COVERS_ORDER_WORDS);
    if (rule === null) {
      covers = { from: coversFrom, to: coversTo };
    } else {
      if (coversFrom !== draft.day) return refuseExpense('coversFrom', COVERS_FROM_START_WORDS);
      if (until !== null && until !== coversTo) return refuseExpense('endDate', COVERS_END_WORDS);
      if (budgetCents === null) return refuseExpense('amount', COVERS_BUDGET_WORDS);
      const days = routineOccurrencesOn({ timezone: zone, schedule_rrule: rule, start_date: new Date(`${draft.day}T00:00:00.000Z`), end_date: new Date(`${coversTo}T00:00:00.000Z`), removed_days: [] }, draft.day, coversTo).length;
      if (budgetCents % days !== 0) return refuseExpense('amount', COVERS_UNEVEN_WORDS(budgetCents, days, Math.floor(budgetCents / days) * days, Math.ceil(budgetCents / days) * days));
      share = { total: budgetCents, days, each: budgetCents / days };
    }
  }
  const vendorName = draft.vendorName.trim().replace(/\s+/g, ' ');
  if (draft.vendorId !== '' && vendorName !== '') return refuseExpense('vendor', VENDOR_BOTH_WORDS);
  const vendor: ExpenseVendor = draft.vendorId !== '' ? { kind: 'existing', id: draft.vendorId } : vendorName !== '' ? { kind: 'new', name: vendorName } : { kind: 'none' };
  // The stop's instant, read once — and whether it is still ahead of the clock handed in, by the stops rule's own test for a done time. PASTE-03: all day, the
  // day at ALL_DAY_CLOCK — the clock every all-day routine carries, in its own words.
  const instant = zonedToInstant(draft.day, allDay ? clockWords(ALL_DAY_CLOCK) : draft.time, zone);
  const ahead = instant.getTime() > now.getTime() + DONE_AT_SKEW_MS;
  let actualCents: number | null = null;
  if (draft.actual.trim() !== '') {
    if (allDay) return refuseExpense('actual', chargeFieldWords('actual'));
    if (ahead) return refuseExpense('actual', aheadFieldWords('actual'));
    const read = centsOf(draft.actual.trim());
    if (!read.ok) return refuseExpense('actual', read.message);
    if (read.cents > CENTS_MAX) return refuseExpense('actual', ACTUAL_RANGE_WORDS);
    actualCents = read.cents;
  }
  let rating: number | null = null;
  if (draft.stars.trim() !== '') {
    if (allDay) return refuseExpense('stars', chargeFieldWords('stars'));
    if (ahead) return refuseExpense('stars', aheadFieldWords('stars'));
    if (!/^[1-5]$/.test(draft.stars.trim())) return refuseExpense('stars', starsTypedWords(draft.stars));
    rating = Number(draft.stars.trim());
  }
  const note = draft.note.trim().replace(/\s+/g, ' ');
  // SHEET-04 (Alex, 2026-11-30): ON A STOP THAT TAKES NO RECORD — a charge (no START TIME) or a stop still ahead — ITEMS ARE ITS PLANNED ITEMS, as the paste
  // places them (pasteRows.ts: written with the row's vendor, said when it names none) and the sheet's cell writes them (cellSaves.ts savePlanCell): kept with
  // its VENDOR, in the one vendor write (vendorBody). No VENDOR named → refused by name, before any write; else read by the plan-vendors route's own rule
  // (planVendor.ts readPlannedItems), in its words — that write is never refused after the stop is made. chargeFieldWords('note') and aheadFieldWords('note')
  // refused them until then. On a stop that takes a record, ITEMS stay the record's, read as before.
  // ITEMS-01 (Alex, 2026-12-01): ON A RECURRING ROW ITEMS ARE THE LINE'S — the plan's, the same on every day, while its VENDOR is each day's: read by the
  // planned-items rule (readPlannedItems), no VENDOR needed, sent in the create body's line (oneOffBody — `lineItems`) whatever its first day takes; the
  // vendor write carries none (`items` stays null). When its first day takes a record, that record's ITEMS are the typed text, read as before (`note`) and
  // first, in the record's words — nothing is written that its record would refuse. A one-time row's ITEMS are as before (ITEMS_PLANNED_NO_VENDOR_WORDS).
  let items: string | null = null;
  if (note !== '' && (allDay || ahead) && rule === null) {
    if (vendor.kind === 'none') return refuseExpense('note', ITEMS_PLANNED_NO_VENDOR_WORDS);
    const planned = readPlannedItems(note);
    if (!planned.ok) return refuseExpense('note', planned.message);
    items = planned.items;
  } else if (!allDay && !ahead) {
    if (holdsControl(note)) return refuseExpense('note', NOTE_CONTROL_WORDS);
    if (note.length > NOTE_MAX) return refuseExpense('note', NOTE_LONG_WORDS);
  }
  const line = note === '' || rule === null ? null : readPlannedItems(note);
  if (line !== null && !line.ok) return refuseExpense('note', line.message);
  const lineItems = line === null ? null : line.items;
  // SHEET-01 (Alex, 2026-11-28): FOUR BOXES MORE, after ITEMS, in this order — each blank for none, each refused by name.
  // END: typed with no START (a charge has no clock), or not HH:MM, refused; the minutes from START to END across midnight (minutesFromTo); none, refused.
  let minutes: number | null = null;
  if (draft.end.trim() !== '') {
    if (allDay) return refuseExpense('end', END_NEEDS_START_WORDS);
    if (!TIME_RE.test(draft.end)) return refuseExpense('end', timeTypedWords(draft.end));
    // SHEET-02c (Alex, 2026-11-29): a one-time row's END TIME is read on its END DATE — its length runs across days (lengthMinutesOf); a recurring row's on its own day, as before.
    minutes = rule === null ? lengthMinutesOf(draft.day, draft.time, endDate, draft.end) : minutesFromTo(draft.time, draft.end);
    if (minutes === 0) return refuseExpense('end', END_AT_START_WORDS);
  }
  // SHEET-02 (2026-11-29) (PART 3) (Alex, 2026-11-29 — ANSWERS 2): a recurring row with a START TIME needs its END TIME — the create route's own rule, refused here in its words before any write.
  if (rule !== null && !allDay && minutes === null) return refuseExpense('end', END_TIME_REQUIRED_WORDS);
  // INSTAGRAM TAG: the vendor's — typed with no VENDOR, refused; else the directory's own reading (planVendor.ts readInstagramTag), its words.
  let tag: string | null = null;
  if (draft.tag.trim() !== '') {
    if (vendor.kind === 'none') return refuseExpense('tag', TAG_NEEDS_VENDOR_WORDS);
    const read = readInstagramTag(draft.tag);
    if (!read.ok) return refuseExpense('tag', read.message);
    tag = read.tag;
  }
  // VIA-01 (Alex, 2026-11-30): BOOKED VIA — who was paid when it is not the vendor: one of the book's or a new name, as VENDOR is; beside a VENDOR (none,
  // refused: the business first) and never the VENDOR itself. Then its INSTAGRAM TAG — the booked via's: typed with no BOOKED VIA, refused; else the
  // directory's own reading. On a recurring row it goes with its VENDOR, on its first day (vendorBody).
  const viaName = draft.viaName.trim().replace(/\s+/g, ' ');
  if (draft.viaId !== '' && viaName !== '') return refuseExpense('via', VIA_BOTH_WORDS);
  const via: ExpenseVendor = draft.viaId !== '' ? { kind: 'existing', id: draft.viaId } : viaName !== '' ? { kind: 'new', name: viaName } : { kind: 'none' };
  if (via.kind !== 'none' && vendor.kind === 'none') return refuseExpense('via', VIA_NEEDS_VENDOR_WORDS);
  if ((via.kind === 'existing' && vendor.kind === 'existing' && via.id === vendor.id) || (via.kind === 'new' && vendor.kind === 'new' && vendorNameKey(via.name) === vendorNameKey(vendor.name))) return refuseExpense('via', VIA_IS_VENDOR_WORDS);
  let viaTag: string | null = null;
  if (draft.viaTag.trim() !== '') {
    if (via.kind === 'none') return refuseExpense('viaTag', VIA_TAG_NEEDS_VIA_WORDS);
    const read = readInstagramTag(draft.viaTag);
    if (!read.ok) return refuseExpense('viaTag', read.message);
    viaTag = read.tag;
  }
  // PLANWHY-01 (Alex, 2026-12-04): WHY — why the place was picked: the row's vendor row's, read by the plan-vendors route's own rule (planVendor.ts readPlanWhy — one line, at most
  // 280 characters, no control character), in its words; a blank box is none. It is about the place: typed with no VENDOR, refused by name before anything is sent. It goes with
  // its VENDOR in the one vendor write (vendorBody) — on a recurring row its first day's, as VENDOR and BOOKED VIA do.
  let why: string | null = null;
  if (draft.why.trim() !== '') {
    if (vendor.kind === 'none') return refuseExpense('why', WHY_NEEDS_VENDOR_WORDS);
    const read = readPlanWhy(draft.why);
    if (!read.ok) return refuseExpense('why', read.message);
    if (typeof read.said !== 'string') throw new Error(`ledger: a ${headWordOf('why')} that is not blank read as none — readPlanWhy keeps a text that says something`);
    why = read.said;
  }
  // NOTES: trimmed, spaces one — the record's: refused for a charge and for a stop ahead; then the record form's own reading, controls, then length.
  const notes = draft.notes.trim().replace(/\s+/g, ' ');
  if (notes !== '' && allDay) return refuseExpense('notes', chargeFieldWords('notes'));
  if (notes !== '' && ahead) return refuseExpense('notes', aheadFieldWords('notes'));
  if (holdsControl(notes)) return refuseExpense('notes', NOTES_CONTROL_WORDS);
  if (notes.length > NOTES_MAX) return refuseExpense('notes', NOTES_LONG_WORDS);
  // RECWHAT-01 (Alex, 2026-12-05): WHAT, after NOTES and by NOTES' own reading — the record's: refused for a charge and for a stop ahead; then controls, then length.
  const what = draft.what.trim().replace(/\s+/g, ' ');
  if (what !== '' && allDay) return refuseExpense('what', chargeFieldWords('what'));
  if (what !== '' && ahead) return refuseExpense('what', aheadFieldWords('what'));
  if (holdsControl(what)) return refuseExpense('what', WHAT_CONTROL_WORDS);
  if (what.length > WHAT_MAX) return refuseExpense('what', WHAT_LONG_WORDS);
  // SHEET-02 (2026-11-29): LOGGED MIN was read here — the record's minutes, refused for a charge and for a stop ahead — until it left with its column.
  return {
    ok: true,
    value: {
      day: draft.day, time: allDay ? '' : draft.time, allDay, zone, instant: instant.toISOString(),
      name, amount: share === null ? amount : csvMoney(share.each), coa, bookId: draft.book, location: location.value, vendor, actualCents, rating, note: allDay || ahead || note === '' ? null : note, items, ahead, // SHEET-04 (2026-11-30): a stop that takes no record holds no record's note — its ITEMS are `items` · RECUR-02 (2026-12-01): within its COVERS, the day's share
      minutes, tag, via, viaTag, why, notes: notes === '' ? null : notes, what: what === '' ? null : what, endDate: rule === null ? endDate : draft.day, rule, covers, place: place.kind === 'place' ? place.place : null, until: share === null ? until : coversTo, share, lineItems, // ITEMS-01 (2026-12-01): a recurring row's ITEMS, its line's · ROWPLACE-01 (2026-11-30): the row's own place, or none · RECUR-01 (2026-11-30): a recurring row's endDate its START DATE, its last day `until` · RECUR-02 (2026-12-01): within its COVERS, its last day COVERS TO, and its share
    },
  };
}

/** The create route's body: a one-off (cadence once on the day, at the time, in the zone), role place, one line — the thing itself, with the amount and the COA. PASTE-02b (2026-11-27): the routine is named for its day and time (oneOffRoutineName) — the bare name until then, which the one-name rule refused the second time; its line keeps the bare name. PLANNAME-01 (2026-12-02): a recurring row's plan is named so too — its TYPE, its START DATE and its START TIME (its START DATE alone, all day); its bare TYPE until then, so a second plan of one TYPE was refused. */
export const oneOffBody = (v: ExpenseValues): RoutineForm => ({
  // SHEET-02 (2026-11-29) (PART 3) (Alex, 2026-11-29): a recurring row is a plan — named as a one-off is (PLANNAME-01, 2026-12-02: its TYPE, its START DATE and its START TIME, oneOffRoutineName — its bare TYPE until then), FREQUENCY's compiled rule through the create route's custom path, no end,
  // and its END TIME (planEndTime); a one-time row as it was.
  name: oneOffRoutineName(v), description: '', entity_id: v.bookId,
  ...(v.rule === null
    ? { cadence_mode: 'once' as const, days: 'once' as const /* FORM-01 (2026-10-19): the form's days choice — a one-off */, custom_rrule: '' }
    : { cadence_mode: 'custom' as const, days: 'custom' as const, custom_rrule: v.rule }),
  weekly_byday: [], monthly_day_of_month: '1', monthly_nth: '1', monthly_weekday: 'MO',
  // PASTE-03 (2026-11-28): ALL DAY — a charge on its date: role all_day and NO clock — no hour, no minute, no start time — the create route derives it (rruleHelpers.ts allDayTimeInput).
  byhour: v.allDay ? '' : v.time.slice(0, 2), byminute: v.allDay ? '' : v.time.slice(3, 5), timezone: v.zone,
  ideal_time_label: '', fail_threshold_minutes: '0', role: v.allDay ? 'all_day' : 'place',
  start_date: v.day, end_date: v.rule === null ? v.endDate /* SHEET-02 (2026-11-29) (PART 2): the day it ends — its START DATE, or the later day typed; '' (the route's start day) until then */ : v.until === null ? '' /* SHEET-02 (2026-11-29) (PART 3): a plan with no end — the route reads '' as none */ : v.until /* RECUR-01 (2026-11-30): the plan's last day */, start_time: v.allDay ? '' : v.time, end_time: v.rule === null || v.allDay ? '' : planEndTime(v), is_active: true,
  budget_amount: '', coa_code: '', location: '', latitude: '', longitude: '', location_class: v.location, // COALEVELS-01 (2026-11-27): the stop's Location, or null — not said (`location` beside it is the venue's text)
  place: v.place, // ROWPLACE-01 (2026-11-30): the row's own place, or null — the routines POST reads it by the one place rule (stay.ts readPlace)
  covers_from: v.covers === null ? '' : v.covers.from, covers_to: v.covers === null ? '' : v.covers.to, // SHEET-03 (2026-11-29): a booking's days — '' for none, read by the route as null
  lines: [{ activity: v.name, budget_amount: v.amount, coa_code: v.coa, ...(v.lineItems === null ? {} : { items: v.lineItems }) }], // ITEMS-01 (Alex, 2026-12-01): a recurring row's ITEMS ride its line — a one-time row's line exactly as before
});

/** SHEET-02 (2026-11-29) (PART 3): a recurring row's END TIME, for the create route's window — START plus its minutes; expenseInput refuses a recurring row with a START TIME and no END TIME, so one handed here is this file's error, thrown by name. */
const planEndTime = (v: ExpenseValues): string => {
  const end = endClockOf(v.time, v.minutes);
  if (end === null) throw new Error(`ledger: a recurring row at ${v.time} holds no ${headWordOf('end')} — expenseInput refuses one`);
  return end;
};

/** The plan-vendors route's body: the vendor on the line's one occurrence. SHEET-04 (Alex, 2026-11-30): and the stop's planned items when it takes no record and ITEMS were typed (`items` — the route's own key); nothing said of items otherwise, as before. */
export const vendorBody = (v: ExpenseValues, lineId: string, vendorId: string, viaId: string | null): { readonly kind: 'routine_line'; readonly id: string; readonly instant: string; readonly vendorId: string; readonly items?: string; readonly bookedViaId?: string; readonly why?: string } =>
  ({ kind: 'routine_line', id: lineId, instant: v.instant, vendorId, ...(v.items === null ? {} : { items: v.items }), ...(viaId === null ? {} : { bookedViaId: viaId }), ...(v.why === null ? {} : { why: v.why }) }); // VIA-01 (2026-11-30): and the booked via — the one write carries both; none, no key · PLANWHY-01 (2026-12-04): and the why — the same one write; none, no key

/** The stops POST's body: the line's record at its occurrence — done at the stop's own instant, the actual, the stars, the note. TIMESHEET-04b (2026-11-27): it SAYS its notes — null: "+ expense" has no NOTES box. SHEET-01 (2026-11-28): it has — NOTES and LOGGED MIN ride the record. SHEET-02 (2026-11-29): LOGGED MIN left the sheet — the record says none (null); its form still writes it. RECWHAT-01 (Alex, 2026-12-05): it SAYS its what — the WHAT its box holds, null for none: this record is new, so there is no held what to keep. */
export const recordBody = (v: ExpenseValues, lineId: string): StopBody =>
  ({ kind: 'routine_line', id: lineId, instant: v.instant, outcome: 'done', done_at: v.instant, actual_cents: v.actualCents, rating: v.rating, note: v.note, notes: v.notes, what: v.what, actual_minutes: null });

// The outcome: one line per step, each said by name.
export const EXPENSE_STEPS = ['stop', 'line', 'minutes', 'directory', 'viaDirectory', 'vendor', 'tag', 'viaTag', 'record'] as const; // VIA-01 (2026-11-30): nine — the booked via added to the book after the vendor, its tag after the vendor's · ROWPLACE-01 (2026-11-30): seven — the row writes no trip ('trip' first until then) · SHEET-01 (2026-11-28): eight — the trip first, END's minutes after the line, the tag after the vendor; five until then
export type ExpenseStep = (typeof EXPENSE_STEPS)[number];
export type ExpenseState = 'written' | 'failed' | 'not tried' | 'not asked' | 'ahead' | 'charge' | 'stands'; // FORM-BOUNDS-01 (2026-11-25): 'ahead' — the record of a stop still ahead: planned, not asked. PASTE-03 (2026-11-28): 'charge' — the record of a charge on its date: it takes none, never asked. SHEET-01 (2026-11-28): 'stands' — what stands already is not written over; the outcome says it in its own words
export interface ExpenseOutcome {
  readonly step: ExpenseStep;
  readonly state: ExpenseState;
  /** The route's words on a failure, or what stands (SHEET-01: 'stands'); '' otherwise. */
  readonly words: string;
}
export const STEP_WORDS: Readonly<Record<ExpenseStep, string>> = {
  stop: 'the one-off stop', line: "the stop's line, read back", minutes: `the stop's ${headWordOf('end')}`, directory: 'the vendor, added to the book', viaDirectory: 'the booked via, added to the book', vendor: 'the vendor, on the stop', tag: "the vendor's Instagram tag", viaTag: "the booked via's Instagram tag", record: 'the record', // ROWPLACE-01 (2026-11-30): the trip's — 'the trip — the place of every row on its days' — left with its step · SHEET-01 (2026-11-28): the trip, END's minutes and the tag · SHEET-02 (2026-11-29): END read by its head word — END TIME; "the stop's END", typed, until then
};
export const WRITTEN_WORDS = 'written';
export const NOT_TRIED_WORDS = 'not tried — stopped at the failure before it';
export const NOT_ASKED_WORDS = 'none given';
/** FORM-BOUNDS-01 (2026-11-25): the record step of a stop still ahead — it reads "the record — not asked — this stop is still ahead; record it on its row once its time has come". */
export const RECORD_AHEAD_WORDS = 'not asked — this stop is still ahead; record it on its row once its time has come';
/** PASTE-03 (2026-11-28): the record step of a charge on its date — it reads "the record — a charge on its date takes no record". */
export const RECORD_CHARGE_WORDS = 'a charge on its date takes no record';
export const outcomeWords = (o: ExpenseOutcome): string =>
  `${STEP_WORDS[o.step]} — ${o.state === 'written' ? WRITTEN_WORDS : o.state === 'not tried' ? NOT_TRIED_WORDS : o.state === 'not asked' ? NOT_ASKED_WORDS : o.state === 'ahead' ? RECORD_AHEAD_WORDS : o.state === 'charge' ? RECORD_CHARGE_WORDS : o.state === 'stands' ? o.words : `not written: ${o.words}`}`;
/** Every step after a failure, not tried — so the list always names every step (ROWPLACE-01: seven; SHEET-01: eight; five until then). */
export const withNotTried = (done: readonly ExpenseOutcome[]): ExpenseOutcome[] => {
  const said = new Set(done.map((o) => o.step));
  return [...done, ...EXPENSE_STEPS.filter((step) => !said.has(step)).map((step): ExpenseOutcome => ({ step, state: 'not tried', words: '' }))];
};
export const expenseLandedWords = (day: string): string => `the expense is on ${dayShortWords(day)}'s card and in the ledger`;

// ── SHEET-01 (Alex, 2026-11-28): "+ EXPENSE" IS THE SHEET'S BLANK ROW ─────────────────
//
// "the add expense should have a field to add data to all columns... as they are". The form is a blank row at the top of the time
// sheet (ledger/ExpenseForm.tsx ExpenseRow), a box under every column he types and the rule's own words under the rest. Here: the
// one arithmetic of a row's minutes, START to END (minutesFromTo — expenseInput's END reads it; rowPlannedMinutes filled PLANNED MIN
// as he typed, until SHEET-02 took the column off the sheet); the row's own place — CITY · REGION · COUNTRY, read by rowPlaceInput (ROWPLACE-01, 2026-11-30: the row's
// TRIP until then — boxes that wrote a trip first, from the date to TRIP ENDS, read by rowTripInput and planned by rowTripPlan; the sheet writes no trip now); and the words.
/** The minutes from START to END, both HH:MM, across midnight: ((end − start) + 1440) % 1440. A clock that is not HH:MM is this file's error, thrown by name. */
export const minutesFromTo = (start: string, end: string): number => {
  const at = (clock: string): number => { const m = TIME_RE.exec(clock); if (m === null) throw new Error(`ledger: ${JSON.stringify(clock)} is not a time (HH:MM)`); return Number(m[1]) * 60 + Number(m[2]); };
  return ((at(end) - at(start)) + 1440) % 1440;
};
/** PLANNED MIN as he types: START and END both HH:MM and not the same → their minutes; else null. SHEET-02 (2026-11-29): the blank row's PLANNED MIN cell left with its column — nothing on the sheet reads this now. */
export const rowPlannedMinutes = (draft: Pick<ExpenseDraft, 'time' | 'end'>): number | null => (TIME_RE.test(draft.time) && TIME_RE.test(draft.end) && draft.time !== draft.end ? minutesFromTo(draft.time, draft.end) : null);
/** The row's trip, as typed: its place's three parts and the day it ends — each box a string. ROWPLACE-01 (2026-11-30): no box holds it now; kept — its keys are ROW_TRIP_FIELD_WORDS', which ColumnBox.tsx reads for the three place boxes' names. */
export interface RowTripDraft {
  readonly city: string;
  readonly region: string;
  readonly country: string;
  readonly endsOn: string;
}
// ROWPLACE-01 (2026-11-30): EMPTY_ROW_TRIP stood here — the form's empty trip; the form holds the row's own place in its draft now.
export type RowTripField = keyof RowTripDraft;
// ROWPLACE-01 (2026-11-30): RowTripRead stood here — rowTripInput's answer: none, a trip to add, or a box refused.
export const TRIP_ENDS_WORDS = 'TRIP ENDS'; // ROWPLACE-01 (2026-11-30): kept — ROW_TRIP_FIELD_WORDS' endsOn; no box asks it now
export const PLACE_NEEDS_CITY_WORDS = `a place starts with its ${headWordOf('city')}`; // ROWPLACE-01 (2026-11-30): a row's place too — "a trip's place starts with its CITY" until then
export const REGION_NEEDS_COUNTRY_WORDS = `${headWordOf('region')} needs its ${headWordOf('country')} — a place of two parts reads as a city and a country`;
// ROWPLACE-01 (2026-11-30): tripEndsBeforeWords stood here — a TRIP ENDS before the row's START DATE, refused.
/** A place box as the row reads it — trimmed, its spaces one. */
const cleanBox = (box: string): string => box.trim().replace(/\s+/g, ' ');
/** ROWPLACE-01 (Alex, 2026-11-30): a row's own place as its three boxes are typed — CITY · REGION · COUNTRY, each a string. */
export interface RowPlaceBoxes {
  readonly city: string;
  readonly region: string;
  readonly country: string;
}
export type RowPlaceField = keyof RowPlaceBoxes;
/** None typed; the place; or the first box refused, by name. */
export type RowPlaceRead = { readonly kind: 'none' } | { readonly kind: 'place'; readonly place: string } | { readonly kind: 'refused'; readonly field: RowPlaceField; readonly message: string };
/** HANDOFF-01 (2026-11-30): the place the row's three boxes make — each read, the typed parts joined by ", "; '' with none typed. ROWPLACE-01 (2026-11-30): rowPlaceOf — rowTripPlaceOf until then; rowPlaceInput reads its place by it (rowTripInput did, until PART 3). */
export const rowPlaceOf = (boxes: RowPlaceBoxes): string =>
  [cleanBox(boxes.city), cleanBox(boxes.region), cleanBox(boxes.country)].filter((part) => part !== '').join(', ');
/**
 * ROWPLACE-01 (Alex, 2026-11-30): A ROW'S OWN PLACE, from its three boxes — the row's trip rule (rowTripInput) without its days. Each box trimmed, its spaces one. None
 * typed → none. CITY blank with another typed → refused on CITY (PLACE_NEEDS_CITY_WORDS); REGION with no COUNTRY → refused on COUNTRY (stay.ts
 * placeParts reads a place of two parts as a city and a country); then the typed parts joined by ", " (rowPlaceOf), read by the one place rule
 * (stay.ts readPlace) — its words on CITY.
 */
export function rowPlaceInput(boxes: RowPlaceBoxes): RowPlaceRead {
  const city = cleanBox(boxes.city);
  const region = cleanBox(boxes.region);
  const country = cleanBox(boxes.country);
  if (city === '' && region === '' && country === '') return { kind: 'none' };
  if (city === '') return { kind: 'refused', field: 'city', message: PLACE_NEEDS_CITY_WORDS };
  if (region !== '' && country === '') return { kind: 'refused', field: 'country', message: REGION_NEEDS_COUNTRY_WORDS };
  const read = readPlace(rowPlaceOf(boxes));
  if (!read.ok) return { kind: 'refused', field: 'city', message: read.message };
  if (read.place === null) throw new Error(`ledger: the place ${JSON.stringify(rowPlaceOf(boxes))} holds its ${headWordOf('city')}, and the place rule read none`);
  return { kind: 'place', place: read.place };
}
// ROWPLACE-01 (2026-11-30): rowTripInput stood here — the row's trip read from its boxes and TRIP ENDS (stay.ts stayInput); a row's place is rowPlaceInput's now.
export const ROW_TRIP_FIELD_WORDS: Readonly<Record<RowTripField, string>> = { city: headWordOf('city'), region: headWordOf('region'), country: headWordOf('country'), endsOn: TRIP_ENDS_WORDS }; // ROWPLACE-01 (2026-11-30): kept — ColumnBox.tsx names the three place boxes by it
// ROWPLACE-01 (Alex, 2026-11-30): THE ROW WRITES NO TRIP. coveringTripWords, noTripRowWords, rowTripBoxesOf, RowTripAdd, RowTripPlan and rowTripPlan stood
// here (SHEET-01, HANDOFF-01) — the trip covering the row's DATE said under the row, its place opening the boxes, and the trip the save wrote first or handed off.
/** The five cells the rule works out once the row is saved — WENT, COA, VARIANCE, MATCH, UNDER / OVER: the sheet's blank, and why. */
export const ROW_LATER_MARK = BLANK;
export const ROW_LATER_WORDS = 'filled when the row is saved — the rule works it out, as on every row';
/** The four new boxes' refusals and what a tag that stands says — typed whole. */
export const END_NEEDS_START_WORDS = `${headWordOf('end')} needs a ${headWordOf('start')} — with no ${headWordOf('start')} this is a charge on its date, and a charge has no clock`; // SHEET-02 (2026-11-29): the two boxes read by their head words — END TIME and START TIME; 'END needs a START — with no START …', typed, until then
export const END_AT_START_WORDS = `${headWordOf('end')} is ${headWordOf('start')} — give the stop a length, or leave ${headWordOf('end')} blank`; // SHEET-02 (2026-11-29): the two boxes read by their head words; 'END is START — … leave END blank', typed, until then
export const TAG_NEEDS_VENDOR_WORDS = `a ${headWordOf('instagramTag')} is the vendor's — pick a ${headWordOf('vendor')} or name a new one`;
/** VIA-01 (Alex, 2026-11-30): BOOKED VIA with no VENDOR — who was paid sits beside the business, which comes first (Alex's words). */
export const VIA_NEEDS_VENDOR_WORDS = `${headWordOf('bookedVia')} needs a ${headWordOf('vendor')} on the row — the business first`;
/** PLANWHY-01 (Alex, 2026-12-04): WHY with no VENDOR — a why is about the row's place, and the place comes first. The blank row, the cell and the paste refuse it in these words. */
export const WHY_NEEDS_VENDOR_WORDS = `${headWordOf('why')} is about the place — give the row a ${headWordOf('vendor')} first`;
/** VIA-01: a BOOKED VIA INSTAGRAM TAG with no BOOKED VIA — as TAG_NEEDS_VENDOR_WORDS: the tag is the booked via's own. */
export const VIA_TAG_NEEDS_VIA_WORDS = `a ${headWordOf('bookedViaTag')} is the booked via's — pick a ${headWordOf('bookedVia')} or name a new one`;
export const TAG_STANDS_WORDS = (tag: string): string => `not written — the vendor already carries ${instagramTagWords(tag)}`;
export const TAG_SAME_WORDS = (tag: string): string => `${instagramTagWords(tag)} — already the vendor's`;

export const EXPENSE_WORDS = '+ expense';
export const EXPENSE_TITLE_WORDS = 'an expense on a day — a one-off stop, its vendor, its record: three writes, each said';
export const zoneWords = (zone: string): string => `times in ${zone} — your browser's zone`;
export const SAVE_EXPENSE_WORDS = 'save the expense';
export const CANCEL_EXPENSE_WORDS = 'cancel';
export const NO_VENDOR_WORDS = 'none';
export const NEW_VENDOR_WORDS = 'or a new vendor by name';
export const NO_BOOK_WORDS = 'no book — set one up in Books first';
export const VENDORS_LOADING_WORDS = 'reading the vendors…';
export const lineCountWords = (n: number): string => `the one-off came back with ${n} lines — one was written`;
export const ROUTINE_NO_ID_WORDS = 'the routine came back without its id';
export const VENDOR_NO_ID_WORDS = 'the vendor came back without its id';

// ── TIMESHEET-02 (Alex, 2026-11-24): THE RECORD ON THE ROW ──────────────────
//
// A row of the sheet takes its record where it is drawn: LedgerSection.tsx opens
// RecordForm.tsx under the row, handed the row's entry in `recording`. Here: the
// form's draft (recordDraftOf — from the held record, or blank), the one rule
// for what the form is given (recordInput — the boxes read in their order, the
// first bad one named, nothing filled in, the clock handed in) with the stops
// POST's body at the row's own address, and the words. The vendor is not this
// rule's: it is planned through the Budget's own box, above the form
// (stops/StopVendor.tsx). The write is the one writer's (stops/stopWrites.ts
// setStopRecord, clearStopRecord) and the stops route stays the authority — a
// refusal of its own is shown in its own words.

/** The form's boxes, in the order they stand — the order the rule reads them in. TIMESHEET-04b (2026-11-27): NOTES last, after DESCRIPTION (five until then). RECWHAT-01 (Alex, 2026-12-05): WHAT last, after NOTES — seven. */
export const RECORD_FIELDS = ['went', 'actual', 'stars', 'minutes', 'note', 'notes', 'what'] as const;
export type RecordField = (typeof RECORD_FIELDS)[number];
/** went | skipped — the WENT column's own two words for a record. */
export type RecordWent = typeof WENT_WORD | typeof SKIPPED_WORD;

/** The form's draft — went or skipped, and every box a string. */
export interface RecordDraft {
  readonly went: RecordWent;
  readonly actual: string;
  readonly stars: string;
  readonly minutes: string;
  readonly note: string;
  /** TIMESHEET-04b (2026-11-27): the NOTES box. */
  readonly notes: string;
  /** RECWHAT-01 (2026-12-05): the WHAT box — what got done there. */
  readonly what: string;
}

/**
 * The draft a form opens with. From the held record: its outcome, its dollars (csv.ts csvMoney — two decimals from the integer
 * cents, so centsOf reads them back to the same cents), its stars, its minutes, its note. With none: went, every box blank.
 * TIMESHEET-04b (2026-11-27): and its notes — '' with none.
 * RECWHAT-01 (Alex, 2026-12-05): and its what — the held record's, '' with none. Every draft this file builds for a row starts here (rowDraftOf,
 * recordCellDraft), so a NOTES, STARS, ACTUAL or WENT cell saved on a row sends the what its record holds: a record is written whole.
 */
export function recordDraftOf(held: StopRecordRow | null): RecordDraft {
  if (held === null) return { went: WENT_WORD, actual: '', stars: '', minutes: '', note: '', notes: '', what: '' };
  return {
    went: held.outcome === 'skipped' ? SKIPPED_WORD : WENT_WORD,
    actual: csvMoney(held.actual_cents),
    stars: held.rating === null ? '' : String(held.rating),
    minutes: held.actual_minutes === null ? '' : String(held.actual_minutes),
    note: held.note === null ? '' : held.note,
    notes: held.notes === null ? '' : held.notes,
    what: held.what === null ? '' : held.what,
  };
}

/**
 * TIMESHEET-04b (Alex, 2026-11-27): THE DRAFT A ROW'S FORM OPENS WITH. A row that holds a record: that record's draft
 * (recordDraftOf). A row with none: the blank draft — and, when the row holds planned items, DESCRIPTION opens with them, so what
 * was planned is the record's line unless he types otherwise. Nothing is written by opening the form.
 */
export function rowDraftOf(row: LedgerSheetRow, held: StopRecordRow | null): RecordDraft {
  if (held !== null) return recordDraftOf(held);
  const blank = recordDraftOf(null);
  return row.id === null && row.plannedItems !== null ? { ...blank, note: row.plannedItems } : blank;
}

export type RecordInputResult = { readonly ok: true; readonly body: StopBody } | { readonly ok: false; readonly field: RecordField; readonly message: string };
const refuseRecord = (field: RecordField, message: string): RecordInputResult => ({ ok: false, field, message });

/** went on a stop whose done time would run past the clock handed in plus the route's own skew (stopRecord.ts DONE_AT_SKEW_MS — stopInput's test), said before the write. */
export const STOP_AHEAD_WORDS = "this stop is still ahead — went is saved at the stop's own time; skip it with its reason, or record it once that time has come";
/** The two boxes' bounds, each named by its own head word (stopRecord.ts MINUTES_MAX, NOTE_MAX — the route's). */
/** SHEET-02 (2026-11-29): the record form's minutes box keeps its word — LOGGED MIN, the column's head word until the column left the sheet. */
export const LOGGED_MIN_WORDS = 'LOGGED MIN';
export const MINUTES_RANGE_WORDS = `${LOGGED_MIN_WORDS} is 0 to ${MINUTES_MAX}`;
export const NOTE_LONG_WORDS = `${EXPENSE_FIELD_WORDS.note} is at most ${NOTE_MAX} characters`;
/** TIMESHEET-04b (2026-11-27): the NOTES box's two refusals, each named by the column's own head word (stopRecord.ts NOTES_MAX, holdsControl — the route's). */
export const NOTES_LONG_WORDS = `${headWordOf('notes')} is at most ${NOTES_MAX} characters`;
export const NOTES_CONTROL_WORDS = `${headWordOf('notes')} holds a control character — type it again without it`;
/** RECWHAT-01 (Alex, 2026-12-05): the WHAT box's two refusals, each named by the column's own head word (stopRecord.ts WHAT_MAX, holdsControl — the route's) — NOTES' two, in the same words with its own name. */
export const WHAT_LONG_WORDS = `${headWordOf('what')} is at most ${WHAT_MAX} characters`;
export const WHAT_CONTROL_WORDS = `${headWordOf('what')} holds a control character — type it again without it`;

/**
 * THE ONE RULE FOR WHAT THE RECORD FORM IS GIVEN (ruling C) — the boxes read in their order, the first bad one named, nothing filled
 * in; the body is the stops POST's (stops/stopWrites.ts StopBody) at the row's own address (kind, id, instant).
 *   went → outcome 'done'. Its done_at has two states, one source each. An EDIT of a done record keeps that record's own done_at —
 * the sheet has no box for it, so it is never rewritten unseen. A FIRST went from the sheet — no record held, or a held skip — is
 * done at the stop's planned instant (RETRO-01's rule: recordBody, "done at the stop's own instant"). Neither stands in for the
 * other: a held done record with no done_at, and a done time that is no instant, are the read's error, thrown by name. A done_at
 * later than the clock handed in plus DONE_AT_SKEW_MS — the route's own test (stopRecord.ts stopInput) — is refused before the write.
 *   skipped → done_at null, and DESCRIPTION is required (stopRecord.ts SKIP_REASON_WORDS).
 *   ACTUAL: blank → null, never 0; else dollars by this file's centsOf. STARS: blank → null; else 1 to 5. LOGGED MIN: blank → null;
 * else a whole number from 0 to MINUTES_MAX. DESCRIPTION: trimmed, spaces collapsed; blank → null; at most NOTE_MAX characters.
 *   TIMESHEET-04b (Alex, 2026-11-27) — NOTES, read after DESCRIPTION: trimmed, spaces collapsed; without a control character
 * (holdsControl), then at most NOTES_MAX characters — the stops rule's own order; blank → null. NEVER REQUIRED, went or skipped: a
 * skip's reason is still its DESCRIPTION. The body says its notes.
 * RECWHAT-01 (Alex, 2026-12-05) — WHAT, read after NOTES by NOTES' own reading: trimmed, spaces collapsed; without a control character,
 * then at most WHAT_MAX characters; blank → null. NEVER REQUIRED, went or skipped. The body says its what — the draft's, which opens
 * holding the held record's (recordDraftOf), so a save of any other box sends the what the record holds.
 */
export function recordInput(draft: RecordDraft, address: LedgerAddress, given: Pick<LedgerRecordingTaken, 'plannedAt' | 'held'>, now: Date): RecordInputResult {
  let doneAt: string | null = null;
  if (draft.went === WENT_WORD) {
    if (given.held !== null && given.held.outcome === 'done') {
      // An edit: the held record's own done time, kept.
      if (given.held.done_at === null) throw new Error(`ledger: record ${given.held.id} is done with no done_at — the stops route holds one for every done record`);
      doneAt = given.held.done_at;
    } else {
      // A first went from the sheet — no record held, or a held skip: done at the stop's planned instant.
      doneAt = given.plannedAt;
    }
    const at = Date.parse(doneAt);
    if (!Number.isFinite(at)) throw new Error(`ledger: ${JSON.stringify(doneAt)} is no instant — a done time is ISO text`);
    if (at > now.getTime() + DONE_AT_SKEW_MS) return refuseRecord('went', STOP_AHEAD_WORDS);
  }
  let actualCents: number | null = null;
  if (draft.actual.trim() !== '') {
    const read = centsOf(draft.actual.trim());
    if (!read.ok) return refuseRecord('actual', read.message);
    if (read.cents > CENTS_MAX) return refuseRecord('actual', ACTUAL_RANGE_WORDS); // FORM-BOUNDS-01 (2026-11-25): the column's range, refused here first
    actualCents = read.cents;
  }
  let rating: number | null = null;
  if (draft.stars.trim() !== '') {
    if (!/^[1-5]$/.test(draft.stars.trim())) return refuseRecord('stars', starsTypedWords(draft.stars));
    rating = Number(draft.stars.trim());
  }
  let actualMinutes: number | null = null;
  if (draft.minutes.trim() !== '') {
    if (!/^\d+$/.test(draft.minutes.trim())) return refuseRecord('minutes', minutesTypedWords(draft.minutes));
    const typed = Number(draft.minutes.trim());
    if (typed > MINUTES_MAX) return refuseRecord('minutes', MINUTES_RANGE_WORDS);
    actualMinutes = typed;
  }
  const note = draft.note.trim().replace(/\s+/g, ' ');
  if (holdsControl(note)) return refuseRecord('note', NOTE_CONTROL_WORDS); // FORM-BOUNDS-01 (2026-11-25): the stops rule's own test, on the same collapsed text — controls, then length
  if (note.length > NOTE_MAX) return refuseRecord('note', NOTE_LONG_WORDS);
  if (draft.went === SKIPPED_WORD && note === '') return refuseRecord('note', SKIP_REASON_WORDS);
  // TIMESHEET-04b (2026-11-27): NOTES after DESCRIPTION — the stops rule's own reading (stopInput), on the same trimmed and collapsed text: controls, then length. Never required.
  const notes = draft.notes.trim().replace(/\s+/g, ' ');
  if (holdsControl(notes)) return refuseRecord('notes', NOTES_CONTROL_WORDS);
  if (notes.length > NOTES_MAX) return refuseRecord('notes', NOTES_LONG_WORDS);
  // RECWHAT-01 (2026-12-05): WHAT after NOTES — NOTES' own reading, on the same trimmed and collapsed text: controls, then length. Never required.
  const what = draft.what.trim().replace(/\s+/g, ' ');
  if (holdsControl(what)) return refuseRecord('what', WHAT_CONTROL_WORDS);
  if (what.length > WHAT_MAX) return refuseRecord('what', WHAT_LONG_WORDS);
  return {
    ok: true,
    body: { kind: address.kind, id: address.id, instant: address.instant, outcome: draft.went === SKIPPED_WORD ? 'skipped' : 'done', done_at: doneAt, actual_cents: actualCents, rating, note: note === '' ? null : note, notes: notes === '' ? null : notes, what: what === '' ? null : what, actual_minutes: actualMinutes },
  };
}

/** The chip in the WENT cell, and the form's own words — RecordForm.tsx prints these and a rule file's, and no sentence of its own. "cancel" is CANCEL_EXPENSE_WORDS, above. */
export const RECORD_WORDS = 'record';
export const RECORD_TITLE_WORDS = "this row's record — went is saved at the stop's own time; a done time already recorded is kept";
export const SAVE_RECORD_WORDS = 'save';
export const CLEAR_RECORD_WORDS = 'clear';
/** DESCRIPTION's placeholder while skipped — a skip needs its reason. */
export const SKIP_REASON_PLACEHOLDER_WORDS = 'why — required';
/** The STARS box's title — the rubric (stopRecord.ts RATING_WORDS), five to one, so a star typed here means what it means on the card. */
export const STARS_RUBRIC_WORDS = ([5, 4, 3, 2, 1] as const).map((n) => `${n} — ${RATING_WORDS[n]}`).join(' · ');
/** The form's labels: a column's own head word, or the "+ expense" form's — no second word for a thing the table already names. */
export const RECORD_FIELD_WORDS: Readonly<Record<RecordField, string>> = { went: headWordOf('went'), actual: EXPENSE_FIELD_WORDS.actual, stars: EXPENSE_FIELD_WORDS.stars, minutes: LOGGED_MIN_WORDS, note: EXPENSE_FIELD_WORDS.note, notes: headWordOf('notes'), what: headWordOf('what') }; // RECWHAT-01 (2026-12-05): WHAT by its column's own head word

// ── LEDGER-03 (Alex, 2026-10-19): THE PICKER'S WORDS — LINK-01's list, on the row ──
//
// LinkPicker.tsx prints these and nothing of its own: the linked postings with
// "unlink", the candidates as the links route answers them (date order, nothing
// pre-selected, nothing ranked, no amount closeness, no vendor match) with "link",
// and the drill panel's own sentence saying so.

export const LINK_WORDS = 'link';
export const UNLINK_WORDS = 'unlink';
export const PICKER_CANCEL_WORDS = 'cancel';
export const LINKS_LOADING_WORDS = 'reading the links…';
export const LINKED_POSTINGS_WORDS = 'linked postings';
export const NO_LINKED_POSTINGS_WORDS = 'no posting linked';
export const CANDIDATES_WORDS = 'your postings near this date';
/** The drill panel's sentence (hub/EventDetailPanel.tsx), word for word. */
export const NO_SUGGESTION_WORDS = 'In date order. Nothing is selected for you and no match is suggested — pick the one that settled this.';
export const NO_CANDIDATES_WORDS = 'No unlinked postings within the window. A posting already linked to another item is not offered.';
export const NO_READABLE_AMOUNT_WORDS = 'no readable amount';
/** A posting's amount as the books hold it, two decimals; an unreadable one is said, never shown as $0. */
export const postingAmountWords = (cents: number | null): string => (cents === null ? NO_READABLE_AMOUNT_WORDS : formatCents(cents));
export const postingDateWords = (date: string | null): string => (date === null ? BLANK : date);

// SHEET-01 (Alex, 2026-11-28): THE DAY VIEW FOLDS NOTHING — the TIMEDAY-01 block stood here (DAY_FOLD_COLUMNS, isOneDay, DAY_FOLD_CLASS,
// dayFoldClass, dayFoldCount, dayPlaceWords) and is deleted: every view draws the same twenty-five columns.

// ── EDIT-01 (Alex, 2026-11-28): A CELL OPENS AS ITS BOX ──────────────────────
//
// "built like an excel table. Filterable, Editable, so I can clean my data !!!" A cell of a column he types opens as that column's box — the
// blank row's own (ledger/ColumnBox.tsx) — on any row of the sheet, and saves where its value lives: LedgerSection.tsx is the frame (the open
// cell, its keys, the line beneath it), ledger/cellSaves.ts the writes. Here: the columns he types, and why each other column never opens;
// whether a typed cell opens on a row, by the row's entries in `recording` and `editing` — the record's cells (WENT, STARS, LOGGED MIN, ACTUAL,
// NOTES, WHAT since RECWHAT-01 (2026-12-05), and ITEMS on a row whose record is held) open on a row that takes a record; the text a box opens with; the record's draft with one
// box replaced, for the record form's own rule (recordInput) and its one writer; and the words. Every word the frame says is here. Placed
// above the TIMEWIDE-01 block, so its constant stays this file's last line and no cited line moves.
//   EDIT-02 (Alex, 2026-11-28): "they should all be able to be edited, eccept for formula driven cells". EVERY column but the six worked out
// (DAY, PLANNED MIN, COA, VARIANCE, UNDER / OVER, and MATCH — its "link") opens as its box on EVERY row. A cell whose save would be refused
// whatever is typed says why on its line as it opens, and Enter is refused in those words — a box never opens to fail silently.
/** The columns he types, in the sheet's order — every column but the six worked out; a cell of one opens as its box on every row. EDIT-02 (2026-11-28): DATE, CITY, REGION, COUNTRY and ENTITY joined (fourteen until then). SHEET-02 (2026-11-29): LOGGED MIN left with its column — eighteen; END DATE, RECURRING and FREQUENCY are worked out until they open. */
const TYPED = ['date', 'start', 'endDate', 'end', 'recurring', 'frequency', 'country', 'region', 'city', 'location', 'book', 'accountName', 'subAccountName', 'description', 'vendor', 'instagramTag', 'bookedVia', 'bookedViaTag', 'host', 'spots', 'rsvpBy', 'invite', 'went', 'budget', 'coversFrom', 'coversTo', 'actual', 'what', 'why', 'notes', 'stars'] as const satisfies readonly LedgerColumn[]; export const TYPED_COLUMNS: readonly (typeof TYPED)[number][] = LEDGER_COLUMNS.filter((column): column is (typeof TYPED)[number] => (TYPED as readonly LedgerColumn[]).includes(column)); // SHEETGROUPS-01 (Alex, 2026-12-21): READ IN LEDGER_COLUMNS' ORDER — the same thirty-one, only their order follows the sheet's seven groups, so Tab opens the next typed cell to the right (nextOpeningColumn); TYPED says which they are, its order unread. Typed whole, in the old order, until then · HOST-03 (Alex, 2026-12-18): HOST · SPOTS · RSVP BY · INVITE, typed after WHY — thirty-one; the four open ONE box (HOST_COLUMNS, below) · RECWHAT-01 (Alex, 2026-12-05): WHAT, typed as NOTES is, after it — twenty-seven, so Tab walks from NOTES into it · PLANWHY-01 (2026-12-04): WHY, typed as ITEMS is, after BOOKED VIA INSTAGRAM TAG — twenty-six · VIA-01 (2026-11-30): BOOKED VIA and its tag, typed as VENDOR and INSTAGRAM TAG are, after them · // SHEET-03 (2026-11-29): COVERS FROM and COVERS TO — typed on a one-off, one box holding both
export type TypedColumn = (typeof TYPED_COLUMNS)[number];
export const isTypedColumn = (column: LedgerColumn): column is TypedColumn => (TYPED_COLUMNS as readonly LedgerColumn[]).includes(column);
/** HOST-03 (Alex, 2026-12-18): the four columns of a row's hosted event — ONE box holds the four (ledger/HostBox.tsx), opened from any of them and left as one. */
export const HOST_COLUMNS = ['host', 'spots', 'rsvpBy', 'invite'] as const satisfies readonly TypedColumn[];
export type HostColumn = (typeof HOST_COLUMNS)[number];
export const isHostColumn = (column: LedgerColumn): column is HostColumn => (HOST_COLUMNS as readonly LedgerColumn[]).includes(column);
/** Why each column that never opens never does — said on hover, in its cell's title. EDIT-02 (2026-11-28): the six worked out alone (eleven until then). SHEET-02 (2026-11-29): PLANNED MIN gone; END DATE, RECURRING and FREQUENCY worked out — eight; PART 2: END DATE typed on a one-off — seven; PART 3: RECURRING and FREQUENCY typed on a one-off — five. */
export const NEVER_OPENS_WORDS: Readonly<Record<Exclude<LedgerColumn, TypedColumn>, string>> = {
  day: `worked out from ${headWordOf('date')}`,
  account: `worked out from the codes of ${headWordOf('location')}, ${headWordOf('accountName')}, ${headWordOf('book')} and ${headWordOf('subAccountName')}`,
  days: `worked out — ${headWordOf('coversTo')} less ${headWordOf('coversFrom')}; on a recurring row 1, its own day`, // RECUR-03 (2026-12-02): and a recurring row's — its own day · SHEET-03 (2026-11-29): a booking's nights and its price a night, in the sheet's order
  dailyCost: `worked out — ${headWordOf('budget')} ÷ ${headWordOf('days')}; on a recurring row its ${headWordOf('budget')}`,
  variance: `worked out — ${headWordOf('actual')} less ${headWordOf('budget')}`,
  match: `the postings linked in Books — changed by its "${LINK_WORDS}"`,
  underOver: `worked out from the sign of ${headWordOf('variance')}`,
};
/** The record's cells — each through the record form's one rule and writer. ITEMS is one of them on a row whose record is held: the record's note. */
export const RECORD_CELLS = ['went', 'stars', 'actual', 'notes', 'what'] as const satisfies readonly TypedColumn[]; // RECWHAT-01 (Alex, 2026-12-05): WHAT is a record's cell — five; it opens, refuses and saves as NOTES does on every kind of row · SHEET-02 (2026-11-29): LOGGED MIN left with its column
/** EDIT-02 (2026-11-28): a typed cell opens on every row — with the refusal its save meets whatever is typed, said on its line as it opens; null: it saves what is typed (whether it opened, and why not, until then). */
export type CellOpen = { readonly refusal: string | null };
/** The cell is the record's on this row: a record cell, or ITEMS on a row whose record is held (the record's note). Else it is the plan's or its vendor's. */
export const isRecordCell = (column: TypedColumn, recording: LedgerRecording): boolean => (RECORD_CELLS as readonly TypedColumn[]).includes(column) || (column === 'description' && recording.takes && recording.held !== null);
/** ITEMS with no record held writes the row's FIRST record — the record's note — on a row that takes one and is no longer ahead (its WENT is not "planned"). */
export const itemsWritesRecord = (row: LedgerSheetRow, recording: LedgerRecording): boolean => recording.takes && recording.held === null && row.id === null && row.went !== PLANNED_WORD;
/**
 * ITEMS-01 (Alex, 2026-12-01): ARE THIS ROW'S ITEMS ITS LINE'S? On a row whose line keeps them (itemsAt 'line'), and on a day of a repeating plan with a
 * line of its own whose ITEMS are kept nowhere yet — the plan's ITEMS, the same on every day, while its VENDOR is each day's. Else they are its vendor
 * row's, as before (ITEMS kept on the row's vendor row, or a one-off with none). The record's ITEMS stand first (isRecordCell, itemsWritesRecord).
 */
export const itemsOnLine = (row: LedgerSheetRow, editing: LedgerEditingPlan): boolean => row.id === null && editing.lineId !== null && (row.itemsAt === 'line' || (row.itemsAt === null && !editing.once));
/**
 * EDIT-02 (2026-11-28): every typed cell opens on every row, and its refusal — the one its save meets whatever is typed — is known here, by the row's
 * entries, before any typing. The record's cells by `recording`: on a row that takes no record, its entry's own sentence — a charge's,
 * CHARGE_TAKES_NO_RECORD_WORDS. (CITY · REGION · COUNTRY opened on every row — the trip was the day's — until ROWPLACE-01, 2026-11-30: they are plan cells, the row's own place.) The rest by `editing`: on a row with no plan,
 * its entry's own sentence; else the plan's cells, VENDOR and ENTITY save (a repeating plan's too, every row of it); DATE on a day of a repeating plan
 * is refused (its days are how it repeats); INSTAGRAM TAG with no vendor is refused (a tag is the vendor's); ITEMS with no record held writes the
 * row's first record on a past row that takes one, else the planned items on its vendor plan — with no vendor there, refused. (EDIT-01: whether a cell
 * opened at all, and why not.) ROW-01 (Alex, 2026-11-29 — "one row is one row"): on a day of a repeating plan, the plan's own cells (PLAN_CELLS) and
 * ENTITY open and are refused (REPEATING_ROW_WORDS) — each wrote the plan whole, every day it repeats, past days too (EDIT-02 until then); so is ITEMS
 * where it would write the plan's every-day vendor row (its vendor `every`). DATE keeps its words; the record's cells, VENDOR and the tag stand.
 */
export function cellOpens(column: TypedColumn, row: LedgerSheetRow, recording: LedgerRecording, editing: LedgerEditing): CellOpen {
  if (isRecordCell(column, recording)) return { refusal: recording.takes ? null : row.id === null && row.allDay ? CHARGE_TAKES_NO_RECORD_WORDS : recording.words };
  if (!editing.plan) return { refusal: editing.words };
  // HOST-03 (Alex, 2026-12-18): HOST · SPOTS · RSVP BY · INVITE — a charge (a planned row that is all day) hosts no event, and only a Personal row is hosted: each refused by
  // name. Else the cell opens, on a one-off and on a day of a repeating plan alike — an event is ONE occurrence's, this row's. No clock is read here: a stop that has
  // started is refused when it is saved, by the rule (hostCellWrite — hostedEvents.ts hostInput).
  if (isHostColumn(column)) return { refusal: row.id === null && row.allDay ? HOST_CHARGE_WORDS : row.book !== BOOK_WORDS.personal ? hostPersonalWords(BOOK_WORDS.personal) : null };
  if (column === 'date') return { refusal: editing.once ? null : REPEATING_DATE_WORDS(editing.routineName) };
  if (column === 'instagramTag') return { refusal: editing.vendor === null ? TAG_NEEDS_VENDOR_WORDS : null };
  // VIA-01 (Alex, 2026-11-30): BOOKED VIA sits beside the row's vendor — none there, refused; on a day of a repeating plan whose vendor is its every-day row,
  // it would write that row, every day: refused as ITEMS there is (ROW-01). Its tag is the booked via's own, wherever it shows — none, refused.
  if (column === 'bookedVia') return { refusal: editing.vendor === null ? VIA_NEEDS_VENDOR_WORDS : !editing.once && editing.vendor.every ? REPEATING_ROW_WORDS(editing.routineName) : null };
  if (column === 'bookedViaTag') return { refusal: editing.vendor === null || editing.vendor.via === null ? VIA_TAG_NEEDS_VIA_WORDS : null };
  // PLANWHY-01 (Alex, 2026-12-04): WHY is about the row's place — its vendor row's, at that row's own grain: no vendor on the row, refused by name; on a day of a repeating plan
  // whose vendor is its every-day row it would write that row, every day: refused as BOOKED VIA is there. Open otherwise, recorded or not — it is the plan's, as VENDOR is.
  if (column === 'why') return { refusal: editing.vendor === null ? WHY_NEEDS_VENDOR_WORDS : !editing.once && editing.vendor.every ? REPEATING_ROW_WORDS(editing.routineName) : null };
  if (column === 'description') return { refusal: itemsWritesRecord(row, recording) || itemsOnLine(row, editing) ? null : editing.vendor === null ? ITEMS_CELL_NO_VENDOR_WORDS : !editing.once && editing.vendor.every ? REPEATING_ROW_WORDS(editing.routineName) : null }; // ITEMS-01 (Alex, 2026-12-01): ITEMS that are the line's open — a repeating plan's day asks which days (dayCellAsk); a one-off writes its line
  if (!editing.once && (column === 'book' || column === 'endDate' || (column === 'subAccountName' && editing.lineId === null))) return { refusal: REPEATING_WHOLE_WORDS(editing.routineName, headWordOf(column)) }; if (!editing.once && (column === 'coversFrom' || column === 'coversTo')) return { refusal: DAY_COVERS_WORDS }; /* RECUR-03 (2026-12-02): it covers its own day — REPEATING_ROW_WORDS until then */ // ROW-02 (Alex, 2026-11-29): START, END, LOCATION, CATEGORY, TYPE, BUDGET, RECURRING and FREQUENCY open on a day of a repeating plan and ask which days (dayCellAsk); END DATE, ENTITY and a TYPE that is the routine's own name stay refused, in REPEATING_WHOLE_WORDS; COVERS as it was — every plan cell and ENTITY in REPEATING_ROW_WORDS until then
  return { refusal: null };
}
/** The next cell to the right on the row — where Tab goes after its save (every typed cell opens); null after the last. */
export const nextOpeningColumn = (column: TypedColumn): TypedColumn | null => {
  // HOST-03 (2026-12-18): the four of a hosted event are ONE box, left as one — from any of them, the typed column after INVITE, the last of the four.
  const at = TYPED_COLUMNS.indexOf(isHostColumn(column) ? 'invite' : column);
  return at === TYPED_COLUMNS.length - 1 ? null : TYPED_COLUMNS[at + 1];
};
/** The text a typed cell's box opens with — the cell's value as typed: BUDGET and ACTUAL in dollars, START and END as HH:MM, STARS 1 to 5 (SHEET-02, 2026-11-29: LOGGED MIN, whole minutes, until it left the sheet), the tag with its @; '' for a blank (a charge's START is none). EDIT-02 (2026-11-28): DATE the row's day; CITY · REGION · COUNTRY the row's part of its trip's place; ENTITY the row's book — its plan's (the box's value is the book's id), none on a row with no plan. */
export function boxTextOf(row: LedgerSheetRow, column: TypedColumn, editing: LedgerEditing): string {
  switch (column) {
    case 'date': return row.day;
    case 'city': return row.place === null ? '' : row.place.city;
    case 'region': return row.place === null || row.place.region === null ? '' : row.place.region;
    case 'country': return row.place === null || row.place.country === null ? '' : row.place.country;
    case 'book': return editing.plan ? editing.entityId : '';
    case 'start': return row.time === null || (row.id === null && row.allDay) ? '' : row.time;
    case 'endDate': return row.endDay; // SHEET-02 (2026-11-29) (PART 2): the day the cell prints
    case 'end': return endOf(row) ?? '';
    case 'location': return row.location ?? '';
    case 'recurring': return row.recurring ?? ''; // SHEET-02 (2026-11-29) (PART 3): the word the cell prints
    case 'frequency': { if (!editing.plan || editing.once) return ''; const held = frequencyPickOfRule(editing.schedule.rrule, row.day); return held === null ? '' : frequencyPickRule(held); } // SHEET-02 (2026-11-29) (PART 3): a one-off holds none — the box starts with nothing picked · TIDY-01 (2026-11-29): on a day of a repeating plan it opens holding the plan's own rule as a pick (frequencyPickOfRule) — nothing picked when none of its choices is that rule; blank there too until then (ROW-02)
    case 'accountName': return row.segments === null ? '' : row.segments.category;
    case 'subAccountName': return row.description;
    case 'description': return descriptionOf(row) ?? '';
    case 'vendor': return row.vendor ?? '';
    case 'instagramTag': return row.instagramTag === null ? '' : instagramTagWords(row.instagramTag);
    case 'bookedVia': return row.bookedVia ?? ''; // VIA-01 (2026-11-30): as VENDOR's — the name, '' for none
    case 'bookedViaTag': return row.bookedViaTag === null ? '' : instagramTagWords(row.bookedViaTag);
    case 'why': return row.why ?? ''; // PLANWHY-01 (2026-12-04): the row's why, '' for none
    case 'host': case 'spots': case 'rsvpBy': case 'invite': return hostPickText(hostPickOfRow(row)); // HOST-03 (2026-12-18): the row's event as the box's ONE text — the same text from any of the four
    case 'went': return row.id === null ? '' : row.outcome === 'skipped' ? SKIPPED_WORD : WENT_WORD;
    case 'stars': return row.rating === null ? '' : String(row.rating);
    case 'budget': return csvMoney(row.cents);
    case 'coversFrom': case 'coversTo': return row.covers === null ? '' : coversPickText(row.covers); // SHEET-03 (2026-11-29): one box holding both days
    case 'actual': return csvMoney(row.actualCents);
    case 'notes': return row.notes ?? '';
    case 'what': return row.what ?? ''; // RECWHAT-01 (2026-12-05): the row's what, '' for none
    default: { const none: never = column; throw new Error(`ledger: no box text for the column ${String(none)}`); }
  }
}
/**
 * The record's draft with one box replaced: the record form's own draft (rowDraftOf — the held record's, or the blank draft with ITEMS holding
 * the row's planned items, as the form writes a first record) with the cell's text in its box, for recordInput and the one writer. WENT is
 * went or skipped here; its third choice, none, is a clear — asked first, never a draft — and handed here is this file's error, thrown by name.
 */
export function recordCellDraft(row: LedgerSheetRow, held: StopRecordRow | null, column: TypedColumn, text: string): RecordDraft {
  const draft = rowDraftOf(row, held);
  switch (column) {
    case 'went':
      if (text !== WENT_WORD && text !== SKIPPED_WORD) throw new Error(`ledger: ${headWordOf('went')} is ${WENT_WORD} or ${SKIPPED_WORD} in a record's draft — ${JSON.stringify(text)} is a clear, asked first`);
      return { ...draft, went: text };
    case 'stars': return { ...draft, stars: text };
    case 'actual': return { ...draft, actual: text };
    case 'notes': return { ...draft, notes: text };
    case 'what': return { ...draft, what: text }; // RECWHAT-01 (2026-12-05): the WHAT cell's text in its box — every other box as the held record has it
    case 'description': return { ...draft, note: text };
    default: throw new Error(`ledger: ${headWordOf(column)} is no box of the record`);
  }
}
/** The line beneath an open cell: what the change reaches, then the keys. */
export const CELL_REACH_WORDS = 'this row';
export const CELL_KEYS_WORDS = 'Enter saves · Tab saves and opens the next cell · Esc puts it back';
/** A tag's reach: it is the vendor's, so every row with that vendor carries it. */
export const tagReachWords = (vendor: string): string => `the tag of ${vendor} — every row with ${vendor}`;
/**
 * What a change to an open cell reaches: this row — or, INSTAGRAM TAG, every row with the row's vendor; EDIT-02 (2026-11-28): or, on a day of a
 * repeating plan, the plan's own cells and ENTITY — every row of the plan, every day it repeats (REPEATING_REACH_WORDS) — until ROW-01 (2026-11-29): no
 * cell reaches a plan's other days; there they are refused before a save (cellOpens) and say this row, as every refused cell does. A tag on a row with no vendor
 * saves nothing — its line says so — and reaches this row (thrown by name until EDIT-02, when no such cell opened). CITY · REGION · COUNTRY reach this row
 * (ROWPLACE-01, 2026-11-30 — the trip covering the row's day, or the new trip of a day no trip covers, until then; the day handed in is read by none now).
 * EDIT-03 (2026-11-29): ENTITY on a row with a vendor says, after its reach, that the vendor goes with it (ENTITY_VENDOR_REACH_WORDS); EDIT-04
 * (2026-11-29): on a row with a CATEGORY, after that, that its CATEGORY is picked in that book (ENTITY_ACCOUNT_REACH_WORDS).
 */
export function cellReachWords(column: TypedColumn, editing: LedgerEditing, day: string): string {
  void day; // ROWPLACE-01 (2026-11-30): the trip's reach read the row's day — nothing reads it now; kept, so every caller stands as it is
  if (column === 'instagramTag') return editing.plan && editing.vendor !== null ? tagReachWords(editing.vendor.name) : CELL_REACH_WORDS;
  if (column === 'bookedViaTag') return editing.plan && editing.vendor !== null && editing.vendor.via !== null ? tagReachWords(editing.vendor.via.name) : CELL_REACH_WORDS; // VIA-01 (2026-11-30): the booked via's tag — every row with it, as the vendor's is
  if (column === 'recurring' || column === 'frequency') return editing.plan && editing.once ? FREQUENCY_REACH_WORDS : CELL_REACH_WORDS; // SHEET-02 (2026-11-29) (PART 3): a one-off made a plan
  if (column === 'book' && editing.plan && editing.once) return `${CELL_REACH_WORDS}${editing.vendor === null ? '' : ENTITY_VENDOR_REACH_WORDS}${editing.category === '' ? '' : ENTITY_ACCOUNT_REACH_WORDS}`;
  return CELL_REACH_WORDS;
}
/** EDIT-02 (2026-11-28): a charge's record cells, refused — a charge on its date takes no record; it needs a clock first. */
export const CHARGE_TAKES_NO_RECORD_WORDS = `a charge takes no record — give it a ${headWordOf('start')} first`; // SHEET-02 (2026-11-29): the column read by its own head word — START TIME; 'give it a START first', typed, until then
/** HOST-03 (Alex, 2026-12-18): HOST · SPOTS · RSVP BY · INVITE on a charge, refused — a charge on its date hosts no event; it needs a clock first (CHARGE_TAKES_NO_RECORD_WORDS' form). */
export const HOST_CHARGE_WORDS = `a charge hosts no event — give it a ${headWordOf('start')} first`;
/** EDIT-02 (2026-11-28): DATE on a day of a repeating plan, refused — the plan's days are its cadence, changed on Expenses. */
export const REPEATING_DATE_WORDS = (name: string): string => `a day of the plan "${name}" — its days are how it repeats; that is changed on Expenses`;
/** ROW-01 (Alex, 2026-11-29): a day of a repeating plan's own cells, its ENTITY, and ITEMS on its every-day vendor — refused before a save (its ✕ too, until PART 3 asked to remove the day). EDIT-02's REPEATING_REACH_WORDS stood here — "every row of the plan … every day it repeats, past days too", what those cells reached until then. */
export const REPEATING_ROW_WORDS = (name: string): string => `a day of the plan "${name}" — one day of a repeating plan is not changed here yet; the plan is changed on Expenses`;
/** RECUR-03 (Alex, 2026-12-02 — "Each row's own day"): COVERS FROM and COVERS TO on a day of a repeating plan are not typed — the row covers its own day (rowCoversOf). REPEATING_ROW_WORDS said them until then. */
export const DAY_COVERS_WORDS = `a recurring row covers its own day — ${headWordOf('coversFrom')} and ${headWordOf('coversTo')} are its ${headWordOf('date')}; ${headWordOf('days')} 1; ${headWordOf('dailyCost')} its ${headWordOf('budget')}`;
/** EDIT-03 (2026-11-29): ENTITY on a row with a vendor — said after its reach, before the save: the vendor moves with the plan, as the book's own. */
export const ENTITY_VENDOR_REACH_WORDS = ' — its vendor goes with it: that book\'s vendor of the same name, added there when it has none';
/** EDIT-04 (2026-11-29): ENTITY on a row with a CATEGORY — said after its reach (and its vendor's): no account number carries over by itself. */
export const ENTITY_ACCOUNT_REACH_WORDS = ` — its ${headWordOf('accountName')} is picked in that book`;
/** EDIT-04 (2026-11-29): ENTITY's box on a row with a CATEGORY (EntityAccountSelect.tsx) — another book's chart, while it is read; read and holding no open account; not read. A group is never empty. */
export const ENTITY_CHART_READING_WORDS = (book: string): string => `reading ${book}'s chart…`;
export const ENTITY_CHART_EMPTY_WORDS = (book: string): string => `${book}'s chart holds no open account — add one in Books to move this row there`;
export const ENTITY_CHART_UNREAD_WORDS = (book: string): string => `${book}'s chart could not be read — reload to move this row there`;
/**
 * EDIT-04 (2026-11-29): ENTITY's pick — a book, or a book and the CATEGORY picked in it — as its box's option names it, and read back by ONE
 * function. A book alone is its id (the value ENTITY's box opens with); a book and a code, the id, a colon, the code. Book ids carry no colon
 * (entities.id is a uuid); a code may, and is read whole after the first.
 */
export const entityPickValue = (entityId: string, code: string | null): string => (code === null ? entityId : `${entityId}:${code}`);
export function entityPickOf(value: string): { readonly entityId: string; readonly code: string | null } {
  const at = value.indexOf(':');
  return at < 0 ? { entityId: value, code: null } : { entityId: value.slice(0, at), code: value.slice(at + 1) };
}
/** WENT's third choice: no record. On a held record it is a clear — asked first on the line beneath (clear · keep). */
export const CELL_WENT_NONE_WORDS = 'none';
export const CLEAR_CELL_QUESTION = "clear this row's record?";
export const KEEP_WORDS = 'keep';

// ── EDIT-01 (Alex, 2026-11-28): A ONE-OFF'S PLAN CELLS, THE VENDOR, ITS TAG AND ITS ITEMS ──
//
// The plan's own cells — START, END, LOCATION, CATEGORY, TYPE, BUDGET — open on a ONE-OFF (its `editing` entry has its plan, and once): every
// row the paste or "+ expense" wrote. On a day of a repeating plan they do not: a change there is every row of the plan, made on Expenses.
// VENDOR, INSTAGRAM TAG, and ITEMS on a row with no record open on ANY row with its plan — the vendor at the row's own address, the tag the
// vendor's (every row with that vendor carries it), the planned items on the row's vendor plan at its own grain. Here: which of them open
// (cellOpens, above), the words, and the write each one's text makes — pure, each body the route's own keys, sent by the writers that
// stand (ledger/ledgerWrites.ts; ledger/cellSaves.ts runs them). The one-off keeps the name "+ expense" and the paste give it
// (oneOffRoutineName): START and TYPE send it with the new clock or the new TYPE. Each text is read by a rule that stands — a clock by the
// blank row's (TIME_RE, timeTypedWords), END's minutes by minutesFromTo, the TYPE by the blank row's name rule, the rest by the route that
// takes it (LOCATION by locationClass.ts, CATEGORY and BUDGET by planMoney.ts, the tag and the items by planVendor.ts). VENDOR's text is
// decided where the book's vendors are read (cellSaves.ts — the paste's rule, pasteRows.ts pastedVendorOf); its words are here.
//   EDIT-02 (Alex, 2026-11-28): the plan's own cells open on a day of a repeating plan too — a change there reaches every row of the plan —
// and on a routine with no line of its own; INSTAGRAM TAG and ITEMS open with no vendor and say why they cannot save (cellOpens, above).
//   ROW-01 (Alex, 2026-11-29): one row is one row — on a day of a repeating plan they open and are refused again (cellOpens), and a write of one
// is thrown by name (planCellWrite): no cell reaches the plan's other days, past or ahead. A one-off's cells are as they were.
// ── SHEET-02 (Alex, 2026-11-29) PART 3 — RECURRING + FREQUENCY: A ONE-OFF BECOMES A PLAN (HARD GATE 2) ─────────────────
//
// RECURRING is one-time or recurring; on a one-off, "recurring" writes nothing — it opens FREQUENCY. FREQUENCY's box (ledger/FrequencyBox.tsx) offers seven: daily · weekly (its days) ·
// monthly on the Nth · monthly on the nth weekday · every N months on the Nth · yearly on a date · every N days (EVERYDAYS-01, 2026-12-10 — six until then). It holds the pick as a rule with
// no clock — one shape per choice (frequencyPickRule, read back by frequencyPickOf); the rule itself comes from the Expenses form's own compiler (rruleHelpers.ts compileFormToRRule) at the
// row's clock and day: the four through their own modes, every N months, yearly and every N days through its custom path, which validates the rule and sets its clock (frequencyRuleOf).
// Every N months and yearly carry BYSECOND=0, as every rule that compiler builds does, so the Expenses form's reading (formOfRule) and the sheet's FREQUENCY read their days. Every N days is
// the one custom shape with none: with it, the sheet's words (frequencyWords) would read its days as daily's — "every 30 days · Mon–Sun"; without, "every 30 days · —", as the Expenses tab's
// custom rule reads today. A one-off made a plan is the routines PATCH's own path — every rule of that route as it stands; the "+ expense" row's recurring row is the create route's.
export const FREQUENCY_KINDS = ['daily', 'weekly', 'monthly_day', 'monthly_nth', 'every_months', 'yearly', 'every_days'] as const;
export type FrequencyKind = (typeof FREQUENCY_KINDS)[number];
export const FREQUENCY_KIND_WORDS: Readonly<Record<FrequencyKind, string>> = { daily: 'daily', weekly: 'weekly — pick days', monthly_day: 'monthly on the Nth', monthly_nth: 'monthly on the nth weekday', every_months: 'every N months on the Nth', yearly: 'yearly on a date', every_days: 'every N days' };
/** A FREQUENCY pick — its choice, and each of its fields as typed. */
export interface FrequencyPick {
  readonly kind: FrequencyKind;
  readonly days: readonly WeekDay[];
  readonly monthDay: string;
  readonly nth: string;
  readonly weekday: WeekDay;
  readonly every: string;
  readonly month: string;
}
/** A choice's fields before any is typed. */
export const FREQUENCY_PICK_FIELDS: Omit<FrequencyPick, 'kind'> = { days: [], monthDay: '', nth: '1', weekday: 'MO', every: '2', month: '1' };
/** The pick as FREQUENCY's text — a rule with no clock, one shape per choice. */
export function frequencyPickRule(pick: FrequencyPick): string {
  switch (pick.kind) {
    case 'daily': return 'FREQ=DAILY';
    case 'weekly': return pick.days.length === 0 ? 'FREQ=WEEKLY' : `FREQ=WEEKLY;BYDAY=${WEEKDAY_ORDER.filter((d) => pick.days.includes(d)).join(',')}`;
    case 'monthly_day': return `FREQ=MONTHLY;BYMONTHDAY=${pick.monthDay}`;
    case 'monthly_nth': return `FREQ=MONTHLY;BYDAY=${pick.nth}${pick.weekday}`;
    case 'every_months': return `FREQ=MONTHLY;INTERVAL=${pick.every};BYMONTHDAY=${pick.monthDay};BYSECOND=0`; case 'every_days': return `FREQ=DAILY;INTERVAL=${pick.every}`;
    case 'yearly': return `FREQ=YEARLY;BYMONTH=${pick.month};BYMONTHDAY=${pick.monthDay};BYSECOND=0`;
    default: { const none: never = pick.kind; throw new Error(`ledger: no ${headWordOf('frequency')} choice ${String(none)}`); }
  }
}
/** FREQUENCY's text read back to its pick — null for '' (nothing picked) and for a text of no shape the box writes. */
export function frequencyPickOf(text: string): FrequencyPick | null {
  if (text === '') return null;
  const parts = new Map<string, string>();
  for (const part of text.split(';')) {
    const at = part.indexOf('=');
    if (at < 1 || parts.has(part.slice(0, at))) return null;
    parts.set(part.slice(0, at), part.slice(at + 1));
  }
  const of = (key: string): string => { const value = parts.get(key); if (value === undefined) throw new Error(`ledger: ${headWordOf('frequency')}'s ${key} was read and is not there`); return value; };
  const keys = [...parts.keys()].sort().join(',');
  const freq = parts.get('FREQ');
  const pick = (over: Partial<FrequencyPick> & { readonly kind: FrequencyKind }): FrequencyPick => ({ ...FREQUENCY_PICK_FIELDS, ...over });
  if (freq === 'DAILY' && keys === 'FREQ') return pick({ kind: 'daily' }); if (freq === 'DAILY' && keys === 'FREQ,INTERVAL') return pick({ kind: 'every_days', every: of('INTERVAL') });
  if (freq === 'WEEKLY' && keys === 'FREQ') return pick({ kind: 'weekly' });
  if (freq === 'WEEKLY' && keys === 'BYDAY,FREQ') {
    // Its days read by their two letters, each once, in the week's order — this file splits no text at a comma (a place is read by stay.ts alone).
    const listed = of('BYDAY');
    if (!/^(?:MO|TU|WE|TH|FR|SA|SU)(?:,(?:MO|TU|WE|TH|FR|SA|SU))*$/.test(listed)) return null;
    return pick({ kind: 'weekly', days: WEEKDAY_ORDER.filter((d) => new RegExp(`(?:^|,)${d}(?:,|$)`).test(listed)) });
  }
  if (freq === 'MONTHLY' && keys === 'BYMONTHDAY,FREQ') return pick({ kind: 'monthly_day', monthDay: of('BYMONTHDAY') });
  if (freq === 'MONTHLY' && keys === 'BYDAY,FREQ') {
    const m = /^(-?\d+)(MO|TU|WE|TH|FR|SA|SU)$/.exec(of('BYDAY'));
    return m === null ? null : pick({ kind: 'monthly_nth', nth: m[1], weekday: m[2] as WeekDay });
  }
  if (freq === 'MONTHLY' && keys === 'BYMONTHDAY,BYSECOND,FREQ,INTERVAL' && of('BYSECOND') === '0') return pick({ kind: 'every_months', every: of('INTERVAL'), monthDay: of('BYMONTHDAY') });
  if (freq === 'YEARLY' && keys === 'BYMONTH,BYMONTHDAY,BYSECOND,FREQ' && of('BYSECOND') === '0') return pick({ kind: 'yearly', month: of('BYMONTH'), monthDay: of('BYMONTHDAY') });
  return null;
}
/**
 * TIDY-01 (Alex, 2026-11-29): A REPEATING PLAN'S OWN RULE AS FREQUENCY'S PICK — what the box opens holding on a day of the plan. Read through the
 * Expenses form's own reader (rruleHelpers.ts formOfRule): daily, weekly, monthly on the Nth and monthly on the nth weekday are its fields as the
 * pick's (frequencyFormOf's inverse); every N months, yearly and every N days — the Custom rule path — are read by the box's own reader (frequencyPickOf)
 * once the rule's clock (BYHOUR, BYMINUTE) is taken off. The pick stands only when it compiles back, at the rule's clock and on `day`, to the plan's
 * rule (frequencyRuleOf — the same parts); else null: none of the box's seven choices is the plan's rule, and it opens with nothing picked.
 */
export function frequencyPickOfRule(rule: string, day: string): FrequencyPick | null {
  const clock = clockOfRule(rule);
  if (clock === null) return null;
  const form = formOfRule(rule, day);
  const pick = (over: Partial<FrequencyPick> & { readonly kind: FrequencyKind }): FrequencyPick => ({ ...FREQUENCY_PICK_FIELDS, ...over });
  let read: FrequencyPick | null = null;
  if (form.cadence_mode === 'daily') read = pick({ kind: 'daily' });
  else if (form.cadence_mode === 'weekly') read = pick({ kind: 'weekly', days: [...form.weekly_byday] });
  else if (form.cadence_mode === 'monthly_day_of_month') read = pick({ kind: 'monthly_day', monthDay: form.monthly_day_of_month });
  else if (form.cadence_mode === 'monthly_nth_weekday') read = pick({ kind: 'monthly_nth', nth: form.monthly_nth, weekday: form.monthly_weekday });
  else if (form.cadence_mode === 'custom') read = frequencyPickOf([...ruleParts(form.custom_rrule)].filter(([key]) => key !== 'BYHOUR' && key !== 'BYMINUTE').map(([key, value]) => `${key}=${value}`).join(';'));
  if (read === null) return null;
  const back = frequencyRuleOf(frequencyPickRule(read), clockWords(clock), day);
  return back.ok && samePartSet(back.rule, rule) ? read : null;
}
export const frequencyUnreadWords = (typed: string): string => `${JSON.stringify(typed)} is no ${headWordOf('frequency')} the box writes`;
export const EVERY_MONTHS_WORDS = 'every N months takes N, a whole number from 2 to 99'; export const EVERY_DAYS_WORDS = 'every N days takes N, a whole number from 2 to 365';
export const MONTH_DAY_WORDS = 'the day of the month is a whole number from 1 to 31';
export const YEAR_MONTH_WORDS = 'the month is a whole number from 1 to 12';
/** FREQUENCY's fields, each its box's word. */
export const FREQUENCY_FIELD_WORDS = { kind: 'how often', monthDay: 'day of the month', every: 'every how many months', nth: 'which of the month', weekday: 'weekday', month: 'month', everyDays: 'every how many days' } as const;
/** The pick as the Expenses form's own fields: the four through their own modes, every N months, yearly and every N days through its custom path. */
const frequencyFormOf = (pick: FrequencyPick): Pick<RoutineForm, 'cadence_mode' | 'weekly_byday' | 'monthly_day_of_month' | 'monthly_nth' | 'monthly_weekday' | 'custom_rrule'> => {
  const none = { weekly_byday: [], monthly_day_of_month: '', monthly_nth: '', monthly_weekday: 'MO' as WeekDay, custom_rrule: '' };
  switch (pick.kind) {
    case 'daily': return { ...none, cadence_mode: 'daily' };
    case 'weekly': return { ...none, cadence_mode: 'weekly', weekly_byday: [...pick.days] };
    case 'monthly_day': return { ...none, cadence_mode: 'monthly_day_of_month', monthly_day_of_month: pick.monthDay };
    case 'monthly_nth': return { ...none, cadence_mode: 'monthly_nth_weekday', monthly_nth: pick.nth, monthly_weekday: pick.weekday };
    case 'every_months': case 'yearly': case 'every_days': return { ...none, cadence_mode: 'custom', custom_rrule: frequencyPickRule(pick) };
    default: { const never: never = pick.kind; throw new Error(`ledger: no ${headWordOf('frequency')} choice ${String(never)}`); }
  }
};
/**
 * FREQUENCY's rule — its text read back to its pick, built into the Expenses form's own RoutineForm and compiled by its own compiler at the row's
 * clock ('HH:MM'; a charge's, ALL_DAY_CLOCK) and day; or the refusal, in words: none picked, a text of no shape, N, a day or a month out of range
 * (said before the compile), else the compiler's own (ValidationError — a week with no day, a day of the month out of range).
 */
export function frequencyRuleOf(text: string, clock: string, day: string): { readonly ok: true; readonly rule: string } | { readonly ok: false; readonly words: string } {
  const typed = text.trim();
  if (typed === '') return { ok: false, words: requiredWords('frequency') };
  const pick = frequencyPickOf(typed);
  if (pick === null) return { ok: false, words: frequencyUnreadWords(typed) };
  if (pick.kind === 'every_months' && !/^(?:[2-9]|[1-9]\d)$/.test(pick.every)) return { ok: false, words: EVERY_MONTHS_WORDS }; if (pick.kind === 'every_days' && !/^(?:[2-9]|[1-9]\d|[12]\d\d|3[0-5]\d|36[0-5])$/.test(pick.every)) return { ok: false, words: EVERY_DAYS_WORDS };
  if ((pick.kind === 'every_months' || pick.kind === 'yearly') && !/^(?:[1-9]|[12]\d|3[01])$/.test(pick.monthDay)) return { ok: false, words: MONTH_DAY_WORDS };
  if (pick.kind === 'yearly' && !/^(?:[1-9]|1[0-2])$/.test(pick.month)) return { ok: false, words: YEAR_MONTH_WORDS };
  try {
    return { ok: true, rule: compileFormToRRule({ ...DEFAULT_ROUTINE_FORM, ...frequencyFormOf(pick), start_time: clock, start_date: day, byhour: '', byminute: '' }) };
  } catch (error) {
    if (error instanceof ValidationError) return { ok: false, words: error.message };
    throw error;
  }
}
/** RECURRING's pick on a one-off — "recurring" opens FREQUENCY, nothing written yet; "one-time" changes nothing. Its box offers the two alone: another is this file's error, thrown by name. */
export const recurringNextColumn = (typed: string): 'frequency' | null => {
  if (typed === RECURRING_WORDS) return 'frequency';
  if (typed === ONE_TIME_WORDS) return null;
  throw new Error(`ledger: ${headWordOf('recurring')} is one-time or recurring — not ${JSON.stringify(typed)}`);
};
/** A FREQUENCY whose name another routine holds — the routines PATCH's 409 on the name, said by the name sent (Alex's words). PLANNAME-02 (2026-12-02): the name FREQUENCY sends — the one-off's TYPE, day and time; the row's TYPE until then. */
export const planNameTakenWords = (type: string): string => `a plan named "${type}" exists — rename this row's ${headWordOf('subAccountName')} first`;
/** What FREQUENCY reaches on a one-off: the routine itself, from its day on. */
export const FREQUENCY_REACH_WORDS = 'this one-off becomes a plan that repeats from its day, with no end — "this day and every day after" ends it; its record and vendor stay on its day';
export const recurringTypedWords = (typed: string): string => `${JSON.stringify(typed)} is not one-time or recurring`;
export const FREQUENCY_ONE_TIME_WORDS = `a ${headWordOf('frequency')} is a recurring row's — set ${headWordOf('recurring')} to recurring, or leave it blank`;

// ── SHEET-02b (Alex, 2026-11-29) — A RECURRING ROW STARTS ON ONE OF ITS OWN DAYS ───────────────────────────────────
//
// A one-off made a plan keeps its first day — its record and vendor sit on it — and a recurring "+ expense" row writes its vendor and record on its
// START DATE. A rule that does not fall on that day leaves them on no day of the plan, so FREQUENCY's rule is refused by name when it does not: one pure
// check (firstRuleDay), read through the day module's own expansion (routineDay.ts routineOccurrencesOn — anchored on the plan's start, the one-off
// law's one mechanism). This file expands no schedule itself.
/** How far ahead the check looks for a rule's first day — 400 days, past the next date of any yearly rule. */
export const RULE_DAY_HORIZON = 400;
/**
 * The first day on or after `day` that a compiled rule falls on, at most RULE_DAY_HORIZON days ahead — or null when it falls on none. The plan is
 * anchored on `day` (its start_date; no end, no removed day), its occurrences are the day module's (routineDay.ts routineOccurrencesOn), and each
 * occurrence's day is read in `zone` — the row's. The rule falls on `day` when the answer is `day`. Throws what the expansion throws.
 */
export function firstRuleDay(rule: string, day: string, zone: string): string | null {
  const plan: RoutineDayInput = { timezone: zone, schedule_rrule: rule, start_date: new Date(`${day}T00:00:00.000Z`), end_date: null, removed_days: [] };
  const first = routineOccurrencesOn(plan, day, shiftDay(day, RULE_DAY_HORIZON))[0];
  return first === undefined ? null : instantToZoned(first, zone).date;
}
/**
 * SHEET-04b (Alex's yes, 2026-12-02 — "Yes, show every row"): A PLAN'S FIRST DAY — the first day it still has from its START DATE, its removed days
 * skipped, at most RULE_DAY_HORIZON days on: the day module's own expansion (routineDay.ts routineOccurrencesOn) over [start, start + RULE_DAY_HORIZON],
 * the first occurrence's day read in the plan's zone, as firstRuleDay reads one; null when it has none there — a plan whose days are all removed has no
 * row to show. The routes' one reading of a plan's first day agrees: isPlanFirstDay(plan, firstPlanDayOf(plan)) (removeDays.ts). ALL's span reaches it
 * for an open-ended plan that starts after every other row (ledgerAnswer.ts allSpanAsked). A plan with no START DATE has none to read from — thrown by name.
 */
export function firstPlanDayOf(plan: RoutineDayInput): string | null {
  if (plan.start_date === null) throw new Error(`ledger: a plan with no ${headWordOf('date')} has no first day to read — its first day is read from its ${headWordOf('date')}`);
  const start = plan.start_date.toISOString().slice(0, 10);
  const first = routineOccurrencesOn(plan, start, shiftDay(start, RULE_DAY_HORIZON))[0];
  return first === undefined ? null : instantToZoned(first, plan.timezone).date;
}
/** FREQUENCY on a one-off whose rule does not fall on the row's own day (Alex's words) — `freq` in the sheet's own FREQUENCY words (rruleHelpers.ts frequencyWords). */
export const FREQUENCY_SKIPS_DAY_WORDS = (freq: string, day: string): string => `${freq} does not fall on ${day} — this row's record and vendor sit on that day; pick a frequency that does`;
/** A recurring "+ expense" row whose START DATE is not a day of its rule (Alex's words) — with the first day it is, or, when none falls within RULE_DAY_HORIZON days, without one. */
export const RECURRING_START_WORDS = (freq: string, day: string, next: string | null): string => (next === null ? `${freq} does not fall on ${day}` : `${freq} does not fall on ${day} — start it on a day it happens: ${next}`);
/**
 * SHEET-02c (Alex, 2026-11-29): a one-off no plan's window can hold — a plan's window is shorter than a day. Its length a day or more (a START and
 * planned minutes of 1,440 or more), or, with no END TIME (a charge, or a timed row with none), an END DATE later than its day.
 */
export const dayLongOneOff = (row: LedgerSheetRow): boolean => (endOf(row) === null ? row.endDay > row.day : row.plannedMinutes !== null && row.plannedMinutes >= DAY_MINUTES);
/** FREQUENCY on such a one-off (Alex's words) — the day it ends, and its END TIME when it has one. */
export const FREQUENCY_DAY_LONG_WORDS = (endDay: string, end: string | null): string => `this row ends ${endDay}${end === null ? '' : ` ${end}`}, a day or more after it starts — a plan's window is shorter than a day; bring ${headWordOf('endDate')} and ${headWordOf('end')} inside it first`;

// ── SHEET-03 (Alex, 2026-11-29) — A BOOKING'S DAYS: COVERS FROM · COVERS TO · DAYS · DAILY COST ─────────────────────────────
//
// A booking — a stay, a flight, a rental — is a one-off whose price covers its nights: COVERS FROM to COVERS TO (operations_routines.covers_from and
// covers_to — both or neither, TO after FROM, a one-off's alone: the routines routes and the migration's CHECK). DAYS is COVERS TO less COVERS FROM (the
// sheet's own count, its nights); DAILY COST the row's BUDGET over its DAYS, half up to the cent; both worked out, "—" on a row that covers nothing.
// COVERS FROM and COVERS TO are typed on a one-off — either cell opens ONE box holding both days, its one value read and written by the pair below (as
// FrequencyBox's is, frequencyPickOf / frequencyPickRule). The Budget report places a booking's money over its days (budget/days.ts).
// RECUR-03 (Alex, 2026-12-02 — "Each row's own day"): A DAY OF A REPEATING PLAN COVERS ITS OWN DAY — what a row shows it covers is ONE rule (rowCoversOf),
// read by the four columns alone; a booking's days are as they were, and everything that reads a booking reads row.covers itself.
/** DAYS — COVERS TO less COVERS FROM, in days (its nights); null on a row that covers nothing. A BOOKING's: the four columns read rowCoversOf (RECUR-03). */
export const coversDaysOf = (row: Pick<LedgerSheetRow, 'covers'>): number | null => (row.covers === null ? null : spanDays(row.covers.from, row.covers.to) - 1);
/** RECUR-03 (Alex, 2026-12-02): what a row shows it covers — its COVERS FROM, COVERS TO and DAYS. */
export interface RowCovers {
  readonly from: string;
  readonly to: string;
  readonly days: number;
}
/**
 * RECUR-03 (Alex, 2026-12-02 — "Each row's own day"): WHAT A ROW SHOWS IT COVERS — the one rule COVERS FROM, COVERS TO, DAYS and DAILY COST read (the
 * cells' words, the sort and filter values, the CSV, the section's "—"). A booking's days as they stand: row.covers, its DAYS its nights (coversDaysOf). A
 * day of a repeating plan — row.recurring 'recurring' — its own day: COVERS FROM and COVERS TO its date, DAYS 1, so its DAILY COST is its BUDGET. Any
 * other row covers nothing. A recurring row holding covers is this rule's error, thrown by name — a repeating plan holds no booking (the routines routes
 * keep covers a one-off's, COVERS_ONE_OFF_WORDS; FREQUENCY on a covered row is refused, COVERS_REPEAT_WORDS) — never one of the two chosen. TOTAL, the
 * bookings' line, /budget, the paste and the COVERS box read row.covers itself, as they did.
 */
export function rowCoversOf(row: Pick<LedgerSheetRow, 'key' | 'day' | 'recurring' | 'covers'>): RowCovers | null {
  if (row.recurring === RECURRING_WORDS) {
    if (row.covers !== null) throw new Error(`ledger: the row ${row.key} is a day of a repeating plan and holds the booking days ${row.covers.from} → ${row.covers.to} — a repeating plan holds no booking, and neither is shown`);
    return { from: row.day, to: row.day, days: 1 };
  }
  const nights = coversDaysOf(row);
  return row.covers === null || nights === null ? null : { from: row.covers.from, to: row.covers.to, days: nights };
}
/** DAILY COST — the row's BUDGET over its DAYS, in cents, half up; null on a row that covers nothing or has no BUDGET. RECUR-03 (2026-12-02): its DAYS what it covers (rowCoversOf) — a day of a repeating plan's DAILY COST its BUDGET. */
export const dailyCostCentsOf = (row: Pick<LedgerSheetRow, 'key' | 'day' | 'recurring' | 'covers' | 'cents'>): number | null => {
  const covers = rowCoversOf(row);
  return covers === null || row.cents === null ? null : Math.floor((2 * row.cents + covers.days) / (2 * covers.days));
};
/**
 * CAL-BOOK (Alex, 2026-12-04): A BOOKING'S DAYS, EACH WITH ITS SHARE — one entry per day it covers, COVERS FROM through the day before COVERS TO
 * (its nights, coversDaysOf), each day's share of its BUDGET by the Budget's own split (budget/days.ts bookingShareCents), null cents on a row
 * with no BUDGET. Null on a row that covers nothing. It reads row.covers itself, as TOTAL does — a day of a repeating plan is no booking.
 */
export function bookingDaysOf(row: Pick<LedgerSheetRow, 'covers' | 'cents'>): { readonly day: string; readonly cents: number | null }[] | null {
  const nights = coversDaysOf(row);
  if (row.covers === null || nights === null) return null;
  const from = row.covers.from;
  const cents = row.cents;
  return Array.from({ length: nights }, (_, k) => ({ day: shiftDay(from, k), cents: cents === null ? null : bookingShareCents(cents, nights, k) }));
}
/** DAYS as its cell prints it — "—" on a row that covers nothing. RECUR-03 (2026-12-02): what it covers (rowCoversOf) — 1 on a day of a repeating plan. */
export const daysCellWords = (row: Pick<LedgerSheetRow, 'key' | 'day' | 'recurring' | 'covers'>): string => { const covers = rowCoversOf(row); return covers === null ? BLANK : String(covers.days); };
/** The COVERS box's one value — both days as one text, ISO 8601's interval form 'FROM/TO' (each 'YYYY-MM-DD', or blank); '' when both are blank. */
export const coversPickText = (pick: { readonly from: string; readonly to: string }): string => (pick.from === '' && pick.to === '' ? '' : `${pick.from}/${pick.to}`);
/** The box's value read back to its two days, each trimmed — '' is both blank; null for a text of no shape the box writes. */
export function coversPickOf(text: string): { readonly from: string; readonly to: string } | null {
  if (text === '') return { from: '', to: '' };
  const m = /^([^/]*)\/([^/]*)$/.exec(text);
  return m === null ? null : { from: m[1].trim(), to: m[2].trim() };
}
/** The box's group — both days. */
export const COVERS_BOX_WORDS = `${headWordOf('coversFrom')} and ${headWordOf('coversTo')}`;
export const coversUnreadWords = (typed: string): string => `${JSON.stringify(typed)} is no ${COVERS_BOX_WORDS} the box writes`;
/** One of the two days blank (Alex's words). */
export const COVERS_ONE_BLANK_WORDS = `type both days — ${headWordOf('coversFrom')} and ${headWordOf('coversTo')} — or neither`;
/** FREQUENCY on a covered one-off (Alex's words). */
export const COVERS_REPEAT_WORDS = 'a booking does not repeat — take its COVERS off first';
// RECUR-02 (2026-12-01): COVERS_RECURRING_WORDS stood here — SHEET-03's refusal of COVERS on a recurring "+ expense" row; a recurring row repeats within its COVERS now.
/** RECUR-02 (Alex, 2026-12-01): COVERS FROM on a recurring row that is not its START DATE. */
export const COVERS_FROM_START_WORDS = `on a recurring row ${EXPENSE_FIELD_WORDS.coversFrom} is its ${EXPENSE_FIELD_WORDS.day} — its first day`;
/** RECUR-02: an END DATE on a recurring row within its COVERS that is not COVERS TO. */
export const COVERS_END_WORDS = `on a recurring row ${EXPENSE_FIELD_WORDS.coversTo} is its last day — make ${EXPENSE_FIELD_WORDS.endDate} that day, or leave it blank`;
/** RECUR-02: a recurring row within its COVERS with no BUDGET. */
export const COVERS_BUDGET_WORDS = `on a recurring row COVERS share a ${EXPENSE_FIELD_WORDS.amount} — type their total`;
/** RECUR-02: a BUDGET that does not share to the cent over its days — with the two nearest totals that do, `low` and `high` (each day's cents rounded down and up, × its days). All in cents. */
export const COVERS_UNEVEN_WORDS = (total: number, days: number, low: number, high: number): string =>
  `${formatCents(total)} does not share evenly over ${days} days — ${formatCents(low / days)} a day is ${formatCents(low)}, ${formatCents(high / days)} a day is ${formatCents(high)}`;
/** RECUR-02: the line under "+ expense" while the row reads with a share — from expenseInput's own value, before any save. Said of a value with no share, it is this file's error, thrown by name. */
export const COVERS_SHARE_WORDS = (v: Pick<ExpenseValues, 'day' | 'until' | 'share'>): string => {
  if (v.share === null || v.until === null) throw new Error(`ledger: the row on ${v.day} reads with no share — COVERS_SHARE_WORDS is said of one that does`);
  return `${formatCents(v.share.total)} over ${v.share.days} days, ${v.day} → ${v.until} — ${formatCents(v.share.each)} a day`;
};
// RECUR-01 (2026-11-30): RECURRING_END_DATE_WORDS stood here — SHEET-03's refusal of an END DATE on a recurring row; it is the plan's last day now.

/** The plan's own cells — every plan's (EDIT-02, 2026-11-28; a one-off's alone until then). ROW-01 (2026-11-29): saved on a one-off; on a day of a repeating plan, refused. */
export const PLAN_CELLS = ['start', 'endDate', 'end', 'city', 'region', 'country', 'location', 'recurring', 'frequency', 'accountName', 'subAccountName', 'budget', 'coversFrom', 'coversTo'] as const satisfies readonly TypedColumn[]; // SHEET-03 (2026-11-29): COVERS FROM and COVERS TO — a booking's days, a one-off's own · SHEET-02 (2026-11-29) (PART 2): END DATE — a one-off's own, refused on a day of a repeating plan as the rest are; PART 3: RECURRING and FREQUENCY too · ROWPLACE-01 (2026-11-30): CITY · REGION · COUNTRY — the row's own place
/** Of those, the cells whose value sits on the plan's line — END (its minutes), CATEGORY, TYPE, BUDGET. */
export const LINE_CELLS = ['end', 'accountName', 'subAccountName', 'budget'] as const satisfies readonly TypedColumn[];
export const CHARGE_HAS_RECORD_WORDS = `a charge takes no record — clear this row's record first, then its ${headWordOf('start')}`; // SHEET-02 (2026-11-29): the box read by its head word — START TIME; '… then its START', typed, until then
export const ITEMS_CELL_NO_VENDOR_WORDS = `planned items sit with the stop's vendor — give it a ${headWordOf('vendor')} first`;
/** TYPE is two writes — the routine's name, then the line's TYPE; refused there, the name is put back, and a name not put back is said with the refusal. */
export const nameNotPutBackWords = (name: string, words: string): string => `the routine's name was not put back to "${name}" — ${words}`;
/** VENDOR new to the book: added, then set on the row — refused there, the add that stands is said with the refusal. */
export const vendorAddedNotSetWords = (name: string, words: string): string => `${name} was added to the book's vendors — not set on this row: ${words}`;
/**
 * VIA-01 (Alex, 2026-11-30): WHERE A ROW'S BOOKED VIA IS WRITTEN — its vendor row, at the vendor's own grain (every occurrence, or this one), with the
 * row's own vendor, unchanged: the plan-vendors POST, the booked via beside it (cellSaves.ts saveViaCell). With no vendor, refused by name; on a day of a
 * repeating plan whose vendor is its every-day row, the frame's error (cellOpens refuses it before any typing — it would write every day), thrown by name.
 */
export function viaCellAt(row: LedgerSheetRow, editing: LedgerEditingPlan): { readonly ok: true; readonly address: PlanVendorAddress; readonly vendorId: string } | { readonly ok: false; readonly words: string } {
  if (editing.vendor === null) return { ok: false, words: VIA_NEEDS_VENDOR_WORDS };
  if (!editing.once && editing.vendor.every) throw new Error(`ledger: ${headWordOf('bookedVia')} on a day of the plan "${editing.routineName}" would write its every-day vendor row — no such cell saves`);
  return { ok: true, address: { kind: row.address.kind, id: row.address.id, instant: editing.vendor.every ? null : row.address.instant }, vendorId: editing.vendor.id };
}
/** VIA-01: BOOKED VIA picked as the row's own vendor — refused by name, before any write (the plan-vendors POST's own refusal, said first). */
export const viaCellRefusal = (editing: LedgerEditingPlan, viaId: string): string | null => (editing.vendor !== null && editing.vendor.id === viaId ? VIA_IS_VENDOR_WORDS : null);
/** VIA-01: VENDOR picked as the row's own booked via — refused by name, before any write: the other way round. */
export const vendorCellRefusal = (editing: LedgerEditingPlan, vendorId: string): string | null => (editing.vendor !== null && editing.vendor.via !== null && editing.vendor.via.id === vendorId ? VIA_IS_VENDOR_WORDS : null);
/** The routines PATCH a plan cell sends — the route's own keys (routines/[id]/route.ts). */
export interface PlanRoutineBody {
  readonly name?: string;
  readonly role?: 'place' | 'all_day';
  readonly start_time?: string;
  readonly location_class?: string;
  /** EDIT-02 (2026-11-28): a repeating plan's START sends its END with it (the route asks for both) — until ROW-01 (2026-11-29), when no repeating plan's cell is sent; a routine with no line of its own takes its END, CATEGORY and BUDGET on itself. */
  readonly end_time?: string | null;
  /** EDIT-02 (2026-11-28): a one-off's DATE — its day moves, and its rows with it (the route's rekey). */
  readonly start_date?: string;
  /** EDIT-03 (2026-11-29): and its end, the same day — a one-off ends on the day it happens (the route's own contract: "leave end_date empty or equal to start_date"); sent alone, the start met the stored end, the old day, and was refused. SHEET-02 (2026-11-29) (PART 2): a one-off may end on a later day — its END DATE sends it alone; its DATE sends it with the span it keeps (rruleHelpers.ts oneOffEndKeepsSpan). */
  readonly end_date?: string | null;
  /** SHEET-02 (2026-11-29) (PART 3): FREQUENCY on a one-off — the routines PATCH's own compile reads its rule (cadence_mode custom, the rule compiled at the row's clock); end_date null with them: it repeats with no end. */
  readonly cadence_mode?: 'custom';
  readonly custom_rrule?: string;
  /** SHEET-03 (2026-11-29): COVERS FROM and COVERS TO on a one-off — both days, or both null (its days taken off). */
  readonly covers_from?: string | null;
  readonly covers_to?: string | null;
  /** EDIT-03 (2026-11-29): ENTITY — the book picked, by its id; sent alone (the route's book move is its own path). */
  readonly entity_id?: string;
  readonly coa_code?: string;
  readonly budget_amount?: string;
  /** ROWPLACE-01 (Alex, 2026-11-30): CITY · REGION · COUNTRY — the row's own place, one string (rowPlaceInput), or null: none. */
  readonly place?: string | null;
}
/** The line's PATCH a plan cell sends — the route's own keys (routines/steps/[stepId]/route.ts). */
export interface PlanLineBody {
  readonly activity?: string;
  readonly duration_minutes?: null;
  readonly coa_code?: string;
  readonly budget_amount?: string;
  /** ITEMS-01 (Alex, 2026-12-01): the line's own ITEMS — a text, or null: none (read by the planned-items rule before it is sent; the line PATCH reads it again). */
  readonly items?: string | null;
}
/** A vendor plan's address, as the plan-vendors route takes it: the row's own kind and id, and an instant — null for every occurrence. */
export interface PlanVendorAddress {
  readonly kind: LedgerAddress['kind'];
  readonly id: string;
  readonly instant: string | null;
}
/** What a plan cell's text writes, and through which writer. TYPE: the name first, then the line's TYPE, the name put back if that is refused. */
export type PlanCellWrite =
  | { readonly to: 'routine'; readonly routineId: string; readonly body: PlanRoutineBody }
  | { readonly to: 'minutes'; readonly lineId: string; readonly minutes: number }
  | { readonly to: 'line'; readonly lineId: string; readonly body: PlanLineBody }
  | { readonly to: 'type'; readonly routineId: string; readonly name: string; readonly lineId: string; readonly activity: string; readonly nameBack: string }
  | { readonly to: 'tag'; readonly vendorId: string; readonly tag: string }
  | { readonly to: 'items'; readonly address: PlanVendorAddress; readonly vendorId: string; readonly items: string }
  /** PLANWHY-01 (Alex, 2026-12-04): the row's why, on its vendor row at that row's own grain — the plan-vendors POST with the row's own vendor, unchanged, and the why: the one line read (readPlanWhy), or null — a blank box clears it. */
  | { readonly to: 'why'; readonly address: PlanVendorAddress; readonly vendorId: string; readonly why: string | null }
  /** SHEET-02 (2026-11-29) (PART 3): a one-off made a plan — the routines PATCH with FREQUENCY's body; a name another routine holds is said by the name sent (planNameTakenWords). PLANNAME-02 (2026-12-02): `name`, the name sent — `type`, the row's TYPE, until then. */
  | { readonly to: 'plan'; readonly routineId: string; readonly body: PlanRoutineBody; readonly name: string } | { readonly to: 'split'; readonly routineId: string; readonly day: string; readonly reach: 'day' | 'after'; readonly change: DaySplitChange | null }; // ROW-02 (2026-11-30): a day of a repeating plan split off — the cell's own write wrapped with its day and reach (the routines PATCH's split)
/** A plan cell's text, read: its write — or refused in the rule's words, before any write. */
export type PlanCellRead = { readonly ok: true; readonly write: PlanCellWrite } | { readonly ok: false; readonly words: string };
/** The one-off's name as "+ expense" and the paste give it: its TYPE, its day, its clock — none on a charge on its date. */
const oneOffNameOf = (type: string, day: string, clock: string | null): string => oneOffRoutineName({ name: type, day, time: clock ?? '', allDay: clock === null });
/**
 * A plan cell's text → its write, by the cell's column. The row's START is its clock as it stands — none on a charge.
 *   START: a clock (HH:MM, else refused in the blank row's words) — the routine's start time and the name with that clock; on a charge, with
 *   role place (ALLDAY-01's change). Cleared on a timed row — role all_day and the name of a charge, refused first when the row holds a record.
 *   END: cleared → the line's minutes cleared; else, with no START, refused (END_NEEDS_START_WORDS); a clock — the minutes from START
 *   (minutesFromTo), none refused (END_AT_START_WORDS). LOCATION: the box's choice, read by the route. CATEGORY: the account's code, read by the
 *   route against the row's book. TYPE: trimmed, its spaces one; blank or too long for the name refused in the blank row's words — then the
 *   name with the new TYPE, the line's TYPE, and the name it held. BUDGET: as typed — blank is no amount; the route reads the rest.
 *   INSTAGRAM TAG: the row's vendor's, as typed (blank clears it). ITEMS: the row's vendor plan's, at its grain — every occurrence, or this one.
 * A cell that is no plan cell, or the vendor's with none, is this file's error, thrown by name.
 *   EDIT-02 (Alex, 2026-11-28): ON A DAY OF A REPEATING PLAN — START: a clock (else refused in the blank row's words), sent with the routine's own END as
 *   it stands (the route asks for both on a routine that is no one-off; a start at its end, or no end, is the route's refusal), no name — a repeating
 *   plan's name is its own; TYPE: the line's TYPE alone; LOCATION, END, CATEGORY and BUDGET as on a one-off. ON A ROUTINE WITH NO LINE OF ITS OWN — the
 *   line's four are the routine's own fields: END its end time (START to the clock typed, read as above; cleared, none), CATEGORY its account, BUDGET
 *   its amount, TYPE its name (trimmed, its spaces one; blank refused) — each read by the route. ENTITY (EDIT-03, 2026-11-29): the book picked, sent alone —
 *   the route moves the routine there with every line and vendor row (its book move), or refuses by name; EDIT-04 (2026-11-29): with the
 *   CATEGORY picked in it beside it (entityPickOf), on a row with a CATEGORY.
 *   DATE on a one-off: a day (YYYY-MM-DD, else refused in the blank row's words) — the routine's start date, its end date keeping its span (SHEET-02 (2026-11-29):
 *   oneOffEndKeepsSpan; the same day until then — EDIT-03, 2026-11-29: a one-off ended on its day), and the one-off's name with that day; the route moves its record, vendor and links with it (its rekey) or
 *   refuses by name.
 *   END DATE on a one-off (SHEET-02 (2026-11-29)): a day (else refused in the blank row's words), the routine's end date; blank, its START DATE — a day before it the
 *   route refuses (its order rule), and the sheet says so.
 *   ROW-01 (Alex, 2026-11-29): ON A DAY OF A REPEATING PLAN NONE OF ITS OWN CELLS IS WRITTEN — START, END, LOCATION, CATEGORY, TYPE, BUDGET and ENTITY
 *   would each change every day of the plan, past and ahead; each is refused before a save (cellOpens), and handed here is this file's error, thrown by
 *   name; so is ITEMS on the plan's every-day vendor row. (EDIT-02's repeating START, sent with its END, and TYPE, the line's alone, stood until then.)
 */
export function planCellWrite(row: LedgerSheetRow, editing: LedgerEditingPlan, column: TypedColumn, typed: string): PlanCellRead {
  const charge = row.id === null && row.allDay;
  const clock = charge ? null : row.time;
  const routine = (body: PlanRoutineBody): PlanCellRead => ({ ok: true, write: { to: 'routine', routineId: editing.routineId, body } });
  const line = (lineId: string, body: PlanLineBody): PlanCellRead => ({ ok: true, write: { to: 'line', lineId, body } });
  const vendor = (): LedgerEditingVendor => {
    if (editing.vendor === null) throw new Error(`ledger: ${headWordOf(column)} is the vendor's — the row ${row.key} has none, and no such cell saves`);
    return editing.vendor;
  };
  if (!editing.once && (column === 'book' || (PLAN_CELLS as readonly TypedColumn[]).includes(column))) throw new Error(`ledger: ${headWordOf(column)} on a day of the plan "${editing.routineName}" would change every day of it — no such cell saves`);
  switch (column) {
    case 'book': { const pick = entityPickOf(typed); return routine(pick.code === null ? { entity_id: pick.entityId } : { entity_id: pick.entityId, coa_code: pick.code }); }
    case 'date': {
      if (!editing.once) throw new Error(`ledger: DATE on a day of the plan "${editing.routineName}" is how it repeats — no such cell saves`);
      const day = typed.trim();
      if (!isIsoDay(day)) return { ok: false, words: dayTypedWords(typed) };
      // SHEET-02 (2026-11-29) (Alex, 2026-11-29): its end keeps its span — the new day plus (its stored end_date − its stored start_date); `end_date: day` until then.
      return routine({ start_date: day, end_date: oneOffEndKeepsSpan(day, editing.schedule), name: oneOffNameOf(row.description, day, clock) });
    }
    case 'endDate': {
      // SHEET-02 (2026-11-29) (Alex, 2026-11-29): a one-off's END DATE — a later day it ends on; blank, its START DATE. A day before its START DATE is the route's refusal (the order rule), said.
      const day = typed.trim();
      // SHEET-02c (Alex, 2026-11-29): a timed one-off with an END TIME and a line keeps its END TIME — the new END DATE is its line's minutes, its length (lengthMinutesOf);
      // a day before its START DATE, or END TIME meeting START TIME on its own day, is refused before anything is sent. A charge, a row with no END TIME, and a one-off with no line write end_date, as before.
      const end = endOf(row);
      if (editing.lineId !== null && clock !== null && end !== null) {
        const to = day === '' ? row.day : day;
        if (!isIsoDay(to)) return { ok: false, words: dayTypedWords(typed) };
        if (to < row.day) return { ok: false, words: endDateBeforeWords(row.day, to) };
        const minutes = lengthMinutesOf(row.day, clock, to, end);
        if (minutes === 0) return { ok: false, words: END_AT_START_WORDS };
        return { ok: true, write: { to: 'minutes', lineId: editing.lineId, minutes } };
      }
      if (day === '') return routine({ end_date: row.day });
      if (!isIsoDay(day)) return { ok: false, words: dayTypedWords(typed) };
      return routine({ end_date: day });
    }
    case 'start': {
      const time = typed.trim();
      if (time === '') return row.id !== null ? { ok: false, words: CHARGE_HAS_RECORD_WORDS } : routine({ role: 'all_day', name: oneOffNameOf(row.description, row.day, null) });
      if (!TIME_RE.test(time)) return { ok: false, words: timeTypedWords(typed) };
      const name = oneOffNameOf(row.description, row.day, time);
      return routine(charge ? { role: 'place', start_time: time, name } : { start_time: time, name });
    }
    case 'end': {
      const end = typed.trim();
      if (end === '') return editing.lineId === null ? routine({ end_time: null }) : line(editing.lineId, { duration_minutes: null });
      if (clock === null) return { ok: false, words: END_NEEDS_START_WORDS };
      if (!TIME_RE.test(end)) return { ok: false, words: timeTypedWords(typed) };
      // SHEET-02c (Alex, 2026-11-29): on a one-off with a line, END TIME is read on the row's END DATE as shown — its length runs across days (lengthMinutesOf); with no line, its END is the routine's end_time, as before.
      const minutes = editing.lineId === null ? minutesFromTo(clock, end) : lengthMinutesOf(row.day, clock, row.endDay, end);
      if (minutes === 0) return { ok: false, words: END_AT_START_WORDS };
      return editing.lineId === null ? routine({ end_time: end }) : { ok: true, write: { to: 'minutes', lineId: editing.lineId, minutes } };
    }
    case 'coversFrom': case 'coversTo': {
      // SHEET-03 (Alex, 2026-11-29): a booking's days, both from the one box — both blank takes them off; one blank, a day that is no day, or COVERS TO not after
      // COVERS FROM is refused before anything is sent (the last in the route's own words); else the routines PATCH { covers_from, covers_to }.
      const pick = coversPickOf(typed.trim());
      if (pick === null) return { ok: false, words: coversUnreadWords(typed) };
      if (pick.from === '' && pick.to === '') return routine({ covers_from: null, covers_to: null });
      if (pick.from === '' || pick.to === '') return { ok: false, words: COVERS_ONE_BLANK_WORDS };
      if (!isIsoDay(pick.from)) return { ok: false, words: dayTypedWords(pick.from) };
      if (!isIsoDay(pick.to)) return { ok: false, words: dayTypedWords(pick.to) };
      if (pick.to <= pick.from) return { ok: false, words: COVERS_ORDER_WORDS };
      return routine({ covers_from: pick.from, covers_to: pick.to });
    }
    case 'city': case 'region': case 'country': {
      // ROWPLACE-01 (Alex, 2026-11-30): the row's own place — its three parts (placeParts), the typed one in its place, read by rowPlaceInput; none
      // → { place: null }. A refusal is said before any write. (EDIT-02's tripCellWrite wrote the trip covering the day until then.)
      const held = row.place;
      const parts: RowPlaceBoxes = held === null ? { city: '', region: '', country: '' } : { city: held.city, region: held.region === null ? '' : held.region, country: held.country === null ? '' : held.country };
      const read = rowPlaceInput({ ...parts, [column]: typed });
      if (read.kind === 'refused') return { ok: false, words: read.message };
      return routine({ place: read.kind === 'none' ? null : read.place });
    }
    case 'location': return routine({ location_class: typed });
    case 'accountName': return editing.lineId === null ? routine({ coa_code: typed }) : line(editing.lineId, { coa_code: typed });
    case 'subAccountName': {
      const type = typed.trim().replace(/\s+/g, ' ');
      if (type === '') return { ok: false, words: requiredWords('name') };
      if (editing.lineId === null) return routine({ name: type });
      if (type.length > ONE_OFF_NAME_MAX) return { ok: false, words: NAME_LONG_WORDS };
      return { ok: true, write: { to: 'type', routineId: editing.routineId, name: oneOffNameOf(type, row.day, clock), lineId: editing.lineId, activity: type, nameBack: editing.routineName } };
    }
    case 'budget': return editing.lineId === null ? routine({ budget_amount: typed }) : line(editing.lineId, { budget_amount: typed });
    case 'instagramTag': return { ok: true, write: { to: 'tag', vendorId: vendor().id, tag: typed } };
    case 'bookedViaTag': { const via = vendor().via; if (via === null) throw new Error(`ledger: ${headWordOf('bookedViaTag')} is the booked via's — the row ${row.key} has none, and no such cell saves`); return { ok: true, write: { to: 'tag', vendorId: via.id, tag: typed } }; } // VIA-01 (2026-11-30): the booked via's own tag, through the directory's one tag write
    case 'description': {
      // ITEMS-01 (Alex, 2026-12-01): ITEMS that are the line's — its line PATCH, read by the planned-items rule, refused before anything is sent. On a
      // day of a repeating plan they ask which days first (dayCellAsk), so one handed here is the frame's error, thrown by name.
      if (itemsOnLine(row, editing)) {
        if (!editing.once) throw new Error(`ledger: ${headWordOf('description')} on a day of the plan "${editing.routineName}" are the plan's line's — they ask which days first (dayCellAsk); no such cell saves`);
        return lineItemsWrite(editing, typed);
      }
      const v = vendor();
      if (!editing.once && v.every) throw new Error(`ledger: ${headWordOf('description')} on a day of the plan "${editing.routineName}" would write its every-day vendor row — no such cell saves`);
      return { ok: true, write: { to: 'items', address: { kind: row.address.kind, id: row.address.id, instant: v.every ? null : row.address.instant }, vendorId: v.id, items: typed } };
    }
    case 'why': {
      // PLANWHY-01 (Alex, 2026-12-04): WHY — the row's vendor row's, at that row's own grain: the address ITEMS' vendor write names, the row's own vendor unchanged, and the why read
      // by the plan-vendors route's own rule (readPlanWhy — refused before anything is sent); a blank box is null: it clears the why. On a day of a repeating plan whose vendor is
      // its every-day row the cell is refused before any typing (cellOpens) — handed here, the frame's error, thrown by name.
      const v = vendor();
      if (!editing.once && v.every) throw new Error(`ledger: ${headWordOf('why')} on a day of the plan "${editing.routineName}" would write its every-day vendor row — no such cell saves`);
      const read = readPlanWhy(typed);
      if (!read.ok) return { ok: false, words: read.message };
      if (read.said === undefined) throw new Error(`ledger: a typed ${headWordOf('why')} read as not said — readPlanWhy keeps what a text says, or clears a blank`);
      return { ok: true, write: { to: 'why', address: { kind: row.address.kind, id: row.address.id, instant: v.every ? null : row.address.instant }, vendorId: v.id, why: read.said } };
    }
    case 'recurring': throw new Error(`ledger: ${headWordOf('recurring')} writes nothing — "recurring" opens ${headWordOf('frequency')} and "one-time" changes nothing (recurringNextColumn)`);
    case 'frequency': {
      // SHEET-03 (Alex, 2026-11-29): a booking does not repeat — a covered one-off is refused before anything is sent.
      if (row.covers !== null) return { ok: false, words: COVERS_REPEAT_WORDS };
      // SHEET-02c (Alex, 2026-11-29): a plan's window is shorter than a day — a one-off a day or more long, or ending on a later day with no END TIME, is refused before anything is sent.
      if (dayLongOneOff(row)) return { ok: false, words: FREQUENCY_DAY_LONG_WORDS(row.endDay, endOf(row)) };
      // SHEET-02 (2026-11-29) (PART 3) (Alex, 2026-11-29): a one-off made a plan — FREQUENCY's rule compiled at the row's clock (a charge's, ALL_DAY_CLOCK) and its day; the
      // routines PATCH's own compile reads it (cadence_mode custom), with the row's START and its END TIME when it has them (a charge, neither: the
      // route's all-day rule), no end — it repeats until "this day and every day after" ends it — and its name: PLANNAME-02 (2026-12-02), PLANNAME-01's for a plan from its day at its clock (oneOffNameOf — TYPE · day · time, its day alone on a charge), a one-off's own since PASTE-02b; the row's TYPE until then.
      const at = charge ? clockWords(ALL_DAY_CLOCK) : clock;
      if (at === null) throw new Error(`ledger: the one-off ${row.key} is timed and holds no ${headWordOf('start')} — its ${headWordOf('frequency')} has no clock to repeat at`);
      const compiled = frequencyRuleOf(typed, at, row.day);
      if (!compiled.ok) return { ok: false, words: compiled.words };
      // SHEET-02b (Alex, 2026-11-29): its record and vendor sit on its day — a rule that does not fall on that day, read in its routine's zone, is refused before anything is sent.
      if (firstRuleDay(compiled.rule, row.day, editing.zone) !== row.day) return { ok: false, words: FREQUENCY_SKIPS_DAY_WORDS(frequencyWords(compiled.rule, row.day), row.day) };
      const end = endOf(row);
      const timed: PlanRoutineBody = charge ? {} : end === null ? { start_time: at } : { start_time: at, end_time: end };
      const name = oneOffNameOf(row.description, row.day, clock);
      return { ok: true, write: { to: 'plan', routineId: editing.routineId, body: { cadence_mode: 'custom', custom_rrule: compiled.rule, ...timed, end_date: null, name }, name } };
    }
    default: throw new Error(`ledger: ${headWordOf(column)} is no plan cell — its write is the record's or the vendor box's`);
  }
}

// ── ROWPLACE-01 (Alex, 2026-11-30): THE TRIP'S CELLS ARE GONE — CITY · REGION · COUNTRY ARE THE ROW'S OWN ──
//
// EDIT-02's trip cells stood here: a row's CITY · REGION · COUNTRY were the place of the stay covering its day, and a cell of them wrote that trip —
// every row it covered changed with it (TRIP_REACH_WORDS, NEW_TRIP_REACH_WORDS, TripCellBody, TripCellWrite, TripCellRead, tripCellWrite). They are plan
// cells now (planCellWrite: the routines PATCH { place }), asking a day of a repeating plan which days (DAY_CELLS); the sheet writes no trip.

// ── EDIT-01 (Alex, 2026-11-28): EVERY ROW'S ✕ — ASKED IN PLACE, THEN DELETED ──
//
// "still im seeing the data I added myself... no way to remove it?" A row with something to delete starts with a ✕ (its DAY cell), and the ✕
// asks first, in place, on a red line beneath the row — never a browser pop-up. By the row's entries: a row with its plan deletes its ROUTINE
// through the routines DELETE that stands (its lines, stop records, vendor plans and completions go with it, by their foreign keys; a posting
// linked in Books refuses it by name and nothing is deleted) — a one-off asks for this row, with its record and its vendor; a day of a
// repeating plan asks for the plan, every row of it. A row with no plan that holds a record deletes that record (the stops' one writer's
// clear). A row with neither has no ✕. Here: what a ✕ deletes, the question it asks, and the words.
//   ROW-01 (Alex, 2026-11-29 — "if i try to delete a single line, it deletes every single line with category linked"): the ✕ on a day of a
// repeating plan never deletes the plan — the whole plan is deleted on Expenses alone. It asks, on the red line: remove this day, or this
// day and every day after (deleteDayQuestion) — the routines PATCH's remove (removeDays.ts); a refusal said there in the route's words.
// (PART 1 answered a refusal there, REPEATING_ROW_WORDS, until PART 3.) A one-off's ✕ and a record's are as they were.
export const DELETE_ROW_WORDS = 'delete this row';
export const DELETE_WORDS = 'delete';
export const deleteOneOffQuestion = (type: string, day: string): string => `delete this row — ${type} on ${day}, with its record and its vendor?`;
export const deleteRecordQuestion = (type: string, day: string): string => `delete this record — ${type} on ${day}?`;
/** ROW-01 (2026-11-29): the ✕'s question on a day of a repeating plan, and its two answers beside keep. */
export const deleteDayQuestion = (type: string, day: string, name: string): string => `${type} on ${day} is a day of the plan "${name}" — remove this day, or this day and every day after? What those days hold — their records and their own vendors — goes with them; the days before stay.`;
export const REMOVE_DAY_WORDS = 'remove this day';
export const REMOVE_DAYS_AFTER_WORDS = 'this day and every day after';
/** What a row's ✕ deletes — its routine, or the record it holds — with the question asked first; ROW-01 (2026-11-29): or, on a day of a repeating plan, that day — or it and every day after, as answered. */
export type RowDelete =
  | { readonly kind: 'routine'; readonly routineId: string; readonly question: string }
  | { readonly kind: 'record'; readonly held: StopRecordRow; readonly question: string }
  | { readonly kind: 'day'; readonly routineId: string; readonly day: string; readonly question: string; readonly whole: string | null }; // ROW-02 (2026-11-30): on the plan's first day, every day after is the whole plan — `whole` its question, asked before the routines DELETE (null on any other day)
/** A row's ✕, by its entries: a one-off, its routine; a day of a repeating plan, that day (ROW-01 — the plan's own question, deletePlanQuestion, until then); with no plan and a held record, the record; with neither, null — no ✕. */
export function rowDeleteOf(row: LedgerSheetRow, recording: LedgerRecording, editing: LedgerEditing): RowDelete | null {
  if (editing.plan && !editing.once) return { kind: 'day', routineId: editing.routineId, day: row.day, question: deleteDayQuestion(row.description, row.day, editing.routineName), whole: isPlanFirstDayOf(editing, row.day) ? WHOLE_PLAN_QUESTION(editing.routineName, row.day) : null }; // ROW-02 (2026-11-30): and, on its first day, the whole plan's question
  if (editing.plan) return { kind: 'routine', routineId: editing.routineId, question: deleteOneOffQuestion(row.description, row.day) };
  if (recording.takes && recording.held !== null) return { kind: 'record', held: recording.held, question: deleteRecordQuestion(row.description, row.day) };
  return null;
}

// ── ROW-02 (Alex, 2026-11-29 — "there should also be the ability to delete all recurring moving forward, like how apple calendars has for
// recurring events"): A DAY OF A REPEATING PLAN — THIS DAY ONLY, OR THIS DAY AND EVERY DAY AFTER ─────────────────────────────────────────────
//
// On a day of a repeating plan START, END, LOCATION, CATEGORY, TYPE and BUDGET take a new value: the typed value is read first, as on a one-off
// (planCellWrite's own reading — its refusals said on the line, nothing asked); then the line asks, as Apple Calendar does, this day only or this
// day and every day after (CHANGE_DAY_QUESTION). This day only splits the day off as its own one-off; every day after ends the plan the day before
// and carries it on from the day as a copy — both the routines PATCH's split (splitDays.ts), the cell's own write wrapped with its day and reach.
// On the plan's first day (the first day it still has from its start, its removed days skipped — isPlanFirstDayOf, the routes' one reading:
// TIDY-01, 2026-11-29; the first its rule falls on, firstRuleDay, until then) every day after is the whole plan: the cell's own write is sent as it is, to the plan itself (Alex, 2026-11-30 — one way to write the whole
// plan, not two). RECURRING to one-time asks this day only alone; FREQUENCY asks every day after alone. END DATE, ENTITY and a TYPE that is the
// routine's own name (a plan with no line of its own) stay refused — they are the whole plan's (REPEATING_WHOLE_WORDS). It stands before the
// table class, the file's last line, so that no line the registry or a test cites moves.
export const CHANGE_DAY_QUESTION = (type: string, day: string, name: string): string => `${type} on ${day} is a day of the plan "${name}" — change this day only, or this day and every day after?`;
export const CHANGE_DAY_WORDS = 'this day only';
export const REPEATING_WHOLE_WORDS = (name: string, head: string): string => `a day of the plan "${name}" — its ${head} is the whole plan's; it is changed on Expenses`;
export const WHOLE_PLAN_QUESTION = (name: string, day: string): string => `"${name}" starts on ${day} — this day and every day after is the whole plan: delete it, with every record and vendor it holds?`;
/** The cells that change a day of a repeating plan, asking which days: START, END, CITY · REGION · COUNTRY (ROWPLACE-01, 2026-11-30), LOCATION, CATEGORY, TYPE, BUDGET. */
export const DAY_CELLS = ['start', 'end', 'city', 'region', 'country', 'location', 'accountName', 'subAccountName', 'budget'] as const satisfies readonly TypedColumn[];
/** TIDY-01 (Alex, 2026-11-29): is `day` the plan's first day — the first day it still has from its start, its removed days skipped (removeDays.ts isPlanFirstDay, the one reading the routes read too: the whole-plan refusal and the split's); with no start, no day the sheet shows is its first. planFirstDayOf until then — firstRuleDay over its start, no removed day skipped. */
export const isPlanFirstDayOf = (editing: LedgerEditingPlan, day: string): boolean => isPlanFirstDay({
  timezone: editing.zone, schedule_rrule: editing.schedule.rrule,
  start_date: editing.schedule.startDate === null ? null : new Date(`${editing.schedule.startDate}T00:00:00.000Z`),
  end_date: editing.schedule.endDate === null ? null : new Date(`${editing.schedule.endDate}T00:00:00.000Z`),
  removed_days: editing.schedule.removedDays,
}, day);
/** The split's change as the routines PATCH reads it (splitDays.ts readSplit): the routine's fields, a line's by its id, or a line's minutes — the cell's own write, its name dropped. */
export type DaySplitChange = { readonly to: 'routine'; readonly body: PlanRoutineBody } | { readonly to: 'line'; readonly lineId: string; readonly body: PlanLineBody } | { readonly to: 'minutes'; readonly lineId: string; readonly minutes: number };
/** One answer to the day's question: its reach, its words, and the write it sends. */
export interface DayAnswer {
  readonly reach: 'day' | 'after';
  readonly words: string;
  readonly write: PlanCellWrite;
}
/** What a cell on a day of a repeating plan asks — its question and its answers — or the rule's refusal, before anything is asked. */
export type DayCellAsk = { readonly ok: true; readonly question: string; readonly answers: readonly DayAnswer[] } | { readonly ok: false; readonly words: string };

/** ITEMS-01 (Alex, 2026-12-01): ITEMS typed for a row whose ITEMS are its line's → the line PATCH's body, read by the planned-items rule (planVendor.ts readPlannedItems); its refusal before anything is sent. A plan with no line of its own keeps no line ITEMS — handed here, this file's error, thrown by name. */
function lineItemsWrite(editing: LedgerEditingPlan, typed: string): PlanCellRead {
  if (editing.lineId === null) throw new Error(`ledger: ${headWordOf('description')} of the plan "${editing.routineName}" are no line's — it has no line of its own (itemsOnLine reads one)`);
  const read = readPlannedItems(typed);
  if (!read.ok) return { ok: false, words: read.message };
  return { ok: true, write: { to: 'line', lineId: editing.lineId, body: { items: read.items } } };
}
/** A one-off's write read as the split's change — its name dropped (the split names the new routine itself); TYPE's two writes the line's TYPE alone; FREQUENCY's plan its rule alone. */
function changeOf(write: PlanCellWrite): DaySplitChange {
  switch (write.to) {
    case 'routine': { const { name: _name, ...body } = write.body; void _name; return { to: 'routine', body }; }
    case 'line': return { to: 'line', lineId: write.lineId, body: write.body };
    case 'minutes': return { to: 'minutes', lineId: write.lineId, minutes: write.minutes };
    case 'type': return { to: 'line', lineId: write.lineId, body: { activity: write.activity } };
    case 'plan': {
      if (write.body.custom_rrule === undefined) throw new Error(`ledger: ${headWordOf('frequency')} wrote no rule — a plan is made from its rule`);
      return { to: 'routine', body: { cadence_mode: 'custom', custom_rrule: write.body.custom_rrule } };
    }
    default: throw new Error(`ledger: a day of a plan is changed by its own cells — not ${write.to}`);
  }
}
/** The change sent to the whole plan, on its first day: the cell's own write, to the plan's routine or its line. */
function wholeOf(editing: LedgerEditingPlan, change: DaySplitChange): PlanCellWrite {
  if (change.to === 'routine') return { to: 'routine', routineId: editing.routineId, body: change.body };
  return change.to === 'line' ? { to: 'line', lineId: change.lineId, body: change.body } : { to: 'minutes', lineId: change.lineId, minutes: change.minutes };
}

/**
 * A cell's text on a day of a repeating plan → its question and its answers, or the rule's refusal; null for a cell that does not ask (a row with no
 * plan, a one-off, or a cell outside DAY_CELLS, RECURRING and FREQUENCY). The six read the text as planCellWrite reads it on a one-off; RECURRING's
 * one-time asks this day only, with no change; FREQUENCY's rule — read as on a one-off, at the row's clock and day, refused when it does not fall on
 * the day — asks every day after alone. Each answer's write: the split, on its day and reach; every day after on the plan's first day, the cell's
 * own write to the whole plan. A RECURRING other than one-time on a repeating plan is the frame's error, thrown by name (it is recurring); so is
 * TYPE on a plan with no line of its own (its routine's name — the whole plan's, refused before any typing by cellOpens, REPEATING_WHOLE_WORDS).
 */
export function dayCellAsk(row: LedgerSheetRow, editing: LedgerEditing, column: TypedColumn, typed: string): DayCellAsk | null {
  if (!editing.plan || editing.once) return null;
  // ITEMS-01 (Alex, 2026-12-01): ITEMS THAT ARE THE LINE'S ask the day's question as TYPE does — this day only: the split with the line's { items } on its
  // day; every day after: the split from it, or, on the plan's first day, the whole plan (wholeOf — the line PATCH). The record's ITEMS stand first and ask
  // nothing: a recorded row's, and a past row's first record (itemsWritesRecord's own test, read from the row: a plan row that takes a record and is no
  // longer ahead — its WENT is NOT_RECORDED_WORDS). ITEMS kept on a vendor row, or on a plan with no line of its own, ask nothing, as before.
  const lineItems = column === 'description' && row.id === null && row.went !== NOT_RECORDED_WORDS && itemsOnLine(row, editing);
  if (!lineItems && column !== 'recurring' && column !== 'frequency' && !(DAY_CELLS as readonly TypedColumn[]).includes(column)) return null;
  if (column === 'subAccountName' && editing.lineId === null) throw new Error(`ledger: ${headWordOf('subAccountName')} on a day of the plan "${editing.routineName}" is its routine's name — the whole plan's (REPEATING_WHOLE_WORDS, refused before any typing); no such cell asks`);
  const question = CHANGE_DAY_QUESTION(row.description, row.day, editing.routineName);
  const first = isPlanFirstDayOf(editing, row.day);
  const split = (reach: 'day' | 'after', change: DaySplitChange | null): PlanCellWrite => ({ to: 'split', routineId: editing.routineId, day: row.day, reach, change });
  if (column === 'recurring') {
    if (typed !== ONE_TIME_WORDS) throw new Error(`ledger: ${headWordOf('recurring')} on a day of the plan "${editing.routineName}" — it is recurring; ${JSON.stringify(typed)} changes nothing`);
    return { ok: true, question, answers: [{ reach: 'day', words: CHANGE_DAY_WORDS, write: split('day', null) }] };
  }
  const read = lineItems ? lineItemsWrite(editing, typed) : planCellWrite(row, { ...editing, once: true }, column, typed);
  if (!read.ok) return read;
  const change = changeOf(read.write);
  const after: DayAnswer = { reach: 'after', words: REMOVE_DAYS_AFTER_WORDS, write: first ? wholeOf(editing, change) : split('after', change) };
  if (column === 'frequency') return { ok: true, question, answers: [after] };
  return { ok: true, question, answers: [{ reach: 'day', words: CHANGE_DAY_WORDS, write: split('day', change) }, after] };
}

// ── ROW-02 (Alex, 2026-11-29) (PART 3): EACH PERIOD'S TOTAL COUNTS ITS BOOKINGS' DAYS ────────────────────────────────────────────────────────────
//
// A booking's row holds its price on its START DATE — its BUDGET, unchanged (SHEET-03). TOTAL counts a booking by its days in the period instead. The
// answer carries each booking's share of the period's days (ledgerAnswer.ts): days.ts buildBookingBudgetLines over the answer's [from, to] and the
// covered routines it already holds — SHEET-03's one split, covered day k carrying ⌊P·(k+1)/D⌋ − ⌊P·k/D⌋ cents, so a day's share can sit a cent off
// DAILY COST, which rounds half up — read here by routine (bookingSharesOf). TOTAL's BUDGET is the rows shown that are not bookings plus every
// booking's share, its row shown or not; TOTAL BUDGET's title names each (totalBudgetOf; BOX-01, 2026-12-02: the line under TOTAL until then). With a filter on, TOTAL sums the rows shown, as it always
// has — a booking at its price on its own row — and the line says so. It stands before the table class, the file's last line, so that no line the
// registry or a test cites moves.
/** One booking's share of the period, by routine: its TYPE, its days in the period, its DAYS, and its cents. */
export interface LedgerBookingShare {
  readonly routineId: string;
  /** Its TYPE as its row prints it — its line's activity; with no line, its routine's name. A booking of several lines names each, joined ' + '. */
  readonly type: string;
  /** Its covered days inside the period. */
  readonly days: number;
  /** Its DAYS — COVERS TO less COVERS FROM (coversDaysOf). */
  readonly of: number;
  /** Its share of the period, whole cents — its covered days' shares inside the period, summed over its lines. */
  readonly cents: number;
}
/**
 * Each booking's share of the period, by routine, in the order the split lists its lines (the earliest day first). `lines` is buildBookingBudgetLines'
 * over the period — one per covered day and line — each read back to its routine by its occurrence key (days.ts readOccurrenceKey) and to its TYPE by
 * the plan's words, as a plan row's is (planLines.ts: the line's activity, else the routine's name — stopName); its DAYS from the routine's own covers.
 * A line that is no routine occurrence's, of a routine the loader did not read or that covers no days, or of a line its routine does not hold is the
 * caller's error, thrown by name.
 */
export function bookingSharesOf(lines: readonly BudgetLine[], routines: ReadonlyMap<string, RoutineWords>, covered: readonly Pick<RoutinePlanInput, 'id' | 'covers'>[]): readonly LedgerBookingShare[] {
  const coversOf = new Map(covered.map((r): [string, RoutinePlanInput['covers']] => [r.id, r.covers]));
  const groups = new Map<string, { readonly types: string[]; readonly days: Set<string>; readonly of: number; cents: number }>();
  for (const l of lines) {
    const read = readOccurrenceKey(l.sourceId);
    if (read === null || read.routineId === null) throw new Error(`ledger: booking line ${JSON.stringify(l.sourceId)} is no routine occurrence's key`);
    const words = routines.get(read.routineId);
    if (words === undefined) throw new Error(`ledger: booking line ${l.sourceId} names routine ${read.routineId}, which the loader did not read`);
    const of = coversDaysOf({ covers: coversOf.get(read.routineId) ?? null });
    if (of === null) throw new Error(`ledger: booking line ${l.sourceId} names "${words.name}", which covers no days`);
    let line: string | null = null;
    if (read.address.kind === 'routine_line') {
      const step = words.steps.get(read.address.id);
      if (step === undefined) throw new Error(`ledger: booking line ${l.sourceId} names line ${read.address.id}, which is not an active line of "${words.name}"`);
      line = step.activity;
    }
    const type = stopName({ line, label: words.name });
    let group = groups.get(read.routineId);
    if (group === undefined) { group = { types: [], days: new Set<string>(), of, cents: 0 }; groups.set(read.routineId, group); }
    if (!group.types.includes(type)) group.types.push(type);
    group.days.add(l.day);
    group.cents += l.cents;
  }
  return [...groups.entries()].map(([routineId, g]): LedgerBookingShare => ({ routineId, type: g.types.join(' + '), days: g.days.size, of: g.of, cents: g.cents }));
}
/** TIDY-01 (Alex, 2026-11-29): a booking row's nights all outside the period [from, to] — its covered days, COVERS FROM through the day before COVERS TO, none inside. */
export const nightsOutside = (covers: LedgerCovers, period: { readonly from: string; readonly to: string }): boolean => covers.to <= period.from || covers.from > period.to;
/** TIDY-01 (Alex, 2026-11-29): a booking whose row is shown and whose nights all fall outside the period, as the line names it (Alex's words) — its TYPE, 0 of its DAYS, nothing counted, and its nights (COVERS FROM → COVERS TO). */
export const nightlessBookingWords = (row: Pick<LedgerSheetRow, 'description' | 'covers'>): string => {
  if (row.covers === null) throw new Error(`ledger: "${row.description}" covers no days — it is no booking to name`);
  return `${row.description} 0 of ${coversDaysOf(row)} days $0.00 — its nights are ${row.covers.from} → ${row.covers.to}`;
};
/** TOTAL BUDGET's title with no filter on (Alex's words; BOX-01, 2026-12-02: the line under TOTAL until then) — each booking by its days in this period, its share as BUDGET prints a figure; then (TIDY-01) each booking row shown with no night in it (nightlessBookingWords). */
export const bookingsLineWords = (shares: readonly LedgerBookingShare[], nightless: readonly Pick<LedgerSheetRow, 'description' | 'covers'>[]): string =>
  `bookings, by their days in this period: ${[...shares.map((b) => `${b.type} ${b.days} of ${b.of} days ${budgetCellWords(b.cents)}`), ...nightless.map(nightlessBookingWords)].join(' · ')}`;
/** TOTAL BUDGET's title with a filter on (Alex's words; BOX-01, 2026-12-02: the line under TOTAL until then) — TOTAL sums the rows shown, a booking at its price on its own row. */
export const BOOKINGS_FILTERED_WORDS = 'a filter is on — a booking counts its price on its own row, where that row is shown';
/** TOTAL's BUDGET by the booking rule, whole cents (null when nothing holds a figure), and the words TOTAL BUDGET's title says (`line`; BOX-01, 2026-12-02: the line under TOTAL until then) — null when it has nothing to say. */
export interface TotalBudget {
  readonly cents: number | null;
  readonly line: string | null;
}
/**
 * TOTAL's BUDGET. With no filter on: the rows shown that are not bookings (a row whose plan covers days — row.covers, SHEET-03), summed by the TOTAL rule
 * (ledgerTotals), plus every booking's share of the period, its row shown or not; null when neither holds a figure. The line — TOTAL BUDGET's title (BOX-01, 2026-12-02: drawn under TOTAL until then) — names each booking that
 * has a share — and (TIDY-01, 2026-11-29) each booking row shown whose nights all fall outside `period`, the period read; with none, there is no line. With a filter on: ledgerTotals' BUDGET over the rows shown, as it always was — a booking at its price on its
 * own row — and, when the period holds a booking, the line says so, as TOTAL BUDGET's title. TOTAL's other figures are ledgerTotals' over the rows shown, unchanged.
 */
export function totalBudgetOf(shown: readonly LedgerSheetRow[], bookings: readonly LedgerBookingShare[], filtered: boolean, period: { readonly from: string; readonly to: string } | null): TotalBudget {
  if (filtered) return { cents: ledgerTotals(shown).budgetCents, line: bookings.length > 0 || shown.some((r) => r.covers !== null) ? BOOKINGS_FILTERED_WORDS : null };
  const counted = [ledgerTotals(shown.filter((r) => r.covers === null)).budgetCents, ...bookings.map((b) => b.cents)].filter((c): c is number => c !== null);
  // TIDY-01 (Alex, 2026-11-29): a booking row shown whose nights all fall outside the period is named too, its share nothing — the sum unchanged. The
  // rows are the period read: a booking row with no period is the caller's error, thrown by name.
  const booked = shown.filter((r) => r.covers !== null);
  if (booked.length > 0 && period === null) throw new Error('ledger: TOTAL holds a booking row and no period — the rows are the period read');
  const nightless = period === null ? [] : booked.filter((r) => r.covers !== null && nightsOutside(r.covers, period));
  return { cents: counted.length === 0 ? null : counted.reduce((sum, c) => sum + c, 0), line: bookings.length === 0 && nightless.length === 0 ? null : bookingsLineWords(bookings, nightless) };
}

// ── TIMEWIDE-01 (Alex, 2026-11-24): THE SHEET'S TABLE CLASS ──────────────────
//
// The class the time sheet hands the shared table for its <table> (ledger/LedgerSection.tsx tableClassName; the shared table sets it
// beside w-full — components/table/DataTable.tsx). min-w-[96rem] is the floor the table always had. The three variants reach the
// table's own cells from here, so the shared table's file is not edited: a head cell may wrap (a head of several words can go onto a
// second line instead of holding its column open), and every cell's side padding — head, body and the TOTAL row — is 0.375rem where
// it was 0.5rem. Each variant compiles to a class AND an element (`.… th`, `.… td`), which outranks the shared table's own
// single-class whitespace-nowrap and px-2 on those cells; a money cell keeps its own nowrap. The string is typed whole: tailwind scans
// src/lib for whole class strings (tailwind.config.ts), and a class assembled from parts is never compiled. It stands at the END of
// this file so that no line the registry or a test cites moves — and the section's file keeps its line count, so the change is dated here.
//   COALEVELS-01 (Alex, 2026-11-27): THE GRID. The same floor, and the variants now make the table a sheet: a head cell wraps, sits
// low in its row and keeps the tight side padding; a body cell (a td that carries data-ledger-cell — never the row beneath a row) is
// ONE line, tight above and below, its text in the middle; a thin line stands between every two cells, none before the first. The
// head row stays at the top of the table's box and the TOTAL row at its bottom while the rows scroll between them (the box is the
// section's — LedgerSection.tsx gives it its height), each on the row's own ground with a line drawn inside it, since a border does
// not travel with a sticky cell. A row is marked under the pointer. A pill and a chip inside a cell are drawn small enough for a
// one-line row. Four cells that hold free text — the type, the items, the vendor, the notes — are cut at a width and say
// themselves whole in their title (the section sets it). Three variants until then.
//   PLANWHY-01 (Alex, 2026-12-04 — his answer in the session: one line, cut at 16rem): FIVE cells are cut now — WHY, the fifth, after the vendor's, at
// 16rem with an ellipsis, said whole in its title as the four are; every body cell is still ONE line. Forty-six classes; forty-four until then.
//   RECWHAT-01 (Alex, 2026-12-05): SIX cells are cut now — WHAT, the sixth and the last, cut as NOTES is (14rem, an ellipsis) and said whole in its title. Forty-eight classes; forty-six until then.
//   HOST-03 (Alex, 2026-12-18): SEVEN cells are cut now — INVITE, the seventh, after WHY's and cut as WHY is (16rem, an ellipsis), said whole in its title. Fifty classes; forty-eight until then.  SHEETGROUPS-01 (Alex, 2026-12-21): THE BAND AND THE HEADS STAY PINNED, as a sheet freezes its header rows — the band over the column names (the shared table's band row, data-ledger-bands) never wraps ([&_th[data-ledger-band]]:whitespace-nowrap, over [&_th]:whitespace-normal) and stands exactly h-6 high, and the names stick right under it at top-6: ONE MEASURE, 1.5rem — the band's one line (1rem) and its padding (0.25rem above and below) — said by the last two classes, side by side; sheetgroups01.test.ts holds them equal. Fifty-three classes; fifty until then.
export const LEDGER_TABLE_CLASS = 'min-w-[96rem] [&_th]:whitespace-normal [&_th]:px-1.5 [&_th]:py-1 [&_th]:align-bottom [&_td]:px-1.5 [&_td[data-ledger-cell]]:py-0.5 [&_td[data-ledger-cell]]:align-middle [&_td[data-ledger-cell]]:whitespace-nowrap [&_th]:border-l [&_th]:border-border [&_td]:border-l [&_td]:border-border [&_th:first-child]:border-l-0 [&_td:first-child]:border-l-0 [&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10 [&_thead_th]:bg-bg-row [&_thead_th]:shadow-[inset_0_-1px_0_rgb(var(--ts-border))] [&_tfoot_th]:sticky [&_tfoot_th]:bottom-0 [&_tfoot_th]:bg-bg-row [&_tfoot_th]:py-0.5 [&_tfoot_th]:shadow-[inset_0_1px_0_rgb(var(--ts-border))] [&_tfoot_td]:sticky [&_tfoot_td]:bottom-0 [&_tfoot_td]:bg-bg-row [&_tfoot_td]:py-0.5 [&_tfoot_td]:shadow-[inset_0_1px_0_rgb(var(--ts-border))] [&_tr[data-ledger-row]:hover]:bg-bg-row [&_[data-ledger-pill]]:px-1.5 [&_[data-ledger-pill]]:py-0 [&_td[data-ledger-cell]_button]:px-1 [&_td[data-ledger-cell]_button]:py-0 [&_td[data-ledger-cell]_button]:leading-[14px] [&_td[data-ledger-cell=sub-account-name]]:max-w-[12rem] [&_td[data-ledger-cell=sub-account-name]]:truncate [&_td[data-ledger-cell=description]]:max-w-[16rem] [&_td[data-ledger-cell=description]]:truncate [&_td[data-ledger-cell=vendor]]:max-w-[11rem] [&_td[data-ledger-cell=vendor]]:truncate [&_td[data-ledger-cell=why]]:max-w-[16rem] [&_td[data-ledger-cell=why]]:truncate [&_td[data-ledger-cell=invite]]:max-w-[16rem] [&_td[data-ledger-cell=invite]]:truncate [&_td[data-ledger-cell=notes]]:max-w-[14rem] [&_td[data-ledger-cell=notes]]:truncate [&_td[data-ledger-cell=what]]:max-w-[14rem] [&_td[data-ledger-cell=what]]:truncate [&_th[data-ledger-band]]:whitespace-nowrap [&_th[data-ledger-band]]:h-6 [&_tr[data-ledger-bands]+tr_th]:top-6';

// ── SPLIT-02 (Alex, 2026-12-08): THE SPLIT BOX — ONE CHARGE SHARED ACROSS THE DAY’S ROWS ──────────────────────
//
// On the Time sheet’s link list a charge with an amount carries “split” beside “link” (ledger/LinkPicker.tsx, handed the rows by the
// sheet’s mount alone); it opens a box (ledger/SplitBox.tsx) that lists every row of the record’s day, in the sheet’s order, each with a
// tick and a share, ticked by the person alone. A tick puts the row’s ACTUAL in its share — nothing when the row has none — and the
// person types the rest; each share is saved as its own link (useLineLinks.tsx postShares), and the route checks every one (SPLIT-01).
// This block is pure: the rows the box lists, its words, and the rules a share and the totals are read by. A share is read by the
// sheet’s own amount rule (centsOf, called, never restated). It stands at the END of this file so that no line the registry or a
// test cites moves.

/** A row the split box lists: the sheet row’s key and address, its START and its TYPE · VENDOR as the sheet prints them, and its ACTUAL (in cents, and as a share box holds it). */
export interface SplitRow {
  readonly key: string;
  readonly address: LedgerAddress;
  readonly start: string;
  readonly words: string;
  readonly actualCents: number | null;
  readonly actualText: string;
}
/** Every row whose day is `day`, in the order given — the sheet’s own rows, not the rows a filter or a sort leaves shown. */
export function splitDayRows(rows: readonly LedgerSheetRow[], day: string): readonly SplitRow[] {
  return rows.filter((row) => row.day === day).map((row) => ({
    key: row.key, address: row.address, start: startCellWords(row),
    words: `${cellWordsOf(row, 'subAccountName')} · ${cellWordsOf(row, 'vendor')}`,
    actualCents: row.actualCents, actualText: csvMoney(row.actualCents),
  }));
}
/** The chip beside “link” that opens the box. */
export const SPLIT_WORDS = 'split';
/** The box’s title: the charge’s whole amount. */
export const splitTitleWords = (wholeCents: number): string => `Split ${formatCents(wholeCents)} across this day’s rows`;
/** The charge, under the title: its date, then its bank words. */
export const splitChargeWords = (date: string, description: string): string => `${date} · ${description}`;
/** A row’s ACTUAL, beside its share. */
export const splitActualWords = (cents: number | null): string => (cents === null ? 'no actual' : `actual ${formatCents(cents)}`);
/** A ticked row with its share left blank. */
export const SPLIT_SHARE_BLANK_WORDS = 'type its share';
/** A ticked row with a share of $0.00. */
export const SPLIT_SHARE_ZERO_WORDS = 'a share is more than $0.00';
/** A ticked row’s share as typed, read: blank (or spaces) → its words; then the sheet’s own amount rule, its words when it refuses; $0.00 → its words; else the cents. */
export function splitShareOf(typed: string): { readonly ok: true; readonly cents: number } | { readonly ok: false; readonly words: string } {
  if (typed.trim() === '') return { ok: false, words: SPLIT_SHARE_BLANK_WORDS };
  const read = centsOf(typed.trim());
  if (!read.ok) return { ok: false, words: read.message };
  if (read.cents === 0) return { ok: false, words: SPLIT_SHARE_ZERO_WORDS };
  return { ok: true, cents: read.cents };
}
/** A ticked row whose share does not read: the row named — its START and its words — then why. */
export const splitRowRefusalWords = (row: SplitRow, why: string): string => `${row.start} ${row.words}: ${why}`;
/** The shares against the charge: their sum, what is left (below zero when over), the state, and the line the box always shows. */
export function splitTotalsOf(wholeCents: number, shares: readonly number[]): { readonly sharedCents: number; readonly leftCents: number; readonly state: 'short' | 'exact' | 'over'; readonly words: string } {
  const sharedCents = shares.reduce((sum, cents) => sum + cents, 0);
  const leftCents = wholeCents - sharedCents;
  const state = leftCents === 0 ? 'exact' : leftCents > 0 ? 'short' : 'over';
  const rest = state === 'exact' ? 'nothing left to split' : state === 'short' ? `${formatCents(leftCents)} left to split` : `${formatCents(-leftCents)} over the charge`;
  return { sharedCents, leftCents, state, words: `Shares ${formatCents(sharedCents)} of ${formatCents(wholeCents)} · ${rest}` };
}
/** The box with nothing ticked. */
export const SPLIT_NONE_TICKED_WORDS = 'Tick the rows this charge paid for.';
export const SAVE_SPLIT_WORDS = 'Save split';
export const SAVING_SPLIT_WORDS = 'saving the shares…';
/** A save the route refused part-way: the shares before the refusal stay saved, counted, and the route’s own words. */
export const splitSavedWords = (saved: number, of: number, refusal: string): string => `Saved ${saved} of ${of} shares; the next was refused — ${refusal}`;
/** Beside a linked share’s amount in a row’s link list: the charge it is a share of. */
export const splitOfWords = (wholeCents: number): string => `· split of ${formatCents(wholeCents)}`;
/**
 * SPLIT-03 (Alex, 2026-12-08): A ROW WHOSE MATCH IS A SHARE SAYS SO. After the MATCH cell’s sum, the whole of each charge the row
 * holds a share of, in the links’ order, in the sheet’s own dollars (planDollars — the MATCH cell’s rule), joined by ", ":
 * "· split of $35", "· split of $35, $20", "· split of $35.50". null with no match, or with no share: a whole link says nothing more.
 */
export const matchSplitWords = (match: LedgerMatch | null): string | null => (match === null || match.splitOf.length === 0 || readableMatchCents(match) === null ? null : `· split of ${match.splitOf.map((cents) => planDollars(cents)).join(', ')}`); // SPLIT-04 (2026-12-09): null too when the cell has no figure (readableMatchCents) — its words followed a "—" until then
/**
 * SPLIT-04 (Alex, 2026-12-09): A CHARGE SPLIT PART-WAY COMES BACK FOR WHAT IS LEFT. The Time sheet’s link list asks the links GET for
 * the postings held by shares with something left too (shares=1): such a candidate is drawn with what is left of it and "split" alone —
 * a posting is linked whole or shared, never both (SPLIT-01) — and its box is handed the shares it holds: their rows ticked and shut,
 * each holding its share, one line under the rows for the shares on rows of other days, the totals over every share (SplitBox.tsx).
 */
/** What is left of a charge: its whole less the shares it holds. */
export const splitLeftCents = (wholeCents: number, held: readonly { readonly cents: number }[]): number => wholeCents - held.reduce((sum, h) => sum + h.cents, 0);
/** Beside a shared candidate’s amount: what is left of it to split. */
export const leftToSplitWords = (leftCents: number): string => `· ${formatCents(leftCents)} left to split`;
/** After a held share in its row of the box. */
export const SPLIT_HELD_WORDS = 'saved';
/** A held share in its row’s share box — the box’s text, as it holds an ACTUAL (csvMoney). */
export const splitHeldText = (cents: number): string => csvMoney(cents);
/** Under the box’s rows: the shares the charge holds on rows of other days — their cents summed, and how many. */
export const splitHeldElsewhereWords = (cents: number, rows: number): string => `${formatCents(cents)} already split on ${rows} row${rows === 1 ? '' : 's'} of other days`;

// ── HOST-03 (Alex, 2026-12-18): A ROW'S HOSTED EVENT — THE PICK, AND THE WRITE'S RULE ────────────────────────
//
// HOST · SPOTS · RSVP BY · INVITE open ONE box (ledger/HostBox.tsx) that holds the row's event whole. Its value is ONE text — the pick: the
// mode, SPOTS as typed, the day and the clock to answer by on the row's own clock, and the invite — as COVERS' box holds its two days in one
// text (coversPickText, coversPickOf). A save sends the whole event at once: the pick becomes the body HOST-02's route reads, and THE ONE RULE
// (hostedEvents.ts hostInput) reads that body before anything is sent. A pick of no mode on a row that holds an event is a clear, asked
// first by the frame (LedgerSection.tsx). This block is pure — no React, no request, no clock: every instant is an argument. It stands at
// the END of this file, as SPLIT-02's does.

/** The box's pick: the mode ('' — nothing hosted), SPOTS as typed, RSVP BY as 'YYYY-MM-DDTHH:MM' on the row's own clock ('' for none), and the invite as typed. */
export interface HostPick {
  readonly mode: '' | HostMode;
  readonly spots: string;
  readonly rsvpBy: string;
  readonly invite: string;
}
/** Nothing hosted: all four ''. */
export const NO_HOST_PICK: HostPick = { mode: '', spots: '', rsvpBy: '', invite: '' };
/** The pick as the box's ONE text — JSON of the four in this fixed order, so the same pick is always the same text. */
export const hostPickText = (pick: HostPick): string => JSON.stringify({ mode: pick.mode, spots: pick.spots, rsvpBy: pick.rsvpBy, invite: pick.invite });
const isPickMode = (mode: unknown): mode is '' | HostMode => mode === '' || (HOST_MODES as readonly unknown[]).includes(mode);
/**
 * The box's text read back to its pick; null for a text the box does not write — a text that is not JSON, and any text but one hostPickText
 * gives, byte for byte: the four keys in their order, each a string, the mode '' or one of the four. A null is never read as a pick: the box
 * (HostBox.tsx) and the write's rule (hostCellWrite) each throw it by name, with the text.
 */
export function hostPickOf(text: string): HostPick | null {
  let read: unknown;
  try {
    read = JSON.parse(text);
  } catch {
    return null; // not JSON — no text the box writes; the null is this function's answer for it, and each caller throws it by name
  }
  if (typeof read !== 'object' || read === null || Array.isArray(read)) return null;
  const { mode, spots, rsvpBy, invite } = read as Record<string, unknown>;
  if (!isPickMode(mode) || typeof spots !== 'string' || typeof rsvpBy !== 'string' || typeof invite !== 'string') return null;
  const pick: HostPick = { mode, spots, rsvpBy, invite };
  return hostPickText(pick) === text ? pick : null;
}
/** The mode picked in the box: '' — nothing hosted — gives NO_HOST_PICK; under Idea and under Open the one rule takes neither spots nor an rsvp_by (hostedEvents.ts noSpotsWords, noCutoffWords), so both are emptied and the invite is kept; RSVP and Apply keep all three. */
export const hostPickSet = (pick: HostPick, mode: '' | HostMode): HostPick =>
  (mode === '' ? NO_HOST_PICK : mode === 'idea' || mode === 'open' ? { mode, spots: '', rsvpBy: '', invite: pick.invite } : { mode, spots: pick.spots, rsvpBy: pick.rsvpBy, invite: pick.invite });
/** The row's event as a pick — RSVP BY from the row's own clock (rsvpByAt) as 'YYYY-MM-DDTHH:MM'; NO_HOST_PICK on a row that hosts none. */
export const hostPickOfRow = (row: Pick<LedgerSheetRow, 'host'>): HostPick =>
  (row.host === null ? NO_HOST_PICK : { mode: row.host.mode, spots: row.host.spots === null ? '' : String(row.host.spots), rsvpBy: row.host.rsvpByAt === null ? '' : `${row.host.rsvpByAt.date}T${row.host.rsvpByAt.time}`, invite: row.host.invite ?? '' });
/** A clear — asked first by the frame and never a save: the pick's mode is '' and the row holds an event. */
export const hostClears = (row: Pick<LedgerSheetRow, 'host'>, text: string): boolean => {
  const pick = hostPickOf(text);
  return pick !== null && pick.mode === '' && row.host !== null;
};

/** What HOST-02's route is sent to set an event: the row's own address, the mode, and what the host set — a key left out says none. */
export interface HostCellBody {
  readonly kind: LedgerAddress['kind'];
  readonly id: string;
  readonly instant: string;
  readonly mode: HostMode;
  readonly spots?: number;
  readonly rsvp_by?: string;
  readonly invite?: string;
}
/** The box's text, read: the body to send — or refused in the rule's words, before anything is sent. */
export type HostCellRead = { readonly ok: true; readonly body: HostCellBody } | { readonly ok: false; readonly words: string };
/** RSVP BY typed in no form its box writes. */
export const RSVP_BY_FORM_WORDS = `${headWordOf('rsvpBy')} is a day and a time`;
/** RSVP BY as its box holds it: a day, a T, a clock. */
const RSVP_BY_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/;
/**
 * THE WRITE'S RULE — the box's text → the body HOST-02's route reads, or the rule's refusal, before anything is sent. In this order:
 *   a text that is no pick, and a pick whose mode is '' (a clear — asked first, the frame's), are the caller's error, thrown by name.
 *   SPOTS: '' is none; digits alone are the number; anything else is refused in the rule's own words (hostedEvents.ts spotsWords).
 *   RSVP BY: '' is none. The SAME text the row's event opened with (hostPickOfRow) sends the held instant AS IT STANDS — a value that was not
 *   retyped is never worked out again, so its seconds and the hour a clock change repeats are kept. Any other text of the form
 *   YYYY-MM-DDTHH:MM is that day and clock in the row's own zone (lib/time.ts zonedToInstant, the plan's zone), as ISO text; any other text
 *   is refused (RSVP_BY_FORM_WORDS).
 *   INVITE: as typed; left out when blank.
 * The body is the row's own address, the mode, and each of the three that is said. Then THE ONE RULE reads it (hostedEvents.ts hostInput,
 * with the clock handed in and the row's event's own cutoff beside it — a held cutoff that has passed is kept): refused, its message is the
 * words. A stop that has started is refused here, by that rule — cellOpens reads no clock.
 */
export function hostCellWrite(row: LedgerSheetRow, editing: LedgerEditingPlan, text: string, now: Date): HostCellRead {
  const pick = hostPickOf(text);
  if (pick === null) throw new Error(`ledger: the hosted event's box on ${row.key} holds ${JSON.stringify(text)} — no text it writes`);
  if (pick.mode === '') throw new Error(`ledger: ${headWordOf('host')} is none on ${row.key} — a clear, asked first by the frame; no such cell saves`);
  let spots: number | null = null;
  if (pick.spots !== '') {
    if (!/^\d+$/.test(pick.spots)) return { ok: false, words: spotsWords(pick.spots) };
    spots = Number(pick.spots);
  }
  const held = row.host === null ? null : row.host.rsvpBy;
  let rsvpBy: string | null = null;
  if (pick.rsvpBy !== '') {
    if (held !== null && pick.rsvpBy === hostPickOfRow(row).rsvpBy) rsvpBy = held;
    else {
      const m = RSVP_BY_RE.exec(pick.rsvpBy);
      if (m === null || !isIsoDay(m[1]) || !TIME_RE.test(m[2])) return { ok: false, words: RSVP_BY_FORM_WORDS };
      rsvpBy = zonedToInstant(m[1], m[2], editing.zone).toISOString();
    }
  }
  const body: HostCellBody = {
    kind: row.address.kind, id: row.address.id, instant: row.address.instant, mode: pick.mode,
    ...(spots === null ? {} : { spots }),
    ...(rsvpBy === null ? {} : { rsvp_by: rsvpBy }),
    ...(pick.invite.trim() === '' ? {} : { invite: pick.invite }),
  };
  const read = hostInput(body, now, row.host === null ? null : { rsvpBy: held === null ? null : new Date(held) });
  return read.ok ? { ok: true, body } : { ok: false, words: read.message };
}
/** The question a clear of a row's event is asked by, on the cell's line, before anything is cleared — answered by the two chips the record's own clear has (CLEAR_RECORD_WORDS, KEEP_WORDS). */
export const CLEAR_HOST_QUESTION = "clear this row's hosted event?";
/** The box's group — the four heads (hostedEvents.ts HOST_HEADS, joined and never retyped). */
export const HOST_BOX_WORDS = HOST_HEADS.join(' · ');

// ── SHEETGROUPS-01 (Alex, 2026-12-21): THE GROUPS' LINES ─────────────────────
/** The sheet's columns where a group after the first starts — by the one rule (lib/table/bands.ts bandStartsOf) over its bands, read from its groups (ledgerColumns.ts LEDGER_BANDS). Worked out once, as the file loads: bands that did not add up to the columns would throw here, never be drawn. */
const GROUP_STARTS = bandStartsOf(LEDGER_BANDS, LEDGER_COLUMNS.length);
/** A Time sheet cell's class with its group's line (lib/table/bands.ts BAND_LINE_CLASS) when its column starts a group after the first; the class as given otherwise. The body's cells and the TOTAL row's (LedgerSection.tsx) and the blank row's (ExpenseForm.tsx) ask it; the shared table asks bandStartsOf itself, for the band and the heads. */
export const withGroupLine = (column: LedgerColumn, className: string): string => withBandLine(className, GROUP_STARTS, LEDGER_COLUMNS.indexOf(column));
