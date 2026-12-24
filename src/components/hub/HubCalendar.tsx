'use client';

/**
 * HubCalendar — the shared master calendar (PR-HCR1). It moves the calendar-feeding
 * logic out of the /hub page (verbatim) into a self-contained component so it can be
 * mounted on the public home page (account-gated) while /hub stays untouched.
 *
 * CAL-TWO (Alex, 2026-12-03): it fetches TWO sources — the tabs that are finished — and renders the SAME shared grid:
 *   • /api/calendar          → calendar_events (DAY-01: filtered to the NAMED
 *     source allowlist in src/lib/calendar/sources.ts — was a bare `source === 'trip'`,
 *     which threw away every home bill, planned purchase, budget line and agenda item
 *     the app writes) — Travel's bookings, trip and reservation
 *   • /api/operations/ledger → the time sheet's own rows for the range (mapTimeRows) — the Time layer
 * merged into CalendarGrid (the same component /hub + /trade-log use). Until CAL-TWO it fetched three: the two
 * loaders that left — /api/operations/daily-plan/items (Tasks' planned blocks, mapOperationsBlocks) and
 * /api/hub/operations-routines (routine occurrences, mapOperationsRoutines) — are read by the calendar no more; nothing
 * they drew is deleted, and their tab links in when it is finished.
 *
 * CAL-EDIT (2026-12-07): the time sheet's answer is read through the sheet's own reader (ledgerReads.ts readLedger), and what it gives
 * each row — its record's entry and its cells' entry — is kept beside the rows (timeEntries). A Time tile's panel is handed the row's
 * ENTITY, TYPE, ITEMS and VENDOR and the row's box (TimeRowBox), which writes its record and WHY through the time sheet's own leaf;
 * after a save the sheet is read again and onTimeSaved is told — /calendar's day card reads its day again.
 *
 * AUTH: both routes are account-gated (NOT public). Logged IN, the component
 * fetches and renders the viewer's real calendar. Logged OUT, the home page passes
 * a static `demoEvents` seed — the fetch effect early-returns, so it never calls a
 * personal route for a guest (PR-HCR-DEMO).
 */

import { useEffect, useMemo, useState } from 'react';
import CalendarGrid, { type CalendarEvent as GridEvent, type SourceConfig } from '@/components/shared/CalendarGrid';
import EventDetailPanel from '@/components/hub/EventDetailPanel';
import TimeRowBox from '@/components/hub/TimeRowBox';
import { buildDrill, type DrillRow } from '@/lib/calendar/chain';
// CAL-TWO (2026-12-03): the Time layer — the time sheet's own rows, read through the one way an answer is read. CAL-EDIT (2026-12-07): through
// the sheet's own reader, its one check holding each row's entries — and the row behind an open Time tile, with its four facts.
import { NO_TIME_ENTRIES, mapTimeRows, timeFactsOf, timeLinkAtOf, timeRowsFailedWords, timeTileRowOf, type TimeEntries } from '@/lib/hub/mapTimeRows';
import type { LedgerSheetRow } from '@/lib/operations/ledger';
import { readLedger } from '@/components/workbench/operations/ledger/ledgerReads';
// DAY-01: which calendar_events sources render, by name and with a reason each.
import { CALENDAR_SOURCES, isRenderedCalendarSource } from '@/lib/calendar/sources';
import DayView from '@/components/hub/DayView';
// ONEOFF-01: the calendar AUTHORS nothing. EVENT-01's add-event form is gone
// from here; what stays is the correction of an event entered by hand before
// the ruling — the calendar's own row — opened from the day or the chain panel.
import CorrectEventForm, { type EditableEvent } from '@/components/hub/CorrectEventForm'; import TimeRowForm from '@/components/hub/TimeRowForm'; import { ADD_EVENT_OPEN_WORDS } from '@/lib/hub/addEvent'; import { EDIT_EVENT_OPEN_WORDS, timeEditOf } from '@/lib/hub/eventEdit'; // ADDEVENT-01 (2026-12-23): the calendar adds a row of the time sheet — "+ Add event" opens the form of a new Time row, which writes the sheet's row through the sheet's own leaf (ledger/rowAdd.ts addRow); no calendar row is added, and ONEOFF-01's ruling on the events route stands. EVENTEDIT-01 (2026-12-24): and a one-time row is edited from its panel — Edit event opens that form on the row (eventEdit.ts timeEditOf), which saves it box by box through the sheet's own leaf of an edit (ledger/rowEdit.ts editRow). EVENTEDIT-02 (2026-12-24): and a day of a repeating row too — Save changes there asks which days first, the sheet's own question. On this line, so no cited line moves.

