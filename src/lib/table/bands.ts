/**
 * SHEETGROUPS-01 (Alex, 2026-12-21) — A TABLE'S BANDS: GROUPS OF COLUMNS, EACH NAMED OVER ITS OWN.
 *
 * A band is a group's words and how many columns it spans, the bands in the columns' order. The shared table
 * (components/table/DataTable.tsx) draws them as one row above its heads when a caller gives them — only the
 * Time sheet does (ledgerColumns.ts LEDGER_BANDS, read from its seven groups). Where a band after the first
 * starts, its first column carries a line on its left — in the band's row, the heads, and every row the caller
 * draws; bandStartsOf is the one rule that says which columns those are.
 *
 * Pure: no React, no fetch, no clock.
 */

/** One band — a group's words, and how many columns it spans. */
export interface TableBand {
  readonly words: string;
  readonly span: number;
}

/**
 * The line where a band starts — 2px, in the table's own line colour. Important, so that it is drawn over a table
 * class's own line between cells (the Time sheet's [&_td]:border-l is a 1px line, and a selector that names the
 * table outweighs a bare class). Typed whole, so Tailwind compiles it.
 */
export const BAND_LINE_CLASS = '!border-l-2 !border-l-border';

/**
 * The columns, by index, where a band after the first starts — the columns that carry the band's line. Read from the
 * bands' spans; spans that do not add up to the table's columns throw, so a band is never drawn wrong.
 */
export const bandStartsOf = (bands: readonly TableBand[], columns: number): ReadonlySet<number> => {
  const spanned = bands.reduce((sum, band) => sum + band.span, 0);
  if (spanned !== columns) throw new Error(`bands span ${spanned} columns, and the table has ${columns}`);
  const starts = new Set<number>();
  let at = 0;
  for (const band of bands) {
    if (at > 0) starts.add(at);
    at += band.span;
  }
  return starts;
};

/** A cell's class with the band's line when its column starts a band after the first; the class as it is given otherwise. */
export const withBandLine = (className: string, starts: ReadonlySet<number>, column: number): string => (starts.has(column) ? `${className} ${BAND_LINE_CLASS}` : className);
