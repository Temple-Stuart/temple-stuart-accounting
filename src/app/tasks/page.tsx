'use client';

/**
 * TOOL-LAW-01 — /tasks, TASKS' ONE PAGE (tool 02, THE WORK).
 *
 * WORK-01 (Alex, 2026-10-24) — TASKS IS ONE TABLE. THE WORK first (SectionE_Work:
 * every routine line and every task, KIND once | repeated, in the shared table
 * idiom, with "+ routine" and "+ task"), then PROJECTS (SectionD: project rows
 * only, their briefs; the task rows left for THE WORK). The projects list keeps
 * its Suspense boundary (BACKLOG-02: it reads ?project= and ?new=project). The
 * cockpit's Routines and Projects tabs retired with this ruling; /tasks is the
 * rail's door.
 *
 * TASKS-01 (2026-09-18) — TASKS IS TWO LISTS. Projects, then routines, then
 * the daily plan, and nothing else: no pipe strip, no phase, no receipts rail.
 * What the two strips used to hold survives as PLAIN CONTROLS on the rows
 * (create, edit, archive, delete, the project's own pipeline behind a button,
 * today's occurrences with mark-done above the routine list) — a control does
 * a job; a phase only filtered the same list. PHASES_RENDERED_AT['/tasks'] is
 * [] (src/lib/nav.ts), and the two-lists law (scripts/assert-tool-registry.ts)
 * refuses a StageStrip anywhere in this page's import tree. The pipes
 * themselves (pipePhases.ts routines/projects, THE SORT's lines) stay defined
 * for the logged-out showcases until PIPES-01 retires them — named in the
 * TASKS-01 PR body with its exact scope.
 *
 * PLAN-01 (2026-09-17) — TASKS IS THE PLANNING TAB. Projects and routines are
 * one act of planning: a routine is a recurring commitment that generates
 * recurring spend, a project is a body of work whose tasks generate spend, and
 * the calendar is the view both log to. THE SORT (nav.ts) names Tasks the
 * owner of both pipes; the routine builder moved here from /calendar.
 *
 * SectionE_Work needs no new entity provider: it reads useOperationsEntity, and
 * OperationsEntityProvider is mounted here for the other two sections. WORK-01b
 * (Alex, 2026-10-24, ruling 3) adds WorkChangesProvider around it — the page's one
 * task-change signal, shared by THE WORK and PROJECTS.
 *
 * The Daily Plan is Tasks' — verified, not assumed: SectionC_DailyPlan writes
 * /api/operations/daily-plan/items (:130), which the grid reads back as blocks
 * (HubCalendar.tsx:147).
 *
 * WEEK-01 (2026-09-30): THIS WEEK comes first — Monday to Sunday, every
 * routine on every day, done with its note, each paid routine's place and
 * amount for the day, each day's tasks (week/WeekSection.tsx). It reads
 * useOperationsEntity, so it sits inside the provider with the lists.
 *
 * NORTH-01 (2026-09-18): the North Star is not rendered inline here. It is
 * still Tasks' — reached the way Issue log and Audit trail are, as a sub-row
 * of this tool's rail entry (a `links` entry on the registry row) that opens
 * its own page, src/app/operations/north-star/page.tsx.
 *
 * TASKS-ONE-01 (2026-10-14) — Alex's ruling: the day card is the first section
 * of Tasks — one Tasks page, no sub-tabs. DayCard (day/DayCard.tsx) mounts
 * first, above the week; its ‹ › and step controls push /tasks?date=&step=, so
 * the URL stays here, and /tasks/day is one hop to it. The card reads the URL
 * through useSearchParams and this page is a client page that Next prerenders,
 * so the card sits in its own <Suspense> boundary — the one Next requires
 * there; the page around it still prerenders, and the card renders in the
 * browser from the URL, as it did at /tasks/day. It reads no entity: it is in
 * the provider only because the sections share one container. The Issue log
 * link is gone with its page; North Star and Audit trail stay.
 *
 * TASKS-02b (2026-10-20): the NORTH-01 paragraph and the last line of
 * TASKS-ONE-01 above are history. The North Star's page, section and routes
 * are deleted (TASKS-02, #1838) — the page NORTH-01 names no longer exists;
 * the operations_north_star table and its AI readers stay. Tasks has NO
 * sub-rows: the registry row's `links` is [] (src/lib/toolRegistry.ts, the
 * Tasks row's TASKS-02 note). The audit trail is doored by the Compliance
 * row's link, not by this tool's.
 *
 * TASKS-ONE-02 (2026-10-14) — Alex's ruling: the day card replaces the week
 * grid, the Daily plan and the Today strip. THREE sections now: the day card,
 * Projects, Routines. week/WeekSection.tsx (WEEK-01 above) and
 * SectionC_DailyPlan.tsx (the Daily Plan above) are deleted with WeekCell,
 * weekPlan, DailyPlanItemRow, DailyPlanRoutineRow and TodaysStrip; a stop
 * recorded done on the day card is the routine's done
 * (src/lib/operations/routineCompletion.ts). Projects' "↗ schedule" still puts
 * a task on a day; week/weekReads.ts stays — the day card reads through it.
 *
 * LEDGER-01 (Alex, 2026-10-16) — THE CITY LEDGER is the fourth section, under
 * Routines: every stop recorded, by date, city, country, COA and vendor, with
 * its totals and a summary over time and by place (ledger/LedgerSection.tsx).
 * It reads no entity: the ledger is every book, and the COA says which.
 *
 * TIME-01 (Alex, 2026-10-19) — THE DAY CARD AND THE LEDGER MOVED TO /time: "the
 * day card is what the Time tab was always meant to be: the narration of the
 * day"; the ledger is the record of the day's stops and goes with it. Tasks
 * keeps the work: TWO sections now, Projects then Routines, and nothing else —
 * the two-lists law holds the container to exactly the two. A dated
 * /tasks?date= (or ?step=) — a bookmark, an old reel link — is sent to /time
 * with the same query by next.config.ts, before this page renders; a plain
 * /tasks is this page. /tasks/day still hops to the card (dayCard.ts
 * DAY_CARD_PATH, '/time' now). HOME-01 (Alex, 2026-10-24): the card is on the
 * dashboard — DAY_CARD_PATH is '/runway', and the dated redirect lands there.
 * HOME-03 (Alex, 2026-10-27): the card is on the home page — DAY_CARD_PATH is
 * '/home', and the dated redirect lands there.
 *
 * BACKLOG-02 (Alex, 2026-10-20): the projects list reads two URL params — ?project=<id> opens that row, ?new=project
 * opens the capture form — the morning card's doors to this page (src/lib/operations/morningLog.ts). useSearchParams on
 * a client page Next prerenders needs a Suspense boundary, so the list sits in its own <Suspense>, the boundary
 * TASKS-ONE-01 gave the day card here before TIME-01 moved it; the page around it still prerenders. Two mounts still.
 *
 * WORK-01d (Alex, 2026-10-25, ruling A): Tasks is three tables — THE WORK (the open projects' tasks), PROJECTS, ROUTINE
 * EXPENSES (one row per routine line). Routines and tasks are never one table.
 *
 * EXPENSES-01 (Alex, 2026-10-25, ruling B) — TASKS IS THE WORK AND PROJECTS. ROUTINE EXPENSES, the third table WORK-01d
 * put here, moved to its own tool's page, /expenses (src/app/expenses/page.tsx — Expenses is a live tab, ruling A). Two
 * mounts, in order — THE WORK, then PROJECTS in its boundary — and nothing else; the two-lists law holds this container
 * to exactly the two and /expenses to ROUTINE EXPENSES alone. WorkChangesProvider stays: THE WORK and PROJECTS still share
 * the one task-change signal (WORK-01b).
 *
 * WORKLOG-01b (Alex, 2026-12-22) — TASKS IS THE WORK LOG, FILLED BY HAND. The page draws the ToolOpener and, in the Tasks
 * container, the work log alone (src/components/worklog/WorkLogTable.tsx): one table in the Time tab's style — each task
 * its name (starting with its key), the idea given to Claude, the prompt it wrote, what Claude Code sent back, the
 * commits and the status, typed or pasted in by hand. THE WORK (SectionE_Work), PROJECTS (SectionD_ProjectBacklog), the
 * task-change signal (WorkChangesProvider), the entity provider (OperationsEntityProvider) and PROJECTS' Suspense left the
 * page; their files, routes and tables stay, and nothing was deleted. The two-lists law holds the container to the one
 * WorkLogTable, and the two sections may not come back unnoticed.
 *
 * OBJECTIVES-01a (Alex, 2026-12-24) — TASKS IS KICKED OFF BY AN OBJECTIVE. Over the work log the Tasks container mounts the
 * three levels (src/components/worklog/ObjectivesTable.tsx): a project, an objective under it and the objective's
 * descriptions, one line each, typed by hand — the Objectives table and, once an objective stands, the Descriptions table.
 * The two-lists law holds the container to the two mounts, in that order: ObjectivesTable, then WorkLogTable, and nothing else.
 */
import AppLayout from '@/components/ui/AppLayout';
import ToolOpener from '@/components/shell/ToolOpener';
import { navToolByName } from '@/lib/nav';
import { TOOL_GATE } from '@/lib/offer';
import ObjectivesTable from '@/components/worklog/ObjectivesTable';
import WorkLogTable from '@/components/worklog/WorkLogTable';

export default function TasksPage() {
  return (
    <AppLayout page>
      <ToolOpener tools={[navToolByName('Tasks', TOOL_GATE)]} />
      <div className="space-y-3" data-tool-page="Tasks">
        <ObjectivesTable />
        <WorkLogTable />
      </div>
    </AppLayout>
  );
}
