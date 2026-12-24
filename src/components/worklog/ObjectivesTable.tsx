/**
 * ObjectivesTable — OBJECTIVES-01a (Alex, 2026-12-24): TASKS IS KICKED OFF BY AN OBJECTIVE — project › objective ›
 * description, typed by hand. Two tables over the work log, in the work log's idiom (the shared table,
 * src/components/table/DataTable.tsx; the chip, the pressed chip, the blank row's tint and the box in a cell as
 * src/components/worklog/WorkLogTable.tsx types them).
 *
 *   · OBJECTIVES — Start Date · End Date · Project · Objective · Descriptions · Where I Left Off · Status: one row an
 *     objective, as GET /api/worklog/objectives answers them. "+ project" opens a blank row with a box under Project and
 *     "save the project" (POST /api/worklog/projects); a project saved opens the blank objective row with that project
 *     picked. "+ objective" opens a blank row — a pick of the account's projects, a box for the name and a box for its
 *     descriptions, one per line — and "save the objective" (POST /api/worklog/objectives). Status is a select of the two: a
 *     pick shows at once and writes (PATCH /api/worklog/objectives/[id]); a refusal is said under it and the pick is put back.
 *   · DESCRIPTIONS — Project · Objective · No. · Description · Task · Status: one row a line, drawn once the account holds an
 *     objective. "+ description" opens a blank row — a pick of the account's objectives and the same box — and "save the
 *     descriptions" (POST /api/worklog/objectives/[id]/descriptions), shut until an objective is picked: the address is the
 *     objective's own.
 *   · A TASK ON A LINE — OBJECTIVES-01b (Alex, 2026-12-24): Descriptions says how many of an objective's lines are done, Where
 *     I Left Off what changed last and what is left, and Status says Done, with no select, once every line is; a line's Task
 *     and Status are the tasks of the work log on it and their statuses there. A line's Task cell pressed opens a row under it
 *     — one line at a time, pressed again it closes — with the tasks on the line, each with "take off", and a pick of the log's
 *     other tasks with "put on this line" (DELETE and PUT /api/worklog/descriptions/[id]/tasks/[key]). The levels are read
 *     again when a line opens, so the pick lists what was logged since, and after every write. While a write runs its line
 *     stays open: every control of it is shut and no other line opens, so an answer is always said under its own line.
 *   · A NAME RENAMED OR DELETED — OBJECTIVES-01c (Alex, 2026-12-25): "rename or delete", after "+ objective", opens a panel
 *     that stands first among the Objectives table's lines (src/components/worklog/NamesPanel.tsx): a pick of every project,
 *     objective and description, its words to change (PATCH /api/worklog/names/[level]/[id]) and a delete that asks first
 *     (DELETE, the same address, with the counts its question told). One thing is open at a time: a blank row or the panel.
 *     The levels are read again as it opens and after every answer, a yes and a no, so a question asked once more tells what
 *     the name holds now; while its write runs no chip closes it, so the answer is said in it. AND SINCE A NAME CAN GO, a
 *     blank row's pick — a new objective's project, new descriptions' objective — is looked up among the names as they are
 *     read now: one that is gone is no pick, never another name shown in its place.
 * A chip that would open nothing is shut: Objectives' three until the read is in, and "+ objective" and "rename or delete"
 * while the account holds no project (OBJECTIVES-01c, 2026-12-25: two chips until then). Every refusal is shown in the
 * route's own words, by the field it names; a failed read says so in words, never an empty table. Days are the viewer's own
 * (the time zone read in the browser, as the work log reads it).
 * The words are src/lib/worklog/objectivesWords.ts, src/lib/worklog/lineTasksWords.ts and, of a name's panel,
 * src/lib/worklog/namesWords.ts; the rules are the routes' (src/lib/worklog/objectives.ts and src/lib/worklog/lineTasks.ts,
 * which reads it — the types of lineTasks.ts alone are read here: the two reach node's crypto, which the browser's bundle
 * cannot read). React state only: nothing stored in the browser.
 */

'use client';

import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import DataTable, { cellClass as cell, chipClass as chip } from '@/components/table/DataTable';
import { NOTHING_HELD, NOTHING_SAID, NamesPanel, type NamedRow, type NamesHeld, type NamesPanelProps } from '@/components/worklog/NamesPanel';
import type { TableColumn } from '@/lib/table/columns';
import { filterRows, noFilters, type TableFilters } from '@/lib/table/filters';
import { numberKey, sortRows, textKey, type TableSort } from '@/lib/table/sort';
import { BLANK } from '@/lib/table/words';
import type { LineRow, LinesAnswer, LogTask, ObjectiveLinesRow } from '@/lib/worklog/lineTasks';
import { dayWords } from '@/lib/worklog/worklogWords';
import {
  CHOOSE_TASK_WORDS, CLOSE_LINE_WORDS, EVERY_TASK_ON_LINE_WORDS, LINE_SAVING_WORDS, LINE_TASKS_TITLE, NO_LINE_TASK_WORDS, NO_LOG_TASK_WORDS, OBJECTIVE_DONE_WORDS,
  PUT_TASK_WORDS, TAKE_OFF_TASK_WORDS, leftOffWords, lineKeysWords, lineStatusesWords, linesDoneWords, taskPickWords,
} from '@/lib/worklog/lineTasksWords';
import { NAMES_CHIP_WORDS, NAME_COUNTS, type NameHolds } from '@/lib/worklog/namesWords';
import {
  ADD_DESCRIPTION_WORDS, ADD_OBJECTIVE_WORDS, ADD_PROJECT_WORDS, CHOOSE_OBJECTIVE_WORDS, CHOOSE_PROJECT_WORDS, DESCRIPTIONS_COLUMNS, DESCRIPTIONS_TITLE, NO_OBJECTIVE_WORDS,
  NO_PROJECT_WORDS, OBJECTIVES_CANCEL_WORDS, OBJECTIVES_COLUMNS, OBJECTIVES_READING_WORDS, OBJECTIVES_TITLE, OBJECTIVES_UNREADABLE_WORDS, OBJECTIVES_WRITE_FAILED_WORDS,
  OBJECTIVE_STATUSES, OBJECTIVE_STATUS_WORDS, SAVE_DESCRIPTIONS_WORDS, SAVE_OBJECTIVE_WORDS, SAVE_PROJECT_WORDS, descriptionsColumnWords, objectivePickWords,
  objectiveStatusWords, objectivesColumnWords, type DescriptionsColumnKey, type ObjectiveStatus, type ObjectivesColumnKey,
} from '@/lib/worklog/objectivesWords';

