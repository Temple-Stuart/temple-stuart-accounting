'use client';

/**
 * CAL-01 — /calendar, THE CALENDAR. Tool 01's home was /agenda: a planner whose
 * items carry a cadence, a coa_code and a budget_amount, whose commit writes a
 * calendar_events row with those two money columns and then a `budgets` plan row
 * (src/app/api/agenda/[id]/route.ts:84-96, :113-133). That is recurring-spend
 * planning — Budget's work — and it is Budget's now.
 *
 * THE CALENDAR is the merged grid: trip events, daily-plan blocks and routine
 * occurrences over one CalendarGrid. It had no room of its own — it rendered
 * only inside the cockpit's Runway tab (ModuleLauncher.tsx — the Runway panel's
 * <HubCalendar /> mount; COCKPIT-PERF-01, 2026-10-27: the stale ":691" left) and, since
 * ROOM-02, as Operations' phase 02. This page gives it one.
 *
 * The SAME component, the SAME three sources, no interior edit and no new data
 * path: HubCalendar takes only optional props (demoEvents, onRequireAuth) and
 * self-fetches, which is exactly how both existing mounts use it. Nothing here
 * comes from ModuleLauncher.
 *
 * PLAN-01 (2026-09-17) — THE CALENDAR AUTHORS NOTHING. SectionE_Routines, the
 * routine builder, lived here and is now on /tasks: routines and projects are
 * one act of planning, and the calendar is the VIEW everything logs to. This
 * page draws no phase strip at all now (nav.ts PHASES_RENDERED_AT['/calendar']
 * is []), which no law forbids — tool law 2 iterates the pipes a page DRAWS.
 *
 * CAL-OPEN-01 (2026-09-18) — THE CALENDAR EXPLAINS NOTHING. A ToolOpener sat
 * above the grid and printed two paragraphs: the registry `why` (the tool's
 * line, nav.ts `line: tool.why`) and a `line` prop of this page's own, in the
 * room's words. The tab is self-evident and the prose took space from the
 * view, so the opener is gone and both paragraphs with it. The ruled test was
 * the opener law: its enforced check (scripts/assert-tool-registry.ts, THE
 * OPENER LAW) compares PHASES_RENDERED_AT[route] with the phases a page's
 * import tree draws, and never required a page to mount an opener — so the
 * opener is REMOVED, not reduced. The registry row is untouched: its `why`
 * renders on the sheet (TheSheet.tsx proofLine), which is where it belongs.
 * Nothing renders here but the shell and the grid.
 *
 * ONEOFF-01 (2026-09-18) — THE CALENDAR AUTHORS NOTHING, AN EVENT INCLUDED.
 * EVENT-01's "Add an event" form and its POST are gone from this page: a
 * one-off is a routine that happens once, planned in Tasks with its lines and
 * its place, and it logs here like every other routine. What stays is the
 * correction of an event entered by hand BEFORE this ruling — the calendar's
 * own row (calendar_events, source 'manual'), which its owner may re-state or
 * remove from the day it sits on or from its chain panel. PATCH and DELETE
 * remain on the route; POST does not.
 *
 * CAL-FILL (Alex, 2026-12-04) — THE CALENDAR FILLS THE WINDOW. The page passes
 * `wide` beside `page` — TIMEWIDE-01's prop, unchanged; /calendar is the second
 * page to pass it — so the grid takes the window's width: the page's own gutter
 * and padding, and no cap. From sm its room takes the window's height, and
 * HubCalendar fills it (`fillRoom`, its one more optional prop, passed only
 * here): the hours run to the window's foot with the day's totals under them,
 * and the month's weeks share the height. Below sm the room has no height, so a
 * phone keeps the layout it had.
 *
 * DAYS-02 (Alex, 2026-12-07) — THE DAY'S PARAGRAPH UNDER THE GRID. PLAN-01 and
 * ONEOFF-01 ruled "the calendar authors nothing"; by the owner's ruling of
 * 2026-12-07 the day's paragraph is now written and published from under the
 * grid: CalendarDayStory, right after the room, in the page's own gutter, for
 * the day the page holds — the viewer's local date today, read on mount
 * (localToday), then the day of any event or day opened (HubCalendar's
 * onPickDay, its one more optional prop, passed only here). It speaks to the
 * stop-days route alone. No calendar row is added, and the one-off law's checks
 * (scripts/assert-tool-registry.ts, its section 1 from :3730) stand unchanged
 * and pass.
 *   CAL-EDIT (2026-12-07): the page keeps a count, `reads`, in React state —
 * bumped whenever a Time row is written from its calendar panel (HubCalendar's
 * onTimeSaved, passed only here) — and hands it to the day card, which reads its
 * day again, so a day just recorded draws its boxes and Write.
 */
import { useEffect, useState } from 'react';
import AppLayout from '@/components/ui/AppLayout';
import HubCalendar from '@/components/hub/HubCalendar';
import CalendarDayStory from '@/components/hub/CalendarDayStory';
import { localToday } from '@/lib/localToday';

export default function CalendarPage() {
  // DAYS-02 (2026-12-07): the picked day, in React state — the viewer's local date today, read on mount, never in the server render.
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    setPicked(localToday());
  }, []);
  // CAL-EDIT (2026-12-07): how many times a Time row was written from the calendar — the day card reads its day again on each.
  const [reads, setReads] = useState(0);
  const bumpReads = (): void => setReads((n) => n + 1);
  // CAL-FILL (2026-12-04): from sm the room is the window's height less what stands above and below it — the bar's row,
  // 3rem (ShellBar.tsx h-12), and its 1px border (the header's border-b), and the wide main's padding, 0.5rem above
  // and 0.5rem below (AppLayout.tsx py-2). Below sm the room has no height, as before.
  return (
    <AppLayout page wide>
      <div data-calendar-room className="sm:h-[calc(100vh-4rem-1px)]">
        <HubCalendar fillRoom onPickDay={setPicked} onTimeSaved={bumpReads} />
      </div>
      {picked !== null && <CalendarDayStory day={picked} reads={reads} />}
    </AppLayout>
  );
}
