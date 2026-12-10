/**
 * FrequencyBox — FREQUENCY'S BOX on the time sheet (SHEET-02, Alex, 2026-11-29 — PART 3: "a one-time row becomes a plan").
 *
 * Seven choices: daily · weekly (its days) · monthly on the Nth · monthly on the nth weekday · every N months on the Nth · yearly on a date · every N days (EVERYDAYS-01, 2026-12-10 — six until then). The box
 * holds the pick as FREQUENCY's text — a rule with no clock (ledger.ts frequencyPickRule), read back by frequencyPickOf every time it draws; the
 * rule itself is compiled by the Expenses form's own compiler at the row's clock and day when the row is saved (ledger.ts frequencyRuleOf). Its
 * words are the rule file's. It reads nothing, writes nothing and stores nothing: ColumnBox draws it under FREQUENCY, in the blank row and in an
 * open cell, and hands it what it hands every box — the text, its change, and in an open cell its keys, its leaving and its focus. Its leaving is
 * the whole group's: moving between its own fields is no leaving (a week's second day is picked before anything is saved).
 */

'use client';

import type { FocusEvent, KeyboardEvent } from 'react';
import { BLANK } from '@/lib/budget/format';
import { FREQUENCY_FIELD_WORDS, FREQUENCY_KINDS, FREQUENCY_KIND_WORDS, FREQUENCY_PICK_FIELDS, frequencyPickOf, frequencyPickRule, headWordOf, type FrequencyKind, type FrequencyPick } from '@/lib/operations/ledger';
import { MONTH_WORDS, nthWords } from '@/lib/operations/rruleHelpers';
import { WEEKDAY_LABELS, WEEKDAY_ORDER, type WeekDay } from '../routines/types';

const field = 'px-1 py-0.5 border border-border rounded text-xs bg-white';
const numberField = `${field} w-10 font-mono tabular-nums`;
/** The nth of a monthly weekday the box offers — the first four and the last. */
const NTHS = ['1', '2', '3', '4', '-1'] as const;

export interface FrequencyBoxProps {
  /** FREQUENCY's text — the pick as a rule with no clock; '' when none is picked. */
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
  readonly onBlur?: () => void;
  readonly autoFocus?: boolean;
}

export default function FrequencyBox({ value, onChange, onKeyDown, onBlur, autoFocus }: FrequencyBoxProps) {
  const pick = frequencyPickOf(value);
  const set = (next: FrequencyPick) => onChange(frequencyPickRule(next));
  // The group's leaving — focus gone from every one of its fields, not moved between two of them.
  const leave = (e: FocusEvent<HTMLElement>) => {
    if (onBlur !== undefined && !e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur();
  };
  const dayOfMonth = (p: FrequencyPick) => <input type="text" inputMode="numeric" value={p.monthDay} onChange={(e) => set({ ...p, monthDay: e.target.value })} maxLength={2} aria-label={FREQUENCY_FIELD_WORDS.monthDay} className={numberField} data-ledger-frequency-month-day />;
  return (
    <span role="group" aria-label={headWordOf('frequency')} className="inline-flex flex-wrap items-center gap-1" data-ledger-expense-box="frequency" onKeyDown={onKeyDown} onBlur={leave}>
      <select value={pick === null ? '' : pick.kind} onChange={(e) => (e.target.value === '' ? onChange('') : set({ ...FREQUENCY_PICK_FIELDS, kind: e.target.value as FrequencyKind }))} aria-label={FREQUENCY_FIELD_WORDS.kind} className={field} autoFocus={autoFocus} data-ledger-frequency-kind>
        <option value="">{BLANK}</option>
        {FREQUENCY_KINDS.map((kind) => <option key={kind} value={kind}>{FREQUENCY_KIND_WORDS[kind]}</option>)}
      </select>
      {pick !== null && pick.kind === 'weekly' && WEEKDAY_ORDER.map((day: WeekDay) => (
        <label key={day} className="inline-flex items-center gap-0.5" data-ledger-frequency-day={day}>
          <input type="checkbox" checked={pick.days.includes(day)} onChange={(e) => set({ ...pick, days: e.target.checked ? [...pick.days, day] : pick.days.filter((d) => d !== day) })} />
          {WEEKDAY_LABELS[day]}
        </label>
      ))}
      {pick !== null && pick.kind === 'monthly_day' && dayOfMonth(pick)}
      {pick !== null && pick.kind === 'monthly_nth' && (
        <>
          <select value={pick.nth} onChange={(e) => set({ ...pick, nth: e.target.value })} aria-label={FREQUENCY_FIELD_WORDS.nth} className={field} data-ledger-frequency-nth>
            {NTHS.map((n) => <option key={n} value={n}>{nthWords(Number(n))}</option>)}
          </select>
          <select value={pick.weekday} onChange={(e) => set({ ...pick, weekday: e.target.value as WeekDay })} aria-label={FREQUENCY_FIELD_WORDS.weekday} className={field} data-ledger-frequency-weekday>
            {WEEKDAY_ORDER.map((day) => <option key={day} value={day}>{WEEKDAY_LABELS[day]}</option>)}
          </select>
        </>
      )}
      {pick !== null && pick.kind === 'every_months' && (
        <>
          <input type="text" inputMode="numeric" value={pick.every} onChange={(e) => set({ ...pick, every: e.target.value })} maxLength={2} aria-label={FREQUENCY_FIELD_WORDS.every} className={numberField} data-ledger-frequency-every />
          {dayOfMonth(pick)}
        </>
      )}
      {pick !== null && pick.kind === 'every_days' && <input type="text" inputMode="numeric" value={pick.every} onChange={(e) => set({ ...pick, every: e.target.value })} maxLength={3} aria-label={FREQUENCY_FIELD_WORDS.everyDays} className={numberField} data-ledger-frequency-every-days />}
      {pick !== null && pick.kind === 'yearly' && (
        <>
          <select value={pick.month} onChange={(e) => set({ ...pick, month: e.target.value })} aria-label={FREQUENCY_FIELD_WORDS.month} className={field} data-ledger-frequency-month>
            {MONTH_WORDS.map((word, i) => <option key={word} value={String(i + 1)}>{word}</option>)}
          </select>
          {dayOfMonth(pick)}
        </>
      )}
    </span>
  );
}