/** The work log's table class (WorkLogTable.tsx WORKLOG_TABLE_CLASS), its attributes data-objectives-, without the four text cells' cuts; the objective's name cut at 24rem. Typed whole, so the styles are built. */
export const OBJECTIVES_TABLE_CLASS = '[&_th]:whitespace-normal [&_th]:px-1.5 [&_th]:py-1 [&_th]:align-bottom [&_td]:px-1.5 [&_td[data-objectives-cell]]:py-0.5 [&_td[data-objectives-cell]]:align-middle [&_td[data-objectives-cell]]:whitespace-nowrap [&_th]:border-l [&_th]:border-border [&_td]:border-l [&_td]:border-border [&_th:first-child]:border-l-0 [&_td:first-child]:border-l-0 [&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10 [&_thead_th]:bg-bg-row [&_thead_th]:shadow-[inset_0_-1px_0_rgb(var(--ts-border))] [&_tfoot_th]:sticky [&_tfoot_th]:bottom-0 [&_tfoot_th]:bg-bg-row [&_tfoot_th]:py-0.5 [&_tfoot_th]:shadow-[inset_0_1px_0_rgb(var(--ts-border))] [&_tfoot_td]:sticky [&_tfoot_td]:bottom-0 [&_tfoot_td]:bg-bg-row [&_tfoot_td]:py-0.5 [&_tfoot_td]:shadow-[inset_0_1px_0_rgb(var(--ts-border))] [&_tr[data-objectives-row]:hover]:bg-bg-row [&_[data-objectives-pill]]:px-1.5 [&_[data-objectives-pill]]:py-0 [&_td[data-objectives-cell]_button]:px-1 [&_td[data-objectives-cell]_button]:py-0 [&_td[data-objectives-cell]_button]:leading-[14px] [&_td[data-objectives-cell=objective]]:max-w-[24rem] [&_td[data-objectives-cell=objective]]:truncate [&_th[data-objectives-band]]:whitespace-nowrap [&_th[data-objectives-band]]:h-6 [&_tr[data-objectives-bands]+tr_th]:top-6';
/** The same, its attributes data-descriptions-; a description reads whole. Typed whole, so the styles are built. */
export const DESCRIPTIONS_TABLE_CLASS = '[&_th]:whitespace-normal [&_th]:px-1.5 [&_th]:py-1 [&_th]:align-bottom [&_td]:px-1.5 [&_td[data-descriptions-cell]]:py-0.5 [&_td[data-descriptions-cell]]:align-middle [&_td[data-descriptions-cell]]:whitespace-nowrap [&_th]:border-l [&_th]:border-border [&_td]:border-l [&_td]:border-border [&_th:first-child]:border-l-0 [&_td:first-child]:border-l-0 [&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10 [&_thead_th]:bg-bg-row [&_thead_th]:shadow-[inset_0_-1px_0_rgb(var(--ts-border))] [&_tfoot_th]:sticky [&_tfoot_th]:bottom-0 [&_tfoot_th]:bg-bg-row [&_tfoot_th]:py-0.5 [&_tfoot_th]:shadow-[inset_0_1px_0_rgb(var(--ts-border))] [&_tfoot_td]:sticky [&_tfoot_td]:bottom-0 [&_tfoot_td]:bg-bg-row [&_tfoot_td]:py-0.5 [&_tfoot_td]:shadow-[inset_0_1px_0_rgb(var(--ts-border))] [&_tr[data-descriptions-row]:hover]:bg-bg-row [&_[data-descriptions-pill]]:px-1.5 [&_[data-descriptions-pill]]:py-0 [&_td[data-descriptions-cell]_button]:px-1 [&_td[data-descriptions-cell]_button]:py-0 [&_td[data-descriptions-cell]_button]:leading-[14px] [&_td[data-descriptions-cell=objective]]:max-w-[24rem] [&_td[data-descriptions-cell=objective]]:truncate [&_td[data-descriptions-cell=description]]:whitespace-normal [&_th[data-descriptions-band]]:whitespace-nowrap [&_th[data-descriptions-band]]:h-6 [&_tr[data-descriptions-bands]+tr_th]:top-6';

/** The work log's chip while its row is open (WorkLogTable.tsx chipOn) — pressed: outlined in the brand's ink. Typed whole. */
const chipOn = 'px-2 py-0.5 border border-brand-purple text-brand-purple font-semibold rounded text-xs';
/** The work log's blank row's tint (WorkLogTable.tsx ROW_TINT), both its rows. */
export const OBJECTIVES_ROW_TINT = 'bg-amber-50';
/** A box in a cell (WorkLogTable.tsx box), wide enough that a status and a short name are never cut. Typed whole. */
const box = 'w-full min-w-[7rem] px-1 py-0.5 border border-border rounded text-xs bg-white';
/** The pick of a project, the pick of an objective, and the box the descriptions are typed in. Each typed whole. */
const projectPick = 'w-full min-w-[9.5rem] px-1 py-0.5 border border-border rounded text-xs bg-white';
const objectivePick = 'w-full min-w-[12rem] px-1 py-0.5 border border-border rounded text-xs bg-white';
const linesBox = 'w-full min-w-[22rem] px-1 py-0.5 border border-border rounded text-xs bg-white';
/** The pick of a task, in the opened line. Typed whole. */
const taskPick = 'min-w-[16rem] max-w-[40rem] px-1 py-0.5 border border-border rounded text-xs bg-white';
/** A description's words in their cell: they wrap, a long word too — a description reads whole. */
const LINE_WHOLE = 'block whitespace-normal break-words';
/** Where an objective was left off, in its cell: the same, between 18rem and 32rem wide. Typed whole. */
const LEFT_OFF_WHOLE = 'block whitespace-normal break-words min-w-[18rem] max-w-[32rem]';
/** A blank cell, faint. */
const BLANK_CLASS = 'text-text-faint';

/** The descriptions' box: a row for each line typed — three at least, twelve at most, then it scrolls. */
export const LINES_ROWS_MIN = 3;
export const LINES_ROWS_MAX = 12;
export const linesRowsOf = (typed: string): number => Math.min(LINES_ROWS_MAX, Math.max(LINES_ROWS_MIN, typed.split('\n').length));

