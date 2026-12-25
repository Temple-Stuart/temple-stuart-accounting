/**
 * NamesPanel — OBJECTIVES-01c (Alex, 2026-12-25): THE PANEL UNDER "rename or delete", in the Objectives table
 * (src/components/worklog/ObjectivesTable.tsx).
 *
 * One pick of every name the three levels hold: the projects, the objectives, the descriptions, each level in the read's own
 * order. Once a name is picked, a box with its words; "save the name", shut while the words are the saved ones; and "delete".
 * "delete" asks before anything goes: a question in red — what goes with the name, what stays — with "yes, delete it" and
 * "keep it". What the question counts is counted from the read it is drawn from, and those are the counts a yes hands back.
 * Beside the chips, what came of the last write. While a write runs every control is shut. "close" is always there.
 *
 * The name picked is looked up among the names as they are read NOW: one that is gone is no pick, and no other name is shown
 * in its place. Drawn from its props alone, as the history panel is (src/components/worklog/HistoryPanel.tsx) — every read
 * and write is the caller's. Its words are src/lib/worklog/namesWords.ts. Of the levels' answer it reads the types alone
 * (src/lib/worklog/lineTasks.ts), and of src/lib/worklog/names.ts and objectives.ts nothing: they reach node's crypto, which
 * the browser's bundle cannot.
 */

'use client';

import { chipClass as chip } from '@/components/table/DataTable';
import type { LinesAnswer } from '@/lib/worklog/lineTasks';
import {
  CHOOSE_NAME_WORDS, CLOSE_NAMES_WORDS, DELETE_NAME_WORDS, KEEP_NAME_WORDS, NAMED_LEVELS, NAMES_TITLE, NAME_BOX_WORDS, NAME_DELETED_WORDS, NAME_GROUP_WORDS, NAME_SAVED_WORDS,
  SAVE_NAME_WORDS, YES_DELETE_WORDS, deleteQuestionWords, descriptionPickWords, type NameHolds, type NamedLevel,
} from '@/lib/worklog/namesWords';
import { objectivePickWords } from '@/lib/worklog/objectivesWords';
import { SAVING_WORDS } from '@/lib/worklog/worklogWords';

// ─── the names, and what each holds ──────────────────────────────────────────

/** A name of the three levels: its level, its row's id, its words as they are saved, and its words in the pick. */
export interface NamedRow {
  readonly level: NamedLevel;
  readonly id: string;
  readonly name: string;
  readonly pick: string;
}

/** The levels as read → every name, coarse to fine, each level in the read's own order. */
export const namesOf = (answer: LinesAnswer): NamedRow[] => [
  ...answer.projects.map((p): NamedRow => ({ level: 'project', id: p.id, name: p.name, pick: p.name })),
  ...answer.objectives.map((o): NamedRow => ({ level: 'objective', id: o.id, name: o.name, pick: objectivePickWords(o.project, o.name) })),
  ...answer.descriptions.map((d): NamedRow => ({ level: 'description', id: d.id, name: d.text, pick: descriptionPickWords(d.project, d.objective, d.no, d.text) })),
];

/** A name → what it holds, counted from the same read: the objectives and the descriptions under it, and the tasks on its lines — a task on two of them once. */
export function nameHoldsOf(answer: LinesAnswer, { level, id }: Pick<NamedRow, 'level' | 'id'>): NameHolds {
  const objectives = level === 'project' ? answer.objectives.filter((o) => o.projectId === id).map((o) => o.id) : [];
  const under = level === 'objective' ? [id] : objectives;
  const lines = answer.descriptions.filter((d) => (level === 'description' ? d.id === id : under.includes(d.objectiveId)));
  return {
    objectives: objectives.length,
    descriptions: level === 'description' ? 0 : lines.length,
    tasks: new Set(lines.flatMap((d) => d.tasks.map((t) => t.key))).size,
  };
}

// ─── the panel ───────────────────────────────────────────────────────────────

/** What came of the last write: nothing to say; saved; deleted; or a refusal, in its words. */
export type NameSaid = { readonly kind: 'none' } | { readonly kind: 'saved' } | { readonly kind: 'deleted' } | { readonly kind: 'refused'; readonly words: string };

/** What the panel holds, one piece: the id picked ('' for none), the words typed, whether the delete is asked, whether a write runs, and what came of the last. */
export interface NamesHeld {
  readonly picked: string;
  readonly typed: string;
  readonly asked: boolean;
  readonly saving: boolean;
  readonly said: NameSaid;
}
export const NOTHING_SAID: NameSaid = { kind: 'none' };
export const NOTHING_HELD: NamesHeld = { picked: '', typed: '', asked: false, saving: false, said: NOTHING_SAID };

