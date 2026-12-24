/**
 * HistoryPanel — WORKLOG-01e (Alex, 2026-12-24): THE PANEL UNDER "load the past", above the Work log (src/components/worklog/WorkLogTable.tsx).
 *
 * Two steps, numbered: the command git runs, in a mono, tinted block with "copy", and the line on a main branch of another name; then the box the
 * file it makes is chosen in, shut while a file is read or loaded. Under them, what is said of the file chosen — one of six: nothing yet; it is
 * being read; what it holds and what of it is new, with "load it", shut when nothing is new; the same while it loads; what was loaded; or its
 * refusal, in red. Pressing the box lets go of the file chosen before, so the same file made again is a choice again: a browser says nothing of a
 * file chosen twice over in one box.
 * Drawn from its props alone, as GitHub's panel is — every read and write is the caller's. Its words and its command are
 * src/lib/worklog/historyWords.ts; nothing is read here from src/lib/worklog/history.ts, which reaches node:crypto (the browser's bundle cannot).
 */

'use client';

import { chipClass as chip } from '@/components/table/DataTable';
import {
  CHOOSE_FILE_WORDS, COMMAND_LINE_WORDS, FILE_READING_WORDS, HISTORY_COMMAND, LOADING_WORDS, LOAD_IT_WORDS, LOAD_PAST_TITLE, OTHER_BRANCH_WORDS,
  inFileWords, isNothingNew, loadedWords, newToLogWords, type HistoryCheck, type HistoryLoaded,
} from '@/lib/worklog/historyWords';
import { COPIED_WORDS, COPY_WORDS, NOT_COPIED_WORDS } from '@/lib/worklog/worklogWords';

/** What the panel is told of the file chosen: none yet; being checked; checked (the answer); loading (the check's answer stands); loaded (the two counts); refused (in words). */
export type PastSaid =
  | { readonly kind: 'none' }
  | { readonly kind: 'checking' }
  | { readonly kind: 'checked'; readonly check: HistoryCheck }
  | { readonly kind: 'loading'; readonly check: HistoryCheck }
  | { readonly kind: 'loaded'; readonly loaded: HistoryLoaded }
  | { readonly kind: 'refused'; readonly words: string };

export interface HistoryPanelProps {
  readonly said: PastSaid;
  /** The file chosen — null when the box holds none. */
  readonly onChoose: (file: File | null) => void;
  readonly onLoad: () => void;
  /** The command's copy: null until it is asked for, then whether the browser took it. */
  readonly copied: boolean | null;
  readonly onCopy: () => void;
}

/** The command's own block: mono and tinted, as GitHub's panel boxes an address, and broken anywhere. Typed whole. */
const COMMAND_BLOCK = 'block font-mono text-[11px] text-text-primary bg-bg-row border border-border rounded px-1.5 py-1 break-all';

export function HistoryPanel({ said, onChoose, onLoad, copied, onCopy }: HistoryPanelProps) {
  return (
    <section className="space-y-2 rounded border border-border bg-white p-3 text-xs" data-worklog-past>
      <h3 className="text-sm font-semibold text-text-primary" data-worklog-past-title>{LOAD_PAST_TITLE}</h3>
      <ol className="list-decimal space-y-1.5 pl-5" data-worklog-past-lines>
        <li data-worklog-past-line="command">
          <div className="space-y-1">
            <p>{COMMAND_LINE_WORDS}</p>
            <code className={COMMAND_BLOCK} data-worklog-past-command>{HISTORY_COMMAND}</code>
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" className={chip} onClick={onCopy} data-worklog-past-copy>{copied === true ? COPIED_WORDS : COPY_WORDS}</button>
              {copied === false && <span className="text-brand-red" data-worklog-past-not-copied>{NOT_COPIED_WORDS}</span>}
            </div>
            <p className="text-text-muted" data-worklog-past-branch>{OTHER_BRANCH_WORDS}</p>
          </div>
        </li>
        <li data-worklog-past-line="file">
          <label className="inline-flex flex-wrap items-center gap-1.5">
            <span>{CHOOSE_FILE_WORDS}</span>
            <input
              type="file"
              accept=".txt,text/plain"
              disabled={said.kind === 'checking' || said.kind === 'loading'}
              onClick={(e) => { e.currentTarget.value = ''; onChoose(null); }}
              onChange={(e) => onChoose(e.target.files?.[0] ?? null)}
              data-worklog-past-file
            />
          </label>
        </li>
      </ol>
      {said.kind === 'checking' && <p className="text-text-muted" data-worklog-past-checking>{FILE_READING_WORDS}</p>}
      {(said.kind === 'checked' || said.kind === 'loading') && (
        <div className="space-y-1.5">
          <p className="text-text-primary" data-worklog-past-in-file>{inFileWords(said.check)}</p>
          <p className="text-text-primary" data-worklog-past-new>{newToLogWords(said.check)}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={chip} disabled={said.kind === 'loading' || isNothingNew(said.check)} aria-busy={said.kind === 'loading'} onClick={onLoad} data-worklog-past-load>{LOAD_IT_WORDS}</button>
            {said.kind === 'loading' && <span className="text-text-muted" data-worklog-past-loading>{LOADING_WORDS}</span>}
          </div>
        </div>
      )}
      {said.kind === 'loaded' && <p className="font-semibold text-text-primary" data-worklog-past-loaded>{loadedWords(said.loaded)}</p>}
      {said.kind === 'refused' && <p className="text-brand-red" data-worklog-past-refused>{said.words}</p>}
    </section>
  );
}