// The /api/calendar event shape (same as hub/page.tsx:25-35).
interface CalendarEvent {
  id: string;
  source: string;
  title: string;
  icon: string | null;
  start_date: string;
  end_date: string | null;
  // PR-Calendar-Times-Schema: time-of-day for timed events. Null for older/all-day rows.
  // From a raw SELECT these come back either as "HH:MM:SS" or an ISO time
  // ("1970-01-01THH:MM:SS.000Z") — toClock() normalizes both to "HH:MM".
  start_time: string | null;
  // TRAVEL-01: the calendar feed's trip-item overlay (src/lib/calendar/tripItem.ts).
  trip_item_id?: string | null;
  vendor_name?: string | null;
  item_category?: string | null;
  item_type?: string | null;
  provider?: string | null;
  end_time: string | null;
  // PR-Flight-Duration-Render: a flight's TRUE elapsed minutes (from the flight provider). Null for
  // non-flights / older rows. The grid draws depart+duration from this, not a naive span.
  duration_minutes: number | null;
  // PR-tz-3a: the true UTC instant anchor (timestamptz → ISO string) + the airport IANA
  // zones. Carried through to the grid; tz-3b renders from these. Null on non-flight/old rows.
  start_at: string | null;
  end_at: string | null;
  start_zone: string | null;
  end_zone: string | null;
  is_recurring: boolean;
  location: string | null;
  budget_amount: number;
  // PR-Hotel-Daily-Amortize: the COA code (e.g. 'P-9200'). From the raw SELECT *; carried to
  // the grid so the per-day footer can identify lodging (suffix '9200') for nightly amortization.
  coa_code: string | null;
  // DAY-01: the stored coordinates. From the raw SELECT * these arrive as Prisma
  // Decimals, which serialize to STRINGS over JSON — so they are typed as unknown
  // here and converted once, where they are read.
  latitude: unknown;
  longitude: unknown;
  // EVENT-01: carried so a correction starts from what is stored.
  category: string | null;
  description: string | null;
}

