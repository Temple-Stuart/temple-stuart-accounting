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
 *   · WORKLOG-01c (Alex, 2026-12-22): "connect GitHub", after "+ task", opens THE PANEL first above the table: "Connect
 *     GitHub" and its steps, numbered 1 to 6 — the account's own address (src/lib/worklog/githubAddress.ts over the origin read in
 *     the browser, never typed; not drawn, its copy off, until it is read) and "application/json" in a mono, tinted box; the
 *     secret as thirty-two dots until "show"; "copy" for each, a refusal said in red — then a rule, whether GitHub has reached
 *     the address, and "new secret", which asks first. Pressing it reads the hookup and makes it when none stood (POST
 *     /api/worklog/github); the secret is read only by "show" and "copy" (POST /api/worklog/github/secret), made anew by PUT.
 *     The panel reads none of the hookup's rules but that leaf: src/lib/worklog/github.ts reaches node:crypto, which the
 *     browser's bundle cannot read (Alex's ruling, 2026-12-22). Closed, it forgets the secret.
 *   · WORKLOG-01e (Alex, 2026-12-24): "load the past", after "connect GitHub", opens its own panel under GitHub's
 *     (src/components/worklog/HistoryPanel.tsx): one git command to run, and the box for the file it makes. A file chosen is sent at
 *     once to be checked (POST /api/worklog/history?step=check, which saves nothing) and the panel says what it holds and what of it is
 *     new; "load it" sends the same file to be loaded (?step=load), and after it the log is read again, whatever it answered. A file
 *     over the cap is refused here, before it is sent. The file and what is said of it are ONE piece of state: an answer is kept only
 *     while the file it answers is still the one chosen, and the panel closed forgets both. The words and the two answers' readers are
 *     src/lib/worklog/historyWords.ts; the rules, src/lib/worklog/history.ts, reach node:crypto and are not read here.
 * Every refusal is shown in its row in the house's red words, by the field it names; a failed read says so in words, never
 * an empty table. Days are the viewer's own (the time zone read in the browser, as the Time sheet's blank row reads it).
 * The words are src/lib/worklog/worklogWords.ts; the rules are the routes' (src/lib/worklog/worklog.ts — its types alone
 * are read here). React state only: nothing stored in the browser.
 */

'use client';

import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import DataTable, { cellClass as cell, chipClass as chip } from '@/components/table/DataTable';
import { HistoryPanel, type HistoryPanelProps, type PastSaid } from '@/components/worklog/HistoryPanel';
import type { TableColumn } from '@/lib/table/columns';
import { filterRows, noFilters, type TableFilters } from '@/lib/table/filters';
import { numberKey, sortRows, textKey, type TableSort } from '@/lib/table/sort';
import { BLANK } from '@/lib/table/words';
import type { FirstLine, WorkLogRow, WorkLogTexts } from '@/lib/worklog/worklog';
import { githubAddressOf } from '@/lib/worklog/githubAddress';
import { FILE_TOO_LARGE_WORDS, HISTORY_COMMAND, HISTORY_MAX_BYTES, LOAD_PAST_WORDS, historyCheckOf, historyLoadedOf, type HistoryStep } from '@/lib/worklog/historyWords';
import {
  ADD_TASK_WORDS, CANCEL_WORDS, EMPTY_LOG_WORDS, FIRST_STATUS, NO_TEXT_WORDS, READING_WORDS, SAVE_TASK_WORDS, SAVE_WORDS, SAVING_WORDS, TEXTS_READING_WORDS,
  TEXTS_UNREADABLE_WORDS, TEXT_COLUMNS, UNREADABLE_WORDS, WORKLOG_COLUMNS, WORKLOG_TITLE, WORK_STATUSES, WORK_STATUS_WORDS, WRITE_FAILED_WORDS,
  columnWords, commitsCellWords, dayWords, instantWords, isTextColumn, lengthWords, statusWords, type TextColumn, type WorkLogColumnKey, type WorkStatus,
  CONNECT_GITHUB_TITLE, CONNECT_GITHUB_WORDS, CONTENT_TYPE_WORDS, COPIED_WORDS, COPY_WORDS, GITHUB_OPEN_WORDS, HIDE_WORDS, HOOKUP_FAILED_WORDS, HOOKUP_READING_WORDS,
  JSON_TYPE_WORDS, KEEP_SECRET_WORDS, LEAVE_ACTIVE_WORDS, MAKE_NEW_SECRET_WORDS, NEW_SECRET_FAILED_WORDS, NEW_SECRET_QUESTION_WORDS, NEW_SECRET_WORDS, NOTHING_RECEIVED_WORDS,
  NOT_COPIED_WORDS, PAYLOAD_URL_WORDS, PICK_EVENTS_WORDS, SECRET_DOTS, SECRET_FAILED_WORDS, SECRET_READING_WORDS, SECRET_WORDS, SHOW_WORDS, WHICH_EVENTS_WORDS, receivingWords,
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
  /** WORKLOG-01c (Alex, 2026-12-22): "connect GitHub" — its panel, while it is pressed. */
  readonly connecting: boolean;
  readonly onToggleConnecting: () => void;
  readonly github: GitHubPanelProps;
  /** WORKLOG-01e (Alex, 2026-12-24): "load the past" — its panel, while it is pressed. */
  readonly loadingPast: boolean;
  readonly onToggleLoadingPast: () => void;
  readonly past: HistoryPanelProps;
}

