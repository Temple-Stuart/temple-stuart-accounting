/**
 * WorkLogTable — WORKLOG-01b (Alex, 2026-12-22): TASKS IS THE WORK LOG, ONE TABLE IN THE TIME TAB'S STYLE.
 *
 * "Work log": Start Date · End Date · Task Name · Claude Idea Input · Claude Idea Output Prompt · CC Output · GitHub Commits ·
 * Status — newest work first, as GET /api/worklog answers it. It is the shared table (src/components/table/DataTable.tsx),
 * dressed as the Time sheet is (src/lib/operations/ledger.ts LEDGER_TABLE_CLASS: its attributes data-worklog-, no 96rem
 * floor, none of Time's own cell rules): filters and sort on every column, a CSV of the cells' words, no band, no TOTAL row.
 * A long text cell is one line, cut with an ellipsis, its whole line in the title.
 *
 *   · "+ task" (the Time sheet's "+ expense" chip and its pressed look) opens THE BLANK ROW at the top, in the Time sheet's
 *     tint: Start Date, End Date and GitHub Commits —, filled when saved; Task Name a box; the three text columns each a
 *     one-line textarea (a paste keeps its line breaks); Status a select of the nine, Asked first; beneath it "save the
 *     task" and "cancel".
 *   · A click on a saved row's text cell opens, under the row, that column's name, its texts whole (GET
 *     /api/worklog/[key]) and a box to paste more, with "save" and "cancel"; a second click closes it.
 *   · Status, on a typed row, is a select — a pick writes at once (PATCH /api/worklog/[key]); on a hooked-up row, words.
 * Every refusal is shown in its row in the house's red words, by the field it names; a failed read says so in words, never
 * an empty table. Days are the viewer's own (the time zone read in the browser, as the Time sheet's blank row reads it).
 * The words are src/lib/worklog/worklogWords.ts; the rules are the routes' (src/lib/worklog/worklog.ts — its types alone
 * are read here). React state only: nothing stored in the browser.
 */

'use client';

import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import DataTable, { cellClass as cell, chipClass as chip } from '@/components/table/DataTable';
import type { TableColumn } from '@/lib/table/columns';
import { filterRows, noFilters, type TableFilters } from '@/lib/table/filters';
import { numberKey, sortRows, textKey, type TableSort } from '@/lib/table/sort';
import { BLANK } from '@/lib/table/words';
import type { FirstLine, WorkLogRow, WorkLogTexts } from '@/lib/worklog/worklog';
import {
  ADD_TASK_WORDS, CANCEL_WORDS, EMPTY_LOG_WORDS, FIRST_STATUS, NO_TEXT_WORDS, READING_WORDS, SAVE_TASK_WORDS, SAVE_WORDS, SAVING_WORDS, TEXTS_READING_WORDS,
  TEXTS_UNREADABLE_WORDS, TEXT_COLUMNS, UNREADABLE_WORDS, WORKLOG_COLUMNS, WORKLOG_TITLE, WORK_STATUSES, WORK_STATUS_WORDS, WRITE_FAILED_WORDS,
  columnWords, commitsCellWords, dayWords, instantWords, isTextColumn, lengthWords, statusWords, type TextColumn, type WorkLogColumnKey, type WorkStatus,
} from '@/lib/worklog/worklogWords';

