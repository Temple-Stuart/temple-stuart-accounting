/**
 * ledgerColumns — THE TIME TAB'S COLUMNS AND THEIR NAMES, IN ONE HOME (SHEETWORDS-01, 2026-12-21).
 *
 * The Time sheet's thirty-eight columns by key (LEDGER_COLUMNS), the name each is said by (LEDGER_HEAD_WORDS — the hosted
 * event's four, HOST_HEADS, spread in after Purpose), and the one way a column's name is said (headWordOf). Moved here
 * unchanged from ledger.ts and hostedEvents.ts, except the names: until SHEETWORDS-01 each head was typed in capitals
 * (DAY · START DATE · … · NOTES · WHAT) and lived in ledger.ts, with HOST_HEADS in hostedEvents.ts.
 *
 * Why a file of its own: a refusal in planVendor.ts, linkHold.ts or bookMove.ts names a column too, and ledger.ts imports
 * planVendor.ts — planVendor.ts could not read headWordOf from ledger.ts without the two importing each other. This file
 * IMPORTS NOTHING, so any file may read a column's name from it. ledger.ts and hostedEvents.ts re-export what they held,
 * so every import that worked before still works; no name is typed twice.
 */

/** The columns by key, in the head's order — LEDGER_HEAD_WORDS[i] is LEDGER_COLUMNS[i]'s name (headWordOf). The keys keep their names. */
export const LEDGER_COLUMNS = ['day', 'date', 'start', 'endDate', 'end', 'city', 'region', 'country', 'location', 'recurring', 'frequency', 'accountName', 'book', 'subAccountName', 'description', 'vendor', 'instagramTag', 'bookedVia', 'bookedViaTag', 'why', 'host', 'spots', 'rsvpBy', 'invite', 'went', 'stars', 'account', 'budget', 'coversFrom', 'coversTo', 'days', 'dailyCost', 'actual', 'variance', 'match', 'underOver', 'notes', 'what'] as const;
export type LedgerColumn = (typeof LEDGER_COLUMNS)[number];

/** The hosted event's four heads — the Time sheet draws them after Purpose (HOST-03, 2026-12-18). SHEETWORDS-01 (2026-12-21): HOST · SPOTS · RSVP BY · INVITE until then. */
export const HOST_HEADS = ['Access Type', 'Capacity', 'RSVP Deadline', 'Invitation Text'] as const;

/** The thirty-eight names, in LEDGER_COLUMNS' order, each exactly as it is said — its case and its spaces. SHEETWORDS-01 (2026-12-21): the product's names; the old capitals until then. */
export const LEDGER_HEAD_WORDS = ['Day of Week', 'Start Date', 'Start Time', 'End Date', 'End Time', 'City', 'State / Province', 'Country', 'Location Context', 'Recurrence', 'Frequency', 'Category', 'Entity', 'Subcategory', 'Item / Service', 'Vendor', 'Vendor Instagram', 'Booking Platform', 'Platform Instagram', 'Purpose', ...HOST_HEADS, 'Attendance Status', 'Rating', 'Account Code', 'Budgeted Cost', 'Coverage Start', 'Coverage End', 'Coverage Days', 'Cost per Day', 'Actual Cost', 'Variance', 'Transaction Match', 'Budget Status', 'Reflection', 'Description'] as const;

/** A column's name — the one way the app says it. */
export const headWordOf = (column: LedgerColumn): string => LEDGER_HEAD_WORDS[LEDGER_COLUMNS.indexOf(column)];