/** The nine statuses as options, in order. */
const statusOptions = (): ReactNode => WORK_STATUSES.map((s) => <option key={s} value={s}>{WORK_STATUS_WORDS[s]}</option>);

// ─── connect GitHub — WORKLOG-01c (Alex, 2026-12-22) ─────────────────────────

/** The account's GitHub hookup as POST /api/worklog/github answers it: its key; the repository GitHub bound and its last delivery — both, or neither yet. Never its secret. */
export type Hookup =
  | { readonly key: string; readonly repo: null; readonly lastDeliveryAt: null }
  | { readonly key: string; readonly repo: string; readonly lastDeliveryAt: string };
/** The hookup in an answer, or null for an answer not of its shape — read as unreadable, never guessed at. */
export function hookupOf(body: unknown): Hookup | null {
  const hook = typeof body === 'object' && body !== null ? (body as { hook?: unknown }).hook : undefined;
  if (typeof hook !== 'object' || hook === null) return null;
  const { key, repo, lastDeliveryAt } = hook as Record<string, unknown>;
  if (typeof key !== 'string' || key === '') return null;
  if (repo === null && lastDeliveryAt === null) return { key, repo: null, lastDeliveryAt: null };
  if (typeof repo === 'string' && typeof lastDeliveryAt === 'string') return { key, repo, lastDeliveryAt };
  return null;
}
/** The hookup as read: reading (made when none stood), read, or not readable — said in words. */
export type HookupRead = { readonly kind: 'reading' } | { readonly kind: 'read'; readonly hookup: Hookup } | { readonly kind: 'failed'; readonly words: string | null };
/** The secret in the panel: dots; being read (to show it, or to copy it unseen); shown; or not readable — said in words, the dots kept. */
export type SecretRead = { readonly kind: 'dots' } | { readonly kind: 'reading' } | { readonly kind: 'shown'; readonly secret: string } | { readonly kind: 'failed'; readonly words: string | null };
/** The last copy asked of the browser — the address or the secret — and whether the browser took it. */
export type CopyDone = { readonly what: 'address' | 'secret'; readonly copied: boolean } | null;

export interface GitHubPanelProps {
  readonly hookup: HookupRead;
  /** The site's own origin, read in the browser — null until it is: the address is not drawn and its copy is off. */
  readonly origin: string | null;
  readonly secret: SecretRead;
  readonly onShow: () => void;
  readonly onHide: () => void;
  readonly copy: CopyDone;
  readonly onCopyAddress: (address: string) => void;
  readonly onCopySecret: () => void;
  /** "new secret": its question open, its PUT being written, a refusal in its words. */
  readonly asking: boolean;
  readonly onAsk: () => void;
  readonly onKeep: () => void;
  readonly onRenew: () => void;
  readonly renewing: boolean;
  readonly renewRefused: Refused | null;
}

/** The mono, tinted box the address, its content type and the secret stand in. */
const MONO_BOX = 'font-mono text-[11px] text-text-primary bg-bg-row border border-border rounded px-1.5 py-0.5 break-all';
/** A line's own name, as GitHub's form prints it. */
const LINE_NAME = 'font-semibold text-text-primary';