/** The Time sheet's table class (ledger.ts LEDGER_TABLE_CLASS), its attributes data-worklog-, without its 96rem floor and its own cells' rules; the four text cells cut as Time cuts. Typed whole, so the styles are built. */
export const WORKLOG_TABLE_CLASS = '[&_th]:whitespace-normal [&_th]:px-1.5 [&_th]:py-1 [&_th]:align-bottom [&_td]:px-1.5 [&_td[data-worklog-cell]]:py-0.5 [&_td[data-worklog-cell]]:align-middle [&_td[data-worklog-cell]]:whitespace-nowrap [&_th]:border-l [&_th]:border-border [&_td]:border-l [&_td]:border-border [&_th:first-child]:border-l-0 [&_td:first-child]:border-l-0 [&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10 [&_thead_th]:bg-bg-row [&_thead_th]:shadow-[inset_0_-1px_0_rgb(var(--ts-border))] [&_tfoot_th]:sticky [&_tfoot_th]:bottom-0 [&_tfoot_th]:bg-bg-row [&_tfoot_th]:py-0.5 [&_tfoot_th]:shadow-[inset_0_1px_0_rgb(var(--ts-border))] [&_tfoot_td]:sticky [&_tfoot_td]:bottom-0 [&_tfoot_td]:bg-bg-row [&_tfoot_td]:py-0.5 [&_tfoot_td]:shadow-[inset_0_1px_0_rgb(var(--ts-border))] [&_tr[data-worklog-row]:hover]:bg-bg-row [&_[data-worklog-pill]]:px-1.5 [&_[data-worklog-pill]]:py-0 [&_td[data-worklog-cell]_button]:px-1 [&_td[data-worklog-cell]_button]:py-0 [&_td[data-worklog-cell]_button]:leading-[14px] [&_td[data-worklog-cell=name]]:max-w-[16rem] [&_td[data-worklog-cell=name]]:truncate [&_td[data-worklog-cell=input]]:max-w-[16rem] [&_td[data-worklog-cell=input]]:truncate [&_td[data-worklog-cell=prompt]]:max-w-[16rem] [&_td[data-worklog-cell=prompt]]:truncate [&_td[data-worklog-cell=output]]:max-w-[16rem] [&_td[data-worklog-cell=output]]:truncate [&_th[data-worklog-band]]:whitespace-nowrap [&_th[data-worklog-band]]:h-6 [&_tr[data-worklog-bands]+tr_th]:top-6';

/** The Time sheet's "+ expense" chip while its row is open (ExpenseForm.tsx :60) — pressed: outlined in the brand's ink. Typed whole. */
const chipOn = 'px-2 py-0.5 border border-brand-purple text-brand-purple font-semibold rounded text-xs';
/** The Time sheet's blank row's tint (ExpenseForm.tsx :65), both its rows. */
export const ROW_TINT = 'bg-amber-50';
/** A box in a cell (ColumnBox.tsx :33): it takes the cell's width. */
const box = 'w-full min-w-[3.5rem] px-1 py-0.5 border border-border rounded text-xs bg-white';
/** A blank cell, faint (LedgerSection.tsx :217). */
const BLANK_CLASS = 'text-text-faint';

/** The work log as read: still reading, read, or not readable — said in words, never taken as empty. */
export type LogRead = { readonly kind: 'reading' } | { readonly kind: 'read'; readonly rows: readonly WorkLogRow[] } | { readonly kind: 'failed'; readonly words: string | null };
/** An opened cell's texts as read. */
export type TextsRead = { readonly kind: 'reading' } | { readonly kind: 'read'; readonly texts: WorkLogTexts } | { readonly kind: 'failed'; readonly words: string | null };
/** A refusal in its words, and the field it names when it names one. */
export interface Refused {
  readonly field: string | undefined;
  readonly words: string;
}
/** The blank row's boxes. */
export interface BlankRow {
  readonly name: string;
  readonly input: string;
  readonly prompt: string;
  readonly output: string;
  readonly status: WorkStatus;
}
export const EMPTY_BLANK: BlankRow = { name: '', input: '', prompt: '', output: '', status: FIRST_STATUS };
/** The cell opened under a saved row. */
export interface OpenedCell {
  readonly key: string;
  readonly column: TextColumn;
}

/** A first line as a cell prints it: an ellipsis where the server cut it. */
const lineWords = (l: FirstLine): string => (l.cut ? `${l.line}…` : l.line);
/** A text column's cell: every ask's first line joined ' · '; the prompt's and the output's first text's first line; — when none. */
export function textCellWords(row: WorkLogRow, column: TextColumn): string {
  const lines = row.texts[column];
  if (lines.length === 0) return BLANK;
  return column === 'input' ? lines.map(lineWords).join(' · ') : lineWords(lines[0]);
}

/** A row as the table draws it: the row, the viewer's zone it was read in, and its two days in that zone. */
export interface LogLine {
  readonly row: WorkLogRow;
  readonly zone: string;
  readonly startDay: string;
  readonly endDay: string;
}
export const linesOf = (rows: readonly WorkLogRow[], zone: string): LogLine[] => rows.map((row) => ({ row, zone, startDay: dayWords(row.firstAt, zone), endDay: dayWords(row.lastAt, zone) }));