/** The three levels as read: still reading, read, or not readable — said in words, never taken as empty. */
export type ObjectivesRead = { readonly kind: 'reading' } | { readonly kind: 'read'; readonly answer: LinesAnswer } | { readonly kind: 'failed'; readonly words: string | null };
/** A refusal in its words, and the field it names when it names one. */
export interface ObjectivesRefused {
  readonly field: string | undefined;
  readonly words: string;
}
/** What is open in the Objectives table, one at a time: a blank row, or the names' panel (OBJECTIVES-01c, 2026-12-25). */
export type ObjectivesAdding = 'project' | 'objective' | 'names' | null;
/** The blank project row's box. */
export interface ProjectBlank {
  readonly name: string;
}
/** The blank objective row's pick and boxes. */
export interface ObjectiveBlank {
  readonly project: string;
  readonly objective: string;
  readonly descriptions: string;
}
/** The blank description row's pick and box. */
export interface DescriptionBlank {
  readonly objective: string;
  readonly descriptions: string;
}
export const EMPTY_PROJECT_BLANK: ProjectBlank = { name: '' };
export const EMPTY_OBJECTIVE_BLANK: ObjectiveBlank = { project: '', objective: '', descriptions: '' };
export const EMPTY_DESCRIPTION_BLANK: DescriptionBlank = { objective: '', descriptions: '' };

/** An objective as the table draws it: the row, and its two days and where it was left off, told in the viewer's zone. */
export interface ObjectiveLine {
  readonly row: ObjectiveLinesRow;
  readonly startDay: string;
  readonly endDay: string;
  readonly leftOff: string;
}
export const objectiveLinesOf = (rows: readonly ObjectiveLinesRow[], zone: string): ObjectiveLine[] => rows.map((row) => ({ row, startDay: dayWords(row.firstAt, zone), endDay: dayWords(row.lastAt, zone), leftOff: leftOffWords(row.leftOff, zone) }));

/** A cell's words as its column sorts and searches them, and as its CSV writes them: a blank cell is nothing — null, and ''. */
const saidOf = (words: string): string | null => (words === BLANK ? null : words);
const csvOf = (words: string): string => (words === BLANK ? '' : words);
const linesDoneOf = (row: ObjectiveLinesRow): string => linesDoneWords(row.done, row.descriptions);
const statusCellWords = (row: ObjectiveLinesRow): string => (row.finished ? OBJECTIVE_DONE_WORDS : objectiveStatusWords(row.status));

/** The seven columns, in order — the words each cell prints, and the CSV's. Status sorts Open, Parked, Done. */
export const OBJECTIVES_TABLE_COLUMNS: readonly TableColumn<ObjectiveLine, ObjectivesColumnKey>[] = [
  { key: 'start', label: objectivesColumnWords('start'), kind: 'value', words: (l) => l.startDay, sortKey: (l) => numberKey(Date.parse(l.row.firstAt)), csv: (l) => l.startDay },
  { key: 'end', label: objectivesColumnWords('end'), kind: 'value', words: (l) => l.endDay, sortKey: (l) => numberKey(Date.parse(l.row.lastAt)), csv: (l) => l.endDay },
  { key: 'project', label: objectivesColumnWords('project'), kind: 'value', words: (l) => l.row.project, sortKey: (l) => textKey(l.row.project), csv: (l) => l.row.project },
  { key: 'objective', label: objectivesColumnWords('objective'), kind: 'text', words: (l) => l.row.name, text: (l) => l.row.name, sortKey: (l) => textKey(l.row.name), csv: (l) => l.row.name },
  { key: 'descriptions', label: objectivesColumnWords('descriptions'), kind: 'value', words: (l) => linesDoneOf(l.row), sortKey: (l) => numberKey(l.row.done), csv: (l) => linesDoneOf(l.row) },
  { key: 'leftOff', label: objectivesColumnWords('leftOff'), kind: 'text', words: (l) => l.leftOff, text: (l) => saidOf(l.leftOff), sortKey: (l) => textKey(saidOf(l.leftOff)), csv: (l) => csvOf(l.leftOff) },
  { key: 'status', label: objectivesColumnWords('status'), kind: 'value', words: (l) => statusCellWords(l.row), sortKey: (l) => numberKey(l.row.finished ? OBJECTIVE_STATUSES.length : OBJECTIVE_STATUSES.indexOf(l.row.status)), csv: (l) => statusCellWords(l.row) },
];
export const NO_OBJECTIVES_FILTERS: TableFilters = noFilters(OBJECTIVES_TABLE_COLUMNS);

/** The six columns, in order — the words each cell prints, and the CSV's. */
export const DESCRIPTIONS_TABLE_COLUMNS: readonly TableColumn<LineRow, DescriptionsColumnKey>[] = [
  { key: 'project', label: descriptionsColumnWords('project'), kind: 'value', words: (d) => d.project, sortKey: (d) => textKey(d.project), csv: (d) => d.project },
  { key: 'objective', label: descriptionsColumnWords('objective'), kind: 'value', words: (d) => d.objective, sortKey: (d) => textKey(d.objective), csv: (d) => d.objective },
  { key: 'no', label: descriptionsColumnWords('no'), kind: 'value', words: (d) => String(d.no), sortKey: (d) => numberKey(d.no), csv: (d) => String(d.no) },
  { key: 'description', label: descriptionsColumnWords('description'), kind: 'text', words: (d) => d.text, text: (d) => d.text, sortKey: (d) => textKey(d.text), csv: (d) => d.text },
  { key: 'task', label: descriptionsColumnWords('task'), kind: 'value', words: (d) => lineKeysWords(d.tasks), sortKey: (d) => textKey(saidOf(lineKeysWords(d.tasks))), csv: (d) => csvOf(lineKeysWords(d.tasks)) },
  { key: 'status', label: descriptionsColumnWords('status'), kind: 'value', words: (d) => lineStatusesWords(d.tasks), sortKey: (d) => textKey(saidOf(lineStatusesWords(d.tasks))), csv: (d) => csvOf(lineStatusesWords(d.tasks)) },
];
export const NO_DESCRIPTIONS_FILTERS: TableFilters = noFilters(DESCRIPTIONS_TABLE_COLUMNS);

