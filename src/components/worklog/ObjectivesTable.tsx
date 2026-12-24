/**
 * ObjectivesTable — OBJECTIVES-01a (Alex, 2026-12-24): TASKS IS KICKED OFF BY AN OBJECTIVE — project › objective ›
 * description, typed by hand. Two tables over the work log, in the work log's idiom (the shared table,
 * src/components/table/DataTable.tsx; the chip, the pressed chip, the blank row's tint and the box in a cell as
 * src/components/worklog/WorkLogTable.tsx types them).
 *
 *   · OBJECTIVES — Start Date · End Date · Project · Objective · Descriptions · Status: one row an objective, as GET
 *     /api/worklog/objectives answers them. "+ project" opens a blank row with a box under Project and "save the project"
 *     (POST /api/worklog/projects); a project saved opens the blank objective row with that project picked. "+ objective"
 *     opens a blank row — a pick of the account's projects, a box for the name and a box for its descriptions, one per
 *     line — and "save the objective" (POST /api/worklog/objectives). Status is a select of the two: a pick shows at once
 *     and writes (PATCH /api/worklog/objectives/[id]); a refusal is said under it and the pick is put back.
 *   · DESCRIPTIONS — Project · Objective · No. · Description: one row a line, drawn once the account holds an objective.
 *     "+ description" opens a blank row — a pick of the account's objectives and the same box — and "save the
 *     descriptions" (POST /api/worklog/objectives/[id]/descriptions), shut until an objective is picked: the address is the
 *     objective's own.
 * A chip that would open nothing is shut: both of Objectives' until the read is in, and "+ objective" while the account
 * holds no project. Every refusal is shown in the route's own words, by the field it names; a failed read says so in words,
 * never an empty table. Days are the viewer's own (the time zone read in the browser, as the work log reads it).
 * The words are src/lib/worklog/objectivesWords.ts; the rules are the routes' (src/lib/worklog/objectives.ts — its types
 * alone are read here: it reaches node's crypto, which the browser's bundle cannot read). React state only: nothing stored
 * in the browser.
 */

'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import DataTable, { cellClass as cell, chipClass as chip } from '@/components/table/DataTable';
import type { TableColumn } from '@/lib/table/columns';
import { filterRows, noFilters, type TableFilters } from '@/lib/table/filters';
import { numberKey, sortRows, textKey, type TableSort } from '@/lib/table/sort';
import { BLANK } from '@/lib/table/words';
import type { DescriptionRow, ObjectiveRow, ObjectivesAnswer } from '@/lib/worklog/objectives';
import { dayWords } from '@/lib/worklog/worklogWords';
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
/** A description's words in their cell: they wrap, a long word too — a description reads whole. */
const LINE_WHOLE = 'block whitespace-normal break-words';
/** A blank cell, faint. */
const BLANK_CLASS = 'text-text-faint';

/** The descriptions' box: a row for each line typed — three at least, twelve at most, then it scrolls. */
export const LINES_ROWS_MIN = 3;
export const LINES_ROWS_MAX = 12;
export const linesRowsOf = (typed: string): number => Math.min(LINES_ROWS_MAX, Math.max(LINES_ROWS_MIN, typed.split('\n').length));

/** The three levels as read: still reading, read, or not readable — said in words, never taken as empty. */
export type ObjectivesRead = { readonly kind: 'reading' } | { readonly kind: 'read'; readonly answer: ObjectivesAnswer } | { readonly kind: 'failed'; readonly words: string | null };
/** A refusal in its words, and the field it names when it names one. */
export interface ObjectivesRefused {
  readonly field: string | undefined;
  readonly words: string;
}
/** Which blank row of the Objectives table is open. */
export type ObjectivesAdding = 'project' | 'objective' | null;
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

/** An objective as the table draws it: the row, and its two days in the viewer's zone. */
export interface ObjectiveLine {
  readonly row: ObjectiveRow;
  readonly startDay: string;
  readonly endDay: string;
}
export const objectiveLinesOf = (rows: readonly ObjectiveRow[], zone: string): ObjectiveLine[] => rows.map((row) => ({ row, startDay: dayWords(row.firstAt, zone), endDay: dayWords(row.lastAt, zone) }));