/** A Decimal-from-JSON (string), a number, or null. Never NaN, never 0-for-absent. */
function toCoord(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// Normalize a raw TIME value to "HH:MM" (what the grid's timeToMinutes expects), or null.
// Handles "HH:MM:SS", a bare "HH:MM", and an ISO time string; null/empty → null (all-day).
function toClock(v: string | null): string | null {
  if (!v) return null;
  const timePart = v.includes('T') ? v.split('T')[1] : v;
  const m = timePart.match(/^(\d{2}):(\d{2})/);
  return m ? `${m[1]}:${m[2]}` : null;
}

// The four calendar layers + their grid styling: Trips · Projects · Routines · Trade.
// PR-HCR-LAYERS: the old 'operations' layer is renamed to 'project' — Operations is
// the UMBRELLA (Projects + Routines), so the events tagged here are really PROJECT
// events; the legend now reads "Projects". One entry here gives a layer its legend
// chip + grid color automatically (HUB_GRID_CONFIG below + CalendarGrid). Each layer
// uses a distinct color scale: trip=cyan, project=indigo, trade=amber. Routines' teal below is drawn on no tile and no chip — the grid colours a routine tile by its account and lists the accounts in its legend; the entry still gives the day view its 🔁 icon (COCKPIT-PERF-01, 2026-10-27: "routines=teal" stood here).
// The layers that do NOT come from calendar_events — Projects and Routines arrive
// from their own loaders (that is why sources.ts excludes them by name), and Trade
// is the /trade-log mount's layer. These three keep their existing styling verbatim.
const NON_CALENDAR_LAYERS: Record<string, { label?: string; icon: string; color: string; bgColor: string; dotColor: string; calendarColor: string }> = {
  project: { label: 'Projects', icon: '🎯', color: 'text-indigo-600', bgColor: 'bg-indigo-50', dotColor: 'bg-indigo-500', calendarColor: 'bg-indigo-400' },
  routines: { icon: '🔁', color: 'text-teal-600', bgColor: 'bg-teal-50', dotColor: 'bg-teal-500', calendarColor: 'bg-teal-400' },
  trade: { icon: '📈', color: 'text-amber-600', bgColor: 'bg-amber-50', dotColor: 'bg-amber-500', calendarColor: 'bg-amber-400' },
};
// DAY-01: every rendered calendar_events source gets its legend chip and grid colour
// FROM THE ALLOWLIST — one list, never a second hand-kept map that could drift out of
// step with what the filter admits. Trip keeps the cyan it always had.
const HUB_GRID_CONFIG: Record<string, SourceConfig> = {
  ...Object.fromEntries(CALENDAR_SOURCES.map((s) => [s.source, {
    label: s.label, icon: s.icon, bg: s.tint.bg, dot: s.tint.dot, badge: s.tint.badge, text: s.tint.text,
  }])),
  ...Object.fromEntries(Object.entries(NON_CALENDAR_LAYERS).map(([key, cfg]) => [key, {
    label: cfg.label ?? (key.charAt(0).toUpperCase() + key.slice(1)),
    icon: cfg.icon, bg: cfg.bgColor, dot: cfg.dotColor, badge: cfg.calendarColor, text: cfg.color,
  }])),
};
/** The per-source icon the day view falls back to when a row's own icon is null. */
const SOURCE_ICON: Record<string, string> = Object.fromEntries(
  Object.entries(HUB_GRID_CONFIG).map(([k, v]) => [k, v.icon ?? '']),
);

const pad = (n: number) => String(n).padStart(2, '0');
interface HubCalendarProps {
  /**
   * When set, the calendar renders THIS static list and fetches NOTHING — the
   * logged-out "living demo" path. The fetch effect early-returns, so no
   * personal route is ever called for a guest. Omit it for the real,
   * logged-in calendar (the existing behavior).
   */
  demoEvents?: GridEvent[];
  /** Opens the home register/login modal — used by the demo's sign-up button. */
  onRequireAuth?: () => void;
  /** CAL-FILL (2026-12-04): from sm, fill the parent's height — the root is a column as tall as its parent, and the grid (CalendarGrid's `fillRoom`) takes what the failure line above it leaves. Only /calendar passes it, its room the window's height; the cockpit's mount passes nothing and draws as it did. */
  fillRoom?: boolean; onPickDay?: (date: string) => void; onTimeSaved?: () => void; // DAYS-02 (2026-12-07): onPickDay, beside it — told the day the calendar picks (an event's start date, read as the day view reads one, or a day's key) for /calendar's day card (src/components/hub/CalendarDayStory.tsx); only /calendar passes it, the cockpit's mount passes nothing and draws as it did. On this line, so no line the registry cites moves. CAL-EDIT (2026-12-07): onTimeSaved, beside it — told when a Time tile's box has written its row (TimeRowBox's onSaved), so the day card reads its day again; only /calendar passes it.
}
export default function HubCalendar({ demoEvents, onRequireAuth, fillRoom = false, onPickDay, onTimeSaved }: HubCalendarProps = {}) {
  const isDemo = !!demoEvents;
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  // PR-calendar-visible-range: the VISIBLE window (inclusive YYYY-MM-DD) drives ALL three
  // fetches — replacing the month-only window so a week/day spanning a month boundary loads
  // every event. Seeded to the current month; the grid's onRangeChange swaps in the on-screen
  // window (day/week/month). Always a valid range (no fallback).
  const [range, setRange] = useState<{ from: string; to: string }>(() => {
    const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    return { from: `${selectedYear}-${pad(selectedMonth + 1)}-01`, to: `${selectedYear}-${pad(selectedMonth + 1)}-${pad(lastDay)}` };
  });

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  // CAL-TWO (2026-12-03): the time sheet's rows for the range, and the words of a read that failed (null: it did not).
  const [timeRows, setTimeRows] = useState<readonly LedgerSheetRow[]>([]);
  const [timeRowsFailed, setTimeRowsFailed] = useState<string | null>(null);
  // CAL-EDIT (2026-12-07): what the same answer gives each row, by its key — its record's entry and its cells' entry (LedgerAnswer's recording and editing); none until it is read.
  const [timeEntries, setTimeEntries] = useState<TimeEntries>(NO_TIME_ENTRIES);
  // PR-HCR3: the clicked event for the type-aware detail panel — read-only until CAL-EDIT (2026-12-07): a Time tile's panel writes its row's record and WHY (TimeRowBox).
  const [detailEvent, setDetailEvent] = useState<DrillRow | null>(null);

  // DAY-01 STEP 2: the day the reader opened, 'YYYY-MM-DD'. Null = no day panel.
  const [openDay, setOpenDay] = useState<string | null>(null);

  // EVENT-01 → ONEOFF-01: the hand-entered event being corrected. Null = no
  // correction open. Nothing is ever ADDED from here.
  const [editEvent, setEditEvent] = useState<EditableEvent | null>(null); const [adding, setAdding] = useState(false); const [editAt, setEditAt] = useState<ReturnType<typeof timeEditOf>>(null); // ADDEVENT-01 (2026-12-23): the form of a new Time row, open or not — what it adds is a row of the time sheet, never a calendar row · EVENTEDIT-01 (2026-12-24): editAt, the one-time row that form is opened on to edit, or null — what it writes is that row of the time sheet, never a calendar row · EVENTEDIT-02 (2026-12-24): or a day of a repeating row

  /** One merged-grid row → what the correction form needs. Pure; it reads no route. */
  const editableOf = (e: GridEvent): EditableEvent => ({
    id: e.id,
    title: e.title,
    date: (e.startDate ?? '').slice(0, 10),
    startTime: e.startTime ?? null,
    endTime: e.endTime ?? null,
    category: e.category ?? '',
    cost: e.budgetAmount ?? null,
    location: e.location ?? null,
    coaCode: e.coaCode ?? null,
    latitude: e.latitude ?? null,
    longitude: e.longitude ?? null,
  });

  // ── The 2 calendar loaders (CAL-TWO, 2026-12-03 — 3 until then, SAME logic as hub/page.tsx:192-294). ──
  const loadCalendar = async () => {
    try {
      const res = await fetch(`/api/calendar?from=${range.from}&to=${range.to}`);
      if (res.ok) {
        const data = await res.json();
        const raw = (data.events || []) as CalendarEvent[];
        // DAY-01 STEP 1: the bare `e.source === 'trip'` is gone. Every source the
        // app writes and the calendar renders is named in src/lib/calendar/sources.ts
        // with its writer and its reason; what is not rendered is named there too.
        setEvents(raw.filter((e) => isRenderedCalendarSource(e.source)));
      }
    } catch (err) { console.error('Failed to load calendar:', err); }
  };

  // CAL-TWO (Alex, 2026-12-03): THE TIME LAYER — the time sheet's own answer for the range the grid shows (a FROM/TO span — the ledger route's spanInput). CAL-EDIT
  // (2026-12-07): through the sheet's own reader (ledgerReads.ts readLedger — weekReads.ts readJson until then), whose one check holds every row's recording and editing
  // entry; the rows are kept with those entries (timeEntries). A read that fails is said above the grid and no Time tile is drawn — never an empty layer passed off as a quiet day.
  const loadTimeRows = async () => {
    const read = await readLedger(range.from, range.to);
    if (!read.ok) { setTimeRows([]); setTimeRowsFailed(read.words); return; }
    setTimeRows(read.value.sheet);
    setTimeEntries({ recording: read.value.recording, editing: read.value.editing });
    setTimeRowsFailed(null);
  };

  // Demo mode is STATIC: skip both personal fetches entirely (the zero-fetch
  // guarantee — a logged-out guest never calls /api/calendar or /api/operations/*).
  // The real, logged-in path is unchanged.
  useEffect(() => {
    if (demoEvents) return;
    loadCalendar(); loadTimeRows();
  }, [range.from, range.to, demoEvents]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── The merge — SAME as hub/page.tsx:379-394. In demo mode, render the static
  //    seed straight through (already in CalendarEvent shape). ──
  const gridEvents: GridEvent[] = useMemo(() => {
    if (demoEvents) return demoEvents;
    const calendarSourceEvents: GridEvent[] = events.map((e) => ({
      id: e.id,
      source: e.source,
      title: e.title,
      icon: e.icon,
      startDate: e.start_date,
      endDate: e.end_date,
      // PR-Flight-Times: carry the stored times through so the grid renders a timed block
      // (wheels-up → wheels-down). Null times → undefined → all-day, exactly as before.
      startTime: toClock(e.start_time),
      endTime: toClock(e.end_time),
      durationMinutes: e.duration_minutes ?? null,
      // PR-tz-3a: carry the instant + zones (snake→camel, mirroring durationMinutes). Pure
      // passthrough — nothing consumes them yet (tz-3b renders from them).
      startAt: e.start_at ?? null,
      endAt: e.end_at ?? null,
      startZone: e.start_zone ?? null,
      endZone: e.end_zone ?? null,
      isRecurring: e.is_recurring,
      location: e.location,
      budgetAmount: e.budget_amount,
      // PR-Hotel-Daily-Amortize: pure passthrough (mirrors durationMinutes) — the footer reads
      // it to amortize lodging (coa_code suffix '9200') to a nightly rate.
      coaCode: e.coa_code ?? null,
      // DAY-01: carried through so the day view can plot what is stored.
      latitude: toCoord(e.latitude),
      longitude: toCoord(e.longitude),
      category: e.category ?? null,
      description: e.description ?? null,
      // TRAVEL-01: the calendar feed overlays a committed trip item's own row onto
      // its vendor calendar row — its id, vendor, place, provider and (for a
      // date-only category) its block window. Carried as-is; the block's detail
      // line names the vendor beside the category so the grid reads it.
      vendor: e.vendor_name ?? null,
      provider: e.provider ?? null,
      tripItemId: e.trip_item_id ?? null,
      itemType: e.item_type ?? null,
      ...(e.trip_item_id
        ? { details: [[e.vendor_name, e.item_category].filter(Boolean).join(' · ')].filter((d) => d.length > 0) }
        : {}),
    }));
    // CAL-TWO (2026-12-03): the Time layer — one tile per row of the time sheet (mapTimeRows), no href, so a click opens the
    // detail panel. Tasks' planned blocks (mapOperationsBlocks) and the routines window (mapOperationsRoutines) stood here.
    const timeEvents: GridEvent[] = mapTimeRows(timeRows);
    return [...calendarSourceEvents, ...timeEvents];
  }, [demoEvents, events, timeRows]);

  // ── Click → open the type-aware EventDetailPanel (PR-HCR3 — read-only until CAL-EDIT, 2026-12-07: a Time tile's
  //    panel writes its row's record and WHY). CAL-TWO (2026-12-03): a live project block opened its HubEventCard here;
  //    the blocks left the calendar with it, so every tile opens the panel. ──
  const handleEventClick = (event: GridEvent) => {
    setDetailEvent(drillOf(event)); onPickDay?.((event.startDate || '').slice(0, 10)); // DAYS-02 (2026-12-07): the event's day is the day card's
  };

  /** One merged-grid row → the panel's input. Pure; it reads no route. CAL-TWO (2026-12-03): handed no task costs and no routine lines — a Time tile is one row of the sheet. */
  const drillOf = (e: GridEvent): DrillRow => buildDrill({
    id: e.id, source: e.source, title: e.title,
    startDate: e.startDate, endDate: e.endDate,
    startTime: e.startTime, endTime: e.endTime,
    location: e.location, latitude: e.latitude, longitude: e.longitude,
    coaCode: e.coaCode, budgetAmount: e.budgetAmount ?? null,
    // CAL-02: the tile's account, as the mapper decided it.
    account: e.account, accountState: e.accountState,
    vendor: e.vendor ?? null, provider: e.provider ?? null, tripItemId: e.tripItemId ?? null, itemType: e.itemType ?? null,
  });

  // CAL-EDIT (2026-12-07): the row behind the open tile — a Time tile's, found or gone (timeTileRowOf); undefined for any other tile, and in demo mode,
  // where nothing is written.
  const openTime = detailEvent === null || isDemo ? undefined : timeTileRowOf(detailEvent.id, timeRows, timeEntries);
  /** CAL-EDIT (2026-12-07): a Time tile's box has written its row — the sheet is read again, and the page is told. */
  const timeSaved = (): void => { loadTimeRows(); onTimeSaved?.(); };

  // PR-Calendar-Flush: the descriptive caption + the parent purple band are gone — the
  // grid's toolbar flows flush under the tab row.
  // PR-Mobile-Calendar-Declutter: the small "live demo" tag that used to sit up top is
  // removed too (clutter, worst on phone's tight space); the logged-out sign-up CTA below
  // still tells a guest the data is a demo.
  return (
    <div className={fillRoom ? 'sm:flex sm:h-full sm:flex-col' : undefined}>
      {/* Edge-to-edge day-view grid. On phone it's day-only with a week strip; the grid's
          nav drives this component's fetch month via onMonthChange. */}
      {/* ONEOFF-01: NOTHING is authored above the grid. CAL-TWO (2026-12-03): one line
          stands there only when the time sheet's rows could not be read. */}
      {timeRowsFailed !== null && (
        <p className="px-4 py-2 text-xs text-brand-red" data-calendar-time-failed>{timeRowsFailedWords(timeRowsFailed)}</p>
      )}
      <CalendarGrid
        events={gridEvents}
        sourceConfig={HUB_GRID_CONFIG}
        defaultView="day"
        enableDayView={true}
        enableHubChrome={true} toolbarAction={isDemo ? undefined : <button type="button" onClick={() => setAdding(true)} className="px-3 py-1.5 text-sm font-medium rounded-md transition-colors bg-brand-purple-hover text-white shadow-sm" data-time-form-open>{ADD_EVENT_OPEN_WORDS}</button>}
        showBudgetTotals={true}
        showCategoryLegend={true}
        onEventClick={handleEventClick}
        phoneDayOnly={true}
        onMonthChange={(year, month) => { setSelectedYear(year); setSelectedMonth(month); }}
        onRangeChange={(from, to) => setRange({ from, to })}
        /* DAY-01: a day opens whole. The month cell already wore cursor-pointer
           with nothing behind it; this is the click it advertised. */
        onDayClick={(dateKey) => { setOpenDay(dateKey); onPickDay?.(dateKey); }} /* DAYS-02 (2026-12-07): the day opened is the day card's — `(dateKey) => setOpenDay(dateKey)` until then */
        flush={true}
        fillRoom={fillRoom}
        monthStops={true}
      />

      {detailEvent && (
        <EventDetailPanel
          row={detailEvent}
          linkable={!isDemo}
          onClose={() => setDetailEvent(null)}
          /* ONEOFF-01: a hand-entered row (pre-ruling) is corrected or removed
             from its chain panel too. The row is looked up in the SAME merged
             list the panel was built from. */
          onCorrect={(id) => {
            const e = gridEvents.find((x) => x.id === id);
            if (e) { setEditEvent(editableOf(e)); setDetailEvent(null); }
          }}
          onRemoved={() => { setDetailEvent(null); loadCalendar(); }}
          /* CAL-EDIT (2026-12-07): a Time tile's panel lists its row's four facts while the row is found, and holds the
             row's box, found or gone; any other tile, and every tile in demo mode, is handed neither. EVENTEDIT-01 (2026-12-24): above the box, a one-time row's door to an edit (timeEditOf) — Edit event opens the calendar's form on that row. EVENTEDIT-02 (2026-12-24): a day of a repeating plan has it too (none until then). */
          moreFacts={openTime !== undefined && openTime.found ? timeFactsOf(openTime.row) : undefined}
          box={openTime === undefined ? undefined : <>{timeEditOf(openTime) !== null && <div className="mt-3 flex justify-end"><button type="button" onClick={() => setEditAt(timeEditOf(openTime))} className="rounded border border-border px-3 py-1.5 text-xs text-text-muted hover:bg-bg-row" data-time-edit-open>{EDIT_EVENT_OPEN_WORDS}</button></div>}<TimeRowBox key={detailEvent.id} time={openTime} onSaved={timeSaved} /></>} linkAt={timeLinkAtOf(openTime)}
        />
      )}

      {/* ONEOFF-01: the correction of an event entered by hand BEFORE the ruling —
          the calendar's own row, re-stated by its owner. Opened from the day view
          or the chain panel, never empty, never adding. Hidden in demo mode: a
          logged-out guest has no account to write to. */}
      {!isDemo && editEvent && (
        <CorrectEventForm
          event={editEvent}
          onCancel={() => setEditEvent(null)}
          onCorrected={(dateKey) => {
            setEditEvent(null);
            loadCalendar();
            if (dateKey) setRange((r) => (dateKey >= r.from && dateKey <= r.to ? r : { from: dateKey, to: dateKey }));
          }}
        />
      )}{!isDemo && adding && <TimeRowForm onCancel={() => setAdding(false)} onAdded={() => { setAdding(false); timeSaved(); }} onPartAdded={timeSaved} />}{!isDemo && editAt !== null && <TimeRowForm onCancel={() => setEditAt(null)} onAdded={() => { setEditAt(null); setDetailEvent(null); timeSaved(); }} onPartAdded={() => { setDetailEvent(null); timeSaved(); }} edit={editAt} />}

      {/* DAY-01: THE DAY, WHOLE. Every event on that date — whatever wrote it —
          in time order, with its cost, its place and the day's plan beneath it.
          It reads the SAME merged list the grid draws, so the panel can never
          show a different day from the grid it opened from. */}
      {openDay && (
        <DayView
          dateKey={openDay}
          events={gridEvents
            .filter((e) => {
              const start = (e.startDate || '').slice(0, 10);
              const end = (e.endDate || e.startDate || '').slice(0, 10);
              // A multi-day row (a hotel stay) is on every day it spans, which is
              // how the grid draws it — the day view agrees with the grid.
              return start <= openDay && openDay <= end;
            })
            .map((e) => ({
              id: e.id,
              source: e.source,
              title: e.title,
              icon: e.icon,
              startDate: e.startDate,
              endDate: e.endDate,
              startTime: e.startTime,
              endTime: e.endTime,
              location: e.location,
              budgetAmount: e.budgetAmount,
              coaCode: e.coaCode,
              latitude: e.latitude,
              longitude: e.longitude,
              category: e.category,
            }))}
          sourceIcon={SOURCE_ICON}
          /* EVENT-01 STEP 5 → ONEOFF-01: an event entered by hand before the
             ruling is corrected and deleted from the day it sits on. Both refuse
             any other source, with its reason. Nothing is added here. */
          /* DRILL-01: every row on the day opens the panel — none navigates
             away, none is inert. The row is looked up in the SAME merged list
             the day view was handed, so the panel can never describe a
             different object from the one clicked. */
          onRowOpen={(id) => {
            const e = gridEvents.find((x) => x.id === id);
            if (e) setDetailEvent(drillOf(e));
          }}
          onCorrect={(ev) => { setEditEvent(ev); setOpenDay(null); }}
          onDeleted={() => { loadCalendar(); }}
          onClose={() => setOpenDay(null)}
        />
      )}
    </div>
  );
}