export interface ObjectivesViewProps {
  readonly read: ObjectivesRead;
  /** The viewer's time zone — null until the browser is read; the rows wait for it. */
  readonly zone: string | null;
  /** The Objectives table's filters, sort and open popover. */
  readonly filters: TableFilters;
  readonly onFilters: (next: TableFilters) => void;
  readonly sort: TableSort<ObjectivesColumnKey> | null;
  readonly onSort: (next: TableSort<ObjectivesColumnKey> | null) => void;
  readonly openFilter: ObjectivesColumnKey | null;
  readonly onOpenFilter: (column: ObjectivesColumnKey | null) => void;
  /** The blank row open in the Objectives table, its boxes, its refusal, its write. */
  readonly adding: ObjectivesAdding;
  readonly onToggleProject: () => void;
  readonly onToggleObjective: () => void;
  /** OBJECTIVES-01c (2026-12-25): the names' panel — its chip, what it holds and what it asks; the names are the read's own. */
  readonly onToggleNames: () => void;
  readonly names: Omit<NamesPanelProps, 'answer'>;
  readonly projectBlank: ProjectBlank;
  readonly onProjectBlank: (next: ProjectBlank) => void;
  readonly objectiveBlank: ObjectiveBlank;
  readonly onObjectiveBlank: (next: ObjectiveBlank) => void;
  readonly blankRefused: ObjectivesRefused | null;
  readonly blankSaving: boolean;
  readonly onSaveProject: () => void;
  readonly onSaveObjective: () => void;
  readonly onCancelBlank: () => void;
  /** An objective's status pick, while it is written; a row's refusal, by its id. */
  readonly picks: ReadonlyMap<string, ObjectiveStatus>;
  readonly rowRefused: ReadonlyMap<string, ObjectivesRefused>;
  readonly onPickStatus: (id: string, status: ObjectiveStatus) => void;
  /** The Descriptions table's filters, sort and open popover. */
  readonly lineFilters: TableFilters;
  readonly onLineFilters: (next: TableFilters) => void;
  readonly lineSort: TableSort<DescriptionsColumnKey> | null;
  readonly onLineSort: (next: TableSort<DescriptionsColumnKey> | null) => void;
  readonly lineOpenFilter: DescriptionsColumnKey | null;
  readonly onLineOpenFilter: (column: DescriptionsColumnKey | null) => void;
  /** The blank row of the Descriptions table, while "+ description" is open. */
  readonly addingLines: boolean;
  readonly onToggleLines: () => void;
  readonly lineBlank: DescriptionBlank;
  readonly onLineBlank: (next: DescriptionBlank) => void;
  readonly lineRefused: ObjectivesRefused | null;
  readonly lineSaving: boolean;
  readonly onSaveLines: () => void;
  readonly onCancelLines: () => void;
  /** The line open under its row, by its id; the task picked for it ('' for none); its write; its refusal. */
  readonly openLine: string | null;
  readonly onOpenLine: (id: string) => void;
  readonly onCloseLine: () => void;
  readonly taskPicked: string;
  readonly onTaskPicked: (key: string) => void;
  readonly taskSaving: boolean;
  readonly taskRefused: ObjectivesRefused | null;
  readonly onPutTask: () => void;
  readonly onTakeOffTask: (key: string) => void;
}

/** The two statuses as options, in order. */
const statusOptions = (): ReactNode => OBJECTIVE_STATUSES.map((s) => <option key={s} value={s}>{OBJECTIVE_STATUS_WORDS[s]}</option>);
const blankDash = (): ReactNode => <span className={BLANK_CLASS}>{BLANK}</span>;

