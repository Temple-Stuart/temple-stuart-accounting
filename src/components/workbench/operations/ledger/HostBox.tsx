/**
 * HostBox — THE BOX OF A ROW'S HOSTED EVENT on the time sheet (HOST-03, Alex, 2026-12-18).
 *
 * HOST · SPOTS · RSVP BY · INVITE are four columns and ONE box: a cell of any of them opens it, and it holds the row's event whole. The box
 * holds the pick as ONE text (ledger.ts hostPickText), read back by hostPickOf every time it draws, and hands every change back whole as
 * that text. It reads nothing, writes nothing and stores nothing: ColumnBox draws it for an open cell and hands it what it hands every box
 * — the text, its change, its keys, its leaving and its focus — and the column that was clicked.
 *
 * Four fields, each labelled by its own head word. HOST is a choice: none, then the four modes in the order a host is offered them; a
 * change of mode goes through the rule (hostPickSet — Idea and Open empty SPOTS and RSVP BY). SPOTS and RSVP BY are shut unless the mode
 * is RSVP or Apply, and INVITE while nothing is hosted. The focus goes to the field of the column clicked when that field is open, else to
 * HOST's. Its leaving is the whole group's (FrequencyBox's idiom): moving between its own fields is no leaving. Tab from a field that is
 * not the group's last open field is the browser's own, between its fields, and is not handed to the frame; Tab from the last open field,
 * Enter and Esc are handed to the frame as every box hands them. Nothing is cut and nothing is checked here: the rule counts and refuses
 * when the event is saved (ledger.ts hostCellWrite).
 */

'use client';

import type { FocusEvent, KeyboardEvent } from 'react';
import { BLANK } from '@/lib/budget/format';
import { HOST_MODES, HOST_WORDS, type HostMode } from '@/lib/operations/hostedEvents';
import { HOST_BOX_WORDS, HOST_COLUMNS, headWordOf, hostPickOf, hostPickSet, hostPickText, type HostColumn, type HostPick } from '@/lib/operations/ledger';

const field = 'px-1 py-0.5 border border-border rounded text-xs bg-white disabled:bg-bg-row disabled:text-text-faint disabled:cursor-not-allowed';
const numberField = `${field} w-12 font-mono tabular-nums`;

export interface HostBoxProps {
  /** The pick as the box's ONE text (ledger.ts hostPickText). */
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
  readonly onBlur?: () => void;
  readonly autoFocus?: boolean;
  /** The column that was clicked — its field takes the focus when it is open, else HOST's. */
  readonly at: HostColumn;
}

export default function HostBox({ value, onChange, onKeyDown, onBlur, autoFocus, at }: HostBoxProps) {
  const pick = hostPickOf(value);
  if (pick === null) throw new Error(`HostBox: the box holds ${JSON.stringify(value)} — no text it writes`);
  const set = (next: HostPick) => onChange(hostPickText(next));
  /** HOST's choice, through the rule: a mode the box does not offer is this file's error, thrown by name. */
  const pickMode = (raw: string) => {
    if (raw !== '' && !(HOST_MODES as readonly string[]).includes(raw)) throw new Error(`HostBox: ${JSON.stringify(raw)} is no mode the box offers`);
    set(hostPickSet(pick, raw as '' | HostMode));
  };
  // Which fields are open, by the mode: SPOTS and RSVP BY under RSVP and Apply alone; INVITE once anything is hosted; HOST always.
  const limits = pick.mode === 'rsvp' || pick.mode === 'apply';
  const open: Readonly<Record<HostColumn, boolean>> = { host: true, spots: limits, rsvpBy: limits, invite: pick.mode !== '' };
  // The focus: the field of the column clicked when it is open, else HOST's.
  const focused: HostColumn = open[at] ? at : 'host';
  const focus = (column: HostColumn): boolean => autoFocus === true && focused === column;
  // The group's last open field — Tab from it leaves the box, and that Tab is the frame's.
  const opened = HOST_COLUMNS.filter((column) => open[column]);
  const last = opened[opened.length - 1];
  // The keys: Tab between the box's own fields is the browser's, and is not handed on; Tab from the last open field, Enter and Esc are the frame's.
  const keys = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Tab' && !e.shiftKey && (e.target as HTMLElement).dataset.ledgerHostField !== last) return;
    if (onKeyDown !== undefined) onKeyDown(e);
  };
  // The group's leaving — focus gone from every one of its fields, not moved between two of them.
  const leave = (e: FocusEvent<HTMLElement>) => {
    if (onBlur !== undefined && !e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur();
  };
  return (
    <span role="group" aria-label={HOST_BOX_WORDS} className="inline-flex flex-wrap items-center gap-1" data-ledger-expense-box="host" onKeyDown={keys} onBlur={leave}>
      <select value={pick.mode} onChange={(e) => pickMode(e.target.value)} aria-label={headWordOf('host')} className={field} autoFocus={focus('host')} data-ledger-host-field="host">
        <option value="">{BLANK}</option>
        {HOST_MODES.map((mode) => <option key={mode} value={mode}>{HOST_WORDS[mode]}</option>)}
      </select>
      <input type="text" inputMode="numeric" value={pick.spots} onChange={(e) => set({ ...pick, spots: e.target.value })} maxLength={3} placeholder={headWordOf('spots')} aria-label={headWordOf('spots')} disabled={!open.spots} className={numberField} autoFocus={focus('spots')} data-ledger-host-field="spots" />
      <input type="datetime-local" value={pick.rsvpBy} onChange={(e) => set({ ...pick, rsvpBy: e.target.value })} aria-label={headWordOf('rsvpBy')} disabled={!open.rsvpBy} className={field} autoFocus={focus('rsvpBy')} data-ledger-host-field="rsvpBy" />
      <input type="text" value={pick.invite} onChange={(e) => set({ ...pick, invite: e.target.value })} placeholder={headWordOf('invite')} aria-label={headWordOf('invite')} disabled={!open.invite} className={field} autoFocus={focus('invite')} data-ledger-host-field="invite" />
    </span>
  );
}
