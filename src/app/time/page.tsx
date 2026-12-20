'use client';

/**
 * TOOL-LAW-01 — /time, TIME'S ONE PAGE (tool 03, THE WORK).
 *
 * TIME-01 (Alex, 2026-10-19) — THE DAY CARD AND THE LEDGER LIVE HERE. "The day
 * card is what the Time tab was always meant to be: the narration of the day."
 * In order, inside the one provider: the DayCard section (the deck, the journal
 * card, the reel buttons, the stay bar, the move control — day/DayCard.tsx,
 * exactly as it stood first on /tasks since TASKS-ONE-01, in the Suspense
 * boundary its useSearchParams needs on a client page), then the task ledger
 * (ledger/LedgerSection.tsx — the record of the day's stops, LEDGER-01; the
 * city ledger until LEDGER-02, Alex, 2026-10-19, renamed it). Tasks
 * keeps the work: projects and routines. Every URL the card pushes starts at
 * dayCard.ts DAY_CARD_PATH ('/time'); /tasks/day hops here, and a dated
 * /tasks?date= is sent here by next.config.ts. The two-lists law holds this
 * container to exactly the two (scripts/assert-tool-registry.ts). The card
 * and the ledger read no entity; they sit in the provider because the sections
 * share one container, as they did on /tasks.
 *
 * TIME-02 (Alex, 2026-10-19) — THE CONTENT PIPELINE IS RETIRED. "Copy script"
 * replaced the script generator, the card's clock order replaced the day
 * calendar, stop records replaced takes. ContentPipeline and its companions
 * (src/components/workbench/operations/content/, 25 files), its thirteen routes
 * (src/app/api/operations/content/) and the cockpit's hidden Content tab are
 * deleted; nothing renders beneath the ledger, and this page draws no phase
 * strip (nav.ts PHASES_RENDERED_AT['/time'] = []). The content pipe stays
 * DEFINED in pipePhases.ts, declared undrawn in THE SORT, until PIPES-01; its
 * five tables stay, untouched, until TABLES-01. HISTORY: until TIME-01 this
 * page rendered the content pipe's four phases as a page-level strip, and
 * DayCalendarView rode phase 03 as a clock-ordered list — the law named it an
 * explicit non-violation of rule 5; both are gone with the pipeline.
 *
 * JOURNAL-07 (Alex, 2026-10-24) — THE JOURNALS DAY OVER DAY. Under the ledger,
 * two more sections in the shared idiom (IDIOM-01): MorningJournalTable (DAY ·
 * DATE · GOALS · BLOCKER · PLAN · DONE) then EveningJournalTable (DAY · DATE ·
 * ACCOMPLISHED · GAPS · EVOLUTION · DIRECTION · ALIGNMENT · ON TRACK · NEXT),
 * each over the days that have a journal in its period, read through the
 * read-only range route (api/operations/journal/range); the card still writes
 * the journal. The container is exactly the four, in this order; the two-lists
 * law holds it (TIME_MOUNTS). They read no entity and no URL — no boundary.
 *
 * HOME-01 (Alex, 2026-10-24) — THE CARD MOVED TO THE DASHBOARD; /time IS THE
 * TABLES. The day card (the deck, the morning and evening forms, THE LOG, the
 * stay bar, the move control, the record row, the reel buttons) is Time's
 * component shown on the cockpit's Runway panel — home/ModuleLauncher.tsx,
 * /runway, dayCard.ts DAY_CARD_PATH — first, in its Suspense boundary. This
 * page mounts the three tables, in order: the task ledger, then the morning
 * and the evening journal tables; none reads the URL, so the boundary left
 * with the card. A dated /time?date= or ?step= — a bookmark from the card's
 * days here — is sent to /runway by next.config.ts (307) before this page
 * renders; a plain /time is this page. The two-lists law holds the container
 * to exactly the three (TIME_MOUNTS) and the card's mount on the panel.
 *
 * HOME-03 (Alex, 2026-10-27) — THE CARD IS ON THE HOME PAGE, /home
 * (answers/AnswersClient.tsx, dayCard.ts DAY_CARD_PATH) until HOME-CLEAR-01 (Alex, 2026-12-10) took it off: /home held THE MONTH alone then, PERSONAL (Homebase next to Travel) above it from COMPARE-01 (Alex, 2026-12-11), and holds PERSONAL, then BUSINESS (the Business book's profit and loss) in THE MONTH's place since STATEMENTS-01 (Alex, 2026-12-20) — until HOME-CLEAR-01 THE MONTH (MONTHCARDS-01, 2026-12-10: the month cards, first — THE ANSWERS first until then), THE ANSWERS, then the
 * card, then THE SHEET. This page is unchanged — the three tables; a dated
 * /time?date= or ?step= is sent to /home now (307); the law holds the card's
 * mount on /home — its absence there, since HOME-CLEAR-01.
 *
 * TIMEWIDE-01 (Alex, 2026-11-24) — THE PAGE TAKES THE WINDOW'S WIDTH.
 * "i sent what I want the table to look like and its not the same we agreed?"
 * — and his standing word: "Its hard to think if I cant see everything". A
 * tool page's main stops at max-w-7xl (ui/AppLayout.tsx `page` — 1,216 px of
 * content from lg), and the time sheet's table is wider than that at its
 * narrowest (96rem), so its last columns sat off to the right. This page alone
 * passes `wide` beside `page`: the page's own gutter and padding, and no cap —
 * the sheet and the two journal tables under it take the width the window
 * gives beside the rail. Nothing else here changes: the same three sections in
 * the same order, and the rail as it is.
 *
 * SHEET-01 (Alex, 2026-11-28) — THE PAGE IS THE TABLE. "we dont want this on here
 * either!" — of the summary under the sheet and the two journals. This page mounts
 * the task ledger alone. The journal is still written on the day card, on the
 * home page (/home); its two tables — journal/MorningJournalTable.tsx and
 * journal/EveningJournalTable.tsx — are kept, unedited, and mounted nowhere until
 * he says where. The two-lists law holds the container to the one (TIME_MOUNTS).
 */
import AppLayout from '@/components/ui/AppLayout';
import ToolOpener from '@/components/shell/ToolOpener';
import { navToolByName } from '@/lib/nav';
import { TOOL_GATE } from '@/lib/offer';
import { OperationsEntityProvider } from '@/components/workbench/operations/EntitySelector';
import LedgerSection from '@/components/workbench/operations/ledger/LedgerSection';

export default function TimePage() {
  return (
    <AppLayout page wide>
      <ToolOpener compact tools={[navToolByName('Time', TOOL_GATE)]} />
      <OperationsEntityProvider>
        <div className="space-y-3" data-tool-page="Time">
          <LedgerSection />
        </div>
      </OperationsEntityProvider>
    </AppLayout>
  );
}