/** THE THREE LEVELS, drawn from their state — every read and write is the caller's. */
export function ObjectivesView(props: ObjectivesViewProps) {
  const { read, zone, adding, projectBlank, objectiveBlank, picks, rowRefused, lineBlank } = props;
  // The rows are drawn once both are in: the levels read, and the viewer's zone their days are told in.
  const loaded = read.kind === 'read' && zone !== null;
  const projects = read.kind === 'read' ? read.answer.projects : [];
  const objectives = read.kind === 'read' ? read.answer.objectives : [];
  const lines = useMemo(() => (read.kind === 'read' && zone !== null ? objectiveLinesOf(read.answer.objectives, zone) : []), [read, zone]);
  const shown = sortRows(filterRows(lines, props.filters, OBJECTIVES_TABLE_COLUMNS), props.sort, OBJECTIVES_TABLE_COLUMNS);
  const descriptions = loaded && read.kind === 'read' ? read.answer.descriptions : [];
  const logTasks: readonly LogTask[] = read.kind === 'read' ? read.answer.tasks : [];
  const shownDescriptions = sortRows(filterRows(descriptions, props.lineFilters, DESCRIPTIONS_TABLE_COLUMNS), props.lineSort, DESCRIPTIONS_TABLE_COLUMNS);
  /** A blank row's pick, looked up among the names as read now: one whose name is gone is no pick (OBJECTIVES-01c, 2026-12-25). */
  const pickOf = (names: readonly { readonly id: string }[], id: string): string => (names.some((n) => n.id === id) ? id : '');
  const projectPicked = pickOf(projects, objectiveBlank.project);
  const objectivePicked = pickOf(objectives, lineBlank.objective);

  /** A cell of the blank project row: a box under Project, — under every other head. */
  const projectCellOf = (key: ObjectivesColumnKey): ReactNode => (key === 'project'
    ? <input type="text" className={box} value={projectBlank.name} onChange={(e) => props.onProjectBlank({ name: e.target.value })} aria-label={objectivesColumnWords('project')} data-objectives-box="project-name" />
    : blankDash());

  /** A cell of the blank objective row: the pick of a project, the name's box, the descriptions' box; — under the rest. */
  const objectiveCellOf = (key: ObjectivesColumnKey): ReactNode => {
    if (key === 'project') {
      return (
        <select className={projectPick} value={projectPicked} onChange={(e) => props.onObjectiveBlank({ ...objectiveBlank, project: e.target.value })} aria-label={objectivesColumnWords('project')} data-objectives-box="project">
          <option value="" disabled>{CHOOSE_PROJECT_WORDS}</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      );
    }
    if (key === 'objective') return <input type="text" className={box} value={objectiveBlank.objective} onChange={(e) => props.onObjectiveBlank({ ...objectiveBlank, objective: e.target.value })} aria-label={objectivesColumnWords('objective')} data-objectives-box="objective" />;
    if (key === 'descriptions') return <textarea rows={linesRowsOf(objectiveBlank.descriptions)} className={linesBox} value={objectiveBlank.descriptions} onChange={(e) => props.onObjectiveBlank({ ...objectiveBlank, descriptions: e.target.value })} aria-label={objectivesColumnWords('descriptions')} data-objectives-box="descriptions" />;
    return blankDash();
  };

  const first = adding === null || adding === 'names' ? undefined : (
    <>
      <tr className={`border-t border-border ${OBJECTIVES_ROW_TINT}`} data-objectives-blank-row={adding}>
        {OBJECTIVES_COLUMNS.map((c) => <td key={c.key} className={`${cell} align-middle`} data-objectives-blank-cell={c.key}>{adding === 'project' ? projectCellOf(c.key) : objectiveCellOf(c.key)}</td>)}
      </tr>
      <tr className={`border-t border-border ${OBJECTIVES_ROW_TINT}`} data-objectives-blank-said={adding}>
        <td colSpan={OBJECTIVES_COLUMNS.length} className={cell}>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button type="button" className={chip} disabled={props.blankSaving} aria-busy={props.blankSaving} onClick={adding === 'project' ? props.onSaveProject : props.onSaveObjective} data-objectives-blank-save>{adding === 'project' ? SAVE_PROJECT_WORDS : SAVE_OBJECTIVE_WORDS}</button>
            <button type="button" className={chip} disabled={props.blankSaving} onClick={props.onCancelBlank} data-objectives-blank-cancel>{OBJECTIVES_CANCEL_WORDS}</button>
            {props.blankRefused !== null && <span className="text-brand-red" data-objectives-blank-refused data-objectives-refused-field={props.blankRefused.field}>{props.blankRefused.words}</span>}
          </div>
        </td>
      </tr>
    </>
  );

  const renderRow = (line: ObjectiveLine) => {
    const { row } = line;
    const pick = picks.get(row.id);
    const refused = rowRefused.get(row.id);
    return (
      <tr key={row.id} className="border-t border-border" data-objectives-row={row.id}>
        <td className={`${cell} tabular-nums`} data-objectives-cell="start">{line.startDay}</td>
        <td className={`${cell} tabular-nums`} data-objectives-cell="end">{line.endDay}</td>
        <td className={`${cell} text-text-muted`} data-objectives-cell="project">{row.project}</td>
        <td className={`${cell} font-semibold text-text-primary`} data-objectives-cell="objective" title={row.name}>{row.name}</td>
        <td className={`${cell} tabular-nums`} data-objectives-cell="descriptions">{linesDoneOf(row)}</td>
        <td className={`${cell} ${line.leftOff === BLANK ? BLANK_CLASS : 'text-text-primary'}`} data-objectives-cell="leftOff"><span className={LEFT_OFF_WHOLE} data-objectives-left-off>{line.leftOff}</span></td>
        <td className={cell} data-objectives-cell="status">
          {row.finished ? <span data-objectives-done>{OBJECTIVE_DONE_WORDS}</span> : (
            <>
              <select className={box} value={pick === undefined ? row.status : pick} disabled={pick !== undefined} onChange={(e) => props.onPickStatus(row.id, e.target.value as ObjectiveStatus)} aria-label={objectivesColumnWords('status')} data-objectives-status-pick>{statusOptions()}</select>
              {refused !== undefined && <span className="block text-brand-red whitespace-normal" data-objectives-row-refused data-objectives-refused-field={refused.field}>{refused.words}</span>}
            </>
          )}
        </td>
      </tr>
    );
  };

  /** A cell of the blank description row: the pick of an objective, the descriptions' box; — under the rest. */
  const lineCellOf = (key: DescriptionsColumnKey): ReactNode => {
    if (key === 'objective') {
      return (
        <select className={objectivePick} value={objectivePicked} onChange={(e) => props.onLineBlank({ ...lineBlank, objective: e.target.value })} aria-label={descriptionsColumnWords('objective')} data-descriptions-box="objective">
          <option value="" disabled>{CHOOSE_OBJECTIVE_WORDS}</option>
          {objectives.map((o) => <option key={o.id} value={o.id}>{objectivePickWords(o.project, o.name)}</option>)}
        </select>
      );
    }
    if (key === 'description') return <textarea rows={linesRowsOf(lineBlank.descriptions)} className={linesBox} value={lineBlank.descriptions} onChange={(e) => props.onLineBlank({ ...lineBlank, descriptions: e.target.value })} aria-label={descriptionsColumnWords('description')} data-descriptions-box="descriptions" />;
    return blankDash();
  };

  const firstLine = props.addingLines ? (
    <>
      <tr className={`border-t border-border ${OBJECTIVES_ROW_TINT}`} data-descriptions-blank-row>
        {DESCRIPTIONS_COLUMNS.map((c) => <td key={c.key} className={`${cell} align-middle`} data-descriptions-blank-cell={c.key}>{lineCellOf(c.key)}</td>)}
      </tr>
      <tr className={`border-t border-border ${OBJECTIVES_ROW_TINT}`} data-descriptions-blank-said>
        <td colSpan={DESCRIPTIONS_COLUMNS.length} className={cell}>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button type="button" className={chip} disabled={props.lineSaving || objectivePicked === ''} aria-busy={props.lineSaving} onClick={props.onSaveLines} data-descriptions-blank-save>{SAVE_DESCRIPTIONS_WORDS}</button>
            <button type="button" className={chip} disabled={props.lineSaving} onClick={props.onCancelLines} data-descriptions-blank-cancel>{OBJECTIVES_CANCEL_WORDS}</button>
            {props.lineRefused !== null && <span className="text-brand-red" data-descriptions-blank-refused data-descriptions-refused-field={props.lineRefused.field}>{props.lineRefused.words}</span>}
          </div>
        </td>
      </tr>
    </>
  ) : undefined;

  /** A line opened under its row (the work log's opened cell, WorkLogTable.tsx openedRow): the tasks on it, each with its take off; the pick of the log's other tasks, or why there is none to pick; close. */
  const openedLine = (d: LineRow): ReactNode => {
    const others = logTasks.filter((t) => !d.tasks.some((on) => on.key === t.key));
    return (
      <tr className={`border-t border-border ${OBJECTIVES_ROW_TINT}`} data-descriptions-opened={d.id}>
        <td colSpan={DESCRIPTIONS_COLUMNS.length} className={`${cell} whitespace-normal`}>
          <div className="space-y-1.5 text-xs max-w-[64rem]">
            <div className="font-semibold text-text-primary" data-descriptions-opened-head>{LINE_TASKS_TITLE}</div>
            {d.tasks.length === 0 ? <p className="text-text-faint" data-descriptions-opened-none>{NO_LINE_TASK_WORDS}</p>
              : d.tasks.map((t) => (
                <div key={t.key} className="flex flex-wrap items-center gap-2" data-descriptions-opened-task={t.key}>
                  <span className="font-semibold text-text-primary">{t.key}</span>
                  <span className="text-text-muted">{lineStatusesWords([t])}</span>
                  <button type="button" className={chip} disabled={props.taskSaving} onClick={() => props.onTakeOffTask(t.key)} data-descriptions-take-off={t.key}>{TAKE_OFF_TASK_WORDS}</button>
                </div>
              ))}
            <div className="flex flex-wrap items-center gap-2" data-descriptions-opened-controls>
              {logTasks.length === 0 ? <span className="text-text-muted" data-descriptions-no-log-task>{NO_LOG_TASK_WORDS}</span>
                : others.length === 0 ? <span className="text-text-muted" data-descriptions-every-task>{EVERY_TASK_ON_LINE_WORDS}</span>
                  : (
                    <>
                      <select className={taskPick} value={props.taskPicked} disabled={props.taskSaving} onChange={(e) => props.onTaskPicked(e.target.value)} aria-label={descriptionsColumnWords('task')} data-descriptions-task-pick>
                        <option value="" disabled>{CHOOSE_TASK_WORDS}</option>
                        {others.map((t) => <option key={t.key} value={t.key}>{taskPickWords(t)}</option>)}
                      </select>
                      <button type="button" className={chip} disabled={props.taskSaving || props.taskPicked === ''} aria-busy={props.taskSaving} onClick={props.onPutTask} data-descriptions-put-task>{PUT_TASK_WORDS}</button>
                    </>
                  )}
              <button type="button" className={chip} disabled={props.taskSaving} onClick={props.onCloseLine} data-descriptions-close-line>{CLOSE_LINE_WORDS}</button>
              {props.taskSaving && <span className="text-text-muted" data-descriptions-task-saving>{LINE_SAVING_WORDS}</span>}
              {props.taskRefused !== null && <span className="text-brand-red" data-descriptions-task-refused data-descriptions-refused-field={props.taskRefused.field}>{props.taskRefused.words}</span>}
            </div>
          </div>
        </td>
      </tr>
    );
  };

  const renderLine = (d: LineRow) => {
    const isOpen = props.openLine === d.id;
    const keys = lineKeysWords(d.tasks);
    const statuses = lineStatusesWords(d.tasks);
    return (
      <Fragment key={d.id}>
        <tr className="border-t border-border" data-descriptions-row={d.id} data-descriptions-done={d.done ? '' : undefined}>
          <td className={`${cell} text-text-muted`} data-descriptions-cell="project">{d.project}</td>
          <td className={`${cell} font-semibold text-text-primary`} data-descriptions-cell="objective" title={d.objective}>{d.objective}</td>
          <td className={`${cell} tabular-nums`} data-descriptions-cell="no">{d.no}</td>
          {/* The line in a box of its own that wraps: the cells' one-line rule is built after the table class's own for this cell and would win over it, so the words carry theirs themselves. */}
          <td className={`${cell} text-text-primary`} data-descriptions-cell="description"><span className={LINE_WHOLE} data-descriptions-line>{d.text}</span></td>
          <td className={`${cell} cursor-pointer ${keys === BLANK ? BLANK_CLASS : 'text-text-primary'}`} data-descriptions-cell="task" data-descriptions-cell-open={isOpen ? '' : undefined} onClick={() => props.onOpenLine(d.id)}>{keys}</td>
          <td className={`${cell} ${statuses === BLANK ? BLANK_CLASS : 'text-text-muted'}`} data-descriptions-cell="status">{statuses}</td>
        </tr>
        {isOpen && openedLine(d)}
      </Fragment>
    );
  };

  return (
    <div className="space-y-3" data-objectives-levels>
      <div className="space-y-2" data-objectives>
        <DataTable
          name="objectives"
          columns={OBJECTIVES_TABLE_COLUMNS}
          rows={lines}
          shown={shown}
          loaded={loaded}
          tableClassName={OBJECTIVES_TABLE_CLASS}
          filters={props.filters}
          onFilters={props.onFilters}
          noFilters={NO_OBJECTIVES_FILTERS}
          sort={props.sort}
          onSort={props.onSort}
          openFilter={props.openFilter}
          onOpenFilter={props.onOpenFilter}
          csv={loaded && shown.length > 0 ? { name: 'objectives.csv' } : null}
          first={first}
          controls={(
            <>
              <h2 className="text-sm font-bold text-brand-purple" data-objectives-title>{OBJECTIVES_TITLE}</h2>
              <button type="button" className={adding === 'project' ? chipOn : chip} disabled={!loaded} onClick={props.onToggleProject} aria-pressed={adding === 'project'} data-objectives-add-project>{ADD_PROJECT_WORDS}</button>
              <button type="button" className={adding === 'objective' ? chipOn : chip} disabled={!loaded || projects.length === 0} onClick={props.onToggleObjective} aria-pressed={adding === 'objective'} data-objectives-add-objective>{ADD_OBJECTIVE_WORDS}</button>
              <button type="button" className={adding === 'names' ? chipOn : chip} disabled={!loaded || projects.length === 0} onClick={props.onToggleNames} aria-pressed={adding === 'names'} data-objectives-names>{NAMES_CHIP_WORDS}</button>
            </>
          )}
          renderRow={renderRow}
          foot={null}
        >
          {adding === 'names' && <NamesPanel answer={read.kind === 'read' ? read.answer : null} {...props.names} />}
          {(read.kind === 'reading' || (read.kind === 'read' && zone === null)) && <p className="text-xs text-text-muted" data-objectives-reading>{OBJECTIVES_READING_WORDS}</p>}
          {read.kind === 'failed' && <p className="text-xs text-brand-red" data-objectives-unreadable>{read.words === null ? OBJECTIVES_UNREADABLE_WORDS : `${OBJECTIVES_UNREADABLE_WORDS} ${read.words}`}</p>}
          {loaded && projects.length === 0 && <p className="text-xs text-text-muted" data-objectives-no-project>{NO_PROJECT_WORDS}</p>}
          {loaded && projects.length > 0 && objectives.length === 0 && <p className="text-xs text-text-muted" data-objectives-no-objective>{NO_OBJECTIVE_WORDS}</p>}
        </DataTable>
      </div>
      {loaded && objectives.length > 0 && (
        <div className="space-y-2" data-descriptions>
          <DataTable
            name="descriptions"
            columns={DESCRIPTIONS_TABLE_COLUMNS}
            rows={descriptions}
            shown={shownDescriptions}
            loaded={loaded}
            tableClassName={DESCRIPTIONS_TABLE_CLASS}
            filters={props.lineFilters}
            onFilters={props.onLineFilters}
            noFilters={NO_DESCRIPTIONS_FILTERS}
            sort={props.lineSort}
            onSort={props.onLineSort}
            openFilter={props.lineOpenFilter}
            onOpenFilter={props.onLineOpenFilter}
            csv={shownDescriptions.length > 0 ? { name: 'descriptions.csv' } : null}
            first={firstLine}
            controls={(
              <>
                <h2 className="text-sm font-bold text-brand-purple" data-descriptions-title>{DESCRIPTIONS_TITLE}</h2>
                <button type="button" className={props.addingLines ? chipOn : chip} onClick={props.onToggleLines} aria-pressed={props.addingLines} data-descriptions-add>{ADD_DESCRIPTION_WORDS}</button>
              </>
            )}
            renderRow={renderLine}
            foot={null}
          />
        </div>
      )}
    </div>
  );
}

