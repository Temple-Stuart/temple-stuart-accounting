'use client';

/**
 * TimeRowBox (CAL-EDIT, 2026-12-07) — A TIME ROW'S BOX IN ITS CALENDAR PANEL: on /calendar, right under the first card of a Time tile's
 * panel (EventDetailPanel's `box`), the row's WENT — went or skipped — its WHY, HOW IT WENT and WHAT I GOT DONE, and Save, which writes
 * them into that same row of the time sheet by the sheet's own rules.
 *   · IT OPENS AS THE SHEET'S CELLS OPEN (src/lib/hub/timeBox.ts timeBoxOpen). A part the sheet refuses shows what it holds, its controls
 *     disabled and its refusal under it. With no record held, pressing the picked button again unpicks it; with one held, one is always
 *     picked (pickAfter).
 *   · SAVE is disabled while its request is out, or when nothing has changed (timeBoxWrites). Pressed, timeBoxWrites' refusal is said; else
 *     the box is saved through the time sheet's own leaf (cellSaves.ts saveTimeBox — the record's rule and writer, then WHY's) with the clock
 *     read when it is pressed. Saved says so; a refusal is said in its own words — that the rest was saved, when the record was written
 *     first. Whenever anything was written, onSaved runs: the calendar reads the sheet again. Any edit clears the line.
 *   · A row the sheet's answer no longer holds draws one line, and nothing else.
 * It sends no request of its own and stores nothing in the browser: its state is React state. It wears the panel's looks (labelClass, its
 * card, its Row's split) and the day card's (BOX, PUBLISH_BUTTON, SAID, STATE).
 */
import { useState } from 'react';
import { labelClass } from '@/components/hub/EventDetailPanel';
import { BOX, PUBLISH_BUTTON, SAID, STATE } from '@/components/hub/CalendarDayStory';
import { saveTimeBox } from '@/components/workbench/operations/ledger/cellSaves';
import type { TimeTileRow } from '@/lib/hub/mapTimeRows';
import {
  TIME_NOTES_LABEL, TIME_ROW_GONE_WORDS, TIME_SAVED_WORDS, TIME_SAVE_WORDS, TIME_WHAT_HINT, TIME_WHAT_LABEL, TIME_WHY_HINT,
  timeBoxOpen, timeBoxWrites, timeRestSavedWords, type TimeBox,
} from '@/lib/hub/timeBox';
import { WENT_WORD, headWordOf, type LedgerEditing, type LedgerRecording, type LedgerSheetRow, type RecordWent } from '@/lib/operations/ledger';
import { SKIPPED_WORD } from '@/lib/operations/stopRecord';

/** The card, in the panel's own look; each part split from the next as the panel's Row splits its rows. */
const CARD = 'mt-4 rounded-lg border border-border p-3';
const PART = 'border-b border-border py-2';
/** WENT's two buttons: the one picked, and the other. */
const PICKED = 'rounded-full bg-brand-purple px-3 py-1 text-xs font-semibold text-white capitalize disabled:opacity-50';
const NOT_PICKED = 'rounded-full border border-border px-3 py-1 text-xs text-text-muted capitalize hover:bg-bg-row disabled:opacity-50';
/** The two buttons, in order — the sheet's own two words for a record. */
const PICKS: readonly RecordWent[] = [WENT_WORD, SKIPPED_WORD];

/** The pick once a button is pressed — pure: the other button picks its word; the picked one unpicks, unless a record is held, which keeps one picked. */
export function pickAfter(went: RecordWent | null, pressed: RecordWent, held: boolean): RecordWent | null {
  if (went !== pressed) return pressed;
  return held ? went : null;
}

/** The line under Save: Saved, or a refusal in its words. */
type Line = { readonly kind: 'saved' } | { readonly kind: 'said'; readonly words: string };

