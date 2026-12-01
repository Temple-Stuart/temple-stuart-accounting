/**
 * Shared types for the Operations Routines surface (Section E).
 *
 * Routine mirrors the operations_routines Prisma model 1:1.
 *
 * Bridgewater framing: routines are the cadence-driven execution layer.
 * Daily reflection, weekly review, quarterly planning — these are the
 * Principles operationalized as recurring evidentiary events. Each
 * scheduled occurrence becomes either:
 *   - A row in operations_routine_completions (success projection), AND
 *     an audit_log row with action_type='operations_routine_completed'
 *   - An audit_log row with action_type='operations_routine_missed'
 *     (no completion row; the absence of a row at expected_at IS the miss)
 *
 * The schema's `routine_completions` table is success-only by design —
 * `completed_at` is NOT NULL. Misses live exclusively in audit_log. This
 * is intentional: completions are the positive-event projection; the
 * audit log is the total evidentiary truth.
 *
 * RRULE expansion is server-side. Per-row `timezone` requires it. The
 * UI never expands RRULE itself; it reads server-computed `next_due_at`
 * and calls /api/operations/routines/[id]/upcoming for forward windows.
 */

import type { StopRole } from '@/lib/operations/stopRole';

export interface Routine {
  id: string;
  user_id: string;
  entity_id: string;
  name: string;
  description: string | null;
  schedule_rrule: string;
  timezone: string;
  next_due_at: string | null;
  last_evaluated_at: string | null;
  last_completed_at: string | null;
  consecutive_completion_streak: number;
  consecutive_miss_streak: number;
  ideal_time_label: string | null;
  fail_threshold_minutes: number;
  start_date: string | null;
  end_date: string | null;
  /** ROW-01 (Alex, 2026-11-29): the days the routine does not happen — @db.Date[], JSON-serialized as ISO strings; the move control hands them to MOVE-01's plan. */
  removed_days: string[];
  /**
   * Intent-window start (HH:MM, interpreted in routine.timezone).
   * Prisma maps @db.Time to a JS Date; this field arrives JSON-serialized as
   * '1970-01-01THH:MM:SS.000Z'. Frontend MUST extract HH:MM via .slice(11, 16)
   * before display or binding to <input type="time">.
   */
  start_time: string | null;
  /**
   * Intent-window end (HH:MM, interpreted in routine.timezone).
   * Same ISO-serialization gotcha as start_time — extract HH:MM via .slice(11, 16).
   */
  end_time: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  // HB-4a/4b: the routine's per-occurrence budget + COA (returned by the API). budget_amount is a
  // Decimal column → JSON-serialized as a string (e.g. "60.00"); null when unset. coa_code is the
  // bare chart_of_accounts.code (e.g. "B-9200") or null.
  budget_amount: string | null;
  coa_code: string | null;
  /** ROLE-01: what kind of stop this routine is on the day card (src/lib/operations/stopRole.ts). */
  role: StopRole;
  /**
   * ONEOFF-01: the routine's place — location text and, when both are stored,
   * a coordinate pair (Decimal → JSON string, like budget_amount). Null is no
   * place; a pair is all-or-nothing (a CHECK in the migration).
   */
  location?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  steps: RoutineStep[];
  /**
   * The content scene this routine has been scenified into, if any.
   * Populated by GET /api/operations/routines (and /[id]) via the
   * content_scene_group include; absent on endpoints that don't include it.
   */
  content_scene_group?: { id: string } | null;
}

/**
 * One ordered sub-step of a routine. Matches operations_routine_steps row 1:1.
 */
export interface RoutineStep {
  id: string;
  routine_id: string;
  user_id: string;
  entity_id: string;
  step_order: number;
  /**
   * Time-of-day (HH:MM, interpreted in parent routine.timezone).
   * Prisma maps @db.Time to a JS Date; this field arrives JSON-serialized as
   * '1970-01-01THH:MM:SS.000Z'. Frontend MUST extract HH:MM via .slice(11, 16)
   * before display or binding to <input type="time">.
   */
  time_of_day: string | null;
  activity: string;
  sub_activity: string | null;
  location: string | null;
  duration_minutes: number | null;
  /**
   * LINES-01: the line's own cost and account. Prisma Decimal → JSON string;
   * null = no amount (blank, never 0). coa_code is a bare chart code or null.
   */
  budget_amount?: string | null;
  coa_code?: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
  /**
   * The content take this step has been take-ified into, if any.
   * Populated by GET /api/operations/routines (and /[id]) via the
   * nested steps→content_scene include; absent on endpoints that
   * don't include it.
   */
  content_scene?: { id: string } | null;
}

export interface RoutineCompletion {
  id: string;
  routine_id: string;
  user_id: string;
  expected_at: string;
  completed_at: string;
  delta_minutes: number;
  notes: string | null;
  created_at: string;
}

/**
 * Hydrated routine for "today's strip" rendering. Joins the next expected
 * occurrence with whether it's been completed or missed already today.
 *
 * status semantics:
 *   - 'pending'   : next_due_at is today and no completion row exists yet
 *   - 'completed' : a completion row exists for today's expected_at
 *   - 'missed'    : an audit_log row with action_type='operations_routine_missed'
 *                   exists for today's expected_at (cron has already evaluated)
 *   - 'upcoming'  : next_due_at is in the future relative to now
 */