/** What a route answered: yes with its body; refused in its words (and the field they name); or no answer in words at all. */
type Answered = { readonly kind: 'yes'; readonly body: unknown } | { readonly kind: 'refused'; readonly words: string; readonly field: string | undefined } | { readonly kind: 'unanswered' };

/** A route asked, as the work log's table asks its own (WorkLogTable.tsx askRoute): no answer in words is said so, never guessed. */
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
const OBJECTIVES_URL = '/api/worklog/objectives';
const PROJECTS_URL = '/api/worklog/projects';
const objectiveUrl = (id: string): string => `${OBJECTIVES_URL}/${encodeURIComponent(id)}`;
/** A task on a line: the line's id and the task's key, each encoded — a key can hold '#'. */
const lineTaskUrl = (id: string, key: string): string => `/api/worklog/descriptions/${encodeURIComponent(id)}/tasks/${encodeURIComponent(key)}`;
/** A write that was not answered in words, said so. */
const refusedOf = (a: Exclude<Answered, { kind: 'yes' }>): ObjectivesRefused => (a.kind === 'refused' ? { field: a.field, words: a.words } : { field: undefined, words: OBJECTIVES_WRITE_FAILED_WORDS });
/** A name's own address: its level and its id. */
const nameUrl = (name: NamedRow): string => `/api/worklog/names/${name.level}/${encodeURIComponent(name.id)}`;
/** A rename's answer: a yes with the name as it is kept — a yes that does not say it is no answer in words. */
const renamedOf = (a: Answered): { readonly kind: 'yes'; readonly name: string } | Exclude<Answered, { kind: 'yes' }> => {
  if (a.kind !== 'yes') return a;
  const name = typeof a.body === 'object' && a.body !== null ? (a.body as { name?: unknown }).name : undefined;
  return typeof name === 'string' ? { kind: 'yes', name } : { kind: 'unanswered' };
};
/** A no to a name's write, as its panel holds it: said, the question closed, the name still picked. */
const refusedIn = (held: NamesHeld, a: Exclude<Answered, { kind: 'yes' }>): NamesHeld => ({ ...held, asked: false, saving: false, said: { kind: 'refused', words: refusedOf(a).words } });
const without = <V,>(map: ReadonlyMap<string, V>, key: string): ReadonlyMap<string, V> => {
  const next = new Map(map);
  next.delete(key);
  return next;
};
/** The three levels and the log's tasks in an answer, or null for an answer not of their shape — read as unreadable, never guessed at. */
export function answerOf(body: unknown): LinesAnswer | null {
  if (typeof body !== 'object' || body === null) return null;
  const { projects, objectives, descriptions, tasks } = body as Record<string, unknown>;
  return Array.isArray(projects) && Array.isArray(objectives) && Array.isArray(descriptions) && Array.isArray(tasks) ? (body as LinesAnswer) : null;
}

