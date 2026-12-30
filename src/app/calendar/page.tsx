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
 * phone keeps the layout it had. DASH-02 (Alex, 2026-12-27) — THE ROOM STANDS UNDER THE NEW BAR: the bar over every signed-in page is the new design's, its row 60px tall and 72px from lg with no border under it, so the room takes that row and the wide main's padding off the window — one height from sm, another from lg — and the grid ends where the window does, as it did. FRAME-01 (Alex, 2026-12-29) — THE ROOM STANDS UNDER THE FRAME: over the page stand the frame's header, on a narrow window alone, and the band with the page's name, and both heights are measures of the frame's own stylesheet (src/components/shell/frame.css, --fr-head and --fr-band), so the room takes those two and the main's padding off the window in one class and types neither height.
 *
 * MYWORDS-01 (Alex, 2026-12-08) — THE DAY CARD LEFT. The day's words are his
 * own, drawn on the stop page (src/components/trip/LiveStopView.tsx: each row
 * that holds a record, with its WHY, how it went and what got done, as typed);
 * the Time box on a tile stays (HubCalendar's own panel, CAL-EDIT). The page
 * mounts the grid alone again, <HubCalendar fillRoom />: no picked day and no
 * count. No calendar row is added, and the one-off law's checks
 * (scripts/assert-tool-registry.ts, its section 1 from :3730) stand and pass.
 *   Until then, DAYS-02 (2026-12-07): the day's paragraph was written and
 * published from under the grid, CalendarDayStory, for the viewer's local
 * date today, then the day of any event or day opened (HubCalendar's
 * onPickDay); and CAL-EDIT (2026-12-07): a count, `reads`, bumped whenever a
 * Time row was written from its calendar panel (HubCalendar's onTimeSaved),
 * sent the day card to read its day again. HubCalendar keeps both props,
 * passed by no page now; CalendarDayStory is unmounted and unchanged. ADDEVENT-01 (Alex, 2026-12-23) — THE CALENDAR ADDS A ROW OF THE TIME SHEET: "+ Add event" stands on the grid's toolbar (the grid's own button and form — the page mounts the grid alone, as before); what it adds is a row of the time sheet, written through the sheet's own leaf, never a calendar row; POST is still gone from the events route, and the one-off law holds the door to that.
 */
import AppLayout from '@/components/ui/AppLayout';
import HubCalendar from '@/components/hub/HubCalendar';

export default function CalendarPage() {
  // CAL-FILL (2026-12-04): from sm the room is the window's height less what stands above and below it — the bar's row
  // and the wide main's padding, 0.5rem above and 0.5rem below (AppLayout.tsx py-2). FRAME-01 (2026-12-29): the frame's header and the band stand above it now, each by its own measure (frame.css --fr-head, --fr-band), and dvh is
  // the window as a phone's own bars leave it. DASH-02 (2026-12-27): the bar's row was 60px and from lg 72px, with no border under it — 3rem and a 1px border until then. Below sm the room has no height, as before.
  return (
    <AppLayout page wide>
      <div data-calendar-room className="sm:h-[calc(100dvh-var(--fr-head)-var(--fr-band)-1rem)]">
        <HubCalendar fillRoom />
      </div>
    </AppLayout>
  );
}