/** The box of a row the sheet's answer holds. */
function TimeRowCard({ row, recording, editing, onSaved }: { row: LedgerSheetRow; recording: LedgerRecording; editing: LedgerEditing; onSaved: () => void }) {
  const opened = timeBoxOpen(row, recording, editing);
  const [typed, setTyped] = useState<TimeBox>(opened.box);
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState<Line | null>(null);
  const writes = timeBoxWrites(row, recording, opened.box, typed, opened);
  const unchanged = writes.ok && writes.record === null && writes.why === null;
  const held = recording.takes && recording.held !== null;
  const recordShut = opened.recordRefusal !== null;
  const whyShut = opened.whyRefusal !== null;

  /** Any edit: the box takes it, and the line is cleared. */
  const edit = (next: TimeBox): void => {
    setTyped(next);
    setLine(null);
  };

  const save = (): void => {
    if (!writes.ok) {
      setLine({ kind: 'said', words: writes.words });
      return;
    }
    setBusy(true);
    setLine(null);
    void saveTimeBox(row, recording, editing, writes, new Date()).then((saved) => {
      setBusy(false);
      setLine(saved.ok ? { kind: 'saved' } : { kind: 'said', words: saved.recordSaved ? timeRestSavedWords(saved.words) : saved.words });
      if (saved.ok || saved.recordSaved) onSaved();
    });
  };

  return (
    <div className={CARD} data-time-box>
      <div className={`space-y-1 ${PART}`}>
        <div className="flex items-start justify-between gap-3">
          <span className={labelClass}>{headWordOf('went')}</span>
          <span className="flex gap-2">
            {PICKS.map((word) => (
              <button key={word} type="button" data-time-pick={word} aria-pressed={typed.went === word} className={typed.went === word ? PICKED : NOT_PICKED}
                disabled={recordShut} onClick={() => { const went = pickAfter(typed.went, word, held); if (went !== typed.went) edit({ ...typed, went }); }}>{word}</button>
            ))}
          </span>
        </div>
        {opened.recordRefusal !== null && <p className={STATE} data-time-refusal="record">{opened.recordRefusal}</p>}
      </div>
      <div className={`space-y-1 ${PART}`}>
        <p className={labelClass}>{headWordOf('why')}</p>
        <textarea data-time-why rows={2} aria-label={headWordOf('why')} placeholder={TIME_WHY_HINT} className={BOX} value={typed.why} disabled={whyShut}
          onChange={(event) => edit({ ...typed, why: event.target.value })} />
        {opened.whyRefusal !== null && <p className={STATE} data-time-refusal="why">{opened.whyRefusal}</p>}
      </div>
      <div className={`space-y-1 ${PART}`}>
        <p className={labelClass}>{TIME_NOTES_LABEL}</p>
        <textarea data-time-notes rows={4} aria-label={TIME_NOTES_LABEL} className={BOX} value={typed.notes} disabled={recordShut}
          onChange={(event) => edit({ ...typed, notes: event.target.value })} />
      </div>
      <div className={`space-y-1 ${PART}`}>
        <p className={labelClass}>{TIME_WHAT_LABEL}</p>
        <textarea data-time-what rows={3} aria-label={TIME_WHAT_LABEL} placeholder={TIME_WHAT_HINT} className={BOX} value={typed.what} disabled={recordShut}
          onChange={(event) => edit({ ...typed, what: event.target.value })} />
      </div>
      <div className="space-y-1 pt-2">
        <button type="button" data-time-save className={PUBLISH_BUTTON} disabled={busy || unchanged} onClick={save}>{TIME_SAVE_WORDS}</button>
        {line !== null && (line.kind === 'saved'
          ? <p className={STATE} data-time-said>{TIME_SAVED_WORDS}</p>
          : <p className={SAID} role="alert" data-time-said>{line.words}</p>)}
      </div>
    </div>
  );
}

/** A Time tile's box: the row's, while the sheet's answer holds it; one line once it does not. */
export default function TimeRowBox({ time, onSaved }: { time: TimeTileRow; onSaved: () => void }) {
  if (!time.found) return <p className={`mt-4 ${SAID}`} role="alert" data-time-gone>{TIME_ROW_GONE_WORDS}</p>;
  return <TimeRowCard row={time.row} recording={time.recording} editing={time.editing} onSaved={onSaved} />;
}
