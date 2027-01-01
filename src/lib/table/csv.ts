/**
 * IDIOM-01 (Alex, 2026-10-24) — THE CSV, PURE. Lifted from the task ledger's
 * rules (src/lib/operations/ledger.ts, LEDGER-02, Alex, 2026-10-19: "the rows
 * shown, for a spreadsheet"), the bytes unchanged: the head words, then one line
 * per row in the table's order, each field the column's own csv reader (the fact
 * bare — '' for a blank, never 0 or "—"; money as csvMoney); RFC 4180 with
 * minimal quoting; every line ends CRLF, the last one too; UTF-8 with no BOM
 * (the screen writes it as a Blob of this string, which the browser encodes as
 * UTF-8 and prefixes with nothing). The ledger's ledgerCsv is tableCsv over its
 * spec (LEDGER_TABLE). Pure: no React, no DOM, no Blob.
 *
 * DASH-09 (2027-01-02) — WORDS STAY WORDS. The bytes are unchanged no more for one kind of field: one that opens with
 * a sign a spreadsheet works a formula from. It is written after an apostrophe, so that the spreadsheet keeps it as the
 * words it is (csvText, below). An amount below nothing and a tag alone open with such a sign too, and are written bare
 * as they were. Every table's file goes through csvText, so the rule holds for each of them, and for /home's statements.
 */
import type { TableColumn } from './columns';

/** A money field: dollars with two decimals from the integer cents, an ASCII minus, no symbol, no grouping — "10.00", "8.98", "-1.02"; null is the empty field. */
export const csvMoney = (cents: number | null): string => {
  if (cents === null) return '';
  const abs = Math.abs(cents);
  return `${cents < 0 ? '-' : ''}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
};
/** RFC 4180, minimal quoting: a field holding a comma, a quote, a CR or an LF is wrapped in quotes with its quotes doubled; any other field is written bare. */
export const csvField = (text: string): string => (/[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);

/** DASH-09 (2027-01-02): what a spreadsheet works a formula from, when a field opens with it: =, +, -, @, a tab or a carriage return. */
const OPENS_A_FORMULA = /^[=+\-@\t\r]/;
/** DASH-09 (2027-01-02): the two that open with such a sign and are no formula: an amount below nothing, with its currency's three letters or none, and a tag alone. */
const WRITTEN_BARE = /^(?:-\d+(?:\.\d+)?(?: [A-Z]{3})?|@[A-Za-z0-9._]+)$/;
/** DASH-09 (2027-01-02): a field as the words it is — after an apostrophe when a spreadsheet would work it as a formula, and as it stands otherwise. */
const asWords = (text: string): string => (OPENS_A_FORMULA.test(text) && !WRITTEN_BARE.test(text) ? `'${text}` : text);

/** The head words, then each line's fields, every field quoted by the one rule; every line ends CRLF, the last one too. DASH-09 (2027-01-02): each field kept as words first (asWords). */
export function csvText(heads: readonly string[], rows: readonly (readonly string[])[]): string {
  const lineOf = (fields: readonly string[]): string => fields.map((text) => csvField(asWords(text))).join(',');
  const lines = [lineOf(heads)];
  for (const fields of rows) lines.push(lineOf(fields));
  return `${lines.join('\r\n')}\r\n`;
}

/** The rows given, as a CSV of the spec: the labels as the head line, then each row's csv fields in the columns' order. */
export function tableCsv<Row, Key extends string>(columns: readonly TableColumn<Row, Key>[], rows: readonly Row[]): string {
  return csvText(columns.map((c) => c.label), rows.map((row) => columns.map((c) => c.csv(row))));
}