const csvOf = (words: string): string => (words === BLANK ? '' : words);
const textColumn = (column: TextColumn): TableColumn<LogLine, WorkLogColumnKey> => ({
  key: column, label: columnWords(column), kind: 'text',
  words: (l) => textCellWords(l.row, column), text: (l) => (l.row.texts[column].length === 0 ? null : textCellWords(l.row, column)),
  sortKey: (l) => textKey(l.row.texts[column].length === 0 ? null : textCellWords(l.row, column)), csv: (l) => csvOf(textCellWords(l.row, column)),
});
/** The eight columns, in order — the words each cell prints; the CSV each cell's words, '' for a blank. */
export const WORKLOG_TABLE_COLUMNS: readonly TableColumn<LogLine, WorkLogColumnKey>[] = [
  { key: 'start', label: columnWords('start'), kind: 'value', words: (l) => l.startDay, sortKey: (l) => numberKey(Date.parse(l.row.firstAt)), csv: (l) => l.startDay },
  { key: 'end', label: columnWords('end'), kind: 'value', words: (l) => l.endDay, sortKey: (l) => numberKey(Date.parse(l.row.lastAt)), csv: (l) => l.endDay },
  { key: 'name', label: columnWords('name'), kind: 'text', words: (l) => l.row.title, text: (l) => l.row.title, sortKey: (l) => textKey(l.row.title), csv: (l) => l.row.title },
  textColumn('input'),
  textColumn('prompt'),
  textColumn('output'),
  { key: 'commits', label: columnWords('commits'), kind: 'value', words: (l) => commitsCellWords(l.row.prs, l.row.commits), sortKey: (l) => (l.row.prs.length === 0 && l.row.commits === 0 ? null : numberKey(l.row.commits)), csv: (l) => csvOf(commitsCellWords(l.row.prs, l.row.commits)) },
  { key: 'status', label: columnWords('status'), kind: 'value', words: (l) => statusWords(l.row.status), sortKey: (l) => numberKey(WORK_STATUSES.indexOf(l.row.status)), csv: (l) => statusWords(l.row.status) },
];
export const NO_WORKLOG_FILTERS: TableFilters = noFilters(WORKLOG_TABLE_COLUMNS);

export interface WorkLogViewProps {
  readonly read: LogRead;
  /** The viewer's time zone — null until the browser is read; the rows wait for it. */
  readonly zone: string | null;
  readonly filters: TableFilters;
  readonly onFilters: (next: TableFilters) => void;
  readonly sort: TableSort<WorkLogColumnKey> | null;
  readonly onSort: (next: TableSort<WorkLogColumnKey> | null) => void;
  readonly openFilter: WorkLogColumnKey | null;
  readonly onOpenFilter: (column: WorkLogColumnKey | null) => void;
  /** The blank row, while "+ task" is open. */
  readonly adding: boolean;
  readonly onToggleAdding: () => void;
  readonly blank: BlankRow;
  readonly onBlank: (next: BlankRow) => void;
  readonly blankRefused: Refused | null;
  readonly blankSaving: boolean;
  readonly onSaveBlank: () => void;
  readonly onCancelBlank: () => void;
  /** The cell opened under a saved row, its texts as read, the box to paste more. */
  readonly opened: OpenedCell | null;
  readonly onOpenCell: (cell: OpenedCell) => void;
  readonly texts: TextsRead | null;
  readonly draft: string;
  readonly onDraft: (next: string) => void;
  readonly draftRefused: Refused | null;
  readonly draftSaving: boolean;
  readonly onSaveDraft: () => void;
  readonly onCloseCell: () => void;
  /** A typed row's status pick, while it is written; a row's refusal, by its key. */
  readonly picks: ReadonlyMap<string, WorkStatus>;
  readonly rowRefused: ReadonlyMap<string, Refused>;
  readonly onPickStatus: (key: string, status: WorkStatus) => void;
}

/** The nine statuses as options, in order. */
const statusOptions = (): ReactNode => WORK_STATUSES.map((s) => <option key={s} value={s}>{WORK_STATUS_WORDS[s]}</option>);

