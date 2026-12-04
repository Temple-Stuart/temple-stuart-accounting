/**
 * CAL-TWO (Alex, 2026-12-03) — THE CALENDAR'S TIME LAYER: THE TIME SHEET'S OWN ROWS.
 *
 * The calendar shows a tab only when the tab is finished — Time and Travel today. Its Time layer is not a second reading of
 * the plans (the routines window, mapOperationsRoutines — which drew routines the sheet does not list and drifted from it):
 * it is the time sheet's answer itself (GET /api/operations/ledger for the range the grid shows — its `sheet`, ledger.ts
 * LedgerSheetRow), one tile per row, as the sheet shows it:
 *   · id `time:<row.key>` — the key the sheet keys its rows by; source ROUTINES_SOURCE, so the palette, the legend, the chain
 *     and the day view read the tile as they read a routine tile;
 *   · title its TYPE (row.description); startDate its day;
 *   · START the row's clock, none on an all-day plan row (startOf's own test — an all-day tile); END endOf's, the sheet's;
 *     endDate the row's END DATE when it is a later day, on a timed tile;
 *   · budgetAmount its BUDGET (row.cents / 100), absent when the row names none; CAL-BOOK (2026-12-04): a booking's days (bookedDays) and its BUDGET on each (budgetByDay), by the time sheet's own split (ledger.ts bookingDaysOf) — neither on a row that covers nothing;
 *   · its account — the book's letter, the four digits (the row's own levels, segments) and the chart's name: 'account', or
 *     'missing' when the chart has no name; no account → 'none';
 *   · location its CITY, REGION and COUNTRY as the sheet's cells word them, joined; none with no place;
 *   · isRecurring when its RECURRING is the recurring word.
 * Reuse, never restate: every word and clock is the sheet's own function's — no clock arithmetic here, no retyped words.
 */
import type { CalendarEvent } from '@/components/shared/CalendarGrid';
import { ROUTINES_SOURCE } from '@/lib/hub/mapOperationsRoutines';
import type { TileAccount, TileAccountState } from '@/lib/hub/tileAccount';
import { BLANK } from '@/lib/budget/format';
import { RECURRING_WORDS, bookingDaysOf, cityWords, countryWords, endOf, regionWords, startOf, type LedgerSheetRow } from '@/lib/operations/ledger';
import { ROLE_SHORT_WORDS } from '@/lib/operations/stopRole';

/** The id a Time tile carries: the sheet's own key for the row. It holds no routine instant, so the panel offers it no link. */
export const timeTileId = (row: Pick<LedgerSheetRow, 'key'>): string => `time:${row.key}`;

/** The one line said above the grid when the time sheet's rows could not be read — never an empty week passed off as a quiet one. */
export const timeRowsFailedWords = (words: string): string => `Time rows could not be read — ${words}`;

/** A row's account as a tile carries it. The row's levels hold the letter and the code its COA cell is drawn from; a row with an account and no levels is the sheet's error, thrown. */
function accountOfRow(row: LedgerSheetRow): { readonly account: TileAccount | null; readonly accountState: TileAccountState } {
  if (row.coa === null) return { account: null, accountState: 'none' };
  if (row.segments === null) throw new Error(`mapTimeRows: row ${row.key} names its account ${row.coa.account} without its levels — the sheet sets the two together`);
  // An unlettered book's letter is '' on a tile (tileAccount.ts accountCodeWords draws its code alone).
  const account: TileAccount = { book: row.segments.entity === null ? '' : row.segments.entity, code: row.segments.category, name: row.coa.name };
  return { account, accountState: row.coa.name === null ? 'missing' : 'account' };
}

/** One row of the time sheet → its tile on the calendar. */
export function timeTileOf(row: LedgerSheetRow): CalendarEvent {
  const start = startOf(row);
  const startTime = start === ROLE_SHORT_WORDS.all_day ? null : start;
  const endTime = startTime === null ? null : endOf(row);
  const { account, accountState } = accountOfRow(row);
  const booked = bookingDaysOf(row);
  return {
    id: timeTileId(row),
    source: ROUTINES_SOURCE,
    title: row.description,
    startDate: row.day,
    ...(startTime !== null && row.endDay > row.day ? { endDate: row.endDay } : {}),
    ...(startTime === null ? {} : { startTime }),
    ...(endTime === null ? {} : { endTime }),
    ...(row.cents === null ? {} : { budgetAmount: row.cents / 100 }),
    ...(booked === null ? {} : { bookedDays: booked.map((d) => d.day) }),
    ...(booked === null || row.cents === null ? {} : { budgetByDay: budgetByDayOf(row.key, booked) }),
    account,
    accountState,
    location: row.place === null ? null : [cityWords(row), regionWords(row), countryWords(row)].filter((w) => w !== BLANK).join(', '),
    isRecurring: row.recurring === RECURRING_WORDS,
  };
}

/**
 * CAL-BOOK (2026-12-04): a booking's BUDGET on its days, in dollars — each day's share as bookingDaysOf placed it. A day with no share on a row that
 * names a BUDGET is thrown, by name: bookingDaysOf gives every day of such a row its share.
 */
function budgetByDayOf(key: string, days: readonly { readonly day: string; readonly cents: number | null }[]): Record<string, number> {
  return Object.fromEntries(days.map(({ day, cents }) => {
    if (cents === null) throw new Error(`mapTimeRows: row ${key} names a BUDGET and its booked day ${day} carries no share — bookingDaysOf gives every day of such a row one`);
    return [day, cents / 100];
  }));
}

/** The time sheet's answer (`sheet`) → the calendar's Time layer: one tile per row, in the sheet's order. */
export function mapTimeRows(sheet: readonly LedgerSheetRow[]): CalendarEvent[] {
  return sheet.map(timeTileOf);
}
