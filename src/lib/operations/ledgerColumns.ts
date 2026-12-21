/**
 * ledgerColumns — THE TIME TAB'S COLUMNS AND THEIR NAMES, IN ONE HOME (SHEETWORDS-01, 2026-12-21).
 *
 * The Time sheet's thirty-eight columns by key (LEDGER_COLUMNS), the name each is said by (LEDGER_HEAD_WORDS — the hosted
 * event's four, HOST_HEADS, among them), and the one way a column's name is said (headWordOf). Moved here unchanged from
 * ledger.ts and hostedEvents.ts, except the names: until SHEETWORDS-01 each head was typed in capitals
 * (DAY · START DATE · … · NOTES · WHAT) and lived in ledger.ts, with HOST_HEADS in hostedEvents.ts.
 *
 * Why a file of its own: a refusal in planVendor.ts, linkHold.ts or bookMove.ts names a column too, and ledger.ts imports
 * planVendor.ts — planVendor.ts could not read headWordOf from ledger.ts without the two importing each other. This file
 * IMPORTS NOTHING, so any file may read a column's name from it. ledger.ts and hostedEvents.ts re-export what they held,
 * so every import that worked before still works; no name is typed twice.
 *
 * SHEETGROUPS-01 (Alex, 2026-12-21) — THE SEVEN GROUPS. One list, LEDGER_GROUPS, says the groups in order, each
 * with its name and its columns in order, each column with its key and its name. LEDGER_COLUMNS, LEDGER_HEAD_WORDS, HOST_HEADS
 * and the sheet's bands (LEDGER_BANDS) are read from it, so the order and the names are said once. Until then LEDGER_COLUMNS
 * and LEDGER_HEAD_WORDS were two typed lists in the old order, by key: day · date · start · endDate · end · city · region ·
 * country · location · recurring · frequency · accountName · book · subAccountName · description · vendor · instagramTag ·
 * bookedVia · bookedViaTag · why · host · spots · rsvpBy · invite · went · stars · account · budget · coversFrom · coversTo ·
 * days · dailyCost · actual · variance · match · underOver · notes · what — and HOST_HEADS a third list, of four names.
 */

/** SHEETGROUPS-01 (2026-12-21): THE SEVEN GROUPS, IN ORDER — each its name, then its columns in order, each its key and its name. The keys keep their names. */
export const LEDGER_GROUPS = [
  { name: 'Schedule (When?)', columns: [{ key: 'day', name: 'Day of Week' }, { key: 'date', name: 'Start Date' }, { key: 'start', name: 'Start Time' }, { key: 'endDate', name: 'End Date' }, { key: 'end', name: 'End Time' }, { key: 'recurring', name: 'Recurrence' }, { key: 'frequency', name: 'Frequency' }] },
  { name: 'Geography (Where?)', columns: [{ key: 'country', name: 'Country' }, { key: 'region', name: 'State / Province' }, { key: 'city', name: 'City' }, { key: 'location', name: 'Location Context' }] },
  { name: 'Classification (What kind?)', columns: [{ key: 'book', name: 'Entity' }, { key: 'accountName', name: 'Category' }, { key: 'subAccountName', name: 'Subcategory' }, { key: 'description', name: 'Item / Service' }] },
  { name: 'Commercial (From whom?)', columns: [{ key: 'vendor', name: 'Vendor' }, { key: 'instagramTag', name: 'Vendor Instagram' }, { key: 'bookedVia', name: 'Booking Platform' }, { key: 'bookedViaTag', name: 'Platform Instagram' }] },
  { name: 'Participation (Who?)', columns: [{ key: 'host', name: 'Access Type' }, { key: 'spots', name: 'Capacity' }, { key: 'rsvpBy', name: 'RSVP Deadline' }, { key: 'invite', name: 'Invitation Text' }, { key: 'went', name: 'Attendance Status' }] },
  { name: 'Financials (How much?)', columns: [{ key: 'account', name: 'Account Code' }, { key: 'budget', name: 'Budgeted Cost' }, { key: 'coversFrom', name: 'Coverage Start' }, { key: 'coversTo', name: 'Coverage End' }, { key: 'days', name: 'Coverage Days' }, { key: 'dailyCost', name: 'Cost per Day' }, { key: 'actual', name: 'Actual Cost' }, { key: 'variance', name: 'Variance' }, { key: 'match', name: 'Transaction Match' }, { key: 'underOver', name: 'Budget Status' }] },
  { name: 'Experience (What? Why? How?)', columns: [{ key: 'what', name: 'Description' }, { key: 'why', name: 'Purpose' }, { key: 'notes', name: 'Reflection' }, { key: 'stars', name: 'Rating' }] },
] as const;

/** A column of a group — its key and its name. */
type GroupColumn = (typeof LEDGER_GROUPS)[number]['columns'][number];
export type LedgerColumn = GroupColumn['key'];
/** Every group's columns, the groups in order — what the two lists below are read from. */
const GROUP_COLUMNS: readonly GroupColumn[] = LEDGER_GROUPS.flatMap((group): readonly GroupColumn[] => group.columns);

/** The columns by key, in the groups' order — LEDGER_HEAD_WORDS[i] is LEDGER_COLUMNS[i]'s name (headWordOf). SHEETGROUPS-01 (2026-12-21): read from LEDGER_GROUPS; a typed list in the old order until then. */
export const LEDGER_COLUMNS: readonly LedgerColumn[] = GROUP_COLUMNS.map((column) => column.key);

/** The thirty-eight names, in LEDGER_COLUMNS' order, each exactly as it is said — its case and its spaces. SHEETWORDS-01 (2026-12-21): the product's names; the old capitals until then. SHEETGROUPS-01 (2026-12-21): read from LEDGER_GROUPS; a typed list until then. */
export const LEDGER_HEAD_WORDS: readonly string[] = GROUP_COLUMNS.map((column) => column.name);

/** A column's name — the one way the app says it. */
export const headWordOf = (column: LedgerColumn): string => LEDGER_HEAD_WORDS[LEDGER_COLUMNS.indexOf(column)];

/** The hosted event's four heads, in the order the sheet draws them (HOST-03, 2026-12-18). SHEETWORDS-01 (2026-12-21): HOST · SPOTS · RSVP BY · INVITE until then. SHEETGROUPS-01 (2026-12-21): each read by headWordOf, never typed — the four names were a typed list until then. */
export const HOST_HEADS: readonly string[] = (['host', 'spots', 'rsvpBy', 'invite'] as const).map((column) => headWordOf(column));

/** SHEETGROUPS-01 (2026-12-21): the sheet's bands — each group's name over its columns, in order (the shared table's `bands`: a band's words, and how many columns it spans). */
export const LEDGER_BANDS: readonly { readonly words: string; readonly span: number }[] = LEDGER_GROUPS.map((group) => ({ words: group.name, span: group.columns.length }));