/** THE WORK LOG, drawn from its state — every read and write is the caller's. */
export function WorkLogView(props: WorkLogViewProps) {
  const { read, zone, adding, blank, opened, texts, picks, rowRefused } = props;
  // The rows are drawn once both are in: the log read, and the viewer's zone its days are told in. Until then no row is loaded.
  const loaded = read.kind === 'read' && zone !== null;
  const lines = useMemo(() => (read.kind === 'read' && zone !== null ? linesOf(read.rows, zone) : []), [read, zone]);
  const shown = sortRows(filterRows(lines, props.filters, WORKLOG_TABLE_COLUMNS), props.sort, WORKLOG_TABLE_COLUMNS);
  const csv = loaded && shown.length > 0 ? { name: 'work-log.csv' } : null;

  /** A blank-row cell: a box under every column typed, — under the three filled when saved. */
  const blankCellOf = (key: WorkLogColumnKey): ReactNode => {
    if (key === 'name') return <input type="text" className={box} value={blank.name} onChange={(e) => props.onBlank({ ...blank, name: e.target.value })} aria-label={columnWords('name')} data-worklog-box="name" />;
    if (isTextColumn(key)) return <textarea rows={1} className={box} value={blank[key]} onChange={(e) => props.onBlank({ ...blank, [key]: e.target.value })} aria-label={columnWords(key)} data-worklog-box={key} />;
    if (key === 'status') return <select className={box} value={blank.status} onChange={(e) => props.onBlank({ ...blank, status: e.target.value as WorkStatus })} aria-label={columnWords('status')} data-worklog-box="status">{statusOptions()}</select>;
    return <span className={BLANK_CLASS}>{BLANK}</span>;
  };

  const first = adding ? (
    <>
      <tr className={`border-t border-border ${ROW_TINT}`} data-worklog-blank-row>
        {WORKLOG_COLUMNS.map((c) => <td key={c.key} className={`${cell} align-middle`} data-worklog-blank-cell={c.key}>{blankCellOf(c.key)}</td>)}
      </tr>
      <tr className={`border-t border-border ${ROW_TINT}`} data-worklog-blank-said>
        <td colSpan={WORKLOG_COLUMNS.length} className={cell}>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button type="button" className={chip} disabled={props.blankSaving} aria-busy={props.blankSaving} onClick={props.onSaveBlank} data-worklog-blank-save>{SAVE_TASK_WORDS}</button>
            <button type="button" className={chip} disabled={props.blankSaving} onClick={props.onCancelBlank} data-worklog-blank-cancel>{CANCEL_WORDS}</button>
            {props.blankSaving && <span className="text-text-muted" data-worklog-blank-saving>{SAVING_WORDS}</span>}
            {props.blankRefused !== null && <span className="text-brand-red" data-worklog-blank-refused data-worklog-refused-field={props.blankRefused.field}>{props.blankRefused.words}</span>}
          </div>
        </td>
      </tr>
    </>
  ) : undefined;

  /** The cell opened under a row: the column's name, its texts whole with their instants (in the zone the row was read in), and a box to paste more. */
  const openedRow = (cellOpened: OpenedCell, zoneOfRow: string): ReactNode => (
    <tr className="border-t border-border" data-worklog-opened={cellOpened.column} data-worklog-opened-key={cellOpened.key}>
      <td colSpan={WORKLOG_COLUMNS.length} className={`${cell} whitespace-normal`}>
        <div className="space-y-1.5 text-xs max-w-[64rem]">
          <div className="font-semibold text-text-primary" data-worklog-opened-head>{columnWords(cellOpened.column)}</div>
          {texts === null || texts.kind === 'reading' ? <p className="text-text-muted" data-worklog-opened-reading>{TEXTS_READING_WORDS}</p>
            : texts.kind === 'failed' ? <p className="text-brand-red" data-worklog-opened-unreadable>{texts.words === null ? TEXTS_UNREADABLE_WORDS : `${TEXTS_UNREADABLE_WORDS} ${texts.words}`}</p>
              : texts.texts.texts[cellOpened.column].length === 0 ? <p className="text-text-faint" data-worklog-opened-none>{NO_TEXT_WORDS}</p>
                : texts.texts.texts[cellOpened.column].map((t, i) => (
                  <div key={i} className="border-l-2 border-border pl-2" data-worklog-opened-text>
                    <div className="text-text-faint tabular-nums" data-worklog-opened-at>{instantWords(t.at, zoneOfRow)} · {lengthWords(Array.from(t.text).length)}</div>
                    <div className="whitespace-pre-wrap break-words text-text-primary">{t.text}</div>
                  </div>
                ))}
          <textarea rows={3} className={box} value={props.draft} onChange={(e) => props.onDraft(e.target.value)} aria-label={columnWords(cellOpened.column)} data-worklog-opened-box />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={chip} disabled={props.draftSaving} aria-busy={props.draftSaving} onClick={props.onSaveDraft} data-worklog-opened-save>{SAVE_WORDS}</button>
            <button type="button" className={chip} disabled={props.draftSaving} onClick={props.onCloseCell} data-worklog-opened-cancel>{CANCEL_WORDS}</button>
            {props.draftSaving && <span className="text-text-muted" data-worklog-opened-saving>{SAVING_WORDS}</span>}
            {props.draftRefused !== null && <span className="text-brand-red" data-worklog-opened-refused data-worklog-refused-field={props.draftRefused.field}>{props.draftRefused.words}</span>}
          </div>
        </div>
      </td>
    </tr>
  );

  const renderRow = (line: LogLine) => {
    const { row } = line;
    const isOpen = (column: TextColumn): boolean => opened !== null && opened.key === row.key && opened.column === column;
    const textCell = (column: TextColumn): ReactNode => {
      const words = textCellWords(row, column);
      return (
        <td key={column} className={`${cell} cursor-pointer ${words === BLANK ? BLANK_CLASS : 'text-text-muted'}`} data-worklog-cell={column} data-worklog-cell-open={isOpen(column) ? '' : undefined} title={words === BLANK ? undefined : words} onClick={() => props.onOpenCell({ key: row.key, column })}>{words}</td>
      );
    };
    const pick = picks.get(row.key);
    const refused = rowRefused.get(row.key);
    const commits = commitsCellWords(row.prs, row.commits);
    return (
      <Fragment key={row.key}>
        <tr className="border-t border-border" data-worklog-row={row.key} data-worklog-hooked-up={row.hookedUp ? '' : undefined}>
          <td className={`${cell} tabular-nums`} data-worklog-cell="start">{line.startDay}</td>
          <td className={`${cell} tabular-nums`} data-worklog-cell="end">{line.endDay}</td>
          <td className={`${cell} font-semibold text-text-primary`} data-worklog-cell="name" title={row.title}>{row.title}</td>
          {TEXT_COLUMNS.map(textCell)}
          <td className={`${cell} ${commits === BLANK ? BLANK_CLASS : 'tabular-nums'}`} data-worklog-cell="commits">{commits}</td>
          <td className={cell} data-worklog-cell="status">
            {row.hookedUp
              ? <span data-worklog-status-words>{statusWords(row.status)}</span>
              : <select className={box} value={pick === undefined ? row.status : pick} disabled={pick !== undefined} onChange={(e) => props.onPickStatus(row.key, e.target.value as WorkStatus)} aria-label={columnWords('status')} data-worklog-status-pick>{statusOptions()}</select>}
            {refused !== undefined && <span className="block text-brand-red whitespace-normal" data-worklog-row-refused data-worklog-refused-field={refused.field}>{refused.words}</span>}
          </td>
        </tr>
        {opened !== null && opened.key === row.key && openedRow(opened, line.zone)}
      </Fragment>
    );
  };

  return (
    <div className="space-y-2" data-worklog>
      <DataTable
        name="worklog"
        columns={WORKLOG_TABLE_COLUMNS}
        rows={lines}
        shown={shown}
        loaded={loaded}
        tableClassName={WORKLOG_TABLE_CLASS}
        filters={props.filters}
        onFilters={props.onFilters}
        noFilters={NO_WORKLOG_FILTERS}
        sort={props.sort}
        onSort={props.onSort}
        openFilter={props.openFilter}
        onOpenFilter={props.onOpenFilter}
        csv={csv}
        first={first}
        controls={(
          <>
            <h2 className="text-sm font-bold text-brand-purple" data-worklog-title>{WORKLOG_TITLE}</h2>
            <button type="button" className={adding ? chipOn : chip} onClick={props.onToggleAdding} aria-pressed={adding} data-worklog-add>{ADD_TASK_WORDS}</button>
          </>
        )}
        renderRow={renderRow}
        foot={null}
      >
        {(read.kind === 'reading' || (read.kind === 'read' && zone === null)) && <p className="text-xs text-text-muted" data-worklog-reading>{READING_WORDS}</p>}
        {read.kind === 'failed' && <p className="text-xs text-brand-red" data-worklog-unreadable>{read.words === null ? UNREADABLE_WORDS : `${UNREADABLE_WORDS} ${read.words}`}</p>}
        {loaded && lines.length === 0 && <p className="text-xs text-text-muted" data-worklog-empty>{EMPTY_LOG_WORDS}</p>}
      </DataTable>
    </div>
  );
}