export type TodayStatus = 'pending' | 'completed' | 'missed' | 'upcoming';

export interface TodayRoutineEntry {
  routine: Routine;
  expected_at: string;          // today's expected occurrence
  status: TodayStatus;
  completion: RoutineCompletion | null;  // populated if status === 'completed'
}

/** WEEK-01: the words each status shows in — moved from TodaysStrip.tsx (its STATUS_LABEL), the one copy. TASKS-ONE-02 (2026-10-14): TodaysStrip.tsx and the week's WeekCell.tsx, its two readers, are deleted; no screen reads it now (week01.test.ts still pins its words), and it is left unchanged. */
export const TODAY_STATUS_LABEL: Record<TodayStatus, string> = {
  pending: 'pending',
  completed: 'completed',
  missed: 'missed',
  upcoming: 'upcoming',
};

/**
 * WEEK-01: a routine the today read could not place — its zone cannot be read,
 * or its schedule does not parse (the day rules' words, src/lib/budget/days.ts).
 * Listed in the response's `refused`, named on every screen that reads it.
 */
export interface RefusedRoutine {
  routine_id: string;
  name: string;
  reason: string;
  detail: string;
}

/**
 * RRULE form-side shape. The UI compiles structured selections into an
 * RFC 5545 RRULE string under the hood. Users do not write RRULE strings
 * directly (except via the "custom" escape hatch).
 */
/**
 * ONEOFF-01: 'once' — a routine that happens ONE time, on its start_date. It
 * compiles to FREQ=DAILY;COUNT=1 and is anchored on that date (rruleHelpers.ts
 * scheduleAnchor), so it expands to exactly one occurrence through the SAME
 * expansion every other cadence uses. No second path.
 */
export type CadenceMode = 'daily' | 'weekly' | 'monthly_day_of_month' | 'monthly_nth_weekday' | 'once' | 'custom';

export type WeekDay = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU';

/**
 * FORM-01 (Alex, 2026-10-19): DAYS IS ONE CONTROL. The routine form asks which
 * days · what time · how much · which account, nothing about where. The choice
 * is the form's own field (UI state, seeded from the stored rule on open —
 * rruleHelpers.ts formOfRule); the wire fields stay cadence_mode, weekly_byday,
 * the monthly fields and custom_rrule, so the routes are untouched. Every day,
 * Weekdays, Weekends and Pick days compile to the existing FREQ=DAILY or
 * FREQ=WEEKLY;BYDAY rules — no new rule shape.
 */
export type DaysChoice = 'every_day' | 'weekdays' | 'weekends' | 'pick_days' | 'once' | 'monthly' | 'custom';
export const DAYS_CHOICE_ORDER: DaysChoice[] = ['every_day', 'weekdays', 'weekends', 'pick_days', 'once', 'monthly', 'custom'];
export const DAYS_CHOICE_LABELS: Record<DaysChoice, string> = {
  every_day: 'Every day',
  weekdays: 'Weekdays (Mon–Fri)',
  weekends: 'Weekends (Sat–Sun)',
  pick_days: 'Pick days',
  once: 'Once (a date)',
  monthly: 'Monthly',
  custom: 'Custom rule',
};
/** The two monthly shapes the form has always had, under the one "Monthly" choice. */
export type MonthlyKind = 'monthly_day_of_month' | 'monthly_nth_weekday';
export const MONTHLY_KIND_LABELS: Record<MonthlyKind, string> = { monthly_day_of_month: 'on a day of the month', monthly_nth_weekday: 'on the Nth weekday' };
export const WEEKDAYS: readonly WeekDay[] = ['MO', 'TU', 'WE', 'TH', 'FR'];
export const WEEKEND: readonly WeekDay[] = ['SA', 'SU'];