/** THE PANEL under "connect GitHub", drawn from its props — every read and write is the caller's. The zone tells the last delivery's instant; the panel waits for it as the rows do. */
export function GitHubPanel(props: GitHubPanelProps & { readonly zone: string | null }) {
  const { hookup, origin, zone, secret, copy } = props;
  const copiedOf = (what: 'address' | 'secret'): boolean => copy !== null && copy.what === what && copy.copied;
  const refusedOf = (what: 'address' | 'secret'): ReactNode => copy !== null && copy.what === what && !copy.copied && <span className="text-brand-red" data-worklog-github-not-copied={what}>{NOT_COPIED_WORDS}</span>;
  const body = (shown: Hookup, zoneShown: string): ReactNode => {
    const address = origin === null ? null : githubAddressOf(origin, shown.key);
    return (
      <>
        <ol className="list-decimal space-y-1.5 pl-5" data-worklog-github-lines>
          <li data-worklog-github-line="open">{GITHUB_OPEN_WORDS}</li>
          <li data-worklog-github-line="address">
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <span className={LINE_NAME}>{PAYLOAD_URL_WORDS}</span>
              {address !== null && <code className={MONO_BOX} data-worklog-github-address>{address}</code>}
              <button type="button" className={chip} disabled={address === null} onClick={() => address !== null && props.onCopyAddress(address)} data-worklog-github-copy="address">{copiedOf('address') ? COPIED_WORDS : COPY_WORDS}</button>
              {refusedOf('address')}
            </span>
          </li>
          <li data-worklog-github-line="type">
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <span className={LINE_NAME}>{CONTENT_TYPE_WORDS}</span>
              <code className={MONO_BOX} data-worklog-github-type>{JSON_TYPE_WORDS}</code>
            </span>
          </li>
          <li data-worklog-github-line="secret">
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <span className={LINE_NAME}>{SECRET_WORDS}</span>
              <code className={MONO_BOX} data-worklog-github-secret={secret.kind === 'shown' ? 'shown' : 'dots'}>{secret.kind === 'shown' ? secret.secret : SECRET_DOTS}</code>
              <button type="button" className={chip} disabled={secret.kind === 'reading'} onClick={secret.kind === 'shown' ? props.onHide : props.onShow} data-worklog-github-show>{secret.kind === 'shown' ? HIDE_WORDS : SHOW_WORDS}</button>
              <button type="button" className={chip} disabled={secret.kind === 'reading'} onClick={props.onCopySecret} data-worklog-github-copy="secret">{copiedOf('secret') ? COPIED_WORDS : COPY_WORDS}</button>
              {secret.kind === 'reading' && <span className="text-text-muted" data-worklog-github-secret-reading>{SECRET_READING_WORDS}</span>}
              {secret.kind === 'failed' && <span className="text-brand-red" data-worklog-github-secret-failed>{secret.words === null ? SECRET_FAILED_WORDS : `${SECRET_FAILED_WORDS} ${secret.words}`}</span>}
              {refusedOf('secret')}
            </span>
          </li>
          <li data-worklog-github-line="events"><span className={LINE_NAME}>{WHICH_EVENTS_WORDS}</span> {PICK_EVENTS_WORDS}</li>
          <li data-worklog-github-line="active">{LEAVE_ACTIVE_WORDS}</li>
        </ol>
        <hr className="border-border" />
        <div className="flex flex-wrap items-center gap-2">
          <span className={shown.repo === null ? 'text-text-muted' : 'text-text-primary'} data-worklog-github-received={shown.repo === null ? 'none' : 'receiving'}>{shown.repo === null ? NOTHING_RECEIVED_WORDS : receivingWords(shown.repo, shown.lastDeliveryAt, zoneShown)}</span>
          <button type="button" className={props.asking ? chipOn : chip} onClick={props.onAsk} aria-pressed={props.asking} data-worklog-github-new-secret>{NEW_SECRET_WORDS}</button>
        </div>
        {props.asking && (
          <div className="flex flex-wrap items-center gap-2" data-worklog-github-question>
            <span className="text-text-primary">{NEW_SECRET_QUESTION_WORDS}</span>
            <button type="button" className={chip} disabled={props.renewing} aria-busy={props.renewing} onClick={props.onRenew} data-worklog-github-renew>{MAKE_NEW_SECRET_WORDS}</button>
            <button type="button" className={chip} disabled={props.renewing} onClick={props.onKeep} data-worklog-github-keep>{KEEP_SECRET_WORDS}</button>
            {props.renewing && <span className="text-text-muted" data-worklog-github-renewing>{SAVING_WORDS}</span>}
            {props.renewRefused !== null && <span className="text-brand-red" data-worklog-github-renew-refused data-worklog-refused-field={props.renewRefused.field}>{props.renewRefused.words}</span>}
          </div>
        )}
      </>
    );
  };
  return (
    <section className="space-y-2 rounded border border-border bg-white p-3 text-xs" data-worklog-github>
      <h3 className="text-sm font-semibold text-text-primary" data-worklog-github-title>{CONNECT_GITHUB_TITLE}</h3>
      {hookup.kind === 'failed' ? <p className="text-brand-red" data-worklog-github-unreadable>{hookup.words === null ? HOOKUP_FAILED_WORDS : `${HOOKUP_FAILED_WORDS} ${hookup.words}`}</p>
        : hookup.kind === 'reading' || zone === null ? <p className="text-text-muted" data-worklog-github-reading>{HOOKUP_READING_WORDS}</p>
          : body(hookup.hookup, zone)}
    </section>
  );
}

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
            <button type="button" className={props.connecting ? chipOn : chip} onClick={props.onToggleConnecting} aria-pressed={props.connecting} data-worklog-connect>{CONNECT_GITHUB_WORDS}</button>
            <button type="button" className={props.loadingPast ? chipOn : chip} onClick={props.onToggleLoadingPast} aria-pressed={props.loadingPast} data-worklog-load-past>{LOAD_PAST_WORDS}</button>
          </>
        )}
        renderRow={renderRow}
        foot={null}
      >
        {props.connecting && <GitHubPanel {...props.github} zone={zone} />}
        {props.loadingPast && <HistoryPanel {...props.past} />}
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
/** The account's GitHub hookup (read, and made when none stood), and its secret (read; made anew). */
const GITHUB_URL = '/api/worklog/github';
const GITHUB_SECRET_URL = '/api/worklog/github/secret';
/** WORKLOG-01e: the file git's command makes, checked and loaded by one route's two steps. */
const HISTORY_URL = '/api/worklog/history';
/** A write that was not answered in words, said so. */
const refusedOf = (a: Exclude<Answered, { kind: 'yes' }>): Refused => (a.kind === 'refused' ? { field: a.field, words: a.words } : { field: undefined, words: WRITE_FAILED_WORDS });
const without = <V,>(map: ReadonlyMap<string, V>, key: string): ReadonlyMap<string, V> => {
  const next = new Map(map);
  next.delete(key);
  return next;
};