/** The three levels on /tasks, over the work log: their reads and their writes, drawn by ObjectivesView. */
export default function ObjectivesTable() {
  const [zone, setZone] = useState<string | null>(null);
  const [read, setRead] = useState<ObjectivesRead>({ kind: 'reading' });
  const [writes, setWrites] = useState(0);
  const [filters, setFilters] = useState<TableFilters>(NO_OBJECTIVES_FILTERS);
  const [sort, setSort] = useState<TableSort<ObjectivesColumnKey> | null>(null);
  const [openFilter, setOpenFilter] = useState<ObjectivesColumnKey | null>(null);
  const [adding, setAdding] = useState<ObjectivesAdding>(null);
  const [projectBlank, setProjectBlank] = useState<ProjectBlank>(EMPTY_PROJECT_BLANK);
  const [objectiveBlank, setObjectiveBlank] = useState<ObjectiveBlank>(EMPTY_OBJECTIVE_BLANK);
  const [blankRefused, setBlankRefused] = useState<ObjectivesRefused | null>(null);
  const [blankSaving, setBlankSaving] = useState(false);
  const [names, setNames] = useState<NamesHeld>(NOTHING_HELD);
  const [picks, setPicks] = useState<ReadonlyMap<string, ObjectiveStatus>>(() => new Map());
  const [rowRefused, setRowRefused] = useState<ReadonlyMap<string, ObjectivesRefused>>(() => new Map());
  const [lineFilters, setLineFilters] = useState<TableFilters>(NO_DESCRIPTIONS_FILTERS);
  const [lineSort, setLineSort] = useState<TableSort<DescriptionsColumnKey> | null>(null);
  const [lineOpenFilter, setLineOpenFilter] = useState<DescriptionsColumnKey | null>(null);
  const [addingLines, setAddingLines] = useState(false);
  const [lineBlank, setLineBlank] = useState<DescriptionBlank>(EMPTY_DESCRIPTION_BLANK);
  const [lineRefused, setLineRefused] = useState<ObjectivesRefused | null>(null);
  const [lineSaving, setLineSaving] = useState(false);
  const [openLine, setOpenLine] = useState<string | null>(null);
  const [taskPicked, setTaskPicked] = useState('');
  const [taskSaving, setTaskSaving] = useState(false);
  const [taskRefused, setTaskRefused] = useState<ObjectivesRefused | null>(null);

  // The viewer's own time zone, read in the browser (as the work log reads it, WorkLogTable.tsx).
  useEffect(() => setZone(Intl.DateTimeFormat().resolvedOptions().timeZone), []);

  // The three levels, read on mount, when a line or the names' panel opens and after every write; the rows read stay drawn while the next read runs.
  useEffect(() => {
    let live = true;
    void askRoute(OBJECTIVES_URL, { method: 'GET' }).then((a) => {
      if (!live) return;
      const answer = a.kind === 'yes' ? answerOf(a.body) : null;
      setRead(answer !== null ? { kind: 'read', answer } : { kind: 'failed', words: a.kind === 'refused' ? a.words : null });
      setPicks(new Map());
    });
    return () => { live = false; };
  }, [writes]);

  const closeBlank = useCallback(() => {
    setAdding(null);
    setProjectBlank(EMPTY_PROJECT_BLANK);
    setObjectiveBlank(EMPTY_OBJECTIVE_BLANK);
    setBlankRefused(null);
    setNames(NOTHING_HELD);
  }, []);

  /** A chip pressed: what it opens opens, what was open closes; pressed again, its own closes. The names' panel opens with the levels read again, so it lists the names that stand now; while a name's write runs no chip closes it, so its answer is said in it. */
  const toggle = (what: 'project' | 'objective' | 'names') => {
    if (names.saving) return;
    const open = adding !== what;
    closeBlank();
    if (!open) return;
    setAdding(what);
    if (what === 'names') setWrites((n) => n + 1);
  };

  /** The words typed for the name picked, saved: a yes keeps it picked with its new words. After a yes and after a no the levels are read again. */
  const saveName = async (name: NamedRow) => {
    setNames((h) => ({ ...h, saving: true, said: NOTHING_SAID }));
    const a = renamedOf(await askRoute(nameUrl(name), { method: 'PATCH', ...json({ name: names.typed }) }));
    setNames((h) => (a.kind === 'yes' ? { ...NOTHING_HELD, picked: name.id, typed: a.name, said: { kind: 'saved' } } : refusedIn(h, a)));
    setWrites((n) => n + 1);
  };

  /** The name picked, deleted, with the counts its question told: a yes picks nothing. After a yes and after a no the levels are read again, so a question asked once more tells what it holds now. */
  const deleteName = async (name: NamedRow, told: NameHolds) => {
    setNames((h) => ({ ...h, saving: true, said: NOTHING_SAID }));
    const counts = NAME_COUNTS[name.level].map((count) => `${count}=${told[count]}`).join('&');
    const a = await askRoute(`${nameUrl(name)}?${counts}`, { method: 'DELETE' });
    setNames((h) => (a.kind === 'yes' ? { ...NOTHING_HELD, said: { kind: 'deleted' } } : refusedIn(h, a)));
    setWrites((n) => n + 1);
  };

  // A project saved opens the blank objective row with that project picked — the route's own id — so the kick-off is one flow.
  const saveProject = async () => {
    setBlankSaving(true);
    setBlankRefused(null);
    const a = await askRoute(PROJECTS_URL, { method: 'POST', ...json({ name: projectBlank.name }) });
    setBlankSaving(false);
    if (a.kind !== 'yes') {
      setBlankRefused(refusedOf(a));
      return;
    }
    const id = typeof a.body === 'object' && a.body !== null ? (a.body as { id?: unknown }).id : undefined;
    closeBlank();
    setWrites((n) => n + 1);
    if (typeof id !== 'string') return;
    setObjectiveBlank({ ...EMPTY_OBJECTIVE_BLANK, project: id });
    setAdding('objective');
  };

  const saveObjective = async () => {
    setBlankSaving(true);
    setBlankRefused(null);
    const a = await askRoute(OBJECTIVES_URL, { method: 'POST', ...json({ project: objectiveBlank.project, objective: objectiveBlank.objective, descriptions: objectiveBlank.descriptions }) });
    setBlankSaving(false);
    if (a.kind !== 'yes') {
      setBlankRefused(refusedOf(a));
      return;
    }
    closeBlank();
    setWrites((n) => n + 1);
  };

  const pickStatus = async (id: string, status: ObjectiveStatus) => {
    setPicks((m) => new Map(m).set(id, status));
    setRowRefused((m) => without(m, id));
    const a = await askRoute(objectiveUrl(id), { method: 'PATCH', ...json({ status }) });
    if (a.kind === 'yes') {
      setWrites((n) => n + 1);
      return;
    }
    setPicks((m) => without(m, id));
    setRowRefused((m) => new Map(m).set(id, refusedOf(a)));
  };

  const closeLines = useCallback(() => {
    setAddingLines(false);
    setLineBlank(EMPTY_DESCRIPTION_BLANK);
    setLineRefused(null);
  }, []);

  const saveLines = async () => {
    setLineSaving(true);
    setLineRefused(null);
    const a = await askRoute(`${objectiveUrl(lineBlank.objective)}/descriptions`, { method: 'POST', ...json({ descriptions: lineBlank.descriptions }) });
    setLineSaving(false);
    if (a.kind !== 'yes') {
      setLineRefused(refusedOf(a));
      return;
    }
    closeLines();
    setWrites((n) => n + 1);
  };

  const closeLine = useCallback(() => {
    setOpenLine(null);
    setTaskPicked('');
    setTaskRefused(null);
  }, []);

  /** A line's Task cell pressed: its row opens and the levels are read again — the pick lists the tasks logged since — and pressed again it closes. While a write runs its line stays open, so its answer is said under it. */
  const pressLine = (id: string) => {
    if (taskSaving) return;
    const open = openLine !== id;
    closeLine();
    if (!open) return;
    setOpenLine(id);
    setWrites((n) => n + 1);
  };

  /** A task put on the opened line (PUT), or taken off it (DELETE): after a yes the pick is cleared and the levels are read again; a refusal is said under the line. */
  const writeLineTask = async (method: 'PUT' | 'DELETE', key: string) => {
    if (openLine === null) return;
    setTaskSaving(true);
    setTaskRefused(null);
    const a = await askRoute(lineTaskUrl(openLine, key), { method });
    setTaskSaving(false);
    if (a.kind !== 'yes') {
      setTaskRefused(refusedOf(a));
      return;
    }
    setTaskPicked('');
    setWrites((n) => n + 1);
  };

  return (
    <ObjectivesView
      read={read}
      zone={zone}
      filters={filters}
      onFilters={setFilters}
      sort={sort}
      onSort={setSort}
      openFilter={openFilter}
      onOpenFilter={setOpenFilter}
      adding={adding}
      onToggleProject={() => toggle('project')}
      onToggleObjective={() => toggle('objective')}
      onToggleNames={() => toggle('names')}
      names={{
        held: names,
        onPick: (name) => setNames({ ...NOTHING_HELD, picked: name.id, typed: name.name }),
        onType: (typed) => setNames((h) => ({ ...h, typed, said: NOTHING_SAID })),
        onSave: (name) => void saveName(name),
        onAsk: () => setNames((h) => ({ ...h, asked: true, said: NOTHING_SAID })),
        onKeep: () => setNames((h) => ({ ...h, asked: false })),
        onYes: (name, told) => void deleteName(name, told),
        onClose: closeBlank,
      }}
      projectBlank={projectBlank}
      onProjectBlank={setProjectBlank}
      objectiveBlank={objectiveBlank}
      onObjectiveBlank={setObjectiveBlank}
      blankRefused={blankRefused}
      blankSaving={blankSaving}
      onSaveProject={() => void saveProject()}
      onSaveObjective={() => void saveObjective()}
      onCancelBlank={closeBlank}
      picks={picks}
      rowRefused={rowRefused}
      onPickStatus={(id, status) => void pickStatus(id, status)}
      lineFilters={lineFilters}
      onLineFilters={setLineFilters}
      lineSort={lineSort}
      onLineSort={setLineSort}
      lineOpenFilter={lineOpenFilter}
      onLineOpenFilter={setLineOpenFilter}
      addingLines={addingLines}
      onToggleLines={() => (addingLines ? closeLines() : setAddingLines(true))}
      lineBlank={lineBlank}
      onLineBlank={setLineBlank}
      lineRefused={lineRefused}
      lineSaving={lineSaving}
      onSaveLines={() => void saveLines()}
      onCancelLines={closeLines}
      openLine={openLine}
      onOpenLine={pressLine}
      onCloseLine={closeLine}
      taskPicked={taskPicked}
      onTaskPicked={setTaskPicked}
      taskSaving={taskSaving}
      taskRefused={taskRefused}
      onPutTask={() => void writeLineTask('PUT', taskPicked)}
      onTakeOffTask={(key) => void writeLineTask('DELETE', key)}
    />
  );
}