/** The six columns, in order — the words each cell prints, and the CSV's. */
export const OBJECTIVES_TABLE_COLUMNS: readonly TableColumn<ObjectiveLine, ObjectivesColumnKey>[] = [
  { key: 'start', label: objectivesColumnWords('start'), kind: 'value', words: (l) => l.startDay, sortKey: (l) => numberKey(Date.parse(l.row.firstAt)), csv: (l) => l.startDay },
  { key: 'end', label: objectivesColumnWords('end'), kind: 'value', words: (l) => l.endDay, sortKey: (l) => numberKey(Date.parse(l.row.lastAt)), csv: (l) => l.endDay },
  { key: 'project', label: objectivesColumnWords('project'), kind: 'value', words: (l) => l.row.project, sortKey: (l) => textKey(l.row.project), csv: (l) => l.row.project },
  { key: 'objective', label: objectivesColumnWords('objective'), kind: 'text', words: (l) => l.row.name, text: (l) => l.row.name, sortKey: (l) => textKey(l.row.name), csv: (l) => l.row.name },
  { key: 'descriptions', label: objectivesColumnWords('descriptions'), kind: 'value', words: (l) => String(l.row.descriptions), sortKey: (l) => numberKey(l.row.descriptions), csv: (l) => String(l.row.descriptions) },
  { key: 'status', label: objectivesColumnWords('status'), kind: 'value', words: (l) => objectiveStatusWords(l.row.status), sortKey: (l) => numberKey(OBJECTIVE_STATUSES.indexOf(l.row.status)), csv: (l) => objectiveStatusWords(l.row.status) },
];
export const NO_OBJECTIVES_FILTERS: TableFilters = noFilters(OBJECTIVES_TABLE_COLUMNS);

