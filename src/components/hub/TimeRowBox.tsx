'use client';

/**
 * TimeRowBox (CAL-EDIT, 2026-12-07) — A TIME ROW'S BOX IN ITS CALENDAR PANEL: on /calendar, under the first card of a Time tile's panel
 * (EventDetailPanel's `box`), the row's parts in TIME_BOX_PARTS' order (timeBox.ts), each under its column's head word — Attendance Status
 * (went or skipped), Purpose, Reflection, Rating (five stars), Description (the cell as the sheet prints it: read, never typed) and Actual
 * Cost (dollars, its "$" drawn beside the box) — then Save, which writes them into that same row of the time sheet by the sheet's own rules.
 * EVENTBOX-01 (2026-12-23) gave it the time table's titles: until then it drew WENT, WHY, HOW IT WENT and WHAT I GOT DONE, the last two under
 * labels of its own and WHAT I GOT DONE typed in a box, that box and WHY's each with a hint.
 *   · IT OPENS AS THE SHEET'S CELLS OPEN (timeBoxOpen). A part the sheet refuses shows what it holds, its controls disabled, its refusal under
 *     it. With no record held a pick pressed again unpicks; with one, it stays (pickAfter). A star is the rating; pressed again, none (starsAfter).
 *   · SAVE is disabled while its request is out, or with nothing changed (timeBoxWrites). Pressed, that refusal is said; else the box is saved
 *     through the time sheet's own leaf (cellSaves.ts saveTimeBox), the clock read then: Saved, or a refusal in its words — the rest saved, when
 *     the record was. Whenever anything was written, onSaved runs: the calendar reads the sheet again. Any edit clears the line. A row the
 *     sheet's answer no longer holds draws one line. It sends no request of its own and stores nothing in the browser: its state is React
 * state. It wears the panel's looks (labelClass, its card, its Row's split) and the day card's (BOX, PUBLISH_BUTTON, SAID, STATE).
 */
import { useState } from 'react';
import { labelClass } from '@/components/hub/EventDetailPanel';
import { BOX, PUBLISH_BUTTON, SAID, STATE } from '@/components/hub/CalendarDayStory';
import { saveTimeBox } from '@/components/workbench/operations/ledger/cellSaves';
import type { TimeTileRow } from '@/lib/hub/mapTimeRows';
import {
  TIME_ROW_GONE_WORDS, TIME_SAVED_WORDS, TIME_SAVE_WORDS, TIME_STARS,
  starsAfter, timeBoxOpen, timeBoxWrites, timeRestSavedWords, timeStarWords, type TimeBox,
} from '@/lib/hub/timeBox';
import { WENT_WORD, headWordOf, type LedgerEditing, type LedgerRecording, type LedgerSheetRow, type RecordWent } from '@/lib/operations/ledger';
import { SKIPPED_WORD } from '@/lib/operations/stopRecord';

/** The card, in the panel's own look; each part split from the next as the panel's Row splits its rows. */
const CARD = 'mt-4 rounded-lg border border-border p-3';
const PART = 'border-b border-border py-2';
/** WENT's two buttons: the one picked, and the other; the rating's stars, gold up to the rating and not above it; then the two buttons in order — the sheet's own two words for a record. */
const PICKED = 'rounded-full bg-brand-purple px-3 py-1 text-xs font-semibold text-white capitalize disabled:opacity-50';
const NOT_PICKED = 'rounded-full border border-border px-3 py-1 text-xs text-text-muted capitalize hover:bg-bg-row disabled:opacity-50';
const STAR_ON = 'text-lg leading-none text-brand-gold disabled:opacity-50'; const STAR_OFF = 'text-lg leading-none text-border hover:text-brand-gold disabled:opacity-50';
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
        <textarea data-time-why rows={2} aria-label={headWordOf('why')} className={BOX} value={typed.why} disabled={whyShut}
          onChange={(event) => edit({ ...typed, why: event.target.value })} />
        {opened.whyRefusal !== null && <p className={STATE} data-time-refusal="why">{opened.whyRefusal}</p>}
      </div>
      <div className={`space-y-1 ${PART}`}>
        <p className={labelClass}>{headWordOf('notes')}</p>
        <textarea data-time-notes rows={3} aria-label={headWordOf('notes')} className={BOX} value={typed.notes} disabled={recordShut}
          onChange={(event) => edit({ ...typed, notes: event.target.value })} />
      </div>
      <div className={`space-y-1 ${PART}`}>
        <div className="flex items-center justify-between gap-3">
          <span className={labelClass}>{headWordOf('stars')}</span>
          <span role="group" aria-label={headWordOf('stars')} data-time-stars={typed.stars} className="flex gap-0.5">
            {TIME_STARS.map((star) => (
              <button key={star} type="button" data-time-star={star} aria-label={timeStarWords(star)} title={timeStarWords(star)} aria-pressed={typed.stars.trim() === String(star)}
                className={typed.stars.trim() !== '' && Number(typed.stars) >= star ? STAR_ON : STAR_OFF} disabled={recordShut}
                onClick={() => edit({ ...typed, stars: starsAfter(typed.stars, star) })}>★</button>
            ))}
          </span>
        </div>
      </div>
      <div className={PART}>
        <p className={labelClass}>{headWordOf('what')}</p>
        <p className="mt-1 text-sm text-text-primary" data-time-what>{opened.what}</p>
      </div>
      <div className={PART}>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <p className={labelClass}>{headWordOf('actual')}</p>
            <span className="relative block">
              <span aria-hidden className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-sm text-text-muted">$</span>
              <input type="text" inputMode="decimal" data-time-actual aria-label={headWordOf('actual')} className={`${BOX} pl-5`} value={typed.actual} disabled={recordShut}
                onChange={(event) => edit({ ...typed, actual: event.target.value })} />
            </span>
          </div>
        </div>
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