/** WORKLOG-01e: the file chosen under "load the past", with what is said of it — one piece, so neither is ever told of the other's. */
interface ChosenFile {
  readonly file: File;
  readonly said: PastSaid;
}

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
  const [origin, setOrigin] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [hookup, setHookup] = useState<HookupRead>({ kind: 'reading' });
  const [secret, setSecret] = useState<SecretRead>({ kind: 'dots' });
  const [copy, setCopy] = useState<CopyDone>(null);
  const [asking, setAsking] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [renewRefused, setRenewRefused] = useState<Refused | null>(null);
  const [loadingPast, setLoadingPast] = useState(false);
  const [chosen, setChosen] = useState<ChosenFile | null>(null);
  const [commandCopied, setCommandCopied] = useState<boolean | null>(null);

  // The viewer's own time zone, read in the browser (as the Time sheet's blank row reads it, ExpenseForm.tsx :94).
  useEffect(() => setZone(Intl.DateTimeFormat().resolvedOptions().timeZone), []);
  // The site's own origin, read once the page is in the browser — never typed (as the intake form reads it, IntakeFormSetup.tsx :78–:81).
  useEffect(() => setOrigin(window.location.origin), []);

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

  // "connect GitHub" pressed: the hookup read, and made when none stood (POST /api/worklog/github) — afresh at every opening.
  useEffect(() => {
    if (!connecting) return;
    let live = true;
    setHookup({ kind: 'reading' });
    void askRoute(GITHUB_URL, { method: 'POST' }).then((a) => {
      if (!live) return;
      const read = a.kind === 'yes' ? hookupOf(a.body) : null;
      setHookup(read !== null ? { kind: 'read', hookup: read } : { kind: 'failed', words: a.kind === 'refused' ? a.words : null });
    });
    return () => { live = false; };
  }, [connecting]);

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

  // The panel closed forgets the secret, the copy, the question and its refusal.
  const toggleConnecting = () => {
    setConnecting((open) => !open);
    setSecret({ kind: 'dots' });
    setCopy(null);
    setAsking(false);
    setRenewRefused(null);
  };

  /** The secret, read (POST /api/worklog/github/secret: the route writes its audit row) — or null, its failure said in the panel. */
  const readSecret = async (): Promise<string | null> => {
    setSecret({ kind: 'reading' });
    const a = await askRoute(GITHUB_SECRET_URL, { method: 'POST' });
    const said = a.kind === 'yes' && typeof a.body === 'object' && a.body !== null ? (a.body as { secret?: unknown }).secret : undefined;
    if (typeof said === 'string' && said !== '') return said;
    setSecret({ kind: 'failed', words: a.kind === 'refused' ? a.words : null });
    return null;
  };

  const showSecret = async () => {
    setCopy(null);
    const read = await readSecret();
    if (read !== null) setSecret({ kind: 'shown', secret: read });
  };

  /** A copy asked of the browser; one it refuses (an insecure page, a browser without the clipboard) is said in red, never swallowed. */
  const copyText = async (what: 'address' | 'secret', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopy({ what, copied: true });
    } catch {
      setCopy({ what, copied: false });
    }
  };

  // "copy" on the secret copies it without showing it: read, copied, and the dots stand.
  const copySecret = async () => {
    setCopy(null);
    if (secret.kind === 'shown') {
      await copyText('secret', secret.secret);
      return;
    }
    const read = await readSecret();
    if (read === null) return;
    setSecret({ kind: 'dots' });
    await copyText('secret', read);
  };

  // "make a new secret": the PUT, and the dots stand again; a refusal in its words, no answer in the panel's.
  const renewSecret = async () => {
    setRenewing(true);
    setRenewRefused(null);
    const a = await askRoute(GITHUB_SECRET_URL, { method: 'PUT' });
    setRenewing(false);
    if (a.kind !== 'yes') {
      setRenewRefused(a.kind === 'refused' ? { field: a.field, words: a.words } : { field: undefined, words: NEW_SECRET_FAILED_WORDS });
      return;
    }
    setAsking(false);
    setSecret({ kind: 'dots' });
    setCopy(null);
  };

  // WORKLOG-01e: the panel closed forgets the file, what was said of it and the copy.
  const toggleLoadingPast = () => {
    setLoadingPast((open) => !open);
    setChosen(null);
    setCommandCopied(null);
  };

  const copyCommand = async () => {
    setCommandCopied(null);
    try {
      await navigator.clipboard.writeText(HISTORY_COMMAND);
      setCommandCopied(true);
    } catch {
      setCommandCopied(false);
    }
  };

  /** The file itself, sent for one step of the history route: what the caller reads of a yes, or the refusal in its words — an answer of no known shape is no answer. */
  const sendFile = async <T,>(file: File, step: HistoryStep, readerOf: (body: unknown) => T | null): Promise<{ readonly read: T } | { readonly words: string }> => {
    const a = await askRoute(`${HISTORY_URL}?step=${step}`, { method: 'POST', headers: { 'content-type': 'text/plain; charset=utf-8' }, body: file });
    if (a.kind !== 'yes') return { words: refusedOf(a).words };
    const read = readerOf(a.body);
    return read === null ? { words: WRITE_FAILED_WORDS } : { read };
  };

  /** What is said of a file is kept only while that file is still the one chosen: a late answer is dropped. */
  const sayOf = (file: File, said: PastSaid) => setChosen((now) => (now !== null && now.file === file ? { file, said } : now));

  const chooseFile = async (file: File | null) => {
    if (file === null) {
      setChosen(null);
      return;
    }
    if (file.size > HISTORY_MAX_BYTES) {
      setChosen({ file, said: { kind: 'refused', words: FILE_TOO_LARGE_WORDS } });
      return;
    }
    setChosen({ file, said: { kind: 'checking' } });
    const answer = await sendFile(file, 'check', historyCheckOf);
    sayOf(file, 'read' in answer ? { kind: 'checked', check: answer.read } : { kind: 'refused', words: answer.words });
  };

  const loadFile = async () => {
    if (chosen === null || chosen.said.kind !== 'checked') return;
    const { file, said } = chosen;
    setChosen({ file, said: { kind: 'loading', check: said.check } });
    const answer = await sendFile(file, 'load', historyLoadedOf);
    sayOf(file, 'read' in answer ? { kind: 'loaded', loaded: answer.read } : { kind: 'refused', words: answer.words });
    setWrites((n) => n + 1);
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
      connecting={connecting}
      onToggleConnecting={toggleConnecting}
      github={{
        hookup,
        origin,
        secret,
        onShow: () => void showSecret(),
        onHide: () => setSecret({ kind: 'dots' }),
        copy,
        onCopyAddress: (address) => void copyText('address', address),
        onCopySecret: () => void copySecret(),
        asking,
        onAsk: () => { setAsking((open) => !open); setRenewRefused(null); },
        onKeep: () => { setAsking(false); setRenewRefused(null); },
        onRenew: () => void renewSecret(),
        renewing,
        renewRefused,
      }}
      loadingPast={loadingPast}
      onToggleLoadingPast={toggleLoadingPast}
      past={{
        said: chosen === null ? { kind: 'none' } : chosen.said,
        onChoose: (file) => void chooseFile(file),
        onLoad: () => void loadFile(),
        copied: commandCopied,
        onCopy: () => void copyCommand(),
      }}
    />
  );
}