/** The four columns, in order — the words each cell prints, and the CSV's. */
export const DESCRIPTIONS_TABLE_COLUMNS: readonly TableColumn<DescriptionRow, DescriptionsColumnKey>[] = [
  { key: 'project', label: descriptionsColumnWords('project'), kind: 'value', words: (d) => d.project, sortKey: (d) => textKey(d.project), csv: (d) => d.project },
  { key: 'objective', label: descriptionsColumnWords('objective'), kind: 'value', words: (d) => d.objective, sortKey: (d) => textKey(d.objective), csv: (d) => d.objective },
  { key: 'no', label: descriptionsColumnWords('no'), kind: 'value', words: (d) => String(d.no), sortKey: (d) => numberKey(d.no), csv: (d) => String(d.no) },
  { key: 'description', label: descriptionsColumnWords('description'), kind: 'text', words: (d) => d.text, text: (d) => d.text, sortKey: (d) => textKey(d.text), csv: (d) => d.text },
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
  const shownDescriptions = sortRows(filterRows(descriptions, props.lineFilters, DESCRIPTIONS_TABLE_COLUMNS), props.lineSort, DESCRIPTIONS_TABLE_COLUMNS);

  /** A cell of the blank project row: a box under Project, — under every other head. */
  const projectCellOf = (key: ObjectivesColumnKey): ReactNode => (key === 'project'
    ? <input type="text" className={box} value={projectBlank.name} onChange={(e) => props.onProjectBlank({ name: e.target.value })} aria-label={objectivesColumnWords('project')} data-objectives-box="project-name" />
    : blankDash());

  /** A cell of the blank objective row: the pick of a project, the name's box, the descriptions' box; — under the rest. */
  const objectiveCellOf = (key: ObjectivesColumnKey): ReactNode => {
    if (key === 'project') {
      return (
        <select className={projectPick} value={objectiveBlank.project} onChange={(e) => props.onObjectiveBlank({ ...objectiveBlank, project: e.target.value })} aria-label={objectivesColumnWords('project')} data-objectives-box="project">
          <option value="" disabled>{CHOOSE_PROJECT_WORDS}</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      );
    }
    if (key === 'objective') return <input type="text" className={box} value={objectiveBlank.objective} onChange={(e) => props.onObjectiveBlank({ ...objectiveBlank, objective: e.target.value })} aria-label={objectivesColumnWords('objective')} data-objectives-box="objective" />;
    if (key === 'descriptions') return <textarea rows={linesRowsOf(objectiveBlank.descriptions)} className={linesBox} value={objectiveBlank.descriptions} onChange={(e) => props.onObjectiveBlank({ ...objectiveBlank, descriptions: e.target.value })} aria-label={objectivesColumnWords('descriptions')} data-objectives-box="descriptions" />;
    return blankDash();
  };

  const first = adding === null ? undefined : (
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
        <td className={`${cell} tabular-nums`} data-objectives-cell="descriptions">{row.descriptions}</td>
        <td className={cell} data-objectives-cell="status">
          <select className={box} value={pick === undefined ? row.status : pick} disabled={pick !== undefined} onChange={(e) => props.onPickStatus(row.id, e.target.value as ObjectiveStatus)} aria-label={objectivesColumnWords('status')} data-objectives-status-pick>{statusOptions()}</select>
          {refused !== undefined && <span className="block text-brand-red whitespace-normal" data-objectives-row-refused data-objectives-refused-field={refused.field}>{refused.words}</span>}
        </td>
      </tr>
    );
  };

  /** A cell of the blank description row: the pick of an objective, the descriptions' box; — under the rest. */
  const lineCellOf = (key: DescriptionsColumnKey): ReactNode => {
    if (key === 'objective') {
      return (
        <select className={objectivePick} value={lineBlank.objective} onChange={(e) => props.onLineBlank({ ...lineBlank, objective: e.target.value })} aria-label={descriptionsColumnWords('objective')} data-descriptions-box="objective">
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
            <button type="button" className={chip} disabled={props.lineSaving || lineBlank.objective === ''} aria-busy={props.lineSaving} onClick={props.onSaveLines} data-descriptions-blank-save>{SAVE_DESCRIPTIONS_WORDS}</button>
            <button type="button" className={chip} disabled={props.lineSaving} onClick={props.onCancelLines} data-descriptions-blank-cancel>{OBJECTIVES_CANCEL_WORDS}</button>
            {props.lineRefused !== null && <span className="text-brand-red" data-descriptions-blank-refused data-descriptions-refused-field={props.lineRefused.field}>{props.lineRefused.words}</span>}
          </div>
        </td>
      </tr>
    </>
  ) : undefined;

  const renderLine = (d: DescriptionRow) => (
    <tr key={d.id} className="border-t border-border" data-descriptions-row={d.id}>
      <td className={`${cell} text-text-muted`} data-descriptions-cell="project">{d.project}</td>
      <td className={`${cell} font-semibold text-text-primary`} data-descriptions-cell="objective" title={d.objective}>{d.objective}</td>
      <td className={`${cell} tabular-nums`} data-descriptions-cell="no">{d.no}</td>
      {/* The line in a box of its own that wraps: the cells' one-line rule is built after the table class's own for this cell and would win over it, so the words carry theirs themselves. */}
      <td className={`${cell} text-text-primary`} data-descriptions-cell="description"><span className={LINE_WHOLE} data-descriptions-line>{d.text}</span></td>
    </tr>
  );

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
            </>
          )}
          renderRow={renderRow}
          foot={null}
        >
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
/** A write that was not answered in words, said so. */
const refusedOf = (a: Exclude<Answered, { kind: 'yes' }>): ObjectivesRefused => (a.kind === 'refused' ? { field: a.field, words: a.words } : { field: undefined, words: OBJECTIVES_WRITE_FAILED_WORDS });
const without = <V,>(map: ReadonlyMap<string, V>, key: string): ReadonlyMap<string, V> => {
  const next = new Map(map);
  next.delete(key);
  return next;
};
/** The three levels in an answer, or null for an answer not of their shape — read as unreadable, never guessed at. */
export function answerOf(body: unknown): ObjectivesAnswer | null {
  if (typeof body !== 'object' || body === null) return null;
  const { projects, objectives, descriptions } = body as Record<string, unknown>;
  return Array.isArray(projects) && Array.isArray(objectives) && Array.isArray(descriptions) ? (body as ObjectivesAnswer) : null;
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
  const [picks, setPicks] = useState<ReadonlyMap<string, ObjectiveStatus>>(() => new Map());
  const [rowRefused, setRowRefused] = useState<ReadonlyMap<string, ObjectivesRefused>>(() => new Map());
  const [lineFilters, setLineFilters] = useState<TableFilters>(NO_DESCRIPTIONS_FILTERS);
  const [lineSort, setLineSort] = useState<TableSort<DescriptionsColumnKey> | null>(null);
  const [lineOpenFilter, setLineOpenFilter] = useState<DescriptionsColumnKey | null>(null);
  const [addingLines, setAddingLines] = useState(false);
  const [lineBlank, setLineBlank] = useState<DescriptionBlank>(EMPTY_DESCRIPTION_BLANK);
  const [lineRefused, setLineRefused] = useState<ObjectivesRefused | null>(null);
  const [lineSaving, setLineSaving] = useState(false);

  // The viewer's own time zone, read in the browser (as the work log reads it, WorkLogTable.tsx).
  useEffect(() => setZone(Intl.DateTimeFormat().resolvedOptions().timeZone), []);

  // The three levels, read on mount and after every write; the rows read stay drawn while the next read runs.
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
  }, []);

  /** A chip pressed: its row opens, the other's closes; pressed again, its own closes. */
  const toggle = (row: 'project' | 'objective') => {
    const open = adding !== row;
    closeBlank();
    if (open) setAdding(row);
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
    />
  );
}
