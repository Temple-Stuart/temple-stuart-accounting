'use client';

/**
 * homePicks — WHAT IS PICKED ON /home BESIDE ITS DATES (DASH-08, 2027-01-01). The page's band and its main are mounted apart
 * (src/components/answers/AnswersClient.tsx), so neither can hand the other what was pressed in it. A pick is held here instead, once for the page:
 * whoever draws by it is told when it changes, wherever they stand.
 *
 * THREE PICKS, each one of a few words, and the first of them until another is picked:
 *   · useAmounts — whether the page's amounts are drawn. The eye in the band turns it (HomeBandButtons.tsx), and a hidden chart too (WorthChart.tsx).
 *   · useReportView — the statements over the dates as a whole, or by month (HomeReport.tsx).
 *   · useExportPanel — off while the page has no statements to take, then shut, or open.
 * The first two are kept by the browser, each as its one word under its own name, for the next visit: no amount is, and nothing is sent. The third is
 * kept nowhere.
 * DASH-09 (2027-01-02): A FOURTH PICK, useReportAsked — what a number of a book's page asks the card of statements for (HomeTop.tsx picks it,
 * HomeReport.tsx answers it and puts it back to nothing). It is kept nowhere either.
 *
 * THE BROWSER IS ASKED ONCE, when somebody first draws by a pick, and never by the server, which draws the first word. A word it holds that is none
 * of the pick's is nothing kept. Another tab of the page is followed: what it picks is picked here, and what it takes away is the first word
 * again. That is listened for only while somebody draws by the pick: when the last one leaves, the listener goes and so does the word held, and
 * the next one to come asks the browser again.
 *
 * A BROWSER THAT WILL NOT SAY OR WILL NOT KEEP — its storage can be shut or full — is said in its console with its error. The pick is then the page's
 * alone, and lasts no longer than the page does.
 *
 * The shell's own file: no registry row.
 */
import { useSyncExternalStore } from 'react';
import { REPORT_ASKS, REPORT_VIEW_KEYS } from '@/lib/home/homeReport';

/** What a pick answers: the word it is on, and the way to pick another. */
export type Picked<Word extends string> = readonly [Word, (word: Word) => void];

/** One pick: the name the browser keeps it under — null, kept nowhere — and its words, the first of them at first. */
function pickOf<Word extends string>(name: string | null, words: readonly [Word, ...Word[]]): () => Picked<Word> {
  const [first] = words;
  const drawers = new Set<() => void>();
  /** The word it is on — null until the browser was asked. */
  let held: Word | null = null;

  /** What the browser holds, as a word of this pick's: one that is none of them is nothing kept. */
  const wordOf = (kept: string | null): Word => {
    const word = words.find((one) => one === kept);
    return word === undefined ? first : word;
  };
  const asked = (): Word => {
    if (name === null) return first;
    try {
      return wordOf(window.localStorage.getItem(name));
    } catch (error) {
      console.error(`This browser will not say what it keeps under ${name}.`, error);
      return first;
    }
  };
  const now = (): Word => {
    if (held === null) held = asked();
    return held;
  };
  const turn = (word: Word): void => {
    held = word;
    for (const tell of drawers) tell();
  };
  const pick = (word: Word): void => {
    if (name !== null) {
      try {
        window.localStorage.setItem(name, word);
      } catch (error) {
        console.error(`This browser will not keep ${name}.`, error);
      }
    }
    turn(word);
  };
  /** Another tab kept a word under this name, or took it away. */
  const follow = ({ key, newValue }: StorageEvent): void => { if (key === name) turn(wordOf(newValue)); };
  const drawBy = (tell: () => void): (() => void) => {
    if (name !== null && drawers.size === 0) window.addEventListener('storage', follow);
    drawers.add(tell);
    return () => {
      drawers.delete(tell);
      if (drawers.size > 0) return;
      if (name !== null) window.removeEventListener('storage', follow);
      held = null;
    };
  };

  return function usePick() {
    return [useSyncExternalStore(drawBy, now, () => first), pick];
  };
}

/** Whether the page's amounts are drawn, in its panels too. */
export const useAmounts = pickOf('ts-dashboard-amounts', ['shown', 'hidden']);
/** The statements' view, in the card's own words for it. */
export const useReportView = pickOf('ts-dashboard-view', REPORT_VIEW_KEYS);
/** The panel the band's Export opens: off while no statements stand on the page. */
export const useExportPanel = pickOf(null, ['off', 'shut', 'open']);
/** DASH-09 (2027-01-02): what a number asks the card of statements for: nothing, until one is pressed. */
export const useReportAsked = pickOf(null, REPORT_ASKS);