/** What a route answered: yes with its body; refused in its words (and the field they name); or no answer in words at all. */
type Answered = { readonly kind: 'yes'; readonly body: unknown } | { readonly kind: 'refused'; readonly words: string; readonly field: string | undefined } | { readonly kind: 'unanswered' };

async function askRoute(url: string, init: RequestInit): Promise<Answered> {
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(url, { cache: 'no-store', ...init });
    body = await response.json();
  } catch {
    return { kind: 'unanswered' };
  }
  if (response.ok) return { kind: 'yes', body };
  const said = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  return typeof said.error === 'string' ? { kind: 'refused', words: said.error, field: typeof said.field === 'string' ? said.field : undefined } : { kind: 'unanswered' };
}

const json = (value: unknown): RequestInit => ({ headers: { 'content-type': 'application/json' }, body: JSON.stringify(value) });
const taskUrl = (key: string): string => `/api/worklog/${encodeURIComponent(key)}`;
/** A write that was not answered in words, said so. */
const refusedOf = (a: Exclude<Answered, { kind: 'yes' }>): Refused => (a.kind === 'refused' ? { field: a.field, words: a.words } : { field: undefined, words: WRITE_FAILED_WORDS });
const without = <V,>(map: ReadonlyMap<string, V>, key: string): ReadonlyMap<string, V> => {
  const next = new Map(map);
  next.delete(key);
  return next;
};