export interface RoutineForm {
  name: string;
  description: string;
  entity_id: string;
  /** FORM-01: the days control's choice — the form's own field; the wire fields below carry the rule. */
  days: DaysChoice;
  cadence_mode: CadenceMode;
  weekly_byday: WeekDay[];           // for weekly mode
  monthly_day_of_month: string;       // for monthly_day_of_month (e.g., "15")
  monthly_nth: string;                // for monthly_nth_weekday (e.g., "1" = first, "-1" = last)
  monthly_weekday: WeekDay;           // for monthly_nth_weekday (e.g., "MO" = Monday)
  custom_rrule: string;               // for custom escape hatch
  byhour: string;                     // "08" — hour-of-day in routine's timezone
  byminute: string;                   // "00" — minute-of-hour
  timezone: string;                   // default 'America/Los_Angeles'
  ideal_time_label: string;           // free-text "morning", "before lunch"
  fail_threshold_minutes: string;     // grace period in minutes before "miss"
  role: StopRole;                     // ROLE-01: what kind of stop; 'none' until set
  start_date: string;                 // YYYY-MM-DD window start; '' = unset (active from creation)
  end_date: string;                   // YYYY-MM-DD window end; '' = unset (never expires)
  start_time: string;                 // HH:MM intent-window start; '' = unset
  end_time: string;                   // HH:MM intent-window end; '' = unset
  is_active: boolean;
  // HB-4a: optional money fields (wired into the form UI in HB-4b). Per-occurrence budget amount
  // as a string ('' = unset → null) + a COA code ('' = none → null). Optional so existing form
  // seeds (DEFAULT_ROUTINE_FORM) and consumers are unaffected until the HB-4b picker lands.
  budget_amount?: string;             // per-occurrence amount; '' = unset
  coa_code?: string;                  // chart_of_accounts.code; '' = none
  // ONEOFF-01: the routine's place. location text; latitude/longitude typed or
  // picked (FindThisPlace) as strings — '' = none; the pair is all-or-nothing.
  location: string;
  latitude: string;
  longitude: string;
  // COALEVELS-01 (2026-11-27): the stop's Location — 'travel' | 'homebase' | null (not said); optional: a body that says
  // nothing of it creates a routine with none, and an edit that says nothing of it leaves what the routine holds. NOT `location`.
  location_class?: string | null;
  // ROWPLACE-01 (Alex, 2026-11-30): the row's CITY · REGION · COUNTRY — one string, as a stay's place is written; optional: a body that says nothing
  // of it creates a routine with none, and an edit that says nothing leaves what it holds; null or blank clears it. NOT `location` (the venue).
  place?: string | null;
  // SHEET-03 (Alex, 2026-11-29): a booking's days — 'YYYY-MM-DD' each, both or neither, covers_to after covers_from, a one-off's alone (the routines
  // routes refuse each by name). Optional: a body that says nothing of them creates a routine with none, and an edit that says nothing leaves what it holds.
  covers_from?: string | null;
  covers_to?: string | null;
  // ONEOFF-01: the lines (LINES-01) a routine is created WITH, so a one-off can
  // be authored whole — "one line $300 / 8150" — in one act. Each line is a
  // routine step; the create route writes them with the routine.
  lines: RoutineLineForm[];
}

/** One line authored with the routine: an activity, and its own amount and account ('' = none). */
export interface RoutineLineForm {
  activity: string;
  budget_amount: string;
  coa_code: string;
  /** ITEMS-01 (Alex, 2026-12-01): the line's own ITEMS — sent by "+ expense" on a recurring row (ledger.ts oneOffBody); absent, none (routineInput.ts parseLineInput). */
  items?: string;
}

export const EMPTY_LINE_FORM: RoutineLineForm = { activity: '', budget_amount: '', coa_code: '' };

export const DEFAULT_ROUTINE_FORM: RoutineForm = {
  name: '',
  description: '',
  entity_id: '',
  days: 'every_day',
  cadence_mode: 'daily',
  weekly_byday: ['MO', 'TU', 'WE', 'TH', 'FR'],
  monthly_day_of_month: '1',
  monthly_nth: '1',
  monthly_weekday: 'MO',
  custom_rrule: '',
  byhour: '08',
  byminute: '00',
  timezone: 'America/Los_Angeles',
  ideal_time_label: '',
  fail_threshold_minutes: '30',
  role: 'none',
  start_date: '',
  end_date: '',
  start_time: '',
  end_time: '',
  is_active: true,
  location: '',
  latitude: '',
  longitude: '',
  lines: [],
};

export const WEEKDAY_LABELS: Record<WeekDay, string> = {
  MO: 'Mon',
  TU: 'Tue',
  WE: 'Wed',
  TH: 'Thu',
  FR: 'Fri',
  SA: 'Sat',
  SU: 'Sun',
};

export const WEEKDAY_ORDER: WeekDay[] = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

export const CADENCE_MODE_LABELS: Record<CadenceMode, string> = {
  daily: 'daily',
  weekly: 'weekly',
  monthly_day_of_month: 'monthly (day of month)',
  monthly_nth_weekday: 'monthly (Nth weekday)',
  once: 'once (a single date)',
  custom: 'custom (raw RRULE)',
};

/**
 * Cadence group buckets for cadence-grouped list rendering.
 * Derived from the RRULE's FREQ component server-side.
 */
export type CadenceGroup = 'once' | 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly' | 'custom';

export const CADENCE_GROUP_LABELS: Record<CadenceGroup, string> = {
  once: 'Once',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
  custom: 'Custom',
};

export const CADENCE_GROUP_ORDER: CadenceGroup[] = [
  'once', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'custom',
];

// ROUTINES-UX-2: display formatter for the per-occurrence budget (a Decimal
// 12,2 JSON-serialized as a string, e.g. "60.00"). Display only — locale
// formatting, no derived figures. Callers render NOTHING for null (absence is
// honest — no dashes, no placeholders). One formatter, three render sites
// (RoutineRow collapsed + expanded, TodaysStrip), so the string can't drift.
// TASKS-ONE-02 (2026-10-14): TodaysStrip is deleted. (RoutineRow no longer calls this
// either — its one caller today is RoutineStepList.tsx, :381 and :420.)
export function formatBudgetPerOccurrence(amount: string): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return `$${amount}`;
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}