export interface NamesPanelProps {
  /** The levels as read now, or null while they are not. */
  readonly answer: LinesAnswer | null;
  readonly held: NamesHeld;
  readonly onPick: (name: NamedRow) => void;
  readonly onType: (typed: string) => void;
  readonly onSave: (name: NamedRow) => void;
  /** "delete" pressed: the question; "keep it": no question. */
  readonly onAsk: () => void;
  readonly onKeep: () => void;
  /** "yes, delete it": the name, and the counts the question told. */
  readonly onYes: (name: NamedRow, told: NameHolds) => void;
  readonly onClose: () => void;
}

/** The pick of a name, wide enough that a description's words are read; and the box its words are changed in. Each typed whole. */
const namePick = 'min-w-[16rem] max-w-full px-1 py-0.5 border border-border rounded text-xs bg-white';
const nameBox = 'block w-full max-w-[64rem] px-1 py-0.5 border border-border rounded text-xs bg-white';
/** The shared table's chip (DataTable.tsx chipClass), in red: the one that takes a name away. Typed whole. */
const redChip = 'px-2 py-0.5 border border-brand-red/40 text-brand-red rounded hover:bg-brand-red/10 text-xs disabled:opacity-50';

export function NamesPanel({ answer, held, onPick, onType, onSave, onAsk, onKeep, onYes, onClose }: NamesPanelProps) {
  const names = answer === null ? [] : namesOf(answer);
  const picked = names.find((n) => n.id === held.picked);
  const pick = (id: string) => {
    const next = names.find((n) => n.id === id);
    if (next !== undefined) onPick(next);
  };
  /** The question, once it is asked: what the name picked holds in this read — told in its words, and handed back by a yes. */
  const question = (name: NamedRow, told: NameHolds) => (
    <div className="flex flex-wrap items-center gap-2" data-names-asked>
      <p className="text-brand-red" data-names-question>{deleteQuestionWords(name.level, name.pick, told)}</p>
      <button type="button" className={redChip} disabled={held.saving} onClick={() => onYes(name, told)} data-names-yes>{YES_DELETE_WORDS}</button>
      <button type="button" className={chip} disabled={held.saving} onClick={onKeep} data-names-keep>{KEEP_NAME_WORDS}</button>
    </div>
  );
  return (
    <section className="space-y-2 rounded border border-border bg-white p-3 text-xs" aria-busy={held.saving} data-names>
      <h3 className="text-sm font-semibold text-text-primary" data-names-title>{NAMES_TITLE}</h3>
      <select className={namePick} value={picked === undefined ? '' : picked.id} disabled={held.saving} onChange={(e) => pick(e.target.value)} aria-label={CHOOSE_NAME_WORDS} data-names-pick>
        <option value="" disabled>{CHOOSE_NAME_WORDS}</option>
        {NAMED_LEVELS.map((level) => {
          const own = names.filter((n) => n.level === level);
          return own.length > 0 && (
            <optgroup key={level} label={NAME_GROUP_WORDS[level]} data-names-group={level}>
              {own.map((n) => <option key={n.id} value={n.id}>{n.pick}</option>)}
            </optgroup>
          );
        })}
      </select>
      {picked !== undefined && <input type="text" className={nameBox} value={held.typed} disabled={held.saving} onChange={(e) => onType(e.target.value)} aria-label={NAME_BOX_WORDS} data-names-box />}
      <div className="flex flex-wrap items-center gap-2" data-names-chips>
        {picked !== undefined && (
          <>
            <button type="button" className={chip} disabled={held.saving || held.typed === picked.name} onClick={() => onSave(picked)} data-names-save>{SAVE_NAME_WORDS}</button>
            <button type="button" className={chip} disabled={held.saving} onClick={onAsk} data-names-delete>{DELETE_NAME_WORDS}</button>
          </>
        )}
        <button type="button" className={chip} disabled={held.saving} onClick={onClose} data-names-close>{CLOSE_NAMES_WORDS}</button>
        {held.saving && <span className="text-text-muted" data-names-saving>{SAVING_WORDS}</span>}
        {held.said.kind === 'saved' && <span className="text-text-muted" data-names-saved>{NAME_SAVED_WORDS}</span>}
        {held.said.kind === 'deleted' && <span className="text-text-muted" data-names-deleted>{NAME_DELETED_WORDS}</span>}
        {held.said.kind === 'refused' && <span className="text-brand-red" data-names-refused>{held.said.words}</span>}
      </div>
      {answer !== null && picked !== undefined && held.asked && question(picked, nameHoldsOf(answer, picked))}
    </section>
  );
}