/** The work log on /tasks: its reads and its writes, drawn by WorkLogView. */
export default function WorkLogTable() {
  const [zone, setZone] = useState<string | null>(null);
  const [read, setRead] = useState<LogRead>({ kind: 'reading' });
  const [writes, setWrites] = useState(0);
  const [filters, setFilters] = useState<TableFilters>(NO_WORKLOG_FILTERS);
  const [sort, setSort] = useState<TableSort<WorkLogColumnKey> | null>(null);
  const [openFilter, setOpenFilter] = useState<WorkLogColumnKey | null>(null);
  const [adding, setAdding] = useState(false);
  const [blank, setBlank] = useState<BlankRow>(EMPTY_BLANK);
  const [blankRefused, setBlankRefused] = useState<Refused | null>(null);
  const [blankSaving, setBlankSaving] = useState(false);
  const [opened, setOpened] = useState<OpenedCell | null>(null);
  const [texts, setTexts] = useState<TextsRead | null>(null);
  const [textsWrites, setTextsWrites] = useState(0);
  const [draft, setDraft] = useState('');
  const [draftRefused, setDraftRefused] = useState<Refused | null>(null);
  const [draftSaving, setDraftSaving] = useState(false);
  const [picks, setPicks] = useState<ReadonlyMap<string, WorkStatus>>(() => new Map());
  const [rowRefused, setRowRefused] = useState<ReadonlyMap<string, Refused>>(() => new Map());

  // The viewer's own time zone, read in the browser (as the Time sheet's blank row reads it, ExpenseForm.tsx :94).
  useEffect(() => setZone(Intl.DateTimeFormat().resolvedOptions().timeZone), []);

  // The log, read on mount and after every write; the rows read stay drawn while the next read runs.
  useEffect(() => {
    let live = true;
    void askRoute('/api/worklog', { method: 'GET' }).then((a) => {
      if (!live) return;
      if (a.kind === 'yes' && typeof a.body === 'object' && a.body !== null && Array.isArray((a.body as { rows?: unknown }).rows)) setRead({ kind: 'read', rows: (a.body as { rows: WorkLogRow[] }).rows });
      else setRead({ kind: 'failed', words: a.kind === 'refused' ? a.words : null });
      setPicks(new Map());
    });
    return () => { live = false; };
  }, [writes]);

  // The opened cell's texts, read when it opens and after a text is kept.
  useEffect(() => {
    if (opened === null) return;
    let live = true;
    setTexts({ kind: 'reading' });
    void askRoute(taskUrl(opened.key), { method: 'GET' }).then((a) => {
      if (!live) return;
      if (a.kind === 'yes' && typeof a.body === 'object' && a.body !== null) setTexts({ kind: 'read', texts: a.body as WorkLogTexts });
      else setTexts({ kind: 'failed', words: a.kind === 'refused' ? a.words : null });
    });
    return () => { live = false; };
  }, [opened, textsWrites]);

  const closeBlank = useCallback(() => {
    setAdding(false);
    setBlank(EMPTY_BLANK);
    setBlankRefused(null);
  }, []);

  const saveBlank = async () => {
    setBlankSaving(true);
    setBlankRefused(null);
    // A box left empty is no text; every other box is sent as typed — a blank one is refused by its column's name.
    const given = Object.fromEntries(TEXT_COLUMNS.filter((c) => blank[c] !== '').map((c) => [c, blank[c]]));
    const a = await askRoute('/api/worklog', { method: 'POST', ...json({ name: blank.name, ...given, status: blank.status }) });
    setBlankSaving(false);
    if (a.kind !== 'yes') {
      setBlankRefused(refusedOf(a));
      return;
    }
    closeBlank();
    setWrites((n) => n + 1);
  };

  const openCell = (next: OpenedCell) => {
    setDraft('');
    setDraftRefused(null);
    setOpened((now) => (now !== null && now.key === next.key && now.column === next.column ? null : next));
  };

  const closeCell = () => {
    setOpened(null);
    setDraft('');
    setDraftRefused(null);
  };

  const saveDraft = async () => {
    if (opened === null) return;
    setDraftSaving(true);
    setDraftRefused(null);
    const a = await askRoute(`${taskUrl(opened.key)}/texts`, { method: 'POST', ...json({ column: opened.column, text: draft }) });
    setDraftSaving(false);
    if (a.kind !== 'yes') {
      setDraftRefused(refusedOf(a));
      return;
    }
    setDraft('');
    setTextsWrites((n) => n + 1);
    setWrites((n) => n + 1);
  };

  const pickStatus = async (key: string, status: WorkStatus) => {
    setPicks((m) => new Map(m).set(key, status));
    setRowRefused((m) => without(m, key));
    const a = await askRoute(taskUrl(key), { method: 'PATCH', ...json({ status }) });
    if (a.kind === 'yes') {
      setWrites((n) => n + 1);
      return;
    }
    setPicks((m) => without(m, key));
    setRowRefused((m) => new Map(m).set(key, refusedOf(a)));
  };

  return (
    <WorkLogView
      read={read}
      zone={zone}
      filters={filters}
      onFilters={setFilters}
      sort={sort}
      onSort={setSort}
      openFilter={openFilter}
      onOpenFilter={setOpenFilter}
      adding={adding}
      onToggleAdding={() => (adding ? closeBlank() : setAdding(true))}
      blank={blank}
      onBlank={setBlank}
      blankRefused={blankRefused}
      blankSaving={blankSaving}
      onSaveBlank={() => void saveBlank()}
      onCancelBlank={closeBlank}
      opened={opened}
      onOpenCell={openCell}
      texts={texts}
      draft={draft}
      onDraft={setDraft}
      draftRefused={draftRefused}
      draftSaving={draftSaving}
      onSaveDraft={() => void saveDraft()}
      onCloseCell={closeCell}
      picks={picks}
      rowRefused={rowRefused}
      onPickStatus={(key, status) => void pickStatus(key, status)}
    />
  );
}
